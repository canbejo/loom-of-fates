// Canvas Renderer for LOOM OF FATES (1280x800 logical resolution).
// Warm parchment/cream tapestry palette with deep indigo, warp crimson, gold & ink-black outlines.
// Exports hit-boxes on every frame so input-controls.js can handle mouse/hover accurately.

import { drawEnemySprite, drawPlayerWeaver, drawVectorIcon } from './art-sprites.js';
import { RELIC_BY_ID, THREAD_META } from './card-catalog.js';
import { canPlayCard, computeCardDamage, getLivingEnemies } from './combat-engine.js';
import { describeIntentShort } from './enemy-roster.js';
import { previewNextThread, ROW_LENGTH } from './loom-system.js';
import { ACT_NAMES, getReachableRoomIds, ROOM_META } from './run-map.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

const PAL = {
  bg: '#F4ECD8',
  bgDeep: '#E8DAC0',
  panel: '#FAF4E7',
  panelBorder: '#C7B493',
  header: '#241E1B',
  ink: '#1B1815',
  muted: '#5D5246',
  warp: '#B8293D',
  warpSoft: '#F6DCE0',
  weft: '#1E3A6E',
  weftSoft: '#D9E4F5',
  gold: '#C89223',
  goldSoft: '#F8ECC9',
  sage: '#2A7B5F',
  sageSoft: '#D7EFE5',
  cream: '#FAF4E8',
};

const FONT_SERIF = 'Georgia, "Times New Roman", serif';
const FONT_SANS = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let linenPattern = null;

  function ensureLinenPattern() {
    if (linenPattern) return linenPattern;
    const off = document.createElement('canvas');
    off.width = 24;
    off.height = 24;
    const octx = off.getContext('2d');
    octx.fillStyle = PAL.bg;
    octx.fillRect(0, 0, 24, 24);
    octx.strokeStyle = 'rgba(130, 108, 76, 0.075)';
    octx.lineWidth = 1;
    for (let i = 0; i < 24; i += 6) {
      octx.beginPath();
      octx.moveTo(0, i + 0.5);
      octx.lineTo(24, i + 0.5);
      octx.moveTo(i + 0.5, 0);
      octx.lineTo(i + 0.5, 24);
      octx.stroke();
    }
    linenPattern = ctx.createPattern(off, 'repeat');
    return linenPattern;
  }

  function roundedRect(x, y, w, h, r = 10) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawStitchedPanel(x, y, w, h, fill = PAL.panel, border = PAL.ink, r = 12, stitch = true) {
    ctx.save();
    // Subtle drop shadow
    ctx.fillStyle = 'rgba(27, 24, 21, 0.12)';
    roundedRect(x + 3, y + 4, w, h, r);
    ctx.fill();

    ctx.fillStyle = fill;
    roundedRect(x, y, w, h, r);
    ctx.fill();

    ctx.strokeStyle = border;
    ctx.lineWidth = 2.5;
    roundedRect(x, y, w, h, r);
    ctx.stroke();

    if (stitch) {
      ctx.strokeStyle = 'rgba(93, 82, 70, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      roundedRect(x + 5, y + 5, w - 10, h - 10, Math.max(4, r - 4));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function wrapLines(text, maxWidth, font) {
    ctx.save();
    ctx.font = font;
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    ctx.restore();
    return lines;
  }

  function drawButton(hitboxes, id, x, y, w, h, label, opts = {}) {
    const {
      fill = PAL.warp,
      textColor = PAL.cream,
      border = PAL.ink,
      sublabel = null,
      hovered = false,
      disabled = false,
      data = null,
      fontSize = 18,
    } = opts;

    ctx.save();
    const lift = hovered && !disabled ? -2 : 0;
    ctx.fillStyle = 'rgba(27, 24, 21, 0.18)';
    roundedRect(x + 2, y + 4, w, h, 10);
    ctx.fill();

    ctx.fillStyle = disabled ? '#BFB5A4' : fill;
    roundedRect(x, y + lift, w, h, 10);
    ctx.fill();

    ctx.strokeStyle = hovered && !disabled ? PAL.gold : border;
    ctx.lineWidth = hovered && !disabled ? 3.5 : 2.5;
    roundedRect(x, y + lift, w, h, 10);
    ctx.stroke();

    // Inner stitch
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    roundedRect(x + 4, y + 4 + lift, w - 8, h - 8, 7);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = disabled ? '#6B6256' : textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${fontSize}px ${FONT_SANS}`;
    ctx.fillText(label, x + w / 2, y + lift + (sublabel ? h * 0.4 : h * 0.52));

    if (sublabel) {
      ctx.font = `600 12px ${FONT_SANS}`;
      ctx.fillStyle = disabled ? '#7A7164' : 'rgba(250, 244, 232, 0.85)';
      ctx.fillText(sublabel, x + w / 2, y + lift + h * 0.72);
    }
    ctx.restore();

    if (!disabled) {
      hitboxes.push({ id, x, y, w, h, data });
    }
  }

  function drawTopBar(state, hitboxes) {
    const run = state.run;
    const combat = state.combat;
    const hp = combat ? combat.player.hp : run.hp;
    const maxHp = combat ? combat.player.maxHp : run.maxHp;
    const room = run.rooms.find((r) => r.id === run.currentRoomId) || run.rooms[0];

    ctx.save();
    ctx.fillStyle = PAL.header;
    ctx.fillRect(0, 0, CANVAS_W, 56);
    // Gold trim line
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(0, 54, CANVAS_W, 3);

    // Title crest
    ctx.fillStyle = PAL.gold;
    ctx.font = `700 19px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOOM OF FATES', 20, 21);
    ctx.fillStyle = '#D5C7B0';
    ctx.font = `600 12px ${FONT_SANS}`;
    const roomLabel = run.currentRoomId
      ? `ACT ${room.act} · ROOM ${room.id}/15 · ${room.title.toUpperCase()}`
      : `ACT I · SEED #${run.seed}`;
    ctx.fillText(roomLabel, 20, 41);

    // HP pill
    drawVectorIcon(ctx, 'heart', 298, 28, 12, WARP_BRIGHT);
    ctx.fillStyle = PAL.cream;
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(`${hp}/${maxHp}`, 316, 29);

    // Gold pill
    drawVectorIcon(ctx, 'coin', 402, 28, 12, PAL.gold);
    ctx.fillStyle = '#F7DF9C';
    ctx.fillText(`${run.gold}g`, 420, 29);

    // Relics row
    ctx.fillStyle = '#BEB09B';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillText('RELICS:', 486, 29);

    let rx = 548;
    for (const relicId of run.relics.slice(0, 8)) {
      const relic = RELIC_BY_ID[relicId];
      if (!relic) continue;
      const isHover = state.ui.hoverRelic === relicId;
      ctx.fillStyle = isHover ? PAL.goldSoft : '#38302B';
      ctx.beginPath();
      ctx.arc(rx, 28, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isHover ? PAL.gold : '#9B8562';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawVectorIcon(ctx, relic.icon, rx, 28, 11, relic.color);
      hitboxes.push({ id: 'relic', x: rx - 18, y: 10, w: 36, h: 36, data: relic });
      rx += 42;
    }

    // Right buttons: Deck, Sound, Help
    const deckCount = run.deck.length;
    drawButton(hitboxes, 'open_deck', 954, 10, 116, 36, `DECK (${deckCount})`, {
      fill: '#3B322C',
      border: '#9B8562',
      fontSize: 13,
      hovered: state.ui.hoverId === 'open_deck',
    });
    drawButton(hitboxes, 'toggle_mute', 1080, 10, 92, 36, state.muted ? 'MUTE (M)' : 'SFX (M)', {
      fill: '#3B322C',
      border: '#9B8562',
      fontSize: 13,
      hovered: state.ui.hoverId === 'toggle_mute',
    });
    drawButton(hitboxes, 'open_help', 1182, 10, 80, 36, 'RULES', {
      fill: '#3B322C',
      border: '#9B8562',
      fontSize: 13,
      hovered: state.ui.hoverId === 'open_help',
    });

    ctx.restore();
  }

  /**
   * Renders a single Tapestry Swatch Card at (x, y, w, h).
   */
  function drawCard(card, x, y, w, h, opts = {}) {
    const {
      playable = true,
      selected = false,
      hovered = false,
      hotkey = null,
      combat = null,
      targetEnemy = null,
      price = null,
    } = opts;
    const tMeta = THREAD_META[card.thread];

    ctx.save();
    // Card shadow
    ctx.fillStyle = selected ? 'rgba(200, 146, 35, 0.34)' : 'rgba(27, 24, 21, 0.18)';
    roundedRect(x + (selected ? -4 : 3), y + (selected ? -4 : 5), w + (selected ? 8 : 0), h + (selected ? 8 : 0), 13);
    ctx.fill();

    // Base warm tapestry swatch
    ctx.fillStyle = playable ? '#FDF8EE' : '#E3D9C7';
    roundedRect(x, y, w, h, 12);
    ctx.fill();

    // Top thread-color woven stripe header
    ctx.save();
    roundedRect(x, y, w, h, 12);
    ctx.clip();
    ctx.fillStyle = tMeta.color;
    ctx.fillRect(x, y, w, 34);
    // Subtle diagonal weave ticks on header
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let sx = x - 20; sx < x + w + 20; sx += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 34);
      ctx.lineTo(sx + 16, y);
      ctx.stroke();
    }
    ctx.restore();

    // Outer ink or gold highlight border
    ctx.strokeStyle = selected || hovered ? PAL.gold : PAL.ink;
    ctx.lineWidth = selected ? 4 : hovered ? 3.5 : 2.5;
    roundedRect(x, y, w, h, 12);
    ctx.stroke();

    // Stitched dashed inner tapestry frame
    ctx.strokeStyle = tMeta.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    roundedRect(x + 6, y + 40, w - 12, h - 46, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Thread badge label in top stripe
    ctx.fillStyle = PAL.cream;
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+ ${tMeta.label} THREAD`, x + w - 11, y + 17);

    // Brass Cost Orb top-left
    const orbX = x + 22;
    const orbY = y + 20;
    ctx.fillStyle = playable ? PAL.gold : '#9A8E7A';
    ctx.beginPath();
    ctx.arc(orbX, orbY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = PAL.cream;
    ctx.font = `800 19px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(card.cost), orbX, orbY + 1);

    // Card Name
    const isTall = h >= 300;
    ctx.fillStyle = card.upgraded ? PAL.sage : PAL.ink;
    ctx.font = `700 ${isTall ? 20 : 16}px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(card.name, x + w / 2, y + (isTall ? 60 : 54));

    // Emblem medallion (drawn canvas icon)
    const medY = y + (isTall ? 132 : 104);
    const medR = isTall ? 44 : 31;
    ctx.fillStyle = tMeta.light;
    ctx.beginPath();
    ctx.arc(x + w / 2, medY, medR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tMeta.color;
    ctx.lineWidth = isTall ? 2.5 : 2;
    ctx.stroke();
    drawVectorIcon(ctx, card.art || card.type, x + w / 2, medY, isTall ? 30 : 22, tMeta.color);

    // Type pill
    const pillY = y + (isTall ? 190 : 142);
    ctx.fillStyle = tMeta.light;
    roundedRect(x + w / 2 - (isTall ? 46 : 38), pillY, isTall ? 92 : 76, isTall ? 24 : 20, 6);
    ctx.fill();
    ctx.fillStyle = tMeta.dark;
    ctx.font = `700 ${isTall ? 12.5 : 11}px ${FONT_SANS}`;
    ctx.fillText(card.type.toUpperCase(), x + w / 2, pillY + (isTall ? 13 : 11));

    // Effect text (with live computed damage if in combat)
    let desc = card.description;
    if (combat && card.effects.damage) {
      const liveDmg = computeCardDamage(combat, card.effects.damage, targetEnemy);
      if (liveDmg !== card.effects.damage) {
        desc = desc.replace(String(card.effects.damage), String(liveDmg));
      }
    }
    const textFont = `600 ${isTall ? 16 : 13.5}px ${FONT_SANS}`;
    const lines = wrapLines(desc, w - 28, textFont);
    ctx.fillStyle = PAL.ink;
    ctx.font = textFont;
    ctx.textAlign = 'center';
    const startTextY = y + (isTall ? 236 : 177) + (lines.length === 1 ? 10 : 0);
    lines.slice(0, 3).forEach((ln, idx) => {
      ctx.fillText(ln, x + w / 2, startTextY + idx * (isTall ? 22 : 17));
    });

    if (isTall) {
      ctx.fillStyle = PAL.muted;
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.fillText(`${card.rarity.toUpperCase()}  ·  +1 ${tMeta.label} THREAD`, x + w / 2, y + h - 20);
    }

    // Hotkey badge bottom-right or Price pill
    if (hotkey !== null) {
      ctx.fillStyle = '#EFE4CE';
      roundedRect(x + w - 28, y + h - 26, 20, 19, 4);
      ctx.fill();
      ctx.strokeStyle = PAL.panelBorder;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PAL.muted;
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.fillText(String(hotkey), x + w - 18, y + h - 16);
    }

    if (price !== null) {
      ctx.fillStyle = PAL.gold;
      roundedRect(x + w / 2 - 36, y + h - 28, 72, 22, 6);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = PAL.cream;
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.fillText(`${price}g`, x + w / 2, y + h - 16);
    }

    ctx.restore();
  }

  /**
   * Draws the Causal Chain Banner across the top of the combat arena.
   */
  function drawCausalBanner(combat) {
    const x = 24;
    const y = 64;
    const w = CANVAS_W - 48;
    const h = 42;
    const filled = combat.loom.currentRow.length;

    ctx.save();
    drawStitchedPanel(x, y, w, h, '#FAF2DF', PAL.gold, 9, false);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    // Step 1
    drawStepPill(x + 14, y + 8, 26, 26, '1', PAL.warp);
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 13.5px ${FONT_SANS}`;
    ctx.fillText('PLAY CARD -> ADD THREAD', x + 48, y + 21);

    // Arrow 1
    drawArrow(x + 258, y + 21, x + 286, y + 21, PAL.gold);

    // Step 2
    drawStepPill(x + 298, y + 8, 26, 26, '2', PAL.weft);
    ctx.fillStyle = PAL.ink;
    ctx.fillText(`3 THREADS COMPLETE ROW (${filled}/${ROW_LENGTH})`, x + 332, y + 21);

    // Mini thread pips right after Step 2
    for (let i = 0; i < ROW_LENGTH; i++) {
      const thr = combat.loom.currentRow[i];
      const px = x + 602 + i * 24;
      ctx.fillStyle = thr ? THREAD_META[thr].color : '#E3D5BC';
      ctx.beginPath();
      ctx.arc(px, y + 21, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Arrow 2
    drawArrow(x + 678, y + 21, x + 706, y + 21, PAL.gold);

    // Step 3
    drawStepPill(x + 718, y + 8, 26, 26, '3', PAL.gold);
    ctx.fillStyle = PAL.warp;
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.fillText('ROW BONUS FIRES + REWRITES ENEMY INTENT!', x + 752, y + 21);

    ctx.restore();
  }

  function drawStepPill(x, y, w, h, num, color) {
    ctx.save();
    ctx.fillStyle = color;
    roundedRect(x, y, w, h, 7);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PAL.cream;
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }

  function drawArrow(x1, y1, x2, y2, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - 6, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9, y2 - 5);
    ctx.lineTo(x2 - 9, y2 + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws the Grand Loom Frame on the left side of the combat arena.
   */
  function drawLoomFrame(state, combat) {
    const x = 24;
    const y = 116;
    const w = 472;
    const h = 384;
    const loom = combat.loom;

    // Determine hovered/selected card for live loom preview
    let previewCard = null;
    if (state.ui.selectedCardIndex !== null && combat.hand[state.ui.selectedCardIndex]) {
      previewCard = combat.hand[state.ui.selectedCardIndex];
    } else if (state.ui.hoverCardIndex !== null && combat.hand[state.ui.hoverCardIndex]) {
      previewCard = combat.hand[state.ui.hoverCardIndex];
    }
    const preview = previewCard ? previewNextThread(loom, previewCard.thread) : null;

    ctx.save();
    // Wooden outer frame
    drawStitchedPanel(x, y, w, h, '#7A5233', PAL.ink, 14, false);
    // Inner parchment loom bed
    ctx.fillStyle = '#F6EFE0';
    roundedRect(x + 14, y + 46, w - 28, h - 60, 8);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Brass loom pegs along top wood rail
    for (let px = x + 36; px <= x + w - 36; px += 44) {
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.arc(px, y + 23, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Header title pill centered on top beam
    ctx.fillStyle = '#2A211C';
    roundedRect(x + 114, y + 9, 244, 28, 8);
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = PAL.cream;
    ctx.font = `700 14px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`THE FATE LOOM  ·  ${loom.currentRow.length}/${ROW_LENGTH} THREADS`, x + w / 2, y + 24);

    // Vertical tension warp strings inside the loom bed
    ctx.strokeStyle = 'rgba(138, 114, 83, 0.25)';
    ctx.lineWidth = 1.5;
    for (let sx = x + 36; sx <= x + w - 36; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 52);
      ctx.lineTo(sx, y + h - 82);
      ctx.stroke();
    }

    // Completed Tapestry Rows (up to last 2 visible above active row)
    const recentRows = loom.completedRows.slice(-2);
    let rowY = y + 60;
    if (recentRows.length === 0) {
      ctx.fillStyle = PAL.muted;
      ctx.font = `italic 13px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText('Weave 3 cards to finish your first Tapestry Row', x + w / 2, rowY + 26);
    } else {
      for (const r of recentRows) {
        drawCompletedRowBar(x + 26, rowY, w - 52, 42, r);
        rowY += 50;
      }
    }

    // === ACTIVE WEAVING ROW (prominent centerpiece!) ===
    const activeY = y + 174;
    const activeH = 96;
    const flash = loom.lastFlash > 0;

    ctx.fillStyle = flash ? '#FBF0C9' : '#EFE3CB';
    roundedRect(x + 24, activeY, w - 48, activeH, 10);
    ctx.fill();
    ctx.strokeStyle = flash ? PAL.gold : PAL.ink;
    ctx.lineWidth = flash ? 3.5 : 2.2;
    ctx.stroke();

    ctx.fillStyle = PAL.ink;
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText('ACTIVE WEAVING ROW', x + 36, activeY + 16);

    ctx.textAlign = 'right';
    ctx.fillStyle = loom.currentRow.length === 2 ? PAL.warp : PAL.muted;
    ctx.font = `700 12px ${FONT_SANS}`;
    const statusTxt = preview && preview.willComplete
      ? `COMPLETES: ${preview.result.title}!`
      : loom.currentRow.length === 2
        ? '1 MORE CARD COMPLETES ROW!'
        : `ADD ${ROW_LENGTH - loom.currentRow.length} MORE THREADS`;
    ctx.fillText(statusTxt, x + w - 36, activeY + 16);

    // 3 large thread slots
    const slotW = 124;
    const slotH = 54;
    const slotGap = 14;
    const slotsStartX = x + (w - (slotW * 3 + slotGap * 2)) / 2;
    const slotY = activeY + 30;

    for (let i = 0; i < ROW_LENGTH; i++) {
      const sx = slotsStartX + i * (slotW + slotGap);
      const thr = loom.currentRow[i];
      const isPreviewSlot = !thr && i === loom.currentRow.length && previewCard;

      if (thr) {
        const meta = THREAD_META[thr];
        ctx.fillStyle = meta.color;
        roundedRect(sx, slotY, slotW, slotH, 9);
        ctx.fill();
        // Woven horizontal braid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        for (let ly = slotY + 12; ly < slotY + slotH - 6; ly += 10) {
          ctx.beginPath();
          ctx.moveTo(sx + 8, ly);
          ctx.lineTo(sx + slotW - 8, ly);
          ctx.stroke();
        }
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 2.5;
        roundedRect(sx, slotY, slotW, slotH, 9);
        ctx.stroke();

        ctx.fillStyle = PAL.cream;
        ctx.font = `800 15px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.label, sx + slotW / 2, slotY + slotH / 2 + 1);
      } else if (isPreviewSlot) {
        const meta = THREAD_META[previewCard.thread];
        ctx.fillStyle = meta.light;
        roundedRect(sx, slotY, slotW, slotH, 9);
        ctx.fill();
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        roundedRect(sx, slotY, slotW, slotH, 9);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = meta.dark;
        ctx.font = `700 13px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+ ${meta.label}?`, sx + slotW / 2, slotY + slotH / 2);
      } else {
        ctx.fillStyle = i === loom.currentRow.length ? '#FBF3DD' : '#F6EFE0';
        roundedRect(sx, slotY, slotW, slotH, 9);
        ctx.fill();
        ctx.strokeStyle = i === loom.currentRow.length ? PAL.gold : '#B7A484';
        ctx.lineWidth = i === loom.currentRow.length ? 2.5 : 1.8;
        ctx.setLineDash([5, 4]);
        roundedRect(sx, slotY, slotW, slotH, 9);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = i === loom.currentRow.length ? '#8E6412' : '#9B8A72';
        ctx.font = `700 12px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(i === loom.currentRow.length ? 'NEXT SLOT' : `SLOT ${i + 1}`, sx + slotW / 2, slotY + slotH / 2);
      }
    }

    // Active Row Banner notification (if just completed or shot preset banner)
    if (loom.lastBanner && loom.lastBanner.timer > 0) {
      const b = loom.lastBanner;
      ctx.fillStyle = b.color || PAL.gold;
      roundedRect(x + 24, y + 282, w - 48, 34, 8);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PAL.cream;
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${b.title}: ${b.detail}`, x + w / 2, y + 299);
    }

    // Row Pattern Guide (bottom of loom)
    const guideY = y + 326;
    const guides = [
      { label: '3x WARP', sub: '14 AoE + Halve', color: PAL.warp },
      { label: '3x WEFT', sub: '14 Blk + Draw 2', color: PAL.weft },
      { label: '3x GOLD', sub: '+2E, +6HP, Stun', color: PAL.gold },
      { label: 'MIXED', sub: 'Rewrite Intent!', color: '#6E3B7B' },
    ];
    const gw = 104;
    const ggap = 6;
    const gx0 = x + (w - (gw * 4 + ggap * 3)) / 2;
    guides.forEach((g, idx) => {
      const gx = gx0 + idx * (gw + ggap);
      ctx.fillStyle = '#EFE5D0';
      roundedRect(gx, guideY, gw, 44, 6);
      ctx.fill();
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = g.color;
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(g.label, gx + gw / 2, guideY + 15);
      ctx.fillStyle = PAL.ink;
      ctx.font = `600 10.5px ${FONT_SANS}`;
      ctx.fillText(g.sub, gx + gw / 2, guideY + 32);
    });

    ctx.restore();
  }

  function drawCompletedRowBar(x, y, w, h, row) {
    ctx.save();
    ctx.fillStyle = '#EFE4CE';
    roundedRect(x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = row.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Three woven thread chips on left
    row.threads.forEach((t, idx) => {
      const cx = x + 10 + idx * 34;
      ctx.fillStyle = THREAD_META[t].color;
      roundedRect(cx, y + 9, 28, 24, 5);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // Pattern title & effect summary
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = row.color;
    ctx.font = `800 12.5px ${FONT_SANS}`;
    ctx.fillText(row.title, x + 122, y + 14);
    ctx.fillStyle = PAL.ink;
    ctx.font = `600 11.5px ${FONT_SANS}`;
    ctx.fillText(row.short, x + 122, y + 30);
    ctx.restore();
  }

  /**
   * Draws the right-hand Battlefield (Player Weaver + 1..3 Enemies with Intent & Rewritten Badges).
   */
  function drawBattlefield(state, combat, hitboxes) {
    const stageX = 516;
    const stageY = 116;
    const stageW = 740;
    const stageH = 384;

    ctx.save();
    drawStitchedPanel(stageX, stageY, stageW, stageH, '#F8F1E1', PAL.panelBorder, 14, true);

    // Woven tapestry rug backdrop
    ctx.fillStyle = '#EDE0C6';
    ctx.beginPath();
    ctx.ellipse(stageX + stageW / 2, stageY + 305, 330, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D5C2A1';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Turn badge top-left of battlefield
    ctx.fillStyle = '#2B231E';
    roundedRect(stageX + 14, stageY + 12, 114, 28, 7);
    ctx.fill();
    ctx.fillStyle = PAL.goldSoft;
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`TURN ${combat.turn}`, stageX + 71, stageY + 26);

    // === PLAYER WEAVER (left side of stage) ===
    const px = stageX + 108;
    const py = stageY + 210;
    drawPlayerWeaver(ctx, px, py, 1.24, state.time);

    // Player Name Plate (matches enemy name baseline & weight)
    ctx.fillStyle = PAL.weft;
    ctx.font = `700 15.5px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('YOU - WEAVER', px, stageY + 298);

    // Player HP bar + Block + Status pills
    drawHealthBar(px - 68, stageY + 312, 136, 20, combat.player.hp, combat.player.maxHp, PAL.warp, `${combat.player.hp}/${combat.player.maxHp}`);
    if (combat.player.block > 0) {
      drawBlockBadge(px - 74, stageY + 322, combat.player.block);
    }
    drawStatusRow(px, stageY + 344, combat.player.statuses, combat.player.powers);

    // === ENEMIES ===
    const enemies = combat.enemies;
    const count = enemies.length;
    const areaLeft = stageX + 216;
    const areaW = stageW - 232;
    const slotW = areaW / Math.max(1, count);

    const selectedCard =
      state.ui.selectedCardIndex !== null ? combat.hand[state.ui.selectedCardIndex] : null;
    const targetingEnemy = selectedCard && selectedCard.target === 'enemy';

    enemies.forEach((enemy, idx) => {
      if (enemy.hp <= 0) return;
      const ex = areaLeft + slotW * (idx + 0.5);
      const ey = stageY + 226;
      const isHovered = state.ui.hoverEnemyUid === enemy.uid;
      const isSelectedTarget = targetingEnemy && (isHovered || state.ui.targetEnemyUid === enemy.uid);

      // Targeting reticle when selecting an attack card
      if (targetingEnemy) {
        ctx.save();
        ctx.strokeStyle = isSelectedTarget ? PAL.warp : 'rgba(184, 41, 61, 0.45)';
        ctx.lineWidth = isSelectedTarget ? 3.5 : 2;
        ctx.setLineDash([6, 4]);
        roundedRect(ex - 96, stageY + 20, 192, 344, 12);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // === INTENT BADGE ABOVE ENEMY ===
      drawIntentBadge(ex, stageY + 62, enemy, count);

      // === ENEMY TAPESTRY SPRITE ===
      const spriteScale = enemy.isBoss ? 1.12 : count === 3 ? 0.85 : 0.98;
      drawEnemySprite(ctx, enemy.id, ex, ey, spriteScale, state.time, enemy.shakeTimer);

      // === NAME, HP BAR, BLOCK, STATUSES ===
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 15px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(enemy.name, ex, stageY + 298);

      drawHealthBar(ex - 72, stageY + 312, 144, 20, enemy.hp, enemy.maxHp, '#A32436', `${enemy.hp}/${enemy.maxHp}`);
      if (enemy.block > 0) {
        drawBlockBadge(ex - 78, stageY + 322, enemy.block);
      }
      drawStatusRow(ex, stageY + 344, enemy.statuses, null);

      hitboxes.push({
        id: 'enemy',
        x: ex - 92,
        y: stageY + 22,
        w: 184,
        h: 340,
        data: enemy,
      });
    });

    ctx.restore();
  }

  function drawIntentBadge(cx, cy, enemy, enemyCount = 2) {
    const it = enemy.intent;
    const str = enemy.statuses.strength || 0;
    const weak = enemy.statuses.weak || 0;
    const shortNow = describeIntentShort(it, str, weak);

    ctx.save();
    if (enemy.rewrittenFrom) {
      // === REWRITTEN INTENT BADGE: Large, bold, thumbnail-readable Strikethrough -> Arrow -> Golden Badge ===
      const badgeScale = enemyCount >= 3 ? 0.84 : 1.0;
      ctx.translate(cx, cy);
      ctx.scale(badgeScale, badgeScale);

      const origTxt = describeIntentShort(enemy.rewrittenFrom, str, weak);
      const bw = 256;
      const bh = 68;
      const bx = -bw / 2;
      const by = -bh / 2;

      // Subtle warm drop shadow
      ctx.fillStyle = 'rgba(27, 24, 21, 0.14)';
      roundedRect(bx + 2, by + 4, bw, bh, 12);
      ctx.fill();

      ctx.fillStyle = '#FFF6D6';
      roundedRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 3.6;
      ctx.stroke();

      // Bold top header ribbon "INTENT REWRITTEN"
      ctx.fillStyle = '#B87B12';
      roundedRect(-86, by - 13, 172, 23, 6);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = PAL.cream;
      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('INTENT REWRITTEN', 0, by - 1);

      // Left: high-contrast recessed pill for crossed-out original intent
      const origX = bx + 11;
      const origY = -12;
      const origPillW = 84;
      const origPillH = 38;
      ctx.fillStyle = '#F7D8DD';
      roundedRect(origX, origY, origPillW, origPillH, 8);
      ctx.fill();
      ctx.strokeStyle = PAL.warp;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawVectorIcon(ctx, iconForIntent(enemy.rewrittenFrom), origX + 20, origY + 19, 11, '#5A2B32');
      ctx.fillStyle = PAL.ink;
      ctx.font = `800 22px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(origTxt, origX + 36, origY + 20);

      // Crisp bold crimson strikethrough (cleanly bisects without obscuring the numerals)
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#C91D35';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(origX + 8, origY + 24);
      ctx.lineTo(origX + origPillW - 8, origY + 14);
      ctx.stroke();

      // Bold middle arrow
      const arrX1 = origX + origPillW + 6;
      const arrX2 = arrX1 + 24;
      ctx.strokeStyle = PAL.ink;
      ctx.fillStyle = PAL.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(arrX1, origY + 19);
      ctx.lineTo(arrX2 - 7, origY + 19);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(arrX2, origY + 19);
      ctx.lineTo(arrX2 - 11, origY + 11);
      ctx.lineTo(arrX2 - 11, origY + 27);
      ctx.closePath();
      ctx.fill();

      // Right: big bold golden rewritten intent pill
      const newX = arrX2 + 6;
      const newW = 114;
      const newFill = it.stunned ? PAL.gold : PAL.weft;
      ctx.fillStyle = newFill;
      roundedRect(newX, origY, newW, origPillH, 8);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawVectorIcon(ctx, iconForIntent(it), newX + 19, origY + 19, 11, PAL.cream);
      ctx.fillStyle = PAL.cream;
      ctx.font = `800 15px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(shortNow, newX + 34, origY + 20);
    } else {
      // === NORMAL INTENT BADGE ===
      const isAtk = it.kind === 'attack' || it.kind === 'multi';
      const isDef = it.kind === 'defend';
      const fill = isAtk ? PAL.warpSoft : isDef ? PAL.weftSoft : PAL.goldSoft;
      const accent = isAtk ? PAL.warp : isDef ? PAL.weft : '#8A5A10';
      const bw = 136;
      const bh = 42;
      const bx = cx - bw / 2;
      const by = cy - bh / 2;

      ctx.fillStyle = fill;
      roundedRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      drawVectorIcon(ctx, iconForIntent(it), bx + 24, cy, 13, accent);
      ctx.fillStyle = PAL.ink;
      ctx.font = `800 16px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(isAtk ? `${shortNow} DMG` : shortNow, bx + 44, cy - 5);

      ctx.fillStyle = PAL.muted;
      ctx.font = `600 10.5px ${FONT_SANS}`;
      ctx.fillText(it.label || it.kind.toUpperCase(), bx + 44, cy + 12);
    }
    ctx.restore();
  }

  function iconForIntent(intent) {
    if (!intent) return 'star';
    if (intent.stunned || intent.kind === 'stunned') return 'stunned';
    if (intent.kind === 'attack' || intent.kind === 'multi') return 'sword';
    if (intent.kind === 'defend') return 'shield';
    if (intent.kind === 'buff') return 'spiral';
    if (intent.kind === 'debuff') return 'hex';
    return 'star';
  }

  function drawHealthBar(x, y, w, h, cur, max, fill, label) {
    ctx.save();
    ctx.fillStyle = '#3B302A';
    roundedRect(x, y, w, h, 7);
    ctx.fill();

    const pct = Math.max(0, Math.min(1, cur / Math.max(1, max)));
    if (pct > 0) {
      ctx.fillStyle = fill;
      roundedRect(x + 2, y + 2, Math.max(6, (w - 4) * pct), h - 4, 5);
      ctx.fill();
    }

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    roundedRect(x, y, w, h, 7);
    ctx.stroke();

    ctx.fillStyle = PAL.cream;
    ctx.font = `700 12.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }

  function drawBlockBadge(cx, cy, blockVal) {
    ctx.save();
    const r = 17;
    ctx.translate(cx, cy);
    ctx.fillStyle = PAL.weft;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(r * 0.82, -r * 0.56);
    ctx.lineTo(r * 0.7, r * 0.24);
    ctx.quadraticCurveTo(0, r * 0.96, 0, r * 0.96);
    ctx.quadraticCurveTo(0, r * 0.96, -r * 0.7, r * 0.24);
    ctx.lineTo(-r * 0.82, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.cream;
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(blockVal), 0, 1);
    ctx.restore();
  }

  function drawStatusRow(cx, y, statuses, powers) {
    const items = [];
    if (statuses.strength > 0) items.push({ key: 'STR', val: statuses.strength, color: PAL.warp, icon: 'flame' });
    if (statuses.thorns > 0) items.push({ key: 'THN', val: statuses.thorns, color: '#6E3B7B', icon: 'thorns' });
    if (statuses.regen > 0) items.push({ key: 'REG', val: statuses.regen, color: PAL.sage, icon: 'heart' });
    if (statuses.vulnerable > 0) items.push({ key: 'VUL', val: statuses.vulnerable, color: '#B05218', icon: 'hex' });
    if (statuses.weak > 0) items.push({ key: 'WEK', val: statuses.weak, color: '#4B5B6B', icon: 'droplet' });
    if (powers && powers.blockPerRow > 0) items.push({ key: 'ROW+B', val: powers.blockPerRow, color: PAL.weft, icon: 'loom' });
    if (powers && powers.damagePerRow > 0) items.push({ key: 'ROW+D', val: powers.damagePerRow, color: PAL.gold, icon: 'star' });
    if (!items.length) return;

    const pillW = 60;
    const gap = 6;
    const startX = cx - (items.length * pillW + (items.length - 1) * gap) / 2;
    ctx.save();
    items.slice(0, 3).forEach((s, idx) => {
      const px = startX + idx * (pillW + gap);
      ctx.fillStyle = '#FFF8EA';
      roundedRect(px, y, pillW, 22, 6);
      ctx.fill();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawVectorIcon(ctx, s.icon, px + 11, y + 11, 7, s.color);
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 10.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${s.key} ${s.val}`, px + 21, y + 11);
    });
    ctx.restore();
  }

  /**
   * Draws the Bottom Combat Tray: Energy Orb, Draw Pile, 5-card Hand, End Turn, Discard/Exhaust.
   */
  function drawBottomTray(state, combat, hitboxes) {
    ctx.save();
    // Subtle lower shelf backdrop
    ctx.fillStyle = PAL.bgDeep;
    ctx.fillRect(0, 510, CANVAS_W, 290);
    ctx.fillStyle = PAL.panelBorder;
    ctx.fillRect(0, 510, CANVAS_W, 3);

    // === ENERGY ORB (left) ===
    const ex = 84;
    const ey = 580;
    ctx.fillStyle = '#3B2D22';
    ctx.beginPath();
    ctx.arc(ex, ey, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = combat.player.energy > 0 ? PAL.gold : '#8C7E6B';
    ctx.beginPath();
    ctx.arc(ex, ey, 39, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.cream;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PAL.cream;
    ctx.font = `800 28px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${combat.player.energy}/${combat.player.maxEnergy}`, ex, ey - 2);
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF1C9';
    ctx.fillText('ENERGY', ex, ey + 21);

    // === DRAW PILE (bottom-left) ===
    drawPileWidget(26, 652, 116, 116, 'DRAW PILE', combat.drawPile.length, PAL.weft);

    // === HAND OF CARDS (center) ===
    const hand = combat.hand;
    const cardW = 172;
    const cardH = 246;
    const availW = 944;
    const gap = hand.length > 1
      ? Math.min(18, Math.floor((availW - hand.length * cardW) / (hand.length - 1)))
      : 0;
    const totalW = hand.length * cardW + Math.max(0, hand.length - 1) * gap;
    const startX = 162 + (availW - totalW) / 2;
    const baseY = 534;

    const targetEnemy = getLivingEnemies(combat).find((e) => e.uid === state.ui.targetEnemyUid) || getLivingEnemies(combat)[0];

    hand.forEach((card, idx) => {
      const cx = startX + idx * (cardW + gap);
      const isSelected = state.ui.selectedCardIndex === idx;
      const isHovered = state.ui.hoverCardIndex === idx;
      const lift = isSelected ? -20 : isHovered ? -14 : 0;
      const cy = baseY + lift;
      const playable = canPlayCard(combat, card);

      drawCard(card, cx, cy, cardW, cardH, {
        playable,
        selected: isSelected,
        hovered: isHovered,
        hotkey: idx < 5 ? idx + 1 : null,
        combat,
        targetEnemy,
      });

      hitboxes.push({
        id: 'hand_card',
        x: cx,
        y: cy,
        w: cardW,
        h: cardH,
        data: { index: idx, card },
      });
    });

    // === END TURN BUTTON & DISCARD / EXHAUST (right) ===
    drawButton(hitboxes, 'end_turn', 1118, 536, 138, 78, 'END TURN', {
      fill: PAL.warp,
      sublabel: 'Enter Key',
      fontSize: 18,
      hovered: state.ui.hoverId === 'end_turn',
    });

    drawPileWidget(1126, 636, 122, 62, 'DISCARD', combat.discardPile.length, '#6E4B3A', true);
    drawPileWidget(1126, 708, 122, 62, 'EXHAUST', combat.exhaustPile.length, '#4F4A45', true);

    ctx.restore();
  }

  function drawPileWidget(x, y, w, h, label, count, color, compact = false) {
    ctx.save();
    drawStitchedPanel(x, y, w, h, PAL.panel, PAL.ink, 10, false);
    ctx.fillStyle = color;
    roundedRect(x + 6, y + 6, compact ? 42 : w - 12, compact ? h - 12 : 42, 7);
    ctx.fill();

    ctx.fillStyle = PAL.cream;
    ctx.font = `800 ${compact ? 20 : 24}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (compact) {
      ctx.fillText(String(count), x + 27, y + h / 2 + 1);
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 12px ${FONT_SANS}`;
      ctx.fillText(label, x + 84, y + h / 2 + 1);
    } else {
      ctx.fillText(String(count), x + w / 2, y + 28);
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.fillText(label, x + w / 2, y + 72);
      ctx.fillStyle = PAL.muted;
      ctx.font = `600 11px ${FONT_SANS}`;
      ctx.fillText('Cards left', x + w / 2, y + 92);
    }
    ctx.restore();
  }

  /**
   * Draws flying card animations & floating damage/block numbers.
   */
  function drawAnimations(state) {
    for (const fx of state.vfx) {
      ctx.save();
      if (fx.kind === 'fly_thread') {
        const t = fx.t;
        const x = fx.x0 + (fx.x1 - fx.x0) * t;
        const y = fx.y0 + (fx.y1 - fx.y0) * t - Math.sin(t * Math.PI) * 70;
        const meta = THREAD_META[fx.thread];
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(fx.x0, fx.y0);
        ctx.quadraticCurveTo((fx.x0 + fx.x1) / 2, Math.min(fx.y0, fx.y1) - 90, x, y);
        ctx.stroke();
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (fx.kind === 'float_text') {
        const alpha = Math.max(0, 1 - fx.t);
        ctx.globalAlpha = alpha;
        ctx.font = `800 24px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = PAL.ink;
        ctx.strokeText(fx.text, fx.x, fx.y - fx.t * 48);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, fx.x, fx.y - fx.t * 48);
      }
      ctx.restore();
    }
  }

  // ==================== MAP SCREEN (2-map.jpg) ====================
  function drawMapScreen(state, hitboxes) {
    const run = state.run;
    const rooms = run.rooms;
    const reachable = new Set(getReachableRoomIds(rooms, run.currentRoomId));

    drawTopBar(state, hitboxes);

    ctx.save();
    // Map parchment scroll frame
    drawStitchedPanel(28, 76, CANVAS_W - 56, 620, '#FBF5E8', PAL.ink, 16, true);

    // Header
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 28px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAPESTRY OF THE REALM  ·  15 ROOMS ACROSS 3 ACTS', CANVAS_W / 2, 116);

    // Act divider banners
    const actCols = [
      { act: 1, x0: 60, x1: 422, bg: 'rgba(200, 146, 35, 0.08)' },
      { act: 2, x0: 432, x1: 844, bg: 'rgba(184, 41, 61, 0.07)' },
      { act: 3, x0: 854, x1: 1220, bg: 'rgba(30, 58, 110, 0.08)' },
    ];
    for (const sec of actCols) {
      ctx.fillStyle = sec.bg;
      roundedRect(sec.x0, 146, sec.x1 - sec.x0, 466, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(138, 114, 83, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = PAL.muted;
      ctx.font = `700 14px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText(ACT_NAMES[sec.act - 1].toUpperCase(), (sec.x0 + sec.x1) / 2, 170);
    }

    // Compute exact node coordinates across 9 columns (cols 0..8)
    const colXs = [118, 240, 362, 496, 634, 772, 912, 1044, 1164];
    const rowY = (r) => (r === 0.5 ? 386 : r === 0 ? 286 : 486);
    const pos = {};
    for (const r of rooms) {
      pos[r.id] = { x: colXs[r.col], y: rowY(r.row) };
    }

    // Draw stitched connecting edges
    for (const r of rooms) {
      const p1 = pos[r.id];
      for (const nid of r.next) {
        const p2 = pos[nid];
        const target = rooms.find((x) => x.id === nid);
        const traversed = r.visited && target && target.visited;
        const avail = r.id === run.currentRoomId && reachable.has(nid);

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        const mx = (p1.x + p2.x) / 2;
        ctx.bezierCurveTo(mx, p1.y, mx, p2.y, p2.x, p2.y);

        if (traversed) {
          ctx.strokeStyle = PAL.gold;
          ctx.lineWidth = 5;
          ctx.setLineDash([]);
        } else if (avail) {
          ctx.strokeStyle = PAL.warp;
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 5]);
        } else {
          ctx.strokeStyle = '#B7A484';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 5]);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw each room node
    for (const r of rooms) {
      const p = pos[r.id];
      const meta = ROOM_META[r.type];
      const isCurrent = r.id === run.currentRoomId;
      const isReachable = reachable.has(r.id);
      const isHovered = state.ui.hoverRoomId === r.id;
      const rad = r.type === 'boss' ? 40 : 31;

      // Pulsing halo for reachable or current node
      if (isReachable || isCurrent) {
        const pulse = Math.sin(state.time * 4) * 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad + 9 + (isReachable ? pulse : 0), 0, Math.PI * 2);
        ctx.fillStyle = isCurrent ? 'rgba(200, 146, 35, 0.30)' : 'rgba(184, 41, 61, 0.24)';
        ctx.fill();
        ctx.strokeStyle = isCurrent ? PAL.gold : PAL.warp;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Main circular node medallion
      ctx.fillStyle = r.cleared ? '#E8DEC7' : meta.fill;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isHovered && isReachable ? PAL.gold : isCurrent ? PAL.gold : PAL.ink;
      ctx.lineWidth = isCurrent || (isHovered && isReachable) ? 4 : 2.5;
      ctx.stroke();

      // Room vector icon
      const iconName =
        r.type === 'battle' ? 'sword' :
        r.type === 'elite' ? 'elite' :
        r.type === 'rest' ? 'rest' :
        r.type === 'shop' ? 'shop' :
        r.type === 'event' ? 'event' :
        r.type === 'treasure' ? 'chest' : 'boss';
      drawVectorIcon(ctx, iconName, p.x, p.y, r.type === 'boss' ? 20 : 15, r.cleared ? '#7A6F60' : meta.color);

      // Room index number pill top-left
      ctx.fillStyle = isCurrent ? PAL.gold : PAL.ink;
      ctx.beginPath();
      ctx.arc(p.x - rad * 0.72, p.y - rad * 0.72, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.cream;
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(r.id), p.x - rad * 0.72, p.y - rad * 0.72 + 0.5);

      // Cleared checkmark tag or Current tag
      if (isCurrent) {
        ctx.fillStyle = PAL.gold;
        roundedRect(p.x - 42, p.y - rad - 34, 84, 19, 5);
        ctx.fill();
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PAL.cream;
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.fillText('YOU ARE HERE', p.x, p.y - rad - 24.5);
      }

      // Label + room title below node
      ctx.fillStyle = meta.color;
      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.fillText(meta.short, p.x, p.y + rad + 15);
      ctx.fillStyle = PAL.ink;
      ctx.font = `600 11.5px ${FONT_SANS}`;
      ctx.fillText(r.title, p.x, p.y + rad + 31);

      if (isReachable) {
        hitboxes.push({
          id: 'map_room',
          x: p.x - rad - 8,
          y: p.y - rad - 8,
          w: (rad + 8) * 2,
          h: (rad + 8) * 2 + 26,
          data: r,
        });
      }
    }

    // Legend & instruction footer
    const legendTypes = ['battle', 'elite', 'rest', 'shop', 'event', 'treasure', 'boss'];
    let lx = 84;
    const ly = 656;
    for (const t of legendTypes) {
      const m = ROOM_META[t];
      const icon = t === 'battle' ? 'sword' : t === 'treasure' ? 'chest' : t;
      drawVectorIcon(ctx, icon, lx, ly, 11, m.color);
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(m.label, lx + 18, ly + 1);
      lx += 118;
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = PAL.warp;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText('Click a glowing room to advance along the weave ->', CANVAS_W - 58, ly + 1);

    // Bottom Run Summary Bar
    drawStitchedPanel(28, 712, CANVAS_W - 56, 68, '#EFE3CC', PAL.panelBorder, 12, false);
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(
      `Rooms Cleared: ${run.stats.roomsCleared}/15   ·   Rows Woven: ${run.stats.rowsWoven}   ·   Intents Rewritten: ${run.stats.intentsRewritten}   ·   Deck: ${run.deck.length} Cards`,
      54,
      747
    );

    ctx.restore();
  }

  // ==================== REWARD SCREEN (3-reward.jpg) ====================
  function drawRewardScreen(state, hitboxes) {
    const reward = state.reward;
    drawTopBar(state, hitboxes);

    ctx.save();
    drawStitchedPanel(72, 86, CANVAS_W - 144, 676, '#FBF5E8', PAL.ink, 18, true);

    // Victory Ribbon Banner
    ctx.fillStyle = PAL.gold;
    roundedRect(CANVAS_W / 2 - 230, 114, 460, 50, 12);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    drawVectorIcon(ctx, 'crown', CANVAS_W / 2 - 196, 139, 14, PAL.cream);
    drawVectorIcon(ctx, 'crown', CANVAS_W / 2 + 196, 139, 14, PAL.cream);

    ctx.fillStyle = PAL.cream;
    ctx.font = `700 24px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VICTORY  ·  CHOOSE 1 CARD', CANVAS_W / 2, 140);

    // Rewards summary chips (Gold + Relic if elite/treasure)
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 16px ${FONT_SANS}`;
    const relicBonus = reward.relic ? `   ·   Relic Claimed: ${reward.relic.name}` : '';
    ctx.fillText(
      `Spoils Earned: +${reward.gold} Gold${relicBonus}   ·   Current Deck: ${state.run.deck.length} Cards`,
      CANVAS_W / 2,
      194
    );

    // 3 Large Draftable Tapestry Cards
    const cardW = 248;
    const cardH = 344;
    const gap = 46;
    const startX = (CANVAS_W - (cardW * 3 + gap * 2)) / 2;
    const cardY = 236;

    reward.cards.forEach((card, idx) => {
      const cx = startX + idx * (cardW + gap);
      const isHovered = state.ui.hoverRewardIndex === idx;
      const cy = cardY + (isHovered ? -12 : 0);

      drawCard(card, cx, cy, cardW, cardH, {
        playable: true,
        hovered: isHovered,
        hotkey: idx + 1,
      });

      // Thread synergy hint pill below card
      const tMeta = THREAD_META[card.thread];
      ctx.fillStyle = tMeta.light;
      roundedRect(cx, cardY + cardH + 14, cardW, 32, 8);
      ctx.fill();
      ctx.strokeStyle = tMeta.color;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = tMeta.dark;
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(`Weaves ${tMeta.label} Thread  ·  Click to Draft`, cx + cardW / 2, cardY + cardH + 31);

      hitboxes.push({
        id: 'reward_card',
        x: cx,
        y: cy,
        w: cardW,
        h: cardH + 46,
        data: { index: idx, card },
      });
    });

    // Skip button
    drawButton(hitboxes, 'reward_skip', CANVAS_W / 2 - 120, 668, 240, 56, 'SKIP DRAFT -> MAP', {
      fill: '#4C433C',
      fontSize: 16,
      hovered: state.ui.hoverId === 'reward_skip',
    });

    ctx.restore();
  }

  // ==================== START SCREEN (4-start.jpg) ====================
  function drawStartScreen(state, hitboxes) {
    ctx.save();
    // Outer tapestry border frame
    drawStitchedPanel(36, 28, CANVAS_W - 72, CANVAS_H - 56, '#FAF3E4', PAL.ink, 18, true);

    // Decorative corner thread medallions
    drawVectorIcon(ctx, 'spool', 78, 70, 18, PAL.warp);
    drawVectorIcon(ctx, 'spool', CANVAS_W - 78, 70, 18, PAL.weft);
    drawVectorIcon(ctx, 'shears', 78, CANVAS_H - 70, 18, PAL.gold);
    drawVectorIcon(ctx, 'needle', CANVAS_W - 78, CANVAS_H - 70, 18, PAL.warp);

    // Top eyebrow badge
    ctx.fillStyle = PAL.weft;
    roundedRect(CANVAS_W / 2 - 280, 52, 560, 32, 8);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PAL.cream;
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ROGUELIKE TAPESTRY DECKBUILDER  ·  36 CARDS  ·  15 ROOMS  ·  10 FOES', CANVAS_W / 2, 68);

    // Main Title
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 62px ${FONT_SERIF}`;
    ctx.fillText('LOOM OF FATES', CANVAS_W / 2, 134);

    // Subtitle
    ctx.fillStyle = PAL.warp;
    ctx.font = `700 22px ${FONT_SERIF}`;
    ctx.fillText('Weave Cards, Complete the Row, Rewrite Their Intent', CANVAS_W / 2, 178);

    // === CENTERPIECE LOOM TAPESTRY ILLUSTRATION ===
    drawTitleLoomArt(CANVAS_W / 2, 344, state.time);

    // === 3-STEP VISUAL CAUSAL DIAGRAM ===
    const diagY = 496;
    const boxW = 336;
    const boxH = 114;
    const gap = 40;
    const x0 = (CANVAS_W - (boxW * 3 + gap * 2)) / 2;

    const steps = [
      {
        num: '1',
        title: 'PLAY A CARD',
        line1: 'Adds a Warp (Crimson),',
        line2: 'Weft (Indigo) or Gold Thread.',
        color: PAL.warp,
        icon: 'spool',
      },
      {
        num: '2',
        title: 'COMPLETE 3-THREAD ROW',
        line1: 'Pure rows unleash huge bonuses;',
        line2: 'Mixed rows trigger Fate Rewrite.',
        color: PAL.weft,
        icon: 'loom',
      },
      {
        num: '3',
        title: 'REWRITE ENEMY INTENT',
        line1: 'Crosses out enemy attacks into',
        line2: 'Stunned, Defends, or Halved!',
        color: PAL.gold,
        icon: 'star',
      },
    ];

    steps.forEach((st, idx) => {
      const bx = x0 + idx * (boxW + gap);
      drawStitchedPanel(bx, diagY, boxW, boxH, '#FFF9EE', st.color, 12, false);
      drawStepPill(bx + 14, diagY + 14, 30, 30, st.num, st.color);
      drawVectorIcon(ctx, st.icon, bx + boxW - 32, diagY + 30, 16, st.color);

      ctx.fillStyle = st.color;
      ctx.font = `800 15px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.title, bx + 54, diagY + 29);

      ctx.fillStyle = PAL.ink;
      ctx.font = `600 14px ${FONT_SANS}`;
      ctx.fillText(st.line1, bx + 18, diagY + 66);
      ctx.fillText(st.line2, bx + 18, diagY + 88);

      if (idx < 2) {
        drawArrow(bx + boxW + 6, diagY + boxH / 2, bx + boxW + gap - 6, diagY + boxH / 2, PAL.gold);
      }
    });

    // Primary CTA buttons
    drawButton(hitboxes, 'start_run', CANVAS_W / 2 - 266, 642, 250, 68, 'START NEW RUN', {
      fill: PAL.warp,
      sublabel: 'Begin at Act I · 15 Rooms',
      fontSize: 21,
      hovered: state.ui.hoverId === 'start_run',
    });
    drawButton(hitboxes, 'open_help', CANVAS_W / 2 + 16, 642, 250, 68, 'HOW TO PLAY', {
      fill: PAL.weft,
      sublabel: 'Loom Rows, Relics & Keys',
      fontSize: 20,
      hovered: state.ui.hoverId === 'open_help',
    });

    // Best run footer note
    ctx.fillStyle = PAL.muted;
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    const best = state.bestRun;
    const footer = best
      ? `Best Run: ${best.won ? 'VICTORY' : `Room ${best.roomsCleared}/15`}  ·  ${best.rowsWoven} Rows Woven  ·  Keys: 1-5 Cards · Enter End Turn · M Sound`
      : '12 Relics · Upgrades & Shops · Keyboard: 1-5 Cards · Enter End Turn · Esc Cancel · M Sound';
    ctx.fillText(footer, CANVAS_W / 2, 738);

    ctx.restore();
  }

  function drawTitleLoomArt(cx, cy, time) {
    ctx.save();
    // Side tapestry creatures peeking beside the grand centerpiece loom
    drawEnemySprite(ctx, 'thimble_knight', cx - 355, cy + 16, 0.92, time, 0);
    drawEnemySprite(ctx, 'unraveler', cx + 355, cy + 16, 0.88, time, 0);

    // Grand Wooden Loom Frame with projecting mortise-and-tenon beams
    const lw = 486;
    const lh = 250;
    const lx = cx - lw / 2;
    const ly = cy - lh / 2;

    // Subtle drop shadow under frame
    ctx.fillStyle = 'rgba(27, 24, 21, 0.14)';
    roundedRect(lx + 4, ly + 6, lw, lh, 10);
    ctx.fill();

    // Inner parchment loom bed
    ctx.fillStyle = '#F7EFE0';
    ctx.fillRect(lx + 18, ly + 22, lw - 36, lh - 44);

    // Side upright wooden posts
    ctx.fillStyle = '#6E472B';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.6;
    roundedRect(lx + 8, ly + 10, 18, lh - 20, 4);
    ctx.fill();
    ctx.stroke();
    roundedRect(lx + lw - 26, ly + 10, 18, lh - 20, 4);
    ctx.fill();
    ctx.stroke();

    // Projecting top & bottom wooden loom beams
    ctx.fillStyle = '#825534';
    roundedRect(lx - 8, ly, lw + 16, 26, 6);
    ctx.fill();
    ctx.stroke();
    roundedRect(lx - 8, ly + lh - 26, lw + 16, 26, 6);
    ctx.fill();
    ctx.stroke();

    // Brass warp pegs along top & bottom rails + vertical warp cord x positions
    const warpXs = [];
    for (let sx = lx + 46; sx <= lx + lw - 46; sx += 24) {
      warpXs.push(sx);
    }

    // Draw background tensioned vertical warp cords from top peg to bottom peg
    for (const sx of warpXs) {
      ctx.strokeStyle = '#9A8362';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx, ly + 24);
      ctx.lineTo(sx, ly + lh - 24);
      ctx.stroke();

      ctx.strokeStyle = '#E8D8B9';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx - 0.5, ly + 24);
      ctx.lineTo(sx - 0.5, ly + lh - 24);
      ctx.stroke();
    }

    // 3 woven horizontal tapestry bands (Crimson Warp, Indigo Weft, Gold Fate)
    const bands = [
      {
        color: PAL.warp,
        dark: '#7E1828',
        light: '#DC5B6D',
        label: 'WARP  ·  CRIMSON SALVO',
        y: ly + 42,
      },
      {
        color: PAL.weft,
        dark: '#10244A',
        light: '#476CA8',
        label: 'WEFT  ·  INDIGO AEGIS',
        y: ly + 103,
      },
      {
        color: PAL.gold,
        dark: '#8A5F0F',
        light: '#E4B852',
        label: 'GOLD  ·  GILDED FATE',
        y: ly + 164,
      },
    ];

    const bandX = lx + 38;
    const bandW = lw - 76;
    const bandH = 44;

    bands.forEach((b, rowIdx) => {
      // Knotted yarn fringes on left and right selvedge edges
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.6;
      for (let fy = b.y + 7; fy <= b.y + bandH - 7; fy += 10) {
        ctx.beginPath();
        ctx.moveTo(bandX - 10, fy);
        ctx.lineTo(bandX + 2, fy);
        ctx.moveTo(bandX + bandW - 2, fy);
        ctx.lineTo(bandX + bandW + 10, fy);
        ctx.stroke();
      }

      // Base cloth band (sharp woven rectangle, not a rounded pill button)
      ctx.fillStyle = b.color;
      ctx.fillRect(bandX, b.y, bandW, bandH);

      // Horizontal braided weft yarn rows inside band
      for (let lyRow = b.y + 7; lyRow < b.y + bandH - 4; lyRow += 9) {
        ctx.strokeStyle = b.light;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bandX + 2, lyRow);
        ctx.lineTo(bandX + bandW - 2, lyRow);
        ctx.stroke();

        ctx.strokeStyle = b.dark;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(bandX + 2, lyRow + 3);
        ctx.lineTo(bandX + bandW - 2, lyRow + 3);
        ctx.stroke();
      }

      // Stitched embroidery dashed seams along top & bottom edges of cloth
      ctx.strokeStyle = 'rgba(250, 244, 232, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(bandX + 4, b.y + 4);
      ctx.lineTo(bandX + bandW - 4, b.y + 4);
      ctx.moveTo(bandX + 4, b.y + bandH - 4);
      ctx.lineTo(bandX + bandW - 4, b.y + bandH - 4);
      ctx.stroke();
      ctx.setLineDash([]);

      // Over-under interlacing vertical warp threads crossing OVER the tapestry band!
      warpXs.forEach((sx, colIdx) => {
        if (sx <= bandX + 4 || sx >= bandX + bandW - 4) return;
        // Alternate over/under across columns and rows; leave center label ribbon clear
        const inLabelZone = Math.abs(sx - cx) < 116;
        if (inLabelZone) {
          // Show subtle top & bottom warp stitch ticks biting into the cloth edge
          ctx.strokeStyle = '#EADAC0';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sx, b.y);
          ctx.lineTo(sx, b.y + 7);
          ctx.moveTo(sx, b.y + bandH - 7);
          ctx.lineTo(sx, b.y + bandH);
          ctx.stroke();
        } else {
          // Alternating basket-weave segments over top half or bottom half of the band
          const upper = (colIdx + rowIdx) % 2 === 0;
          const segY0 = upper ? b.y + 1 : b.y + bandH * 0.48;
          const segY1 = upper ? b.y + bandH * 0.52 : b.y + bandH - 1;
          ctx.strokeStyle = '#5F4B32';
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(sx, segY0);
          ctx.lineTo(sx, segY1);
          ctx.stroke();
          ctx.strokeStyle = '#F2E5CB';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(sx, segY0);
          ctx.lineTo(sx, segY1);
          ctx.stroke();
        }
      });

      // Crisp dark woven border outline
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(bandX, b.y, bandW, bandH);

      // Center stitched embroidery patch for razor-sharp label legibility
      ctx.fillStyle = b.dark;
      ctx.fillRect(cx - 114, b.y + 8, 228, 28);
      ctx.strokeStyle = 'rgba(250, 244, 232, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(cx - 111, b.y + 11, 222, 22);
      ctx.setLineDash([]);

      ctx.fillStyle = PAL.cream;
      ctx.font = `800 13.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, cx, b.y + 22.5);
    });

    // Brass tension pegs on top & bottom rails (drawn on top of beam)
    for (const sx of warpXs) {
      for (const py of [ly + 13, ly + lh - 13]) {
        ctx.fillStyle = PAL.gold;
        ctx.beginPath();
        ctx.arc(sx, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ==================== REST / SHOP / EVENT / END / OVERLAYS ====================
  function drawRestScreen(state, hitboxes) {
    drawTopBar(state, hitboxes);
    ctx.save();
    drawStitchedPanel(110, 96, CANVAS_W - 220, 646, '#FBF5E8', PAL.ink, 18, true);

    drawVectorIcon(ctx, 'rest', CANVAS_W / 2, 168, 34, PAL.sage);
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 32px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('THE WARM HEARTH  ·  REST SITE', CANVAS_W / 2, 232);

    if (state.rest.mode === 'choose') {
      const healAmt = Math.max(18, Math.round(state.run.maxHp * 0.35));
      drawButton(hitboxes, 'rest_heal', CANVAS_W / 2 - 330, 310, 300, 140, `MEND BODY (+${healAmt} HP)`, {
        fill: PAL.sage,
        sublabel: `Restore HP to ${Math.min(state.run.maxHp, state.run.hp + healAmt)}/${state.run.maxHp}`,
        fontSize: 20,
        hovered: state.ui.hoverId === 'rest_heal',
      });
      drawButton(hitboxes, 'rest_upgrade_pick', CANVAS_W / 2 + 30, 310, 300, 140, 'UPGRADE A CARD (+)', {
        fill: PAL.weft,
        sublabel: 'Enhance damage, block, or effects',
        fontSize: 20,
        hovered: state.ui.hoverId === 'rest_upgrade_pick',
      });
    } else if (state.rest.mode === 'upgrade') {
      ctx.fillStyle = PAL.muted;
      ctx.font = `700 16px ${FONT_SANS}`;
      ctx.fillText('Select a card from your deck to upgrade (+):', CANVAS_W / 2, 272);
      const upgradable = state.run.deck.filter((c) => !c.upgraded).slice(0, 8);
      const cols = 4;
      const cw = 180;
      const ch = 184;
      const gx = 24;
      const gy = 20;
      const startX = (CANVAS_W - (cols * cw + (cols - 1) * gx)) / 2;
      upgradable.forEach((card, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = startX + col * (cw + gx);
        const cy = 296 + row * (ch + gy);
        drawCard(card, cx, cy, cw, ch, { playable: true, hovered: state.ui.hoverUpgradeUid === card.uid });
        hitboxes.push({ id: 'upgrade_card', x: cx, y: cy, w: cw, h: ch, data: card });
      });
      if (!upgradable.length) {
        drawButton(hitboxes, 'rest_done', CANVAS_W / 2 - 120, 420, 240, 56, 'CONTINUE TO MAP', {
          fill: PAL.gold,
        });
      }
    } else {
      ctx.fillStyle = PAL.sage;
      ctx.font = `700 22px ${FONT_SERIF}`;
      ctx.fillText(state.rest.message, CANVAS_W / 2, 360);
      drawButton(hitboxes, 'rest_done', CANVAS_W / 2 - 130, 440, 260, 62, 'RETURN TO MAP', {
        fill: PAL.warp,
        hovered: state.ui.hoverId === 'rest_done',
      });
    }
    ctx.restore();
  }

  function drawShopScreen(state, hitboxes) {
    const shop = state.shop;
    drawTopBar(state, hitboxes);
    ctx.save();
    drawStitchedPanel(52, 80, CANVAS_W - 104, 686, '#FBF5E8', PAL.ink, 18, true);

    ctx.fillStyle = PAL.ink;
    ctx.font = `700 28px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(`THREAD MERCER'S HABERDASHERY  ·  GOLD: ${state.run.gold}g`, CANVAS_W / 2, 122);

    // 3 Cards for sale
    const cardW = 204;
    const cardH = 278;
    const gap = 28;
    const sx = 96;
    shop.cards.forEach((entry, idx) => {
      const cx = sx + idx * (cardW + gap);
      const cy = 160;
      if (entry.sold) {
        drawStitchedPanel(cx, cy, cardW, cardH, '#EAE0CB', PAL.panelBorder, 12, false);
        ctx.fillStyle = PAL.muted;
        ctx.font = `700 20px ${FONT_SERIF}`;
        ctx.fillText('SOLD', cx + cardW / 2, cy + cardH / 2);
      } else {
        const afford = state.run.gold >= entry.price;
        drawCard(entry.card, cx, cy, cardW, cardH, {
          playable: afford,
          price: entry.price,
          hovered: state.ui.hoverShopCard === idx,
        });
        if (afford) {
          hitboxes.push({ id: 'shop_buy_card', x: cx, y: cy, w: cardW, h: cardH, data: idx });
        }
      }
    });

    // Right panel: Relics & Card Snip Removal
    const rx = 804;
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 18px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.fillText('CHARM RELICS', rx, 174);

    shop.relics.forEach((entry, idx) => {
      const ry = 196 + idx * 112;
      const afford = !entry.sold && state.run.gold >= entry.price;
      drawStitchedPanel(rx, ry, 386, 94, entry.sold ? '#EAE0CB' : '#FFF9EE', PAL.ink, 10, false);
      drawVectorIcon(ctx, entry.relic.icon, rx + 36, ry + 47, 18, entry.relic.color);
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 16px ${FONT_SERIF}`;
      ctx.fillText(entry.relic.name, rx + 68, ry + 28);
      ctx.fillStyle = PAL.muted;
      ctx.font = `600 12.5px ${FONT_SANS}`;
      const rLines = wrapLines(entry.relic.desc, 224, `600 12.5px ${FONT_SANS}`);
      rLines.forEach((ln, i) => ctx.fillText(ln, rx + 68, ry + 50 + i * 16));

      drawButton(
        hitboxes,
        'shop_buy_relic',
        rx + 298,
        ry + 24,
        74,
        46,
        entry.sold ? 'SOLD' : `${entry.price}g`,
        {
          fill: PAL.gold,
          disabled: !afford,
          data: idx,
          fontSize: 15,
        }
      );
    });

    // Card removal service
    drawButton(
      hitboxes,
      'shop_remove',
      rx,
      432,
      386,
      64,
      shop.removedUsed ? 'SNIP SERVICE USED' : `SNIP 1 CARD FROM DECK (${shop.removePrice}g)`,
      {
        fill: PAL.weft,
        disabled: shop.removedUsed || state.run.gold < shop.removePrice || state.run.deck.length <= 5,
        fontSize: 15,
        hovered: state.ui.hoverId === 'shop_remove',
      }
    );

    if (shop.message) {
      ctx.fillStyle = PAL.sage;
      ctx.font = `700 16px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(shop.message, CANVAS_W / 2, 576);
    }

    drawButton(hitboxes, 'shop_leave', CANVAS_W / 2 - 130, 660, 260, 60, 'LEAVE SHOP -> MAP', {
      fill: PAL.warp,
      fontSize: 17,
      hovered: state.ui.hoverId === 'shop_leave',
    });
    ctx.restore();
  }

  function drawEventScreen(state, hitboxes) {
    const ev = state.event;
    drawTopBar(state, hitboxes);
    ctx.save();
    drawStitchedPanel(160, 106, CANVAS_W - 320, 620, '#FBF5E8', PAL.ink, 18, true);

    drawVectorIcon(ctx, 'event', CANVAS_W / 2, 174, 34, PAL.weft);
    ctx.fillStyle = PAL.ink;
    ctx.font = `700 32px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(ev.template.title, CANVAS_W / 2, 236);

    const bodyLines = wrapLines(ev.template.body, 740, `600 18px ${FONT_SERIF}`);
    ctx.fillStyle = PAL.muted;
    ctx.font = `600 18px ${FONT_SERIF}`;
    bodyLines.forEach((ln, idx) => ctx.fillText(ln, CANVAS_W / 2, 286 + idx * 28));

    if (!ev.resolvedText) {
      ev.template.choices.forEach((ch, idx) => {
        drawButton(hitboxes, 'event_choice', 250, 384 + idx * 78, CANVAS_W - 500, 62, ch.label, {
          fill: idx === 0 ? PAL.warp : idx === 1 ? PAL.weft : PAL.sage,
          fontSize: 16,
          data: idx,
          hovered: state.ui.hoverEventChoice === idx,
        });
      });
    } else {
      ctx.fillStyle = PAL.sage;
      ctx.font = `700 22px ${FONT_SERIF}`;
      ctx.fillText(ev.resolvedText, CANVAS_W / 2, 430);
      drawButton(hitboxes, 'event_done', CANVAS_W / 2 - 130, 520, 260, 62, 'CONTINUE TO MAP', {
        fill: PAL.gold,
        fontSize: 18,
        hovered: state.ui.hoverId === 'event_done',
      });
    }
    ctx.restore();
  }

  function drawEndScreen(state, hitboxes) {
    const won = state.screen === 'victory';
    const run = state.run;
    ctx.save();
    drawStitchedPanel(150, 90, CANVAS_W - 300, 620, '#FBF5E8', won ? PAL.gold : PAL.warp, 20, true);

    drawVectorIcon(ctx, won ? 'crown' : 'shears', CANVAS_W / 2, 168, 38, won ? PAL.gold : PAL.warp);
    ctx.fillStyle = won ? PAL.gold : PAL.warp;
    ctx.font = `700 44px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(won ? 'TAPESTRY COMPLETE!' : 'THREAD UNRAVELED', CANVAS_W / 2, 240);

    ctx.fillStyle = PAL.ink;
    ctx.font = `600 19px ${FONT_SERIF}`;
    ctx.fillText(
      won
        ? 'You defeated The Unraveler and rewrote the Loom of Fates!'
        : 'Your thread snapped, yet the Loom remembers your pattern.',
      CANVAS_W / 2,
      288
    );

    // Run stats grid
    const stats = [
      ['Rooms Cleared', `${run.stats.roomsCleared} / 15`],
      ['Cards Drafted', `${run.stats.cardsDrafted}`],
      ['Tapestry Rows Woven', `${run.stats.rowsWoven}`],
      ['Intents Rewritten', `${run.stats.intentsRewritten}`],
      ['Final Deck Size', `${run.deck.length} Cards`],
      ['Relics Collected', `${run.relics.length}`],
    ];
    stats.forEach(([k, v], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const sx = 250 + col * 400;
      const sy = 340 + row * 68;
      drawStitchedPanel(sx, sy, 370, 54, '#FFF9EE', PAL.panelBorder, 10, false);
      ctx.fillStyle = PAL.muted;
      ctx.font = `700 15px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(k, sx + 18, sy + 28);
      ctx.fillStyle = PAL.ink;
      ctx.font = `800 18px ${FONT_SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(v, sx + 352, sy + 28);
    });

    drawButton(hitboxes, 'start_run', CANVAS_W / 2 - 250, 586, 230, 64, 'WEAVE NEW RUN', {
      fill: PAL.warp,
      fontSize: 18,
      hovered: state.ui.hoverId === 'start_run',
    });
    drawButton(hitboxes, 'to_title', CANVAS_W / 2 + 20, 586, 230, 64, 'TITLE SCREEN', {
      fill: PAL.weft,
      fontSize: 18,
      hovered: state.ui.hoverId === 'to_title',
    });
    ctx.restore();
  }

  function drawModalOverlay(state, hitboxes) {
    if (!state.ui.modal) return;
    ctx.save();
    ctx.fillStyle = 'rgba(27, 24, 21, 0.68)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (state.ui.modal === 'help') {
      drawStitchedPanel(180, 96, CANVAS_W - 360, 608, '#FBF5E8', PAL.gold, 16, true);
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 30px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText('HOW TO PLAY LOOM OF FATES', CANVAS_W / 2, 146);

      const bullets = [
        '1. PLAY CARDS TO ADD THREADS: Every card adds a Warp (Crimson), Weft (Indigo), or Gold thread to the Fate Loom.',
        '2. THREE THREADS COMPLETE A ROW: Match 3 of one color for a massive elemental row, or mix colors for Fate Rewrite.',
        '   • 3x WARP: 14 AoE dmg + Vulnerable + Halves strongest enemy attack.',
        '   • 3x WEFT: +14 Block + Draw 2 + Softens enemy intent into Defend.',
        '   • 3x GOLD: +2 Energy + Heal 6 HP + STUNS strongest enemy.',
        '   • MIXED: Rewrites strongest enemy intent (Stunned/Defend) + 6 Dmg + 5 Block.',
        '3. TARGETING & CONTROLS: Click a card (or press 1-5), then click an enemy for single-target attacks. AoE & Self cards fire immediately! Press Enter to End Turn, Esc to cancel, M to mute.',
        '4. 15-ROOM RUN: Climb 3 Acts of Battles, Elites, Rests (Heal/Upgrade+), Shops, Events & Treasure to face The Unraveler.',
      ];
      ctx.textAlign = 'left';
      let y = 198;
      for (const b of bullets) {
        const lines = wrapLines(b, 840, `600 15.5px ${FONT_SANS}`);
        ctx.fillStyle = b.startsWith('   •') ? PAL.weft : PAL.ink;
        ctx.font = b.startsWith('   •') ? `700 14.5px ${FONT_SANS}` : `600 15.5px ${FONT_SANS}`;
        for (const ln of lines) {
          ctx.fillText(ln, 224, y);
          y += 23;
        }
        y += 8;
      }

      drawButton(hitboxes, 'close_modal', CANVAS_W / 2 - 110, 622, 220, 52, 'CLOSE (ESC)', {
        fill: PAL.warp,
        fontSize: 16,
      });
    } else if (state.ui.modal === 'deck') {
      drawStitchedPanel(86, 68, CANVAS_W - 172, 664, '#FBF5E8', PAL.ink, 16, true);
      ctx.fillStyle = PAL.ink;
      ctx.font = `700 26px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText(`YOUR DECK (${state.run.deck.length} CARDS)`, CANVAS_W / 2, 110);

      const cards = state.run.deck.slice(0, 15);
      const cols = 5;
      const cw = 188;
      const ch = 176;
      const gx = 16;
      const gy = 14;
      const sx = (CANVAS_W - (cols * cw + (cols - 1) * gx)) / 2;
      cards.forEach((c, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        drawCard(c, sx + col * (cw + gx), 140 + row * (ch + gy), cw, ch, { playable: true });
      });

      drawButton(hitboxes, 'close_modal', CANVAS_W / 2 - 110, 664, 220, 48, 'CLOSE (ESC)', {
        fill: PAL.weft,
        fontSize: 15,
      });
    }

    ctx.restore();
  }

  function drawRelicTooltip(state) {
    if (!state.ui.hoverRelic) return;
    const relic = RELIC_BY_ID[state.ui.hoverRelic];
    if (!relic) return;
    ctx.save();
    const tx = Math.min(CANVAS_W - 310, Math.max(20, state.ui.mouseX - 140));
    const ty = 64;
    drawStitchedPanel(tx, ty, 290, 74, '#241E1B', PAL.gold, 10, false);
    ctx.fillStyle = PAL.gold;
    ctx.font = `700 14px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.fillText(relic.name, tx + 14, ty + 22);
    ctx.fillStyle = PAL.cream;
    ctx.font = `600 12.5px ${FONT_SANS}`;
    const lines = wrapLines(relic.desc, 262, `600 12.5px ${FONT_SANS}`);
    lines.forEach((ln, i) => ctx.fillText(ln, tx + 14, ty + 42 + i * 16));
    ctx.restore();
  }

  function render(state) {
    const hitboxes = [];
    ctx.save();
    ctx.fillStyle = ensureLinenPattern();
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (state.screen === 'start') {
      drawStartScreen(state, hitboxes);
    } else if (state.screen === 'combat' && state.combat) {
      drawTopBar(state, hitboxes);
      drawCausalBanner(state.combat);
      drawLoomFrame(state, state.combat);
      drawBattlefield(state, state.combat, hitboxes);
      drawBottomTray(state, state.combat, hitboxes);
      drawAnimations(state);
    } else if (state.screen === 'map') {
      drawMapScreen(state, hitboxes);
    } else if (state.screen === 'reward' && state.reward) {
      drawRewardScreen(state, hitboxes);
    } else if (state.screen === 'rest') {
      drawRestScreen(state, hitboxes);
    } else if (state.screen === 'shop') {
      drawShopScreen(state, hitboxes);
    } else if (state.screen === 'event') {
      drawEventScreen(state, hitboxes);
    } else if (state.screen === 'victory' || state.screen === 'defeat') {
      drawEndScreen(state, hitboxes);
    }

    drawRelicTooltip(state);
    drawModalOverlay(state, hitboxes);
    ctx.restore();
    return hitboxes;
  }

  return { render };
}

const WARP_BRIGHT = '#D93B52';
