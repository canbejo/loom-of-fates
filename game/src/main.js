// Main entry point for LOOM OF FATES.
// Coordinates game loop, combat transitions, map progression, sound, VFX, and ?shot= deterministic presets.

import { createAudioSynth } from './audio-synth.js';
import { upgradeCardInstance } from './card-catalog.js';
import {
  canPlayCard,
  createCombat,
  endPlayerTurn,
  getLivingEnemies,
  playCard,
} from './combat-engine.js';
import { getEncounterForRoom } from './enemy-roster.js';
import { attachInputControls } from './input-controls.js';
import { CANVAS_H, CANVAS_W, createRenderer } from './renderer.js';
import {
  createNewRun,
  generateEvent,
  generateShopInventory,
  loadBestRun,
  pickNewRelic,
  pickRewardCards,
  saveBestRun,
} from './run-map.js';
import { buildShotState } from './shot-presets.js';

function boot() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;

  const renderer = createRenderer(canvas);
  const audio = createAudioSynth();

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = Number(params.get('seed'));
  const initialSeed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 7;

  let state;
  if (shot && ['play', 'map', 'reward', 'start'].includes(shot)) {
    state = buildShotState(shot, initialSeed);
  } else {
    state = {
      screen: 'start',
      time: 0,
      frozen: false,
      muted: false,
      run: createNewRun(initialSeed),
      combat: null,
      reward: null,
      rest: null,
      shop: null,
      event: null,
      bestRun: loadBestRun(),
      vfx: [],
      hitboxes: [],
      ui: {
        mouseX: 640,
        mouseY: 400,
        hoverId: null,
        hoverCardIndex: null,
        hoverEnemyUid: null,
        hoverRoomId: null,
        hoverRewardIndex: null,
        hoverRelic: null,
        hoverShopCard: null,
        hoverEventChoice: null,
        hoverUpgradeUid: null,
        selectedCardIndex: null,
        targetEnemyUid: null,
        modal: null,
      },
    };
  }

  function enemyScreenPos(combat, enemyUid) {
    const idx = combat.enemies.findIndex((e) => e.uid === enemyUid);
    if (idx < 0) return { x: 960, y: 310 };
    const count = combat.enemies.length;
    const areaLeft = 516 + 216;
    const areaW = 740 - 232;
    const slotW = areaW / Math.max(1, count);
    return { x: areaLeft + slotW * (idx + 0.5), y: 116 + 210 };
  }

  function drainCombatEvents() {
    if (!state.combat) return;
    while (state.combat.events.length > 0) {
      const evt = state.combat.events.shift();
      if (evt.type === 'card_played') {
        audio.playCardWhoosh();
        state.vfx.push({
          kind: 'fly_thread',
          thread: evt.card.thread,
          x0: 620,
          y0: 620,
          x1: 260,
          y1: 340,
          t: 0,
          dur: 0.34,
        });
      } else if (evt.type === 'thread_added') {
        audio.playThreadPluck(evt.thread);
      } else if (evt.type === 'row_complete') {
        audio.playRowChime(evt.row.pattern);
        state.vfx.push({
          kind: 'float_text',
          text: evt.row.title,
          color: '#C89223',
          x: 260,
          y: 280,
          t: 0,
          dur: 1.1,
        });
      } else if (evt.type === 'damage_enemy') {
        audio.playHitThud();
        const pos = enemyScreenPos(state.combat, evt.enemyUid);
        state.vfx.push({
          kind: 'float_text',
          text: evt.amount > 0 ? `-${evt.amount}` : 'BLOCKED',
          color: evt.amount > 0 ? '#D93B52' : '#4C7BD9',
          x: pos.x,
          y: pos.y - 30,
          t: 0,
          dur: 0.9,
        });
      } else if (evt.type === 'damage_player') {
        if (evt.amount > 0) audio.playHitThud();
        else audio.playBlockClink();
        state.vfx.push({
          kind: 'float_text',
          text: evt.amount > 0 ? `-${evt.amount}` : 'BLOCKED',
          color: evt.amount > 0 ? '#D93B52' : '#4C7BD9',
          x: 620,
          y: 300,
          t: 0,
          dur: 0.9,
        });
      } else if (evt.type === 'block_player') {
        audio.playBlockClink();
        state.vfx.push({
          kind: 'float_text',
          text: `+${evt.amount} BLK`,
          color: '#1E3A6E',
          x: 620,
          y: 280,
          t: 0,
          dur: 0.85,
        });
      } else if (evt.type === 'heal_player') {
        state.vfx.push({
          kind: 'float_text',
          text: `+${evt.amount} HP`,
          color: '#2A7B5F',
          x: 620,
          y: 260,
          t: 0,
          dur: 0.85,
        });
      } else if (evt.type === 'victory') {
        onCombatVictory();
      } else if (evt.type === 'defeat') {
        onCombatDefeat();
      }
    }
  }

  function onCombatVictory() {
    const combat = state.combat;
    const run = state.run;
    const room = run.rooms.find((r) => r.id === run.currentRoomId);
    audio.playVictorySting();

    run.hp = Math.max(1, combat.player.hp);
    run.stats.roomsCleared += 1;
    run.stats.rowsWoven += combat.stats.rowsWoven;
    run.stats.intentsRewritten += combat.stats.intentsRewritten;
    run.stats.foesDefeated += combat.enemies.length;

    if (run.relics.includes('velvet_charm')) {
      run.hp = Math.min(run.maxHp, run.hp + 5);
    }

    if (room) room.cleared = true;

    if (room && room.type === 'boss') {
      const summary = {
        won: true,
        roomsCleared: run.stats.roomsCleared,
        cardsDrafted: run.stats.cardsDrafted,
        rowsWoven: run.stats.rowsWoven,
      };
      saveBestRun(summary);
      state.bestRun = loadBestRun();
      state.screen = 'victory';
      state.combat = null;
      return;
    }

    const baseGold = room && room.type === 'elite' ? 35 : 22;
    const goldBonus = run.relics.includes('linen_pouch') ? 12 : 0;
    const goldEarned = baseGold + run.rng.int(0, 8) + goldBonus;
    run.gold += goldEarned;

    let relicEarned = null;
    if (room && room.type === 'elite') {
      relicEarned = pickNewRelic(run);
      if (relicEarned) run.relics.push(relicEarned.id);
    }

    state.reward = {
      gold: goldEarned,
      relic: relicEarned,
      cards: pickRewardCards(run.rng, 3),
    };
    state.combat = null;
    state.ui.selectedCardIndex = null;
    state.screen = 'reward';
  }

  function onCombatDefeat() {
    const combat = state.combat;
    const run = state.run;
    audio.playDefeatChord();
    run.hp = 0;
    run.stats.rowsWoven += combat.stats.rowsWoven;
    run.stats.intentsRewritten += combat.stats.intentsRewritten;
    saveBestRun({
      won: false,
      roomsCleared: run.stats.roomsCleared,
      cardsDrafted: run.stats.cardsDrafted,
      rowsWoven: run.stats.rowsWoven,
    });
    state.bestRun = loadBestRun();
    state.combat = null;
    state.screen = 'defeat';
  }

  const actions = {
    playClick() {
      audio.playClick();
    },
    toggleMute() {
      state.muted = audio.toggleMute();
    },
    goToTitle() {
      audio.playClick();
      state.frozen = false;
      state.screen = 'start';
    },
    startNewRun() {
      audio.playClick();
      state.frozen = false;
      const nextSeed = (Date.now() & 0xffff) || 7;
      state.run = createNewRun(nextSeed);
      state.combat = null;
      state.reward = null;
      state.vfx = [];
      state.ui.selectedCardIndex = null;
      state.ui.modal = null;
      state.screen = 'map';
    },
    enterRoom(roomId) {
      const run = state.run;
      const room = run.rooms.find((r) => r.id === roomId);
      if (!room) return;
      audio.playClick();
      state.frozen = false;
      room.visited = true;
      run.currentRoomId = room.id;

      if (room.type === 'battle' || room.type === 'elite' || room.type === 'boss') {
        const enemyIds = getEncounterForRoom(room.act, room.type, run.rng);
        state.combat = createCombat({
          deck: run.deck,
          hp: run.hp,
          maxHp: run.maxHp,
          relics: run.relics,
          enemyIds,
          act: room.act,
          rng: run.rng,
        });
        state.ui.selectedCardIndex = null;
        state.ui.targetEnemyUid = state.combat.enemies[0]?.uid ?? null;
        state.screen = 'combat';
      } else if (room.type === 'rest') {
        state.rest = { mode: 'choose', message: '' };
        state.screen = 'rest';
      } else if (room.type === 'shop') {
        state.shop = { ...generateShopInventory(run), message: '' };
        state.screen = 'shop';
      } else if (room.type === 'event') {
        state.event = { template: generateEvent(run), resolvedText: null };
        state.screen = 'event';
      } else if (room.type === 'treasure') {
        room.cleared = true;
        run.stats.roomsCleared += 1;
        const goldFound = 35 + run.rng.int(0, 15);
        run.gold += goldFound;
        const relic = pickNewRelic(run);
        if (relic) run.relics.push(relic.id);
        state.reward = {
          gold: goldFound,
          relic,
          cards: pickRewardCards(run.rng, 3),
        };
        state.screen = 'reward';
      }
    },
    selectOrPlayCard(index) {
      const combat = state.combat;
      if (!combat || combat.phase !== 'player') return;
      const card = combat.hand[index];
      if (!card || !canPlayCard(combat, card)) return;
      state.frozen = false;

      // Auto-play AoE/Self cards or if only 1 enemy is alive or clicking already selected card
      const living = getLivingEnemies(combat);
      if (card.target !== 'enemy' || living.length === 1 || state.ui.selectedCardIndex === index) {
        const targetUid = living.find((e) => e.uid === state.ui.targetEnemyUid)?.uid ?? living[0]?.uid;
        playCard(combat, index, targetUid);
        state.ui.selectedCardIndex = null;
        drainCombatEvents();
      } else {
        audio.playClick();
        state.ui.selectedCardIndex = index;
      }
    },
    clickEnemy(enemyUid) {
      const combat = state.combat;
      if (!combat || combat.phase !== 'player') return;
      state.ui.targetEnemyUid = enemyUid;
      if (state.ui.selectedCardIndex !== null) {
        const idx = state.ui.selectedCardIndex;
        playCard(combat, idx, enemyUid);
        state.ui.selectedCardIndex = null;
        drainCombatEvents();
      }
    },
    playSelectedOnDefaultTarget() {
      const combat = state.combat;
      if (!combat || state.ui.selectedCardIndex === null) return;
      const living = getLivingEnemies(combat);
      const targetUid = living.find((e) => e.uid === state.ui.targetEnemyUid)?.uid ?? living[0]?.uid;
      playCard(combat, state.ui.selectedCardIndex, targetUid);
      state.ui.selectedCardIndex = null;
      drainCombatEvents();
    },
    cycleTargetEnemy() {
      const combat = state.combat;
      if (!combat) return;
      const living = getLivingEnemies(combat);
      if (!living.length) return;
      const curIdx = living.findIndex((e) => e.uid === state.ui.targetEnemyUid);
      state.ui.targetEnemyUid = living[(curIdx + 1) % living.length].uid;
      audio.playClick();
    },
    endTurn() {
      const combat = state.combat;
      if (!combat || combat.phase !== 'player') return;
      state.frozen = false;
      state.ui.selectedCardIndex = null;
      audio.playClick();
      endPlayerTurn(combat);
      drainCombatEvents();
    },
    draftRewardCard(index) {
      if (!state.reward || !state.reward.cards[index]) return;
      audio.playRowChime('pure_gold');
      state.run.deck.push(state.reward.cards[index]);
      state.run.stats.cardsDrafted += 1;
      state.reward = null;
      state.screen = 'map';
    },
    skipReward() {
      audio.playClick();
      state.reward = null;
      state.screen = 'map';
    },
    restHeal() {
      const run = state.run;
      const healAmt = Math.max(18, Math.round(run.maxHp * 0.35));
      const before = run.hp;
      run.hp = Math.min(run.maxHp, run.hp + healAmt);
      const rm = run.rooms.find((r) => r.id === run.currentRoomId);
      if (rm) rm.cleared = true;
      run.stats.roomsCleared += 1;
      audio.playRowChime('pure_weft');
      state.rest = { mode: 'done', message: `Restored ${run.hp - before} HP beside the warm spindle.` };
    },
    restChooseUpgrade() {
      audio.playClick();
      state.rest = { mode: 'upgrade', message: '' };
    },
    restUpgradeCard(uid) {
      const run = state.run;
      const idx = run.deck.findIndex((c) => c.uid === uid);
      if (idx < 0) return;
      run.deck[idx] = upgradeCardInstance(run.deck[idx]);
      const rm = run.rooms.find((r) => r.id === run.currentRoomId);
      if (rm) rm.cleared = true;
      run.stats.roomsCleared += 1;
      audio.playRowChime('pure_gold');
      state.rest = { mode: 'done', message: `Upgraded ${run.deck[idx].name}!` };
    },
    shopBuyCard(idx) {
      const entry = state.shop?.cards[idx];
      if (!entry || entry.sold || state.run.gold < entry.price) return;
      state.run.gold -= entry.price;
      entry.sold = true;
      state.run.deck.push(entry.card);
      state.run.stats.cardsDrafted += 1;
      state.shop.message = `Purchased ${entry.card.name}!`;
      audio.playRowChime('mixed');
    },
    shopBuyRelic(idx) {
      const entry = state.shop?.relics[idx];
      if (!entry || entry.sold || state.run.gold < entry.price) return;
      state.run.gold -= entry.price;
      entry.sold = true;
      state.run.relics.push(entry.relic.id);
      state.shop.message = `Claimed ${entry.relic.name}!`;
      audio.playRowChime('pure_gold');
    },
    shopRemoveCard() {
      if (!state.shop || state.shop.removedUsed) return;
      if (state.run.gold < state.shop.removePrice || state.run.deck.length <= 5) return;
      state.run.gold -= state.shop.removePrice;
      state.shop.removedUsed = true;
      // Remove weakest starter strike/guard first
      const idx = state.run.deck.findIndex((c) => c.rarity === 'starter' && !c.upgraded);
      const removed = state.run.deck.splice(idx >= 0 ? idx : 0, 1)[0];
      state.shop.message = `Snipped ${removed.name} from your deck!`;
      audio.playCardWhoosh();
    },
    chooseEvent(idx) {
      const ev = state.event;
      if (!ev || ev.resolvedText) return;
      const choice = ev.template.choices[idx];
      if (!choice) return;
      ev.resolvedText = choice.apply(state.run);
      const rm = state.run.rooms.find((r) => r.id === state.run.currentRoomId);
      if (rm) rm.cleared = true;
      state.run.stats.roomsCleared += 1;
      audio.playRowChime('mixed');
    },
    returnToMap() {
      const rm = state.run.rooms.find((r) => r.id === state.run.currentRoomId);
      if (rm && !rm.cleared) {
        rm.cleared = true;
        state.run.stats.roomsCleared += 1;
      }
      audio.playClick();
      state.screen = 'map';
    },
  };

  attachInputControls(canvas, state, actions);

  let lastTs = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (!state.frozen) {
      state.time += dt;
      if (state.combat) {
        if (state.combat.loom.lastFlash > 0) {
          state.combat.loom.lastFlash = Math.max(0, state.combat.loom.lastFlash - dt * 1.4);
        }
        if (state.combat.loom.lastBanner && state.combat.loom.lastBanner.timer > 0) {
          state.combat.loom.lastBanner.timer = Math.max(0, state.combat.loom.lastBanner.timer - dt);
        }
        for (const e of state.combat.enemies) {
          if (e.shakeTimer > 0) e.shakeTimer = Math.max(0, e.shakeTimer - dt * 2.5);
          if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt * 1.8);
        }
      }
      for (let i = state.vfx.length - 1; i >= 0; i--) {
        const fx = state.vfx[i];
        fx.t += dt / fx.dur;
        if (fx.t >= 1) state.vfx.splice(i, 1);
      }
    }

    state.hitboxes = renderer.render(state);
    window.__LOOM_READY = true;
    requestAnimationFrame(tick);
  }

  // Render initial frame synchronously so headless screenshots always capture a complete frame
  state.hitboxes = renderer.render(state);
  window.__LOOM_READY = true;
  requestAnimationFrame(tick);
}

boot();
