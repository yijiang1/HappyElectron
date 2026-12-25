import { Goal, Outcome, Point, ShotEvaluation, ExitMarker } from './types';
import { DETECTOR_MIN_X, DETECTOR_MAX_X, STAR_REACH } from './constants';

export function evaluateGoal(
  outcome: Outcome,
  landingX: number | null,
  lossEV: number,
  goal?: Goal
): ShotEvaluation {
  const onSurface = outcome === 'exited' && landingX !== null &&
    landingX >= DETECTOR_MIN_X && landingX <= DETECTOR_MAX_X;
  const targetMatch = onSurface && (!goal ||
    (landingX! >= goal.landing.min && landingX! <= goal.landing.max));
  const roundedLoss = Math.round(lossEV * 10) / 10;
  const lossMatch = outcome === 'exited' && (!goal?.loss ||
    (roundedLoss >= goal.loss.min - 1e-4 && roundedLoss <= goal.loss.max + 1e-4));
  return {
    hit: targetMatch && lossMatch,
    targetMatch,
    lossMatch,
    band: outcome !== 'exited' ? outcome : targetMatch ? 'TARGET' : onSurface ? 'SURFACE' : 'MISS',
  };
}

/** Trail sample at which each star is picked up, or -1 if the path never reaches it. */
export function starPickups(trail: Float32Array, stars: Point[]): number[] {
  return stars.map(({ x, y }) => {
    for (let i = 0; i < trail.length; i += 2) {
      if (Math.hypot(trail[i] - x, trail[i + 1] - y) <= STAR_REACH) return i / 2;
    }
    return -1;
  });
}

export function computeExitMarker(
  outcome: Outcome,
  x: number,
  y: number,
  evaluation: ShotEvaluation,
  lossEV: number,
): ExitMarker | null {
  return outcome === 'exited' ? { x, y, ...evaluation, lossEV } : null;
}
