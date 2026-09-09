import { Scene, BeamParams, ShotResult, Outcome, Goal } from './types';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CENTER_X,
  CENTER_Y,
  DETECTOR_RING_R,
  COULOMB_A,
  SOFT2,
  V0,
  ABSORB_EV,
  SIM_DT,
  MAX_STEPS,
  GUN_Y,
  BOUND_MARGIN,
} from './constants';
import { resolveCloudProfile, calculateStepLoss } from './loss';
import { evaluateGoal, computeExitMarker } from './goals';

/**
 * Headless simulation of an electron shot through the scene.
 * Deterministic: identical inputs always produce bit-identical results.
 */
export function simulateShot(
  scene: Scene,
  beam: BeamParams,
  goal?: Goal,
  options?: { recordTrail?: boolean }
): ShotResult {
  const { energyKeV, impactPm } = beam;
  const initialSpeed = V0 * Math.sqrt(energyKeV / 100);
  const shouldRecordTrail = options?.recordTrail ?? true;

  let px = CENTER_X + impactPm;
  let py = GUN_Y;
  let vx = 0;
  let vy = initialSpeed;
  let loss = 0;
  let steps = 0;
  let outcome: Outcome = 'trapped';

  // Pre-resolve atom clouds and bounds for performance
  const preppedAtoms = scene.atoms.map((atom) => {
    const cloud = resolveCloudProfile(atom.cloud);
    return {
      x: atom.x,
      y: atom.y,
      Z: atom.Z,
      cloud,
      maxR2: cloud ? cloud.maxR * cloud.maxR : 0,
    };
  });

  // Buffers for trail and speed (only allocated if recording trail)
  const pointsX: number[] = shouldRecordTrail ? [px] : [];
  const pointsY: number[] = shouldRecordTrail ? [py] : [];
  const speedsList: number[] = shouldRecordTrail ? [initialSpeed] : [];
  const lossesList: number[] = shouldRecordTrail ? [0] : [];

  const minX = -BOUND_MARGIN;
  const maxX = (scene.bounds?.w ?? WORLD_WIDTH) + BOUND_MARGIN;
  const minY = -BOUND_MARGIN;
  const maxY = (scene.bounds?.h ?? WORLD_HEIGHT) + BOUND_MARGIN;

  const RECORD_INTERVAL = 2;

  while (steps < MAX_STEPS) {
    let ax = 0;
    let ay = 0;

    for (let i = 0; i < preppedAtoms.length; i++) {
      const at = preppedAtoms[i];
      const dx = at.x - px;
      const dy = at.y - py;
      const dist2 = dx * dx + dy * dy;
      const r2 = dist2 + SOFT2;
      const r = Math.sqrt(r2);
      const f = (COULOMB_A * at.Z) / r2; // Attractive force towards nucleus

      ax += (f * dx) / r;
      ay += (f * dy) / r;

      if (at.cloud && dist2 <= at.maxR2) {
        const physicalR = Math.sqrt(dist2);
        const currentSpeed = Math.sqrt(vx * vx + vy * vy);
        const ds = currentSpeed * SIM_DT;
        loss += calculateStepLoss(physicalR, at.cloud, ds, energyKeV);
      }
    }

    // Symplectic Euler (Velocity-Verlet / leapfrog form)
    const prevPx = px;
    const prevPy = py;
    vx += ax * SIM_DT;
    vy += ay * SIM_DT;
    px += vx * SIM_DT;
    py += vy * SIM_DT;
    steps++;

    if (shouldRecordTrail && steps % RECORD_INTERVAL === 0) {
      pointsX.push(px);
      pointsY.push(py);
      speedsList.push(Math.sqrt(vx * vx + vy * vy));
      lossesList.push(loss);
    }

    if (loss >= ABSORB_EV) {
      outcome = 'absorbed';
      break;
    }

    const prevRingR2 = (prevPx - CENTER_X) ** 2 + (prevPy - CENTER_Y) ** 2;
    const ringR2 = (px - CENTER_X) ** 2 + (py - CENTER_Y) ** 2;
    const crossedDetector = steps > 1 && prevRingR2 < DETECTOR_RING_R ** 2 && ringR2 >= DETECTOR_RING_R ** 2;
    const escapedBounds = px < minX || px > maxX || py < minY || py > maxY;
    if (crossedDetector || escapedBounds) {
      outcome = 'exited';
      if (crossedDetector) {
        // Intersect the final integration segment with the canonical detector circle.
        const sx = px - prevPx;
        const sy = py - prevPy;
        const ox = prevPx - CENTER_X;
        const oy = prevPy - CENTER_Y;
        const qa = sx * sx + sy * sy;
        const qb = 2 * (ox * sx + oy * sy);
        const qc = ox * ox + oy * oy - DETECTOR_RING_R * DETECTOR_RING_R;
        const discriminant = Math.max(0, qb * qb - 4 * qa * qc);
        const t = Math.max(0, Math.min(1, (-qb + Math.sqrt(discriminant)) / (2 * qa || 1)));
        px = prevPx + t * sx;
        py = prevPy + t * sy;
      } else if (py >= maxY && py > prevPy) {
        const t = (maxY - prevPy) / (py - prevPy);
        px = prevPx + t * (px - prevPx);
        py = maxY;
      } else if (py <= minY && py < prevPy) {
        const t = (minY - prevPy) / (py - prevPy);
        px = prevPx + t * (px - prevPx);
        py = minY;
      } else if (px >= maxX && px > prevPx) {
        const t = (maxX - prevPx) / (px - prevPx);
        py = prevPy + t * (py - prevPy);
        px = maxX;
      } else if (px <= minX && px < prevPx) {
        const t = (minX - prevPx) / (px - prevPx);
        py = prevPy + t * (py - prevPy);
        px = minX;
      }
      // The interval recorder ran before termination was known. Remove its
      // un-clipped sample so the visible trail never overshoots the detector.
      if (shouldRecordTrail && steps % RECORD_INTERVAL === 0) {
        pointsX.pop(); pointsY.pop(); speedsList.pop(); lossesList.pop();
      }
      break;
    }
  }

  let trail = new Float32Array(0);
  let speeds = new Float32Array(0);
  let losses = new Float32Array(0);

  if (shouldRecordTrail) {
    // Ensure last point is recorded
    if (pointsX.length === 0 || pointsX[pointsX.length - 1] !== px || pointsY[pointsY.length - 1] !== py) {
      pointsX.push(px);
      pointsY.push(py);
      speedsList.push(Math.hypot(vx, vy));
      lossesList.push(loss);
    }

    let finalPointsX = pointsX;
    let finalPointsY = pointsY;
    let finalSpeeds = speedsList;
    let finalLosses = lossesList;

    if (pointsX.length > 2000) {
      const stride = Math.ceil(pointsX.length / 1800);
      const decimatedX: number[] = [];
      const decimatedY: number[] = [];
      const decimatedS: number[] = [];
      const decimatedL: number[] = [];
      for (let i = 0; i < pointsX.length; i += stride) {
        decimatedX.push(pointsX[i]);
        decimatedY.push(pointsY[i]);
        decimatedS.push(speedsList[i]);
        decimatedL.push(lossesList[i]);
      }
      if (decimatedX[decimatedX.length - 1] !== px) {
        decimatedX.push(px);
        decimatedY.push(py);
        decimatedS.push(Math.hypot(vx, vy));
        decimatedL.push(loss);
      }
      finalPointsX = decimatedX;
      finalPointsY = decimatedY;
      finalSpeeds = decimatedS;
      finalLosses = decimatedL;
    }

    trail = new Float32Array(finalPointsX.length * 2);
    speeds = new Float32Array(finalSpeeds.length);
    losses = new Float32Array(finalLosses.length);
    for (let i = 0; i < finalPointsX.length; i++) {
      trail[i * 2] = finalPointsX[i];
      trail[i * 2 + 1] = finalPointsY[i];
      speeds[i] = finalSpeeds[i];
      losses[i] = finalLosses[i];
    }
  }

  const finalSpeed = Math.hypot(vx, vy);
  const flightTime = steps * SIM_DT;

  let exitAngleDeg: number | null = null;
  let exitAbsAngleDeg: number | null = null;

  if (outcome === 'exited') {
    // The angular detector's physical hit position is authoritative. Measuring
    // from the downward beam axis guarantees that classification and drawing
    // describe the same geometry.
    const radialX = px - CENTER_X;
    const radialY = py - CENTER_Y;
    exitAbsAngleDeg = Math.atan2(Math.abs(radialX), radialY) * 180 / Math.PI;
    exitAngleDeg = Math.sign(radialX || vx || 1) * exitAbsAngleDeg;
  }

  const evaluation = evaluateGoal(outcome, exitAbsAngleDeg, loss, goal);
  const marker = computeExitMarker(
    outcome,
    px,
    py,
    evaluation.hit,
    exitAbsAngleDeg,
    exitAngleDeg,
    evaluation.targetMatch,
    evaluation.lossMatch,
    loss,
    evaluation.band
  );
  const band = evaluation.band;

  return {
    trail,
    speeds,
    losses,
    exitAngleDeg,
    exitAbsAngleDeg,
    lossEV: loss,
    outcome,
    flightTime,
    band,
    evaluation,
    marker,
    finalVx: vx,
    finalVy: vy,
    initialSpeed,
    finalSpeed,
  };
}
