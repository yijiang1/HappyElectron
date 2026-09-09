import { Scene, BeamParams, ShotResult, Outcome, Goal } from './types';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CENTER_X,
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
    }

    if (loss >= ABSORB_EV) {
      outcome = 'absorbed';
      break;
    }

    const topExit = steps > 30 && py <= minY;
    if (px < minX || px > maxX || topExit || py >= maxY) {
      outcome = 'exited';
      // Boundary clip to exact edge so exit points match visible canvas exactly
      if (py >= maxY && py > prevPy) {
        const t = (maxY - prevPy) / (py - prevPy);
        px = prevPx + t * (px - prevPx);
        py = maxY;
      } else if (topExit && py < prevPy) {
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
      break;
    }
  }

  let trail = new Float32Array(0);
  let speeds = new Float32Array(0);

  if (shouldRecordTrail) {
    // Ensure last point is recorded
    if (pointsX.length === 0 || pointsX[pointsX.length - 1] !== px || pointsY[pointsY.length - 1] !== py) {
      pointsX.push(px);
      pointsY.push(py);
      speedsList.push(Math.hypot(vx, vy));
    }

    let finalPointsX = pointsX;
    let finalPointsY = pointsY;
    let finalSpeeds = speedsList;

    if (pointsX.length > 2000) {
      const stride = Math.ceil(pointsX.length / 1800);
      const decimatedX: number[] = [];
      const decimatedY: number[] = [];
      const decimatedS: number[] = [];
      for (let i = 0; i < pointsX.length; i += stride) {
        decimatedX.push(pointsX[i]);
        decimatedY.push(pointsY[i]);
        decimatedS.push(speedsList[i]);
      }
      if (decimatedX[decimatedX.length - 1] !== px) {
        decimatedX.push(px);
        decimatedY.push(py);
        decimatedS.push(Math.hypot(vx, vy));
      }
      finalPointsX = decimatedX;
      finalPointsY = decimatedY;
      finalSpeeds = decimatedS;
    }

    trail = new Float32Array(finalPointsX.length * 2);
    speeds = new Float32Array(finalSpeeds.length);
    for (let i = 0; i < finalPointsX.length; i++) {
      trail[i * 2] = finalPointsX[i];
      trail[i * 2 + 1] = finalPointsY[i];
      speeds[i] = finalSpeeds[i];
    }
  }

  const finalSpeed = Math.hypot(vx, vy);
  const flightTime = steps * SIM_DT;

  let exitAngleDeg: number | null = null;
  let exitAbsAngleDeg: number | null = null;

  if (outcome === 'exited') {
    // In vertical column, deflection angle relative to downward axis (0, 1)
    const cosTheta = Math.max(-1, Math.min(1, vy / (finalSpeed || 1e-6)));
    exitAbsAngleDeg = (Math.acos(cosTheta) * 180) / Math.PI;
    exitAngleDeg = (vx >= 0 ? 1 : -1) * exitAbsAngleDeg;
  }

  const evaluation = evaluateGoal(outcome, px, py, loss, goal);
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
