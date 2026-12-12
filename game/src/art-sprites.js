// Original Canvas Tapestry Sprites & Vector Icons for LOOM OF FATES.
// Zero external images, zero emojis — every icon and creature is bold, ink-outlined vector art.

const INK = '#1B1815';
const CREAM = '#FAF4E8';
const WARP = '#B8293D';
const WEFT = '#1E3A6E';
const GOLD = '#C89223';
const SAGE = '#2A7B5F';

export function drawVectorIcon(ctx, icon, x, y, r, color = INK) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, r * 0.14);

  switch (icon) {
    case 'sword':
    case 'attack': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.72);
      ctx.lineTo(r * 0.62, -r * 0.62);
      ctx.lineTo(r * 0.78, -r * 0.78);
      ctx.lineTo(r * 0.42, -r * 0.72);
      ctx.lineTo(-r * 0.52, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crossguard
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, r * 0.05);
      ctx.lineTo(r * 0.05, r * 0.58);
      ctx.lineWidth = Math.max(2.2, r * 0.22);
      ctx.stroke();
      break;
    }
    case 'shield':
    case 'defend': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(r * 0.72, -r * 0.52);
      ctx.lineTo(r * 0.6, r * 0.2);
      ctx.quadraticCurveTo(0, r * 0.88, 0, r * 0.88);
      ctx.quadraticCurveTo(0, r * 0.88, -r * 0.6, r * 0.2);
      ctx.lineTo(-r * 0.72, -r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Inner stitch line
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = Math.max(1, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(0, r * 0.52);
      ctx.stroke();
      break;
    }
    case 'needle': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.75);
      ctx.lineTo(r * 0.68, -r * 0.68);
      ctx.lineWidth = Math.max(2.5, r * 0.22);
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.3, r * 0.12);
      ctx.beginPath();
      ctx.ellipse(-r * 0.52, r * 0.52, r * 0.24, r * 0.12, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fillStyle = CREAM;
      ctx.fill();
      ctx.stroke();
      // Trailing thread
      ctx.strokeStyle = WARP;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.65);
      ctx.bezierCurveTo(-r * 0.9, r * 0.1, -r * 0.2, -r * 0.3, -r * 0.5, -r * 0.65);
      ctx.stroke();
      break;
    }
    case 'twin': {
      for (const off of [-r * 0.24, r * 0.24]) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.55 + off, r * 0.62);
        ctx.lineTo(r * 0.55 + off, -r * 0.62);
        ctx.lineWidth = Math.max(2.2, r * 0.18);
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      break;
    }
    case 'spool': {
      // Top & bottom wooden rims
      ctx.fillStyle = '#9C6B3B';
      ctx.fillRect(-r * 0.66, -r * 0.72, r * 1.32, r * 0.28);
      ctx.strokeRect(-r * 0.66, -r * 0.72, r * 1.32, r * 0.28);
      ctx.fillRect(-r * 0.66, r * 0.44, r * 1.32, r * 0.28);
      ctx.strokeRect(-r * 0.66, r * 0.44, r * 1.32, r * 0.28);
      // Wound thread
      ctx.fillStyle = color;
      ctx.fillRect(-r * 0.48, -r * 0.44, r * 0.96, r * 0.88);
      ctx.strokeRect(-r * 0.48, -r * 0.44, r * 0.96, r * 0.88);
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = Math.max(1, r * 0.08);
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.44, i * r * 0.15);
        ctx.lineTo(r * 0.44, i * r * 0.15);
        ctx.stroke();
      }
      break;
    }
    case 'shears': {
      ctx.lineWidth = Math.max(2.2, r * 0.18);
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, r * 0.45);
      ctx.lineTo(r * 0.72, -r * 0.6);
      ctx.moveTo(-r * 0.45, -r * 0.45);
      ctx.lineTo(r * 0.72, r * 0.6);
      ctx.stroke();
      // Handles
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.6, r * 0.14);
      ctx.fillStyle = CREAM;
      for (const sy of [-0.46, 0.46]) {
        ctx.beginPath();
        ctx.arc(-r * 0.52, r * sy, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'shuttle': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, 0);
      ctx.quadraticCurveTo(0, -r * 0.56, r * 0.82, 0);
      ctx.quadraticCurveTo(0, r * 0.56, -r * 0.82, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.34, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'star':
    case 'stunned': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? r * 0.82 : r * 0.36;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'spiral':
    case 'buff': {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2.2, r * 0.18);
      ctx.beginPath();
      for (let t = 0; t <= 16; t++) {
        const a = t * 0.65;
        const rad = (t / 16) * r * 0.78;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    }
    case 'hex':
    case 'debuff': {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * r * 0.78;
        const py = Math.sin(a) * r * 0.78;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Downward arrow inside
      ctx.strokeStyle = CREAM;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.36);
      ctx.lineTo(0, r * 0.36);
      ctx.moveTo(-r * 0.28, r * 0.08);
      ctx.lineTo(0, r * 0.38);
      ctx.lineTo(r * 0.28, r * 0.08);
      ctx.stroke();
      break;
    }
    case 'heart': {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.72);
      ctx.bezierCurveTo(-r * 0.95, r * 0.15, -r * 0.85, -r * 0.72, 0, -r * 0.24);
      ctx.bezierCurveTo(r * 0.85, -r * 0.72, r * 0.95, r * 0.15, 0, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'crown':
    case 'boss': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, r * 0.54);
      ctx.lineTo(-r * 0.82, -r * 0.36);
      ctx.lineTo(-r * 0.32, r * 0.06);
      ctx.lineTo(0, -r * 0.64);
      ctx.lineTo(r * 0.32, r * 0.06);
      ctx.lineTo(r * 0.82, -r * 0.36);
      ctx.lineTo(r * 0.74, r * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'coin':
    case 'shop': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = CREAM;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'loom':
    case 'weave': {
      ctx.strokeStyle = INK;
      ctx.fillStyle = CREAM;
      ctx.fillRect(-r * 0.72, -r * 0.68, r * 1.44, r * 1.36);
      ctx.strokeRect(-r * 0.72, -r * 0.68, r * 1.44, r * 1.36);
      const cols = [WARP, WEFT, GOLD];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = cols[i];
        ctx.fillRect(-r * 0.56, -r * 0.46 + i * r * 0.34, r * 1.12, r * 0.22);
      }
      break;
    }
    case 'thimble': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, r * 0.68);
      ctx.lineTo(-r * 0.44, -r * 0.52);
      ctx.quadraticCurveTo(0, -r * 0.84, r * 0.44, -r * 0.52);
      ctx.lineTo(r * 0.6, r * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CREAM;
      for (const [dx, dy] of [[-0.2, -0.2], [0.2, -0.2], [0, 0.1], [-0.25, 0.32], [0.25, 0.32]]) {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'knot': {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2.6, r * 0.22);
      ctx.beginPath();
      ctx.arc(-r * 0.26, 0, r * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.26, 0, r * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'eye':
    case 'event': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, 0);
      ctx.quadraticCurveTo(0, -r * 0.68, r * 0.82, 0);
      ctx.quadraticCurveTo(0, r * 0.68, -r * 0.82, 0);
      ctx.closePath();
      ctx.fillStyle = CREAM;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'cloak': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.78);
      ctx.lineTo(r * 0.72, r * 0.68);
      ctx.quadraticCurveTo(0, r * 0.42, -r * 0.72, r * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'droplet': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.8);
      ctx.quadraticCurveTo(r * 0.76, r * 0.15, 0, r * 0.76);
      ctx.quadraticCurveTo(-r * 0.76, r * 0.15, 0, -r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'flame':
    case 'rest': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.bezierCurveTo(r * 0.75, -r * 0.15, r * 0.68, r * 0.68, 0, r * 0.78);
      ctx.bezierCurveTo(-r * 0.68, r * 0.68, -r * 0.75, -r * 0.15, 0, -r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F7DF9C';
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'thorns':
    case 'claw': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.56);
      ctx.lineTo(-r * 0.32, -r * 0.68);
      ctx.lineTo(0, r * 0.24);
      ctx.lineTo(r * 0.32, -r * 0.68);
      ctx.lineTo(r * 0.72, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'chest':
    case 'treasure': {
      ctx.fillRect(-r * 0.72, -r * 0.42, r * 1.44, r * 1.02);
      ctx.strokeRect(-r * 0.72, -r * 0.42, r * 1.44, r * 1.02);
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -r * 0.04);
      ctx.lineTo(r * 0.72, -r * 0.04);
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.fillRect(-r * 0.18, -r * 0.16, r * 0.36, r * 0.34);
      ctx.strokeRect(-r * 0.18, -r * 0.16, r * 0.36, r * 0.34);
      break;
    }
    case 'elite': {
      // Crossed double swords / emblem
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(0, r * 0.82);
      ctx.lineTo(-r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws the Player Weaver character sprite on the battlefield.
 */
export function drawPlayerWeaver(ctx, x, y, scale = 1, time = 0) {
  const bob = Math.sin(time * 2.2) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ground shadow
  ctx.fillStyle = 'rgba(27, 24, 21, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 62, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing indigo weaver cloak (broadened heroic silhouette)
  ctx.fillStyle = WEFT;
  ctx.beginPath();
  ctx.moveTo(-40, 58);
  ctx.quadraticCurveTo(-36, -12, 0, -24);
  ctx.quadraticCurveTo(36, -12, 42, 58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold shoulder mantle trim
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(-29, -8);
  ctx.quadraticCurveTo(0, 6, 29, -8);
  ctx.lineTo(24, -18);
  ctx.quadraticCurveTo(0, -8, -24, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crimson & gold woven stole
  ctx.fillStyle = WARP;
  ctx.beginPath();
  ctx.moveTo(-16, -10);
  ctx.lineTo(16, -10);
  ctx.lineTo(21, 56);
  ctx.lineTo(-21, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold embroidered chevron pattern on stole
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.8;
  for (let py = 6; py <= 44; py += 14) {
    ctx.beginPath();
    ctx.moveTo(-11, py);
    ctx.lineTo(0, py + 7);
    ctx.lineTo(11, py);
    ctx.stroke();
  }

  // Hood & serene masked face
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.fillStyle = '#24457F';
  ctx.beginPath();
  ctx.arc(0, -35, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.arc(2, -33, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-3, -34, 2.8, 0, Math.PI * 2);
  ctx.arc(8, -34, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Golden spindle staff in right hand
  ctx.strokeStyle = '#7C570C';
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.moveTo(32, 56);
  ctx.lineTo(42, -52);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glowing golden bobbin top
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(42, -70);
  ctx.lineTo(53, -49);
  ctx.lineTo(42, -34);
  ctx.lineTo(31, -49);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Floating magic thread ribbon
  ctx.strokeStyle = WARP;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(42, -52);
  ctx.bezierCurveTo(66, -64, 60, -28, 76, -40);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws any of the 9 regular tapestry creatures + Boss (The Unraveler).
 * Centered at (x, y), ~150px tall at scale=1.
 */
export function drawEnemySprite(ctx, enemyId, x, y, scale = 1, time = 0, shake = 0) {
  const bob = Math.sin(time * 2.6 + x * 0.02) * 3.5;
  const jitterX = shake > 0 ? Math.sin(shake * 42) * 8 * shake : 0;

  ctx.save();
  ctx.translate(x + jitterX, y + bob);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ground shadow
  ctx.fillStyle = 'rgba(27, 24, 21, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 66, 52, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (enemyId) {
    case 'moth': {
      // Velvet Moth with ornate tapestry wings
      const wingFlap = Math.sin(time * 5) * 4;
      ctx.fillStyle = '#8D3B4C';
      // Left & Right upper wings
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.bezierCurveTo(dir * 68, -68 + wingFlap, dir * 82, 12, dir * 22, 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lower wing
        ctx.fillStyle = '#C89223';
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.bezierCurveTo(dir * 52, 14, dir * 48, 54, dir * 10, 38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Gold eye-spot
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.arc(dir * 42, -16 + wingFlap * 0.4, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = WEFT;
        ctx.beginPath();
        ctx.arc(dir * 42, -16 + wingFlap * 0.4, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8D3B4C';
      }
      // Fuzzy body
      ctx.fillStyle = '#3B282A';
      ctx.beginPath();
      ctx.ellipse(0, 6, 15, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Eyes & feathery antennae
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(-6, -16, 4, 0, Math.PI * 2);
      ctx.arc(6, -16, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6, -28);
      ctx.quadraticCurveTo(-22, -52, -32, -46);
      ctx.moveTo(6, -28);
      ctx.quadraticCurveTo(22, -52, 32, -46);
      ctx.stroke();
      break;
    }

    case 'scissors_crab': {
      // Legs
      ctx.lineWidth = 4;
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(dir * 26, 20 + i * 10);
          ctx.lineTo(dir * 54, 30 + i * 11);
          ctx.lineTo(dir * 62, 52 + i * 4);
          ctx.stroke();
        }
      }
      ctx.lineWidth = 3;
      // Giant open steel scissor claws
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#D7DCE2';
        ctx.beginPath();
        ctx.moveTo(dir * 28, -2);
        ctx.lineTo(dir * 72, -54);
        ctx.lineTo(dir * 48, -14);
        ctx.lineTo(dir * 74, -22);
        ctx.lineTo(dir * 32, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Brass rivet
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.arc(dir * 42, -14, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Crimson stitched shell
      ctx.fillStyle = WARP;
      ctx.beginPath();
      ctx.ellipse(0, 18, 42, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cream cross-stitching on carapace
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.ellipse(0, 18, 30, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      // Stalk eyes
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 14, -8);
        ctx.lineTo(dir * 18, -24);
        ctx.stroke();
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.arc(dir * 18, -26, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(dir * 18, -26, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'needle_wasp': {
      // Translucent stitched wings
      ctx.fillStyle = 'rgba(250, 244, 232, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-26, -34, 30, 14, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(22, -36, 28, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Striped abdomen
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.ellipse(12, 16, 36, 22, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      for (const sx of [2, 16, 30]) {
        ctx.fillRect(sx - 3, 2, 7, 28);
      }
      // Giant steel sewing needle stinger
      ctx.fillStyle = '#DCE2E8';
      ctx.beginPath();
      ctx.moveTo(44, 24);
      ctx.lineTo(74, 42);
      ctx.lineTo(40, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Head & red eyes
      ctx.fillStyle = '#2B2623';
      ctx.beginPath();
      ctx.arc(-26, -4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = WARP;
      ctx.beginPath();
      ctx.ellipse(-32, -6, 6, 8, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'spool_golem': {
      // Heavy stacked wooden thread spools
      // Bottom flange
      ctx.fillStyle = '#9C6B3B';
      ctx.fillRect(-46, 38, 92, 18);
      ctx.strokeRect(-46, 38, 92, 18);
      // Wound indigo lower torso
      ctx.fillStyle = WEFT;
      ctx.fillRect(-34, -8, 68, 46);
      ctx.strokeRect(-34, -8, 68, 46);
      // Middle flange
      ctx.fillStyle = '#9C6B3B';
      ctx.fillRect(-50, -22, 100, 16);
      ctx.strokeRect(-50, -22, 100, 16);
      // Upper crimson spool head
      ctx.fillStyle = WARP;
      ctx.fillRect(-30, -54, 60, 32);
      ctx.strokeRect(-30, -54, 60, 32);
      // Top wooden crown flange
      ctx.fillStyle = '#9C6B3B';
      ctx.fillRect(-42, -68, 84, 14);
      ctx.strokeRect(-42, -68, 84, 14);
      // Glowing gold eyes
      ctx.fillStyle = '#F7DF9C';
      ctx.beginPath();
      ctx.arc(-12, -38, 6.5, 0, Math.PI * 2);
      ctx.arc(12, -38, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Hanging yarn arms
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-48, -12);
      ctx.lineTo(-64, 24);
      ctx.moveTo(48, -12);
      ctx.lineTo(64, 24);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      break;
    }

    case 'dye_slime': {
      // Wooden dye ladle sticking out top
      ctx.strokeStyle = '#8A5B32';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(12, -16);
      ctx.lineTo(44, -64);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Indigo dye blob
      ctx.fillStyle = '#235789';
      ctx.beginPath();
      ctx.moveTo(-54, 52);
      ctx.bezierCurveTo(-60, -18, -26, -42, 0, -40);
      ctx.bezierCurveTo(34, -40, 62, -10, 54, 52);
      ctx.quadraticCurveTo(0, 62, -54, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cream swirl highlights
      ctx.fillStyle = '#92BCE0';
      ctx.beginPath();
      ctx.arc(-22, -10, 8, 0, Math.PI * 2);
      ctx.arc(24, 18, 6, 0, Math.PI * 2);
      ctx.fill();
      // Expressive eyes
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(-14, 12, 9, 0, Math.PI * 2);
      ctx.arc(14, 12, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-12, 12, 4, 0, Math.PI * 2);
      ctx.arc(12, 12, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'button_bat': {
      // Scalloped felt wings
      ctx.fillStyle = '#3B3A4D';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(dir * 72, -38);
        ctx.lineTo(dir * 62, 16);
        ctx.quadraticCurveTo(dir * 42, 2, dir * 32, 22);
        ctx.quadraticCurveTo(dir * 16, 6, 0, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Large 4-hole cream button head/body
      ctx.fillStyle = '#EBD9B7';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9B8562';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
      // 4 button holes stitched with crimson thread
      ctx.fillStyle = INK;
      for (const [bx, by] of [[-9, -8], [9, -8], [-9, 9], [9, 9]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = WARP;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.lineTo(9, 9);
      ctx.moveTo(9, -8);
      ctx.lineTo(-9, 9);
      ctx.stroke();
      break;
    }

    case 'thimble_knight': {
      // Tall dimpled brass thimble helm + patchwork kite shield + pin lance!
      // Pin lance
      ctx.strokeStyle = '#C9D1D9';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-48, 58);
      ctx.lineTo(-56, -68);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Red pinhead ball
      ctx.fillStyle = WARP;
      ctx.beginPath();
      ctx.arc(-56, -70, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Armored indigo surcoat body
      ctx.fillStyle = WEFT;
      ctx.beginPath();
      ctx.roundRect(-34, -4, 68, 60, 10);
      ctx.fill();
      ctx.stroke();

      // Giant dimpled brass Thimble Helm
      ctx.fillStyle = '#D6A438';
      ctx.beginPath();
      ctx.moveTo(-34, -2);
      ctx.lineTo(-26, -58);
      ctx.quadraticCurveTo(0, -76, 26, -58);
      ctx.lineTo(34, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thimble dimples
      ctx.fillStyle = '#8F6815';
      for (const [dx, dy] of [[-14, -46], [0, -52], [14, -46], [-18, -32], [0, -36], [18, -32]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Visor slit with glowing eyes
      ctx.fillStyle = INK;
      ctx.fillRect(-22, -20, 44, 10);
      ctx.fillStyle = CREAM;
      ctx.fillRect(-13, -17, 7, 4);
      ctx.fillRect(6, -17, 7, 4);

      // Patchwork kite shield on right
      ctx.fillStyle = WARP;
      ctx.beginPath();
      ctx.moveTo(22, -6);
      ctx.lineTo(58, 4);
      ctx.lineTo(50, 44);
      ctx.lineTo(36, 58);
      ctx.lineTo(18, 40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(38, 2);
      ctx.lineTo(36, 50);
      ctx.moveTo(22, 22);
      ctx.lineTo(54, 24);
      ctx.stroke();
      break;
    }

    case 'yarn_serpent': {
      // Braided emerald & crimson S-coiled yarn serpent
      ctx.strokeStyle = SAGE;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(-44, 52);
      ctx.bezierCurveTo(48, 56, 48, 12, -24, 6);
      ctx.bezierCurveTo(-56, 2, -46, -42, 16, -44);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      // Outline stripes
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Head
      ctx.strokeStyle = INK;
      ctx.fillStyle = SAGE;
      ctx.beginPath();
      ctx.ellipse(26, -44, 22, 15, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold eye & crimson forked tongue
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(30, -48, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = WARP;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(46, -42);
      ctx.lineTo(62, -40);
      ctx.lineTo(68, -46);
      ctx.moveTo(62, -40);
      ctx.lineTo(68, -34);
      ctx.stroke();
      break;
    }

    case 'patchwork_ogre': {
      // Hulking stitched quilt brute
      ctx.fillStyle = '#9A432F';
      ctx.beginPath();
      ctx.roundRect(-52, -30, 104, 86, 18);
      ctx.fill();
      ctx.stroke();
      // Mismatched fabric patches
      ctx.fillStyle = WEFT;
      ctx.fillRect(-44, -18, 42, 42);
      ctx.strokeRect(-44, -18, 42, 42);
      ctx.fillStyle = GOLD;
      ctx.fillRect(6, 10, 38, 36);
      ctx.strokeRect(6, 10, 38, 36);
      // Head
      ctx.fillStyle = '#C79B74';
      ctx.beginPath();
      ctx.roundRect(-28, -68, 56, 44, 12);
      ctx.fill();
      ctx.stroke();
      // Button eyes
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(-11, -48, 7.5, 0, Math.PI * 2);
      ctx.arc(11, -48, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = WARP;
      ctx.lineWidth = 2.5;
      for (const ex of [-11, 11]) {
        ctx.beginPath();
        ctx.moveTo(ex - 4, -52);
        ctx.lineTo(ex + 4, -44);
        ctx.moveTo(ex + 4, -52);
        ctx.lineTo(ex - 4, -44);
        ctx.stroke();
      }
      // Stitched frown
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -34);
      ctx.lineTo(14, -34);
      ctx.stroke();
      break;
    }

    case 'unraveler':
    default: {
      // BOSS: THE UNRAVELER — Towering Loom Monarch with torn tapestry cloak, crown & shears!
      // Floating unraveled ribbon tendrils behind
      const colors = [WARP, WEFT, GOLD];
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const idx = Math.floor(i / 2);
        ctx.strokeStyle = colors[idx];
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(dir * 20, -24 + idx * 18);
        ctx.bezierCurveTo(
          dir * (70 + idx * 14),
          -44 + idx * 24 + Math.sin(time * 3 + i) * 8,
          dir * (56 + idx * 18),
          20 + idx * 16,
          dir * (84 + idx * 10),
          38 + idx * 12
        );
        ctx.stroke();
      }

      // Grand royal cloak
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.fillStyle = '#4B1224';
      ctx.beginPath();
      ctx.moveTo(-58, 64);
      ctx.quadraticCurveTo(-50, -28, 0, -48);
      ctx.quadraticCurveTo(50, -28, 58, 64);
      ctx.lineTo(32, 52);
      ctx.lineTo(14, 66);
      ctx.lineTo(0, 50);
      ctx.lineTo(-16, 66);
      ctx.lineTo(-34, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden woven loom-rib cage on torso
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      for (let py = -12; py <= 32; py += 14) {
        ctx.beginPath();
        ctx.moveTo(-26, py);
        ctx.lineTo(26, py);
        ctx.stroke();
      }

      // Mask & glowing third-eye loom sigil
      ctx.strokeStyle = INK;
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(0, -46, 26, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Brass crown
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(-28, -68);
      ctx.lineTo(-34, -96);
      ctx.lineTo(-12, -80);
      ctx.lineTo(0, -104);
      ctx.lineTo(12, -80);
      ctx.lineTo(34, -96);
      ctx.lineTo(28, -68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crimson eyes
      ctx.fillStyle = WARP;
      ctx.beginPath();
      ctx.ellipse(-10, -48, 6, 4, 0.2, 0, Math.PI * 2);
      ctx.ellipse(10, -48, 6, 4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(0, -60, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Giant crossed golden shears held aloft
      drawVectorIcon(ctx, 'shears', 58, -14, 24, '#D9DFE6');
      break;
    }
  }

  ctx.restore();
}
