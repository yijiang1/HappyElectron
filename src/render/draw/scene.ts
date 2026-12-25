import { DETECTOR_MIN_X, DETECTOR_MAX_X, FLOOR_Y, WORLD_HEIGHT } from '../../engine/constants';
import { Goal, Wall } from '../../engine/types';
import { crystal, drawBackdrop } from './backdrop';
import { Ctx, disc, glow, ink, INK, oval, poly, rand } from './kit';

export interface DrawSceneOptions { world: number; goal?: Goal; walls?: Wall[] }

/** Everything that stands still. Animated parts live on the canvas above this one. */
export function drawScene(ctx: Ctx, { world, goal, walls = [] }: DrawSceneOptions): void {
  drawBackdrop(ctx, world);
  drawGround(ctx, world);
  for (const wall of walls) drawWall(ctx, wall);
  if (goal) drawPad(ctx, goal);
}

/** The top edge is the exact collision plane used by the simulation, and it ends where the strip ends. */
function drawGround(ctx: Ctx, world: number): void {
  const [top, face, deep] = [
    ['#8ed65f', '#a9713f', '#7c4e2c'],
    ['#e9b48c', '#a8696a', '#74455a'],
    ['#b28a55', '#7b5a3a', '#4f3a2a'],
    ['#a79bd4', '#6a5a9c', '#43346f'],
    ['#8f86e0', '#4c4096', '#2b2263'],
  ][world - 1];
  const width = DETECTOR_MAX_X - DETECTOR_MIN_X;
  const outline = () => {
    ctx.beginPath();
    ctx.roundRect(DETECTOR_MIN_X, FLOOR_Y, width, WORLD_HEIGHT, [8, 8, 0, 0]);
  };
  ctx.save();
  outline();
  ctx.clip();
  const g = ctx.createLinearGradient(0, FLOOR_Y, 0, WORLD_HEIGHT);
  g.addColorStop(0, face);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fillRect(DETECTOR_MIN_X, FLOOR_Y, width, WORLD_HEIGHT - FLOOR_Y);
  if (world === 3) {
    // Boardwalk planks
    ctx.fillStyle = 'rgba(43,33,64,.22)';
    for (let x = DETECTOR_MIN_X; x < DETECTOR_MAX_X; x += 38) ctx.fillRect(x, FLOOR_Y, 2, 54);
  } else {
    for (let i = 0; i < 60; i++) {
      oval(ctx, 30 + rand(i * 1.7) * 900, FLOOR_Y + 21 + rand(i * 3.1) * 32, 4 + rand(i) * 9, 3 + rand(i * 7) * 4,
        i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(43,33,64,.13)');
    }
  }
  ctx.fillStyle = top;
  ctx.fillRect(DETECTOR_MIN_X, FLOOR_Y, width, 11);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.fillRect(DETECTOR_MIN_X, FLOOR_Y, width, 2.5);
  // Drips of turf, moss or gravel break up the straight edge.
  for (let x = DETECTOR_MIN_X; x < DETECTOR_MAX_X; x += 15) disc(ctx, x + 7, FLOOR_Y + 10, 5 + rand(x) * 3.4, top);
  ctx.restore();
  outline();
  ink(ctx, 2.4);
  if (world === 1) {
    ctx.strokeStyle = '#5fae3e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = 34 + rand(i * 2.9) * 890;
      ctx.beginPath();
      ctx.moveTo(x - 3, FLOOR_Y - 6); ctx.lineTo(x, FLOOR_Y); ctx.lineTo(x + 4, FLOOR_Y - 7);
      ctx.stroke();
    }
  }
}

function drawPad(ctx: Ctx, { landing: { min, max } }: Goal): void {
  const width = max - min;
  const mid = (min + max) / 2;
  ctx.save();
  // Cushion under the target line
  ctx.beginPath();
  ctx.roundRect(min - 3, FLOOR_Y - 1, width + 6, 27, 8);
  ctx.fillStyle = '#f7fff2';
  ctx.fill();
  ink(ctx, 2.6);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#ff6b57';
  for (let x = min - 30; x < max + 30; x += 22) {
    poly(ctx, [[x, FLOOR_Y + 27], [x + 11, FLOOR_Y + 12], [x + 22, FLOOR_Y + 12], [x + 11, FLOOR_Y + 27]], '#ff6b57');
  }
  // The green bar is exactly the scoring window: what looks like a hit is one.
  ctx.fillStyle = '#00C853';
  ctx.fillRect(min, FLOOR_Y, width, 12);
  ctx.restore();
  for (const [rx, ry, color] of [[21, 4.6, '#ffffff'], [14, 3.1, '#ff6b57'], [6.5, 1.6, '#ffffff']] as const) {
    oval(ctx, mid, FLOOR_Y + 6, rx, ry, color);
  }
  // Pennants mark the edges by shape as well as colour.
  for (const [x, dir] of [[min, 1], [max, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 2);
    ctx.lineTo(x, FLOOR_Y - 34);
    ink(ctx, 3.4);
    ink(ctx, 1.4, '#ffffff');
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y - 34);
    ctx.lineTo(x + dir * 17, FLOOR_Y - 27.5);
    ctx.lineTo(x, FLOOR_Y - 21);
    ctx.closePath();
    ctx.fillStyle = '#ffb703';
    ctx.fill();
    ink(ctx, 1.8);
  }
  ctx.restore();
}

function drawWall(ctx: Ctx, { x, y, w, h }: Wall): void {
  const edge: number[][] = [];
  const jag = (i: number) => (rand(x + y * 3 + i * 1.9) - 0.5) * 5;
  const n = Math.max(2, Math.round(w / 17));
  for (let i = 0; i <= n; i++) edge.push([x + (w * i) / n, y + (i % n ? jag(i) : 2)]);
  for (let i = n; i >= 0; i--) edge.push([x + (w * i) / n, y + h + (i % n ? jag(i + 50) : -2)]);
  // Crystals glow at the ends, so the gaps are easy to spot.
  const ends = [[x + 9, -0.25], [x + w - 9, 0.25]].filter(([cx]) => cx > DETECTOR_MIN_X + 20 && cx < DETECTOR_MAX_X - 20);
  for (const [cx, lean] of ends) {
    glow(ctx, cx, y - 6, 42, '110,235,255', 0.5);
    crystal(ctx, cx, y + 3, 23, lean, '#c9fbff', '#4fb4ea');
    crystal(ctx, cx - lean * 38, y + 3, 14, -lean, '#ffc9f3', '#cf62cf');
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#d6ceff');
  g.addColorStop(0.35, '#9385ea');
  g.addColorStop(1, '#5a4bb0');
  poly(ctx, edge, g);
  ink(ctx, 7, 'rgba(200,220,255,.5)'); // Rim light: rock has to stand out from the night sky
  ink(ctx, 2.6);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  edge.slice(0, n + 1).forEach(([px, py], i) => (i ? ctx.lineTo(px, py + 3) : ctx.moveTo(px, py + 3)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(43,33,64,.35)';
  for (let i = 1; i < n; i += 2) {
    const cx = x + (w * (i + rand(x + i))) / n;
    ctx.beginPath();
    ctx.moveTo(cx, y + 5);
    ctx.lineTo(cx + 5, y + h * 0.55);
    ctx.lineTo(cx + 1, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

/** Bouncing arrows over the pad: the goal reads without any text. */
export function drawPadBeacon(ctx: Ctx, { landing: { min, max } }: Goal, t: number): void {
  const mid = (min + max) / 2;
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.7 + i / 3) % 1;
    const y = FLOOR_Y - 62 + p * 34;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    ctx.beginPath();
    ctx.moveTo(mid - 11, y - 6);
    ctx.lineTo(mid, y + 5);
    ctx.lineTo(mid + 11, y - 6);
    ink(ctx, 8, INK);
    ink(ctx, 4, '#7dffb0');
  }
  ctx.globalAlpha = 1;
}
