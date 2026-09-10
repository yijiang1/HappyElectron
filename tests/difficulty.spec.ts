import { expect, it } from 'vitest';
import { LEVELS } from '../src/levels';
import { simulateShot } from '../src/engine/integrate';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../src/engine/constants';

it('steadily narrows the winning range without requiring pixel-perfect settings', () => {
  let previousRate = 1;
  let previousPar = 0;
  for (const [index, level] of LEVELS.entries()) {
    const beam = level.beam!;
    const scene = { atoms: level.atoms, bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT } };
    const wins = new Set<string>();
    let total = 0;
    for (let energy = beam.minEnergy; energy <= beam.maxEnergy; energy += beam.energyStep) {
      for (let impact = beam.minImpact; impact <= beam.maxImpact; impact += beam.impactStep) {
        total++;
        const result = simulateShot(scene, { energyKeV: energy, impactPm: impact }, level.goal, { recordTrail: false });
        if (result.marker?.hit) wins.add(`${energy},${impact}`);
      }
    }
    // Compare fractions, since levels offer different control ranges. This is
    // a tuning proxy for difficulty, not a substitute for human playtesting.
    const rate = wins.size / total;
    expect(rate, `${level.id} must be harder than its predecessor`).toBeLessThan(previousRate * 0.9);
    expect(rate, `${level.id} must remain approachable`).toBeGreaterThan(0.008);
    const ceilings = [.26, .19, .14, .11, .09, .075, .05, .04, .03, .023, .018, .012];
    expect(rate, `${level.id} is too forgiving`).toBeLessThan(ceilings[index]);
    if (index >= 2) {
      expect([...wins].some(key => key.startsWith(`${beam.defaultEnergy},`)),
        `${level.id} must require changing energy, not just sliding the source`).toBe(false);
    }
    previousRate = rate;
    expect(level.par).toBeGreaterThanOrEqual(previousPar);
    previousPar = level.par;

    // At least one winning region tolerates a power step AND one position
    // nudges in either direction, including their combined changes.
    const hasForgivingRegion = [...wins].some(key => {
      const [energy, impact] = key.split(',').map(Number);
      return [-beam.energyStep, 0, beam.energyStep].every(de =>
        [-1, 0, 1].every(dp => wins.has(`${energy + de},${impact + dp * beam.impactStep}`)));
    });
    expect.soft(hasForgivingRegion, `${level.id} needs a forgiving winning region`).toBe(true);
    const startingShot = simulateShot(scene, { energyKeV: beam.defaultEnergy, impactPm: beam.defaultImpact }, level.goal);
    expect(startingShot.marker?.hit, `${level.id} should require adjusting the controls`).not.toBe(true);
  }
}, 20000);
