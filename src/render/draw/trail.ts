import { ExitMarker } from '../../engine/types';
import { ABSORB_EV, WORLD_WIDTH, WORLD_HEIGHT } from '../../engine/constants';

export interface DrawTrailOptions {
  ghostTrails: Float32Array[];
  activeTrail?: Float32Array | null;
  activePointCount?: number; // Number of (x,y) points to draw from activeTrail
  currentLoss?: number;
  marker?: ExitMarker | null;
  isFinished?: boolean;
  solutionTrail?: Float32Array | null;
  solutionInfo?: {
    energyKeV: number;
    impactPm: number;
    angleDeg: number;
    targetName: string;
    targetIcon: string;
  } | null;
  showSolutionGuide?: boolean;
}

export function drawTrails(
  ctx: CanvasRenderingContext2D,
  options: DrawTrailOptions
): void {
  const {
    ghostTrails,
    activeTrail,
    activePointCount = 0,
    currentLoss = 0,
    marker,
    isFinished = false,
    solutionTrail,
    solutionInfo,
    showSolutionGuide = false,
  } = options;

  // Clear dynamic layer
  ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // 0. Solution Guide Ghost Trail & Target House
  if (showSolutionGuide && solutionTrail && solutionTrail.length > 2) {
    const solCount = solutionTrail.length / 2;

    // Draw dotted cyan solution guide path
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#00E5FF';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(solutionTrail[0], solutionTrail[1]);
    for (let j = 1; j < solCount; j++) {
      ctx.lineTo(solutionTrail[j * 2], solutionTrail[j * 2 + 1]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    // Top Aim Solution Marker
    if (solutionInfo) {
      const startX = solutionTrail[0];
      const startY = solutionTrail[1];
      ctx.fillStyle = 'rgba(0, 40, 70, 0.9)';
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(startX - 65, startY + 28, 130, 20, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E0F7FA';
      ctx.font = 'bold 10px ui-monospace, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`💡 Aim: ${solutionInfo.impactPm} pm @ ${solutionInfo.energyKeV} keV`, startX, startY + 42);
    }

    // Target landing point ring for solution guide
    const solEndX = solutionTrail[(solCount - 1) * 2];
    const solEndY = solutionTrail[(solCount - 1) * 2 + 1];

    ctx.fillStyle = 'rgba(0, 229, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(solEndX, solEndY, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(solEndX, solEndY, 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // 1. Ghost trails (last shots with stepped fading)
  ghostTrails.forEach((trail, i) => {
    const pointCount = trail.length / 2;
    if (pointCount < 2) return;

    const alpha = 0.06 + 0.06 * (i + 1);
    ctx.strokeStyle = `rgba(255, 210, 30, ${alpha})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(trail[0], trail[1]);
    for (let j = 1; j < pointCount; j++) {
      ctx.lineTo(trail[j * 2], trail[j * 2 + 1]);
    }
    ctx.stroke();
  });

  // 2. Active trail
  if (activeTrail && activePointCount > 1) {
    ctx.strokeStyle = 'rgba(255, 210, 30, 0.92)';
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(activeTrail[0], activeTrail[1]);
    for (let j = 1; j < activePointCount; j++) {
      ctx.lineTo(activeTrail[j * 2], activeTrail[j * 2 + 1]);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 3. Electron on Parachute (Canopy, Shroud Lines, Aviator Goggles & Banking Tilt)
    const headX = activeTrail[(activePointCount - 1) * 2];
    const headY = activeTrail[(activePointCount - 1) * 2 + 1];
    const dim = Math.max(0.25, 1 - currentLoss / ABSORB_EV);

    // Compute trajectory tangent to tilt parachute naturally along velocity vector
    const prevIdx = Math.max(0, activePointCount - 3);
    const prevX = activeTrail[prevIdx * 2];
    const prevY = activeTrail[prevIdx * 2 + 1];
    const vx = headX - prevX;
    const vy = headY - prevY;
    // Compute banking tilt angle (clamped for graceful paragliding feel)
    const rawTilt = Math.atan2(vx, Math.max(0.1, vy));
    const tiltAngle = Math.max(-0.9, Math.min(0.9, rawTilt));

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(tiltAngle);

    // --- A. Parachute Canopy Overhead ---
    const canW = 28;
    const canH = 14;
    const canY = -22; // canopy center Y relative to electron head

    // Canopy Dome Fill
    ctx.beginPath();
    ctx.arc(0, canY, canW / 2, Math.PI, 0, false);
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 23, 68, ${dim})`; // bright crimson canopy
    ctx.fill();

    // Striped Fabric Gores
    // Center gore (electric cyan)
    ctx.fillStyle = `rgba(0, 229, 255, ${dim})`;
    ctx.beginPath();
    ctx.moveTo(0, canY - canH + 1);
    ctx.lineTo(-5, canY);
    ctx.lineTo(5, canY);
    ctx.closePath();
    ctx.fill();

    // White accent gores
    ctx.fillStyle = `rgba(255, 255, 255, ${dim * 0.95})`;
    ctx.beginPath();
    ctx.moveTo(0, canY - canH + 1);
    ctx.lineTo(-10, canY);
    ctx.lineTo(-5, canY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, canY - canH + 1);
    ctx.lineTo(5, canY);
    ctx.lineTo(10, canY);
    ctx.closePath();
    ctx.fill();

    // Canopy top sheen / highlight
    const canGrad = ctx.createLinearGradient(0, canY - canH, 0, canY);
    canGrad.addColorStop(0, `rgba(255, 255, 255, ${0.4 * dim})`);
    canGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = canGrad;
    ctx.beginPath();
    ctx.arc(0, canY, canW / 2, Math.PI, 0, false);
    ctx.fill();

    // Canopy Rim & Scalloped Lower Edge
    ctx.strokeStyle = `rgba(213, 0, 0, ${dim})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, canY, canW / 2, Math.PI, 0, false);
    ctx.stroke();

    // Canopy Top Vent Hole
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, canY - canH + 2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // --- B. Suspension Shroud Lines ---
    ctx.strokeStyle = `rgba(240, 248, 255, ${0.75 * dim})`;
    ctx.lineWidth = 1;
    const shroudX = [-canW / 2 + 1, -6, 6, canW / 2 - 1];
    for (const sx of shroudX) {
      ctx.beginPath();
      ctx.moveTo(sx, canY);
      ctx.lineTo(0, -4);
      ctx.stroke();
    }

    // --- C. The Happy Parachuting Electron ---
    // Glowing golden body
    ctx.fillStyle = `rgba(255, 215, 0, ${dim})`;
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 14 * dim;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(230, 81, 0, ${dim})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Aviator Goggles
    // Strap
    ctx.strokeStyle = `rgba(93, 64, 55, ${dim})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -1);
    ctx.lineTo(6, -1);
    ctx.stroke();
    // Two circular goggle lenses with reflection
    const drawLens = (lx: number) => {
      ctx.fillStyle = `rgba(38, 50, 56, ${dim})`;
      ctx.beginPath(); ctx.arc(lx, -1, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(128, 216, 255, ${dim})`;
      ctx.beginPath(); ctx.arc(lx, -1, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(lx - 0.5, -1.5, 0.6, 0, Math.PI * 2); ctx.fill();
    };
    drawLens(-2.4);
    drawLens(2.4);

    // Mouth (happy or determined depending on air drag / energy loss)
    ctx.strokeStyle = `rgba(62, 39, 35, ${dim})`;
    ctx.lineWidth = 1;
    if (dim > 0.5) {
      // Big happy wind-swept smile!
      ctx.beginPath(); ctx.arc(0, 1.8, 2.5, 0.1, Math.PI - 0.1); ctx.stroke();
    } else {
      // Determined / tired grimace
      ctx.beginPath(); ctx.arc(0, 3.5, 2.2, Math.PI + 0.15, Math.PI * 2 - 0.15); ctx.stroke();
      // Tiny blue sweat drop
      ctx.fillStyle = '#00B0FF';
      ctx.beginPath(); ctx.arc(4.5, -3, 1.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // 4. Trajectory Landing Impact & Safe Landing Bar Callout
  if (isFinished && activeTrail && activePointCount > 2) {
    const endX = activeTrail[(activePointCount - 1) * 2];
    const endY = activeTrail[(activePointCount - 1) * 2 + 1];

    const isHit = marker?.hit ?? false;
    const targetMatch = marker?.targetMatch ?? isHit;
    const lossMatch = marker?.lossMatch ?? true;
    const lossEV = marker?.lossEV ?? currentLoss ?? 0;
    const roundedLoss = Math.round(lossEV * 10) / 10;

    let markerColor = '#FF5252';
    let markerBg = 'rgba(183, 28, 28, 0.95)';
    let borderColor = '#FF8A80';
    let resultText = '';

    if (isHit) {
      markerColor = '#00E676';
      markerBg = 'rgba(27, 94, 32, 0.95)';
      borderColor = '#69F0AE';
      resultText = `🪂 ✓ TOUCHDOWN! SAFE LANDING at x = ${Math.round(endX)}! 🎉`;
    } else if (targetMatch && !lossMatch) {
      markerColor = '#FFB300';
      markerBg = 'rgba(120, 53, 15, 0.95)';
      borderColor = '#FCD34D';
      resultText = `⚠️ Landed at x = ${Math.round(endX)} · Air Drag Toll Failed (${roundedLoss} eV)`;
    } else {
      markerColor = '#FF5252';
      markerBg = 'rgba(183, 28, 28, 0.95)';
      borderColor = '#FF8A80';
      resultText = `⚠️ Missed Safe Landing Bar (Landed at x = ${Math.round(endX)})`;
    }

    ctx.save();

    // A. Touchdown flare: Draped Parachute settling on the landing bar
    if (targetMatch) {
      // Gentle draped canopy resting above the touchdown point
      ctx.fillStyle = isHit ? 'rgba(255, 23, 68, 0.85)' : 'rgba(255, 152, 0, 0.85)';
      ctx.beginPath();
      ctx.arc(endX + 8, endY - 6, 12, Math.PI * 0.8, Math.PI * 1.9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isHit ? '#D50000' : '#E65100';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Soft shroud cords draped to electron
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(endX + 2, endY - 4);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }

    // B. Glowing landing impact dot
    ctx.fillStyle = markerColor;
    ctx.shadowColor = markerColor;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(endX, endY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Pulse ring around landing point
    ctx.strokeStyle = markerColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(endX, endY, 15, 0, Math.PI * 2);
    ctx.stroke();

    // Safely clamp badge strictly inside the visible canvas (WORLD_HEIGHT is 540)
    const badgeY = endY < 100 ? Math.min(100, endY + 28) : Math.min(WORLD_HEIGHT - 32, Math.max(40, endY - 32));
    const clampedBadgeX = Math.max(180, Math.min(WORLD_WIDTH - 180, endX));

    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    const metrics = ctx.measureText(resultText);
    const badgeW = metrics.width + 24;
    const badgeH = 28;

    ctx.fillStyle = markerBg;
    ctx.beginPath();
    ctx.roundRect(clampedBadgeX - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 6);
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(resultText, clampedBadgeX, badgeY + 4.5);
    ctx.restore();
  }
}
