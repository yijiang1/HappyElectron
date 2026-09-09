import {
  CENTER_X, CENTER_Y, DETECTOR_BANDS, DETECTOR_RING_R, GUN_Y,
  WORLD_HEIGHT, WORLD_WIDTH,
} from '../../engine/constants';
import { Atom, Goal } from '../../engine/types';
import { resolveCloudProfile } from '../../engine/loss';

export interface DrawSceneOptions { atoms: Atom[]; goal?: Goal; impactPm: number; }

function strokeAngleWindow(ctx: CanvasRenderingContext2D, minDeg: number, maxDeg: number): void {
  const min = minDeg * Math.PI / 180;
  const max = maxDeg * Math.PI / 180;
  ctx.beginPath();
  // A window starting at zero spans both sides of the downward beam axis.
  ctx.arc(CENTER_X, CENTER_Y, DETECTOR_RING_R, Math.PI / 2 - max, Math.PI / 2 + (minDeg === 0 ? max : -min));
  ctx.stroke();
  if (minDeg > 0) {
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, DETECTOR_RING_R, Math.PI / 2 + min, Math.PI / 2 + max);
    ctx.stroke();
  }
}

export function drawScene(ctx: CanvasRenderingContext2D, { atoms, goal, impactPm }: DrawSceneOptions): void {
  const bg = ctx.createRadialGradient(CENTER_X, CENTER_Y, 20, CENTER_X, CENTER_Y, 520);
  bg.addColorStop(0, '#12283A'); bg.addColorStop(0.65, '#081722'); bg.addColorStop(1, '#03080D');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.save();
  ctx.strokeStyle = 'rgba(110,231,183,0.055)'; ctx.lineWidth = 1;
  for (let x = 40; x < WORLD_WIDTH; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_HEIGHT); ctx.stroke();
  }
  for (let y = 30; y < WORLD_HEIGHT; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_WIDTH, y); ctx.stroke();
  }
  ctx.restore();

  // The renderer and engine use the same canonical angular detector definition.
  ctx.save(); ctx.lineCap = 'butt';
  for (const band of DETECTOR_BANDS) {
    ctx.strokeStyle = band.color; ctx.globalAlpha = band.id === 'GAP' ? 0.2 : 0.48;
    ctx.lineWidth = band.id === 'GAP' ? 10 : 16;
    strokeAngleWindow(ctx, band.a0, band.a1);
    if (band.id !== 'GAP') {
      const mid = (band.a0 + band.a1) / 2 * Math.PI / 180;
      const lx = CENTER_X + Math.sin(mid) * (DETECTOR_RING_R + 30);
      const ly = CENTER_Y + Math.cos(mid) * (DETECTOR_RING_R + 30);
      ctx.globalAlpha = 0.9; ctx.fillStyle = band.color;
      ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(band.id, lx, ly + 3);
    }
  }
  ctx.globalAlpha = 1;
  if (goal) {
    ctx.strokeStyle = '#FBBF24'; ctx.shadowColor = '#FBBF24';
    ctx.shadowBlur = 14; ctx.lineWidth = 7; strokeAngleWindow(ctx, goal.angle.min, goal.angle.max);
  }
  ctx.shadowBlur = 0; ctx.restore();

  ctx.save(); ctx.strokeStyle = 'rgba(226,232,240,0.38)'; ctx.fillStyle = '#94A3B8';
  ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'center';
  for (const deg of [0, 10, 25, 65, 120, 180]) {
    const rad = deg * Math.PI / 180;
    for (const sign of deg === 0 || deg === 180 ? [1] : [-1, 1]) {
      const x0 = CENTER_X + sign * Math.sin(rad) * (DETECTOR_RING_R - 9);
      const y0 = CENTER_Y + Math.cos(rad) * (DETECTOR_RING_R - 9);
      const x1 = CENTER_X + sign * Math.sin(rad) * (DETECTOR_RING_R + 9);
      const y1 = CENTER_Y + Math.cos(rad) * (DETECTOR_RING_R + 9);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      if (sign === 1) ctx.fillText(`${deg}°`, x1 + 14, y1 + 3);
    }
  }
  ctx.restore();

  for (const atom of atoms) {
    const cloud = resolveCloudProfile(atom.cloud);
    if (cloud) {
      const haze = ctx.createRadialGradient(atom.x, atom.y, 4, atom.x, atom.y, cloud.maxR);
      haze.addColorStop(0, 'rgba(56,189,248,0.04)');
      haze.addColorStop(cloud.peakR / cloud.maxR, `rgba(56,189,248,${0.26 * cloud.strength})`);
      haze.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = haze; ctx.beginPath(); ctx.arc(atom.x, atom.y, cloud.maxR, 0, Math.PI * 2); ctx.fill();
      ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(125,211,252,0.35)';
      ctx.beginPath(); ctx.arc(atom.x, atom.y, cloud.peakR, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    const radius = 10 + Math.min(11, Math.sqrt(atom.Z));
    ctx.fillStyle = '#F59E0B'; ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = 15;
    ctx.beginPath(); ctx.arc(atom.x, atom.y, radius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#1F2937'; ctx.font = '800 10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`+${atom.Z}`, atom.x, atom.y + 3.5);
    if (atom.label) {
      ctx.fillStyle = '#CBD5E1'; ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(atom.label, atom.x, atom.y + radius + 15);
    }
  }

  const gunX = CENTER_X + impactPm;
  ctx.save(); ctx.strokeStyle = 'rgba(110,231,183,0.42)'; ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(gunX, GUN_Y); ctx.lineTo(gunX, CENTER_Y); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#334155'; ctx.fillRect(gunX - 13, 3, 26, 26);
  ctx.strokeStyle = '#6EE7B7'; ctx.lineWidth = 2; ctx.strokeRect(gunX - 13, 3, 26, 26);
  ctx.fillStyle = '#A7F3D0'; ctx.beginPath(); ctx.arc(gunX, GUN_Y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 9px ui-monospace, monospace'; ctx.textAlign = 'center';
  ctx.fillText(`${impactPm > 0 ? '+' : ''}${impactPm} pm`, gunX, 51); ctx.restore();

  if (goal) {
    ctx.fillStyle = 'rgba(2,8,15,0.86)'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(14, 12, 275, goal.loss ? 54 : 38, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FBBF24'; ctx.font = '800 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`TARGET  |θ| = ${goal.angle.min}–${goal.angle.max}°`, 25, 34);
    if (goal.loss) {
      ctx.fillStyle = '#7DD3FC'; ctx.fillText(`EELS LOSS = ${goal.loss.min}–${goal.loss.max} eV`, 25, 54);
    }
  }
}
