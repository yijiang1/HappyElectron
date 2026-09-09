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

  // Preferred order of energies
  const standardEnergies = [100, 80, 120, 140, 60, 180, 200, 150, 250, 40, 20];
  const candidateEnergies = standardEnergies.filter(
    (e) => e >= minEnergy && e <= maxEnergy
  );
  if (candidateEnergies.length === 0) candidateEnergies.push(minEnergy, maxEnergy);

  // Try standard impact parameters within allowed level limits
  for (const energy of candidateEnergies) {
    for (let impact = minImpact; impact <= maxImpact; impact += 5) {
      const res = simulateShot(scene, { energyKeV: energy, impactPm: impact }, level.goal);
      if (res.marker?.hit) {
        return {
          energyKeV: energy,
          impactPm: impact,
          result: res,
        };
      }
    }
  }
  return null;
}
