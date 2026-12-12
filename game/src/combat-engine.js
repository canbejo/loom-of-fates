// Turn-based deckbuilder combat engine for LOOM OF FATES.
// Pure JS (no DOM dependencies) so both browser and Node headless tests share identical logic.

import {
  advanceEnemyIntent,
  describeIntentShort,
  spawnEnemy,
} from './enemy-roster.js';
import {
  createLoomState,
  pushThread,
  rewriteEnemyIntent,
  ROW_LENGTH,
} from './loom-system.js';

export const BASE_ENERGY = 3;
export const BASE_HAND_DRAW = 5;
export const MAX_HAND_SIZE = 9;

export function createCombat({ deck, hp, maxHp, relics = [], enemyIds, act = 1, rng }) {
  const relicSet = new Set(relics);
  const drawPile = rng.shuffle(deck.map((c) => ({ ...c, effects: { ...c.effects } })));
  const enemies = enemyIds.map((id) => spawnEnemy(id, act));

  const combat = {
    act,
    turn: 1,
    phase: 'player', // 'player' | 'victory' | 'defeat'
    rng,
    relics: [...relics],
    relicSet,
    player: {
      hp,
      maxHp,
      block: 0,
      energy: BASE_ENERGY,
      maxEnergy: BASE_ENERGY,
      statuses: { vulnerable: 0, weak: 0, strength: 0, regen: 0, thorns: 0 },
      powers: {
        blockPerRow: 0,
        drawPerRow: 0,
        damagePerRow: 0,
      },
      flashTimer: 0,
    },
    drawPile,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies,
    loom: createLoomState(),
    events: [], // visual/audio cues drained by renderer
    log: [],
    stats: {
      cardsPlayed: 0,
      rowsWoven: 0,
      intentsRewritten: 0,
      damageDealt: 0,
    },
  };

  // Apply combat-start relic effects
  if (relicSet.has('indigo_pin')) {
    combat.player.block += 6;
  }
  if (relicSet.has('gilded_shears')) {
    combat.player.statuses.strength += 1;
  }
  if (relicSet.has('iron_needle')) {
    combat.player.statuses.thorns += 2;
  }
  if (relicSet.has('brass_bobbin')) {
    combat.loom.currentRow.push('gold');
  }
  if (relicSet.has('sun_brooch')) {
    combat.player.energy += 1;
  }

  const initialDraw = BASE_HAND_DRAW + (relicSet.has('silk_eye') ? 1 : 0);
  drawCards(combat, initialDraw);
  addLog(combat, `Turn 1 begins. Weave 3 threads to rewrite fate.`);
  return combat;
}

export function getLivingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

export function canPlayCard(combat, card) {
  if (combat.phase !== 'player' || !card) return false;
  return combat.player.energy >= card.cost;
}

export function drawCards(combat, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= MAX_HAND_SIZE) break;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = combat.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      pushEvent(combat, { type: 'shuffle' });
    }
    const card = combat.drawPile.pop();
    if (card) {
      combat.hand.push(card);
      drawn++;
    }
  }
  return drawn;
}

export function computeCardDamage(combat, baseDamage, targetEnemy) {
  let dmg = baseDamage + (combat.player.statuses.strength || 0);
  if (combat.player.statuses.weak > 0) {
    dmg = Math.floor(dmg * 0.75);
  }
  if (targetEnemy && targetEnemy.statuses.vulnerable > 0) {
    dmg = Math.floor(dmg * 1.5);
  }
  return Math.max(0, dmg);
}

function dealDamageToEnemy(combat, enemy, rawAmount, source = 'card') {
  if (!enemy || enemy.hp <= 0) return 0;
  let remaining = Math.max(0, Math.floor(rawAmount));
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, remaining);
    enemy.block -= absorbed;
    remaining -= absorbed;
  }
  const actual = Math.min(enemy.hp, remaining);
  enemy.hp -= actual;
  combat.stats.damageDealt += actual;
  enemy.shakeTimer = 1.0;
  pushEvent(combat, {
    type: 'damage_enemy',
    enemyUid: enemy.uid,
    amount: actual,
    blocked: rawAmount - remaining,
    source,
  });
  // Enemy thorns retaliate on direct attack hits
  if (source === 'attack' && enemy.statuses.thorns > 0 && actual >= 0) {
    dealDamageToPlayer(combat, enemy.statuses.thorns, 'thorns');
  }
  return actual;
}

function dealDamageToPlayer(combat, rawAmount, source = 'enemy') {
  let remaining = Math.max(0, Math.floor(rawAmount));
  if (combat.player.block > 0) {
    const absorbed = Math.min(combat.player.block, remaining);
    combat.player.block -= absorbed;
    remaining -= absorbed;
  }
  const actual = Math.min(combat.player.hp, remaining);
  combat.player.hp -= actual;
  combat.player.flashTimer = 1.0;
  pushEvent(combat, {
    type: 'damage_player',
    amount: actual,
    blocked: rawAmount - remaining,
    source,
  });
  return actual;
}

export function chooseStrongestThreat(combat) {
  const living = getLivingEnemies(combat);
  if (!living.length) return null;
  // Prefer non-stunned enemies that are attacking, ranked by expected damage
  const score = (e) => {
    const it = e.intent;
    if (!it || it.stunned || it.kind === 'stunned') return -10;
    const str = e.statuses.strength || 0;
    if (it.kind === 'attack') return (it.value + str) * 2 + 20;
    if (it.kind === 'multi') return (it.value + str) * (it.hits || 2) * 2 + 22;
    if (it.kind === 'debuff') return 18 + (it.damage || 0);
    if (it.kind === 'buff') return 14;
    return 6;
  };
  return [...living].sort((a, b) => score(b) - score(a))[0];
}

function triggerRowCompletion(combat, completedRow) {
  combat.stats.rowsWoven += 1;
  const living = getLivingEnemies(combat);
  const strongest = chooseStrongestThreat(combat);
  let rewriteSummary = '';

  if (completedRow.pattern === 'pure_warp') {
    const bonus = combat.relicSet.has('crimson_thimble') ? 5 : 0;
    const aoe = 14 + bonus;
    for (const foe of living) {
      foe.statuses.vulnerable += 1;
      dealDamageToEnemy(combat, foe, aoe, 'loom');
    }
    if (strongest && strongest.hp > 0) {
      const rw = rewriteEnemyIntent(strongest, 'halve');
      if (rw) {
        combat.stats.intentsRewritten += 1;
        rewriteSummary = `${strongest.name} halved!`;
      }
    }
  } else if (completedRow.pattern === 'pure_weft') {
    combat.player.block += 14;
    drawCards(combat, 2);
    if (strongest && strongest.hp > 0) {
      const rw = rewriteEnemyIntent(strongest, 'soften');
      if (rw) {
        combat.stats.intentsRewritten += 1;
        rewriteSummary = `${strongest.name} softened!`;
      }
    }
  } else if (completedRow.pattern === 'pure_gold') {
    combat.player.energy += 2;
    combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + 6);
    if (strongest && strongest.hp > 0) {
      const rw = rewriteEnemyIntent(strongest, 'stun');
      if (rw) {
        combat.stats.intentsRewritten += 1;
        rewriteSummary = `${strongest.name} STUNNED!`;
      }
    }
  } else {
    // Mixed Row: FATE REWRITE
    const prismBonus = combat.relicSet.has('prism_dye') ? 4 : 0;
    combat.player.block += 5;
    if (strongest && strongest.hp > 0) {
      const rw = rewriteEnemyIntent(strongest, 'full');
      if (rw) {
        combat.stats.intentsRewritten += 1;
        const fromTxt = describeIntentShort(rw.from, strongest.statuses.strength, strongest.statuses.weak);
        const toTxt = describeIntentShort(rw.to, strongest.statuses.strength, strongest.statuses.weak);
        rewriteSummary = `${strongest.name}: ${fromTxt} -> ${toTxt}`;
      }
      dealDamageToEnemy(combat, strongest, 6 + prismBonus, 'loom');
    }
  }

  // Relics & Powers triggered on row completion
  if (combat.relicSet.has('shuttle_bell')) {
    combat.player.block += 3;
  }
  if (combat.relicSet.has('weavers_knot') && combat.stats.rowsWoven === 1) {
    combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + 4);
  }
  if (combat.player.powers.blockPerRow > 0) {
    combat.player.block += combat.player.powers.blockPerRow;
  }
  if (combat.player.powers.drawPerRow > 0) {
    drawCards(combat, combat.player.powers.drawPerRow);
  }
  if (combat.player.powers.damagePerRow > 0) {
    for (const foe of getLivingEnemies(combat)) {
      dealDamageToEnemy(combat, foe, combat.player.powers.damagePerRow, 'loom');
    }
  }

  const detail = rewriteSummary || completedRow.short;
  combat.loom.lastBanner = {
    title: completedRow.title,
    detail,
    pattern: completedRow.pattern,
    color: completedRow.color,
    timer: 2.2,
  };
  addLog(combat, `ROW COMPLETE: ${completedRow.title} — ${detail}`);
  pushEvent(combat, {
    type: 'row_complete',
    row: completedRow,
    detail,
  });
}

function addThreadAndResolve(combat, threadColor) {
  pushEvent(combat, { type: 'thread_added', thread: threadColor });
  const completed = pushThread(combat.loom, threadColor);
  if (completed) {
    triggerRowCompletion(combat, completed);
  }
  return completed;
}

export function playCard(combat, handIndex, targetEnemyUid = null) {
  if (combat.phase !== 'player') return { ok: false, reason: 'not_player_turn' };
  const card = combat.hand[handIndex];
  if (!card) return { ok: false, reason: 'invalid_card' };
  if (combat.player.energy < card.cost) return { ok: false, reason: 'low_energy' };

  const living = getLivingEnemies(combat);
  if (!living.length) {
    combat.phase = 'victory';
    return { ok: false, reason: 'combat_over' };
  }

  let target = null;
  if (card.target === 'enemy') {
    target = living.find((e) => e.uid === targetEnemyUid) || living[0];
  }

  // Pay cost and remove from hand
  combat.player.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  combat.stats.cardsPlayed += 1;

  const eff = card.effects;
  const willCompleteRow = combat.loom.currentRow.length + 1 >= ROW_LENGTH;

  pushEvent(combat, {
    type: 'card_played',
    card,
    targetUid: target ? target.uid : null,
  });

  // 1. Pre-thread row manipulation (clearRow / recolorRow)
  if (eff.clearRow) {
    combat.loom.currentRow = [];
  }
  if (eff.recolorRow) {
    combat.loom.currentRow = combat.loom.currentRow.map(() => eff.recolorRow);
  }

  // 2. Direct card combat effects
  if (eff.damage) {
    const hits = eff.hits || 1;
    const bonus = eff.rowBonusDamage && willCompleteRow ? eff.rowBonusDamage : 0;
    const targets = card.target === 'all' ? getLivingEnemies(combat) : (target ? [target] : []);
    for (let h = 0; h < hits; h++) {
      for (const foe of targets) {
        if (foe.hp <= 0) continue;
        const dmg = computeCardDamage(combat, eff.damage + bonus, foe);
        dealDamageToEnemy(combat, foe, dmg, 'attack');
      }
    }
  }

  if (eff.block) {
    combat.player.block += eff.block;
    pushEvent(combat, { type: 'block_player', amount: eff.block });
  }
  if (eff.heal) {
    combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + eff.heal);
    pushEvent(combat, { type: 'heal_player', amount: eff.heal });
  }
  if (eff.energy) {
    combat.player.energy += eff.energy;
  }
  if (eff.vulnerable && target && target.hp > 0) {
    target.statuses.vulnerable += eff.vulnerable;
  }
  if (eff.vulnerable && card.target === 'all') {
    for (const foe of getLivingEnemies(combat)) foe.statuses.vulnerable += eff.vulnerable;
  }
  if (eff.weak && target && target.hp > 0) {
    target.statuses.weak += eff.weak;
  }
  if (eff.weakAll) {
    for (const foe of getLivingEnemies(combat)) foe.statuses.weak += eff.weakAll;
  }
  if (eff.strength) {
    combat.player.statuses.strength += eff.strength;
  }
  if (eff.thorns) {
    combat.player.statuses.thorns += eff.thorns;
  }
  if (eff.regen) {
    combat.player.statuses.regen += eff.regen;
  }
  if (eff.powerBlockPerRow) {
    combat.player.powers.blockPerRow += eff.powerBlockPerRow;
  }
  if (eff.powerDrawPerRow) {
    combat.player.powers.drawPerRow += eff.powerDrawPerRow;
  }
  if (eff.powerDamagePerRow) {
    combat.player.powers.damagePerRow += eff.powerDamagePerRow;
  }
  if (eff.rewriteEnemy && target && target.hp > 0) {
    const rw = rewriteEnemyIntent(target, 'full');
    if (rw) {
      combat.stats.intentsRewritten += 1;
      addLog(combat, `Snared ${target.name}'s intent!`);
    }
  }
  if (eff.draw) {
    drawCards(combat, eff.draw);
  }

  // 3. Weave thread(s) into the Loom!
  if (eff.fillRow) {
    const needed = Math.max(1, ROW_LENGTH - combat.loom.currentRow.length);
    for (let i = 0; i < needed; i++) {
      addThreadAndResolve(combat, card.thread);
    }
  } else {
    addThreadAndResolve(combat, card.thread);
    if (eff.extraThreads) {
      for (const extra of eff.extraThreads) {
        addThreadAndResolve(combat, extra);
      }
    }
  }

  // 4. Destination pile (Powers stay active/exhausted, exhaust cards exhaust, else discard)
  if (card.type === 'power' || eff.exhaust) {
    combat.exhaustPile.push(card);
  } else {
    combat.discardPile.push(card);
  }

  // 5. Check victory
  if (getLivingEnemies(combat).length === 0) {
    combat.phase = 'victory';
    addLog(combat, 'All foes unraveled! Victory!');
    pushEvent(combat, { type: 'victory' });
  }

  return { ok: true, card };
}

export function endPlayerTurn(combat) {
  if (combat.phase !== 'player') return;

  // Discard non-retained cards
  const retained = [];
  for (const card of combat.hand) {
    if (card.effects.retain) retained.push(card);
    else combat.discardPile.push(card);
  }
  combat.hand = retained;

  // Player end-of-turn Regen
  if (combat.player.statuses.regen > 0) {
    combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + combat.player.statuses.regen);
    combat.player.statuses.regen = Math.max(0, combat.player.statuses.regen - 1);
  }

  // Enemy actions
  for (const foe of getLivingEnemies(combat)) {
    foe.block = 0; // enemy block resets before its action
    const it = foe.intent;
    const calcAtk = (base) => {
      let dmg = Math.max(0, base + (foe.statuses.strength || 0));
      if (foe.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (combat.player.statuses.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
      return dmg;
    };

    if (it.stunned || it.kind === 'stunned') {
      addLog(combat, `${foe.name} is Stunned and skips its turn.`);
    } else if (it.kind === 'attack') {
      const dmg = calcAtk(it.value);
      dealDamageToPlayer(combat, dmg, 'enemy');
      if (it.block) foe.block += it.block;
      if (combat.player.statuses.thorns > 0) {
        dealDamageToEnemy(combat, foe, combat.player.statuses.thorns, 'thorns');
      }
      addLog(combat, `${foe.name} uses ${it.label} for ${dmg} dmg.`);
    } else if (it.kind === 'multi') {
      const hits = it.hits || 2;
      for (let h = 0; h < hits; h++) {
        if (combat.player.hp <= 0 || foe.hp <= 0) break;
        const dmg = calcAtk(it.value);
        dealDamageToPlayer(combat, dmg, 'enemy');
        if (combat.player.statuses.thorns > 0) {
          dealDamageToEnemy(combat, foe, combat.player.statuses.thorns, 'thorns');
        }
      }
      addLog(combat, `${foe.name} uses ${it.label} (${hits} hits).`);
    } else if (it.kind === 'defend') {
      foe.block += it.value;
      if (it.heal) foe.hp = Math.min(foe.maxHp, foe.hp + it.heal);
      if (it.buff) {
        foe.statuses[it.buff.status] = (foe.statuses[it.buff.status] || 0) + it.buff.value;
      }
      addLog(combat, `${foe.name} gains ${it.value} Block.`);
    } else if (it.kind === 'buff') {
      if (it.status) {
        foe.statuses[it.status] = (foe.statuses[it.status] || 0) + it.value;
      }
      if (it.block) foe.block += it.block;
      if (it.heal) foe.hp = Math.min(foe.maxHp, foe.hp + it.heal);
      addLog(combat, `${foe.name} powers up (${it.label}).`);
    } else if (it.kind === 'debuff') {
      if (it.damage) {
        const dmg = calcAtk(it.damage);
        dealDamageToPlayer(combat, dmg, 'enemy');
      }
      if (it.status) {
        combat.player.statuses[it.status] = (combat.player.statuses[it.status] || 0) + it.value;
      }
      if (it.block) foe.block += it.block;
      addLog(combat, `${foe.name} casts ${it.label}.`);
    }

    // Tick enemy debuffs & advance next intent
    if (foe.statuses.vulnerable > 0) foe.statuses.vulnerable -= 1;
    if (foe.statuses.weak > 0) foe.statuses.weak -= 1;
    if (foe.hp > 0) advanceEnemyIntent(foe);

    if (combat.player.hp <= 0) {
      combat.phase = 'defeat';
      pushEvent(combat, { type: 'defeat' });
      return;
    }
  }

  // Check if thorns killed all enemies
  if (getLivingEnemies(combat).length === 0) {
    combat.phase = 'victory';
    pushEvent(combat, { type: 'victory' });
    return;
  }

  // Begin next player turn
  combat.turn += 1;
  combat.player.block = 0;
  combat.player.energy = combat.player.maxEnergy;
  if (combat.player.statuses.vulnerable > 0) combat.player.statuses.vulnerable -= 1;
  if (combat.player.statuses.weak > 0) combat.player.statuses.weak -= 1;

  drawCards(combat, BASE_HAND_DRAW);
  pushEvent(combat, { type: 'new_turn', turn: combat.turn });
}

function addLog(combat, msg) {
  combat.log.push(msg);
  if (combat.log.length > 8) combat.log.shift();
}

function pushEvent(combat, evt) {
  combat.events.push(evt);
}
