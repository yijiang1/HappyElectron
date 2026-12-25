import { resolveCloudProfile, calculateCloudDensity } from '../../engine/loss';
import { Atom, Point } from '../../engine/types';
import { Ctx, disc, FONT, glow, ink, INK, oval, poly, rand } from './kit';

/** Drawn size grows with charge, so a stronger pull looks stronger. */
export const bodyRadius = (Z: number) => 5 + 2.1 * Math.sqrt(Math.abs(Z));

export interface BodyPose {
  t: number;
  seed: number;
  /** Where the electron is, if it is out and about. */
  look: Point | null;
  /** 0 when the electron is far away, 1 when it brushes past. */
  near: number;
  /** How the last flight ended, from this body's point of view. */
  mood: 'idle' | 'beaten' | 'smug';
}

const skin = (ctx: Ctx, r: number, light: string, mid: string, dark: string) => {
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, light);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, dark);
  return g;
};

/** The charge sign, drawn as a badge: plus pulls, minus pushes. */
function badge(ctx: Ctx, y: number, size: number, plus: boolean): void {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-size, y - size * 0.32, size * 2, size * 0.64, size * 0.3);
  if (plus) ctx.roundRect(-size * 0.32, y - size, size * 0.64, size * 2, size * 0.3);
  ctx.fill();
}

function eyes(ctx: Ctx, r: number, x: number, y: number, gaze: Point, shut: boolean, lid: string): void {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * x, y);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ink(ctx, 1.8);
    ctx.clip();
    disc(ctx, gaze.x * r * 0.42, gaze.y * r * 0.42, r * 0.56, INK);
    disc(ctx, gaze.x * r * 0.42 - r * 0.18, gaze.y * r * 0.42 - r * 0.2, r * 0.18, '#ffffff');
    if (shut) {
      disc(ctx, 0, 0, r + 1, lid);
      ctx.beginPath();
      ctx.arc(0, -r * 0.5, r, 0.35, Math.PI - 0.35);
      ink(ctx, 1.8);
    }
    ctx.restore();
  }
}

/** Rings that fall inward (pull) or spread outward (push), with arrowheads for colour-blind players. */
export function drawField(ctx: Ctx, atom: Atom, t: number): void {
  const r = bodyRadius(atom.Z);
  if (Math.abs(atom.Z) < 25) return;
  const reach = 34 + Math.sqrt(Math.abs(atom.Z)) * 4.4;
  const pull = atom.Z > 0;
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.24 + i / 3) % 1;
    const radius = r + 7 + reach * (pull ? 1 - p : p);
    ctx.globalAlpha = 0.5 * Math.sin(p * Math.PI);
    ctx.strokeStyle = pull ? '#ff8f7a' : '#9fd2ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(atom.x, atom.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.5;
      ctx.save();
      ctx.translate(atom.x + Math.cos(a) * radius, atom.y + Math.sin(a) * radius);
      ctx.rotate(a + (pull ? Math.PI : 0));
      ctx.beginPath();
      ctx.moveTo(6, 0); ctx.lineTo(-3, -4.5); ctx.lineTo(-3, 4.5);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

/** Opacity follows the same density curve the simulation charges for, so darker mud really costs more. */
export function drawMud(ctx: Ctx, atom: Atom, t: number): void {
  const mud = resolveCloudProfile(atom.cloud);
  if (!mud) return;
  const weight = Math.min(1, 0.35 + mud.strength * 0.65);
  const g = ctx.createRadialGradient(atom.x, atom.y, 0, atom.x, atom.y, mud.maxR);
  for (let i = 0; i <= 12; i++) {
    g.addColorStop(i / 12, `rgba(104,70,36,${0.74 * weight * calculateCloudDensity((i / 12) * mud.maxR * 0.999, mud)})`);
  }
  disc(ctx, atom.x, atom.y, mud.maxR, g);
  // Slow swirl of clods along the thickest ring
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + t * (0.1 + rand(i) * 0.12);
    const radius = mud.peakR + (rand(i * 3) - 0.5) * mud.width * 1.3;
    ctx.globalAlpha = weight * (0.2 + rand(i * 5) * 0.24);
    oval(ctx, atom.x + Math.cos(a) * radius, atom.y + Math.sin(a) * radius,
      15 + rand(i * 2) * 13, 6 + rand(i * 4) * 5, i % 3 ? '#5a3a1c' : '#a3763f', a + Math.PI / 2);
  }
  // Bubbles swell and pop
  for (let i = 0; i < 7; i++) {
    const p = (t * (0.24 + rand(i) * 0.2) + rand(i * 9)) % 1;
    const a = rand(i * 6) * Math.PI * 2 + Math.floor(t * (0.24 + rand(i) * 0.2) + rand(i * 9)) * 2.4;
    const radius = mud.peakR * (0.75 + rand(i * 8) * 0.55);
    const x = atom.x + Math.cos(a) * radius;
    const y = atom.y + Math.sin(a) * radius;
    ctx.globalAlpha = weight * (p < 0.85 ? 0.75 : (1 - p) * 5);
    ctx.beginPath();
    ctx.arc(x, y, p < 0.85 ? 2 + p * 6.5 : 8 + (p - 0.85) * 34, 0, Math.PI * 2);
    ctx.strokeStyle = '#d9b27a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    if (p < 0.85) disc(ctx, x - 1.6, y - 1.8, 1.3, '#f3dcb3');
  }
  ctx.globalAlpha = 1;
}

function mitten(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  disc(ctx, x, y, r, fill);
  ink(ctx, 2.2);
}

export function drawBody(ctx: Ctx, atom: Atom, pose: BodyPose): void {
  const { t, seed, look, near, mood } = pose;
  const r = bodyRadius(atom.Z);
  const small = Math.abs(atom.Z) < 25;
  const dx = (look?.x ?? atom.x) - atom.x;
  const dy = (look?.y ?? atom.y + 1) - atom.y;
  const far = Math.hypot(dx, dy) || 1;
  // Idle bodies glance around; a passing electron has their full attention.
  const gaze = look ? { x: dx / far, y: dy / far }
    : { x: Math.sin(t * 0.6 + seed * 2), y: 0.35 + 0.3 * Math.sin(t * 0.43 + seed) };
  const blink = t > 0 && (t * 0.27 + rand(seed + 3)) % 1 < 0.035;
  const breathe = 1 + Math.sin(t * 2 + seed) * 0.018;

  ctx.save();
  ctx.translate(atom.x, atom.y);
  glow(ctx, 0, 0, r * 2, small ? '150,240,130' : atom.Z > 0 ? '255,110,90' : '110,170,255', 0.34 + near * 0.3);

  if (atom.Z < 0) {
    // Bouncer: a rubbery ball that squashes away from whatever it shoves.
    const a = Math.atan2(dy, dx);
    ctx.rotate(a);
    ctx.scale(breathe * (1 + near * 0.16 * Math.sin(t * 34)), breathe * (1 - near * 0.12 * Math.sin(t * 34)));
    ctx.rotate(-a);
    for (let i = 0; i < 12; i++) {
      const k = (i / 12) * Math.PI * 2 + t * 0.25;
      disc(ctx, Math.cos(k) * r * 0.97, Math.sin(k) * r * 0.97, r * 0.2, '#6fa8ff');
      ink(ctx, 2);
    }
    disc(ctx, 0, 0, r, skin(ctx, r, '#c9e6ff', '#5b95ff', '#3349cf'));
    ink(ctx, 2.6);
    badge(ctx, -r * 0.62, r * 0.2, false);
    eyes(ctx, r * 0.23, r * 0.33, -r * 0.1, gaze, blink, '#5b95ff');
    // A big daft grin, wider when it gets to bounce something
    ctx.beginPath();
    ctx.arc(0, r * 0.26, r * (0.36 + near * 0.1), 0.05, Math.PI - 0.05);
    ctx.closePath();
    ctx.fillStyle = '#7a1f4b';
    ctx.fill();
    ink(ctx, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.12, r * 0.28, r * 0.24, r * 0.12);
  } else if (small) {
    // Lightweights barely pull at all, and look it.
    ctx.scale(breathe, breathe);
    disc(ctx, 0, 0, r, skin(ctx, r, '#e2ffc9', '#86d86a', '#3f9e57'));
    ink(ctx, 2.2);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      if (near > 0.3) ctx.arc(side * r * 0.36, -r * 0.08, r * 0.13, 0, Math.PI * 2);
      else ctx.arc(side * r * 0.36, -r * 0.14, r * 0.18, 0.2, Math.PI - 0.2);
      ink(ctx, 1.7);
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.2, 0.2, Math.PI - 0.2);
    ink(ctx, 1.5);
    if (near < 0.3) {
      ctx.textAlign = 'center';
      ctx.fillStyle = INK;
      for (let i = 0; i < 2; i++) {
        const p = (t * 0.35 + i / 2 + rand(seed)) % 1;
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
        ctx.font = `800 ${8 + p * 7}px ${FONT}`;
        ctx.fillText('z', r + 1 + p * 10, -r * 0.6 - p * 18);
      }
      ctx.globalAlpha = 1;
    }
  } else {
    // Proton: grumpy, grabby, and it leans toward whatever it is pulling.
    const lean = near * 3.4;
    const shake = near > 0.5 ? Math.sin(t * 46) * 0.9 : 0;
    ctx.translate((dx / far) * lean + shake, (dy / far) * lean);
    ctx.scale(breathe, breathe);
    const reach = r + 2 + near * 11;
    const aim = Math.atan2(dy, dx);
    for (const side of [-1, 1]) {
      const rest = { x: side * (r + 1), y: r * 0.42 + Math.sin(t * 2 + side) * 1.2 };
      const grab = { x: Math.cos(aim + side * 0.42) * reach, y: Math.sin(aim + side * 0.42) * reach };
      const k = Math.min(1, near * 1.6);
      mitten(ctx, rest.x + (grab.x - rest.x) * k, rest.y + (grab.y - rest.y) * k, r * 0.21, '#ff7d68');
    }
    disc(ctx, 0, 0, r, skin(ctx, r, '#ffc2ad', '#f5574a', '#b51e42'));
    ink(ctx, 2.6);
    badge(ctx, -r * 0.62, r * 0.2, true);
    eyes(ctx, r * 0.23, r * 0.34, -r * 0.08, gaze, blink, '#e24a49');
    // Eyebrows do most of the acting
    const scowl = mood === 'beaten' ? -0.1 : 0.16 + near * 0.07;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.62, -r * (0.36 + scowl));
      ctx.lineTo(side * r * 0.14, -r * (0.36 - scowl * 0.75));
      ink(ctx, r * 0.15);
    }
    ctx.beginPath();
    if (near > 0.35) {
      ctx.ellipse(0, r * 0.46, r * 0.26, r * (0.12 + near * 0.12), 0, 0, Math.PI * 2);
      ctx.fillStyle = '#7a1030';
      ctx.fill();
    } else if (mood === 'smug') {
      ctx.arc(0, r * 0.3, r * 0.3, 0.25, Math.PI - 0.25);
    } else {
      ctx.arc(0, r * 0.68, r * 0.28, Math.PI + 0.3, -0.3);
    }
    ink(ctx, 2.2);
  }
  ctx.restore();
}

/** A body nobody has identified yet. It rattles when the electron passes. */
export function drawCrate(ctx: Ctx, atom: Atom, near: number, t: number): void {
  const s = 23;
  ctx.save();
  ctx.translate(atom.x, atom.y);
  ctx.rotate(Math.sin(t * 40) * 0.09 * near + Math.sin(t * 1.4 + atom.x) * 0.02);
  glow(ctx, 0, 0, 54, '255,214,140', 0.4);
  ctx.beginPath();
  ctx.roundRect(-s, -s, s * 2, s * 2, 5);
  ctx.fillStyle = '#d79a54';
  ctx.fill();
  ink(ctx, 2.8);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(43,33,64,.3)';
  ctx.lineWidth = 2;
  for (const y of [-s / 3, s / 3]) {
    ctx.beginPath();
    ctx.moveTo(-s, y); ctx.lineTo(s, y);
    ctx.stroke();
  }
  poly(ctx, [[-s, -s], [s, -s], [s, -s + 7], [-s, -s + 7]], '#b57838');
  poly(ctx, [[-s, s], [s, s], [s, s - 7], [-s, s - 7]], '#b57838');
  ctx.restore();
  ctx.font = `900 27px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.strokeText('?', 0, 2);
  ctx.fillStyle = '#fff6dc';
  ctx.fillText('?', 0, 2);
  ctx.restore();
}

export function drawStar(ctx: Ctx, { x, y }: Point, t: number, seed: number, taken: boolean): void {
  ctx.save();
  ctx.translate(x, y + (taken ? 0 : Math.sin(t * 2.3 + seed * 2) * 2.6));
  if (!taken) glow(ctx, 0, 0, 34, '255,226,110', 0.6);
  ctx.rotate(taken ? 0 : Math.sin(t * 1.4 + seed) * 0.16);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 6.8 : 14;
    if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  if (taken) {
    ctx.setLineDash([3, 4]);
    ctx.globalAlpha = 0.65;
    ink(ctx, 1.8, '#ffffff');
  } else {
    ink(ctx, 6.5);
    ctx.fillStyle = '#ffd23c';
    ctx.fill();
    ink(ctx, 2.4, '#ffd23c');
    poly(ctx, [[-2, -10], [-4.6, -3.6], [-10, -3], [-5, 0], [-1, -4]], '#fff3b8');
  }
  ctx.restore();
}
