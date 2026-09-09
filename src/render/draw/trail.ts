import { drawParachute } from './parachute';
import { ExitMarker } from '../../engine/types';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../../engine/constants';

export interface DrawTrailOptions {
  ghostTrails: Float32Array[];
  activeTrail?: Float32Array | null;
  activePointCount?: number;
  currentLoss?: number;
  marker?: ExitMarker | null;
  isFinished?: boolean;
  solutionTrail?: Float32Array | null;
  solutionInfo?: { energyKeV: number; impactPm: number; landingX: number } | null;
  showSolutionGuide?: boolean;
}

function strokeTrail(ctx: CanvasRenderingContext2D, trail: Float32Array, count: number): void {
  if (count < 2) return;
  ctx.beginPath(); ctx.moveTo(trail[0], trail[1]);
  for (let i = 1; i < count; i++) ctx.lineTo(trail[i * 2], trail[i * 2 + 1]);
  ctx.stroke();
}

export function drawTrails(ctx: CanvasRenderingContext2D, options: DrawTrailOptions): void {
  const {
    ghostTrails, activeTrail, activePointCount = 0, currentLoss = 0, marker,
    isFinished = false, solutionTrail, solutionInfo, showSolutionGuide = false,
  } = options;
  ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  if (showSolutionGuide && solutionTrail && solutionTrail.length >= 4) {
    ctx.save(); ctx.setLineDash([5, 7]); ctx.strokeStyle = 'rgba(56,189,248,0.9)';
    ctx.lineWidth = 2; ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 7;
    strokeTrail(ctx, solutionTrail, solutionTrail.length / 2); ctx.restore();
    if (solutionInfo) {
      const x = solutionTrail[0]; const y = solutionTrail[1] + 28;
      const text = `${solutionInfo.energyKeV} keV · b ${solutionInfo.impactPm > 0 ? '+' : ''}${solutionInfo.impactPm} pm · land x ${solutionInfo.landingX.toFixed(1)}`;
      ctx.font = '700 10px ui-monospace, monospace';
      const width = ctx.measureText(text).width + 16;
      ctx.fillStyle = 'rgba(2,8,15,0.9)'; ctx.strokeStyle = '#38BDF8';
      ctx.beginPath(); ctx.roundRect(x - width / 2, y - 12, width, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#BAE6FD'; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 2);
    }
  }

  ghostTrails.forEach((trail, index) => {
    ctx.strokeStyle = `rgba(180,110,0,${0.12 + index * 0.06})`;
    ctx.lineWidth = 1.3; strokeTrail(ctx, trail, trail.length / 2);
  });

  if (activeTrail && activePointCount > 1) {
    const count = Math.min(activePointCount, activeTrail.length / 2);
    ctx.strokeStyle = '#E8A000'; ctx.lineWidth = 2.4; ctx.shadowColor = '#FFD700'; ctx.shadowBlur = 5;
    strokeTrail(ctx, activeTrail, count); ctx.shadowBlur = 0;

    if (!isFinished) {
      const x = activeTrail[(count - 1) * 2]; const y = activeTrail[(count - 1) * 2 + 1];
      const previous = Math.max(0, count - 3);
      const dx = x - activeTrail[previous * 2];
      const dy = y - activeTrail[previous * 2 + 1];
      const tilt = Math.max(-0.9, Math.min(0.9, Math.atan2(dx, Math.max(0.1, dy))));
      drawParachute(ctx, x, y, currentLoss, tilt);
    }
  }

  if (isFinished && marker) {
    drawParachute(ctx, marker.x, marker.y, marker.lossEV ?? 0);
    const color = marker.hit ? '#4ADE80' : marker.targetMatch ? '#FBBF24' : '#FB7185';
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(marker.x, marker.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(marker.x, marker.y, 13, 0, Math.PI * 2); ctx.stroke();

    const text = marker.hit
      ? `🪂 SAFE TOUCHDOWN · x ${marker.x.toFixed(1)} · ΔE ${(marker.lossEV ?? 0).toFixed(1)} eV`
      : `${marker.targetMatch ? 'AIR DRAG TOLL MISSED' : 'MISSED LANDING BAR'} · x ${marker.x.toFixed(1)} · ΔE ${(marker.lossEV ?? 0).toFixed(1)} eV`;
    ctx.font = '800 11px ui-monospace, monospace';
    const badgeW = ctx.measureText(text).width + 20;
    const badgeX = Math.max(badgeW / 2 + 8, Math.min(WORLD_WIDTH - badgeW / 2 - 8, marker.x));
    const badgeY = marker.y > WORLD_HEIGHT / 2 ? marker.y - 52 : marker.y + 30;
    ctx.fillStyle = 'rgba(2,8,15,0.94)'; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.roundRect(badgeX - badgeW / 2, badgeY - 12, badgeW, 24, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F8FAFC'; ctx.textAlign = 'center'; ctx.fillText(text, badgeX, badgeY + 4);
  }
}
