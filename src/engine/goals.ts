import { Goal, Outcome, ShotEvaluation, ExitMarker } from './types';

export function getDetectorBand(outcome: Outcome, exitX?: number, exitY?: number, goal?: Goal): string {
  if (outcome === 'absorbed') return 'absorbed';
  if (outcome === 'trapped') return 'trapped';
  if (exitX === undefined || exitY === undefined) return 'gap';

  if (goal) {
    const side = goal.targetArea.side || 'bottom';
    if (side === 'bottom' && exitX >= goal.targetArea.xMin - 1e-4 && exitX <= goal.targetArea.xMax + 1e-4 && exitY >= 460) {
      return goal.targetArea.name;
    }
    if (side === 'top' && exitX >= goal.targetArea.xMin - 1e-4 && exitX <= goal.targetArea.xMax + 1e-4 && exitY <= 50) {
      return goal.targetArea.name;
    }
  }

  // General coordinate bands
  if (exitY <= 50) return 'Boomerang';
  if (exitX >= 440 && exitX <= 520) return 'Home';
  if ((exitX >= 360 && exitX < 440) || (exitX > 520 && exitX <= 600)) return 'Treehouse';
  if ((exitX >= 220 && exitX < 360) || (exitX > 600 && exitX <= 740)) return 'Castle';
  return 'Flank';
}

export function evaluateGoal(
  outcome: Outcome,
  exitX: number,
  exitY: number,
  lossEV: number,
  goal?: Goal
): ShotEvaluation {
  if (outcome === 'absorbed') {
    return { hit: false, targetMatch: false, lossMatch: false, angleMatch: false, band: 'absorbed' };
  }
  if (outcome === 'trapped') {
    return { hit: false, targetMatch: false, lossMatch: false, angleMatch: false, band: 'trapped' };
  }
  if (!goal) {
    return { hit: true, targetMatch: true, lossMatch: true, angleMatch: true, band: 'target' };
  }

  const { targetArea, loss } = goal;
  const side = targetArea.side || 'bottom';

  let targetMatch = false;
  if (side === 'bottom') {
    targetMatch = exitX >= targetArea.xMin - 1e-4 && exitX <= targetArea.xMax + 1e-4 && exitY >= 460;
  } else if (side === 'top') {
    targetMatch = exitX >= targetArea.xMin - 1e-4 && exitX <= targetArea.xMax + 1e-4 && exitY <= 50;
  } else if (side === 'left') {
    targetMatch = exitX <= 30;
  } else if (side === 'right') {
    targetMatch = exitX >= 930;
  }

  const roundedLoss = Math.round(lossEV * 10) / 10;
  const lossMatch = loss
    ? roundedLoss >= loss.min - 1e-4 && roundedLoss <= loss.max + 1e-4
    : true;

  const band = targetMatch ? targetArea.name : getDetectorBand(outcome, exitX, exitY, goal);

  return {
    hit: targetMatch && lossMatch,
    targetMatch,
    lossMatch,
    angleMatch: targetMatch,
    band,
  };
}

export function computeExitMarker(
  outcome: Outcome,
  exitX: number,
  exitY: number,
  hit: boolean,
  exitAbsAngleDeg?: number | null,
  exitAngleDeg?: number | null,
  targetMatch?: boolean,
  lossMatch?: boolean,
  lossEV?: number,
  band?: string
): ExitMarker | null {
  if (outcome !== 'exited') return null;

  return {
    x: exitX,
    y: exitY,
    hit,
    targetMatch: targetMatch ?? hit,
    lossMatch: lossMatch ?? true,
    lossEV,
    band,
    angleDeg: exitAbsAngleDeg ?? undefined,
    signedAngleDeg: exitAngleDeg ?? undefined,
  };
}
