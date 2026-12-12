// Enemy Roster: 9 distinct tapestry-creatures + 1 final Boss (The Unraveler).
// Each enemy has a clear visual identity, HP scaling, and repeating/patterned intents.

export const ENEMY_ROSTER = {
  moth: {
    id: 'moth',
    name: 'Velvet Moth',
    maxHp: 28,
    accent: '#8D3B4C',
    pattern: [
      { kind: 'attack', value: 7, label: 'Flutter Bite' },
      { kind: 'debuff', value: 1, status: 'weak', block: 5, label: 'Dust Wing' },
      { kind: 'attack', value: 9, label: 'Moth Dive' },
    ],
  },
  scissors_crab: {
    id: 'scissors_crab',
    name: 'Scissors-Crab',
    maxHp: 34,
    accent: '#B8293D',
    pattern: [
      { kind: 'attack', value: 9, label: 'Snip Claw' },
      { kind: 'defend', value: 8, label: 'Iron Shell' },
      { kind: 'multi', value: 5, hits: 2, label: 'Twin Snip' },
    ],
  },
  needle_wasp: {
    id: 'needle_wasp',
    name: 'Needle-Wasp',
    maxHp: 26,
    accent: '#C89223',
    pattern: [
      { kind: 'multi', value: 4, hits: 2, label: 'Stitch Sting' },
      { kind: 'buff', value: 2, status: 'strength', label: 'Hone Spine' },
      { kind: 'attack', value: 10, label: 'Lance Thrust' },
    ],
  },
  spool_golem: {
    id: 'spool_golem',
    name: 'Spool-Golem',
    maxHp: 54,
    accent: '#7A5438',
    pattern: [
      { kind: 'defend', value: 11, label: 'Hardwood Roll' },
      { kind: 'attack', value: 16, label: 'Crushing Spool' },
      { kind: 'buff', value: 3, status: 'thorns', block: 8, label: 'Splinter Coil' },
    ],
  },
  dye_slime: {
    id: 'dye_slime',
    name: 'Dye-Slime',
    maxHp: 38,
    accent: '#235789',
    pattern: [
      { kind: 'debuff', value: 2, status: 'vulnerable', damage: 7, label: 'Indigo Splash' },
      { kind: 'attack', value: 11, label: 'Heavy Blot' },
      { kind: 'defend', value: 8, heal: 5, label: 'Reabsorb' },
    ],
  },
  button_bat: {
    id: 'button_bat',
    name: 'Button-Bat',
    maxHp: 28,
    accent: '#3B3A4D',
    pattern: [
      { kind: 'attack', value: 8, label: 'Button Swoop' },
      { kind: 'multi', value: 5, hits: 2, label: 'Clatter Flurry' },
      { kind: 'debuff', value: 1, status: 'weak', damage: 7, label: 'Dim Stare' },
    ],
  },
  thimble_knight: {
    id: 'thimble_knight',
    name: 'Thimble-Knight',
    maxHp: 58,
    accent: '#284B7A',
    pattern: [
      { kind: 'defend', value: 10, buff: { status: 'strength', value: 2 }, label: 'Brass Guard' },
      { kind: 'attack', value: 16, label: 'Pin Lance' },
      { kind: 'attack', value: 13, block: 8, label: 'Shield Charge' },
    ],
  },
  yarn_serpent: {
    id: 'yarn_serpent',
    name: 'Yarn-Serpent',
    maxHp: 50,
    accent: '#2A7B5F',
    pattern: [
      { kind: 'multi', value: 6, hits: 2, label: 'Coil Lash' },
      { kind: 'debuff', value: 2, status: 'vulnerable', damage: 6, label: 'Tangle Hex' },
      { kind: 'attack', value: 16, label: 'Fang Snap' },
    ],
  },
  patchwork_ogre: {
    id: 'patchwork_ogre',
    name: 'Patchwork-Ogre',
    maxHp: 74,
    accent: '#9A432F',
    pattern: [
      { kind: 'buff', value: 3, status: 'strength', block: 10, label: 'Stuffed Rage' },
      { kind: 'attack', value: 20, label: 'Rag Smash' },
      { kind: 'multi', value: 9, hits: 2, label: 'Quilt Slam' },
    ],
  },
  unraveler: {
    id: 'unraveler',
    name: 'The Unraveler',
    isBoss: true,
    maxHp: 132,
    accent: '#7D1935',
    pattern: [
      { kind: 'multi', value: 8, hits: 3, label: 'Ravel Talons' },
      { kind: 'debuff', value: 2, status: 'vulnerable', damage: 12, block: 14, label: 'Cut the Warp' },
      { kind: 'attack', value: 24, label: 'Grand Unstitch' },
      { kind: 'buff', value: 3, status: 'strength', heal: 8, label: 'Devour Thread' },
    ],
  },
};

export const REGULAR_ENEMY_IDS = Object.keys(ENEMY_ROSTER).filter((id) => !ENEMY_ROSTER[id].isBoss);

export const ENCOUNTER_POOLS = {
  act1: [
    ['moth', 'button_bat'],
    ['scissors_crab'],
    ['needle_wasp', 'moth'],
    ['dye_slime', 'button_bat'],
  ],
  act1Elite: [
    ['thimble_knight', 'button_bat'],
    ['spool_golem', 'moth'],
  ],
  act2: [
    ['scissors_crab', 'dye_slime'],
    ['spool_golem', 'needle_wasp'],
    ['yarn_serpent', 'button_bat'],
    ['thimble_knight', 'moth'],
  ],
  act2Elite: [
    ['patchwork_ogre', 'needle_wasp'],
    ['thimble_knight', 'scissors_crab'],
  ],
  act3: [
    ['yarn_serpent', 'scissors_crab'],
    ['patchwork_ogre', 'dye_slime'],
    ['thimble_knight', 'yarn_serpent'],
  ],
  act3Elite: [
    ['patchwork_ogre', 'spool_golem'],
  ],
  boss: [
    ['unraveler'],
  ],
};

let nextEnemyUid = 1;

export function spawnEnemy(enemyId, act = 1, forcedUid = null) {
  const def = ENEMY_ROSTER[enemyId];
  if (!def) throw new Error(`Unknown enemy id: ${enemyId}`);
  const hpScale = def.isBoss ? 1 : 1 + (act - 1) * 0.24;
  const maxHp = Math.round(def.maxHp * hpScale);
  const firstIntent = cloneIntent(def.pattern[0]);
  return {
    uid: forcedUid ?? `e_${nextEnemyUid++}`,
    id: def.id,
    name: def.name,
    isBoss: !!def.isBoss,
    accent: def.accent,
    maxHp,
    hp: maxHp,
    block: 0,
    turnIndex: 0,
    statuses: { vulnerable: 0, weak: 0, strength: 0, regen: 0, thorns: 0 },
    intent: firstIntent,
    rewrittenFrom: null,
    flashTimer: 0,
    shakeTimer: 0,
  };
}

export function cloneIntent(intent) {
  return {
    kind: intent.kind,
    value: intent.value ?? 0,
    hits: intent.hits ?? 1,
    status: intent.status ?? null,
    block: intent.block ?? 0,
    damage: intent.damage ?? 0,
    heal: intent.heal ?? 0,
    buff: intent.buff ? { ...intent.buff } : null,
    label: intent.label ?? '',
    stunned: !!intent.stunned,
  };
}

export function advanceEnemyIntent(enemy) {
  const def = ENEMY_ROSTER[enemy.id];
  enemy.turnIndex = (enemy.turnIndex + 1) % def.pattern.length;
  enemy.intent = cloneIntent(def.pattern[enemy.turnIndex]);
  enemy.rewrittenFrom = null;
}

export function describeIntentShort(intent, enemyStrength = 0, enemyWeak = 0) {
  if (!intent) return '';
  const calc = (base) => {
    let v = Math.max(0, base + enemyStrength);
    if (enemyWeak > 0) v = Math.floor(v * 0.75);
    return v;
  };
  if (intent.stunned || intent.kind === 'stunned') return 'STUNNED';
  if (intent.kind === 'attack') return `${calc(intent.value)}`;
  if (intent.kind === 'multi') return `${calc(intent.value)}x${intent.hits}`;
  if (intent.kind === 'defend') return `DEF ${intent.value}`;
  if (intent.kind === 'buff') return 'BUFF';
  if (intent.kind === 'debuff') {
    return intent.damage > 0 ? `${calc(intent.damage)} + HEX` : 'HEX';
  }
  return intent.kind.toUpperCase();
}

export function getEncounterForRoom(act, roomType, rng) {
  if (roomType === 'boss') return ENCOUNTER_POOLS.boss[0];
  const key = roomType === 'elite' ? `act${act}Elite` : `act${act}`;
  const pool = ENCOUNTER_POOLS[key] || ENCOUNTER_POOLS.act1;
  return rng.pick(pool);
}
