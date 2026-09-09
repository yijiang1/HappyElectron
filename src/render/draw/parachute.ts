import { ABSORB_EV } from '../../engine/constants';

/** Decorative canopy and pilot, anchored at the simulated electron position. */
export function drawParachute(ctx: CanvasRenderingContext2D, x: number, y: number, loss = 0, tilt = 0): void {
  const dim = Math.max(0.25, 1 - loss / ABSORB_EV);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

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
