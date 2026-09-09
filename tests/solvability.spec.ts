import { describe, it, expect } from 'vitest';
import { simulateShot } from '../src/engine/integrate';
import { Scene } from '../src/engine/types';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../src/engine/constants';
import { LEVELS } from '../src/levels';

describe('Level Solvability Suite', () => {
  for (const level of LEVELS) {
    it(`Level ${level.id} (${level.name}): has a robust solution space`, () => {
      const scene: Scene = {
        atoms: level.atoms,
        bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT },
      };

      let winningCells = 0;
      const winningImpacts = new Set<number>();

      const minEnergy = level.beam?.minEnergy ?? 40;
      const maxEnergy = level.beam?.maxEnergy ?? 250;
      const minImpact = level.beam?.minImpact ?? -150;
      const maxImpact = level.beam?.maxImpact ?? 150;

      // Grid sweep within allowed level constraints
      for (let energy = minEnergy; energy <= maxEnergy; energy += 10) {
        for (let impact = minImpact; impact <= maxImpact; impact += 5) {
          const res = simulateShot(
            scene,
            { energyKeV: energy, impactPm: impact },
            level.goal,
            { recordTrail: false }
          );
          if (res.marker?.hit) {
            winningCells++;
            winningImpacts.add(impact);
          }
        }
      }

      // Assert that there are plenty of winning parameter combinations
      expect(
        winningCells,
        `Level ${level.id} (${level.name}) has too few winning parameter combinations (${winningCells})`
      ).toBeGreaterThanOrEqual(4);

      // Assert solutions are not a single-pm fluke: multiple impact parameters work
      expect(
        winningImpacts.size,
        `Level ${level.id} requires single-pm precision`
      ).toBeGreaterThanOrEqual(2);
    });
  }
});
