import { describe, expect, it } from 'vitest';
import { drawScene } from '../src/render/draw/scene';
import { simulateShot } from '../src/engine/integrate';
import { evaluateGoal } from '../src/engine/goals';
import { CENTER_X, FLOOR_Y, DETECTOR_MIN_X, DETECTOR_MAX_X, WORLD_HEIGHT, WORLD_WIDTH } from '../src/engine/constants';
import { LEVELS } from '../src/levels';

const bounds = { w: WORLD_WIDTH, h: WORLD_HEIGHT };

describe('Flat landing surface', () => {
  it('scores the exact target edges and rejects points just outside them', () => {
    const goal = { landing: { min: 410, max: 510 } };
    for (const x of [410, 450, 510]) expect(evaluateGoal('exited', x, 0, goal).hit).toBe(true);
    for (const x of [409.999, 510.001, null]) expect(evaluateGoal('exited', x, 0, goal).hit).toBe(false);
    expect(evaluateGoal('exited', 450, 15, { ...goal, loss: { min: 0, max: 10 } }).hit).toBe(false);
    expect(evaluateGoal('absorbed', 450, 60, goal).hit).toBe(false);
    expect(evaluateGoal('trapped', 450, 0, goal).hit).toBe(false);
  });

  it('clips the electron and trail exactly to the top of the strip', () => {
    for (const x of [DETECTOR_MIN_X, 410, 450, 510, DETECTOR_MAX_X]) {
      const shot = simulateShot({ atoms: [], bounds }, { energyKeV: 100, impactPm: x - CENTER_X });
      expect(shot.landingX).toBeCloseTo(x, 8);
      expect(shot.marker?.y).toBe(FLOOR_Y);
      expect(shot.marker?.hit).toBe(true);
      expect(shot.trail[shot.trail.length - 1]).toBe(FLOOR_Y);
      for (let i = 1; i < shot.trail.length; i += 2) expect(shot.trail[i]).toBeLessThanOrEqual(FLOOR_Y);
    }
  });

  it('does not count an arena exit outside the finite strip as a hit, even without a goal', () => {
    for (const x of [DETECTOR_MIN_X - 1, DETECTOR_MAX_X + 1]) {
      const shot = simulateShot({ atoms: [], bounds }, { energyKeV: 100, impactPm: x - CENTER_X });
      expect(shot.outcome).toBe('exited');
      expect(shot.landingX).toBeNull();
      expect(shot.marker?.hit).toBe(false);
    }
  });

  it('matches the drawn target rectangle to scoring for every level', () => {
    for (const level of LEVELS) {
      const rectangles: number[][] = [];
      const context = new Proxy({ fillStyle: '' }, {
        get(target, key) {
          if (key === 'fillRect') return (...rect: number[]) => {
            if (target.fillStyle === '#00C853') rectangles.push(rect);
          };
          if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => ({ addColorStop() {} });
          return Reflect.get(target, key) ?? (() => {});
        },
      }) as unknown as CanvasRenderingContext2D;
      drawScene(context, { atoms: [], impactPm: 0, goal: level.goal });
      expect(rectangles).toEqual([[level.goal.landing.min, FLOOR_Y, level.goal.landing.max - level.goal.landing.min, 12]]);
      const [left, , width] = rectangles[0];
      for (const impactPm of [-120, -80, -17, 17, 80, 120]) {
        const shot = simulateShot({ atoms: level.atoms, bounds }, { energyKeV: 100, impactPm }, level.goal);
        const visiblyOnTarget = shot.landingX !== null && shot.landingX >= left && shot.landingX <= left + width;
        expect(shot.evaluation?.targetMatch).toBe(visiblyOnTarget);
      }
    }
  });
});
