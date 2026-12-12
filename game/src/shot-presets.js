// Deterministic ?shot= presets (play | map | reward | start) for LOOM OF FATES.
// Guarantees crisp, non-trivial, reproducible states for inspection and screenshots.

import { makeCardInstance, RELIC_BY_ID } from './card-catalog.js';
import { createCombat } from './combat-engine.js';
import { cloneIntent, ENEMY_ROSTER } from './enemy-roster.js';
import { classifyRow, rewriteEnemyIntent } from './loom-system.js';
import { createRng } from './rng.js';
import { createNewRun } from './run-map.js';

export function buildShotState(shotName, seed = 7) {
  const s = Number.isFinite(Number(seed)) ? Number(seed) : 7;
  const run = createNewRun(s);

  // Build a rich mid-run deck (13 cards) for play/map/reward presets
  const richDeck = [
    makeCardInstance('crimson_strike', true, 's1'),
    makeCardInstance('crimson_strike', false, 's2'),
    makeCardInstance('indigo_guard', false, 's3'),
    makeCardInstance('indigo_guard', false, 's4'),
    makeCardInstance('gilded_stitch', true, 's5'),
    makeCardInstance('shuttle_jab', false, 's6'),
    makeCardInstance('blood_bobbin', true, 's7'),
    makeCardInstance('indigo_ward', false, 's8'),
    makeCardInstance('golden_dart', false, 's9'),
    makeCardInstance('sweeping_shears', false, 's10'),
    makeCardInstance('pattern_study', false, 's11'),
    makeCardInstance('sunlit_spool', false, 's12'),
    makeCardInstance('fray_edge', false, 's13'),
  ];

  const baseUi = {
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
  };

  if (shotName === 'start') {
    return {
      screen: 'start',
      time: 0.85,
      frozen: true,
      muted: false,
      run,
      combat: null,
      reward: null,
      rest: null,
      shop: null,
      event: null,
      bestRun: { won: true, roomsCleared: 15, rowsWoven: 24 },
      vfx: [],
      hitboxes: [],
      ui: baseUi,
    };
  }

  if (shotName === 'map') {
    run.deck = richDeck;
    run.hp = 61;
    run.maxHp = 70;
    run.gold = 142;
    run.relics = ['brass_bobbin', 'crimson_thimble', 'indigo_pin', 'shuttle_bell'];
    run.stats = {
      roomsCleared: 4,
      cardsDrafted: 4,
      rowsWoven: 11,
      intentsRewritten: 9,
      foesDefeated: 7,
    };
    // Mark a realistic branching traversal through Rooms 1 -> 2 -> 4 -> 6
    const path = [1, 2, 4, 6];
    for (const id of path) {
      const rm = run.rooms.find((r) => r.id === id);
      if (rm) {
        rm.visited = true;
        rm.cleared = true;
      }
    }
    run.currentRoomId = 6;

    return {
      screen: 'map',
      time: 1.1,
      frozen: true,
      muted: false,
      run,
      combat: null,
      reward: null,
      rest: null,
      shop: null,
      event: null,
      bestRun: null,
      vfx: [],
      hitboxes: [],
      ui: baseUi,
    };
  }

  if (shotName === 'reward') {
    run.deck = richDeck.slice(0, 12);
    run.hp = 59;
    run.maxHp = 70;
    run.gold = 118;
    run.relics = ['brass_bobbin', 'crimson_thimble', 'gilded_shears'];
    run.currentRoomId = 5;
    run.stats.roomsCleared = 3;

    const reward = {
      gold: 34,
      relic: RELIC_BY_ID.gilded_shears,
      cards: [
        makeCardInstance('double_warp', false, 'rw1'),
        makeCardInstance('velvet_bastion', false, 'rw2'),
        makeCardInstance('master_weaver', false, 'rw3'),
      ],
    };

    return {
      screen: 'reward',
      time: 0.9,
      frozen: true,
      muted: false,
      run,
      combat: null,
      reward,
      rest: null,
      shop: null,
      event: null,
      bestRun: null,
      vfx: [],
      hitboxes: [],
      ui: baseUi,
    };
  }

  // Default: 'play' — Cover mid-combat state (Turn 3, loom 2/3, enemy intent rewritten with strikethrough!)
  run.deck = richDeck;
  run.hp = 58;
  run.maxHp = 70;
  run.gold = 96;
  run.relics = ['brass_bobbin', 'crimson_thimble', 'indigo_pin'];
  run.currentRoomId = 7;

  const combat = createCombat({
    deck: richDeck,
    hp: 58,
    maxHp: 70,
    relics: run.relics,
    enemyIds: ['thimble_knight', 'scissors_crab'],
    act: 2,
    rng: createRng(s * 31 + 5),
  });

  // Curate deterministic Turn 3 mid-combat state
  combat.turn = 3;
  combat.player.hp = 58;
  combat.player.maxHp = 70;
  combat.player.block = 9;
  combat.player.energy = 2;
  combat.player.maxEnergy = 3;
  combat.player.statuses.strength = 1;
  combat.player.statuses.thorns = 2;

  // Hand of 5 crisp, varied cards spanning Warp, Weft, Gold (including an upgraded + card)
  combat.hand = [
    makeCardInstance('blood_bobbin', true, 'h1'),
    makeCardInstance('indigo_ward', false, 'h2'),
    makeCardInstance('golden_dart', false, 'h3'),
    makeCardInstance('sweeping_shears', false, 'h4'),
    makeCardInstance('pattern_study', false, 'h5'),
  ];
  combat.drawPile = richDeck.slice(0, 7);
  combat.discardPile = richDeck.slice(7, 12);
  combat.exhaustPile = [makeCardInstance('sunlit_spool', false, 'ex1')];

  // Configure Enemy 1: Thimble-Knight whose 16-dmg Pin Lance was JUST REWRITTEN to STUNNED!
  const knight = combat.enemies[0];
  knight.hp = 36;
  knight.maxHp = 58;
  knight.block = 6;
  knight.statuses.vulnerable = 2;
  knight.intent = cloneIntent(ENEMY_ROSTER.thimble_knight.pattern[1]); // 16 DMG Pin Lance
  rewriteEnemyIntent(knight, 'stun');

  // Configure Enemy 2: Scissors-Crab with crisp multi-hit intent
  const crab = combat.enemies[1];
  crab.hp = 27;
  crab.maxHp = 38;
  crab.block = 0;
  crab.statuses.weak = 1;
  crab.intent = cloneIntent(ENEMY_ROSTER.scissors_crab.pattern[2]); // 5x2 Twin Snip

  // Loom has 2 completed rows + current row at 2/3 threads (Warp + Weft)
  const weftRow = classifyRow(['weft', 'weft', 'weft']);
  const completedInfo = classifyRow(['warp', 'weft', 'gold']);
  combat.loom.completedRows = [
    {
      threads: ['weft', 'weft', 'weft'],
      pattern: weftRow.pattern,
      title: weftRow.title,
      short: '+14 Block, Draw 2 + Softened Crab',
      color: weftRow.color,
    },
    {
      threads: ['warp', 'weft', 'gold'],
      pattern: completedInfo.pattern,
      title: completedInfo.title,
      short: 'Thimble-Knight 16 -> STUNNED!',
      color: completedInfo.color,
    },
  ];
  combat.loom.currentRow = ['warp', 'weft'];
  combat.loom.totalRowsWoven = 2;
  combat.loom.lastBanner = {
    title: 'FATE REWRITE',
    detail: 'Thimble-Knight 16 -> STUNNED!',
    pattern: 'mixed',
    color: '#6E3B7B',
    timer: 2.0,
  };

  return {
    screen: 'combat',
    time: 0.75,
    frozen: true,
    muted: false,
    run,
    combat,
    reward: null,
    rest: null,
    shop: null,
    event: null,
    bestRun: null,
    vfx: [],
    hitboxes: [],
    ui: { ...baseUi, targetEnemyUid: crab.uid },
  };
}
