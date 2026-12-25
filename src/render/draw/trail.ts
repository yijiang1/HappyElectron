import { FLOOR_Y, GUN_Y, WALL_PAD } from '../../engine/constants';
import { Wall } from '../../engine/types';
import { Ctx, disc, ink, INK } from './kit';
import { drawLossMotes, drawLossTrail, LossRange } from './energy';

function trace(ctx: Ctx, trail: Float32Array, from: number, to: number): void {
  ctx.beginPath();
  ctx.moveTo(trail[from * 2], trail[from * 2 + 1]);
  for (let i = from + 1; i < to; i++) ctx.lineTo(trail[i * 2], trail[i * 2 + 1]);
}

/** Past flights, newest strongest, each pinned where it came down. */
export function drawGhosts(ctx: Ctx, ghosts: Float32Array[]): void {
  ctx.save();
  ghosts.forEach((trail, i) => {
    const n = trail.length / 2;
    const age = ghosts.length - 1 - i;
    ctx.globalAlpha = 0.72 - age * 0.17;
    ctx.setLineDash([1, 9]);
    trace(ctx, trail, 0, n);
    ink(ctx, 5.4, 'rgba(43,33,64,.6)');
    ink(ctx, 3, '#ffffff');
    ctx.setLineDash([]);
    const y = trail[n * 2 - 1];
    if (y >= FLOOR_Y - 1) {
      disc(ctx, trail[n * 2 - 2], y, 4.6 - age * 0.5, '#ffffff');
      ink(ctx, 2);
    }
  });
  ctx.restore();
}

export function drawFlightTrail(ctx: Ctx, trail: Float32Array, losses: Float32Array, count: number,
  range: LossRange | undefined, flying: boolean): void {
  if (count < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  trace(ctx, trail, 0, count);
  ink(ctx, 8.5, 'rgba(43,33,64,.42)');
  if (range) {
    ctx.lineWidth = 4.6;
    drawLossTrail(ctx, trail, losses, count, range);
  } else {
    ink(ctx, 4.6, '#ffd23c');
  }
  if (flying) {
    // Bright comet tail over the last stretch
    for (let k = 0; k < 4; k++) {
      const from = Math.max(0, count - 26 * (4 - k));
      trace(ctx, trail, from, count);
      ink(ctx, 1.2 + k * 1.5, 'rgba(255,255,255,.5)');
    }
  }
  if (losses[count - 1] > 0) drawLossMotes(ctx, trail, losses, flying ? count : 0);
  ctx.restore();
}

/** Where the electron would go if nothing pulled or pushed it. */
export function drawGuide(ctx: Ctx, x: number, walls: Wall[], t: number): void {
  const stop = Math.min(FLOOR_Y, ...walls
    .filter((w) => x >= w.x - WALL_PAD && x <= w.x + w.w + WALL_PAD)
    .map((w) => w.y));
  ctx.save();
  for (let y = GUN_Y + 26 + ((t * 26) % 15); y < stop - 4; y += 15) {
    ctx.globalAlpha = 0.85 - 0.55 * ((y - GUN_Y) / (FLOOR_Y - GUN_Y));
    disc(ctx, x, y, 2.9, INK);
    disc(ctx, x, y, 1.9, '#ffffff');
  }
  ctx.restore();
}

export interface RigPose { x: number; min: number; max: number; t: number; loaded: boolean; nudge: number }

/** The cable car that carries the electron to its drop spot. The rail is exactly as long as the slot. */
export function drawRig(ctx: Ctx, { x, min, max, t, loaded, nudge }: RigPose): void {
  const locked = min === max;
  const y = 11;
  ctx.save();
  if (!locked) {
    ctx.beginPath();
    ctx.moveTo(min - 24, y); ctx.lineTo(max + 24, y);
    ink(ctx, 9);
    ink(ctx, 5, '#e8ecf6');
    for (const end of [min - 24, max + 24]) {
      disc(ctx, end, y, 7, '#ff6b57');
      ink(ctx, 2.4);
    }
  }
  // Trolley
  ctx.translate(x, loaded ? 0 : -1.5);
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, 22);
  ink(ctx, 4.6);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.quadraticCurveTo(side * (loaded ? 11 : 17), 20, side * (loaded ? 9.5 : 18), loaded ? 28 : 30);
    ink(ctx, 5);
    ink(ctx, 2, '#c4cbe0');
  }
  ctx.beginPath();
  ctx.roundRect(-20, 4, 40, 14, 7);
  ctx.fillStyle = '#ff6b57';
  ctx.fill();
  ink(ctx, 2.4);
  if (locked) {
    // Padlock: this level fixes the drop spot.
    ctx.beginPath();
    ctx.arc(0, 9, 3, Math.PI, 0);
    ink(ctx, 1.9, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, 9, 8, 6);
  } else {
    for (const side of [-1, 1]) {
      disc(ctx, side * 10.5, y, 3.9, '#fff6e6');
      ink(ctx, 1.8);
      ctx.beginPath();
      ctx.moveTo(side * 10.5, y);
      ctx.lineTo(side * 10.5 + Math.cos(x / 4) * 3, y + Math.sin(x / 4) * 3);
      ink(ctx, 1.4);
    }
    if (loaded && nudge > 0) {
      // Drag handles
      for (const side of [-1, 1]) {
        const ax = side * (32 + Math.sin(t * 4.5) * 3);
        ctx.globalAlpha = nudge;
        ctx.beginPath();
        ctx.moveTo(ax - side * 4, GUN_Y - 7); ctx.lineTo(ax + side * 4, GUN_Y); ctx.lineTo(ax - side * 4, GUN_Y + 7);
        ink(ctx, 7);
        ink(ctx, 3.4, '#ffffff');
      }
    }
  }
  ctx.restore();
}
