import { LevelData } from '../levels/schema';
import { simulateShot } from './integrate';
import { beamGrid } from './sweep';
import { ShotResult } from './types';

export interface LevelSolution {
  energyKeV: number;
  impactPm: number;
  result: ShotResult;
}

/**
 * Finds a setting near the center of every goal window, rather than the first
 * winning grid edge, so the solution is robust to nudges.
 */
export function findLevelSolution(level: LevelData): LevelSolution | null {
  const { landing, loss } = level.goal;
  const margin = (value: number, { min, max }: { min: number; max: number }) =>
    Math.min(value - min, max - value) / Math.max(1, (max - min) / 2);
  const { energies, impacts } = beamGrid(level);
  let best: { energyKeV: number; impactPm: number; score: number } | null = null;

  // ponytail: samples every 2nd power and 3rd position; use the full grid if a level ever gets narrower.
  for (const energyKeV of energies.filter((_, i) => i % 2 === 0)) {
    for (const impactPm of impacts.filter((_, i) => i % 3 === 0)) {
      const shot = simulateShot(level, { energyKeV, impactPm }, level.goal, { recordTrail: false });
      if (!shot.marker?.hit) continue;
      const score = Math.min(margin(shot.landingX!, landing), loss ? margin(shot.lossEV, loss) : 1);
      if (!best || score > best.score) best = { energyKeV, impactPm, score };
    }
  }
  return best && {
    energyKeV: best.energyKeV,
    impactPm: best.impactPm,
    result: simulateShot(level, best, level.goal),
  };
}
