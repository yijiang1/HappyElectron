import { expect, it } from 'vitest';
import { LEVELS } from '../src/levels';
import { beamGrid } from '../src/engine/sweep';
import { simulateShot } from '../src/engine/integrate';

// A tuning proxy for difficulty, not a substitute for human playtesting: too
// many winning settings means no puzzle, too few means pixel-hunting.
for (const level of LEVELS) {
  it(`${level.id} ${level.name} is neither free nor a needle in a haystack`, () => {
    const clears = (energyKeV: number, impactPm: number) =>
      !!simulateShot(level, { energyKeV, impactPm }, level.goal, { recordTrail: false }).marker?.hit;
    const { energies, impacts } = beamGrid(level);
    // Every other setting is plenty to estimate a rate.
    const sampled = (list: number[]) => list.length > 60 ? list.filter((_, i) => i % 2 === 0) : list;
    const cells = sampled(energies).flatMap((e) => sampled(impacts).map((b) => clears(e, b)));
    const rate = cells.filter(Boolean).length / cells.length;
    expect(rate, 'too hard to find').toBeGreaterThan(0.03);
    expect(rate, 'too easy to stumble into').toBeLessThan(0.26);

    const { defaultEnergy, defaultImpact } = level.beam;
    expect(energies, 'starting power must be selectable').toContain(defaultEnergy);
    expect(impacts, 'starting position must be selectable').toContain(defaultImpact);
    expect(clears(defaultEnergy, defaultImpact), 'the first shot should teach, not win').toBe(false);
  }, 20000);
}
