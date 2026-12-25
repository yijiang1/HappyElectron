import { Point } from '../../engine/types';
import { Ctx, disc, glow, ink, INK, oval, poly } from './kit';

export type Mood = 'calm' | 'whee' | 'happy' | 'sad' | 'splat' | 'dizzy';

export interface ElectronPose {
  t: number;
  mood: Mood;
  /** Canopy angle in radians, 0 is straight overhead. It trails the electron's real velocity. */
  swing: number;
  /** How far the canopy has unfolded, 0 to 1. */
  open: number;
  /** Unit direction the eyes follow. */
  look: Point;
}

/** The happy pilot, centred exactly on the simulated electron position. */
export function drawElectron(ctx: Ctx, x: number, y: number, pose: ElectronPose): void {
  const { t, mood, swing, open, look } = pose;
  const flying = mood === 'whee';
  ctx.save();
  ctx.translate(x, y);
  glow(ctx, 0, 0, 42, '255,221,87', 0.55);
  if (open > 0.02) {
    ctx.save();
    ctx.rotate(swing);
    drawCanopy(ctx, open, t);
    ctx.restore();
  }
  if (mood === 'happy') ctx.translate(0, -Math.abs(Math.sin(t * 7)) * 9);
  if (mood === 'splat') ctx.scale(1.25, 0.72);
  ctx.rotate(flying ? swing * 0.4 : mood === 'sad' ? 0.12 : Math.sin(t * 1.7) * 0.05);

  // Mittens hold the lines in flight and wave after a good landing.
  const wave = mood === 'happy' ? Math.sin(t * 14) * 2.6 : 0;
  const hands = flying || mood === 'happy' ? [-9.5, -9.5 + wave] : [-12, 5.5];
  for (const side of [-1, 1]) {
    disc(ctx, side * -hands[0], hands[1] * (mood === 'happy' && side > 0 ? 1.12 : 1), 3.5, '#ffcf33');
    ink(ctx, 1.8);
  }

  const body = ctx.createRadialGradient(-4, -5, 1, 0, 0, 13);
  body.addColorStop(0, '#fff7bd');
  body.addColorStop(0.5, '#ffd834');
  body.addColorStop(1, '#ff9f1c');
  disc(ctx, 0, 0, 12, body);
  ink(ctx, 2.4);

  // Aviator cap, wearing the electron's minus sign
  ctx.beginPath();
  ctx.arc(0, 0, 12, Math.PI * 1.07, -Math.PI * 0.07);
  ctx.quadraticCurveTo(0, -7.6, -11.7, -2.6);
  ctx.closePath();
  ctx.fillStyle = '#9a5a33';
  ctx.fill();
  ink(ctx, 1.9);
  for (const side of [-1, 1]) {
    oval(ctx, side * 11.2, 1.2, 2.5, 4.3, '#7d4526');
    ink(ctx, 1.5);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-3.1, -9.8, 6.2, 2.1, 1);
  ctx.fill();

  // Goggles with real eyes behind them
  const blink = mood === 'calm' && (t * 0.29) % 1 < 0.035;
  for (const side of [-1, 1]) {
    const ex = side * 4.5;
    disc(ctx, ex, -0.8, 4.3, '#d6f5ff');
    ink(ctx, 1.9, '#5b3320');
    if (mood === 'splat' || mood === 'dizzy') {
      ctx.beginPath();
      ctx.moveTo(ex - 1.8, -2.6); ctx.lineTo(ex + 1.8, 1);
      ctx.moveTo(ex + 1.8, -2.6); ctx.lineTo(ex - 1.8, 1);
      ink(ctx, 1.6);
    } else if (mood === 'happy') {
      ctx.beginPath();
      ctx.arc(ex, 0.4, 2.2, Math.PI + 0.25, -0.25);
      ink(ctx, 1.8);
    } else if (blink) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.4, -0.6); ctx.lineTo(ex + 2.4, -0.6);
      ink(ctx, 1.6);
    } else {
      disc(ctx, ex + look.x * 1.6, -0.8 + look.y * 1.6, 2, INK);
      disc(ctx, ex + look.x * 1.6 - 0.7, -1.5 + look.y * 1.6, 0.7, '#ffffff');
    }
  }
  ctx.globalAlpha = 0.55;
  oval(ctx, -7.6, 4.6, 2, 1.3, '#ff7a59');
  oval(ctx, 7.6, 4.6, 2, 1.3, '#ff7a59');
  ctx.globalAlpha = 1;

  ctx.beginPath();
  if (flying || mood === 'happy') {
    ctx.arc(0, 4.6, mood === 'happy' ? 4 : 3.2, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#8c2230';
    ctx.fill();
    ink(ctx, 1.5);
    oval(ctx, 0, 7, 1.8, 0.9, '#ff8f8f');
  } else if (mood === 'calm') {
    ctx.arc(0, 4.4, 2.9, 0.25, Math.PI - 0.25);
    ink(ctx, 1.6);
  } else {
    ctx.arc(0, 8.4, 2.8, Math.PI + 0.35, -0.35);
    ink(ctx, 1.6);
  }
  if (mood === 'sad') oval(ctx, 9.4, 4.5 + ((t * 9) % 5), 1.3, 2, '#5cc8ff');
  ctx.restore();

  if (mood === 'dizzy') {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * Math.PI * 2) / 3;
      const sx = x + Math.cos(a) * 17;
      const sy = y - 15 + Math.sin(a) * 5;
      poly(ctx, [[sx, sy - 4], [sx + 1.3, sy - 1.3], [sx + 4, sy], [sx + 1.3, sy + 1.3], [sx, sy + 4], [sx - 1.3, sy + 1.3], [sx - 4, sy], [sx - 1.3, sy - 1.3]], '#ffe45c');
      ink(ctx, 1.2);
    }
  }
}

const RIM = [-1, -0.6, -0.2, 0.2, 0.6, 1];

function drawCanopy(ctx: Ctx, open: number, t: number): void {
  const w = 25 * open;
  const h = 21 * (0.45 + 0.55 * open);
  const rim = -20 - 11 * open;
  ctx.beginPath();
  for (const k of [-1, -0.45, 0.45, 1]) {
    ctx.moveTo(k * w, rim + 1);
    ctx.lineTo(Math.sign(k) * 9.5, -10);
  }
  ink(ctx, 1.5, 'rgba(43,33,64,.75)');

  // Panels bulge outward: each edge is an ellipse from the rim to the apex.
  const flutter = (i: number) => rim + 3.4 + Math.sin(t * 16 + i * 1.7) * 0.8;
  const panel = (from: number, to: number) => {
    ctx.beginPath();
    ctx.ellipse(0, rim, Math.abs(from) * w, h, 0, from < 0 ? Math.PI : 0, Math.PI * 1.5, from > 0);
    ctx.ellipse(0, rim, Math.abs(to) * w, h, 0, -Math.PI / 2, to < 0 ? -Math.PI : 0, to < 0);
    ctx.quadraticCurveTo(((from + to) / 2) * w, flutter(from * 5), from * w, rim);
    ctx.closePath();
  };
  for (let i = 0; i < 5; i++) {
    panel(RIM[i], RIM[i + 1]);
    ctx.fillStyle = i % 2 ? '#fff6e6' : '#ff5563';
    ctx.fill();
  }
  ctx.globalAlpha = 0.3;
  oval(ctx, -w * 0.4, rim - h * 0.6, w * 0.26, h * 0.2, '#ffffff', -0.6);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(0, rim, w, h, 0, Math.PI, 0);
  for (let i = 5; i > 0; i--) ctx.quadraticCurveTo(((RIM[i] + RIM[i - 1]) / 2) * w, flutter(RIM[i - 1] * 5), RIM[i - 1] * w, rim);
  ctx.closePath();
  ink(ctx, 2.3);
  disc(ctx, 0, rim - h, 2.3, '#fff6e6');
  ink(ctx, 1.5);
}
