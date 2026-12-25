import type { LevelData } from '../levels/schema';
import { starPickups } from './goals';
import { simulateShot } from './integrate';

const steps = (min: number, max: number, step: number) =>
  Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step);

/** Every setting a player can select on a level's two controls. */
export const beamGrid = ({ beam }: LevelData) => ({
  energies: steps(beam.minEnergy, beam.maxEnergy, beam.energyStep),
  impacts: steps(beam.minImpact, beam.maxImpact, 1),
});

/** Stars a setting banks (0–3), or -1 when it does not clear the level. */
export function rateSetting(level: LevelData, energyKeV: number, impactPm: number): number {
  const beam = { energyKeV, impactPm };
  // Most settings miss, and skipping their trails makes a full sweep several times faster.
  if (!simulateShot(level, beam, level.goal, { recordTrail: false }).marker?.hit) return -1;
  return starPickups(simulateShot(level, beam).trail, level.stars).filter((i) => i >= 0).length;
}
