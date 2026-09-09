import { LevelData } from '../levels/schema';
import { simulateShot } from './integrate';
import { WORLD_WIDTH, WORLD_HEIGHT } from './constants';
import { ShotResult } from './types';

export interface LevelSolution {
  energyKeV: number;
  impactPm: number;
  result: ShotResult;
}

export function findLevelSolution(level: LevelData): LevelSolution | null {
  const scene = { atoms: level.atoms, bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT } };

  const minImpact = level.beam?.minImpact ?? -150;
  const maxImpact = level.beam?.maxImpact ?? 150;
  const minEnergy = level.beam?.minEnergy ?? 40;
  const maxEnergy = level.beam?.maxEnergy ?? 250;

  const impactStep = Math.max(5, level.beam?.impactStep ?? 1);
  const preferredEnergies = [100, 80, 120, 140, 60, 180, 200, 150, 250, 40, 300, minEnergy, maxEnergy];
  const candidateEnergies = [...new Set(preferredEnergies)]
    .filter((energy) => energy >= minEnergy && energy <= maxEnergy);
  let best: { energyKeV: number; impactPm: number; score: number } | null = null;

  // Select a solution near the center of every goal window, rather than the
  // first winning grid edge. This makes the displayed hint robust to nudges.
  const landingHalfWidth = Math.max(1, (level.goal.landing.max - level.goal.landing.min) / 2);
  const lossHalfWidth = level.goal.loss
    ? Math.max(1, (level.goal.loss.max - level.goal.loss.min) / 2)
    : 1;
  for (const energy of candidateEnergies) {
    for (let impact = minImpact; impact <= maxImpact; impact += impactStep) {
      const res = simulateShot(scene, { energyKeV: energy, impactPm: impact }, level.goal, { recordTrail: false });
      if (res.marker?.hit) {
        const landing = res.landingX!;
        const landingMargin = Math.min(landing - level.goal.landing.min, level.goal.landing.max - landing) / landingHalfWidth;
        const lossMargin = level.goal.loss
          ? Math.min(res.lossEV - level.goal.loss.min, level.goal.loss.max - res.lossEV) / lossHalfWidth
          : 1;
        const score = Math.min(landingMargin, lossMargin);
        if (!best || score > best.score) best = { energyKeV: energy, impactPm: impact, score };
      }
    }
  }
  if (!best) return null;
  return {
    energyKeV: best.energyKeV,
    impactPm: best.impactPm,
    result: simulateShot(scene, best, level.goal),
  };
}
