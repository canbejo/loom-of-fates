// Loom System — The core causal mechanic of LOOM OF FATES:
// 1. Playing a card adds a Thread (Warp Crimson / Weft Indigo / Gold) to the current row.
// 2. Three threads complete a Tapestry Row.
// 3. Completing a row triggers a Row Bonus AND Rewrites an enemy's Intent!

export const ROW_LENGTH = 3;

export function createLoomState() {
  return {
    currentRow: [],       // up to 3 threads: 'warp' | 'weft' | 'gold'
    completedRows: [],    // history of { threads: [...], pattern, title, summary }
    lastFlash: 0,         // animation timer [0..1]
    lastBanner: null,     // { title, detail, pattern, timer }
    totalRowsWoven: 0,
  };
}

/**
 * Classifies a 3-thread row into one of four tapestry patterns.
 */
export function classifyRow(threads) {
  if (!threads || threads.length < ROW_LENGTH) return null;
  const [a, b, c] = threads;
  if (a === 'warp' && b === 'warp' && c === 'warp') {
    return {
      pattern: 'pure_warp',
      title: 'CRIMSON SALVO',
      short: '14 AoE Dmg + Halve Intent',
      color: '#B8293D',
    };
  }
  if (a === 'weft' && b === 'weft' && c === 'weft') {
    return {
      pattern: 'pure_weft',
      title: 'INDIGO AEGIS',
      short: '+14 Block, Draw 2 + Soften',
      color: '#1E3A6E',
    };
  }
  if (a === 'gold' && b === 'gold' && c === 'gold') {
    return {
      pattern: 'pure_gold',
      title: 'GILDED FATE',
      short: '+2 Energy, Heal 6 + Stun',
      color: '#C89223',
    };
  }
  return {
    pattern: 'mixed',
    title: 'FATE REWRITE',
    short: 'Rewrite Foe Intent + 6 Dmg + 5 Blk',
    color: '#7C4D8C',
  };
}

/**
 * Returns a preview of what pattern would trigger if `threadColor` were added next.
 */
export function previewNextThread(loom, threadColor) {
  const next = [...loom.currentRow, threadColor];
  if (next.length >= ROW_LENGTH) {
    return {
      willComplete: true,
      result: classifyRow(next.slice(0, ROW_LENGTH)),
      threads: next.slice(0, ROW_LENGTH),
    };
  }
  // Predict pure potential if all threads so far match
  const allSame = next.every((t) => t === next[0]);
  return {
    willComplete: false,
    slotsFilled: next.length,
    potential: allSame ? `Pure ${next[0].toUpperCase()} possible` : 'Mixed Fate Rewrite',
    threads: next,
  };
}

/**
 * Adds one thread to the loom. Returns completed row classification if row reached 3.
 */
export function pushThread(loom, threadColor) {
  loom.currentRow.push(threadColor);
  if (loom.currentRow.length >= ROW_LENGTH) {
    const threads = loom.currentRow.splice(0, ROW_LENGTH);
    const info = classifyRow(threads);
    const record = {
      threads,
      pattern: info.pattern,
      title: info.title,
      short: info.short,
      color: info.color,
    };
    loom.completedRows.push(record);
    if (loom.completedRows.length > 6) loom.completedRows.shift();
    loom.totalRowsWoven += 1;
    loom.lastFlash = 1.0;
    return record;
  }
  return null;
}

/**
 * Rewrites an enemy's intent into a weaker or stunned action, recording `rewrittenFrom`
 * so the HUD can render the exact strikethrough -> arrow -> rewritten badge!
 */
export function rewriteEnemyIntent(enemy, mode = 'full') {
  if (!enemy || enemy.hp <= 0) return null;
  const orig = enemy.intent;
  if (!orig || orig.stunned || orig.kind === 'stunned') return null;

  const originalCopy = { ...orig };
  let nextIntent;

  if (mode === 'stun') {
    nextIntent = {
      kind: 'stunned',
      value: 0,
      hits: 1,
      status: null,
      block: 0,
      damage: 0,
      heal: 0,
      buff: null,
      label: 'Stunned',
      stunned: true,
    };
  } else if (orig.kind === 'attack' || orig.kind === 'multi') {
    if (mode === 'halve') {
      nextIntent = {
        ...orig,
        value: Math.max(2, Math.floor(orig.value / 2)),
        label: 'Halved Strike',
      };
    } else if (mode === 'soften') {
      nextIntent = {
        kind: 'defend',
        value: 6,
        hits: 1,
        status: null,
        block: 0,
        damage: 0,
        heal: 0,
        buff: null,
        label: 'Defends',
        stunned: false,
      };
    } else {
      // Full Fate Rewrite turns attacks into Halved Strike (Boss/heavy) or Defends / Stunned
      if (enemy.isBoss) {
        nextIntent = {
          ...orig,
          value: Math.max(3, Math.ceil(orig.value * 0.55)),
          label: 'Halved Strike',
        };
      } else if (orig.kind === 'multi') {
        nextIntent = {
          ...orig,
          hits: Math.max(1, (orig.hits || 2) - 1),
          label: 'Dampened Blow',
        };
      } else {
        nextIntent = orig.value >= 13
          ? {
              kind: 'defend',
              value: 6,
              hits: 1,
              status: null,
              block: 0,
              damage: 0,
              heal: 0,
              buff: null,
              label: 'Defends',
              stunned: false,
            }
          : {
              kind: 'stunned',
              value: 0,
              hits: 1,
              status: null,
              block: 0,
              damage: 0,
              heal: 0,
              buff: null,
              label: 'Stunned',
              stunned: true,
            };
      }
    }
  } else if (orig.kind === 'buff' || orig.kind === 'debuff') {
    nextIntent = {
      kind: 'stunned',
      value: 0,
      hits: 1,
      status: null,
      block: 0,
      damage: 0,
      heal: 0,
      buff: null,
      label: 'Stunned',
      stunned: true,
    };
  } else {
    // Already defending -> stun so they drop guard
    nextIntent = {
      kind: 'stunned',
      value: 0,
      hits: 1,
      status: null,
      block: 0,
      damage: 0,
      heal: 0,
      buff: null,
      label: 'Stunned',
      stunned: true,
    };
  }

  enemy.rewrittenFrom = originalCopy;
  enemy.intent = nextIntent;
  enemy.flashTimer = 1.0;
  return { from: originalCopy, to: nextIntent };
}
