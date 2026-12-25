import { WORLD_WIDTH, WORLD_HEIGHT, ABSORB_EV } from '../../engine/constants';
import { Ctx, disc, FONT, ink, INK } from './kit';

export type LossRange = { min: number; max: number };

export const roundLoss = (loss: number) => Math.round(loss * 10) / 10;

export function lossColor(loss: number, range: LossRange): string {
  const rounded = roundLoss(loss);
  return rounded > range.max ? '#ff7a45' : rounded >= range.min ? '#4be38a' : '#5cc8ff';
}

/** A measured-loss wake: only revealed trajectory samples can affect its appearance. */
export function drawLossTrail(ctx: Ctx, trail: Float32Array, losses: Float32Array, count: number, range: LossRange): void {
  // One stroke per run of equal colour instead of one per sample.
  for (let start = 0; start < count - 1;) {
    const color = lossColor(losses[start] ?? 0, range);
    let end = start + 1;
    while (end < count - 1 && lossColor(losses[end] ?? 0, range) === color) end++;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(trail[start * 2], trail[start * 2 + 1]);
    for (let i = start + 1; i <= end; i++) ctx.lineTo(trail[i * 2], trail[i * 2 + 1]);
    ctx.stroke();
    start = end;
  }
}

/** Energy motes shed from the recent wake only where measured loss increased. */
export function drawLossMotes(ctx: Ctx, trail: Float32Array, losses: Float32Array, count: number): void {
  ctx.save();
  for (let i = Math.max(1, count - 60); i < count; i += 3) {
    const gain = (losses[i] ?? 0) - (losses[Math.max(0, i - 3)] ?? 0);
    if (gain < 0.03) continue;
    const age = (count - i) / 60;
    const side = i % 2 ? 1 : -1;
    ctx.globalAlpha = (1 - age) * 0.9;
    disc(ctx, trail[i * 2] + side * (9 + age * 24), trail[i * 2 + 1] - age * 12, 1.6 + Math.min(2.6, gain * 7), '#8c5b2c');
  }
  ctx.restore();
}

/** Small instrument attached to the electron, never a pre-flight prediction. */
export function drawLossHalo(ctx: Ctx, x: number, y: number, loss: number, range: LossRange, finished: boolean): void {
  const scale = Math.max(ABSORB_EV, range.max * 1.2);
  const angle = (value: number) => -Math.PI / 2 + Math.min(1, value / scale) * Math.PI * 2;
  const color = lossColor(loss, range);
  const arc = (r: number, from: number, to: number, width: number, stroke: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r, from, to);
    ink(ctx, width, stroke);
  };
  ctx.save();
  arc(23, 0, Math.PI * 2, 7, 'rgba(43,33,64,.55)');
  // Outer green arc and end ticks encode the acceptable loss window.
  arc(30, angle(range.min), angle(range.max), 5.5, INK);
  arc(30, angle(range.min), angle(range.max), 2.8, '#4be38a');
  arc(23, -Math.PI / 2, angle(Math.max(0.01, loss)), 4, color);
  const a = angle(loss);
  disc(ctx, x + Math.cos(a) * 23, y + Math.sin(a) * 23, 3.6, '#ffffff');

  const right = x < WORLD_WIDTH - 190;
  const labelX = x + (right ? 42 : -42);
  const labelY = Math.max(88, Math.min(WORLD_HEIGHT - 76, y - 3));
  const rounded = roundLoss(loss);
  const status = finished
    ? rounded > range.max ? `${(rounded - range.max).toFixed(1)} too muddy`
      : rounded < range.min ? `${(range.min - rounded).toFixed(1)} too clean` : 'just right!'
    : `want ${range.min}–${range.max}`;
  ctx.textAlign = right ? 'left' : 'right';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  for (const [text, size, dy, fill] of [[`${loss.toFixed(0)} eV`, 17, 0, '#ffffff'], [status, 12, 16, color]] as const) {
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.lineWidth = 5;
    ctx.strokeText(text, labelX, labelY + dy);
    ctx.fillStyle = fill;
    ctx.fillText(text, labelX, labelY + dy);
  }
  ctx.restore();
}
