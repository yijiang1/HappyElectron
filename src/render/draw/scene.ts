import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  FLOOR_Y,
} from '../../engine/constants';
import { Atom, Goal } from '../../engine/types';
import { resolveCloudProfile } from '../../engine/loss';

export interface DrawSceneOptions {
  atoms: Atom[];
  goal: Goal;
  impactPm: number;
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  options: DrawSceneOptions
): void {
  const { atoms, goal, impactPm } = options;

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

  // 3. Ground & Physical Safe Landing Bar (y = FLOOR_Y .. WORLD_HEIGHT)
  const FLOOR_H = WORLD_HEIGHT - FLOOR_Y;
  const target = goal.targetArea;
  const isBottomTarget = (target.side || 'bottom') === 'bottom';
  const isTopTarget = target.side === 'top';

  // Base ground background (lush meadow grass)
  const groundGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, WORLD_HEIGHT);
  groundGrad.addColorStop(0, '#7CB342');
  groundGrad.addColorStop(0.3, '#558B2F');
  groundGrad.addColorStop(1, '#33691E');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, FLOOR_Y, WORLD_WIDTH, FLOOR_H);

  // Grass top edge highlight
  ctx.fillStyle = '#9CCC65';
  ctx.fillRect(0, FLOOR_Y, WORLD_WIDTH, 4);

  // Decorative grass tufts along the non-target ground
  const drawTuft = (tx: number) => {
    ctx.strokeStyle = '#8BC34A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx - 4, FLOOR_Y + 1); ctx.lineTo(tx - 6, FLOOR_Y - 7);
    ctx.moveTo(tx, FLOOR_Y + 1);     ctx.lineTo(tx, FLOOR_Y - 9);
    ctx.moveTo(tx + 4, FLOOR_Y + 1); ctx.lineTo(tx + 6, FLOOR_Y - 7);
    ctx.stroke();
  };
  for (let gx = 30; gx < WORLD_WIDTH; gx += 70) {
    if (isBottomTarget && gx >= target.xMin - 35 && gx <= target.xMax + 35) continue;
    drawTuft(gx);
  }

  // Draw Physical Safe Landing Bar on the floor if bottom target
  if (isBottomTarget) {
    const tx0 = target.xMin;
    const tx1 = target.xMax;
    const tw = tx1 - tx0;
    const tcx = (tx0 + tx1) / 2;

    ctx.save();

    // 1. Shock absorber foundation underneath the landing bar
    const springCount = Math.max(2, Math.floor(tw / 36));
    for (let s = 0; s <= springCount; s++) {
      const sx = tx0 + (tw * s) / springCount;
      // Piston cylinder
      ctx.fillStyle = '#37474F';
      ctx.fillRect(sx - 3, FLOOR_Y + 12, 6, FLOOR_H - 12);
      // Metallic spring coils
      ctx.strokeStyle = '#90A4AE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let sy = FLOOR_Y + 4; sy < FLOOR_Y + 28; sy += 5) {
        ctx.moveTo(sx - 5, sy);
        ctx.lineTo(sx + 5, sy + 3);
      }
      ctx.stroke();
    }

    // 2. High-visibility Runway Deck Surface
    const barGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, WORLD_HEIGHT);
    barGrad.addColorStop(0, '#00C853');   // vivid airfield green
    barGrad.addColorStop(0.25, '#009624'); // deep safety green
    barGrad.addColorStop(1, '#1B5E20');   // dark reinforced base
    ctx.fillStyle = barGrad;
    ctx.fillRect(tx0, FLOOR_Y, tw, FLOOR_H);

    // Hazard border stripes on left and right edges (black & safety yellow diagonal hash)
    const drawHazardStripe = (hx: number, hw: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(hx, FLOOR_Y, hw, FLOOR_H);
      ctx.clip();
      ctx.fillStyle = '#FFD600';
      ctx.fillRect(hx, FLOOR_Y, hw, FLOOR_H);
      ctx.strokeStyle = '#212121';
      ctx.lineWidth = 4;
      for (let y = FLOOR_Y - 20; y < WORLD_HEIGHT + 20; y += 12) {
        ctx.beginPath();
        ctx.moveTo(hx - 10, y);
        ctx.lineTo(hx + hw + 10, y + hw + 10);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawHazardStripe(tx0, 8);
    drawHazardStripe(tx1 - 8, 8);

    // 3. Glowing neon green landing edge bar
    ctx.strokeStyle = '#69F0AE';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#00E676';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(tx0, FLOOR_Y);
    ctx.lineTo(tx1, FLOOR_Y);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Runway Centerline / Touchdown Guidance Dashes
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tcx, FLOOR_Y + 6);
    ctx.lineTo(tcx, WORLD_HEIGHT - 6);
    ctx.stroke();
    ctx.restore();

    // Runway Touchdown Target Markings (Double Chevrons pointing inward to center)
    ctx.strokeStyle = '#B9F6CA';
    ctx.lineWidth = 2;
    // Left chevron pointing right
    ctx.beginPath();
    ctx.moveTo(tx0 + 18, FLOOR_Y + 12);
    ctx.lineTo(tx0 + 26, FLOOR_Y + 20);
    ctx.lineTo(tx0 + 18, FLOOR_Y + 28);
    ctx.stroke();
    // Right chevron pointing left
    ctx.beginPath();
    ctx.moveTo(tx1 - 18, FLOOR_Y + 12);
    ctx.lineTo(tx1 - 26, FLOOR_Y + 20);
    ctx.lineTo(tx1 - 18, FLOOR_Y + 28);
    ctx.stroke();

    // 4. Stenciled Runway Signage on Landing Deck
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SAFE LANDING BAR`, tcx, FLOOR_Y + 20);

    ctx.fillStyle = '#B9F6CA';
    ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`x: ${target.xMin} – ${target.xMax}`, tcx, FLOOR_Y + 34);

    // 5. Dual Runway Approach Beacons (Illuminated light posts on left & right)
    const drawBeaconPylon = (px: number) => {
      // Pylon mast
      ctx.fillStyle = '#455A64';
      ctx.fillRect(px - 2.5, FLOOR_Y - 26, 5, 26);
      ctx.strokeStyle = '#263238';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 2.5, FLOOR_Y - 26, 5, 26);

      // Light housing
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.arc(px, FLOOR_Y - 28, 6, 0, Math.PI * 2);
      ctx.fill();

      // Glowing Green LED Beacon
      ctx.fillStyle = '#00E676';
      ctx.shadowColor = '#00E676';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, FLOOR_Y - 28, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    };
    drawBeaconPylon(tx0);
    drawBeaconPylon(tx1);

    // 6. Windsock on the right side of the landing bar
    const wsX = Math.min(WORLD_WIDTH - 25, tx1 + 18);
    const wsY = FLOOR_Y - 32;
    // Pole
    ctx.strokeStyle = '#546E7A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(wsX, FLOOR_Y);
    ctx.lineTo(wsX, wsY);
    ctx.stroke();
    // Swivel mount
    ctx.fillStyle = '#FF9800';
    ctx.beginPath();
    ctx.arc(wsX, wsY, 3, 0, Math.PI * 2);
    ctx.fill();
    // Windsock cone (orange and white stripes fluttering rightwards)
    ctx.fillStyle = '#FF5722';
    ctx.beginPath();
    ctx.moveTo(wsX, wsY - 4);
    ctx.lineTo(wsX + 16, wsY - 1);
    ctx.lineTo(wsX + 16, wsY + 3);
    ctx.lineTo(wsX, wsY + 4);
    ctx.closePath();
    ctx.fill();
    // White stripe band
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(wsX + 6, wsY - 3);
    ctx.lineTo(wsX + 11, wsY - 2);
    ctx.lineTo(wsX + 11, wsY + 2.5);
    ctx.lineTo(wsX + 6, wsY + 3.5);
    ctx.closePath();
    ctx.fill();

    // 7. Overhead Target Banner Sign
    ctx.fillStyle = '#1B5E20';
    ctx.beginPath();
    ctx.roundRect(tcx - 85, FLOOR_Y - 22, 170, 20, 5);
    ctx.fill();
    ctx.strokeStyle = '#69F0AE';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10.5px ui-monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🪂 SAFE LANDING BAR: ${target.icon} ${target.name.toUpperCase()}`, tcx, FLOOR_Y - 8);

    ctx.restore();
  }

  // 4. Top Boomerang Target (Ceiling Extraction / Safe Landing Bar)
  if (isTopTarget) {
    const bx0 = target.xMin;
    const bx1 = target.xMax;
    const tw = bx1 - bx0;
    const tcx = (bx0 + bx1) / 2;

    ctx.save();
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, 26);
    ceilGrad.addColorStop(0, '#00C853');
    ceilGrad.addColorStop(1, '#009624');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(bx0, 2, tw, 24);

    ctx.strokeStyle = '#69F0AE';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#00E676';
    ctx.shadowBlur = 10;
    ctx.strokeRect(bx0, 2, tw, 24);
    ctx.shadowBlur = 0;

    // Glowing beacons on ceiling ends
    ctx.fillStyle = '#00E676';
    ctx.beginPath(); ctx.arc(bx0 + 6, 14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx1 - 6, 14, 4, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `🪂 🪃 SAFE DOCKING BAR: ${target.name.toUpperCase()} (x: ${target.xMin}–${target.xMax})`,
      tcx,
      17
    );
    ctx.restore();
  }

  // 5. Top-left Goal Badge (Parachute & Safe Landing Bar HUD)
  const badgeText = `🪂 SAFE LANDING BAR: ${target.icon} ${target.name} (x: ${target.xMin}–${target.xMax})`;
  ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  const badgeTm = ctx.measureText(badgeText);
  const badgeW = Math.max(280, badgeTm.width + 24);
  const badgeH = goal.loss ? 52 : 34;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = '#00C853';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(12, 10, badgeW, badgeH, 8);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#1B5E20';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, 20, 27);
  if (goal.loss) {
    ctx.fillStyle = '#1565C0';
    ctx.fillText(`💧 AIR RESISTANCE TOLL: ${goal.loss.min} – ${goal.loss.max} eV`, 20, 46);
  }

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

  // 8. Parachute Drop Rig at the ceiling (replaces slingshot)
  const gx = 480 + impactPm;
  const gy = 12;

  // Sky Gantry Track Rail at ceiling (from -150pm to +150pm => x: 330 to 630)
  ctx.save();
  // Metallic gantry rail
  ctx.fillStyle = 'rgba(230, 240, 255, 0.3)';
  ctx.beginPath();
  ctx.roundRect(324, 2, 312, 6, 3);
  ctx.fill();
  ctx.strokeStyle = '#64B5F6';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Rail distance tick marks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1;
  for (let rx = 330; rx <= 630; rx += 30) {
    const isCenter = rx === 480;
    ctx.beginPath();
    ctx.moveTo(rx, 1);
    ctx.lineTo(rx, isCenter ? 8 : 5);
    ctx.stroke();
  }

  // Drag hint badge above drop rig
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = '#00C853';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(gx - 45, 0, 90, 14, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1B5E20';
  ctx.font = 'bold 8.5px ui-monospace, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🪂 DROP POINT ◀▶', gx, 10);
  ctx.restore();

  // Parachute Drop Carriage / Trolley on Rail
  ctx.fillStyle = '#37474F';
  ctx.beginPath();
  ctx.roundRect(gx - 10, gy - 6, 20, 6, 2);
  ctx.fill();
  ctx.strokeStyle = '#78909C';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Small trolley wheels
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(gx - 6, gy - 6, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gx + 6, gy - 6, 2.5, 0, Math.PI * 2); ctx.fill();

  // Rigging cable from trolley to parachute canopy
  ctx.strokeStyle = '#90A4AE';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + 5);
  ctx.stroke();

  // Parachute Canopy on Drop Rig (Arched colorful dome)
  const canW = 26;
  const canH = 12;
  const canY = gy + 6;

  ctx.save();
  // Canopy Dome Outer Fill
  ctx.beginPath();
  ctx.arc(gx, canY + canH, canW / 2, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = '#FF1744'; // bright crimson outer
  ctx.fill();

  // Canopy decorative gores (stripes: cyan, white, crimson)
  ctx.fillStyle = '#00E5FF';
  ctx.beginPath();
  ctx.moveTo(gx, canY + 1);
  ctx.lineTo(gx - 5, canY + canH);
  ctx.lineTo(gx + 5, canY + canH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(gx, canY + 1);
  ctx.lineTo(gx - 9, canY + canH);
  ctx.lineTo(gx - 5, canY + canH);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(gx, canY + 1);
  ctx.lineTo(gx + 5, canY + canH);
  ctx.lineTo(gx + 9, canY + canH);
  ctx.closePath();
  ctx.fill();

  // Canopy outline and scalloped lower hem
  ctx.strokeStyle = '#D50000';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(gx, canY + canH, canW / 2, Math.PI, 0, false);
  ctx.stroke();

  // Canopy apex vent ring
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(gx, canY + 1.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Suspension shroud lines down to the electron harness
  const elecY = gy + 27;
  ctx.strokeStyle = 'rgba(100, 140, 180, 0.8)';
  ctx.lineWidth = 1;
  const cordStarts = [gx - canW / 2 + 1, gx - 6, gx + 6, gx + canW / 2 - 1];
  for (const cx of cordStarts) {
    ctx.beginPath();
    ctx.moveTo(cx, canY + canH);
    ctx.lineTo(gx, elecY - 4);
    ctx.stroke();
  }
  ctx.restore();

  // The Happy Parachuting Electron
  ctx.save();
  ctx.fillStyle = '#FFD700';
  ctx.shadowColor = '#FFD700';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(gx, elecY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#E65100';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Aviator Goggles on forehead/eyes
  // Goggle strap
  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(gx - 6, elecY - 1);
  ctx.lineTo(gx + 6, elecY - 1);
  ctx.stroke();
  // Goggle circular frames & lenses
  const drawGoggleLens = (lx: number) => {
    ctx.fillStyle = '#37474F';
    ctx.beginPath(); ctx.arc(lx, elecY - 1, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#80D8FF'; // cyan lens reflection
    ctx.beginPath(); ctx.arc(lx, elecY - 1, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; // bright reflection glint
    ctx.beginPath(); ctx.arc(lx - 0.6, elecY - 1.6, 0.6, 0, Math.PI * 2); ctx.fill();
  };
  drawGoggleLens(gx - 2.5);
  drawGoggleLens(gx + 2.5);

  // Tiny enthusiastic smile
  ctx.strokeStyle = '#3E2723';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(gx, elecY + 1.8, 2.5, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.restore();

  // Parachute Drop Aim Line (downward dashed guide)
  ctx.setLineDash([4, 7]);
  ctx.strokeStyle = 'rgba(0, 200, 83, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(gx, elecY + 8);
  ctx.lineTo(gx, WORLD_HEIGHT);
  ctx.stroke();
  ctx.setLineDash([]);

  // Aim offset bracket
  ctx.strokeStyle = 'rgba(0, 200, 83, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(480, 58);
  ctx.lineTo(gx, 58);
  ctx.stroke();

  const sign = impactPm > 0 ? '+' : impactPm < 0 ? '−' : '';
  const aimText = `drop x: ${sign}${Math.abs(impactPm)} pm`;
  ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
  const atm = ctx.measureText(aimText);
  const midX = (480 + gx) / 2;
  ctx.fillStyle = 'rgba(10, 40, 25, 0.82)';
  ctx.beginPath();
  ctx.roundRect(midX - atm.width / 2 - 6, 42, atm.width + 12, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#69F0AE';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#B9F6CA';
  ctx.textAlign = 'center';
  ctx.fillText(aimText, midX, 54);
}

