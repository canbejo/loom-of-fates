// Seeded 15-room branching Run Map across 3 Acts, Shop/Event/Rest systems, and Best-Run persistence.

import {
  createStarterDeck,
  getDraftableCards,
  makeCardInstance,
  RELIC_CATALOG,
} from './card-catalog.js';
import { createRng } from './rng.js';

export const ACT_NAMES = [
  'Act I · Sunlit Spindle',
  'Act II · Crimson Dyeworks',
  'Act III · Loom of Unraveling',
];

export const ROOM_META = {
  battle:   { label: 'Battle',   short: 'BATTLE',   color: '#B8293D', fill: '#F8E3E6' },
  elite:    { label: 'Elite',    short: 'ELITE',    color: '#7A1624', fill: '#F1CBD1' },
  rest:     { label: 'Rest',     short: 'REST',     color: '#2A7B5F', fill: '#D9EFE6' },
  shop:     { label: 'Shop',     short: 'SHOP',     color: '#B57B18', fill: '#F7EBD0' },
  event:    { label: 'Event',    short: 'EVENT',    color: '#1E3A6E', fill: '#DCE6F5' },
  treasure: { label: 'Treasure', short: 'CHEST',    color: '#C89223', fill: '#FAF0CE' },
  boss:     { label: 'Boss',     short: 'BOSS',     color: '#5C1129', fill: '#EED0DA' },
};

/**
 * Generates a deterministic branching 15-room DAG spanning 9 columns across 3 acts.
 * Room 1 is the start (Battle), Room 14 is the final Rest forge, Room 15 is Boss (The Unraveler).
 */
export function generateRunMap(seed = 7) {
  const rng = createRng(seed * 97 + 13);

  // Column structure: [1, 2, 2, 2, 2, 2, 2, 1, 1] = 15 rooms
  const act1Row2 = rng.next() > 0.5 ? ['battle', 'event'] : ['event', 'battle'];
  const act1Row3 = rng.next() > 0.5 ? ['shop', 'elite'] : ['elite', 'shop'];
  const act2Row1 = rng.next() > 0.5 ? ['rest', 'battle'] : ['battle', 'rest'];
  const act2Row2 = rng.next() > 0.5 ? ['treasure', 'battle'] : ['battle', 'treasure'];
  const act2Row3 = rng.next() > 0.5 ? ['elite', 'event'] : ['event', 'elite'];
  const act3Row1 = rng.next() > 0.5 ? ['shop', 'battle'] : ['battle', 'shop'];

  const specs = [
    // Col 0 (Act 1)
    { id: 1, col: 0, row: 0.5, act: 1, type: 'battle', title: 'Spindle Gate' },
    // Col 1 (Act 1)
    { id: 2, col: 1, row: 0, act: 1, type: act1Row2[0], title: act1Row2[0] === 'battle' ? 'Lint Hollow' : 'Lost Weaver' },
    { id: 3, col: 1, row: 1, act: 1, type: act1Row2[1], title: act1Row2[1] === 'battle' ? 'Moth Gallery' : 'Gilded Peddler' },
    // Col 2 (Act 1)
    { id: 4, col: 2, row: 0, act: 1, type: act1Row3[0], title: act1Row3[0] === 'shop' ? 'Thread Stall' : 'Brass Watch' },
    { id: 5, col: 2, row: 1, act: 1, type: act1Row3[1], title: act1Row3[1] === 'shop' ? 'Dye Bazaar' : 'Thimble Ward' },
    // Col 3 (Act 2)
    { id: 6, col: 3, row: 0, act: 2, type: act2Row1[0], title: act2Row1[0] === 'rest' ? 'Warm Hearth' : 'Dyeworks Mill' },
    { id: 7, col: 3, row: 1, act: 2, type: act2Row1[1], title: act2Row1[1] === 'rest' ? 'Quiet Loom' : 'Indigo Vat' },
    // Col 4 (Act 2)
    { id: 8, col: 4, row: 0, act: 2, type: act2Row2[0], title: act2Row2[0] === 'treasure' ? 'Silk Reliquary' : 'Spool Yard' },
    { id: 9, col: 4, row: 1, act: 2, type: act2Row2[1], title: act2Row2[1] === 'treasure' ? 'Gold Bobbin Box' : 'Needle Alley' },
    // Col 5 (Act 2)
    { id: 10, col: 5, row: 0, act: 2, type: act2Row3[0], title: act2Row3[0] === 'elite' ? 'Patchwork Hall' : 'Oracle Loom' },
    { id: 11, col: 5, row: 1, act: 2, type: act2Row3[1], title: act2Row3[1] === 'elite' ? 'Iron Shears' : 'Frayed Shrine' },
    // Col 6 (Act 3)
    { id: 12, col: 6, row: 0, act: 3, type: act3Row1[0], title: act3Row1[0] === 'shop' ? 'Grand Mercer' : 'Crimson Nave' },
    { id: 13, col: 6, row: 1, act: 3, type: act3Row1[1], title: act3Row1[1] === 'shop' ? 'Master Stall' : 'Serpent Loom' },
    // Col 7 (Act 3)
    { id: 14, col: 7, row: 0.5, act: 3, type: 'rest', title: 'Final Hearth' },
    // Col 8 (Act 3)
    { id: 15, col: 8, row: 0.5, act: 3, type: 'boss', title: 'The Unraveler' },
  ];

  // Build branching edges between consecutive columns (every node has >=1 out-edge and >=1 in-edge)
  const rooms = specs.map((s) => ({
    ...s,
    next: [],
    visited: false,
    cleared: false,
  }));
  const byId = Object.fromEntries(rooms.map((r) => [r.id, r]));

  const link = (a, b) => {
    if (!byId[a].next.includes(b)) byId[a].next.push(b);
  };

  // Col 0 -> Col 1
  link(1, 2);
  link(1, 3);

  // Pair columns (1->2, 2->3, 3->4, 4->5, 5->6)
  const pairs = [
    [2, 3, 4, 5],
    [4, 5, 6, 7],
    [6, 7, 8, 9],
    [8, 9, 10, 11],
    [10, 11, 12, 13],
  ];
  for (const [aTop, aBot, bTop, bBot] of pairs) {
    link(aTop, bTop);
    link(aBot, bBot);
    // Add deterministic cross-branching so map feels rich and strategic
    const roll = rng.next();
    if (roll < 0.45) {
      link(aTop, bBot);
    } else if (roll < 0.85) {
      link(aBot, bTop);
    } else {
      link(aTop, bBot);
      link(aBot, bTop);
    }
  }

  // Col 6 -> Col 7 -> Col 8
  link(12, 14);
  link(13, 14);
  link(14, 15);

  return rooms;
}

export function getReachableRoomIds(rooms, currentRoomId) {
  if (currentRoomId === null) return [1];
  const curr = rooms.find((r) => r.id === currentRoomId);
  if (!curr) return [];
  return [...curr.next];
}

export function createNewRun(seed = 7) {
  const rng = createRng(seed);
  const rooms = generateRunMap(seed);
  // Start every run with Brass Bobbin relic so player immediately feels the relic bar
  const starterRelic = 'brass_bobbin';
  return {
    seed,
    rng,
    rooms,
    currentRoomId: null,
    hp: 70,
    maxHp: 70,
    gold: 65,
    deck: createStarterDeck(),
    relics: [starterRelic],
    stats: {
      roomsCleared: 0,
      cardsDrafted: 0,
      rowsWoven: 0,
      intentsRewritten: 0,
      foesDefeated: 0,
    },
  };
}

export function pickRewardCards(rng, count = 3) {
  const pool = getDraftableCards();
  // Try to offer one of each thread color when count === 3 for exciting choices
  const byThread = {
    warp: rng.shuffle(pool.filter((c) => c.thread === 'warp')),
    weft: rng.shuffle(pool.filter((c) => c.thread === 'weft')),
    gold: rng.shuffle(pool.filter((c) => c.thread === 'gold')),
  };
  const chosen = [];
  const threads = rng.shuffle(['warp', 'weft', 'gold']);
  for (let i = 0; i < count; i++) {
    const t = threads[i % threads.length];
    const pick = byThread[t].pop() || rng.pick(pool);
    chosen.push(makeCardInstance(pick.id, false));
  }
  return chosen;
}

export function pickNewRelic(run) {
  const owned = new Set(run.relics);
  const avail = RELIC_CATALOG.filter((r) => !owned.has(r.id));
  if (!avail.length) return null;
  return run.rng.pick(avail);
}

export function generateShopInventory(run) {
  const cards = pickRewardCards(run.rng, 3).map((card) => ({
    card,
    price: card.rarity === 'rare' ? 85 : card.rarity === 'uncommon' ? 60 : 40,
    sold: false,
  }));
  const owned = new Set(run.relics);
  const availRelics = run.rng.shuffle(RELIC_CATALOG.filter((r) => !owned.has(r.id))).slice(0, 2);
  const relics = availRelics.map((relic) => ({
    relic,
    price: 75,
    sold: false,
  }));
  return {
    cards,
    relics,
    removePrice: 50,
    removedUsed: false,
  };
}

export const EVENT_TEMPLATES = [
  {
    id: 'golden_shuttle',
    title: 'The Gilded Peddler',
    body: 'A hooded weaver offers a luminous thread from a brass case. "Trade a drop of vitality, and your loom shall sing."',
    choices: [
      {
        label: 'Accept the Charm (-10 HP, gain random Relic)',
        apply(run) {
          run.hp = Math.max(1, run.hp - 10);
          const r = pickNewRelic(run);
          if (r) {
            run.relics.push(r.id);
            return `Lost 10 HP and gained ${r.name}!`;
          }
          run.gold += 55;
          return `Lost 10 HP and received 55 Gold.`;
        },
      },
      {
        label: 'Sell loose scraps (+45 Gold)',
        apply(run) {
          run.gold += 45;
          return 'Earned 45 Gold for spare thread.';
        },
      },
      {
        label: 'Rest beside her brazier (Heal 14 HP)',
        apply(run) {
          const before = run.hp;
          run.hp = Math.min(run.maxHp, run.hp + 14);
          return `Restored ${run.hp - before} HP.`;
        },
      },
    ],
  },
  {
    id: 'oracle_loom',
    title: 'The Oracle Tapestry',
    body: 'An untouched loom hums in a sunlit alcove. Its half-finished weft shimmers with crimson and gold.',
    choices: [
      {
        label: 'Mend a Card (Upgrade a random un-upgraded card)',
        apply(run) {
          const cand = run.deck.filter((c) => !c.upgraded);
          if (!cand.length) {
            run.gold += 35;
            return 'All cards already upgraded! Found 35 Gold.';
          }
          const picked = run.rng.pick(cand);
          const idx = run.deck.indexOf(picked);
          run.deck[idx] = makeCardInstance(picked.id, true, picked.uid);
          return `Upgraded ${run.deck[idx].name}!`;
        },
      },
      {
        label: 'Claim a Rare Pattern (Add a Rare card to deck)',
        apply(run) {
          const rares = getDraftableCards().filter((c) => c.rarity === 'rare');
          const def = run.rng.pick(rares);
          const inst = makeCardInstance(def.id, false);
          run.deck.push(inst);
          run.stats.cardsDrafted += 1;
          return `Wove ${inst.name} into your deck!`;
        },
      },
      {
        label: 'Drink warm dye-tea (+6 Max HP & Heal 6)',
        apply(run) {
          run.maxHp += 6;
          run.hp = Math.min(run.maxHp, run.hp + 6);
          return 'Gained +6 Max HP and healed 6 HP.';
        },
      },
    ],
  },
];

export function generateEvent(run) {
  return run.rng.pick(EVENT_TEMPLATES);
}

const STORAGE_KEY = 'loom_of_fates_best_run_v1';

export function loadBestRun() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveBestRun(summary) {
  try {
    if (typeof localStorage === 'undefined') return;
    const prev = loadBestRun();
    const isBetter =
      !prev ||
      (summary.won && !prev.won) ||
      (summary.won === prev.won && summary.roomsCleared > prev.roomsCleared) ||
      (summary.won === prev.won && summary.roomsCleared === prev.roomsCleared && summary.rowsWoven > prev.rowsWoven);
    if (isBetter) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(summary));
    }
  } catch {
    // ignore storage errors in restricted environments
  }
}
