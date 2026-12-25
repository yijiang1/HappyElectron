import { WORLD_WIDTH } from '../../engine/constants';

export type Ctx = CanvasRenderingContext2D;

/** Every character shares one ink colour, which is what makes them look like one set of stickers. */
export const INK = '#2b2140';
export const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", Nunito, system-ui, sans-serif';

/** Repeatable noise in [0, 1): scenery looks hand-placed but never changes between draws. */
export function rand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

export function disc(ctx: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, tilt = 0): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), tilt, 0, Math.PI * 2);
  ctx.fill();
}

export function poly(ctx: Ctx, points: number[][], fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** Outlines the current path. */
export function ink(ctx: Ctx, width = 2.4, color = INK): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Soft light. Much cheaper per frame than shadowBlur. */
export function glow(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.5, `rgba(${rgb},${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  disc(ctx, x, y, r, g);
}

/** Matches a canvas to its displayed pixels (up to 2x) and maps drawing to world units. */
export function fitCanvas(canvas: HTMLCanvasElement): Ctx {
  const ctx = canvas.getContext('2d')!;
  const width = Math.max(1, Math.min(WORLD_WIDTH * 2, Math.round(canvas.clientWidth * window.devicePixelRatio)));
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * 9 / 16);
  }
  const scale = canvas.width / WORLD_WIDTH;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return ctx;
}
