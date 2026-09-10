import { describe, it, expect } from 'vitest';
import { simulateShot } from '../src/engine/integrate';
import { Scene } from '../src/engine/types';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../src/engine/constants';
import { LEVELS } from '../src/levels';
import { findLevelSolution } from '../src/engine/solution';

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

      // Sweep actual selectable controls. Narrower puzzles no longer need 40
      // solutions on the old coarse 10-keV / 5-pm grid.
      for (let energy = minEnergy; energy <= maxEnergy; energy += level.beam?.energyStep ?? 5) {
        for (let impact = minImpact; impact <= maxImpact; impact += level.beam?.impactStep ?? 1) {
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
      ).toBeGreaterThanOrEqual(40);

      // Assert solutions are not a single-pm fluke: multiple impact parameters work
      expect(
        winningImpacts.size,
        `Level ${level.id} requires single-pm precision`
      ).toBeGreaterThanOrEqual(3);
    });
  }

  it('provides a replayable in-bounds solution hint for every level', () => {
    for (const level of LEVELS) {
      const solution = findLevelSolution(level);
      expect(solution, `Missing hint for ${level.id}`).not.toBeNull();
      expect(solution!.result.marker?.hit, `Hint misses for ${level.id}`).toBe(true);
      expect(solution!.energyKeV).toBeGreaterThanOrEqual(level.beam?.minEnergy ?? 20);
      expect(solution!.energyKeV).toBeLessThanOrEqual(level.beam?.maxEnergy ?? 300);
      expect(solution!.impactPm).toBeGreaterThanOrEqual(level.beam?.minImpact ?? -150);
      expect(solution!.impactPm).toBeLessThanOrEqual(level.beam?.maxImpact ?? 150);
    }
  });
});
