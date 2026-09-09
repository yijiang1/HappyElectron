import {
  CENTER_X, CENTER_Y, DETECTOR_MIN_X, DETECTOR_MAX_X, FLOOR_Y, GUN_Y,
  WORLD_HEIGHT, WORLD_WIDTH,
} from '../../engine/constants';
import { Atom, Goal } from '../../engine/types';
import { resolveCloudProfile } from '../../engine/loss';
import { drawParachute } from './parachute';

export interface DrawSceneOptions { atoms: Atom[]; goal?: Goal; impactPm: number; }

export function drawScene(ctx: CanvasRenderingContext2D, { atoms, goal, impactPm }: DrawSceneOptions): void {
  // 1. Sky gradient background
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  skyGrad.addColorStop(0, '#87CEEB');
  skyGrad.addColorStop(0.6, '#B8E4F9');
  skyGrad.addColorStop(1, '#D4EFF9');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // 2. Fluffy cloud puffs in background
  const drawCloudPuff = (cx: number, cy: number, scale: number, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#FFFFFF';
    const puffs = [
      [0, 0, 28 * scale], [-22 * scale, 6 * scale, 20 * scale],
      [22 * scale, 6 * scale, 20 * scale], [-10 * scale, -8 * scale, 22 * scale],
      [10 * scale, -8 * scale, 22 * scale],
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(cx + px, cy + py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  drawCloudPuff(120, 80, 1.2, 0.6);
  drawCloudPuff(700, 55, 0.9, 0.5);
  drawCloudPuff(400, 110, 0.7, 0.4);
  drawCloudPuff(850, 100, 1.0, 0.45);

  // The top edge is the exact collision plane used by the simulation.
  ctx.save();
  const grass = ctx.createLinearGradient(0, FLOOR_Y, 0, WORLD_HEIGHT);
  grass.addColorStop(0, '#7CB342'); grass.addColorStop(1, '#33691E');
  ctx.fillStyle = grass;
  ctx.fillRect(DETECTOR_MIN_X, FLOOR_Y, DETECTOR_MAX_X - DETECTOR_MIN_X, WORLD_HEIGHT - FLOOR_Y);
  ctx.fillStyle = '#9CCC65';
  ctx.fillRect(DETECTOR_MIN_X, FLOOR_Y, DETECTOR_MAX_X - DETECTOR_MIN_X, 12);
  ctx.strokeStyle = '#33691E'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(DETECTOR_MIN_X, FLOOR_Y);
  ctx.lineTo(DETECTOR_MAX_X, FLOOR_Y); ctx.stroke();
  if (goal) {
    ctx.fillStyle = '#00C853'; ctx.shadowColor = '#00E676'; ctx.shadowBlur = 10;
    ctx.fillRect(goal.landing.min, FLOOR_Y, goal.landing.max - goal.landing.min, 12);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('SAFE LANDING', (goal.landing.min + goal.landing.max) / 2, FLOOR_Y + 38);
  }
  ctx.fillStyle = '#E8F5E9'; ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'center';
  for (let x = 80; x < DETECTOR_MAX_X; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y + 13); ctx.lineTo(x, FLOOR_Y + 17); ctx.stroke();
    ctx.fillText(`${x}`, x, FLOOR_Y + 27);
  }
  if (goal) {
    for (const x of [goal.landing.min, goal.landing.max]) {
      ctx.strokeStyle = '#455A64'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, FLOOR_Y); ctx.lineTo(x, FLOOR_Y - 16); ctx.stroke();
      ctx.fillStyle = '#00E676'; ctx.beginPath(); ctx.arc(x, FLOOR_Y - 17, 3, 0, Math.PI * 2); ctx.fill();
    }
    const poleX = Math.min(DETECTOR_MAX_X - 40, goal.landing.max + 28);
    ctx.strokeStyle = '#546E7A'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(poleX, FLOOR_Y); ctx.lineTo(poleX, FLOOR_Y - 42); ctx.stroke();
    ctx.fillStyle = '#FF7043'; ctx.beginPath(); ctx.moveTo(poleX, FLOOR_Y - 42);
    ctx.lineTo(poleX + 30, FLOOR_Y - 34); ctx.lineTo(poleX, FLOOR_Y - 29); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(poleX + 10, FLOOR_Y - 38); ctx.lineTo(poleX + 10, FLOOR_Y - 33); ctx.stroke();
  }
  ctx.restore();

  // 7. Grumpy Protons with faces and mud zones
  for (const atom of atoms) {
    const cloud = resolveCloudProfile(atom.cloud);
    if (cloud) {
      // Mud zone: brown/green swirly gradient
      const mudGrad = ctx.createRadialGradient(atom.x, atom.y, 10, atom.x, atom.y, cloud.maxR);
      mudGrad.addColorStop(0, 'rgba(80, 120, 40, 0.06)');
      mudGrad.addColorStop(cloud.peakR / cloud.maxR, `rgba(100, 140, 50, ${0.22 * cloud.strength})`);
      mudGrad.addColorStop(0.8, `rgba(60, 100, 30, ${0.07 * cloud.strength})`);
      mudGrad.addColorStop(1, 'rgba(60, 100, 30, 0)');
      ctx.fillStyle = mudGrad;
      ctx.beginPath();
      ctx.arc(atom.x, atom.y, cloud.maxR, 0, Math.PI * 2);
      ctx.fill();

      // Mud zone border ring (dashed)
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = `rgba(100, 140, 50, ${0.3 * cloud.strength})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(atom.x, atom.y, cloud.maxR * 0.75, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Proton body
    const isHeavy = atom.Z > 20;
    const protonR = isHeavy ? 18 : 12;
    const bodyColor = isHeavy ? '#E53935' : '#43A047';
    const darkColor = isHeavy ? '#B71C1C' : '#1B5E20';

    // Glow
    ctx.shadowColor = isHeavy ? '#FF5252' : '#69F0AE';
    ctx.shadowBlur = 12;
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(atom.x, atom.y, protonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Dark border
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Highlight (top-left sheen)
    const highlightGrad = ctx.createRadialGradient(
      atom.x - protonR * 0.35, atom.y - protonR * 0.35, 0,
      atom.x, atom.y, protonR
    );
    highlightGrad.addColorStop(0, 'rgba(255,255,255,0.45)');
    highlightGrad.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    highlightGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = highlightGrad;
    ctx.beginPath();
    ctx.arc(atom.x, atom.y, protonR, 0, Math.PI * 2);
    ctx.fill();

    // Angry eyebrows
    const eyeOffY = atom.y - protonR * 0.2;
    const eyeSpacing = protonR * 0.35;
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 1.8;
    // Left eyebrow (angled down toward center = angry)
    ctx.beginPath();
    ctx.moveTo(atom.x - eyeSpacing - protonR * 0.2, eyeOffY - protonR * 0.4);
    ctx.lineTo(atom.x - eyeSpacing + protonR * 0.15, eyeOffY - protonR * 0.2);
    ctx.stroke();
    // Right eyebrow
    ctx.beginPath();
    ctx.moveTo(atom.x + eyeSpacing - protonR * 0.15, eyeOffY - protonR * 0.2);
    ctx.lineTo(atom.x + eyeSpacing + protonR * 0.2, eyeOffY - protonR * 0.4);
    ctx.stroke();

    // Eyes (small dots)
    ctx.fillStyle = darkColor;
    ctx.beginPath(); ctx.arc(atom.x - eyeSpacing, eyeOffY, protonR * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(atom.x + eyeSpacing, eyeOffY, protonR * 0.13, 0, Math.PI * 2); ctx.fill();

    // Grumpy frown
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(atom.x, atom.y + protonR * 0.35, protonR * 0.35, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();

    // Atom label
    if (atom.label) {
      ctx.fillStyle = 'rgba(20, 40, 70, 0.85)';
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(atom.label, atom.x, atom.y + protonR + 14);
    }
  }

  const gunX = CENTER_X + impactPm;
  ctx.save();
  ctx.fillStyle = '#90A4AE'; ctx.fillRect(CENTER_X - 156, 2, 312, 5);
  ctx.fillStyle = '#455A64'; ctx.fillRect(gunX - 9, 0, 18, 9);
  ctx.strokeStyle = 'rgba(0,120,70,0.35)'; ctx.setLineDash([4, 7]);
  ctx.beginPath(); ctx.moveTo(gunX, GUN_Y); ctx.lineTo(gunX, CENTER_Y); ctx.stroke(); ctx.setLineDash([]);
  drawParachute(ctx, gunX, GUN_Y);
  ctx.fillStyle = '#1A3A5C'; ctx.font = '700 9px ui-monospace, monospace'; ctx.textAlign = 'center';
  ctx.fillText(`drop: ${impactPm > 0 ? '+' : ''}${impactPm} pm`, gunX, 51); ctx.restore();

  if (goal) {
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = '#00C853'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(14, 12, 275, goal.loss ? 54 : 38, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1B5E20'; ctx.font = '800 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`🪂 SAFE LANDING  x = ${goal.landing.min}–${goal.landing.max}`, 25, 34);
    if (goal.loss) {
      ctx.fillStyle = '#1565C0'; ctx.fillText(`AIR DRAG TOLL = ${goal.loss.min}–${goal.loss.max} eV`, 25, 54);
    }
  }
}
