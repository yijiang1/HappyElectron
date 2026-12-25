import { expect, it } from 'vitest';
import { CENTER_X } from '../src/engine/constants';
import { simulateShot } from '../src/engine/integrate';
import { coachLine, golfLine } from '../src/game/coach';
import { LevelData } from '../src/levels/schema';

/** Coach line after dropping straight down at x, with nothing in the way. */
function say(x: number, scene: Partial<LevelData> = {}, stars = 0) {
  const level = { atoms: [], goal: { landing: { min: 400, max: 500 } }, ...scene } as unknown as LevelData;
  const result = simulateShot(level, { energyKeV: 60, impactPm: x - CENTER_X }, level.goal);
  return coachLine({ result, stars, attempts: 1 }, level);
}

it('tells the player how each flight ended', () => {
  expect(say(450)).toBe('Safe landing!');
  expect(say(390)).toBe('So close! 10 pm left of the pad.');
  expect(say(600)).toBe('Landed 100 pm right of the pad.');
  expect(say(600, {}, 2)).toContain('Stars only count if you land it.');
  expect(say(10)).toContain('off the edge');
  expect(say(450, { walls: [{ x: 400, y: 200, w: 100, h: 20 }] })).toContain('solid rock');

  const mud = { atoms: [{ x: 380, y: 260, Z: 0, cloud: { strength: 0.3 } }] };
  const landing = { min: 400, max: 500 };
  expect(say(450, { ...mud, goal: { landing, loss: { min: 0, max: 10 } } })).toContain('too muddy');
  expect(say(450, { goal: { landing, loss: { min: 30, max: 50 } } })).toContain('too clean: 0 eV');
  expect(say(450, { atoms: [{ x: 380, y: 260, Z: 0, cloud: { strength: 9 } }] })).toContain('Stuck in the mud');
});

it('scores like golf', () => {
  expect(golfLine(1, 3)).toBe('Hole in one!');
  expect(golfLine(2, 4)).toBe('2 shots, 2 under par');
  expect(golfLine(4, 4)).toBe('4 shots, right on par');
  expect(golfLine(7, 4)).toBe('7 shots, 3 over par');
});
