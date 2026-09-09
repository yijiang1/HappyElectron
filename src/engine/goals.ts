import { Goal, Outcome, ShotEvaluation, ExitMarker } from './types';
import { DETECTOR_BANDS } from './constants';

export function getDetectorBand(outcome: Outcome, exitAbsAngleDeg?: number | null): string {
  if (outcome === 'absorbed') return 'absorbed';
  if (outcome === 'trapped') return 'trapped';
  if (exitAbsAngleDeg === undefined || exitAbsAngleDeg === null) return 'GAP';
  return DETECTOR_BANDS.find((band) =>
    exitAbsAngleDeg >= band.a0 &&
    (band.a1 === 180 ? exitAbsAngleDeg <= 180 : exitAbsAngleDeg < band.a1)
  )?.id ?? 'GAP';
}

export function evaluateGoal(
  outcome: Outcome,
  exitAbsAngleDeg: number | null,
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
    return { hit: true, targetMatch: true, lossMatch: true, angleMatch: true, band: getDetectorBand(outcome, exitAbsAngleDeg) };
  }

  const { angle, loss } = goal;
  const measuredAngle = exitAbsAngleDeg ?? Number.NaN;
  const targetMatch = measuredAngle >= angle.min - 1e-4 && measuredAngle <= angle.max + 1e-4;

  const roundedLoss = Math.round(lossEV * 10) / 10;
  const lossMatch = loss
    ? roundedLoss >= loss.min - 1e-4 && roundedLoss <= loss.max + 1e-4
    : true;

  const band = getDetectorBand(outcome, exitAbsAngleDeg);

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
