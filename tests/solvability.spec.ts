import { describe, it, expect } from 'vitest';
import { LEVELS, WORLDS } from '../src/levels';
import { WALL_PAD } from '../src/engine/constants';
import { findLevelSolution } from '../src/engine/solution';
import { beamGrid, rateSetting } from '../src/engine/sweep';

describe('Level Solvability Suite', () => {
  it('has three levels in each of five worlds, in order', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(WORLDS.flatMap((w) => [1, 2, 3].map((n) => `w${w.id}-0${n}`)));
  });

  for (const level of LEVELS) {
    it(`Level ${level.id} (${level.name}): three stars survive a nudge on both controls`, () => {
      const { energies, impacts } = beamGrid(level);
      // A locked control cannot be nudged, so only its one value counts.
      const near = (list: number[], i: number) => list.length === 1 ? list : list.slice(i - 1, i + 2);
      const forgiving = energies.some((_, i) => i % 2 === (energies.length > 1 ? 1 : 0) && impacts.some((b, j) =>
        j % 3 === (impacts.length > 1 ? 1 : 0) && rateSetting(level, energies[i], b) === 3 &&
        near(energies, i).length !== 2 && near(impacts, j).length !== 2 &&
        near(energies, i).every((e) => near(impacts, j).every((p) => rateSetting(level, e, p) === 3))));
      expect(forgiving, `${level.id} needs a single perfect setting`).toBe(true);
    }, 20000);
  }

  it('keeps stars clear of bodies, rock and the pad', () => {
    for (const { id, stars, atoms, walls = [] } of LEVELS) {
      expect(stars, id).toHaveLength(3);
      for (const s of stars) {
        for (const a of atoms) expect(Math.hypot(s.x - a.x, s.y - a.y), `${id} star on a body`).toBeGreaterThan(24);
        for (const w of walls) {
          const inRock = s.x > w.x - WALL_PAD && s.x < w.x + w.w + WALL_PAD && s.y > w.y - WALL_PAD && s.y < w.y + w.h + WALL_PAD;
          expect(inRock, `${id} star in rock`).toBe(false);
        }
        expect(s.y, `${id} star below the pad`).toBeLessThan(460);
      }
    }
  });

  it('can always compute a replayable in-bounds solution', () => {
    for (const level of LEVELS) {
      const solution = findLevelSolution(level);
      expect(solution, `No solution for ${level.id}`).not.toBeNull();
      expect(solution!.result.marker?.hit, `Solution misses for ${level.id}`).toBe(true);
    }
  }, 30000);
});
