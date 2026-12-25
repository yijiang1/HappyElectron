import { describe, it, expect } from 'vitest';
import { simulateShot } from '../src/engine/integrate';
import { starPickups } from '../src/engine/goals';
import { Scene, BeamParams } from '../src/engine/types';
import { CENTER_X, CENTER_Y, COULOMB_A, SOFT2, FLOOR_Y, WALL_PAD } from '../src/engine/constants';
import { LEVELS } from '../src/levels';
import { LevelSchema } from '../src/levels/schema';

describe('Physics Engine: Core Invariants', () => {
  const sampleScene: Scene = {
    atoms: [{ x: CENTER_X, y: CENTER_Y, Z: 79, cloud: false }],
  };

  it('is bit-deterministic: identical inputs produce identical outputs', () => {
    const beam: BeamParams = { energyKeV: 120, impactPm: -45 };
    const shot1 = simulateShot(sampleScene, beam);
    const shot2 = simulateShot(sampleScene, beam);

    expect(shot1.outcome).toBe(shot2.outcome);
    expect(shot1.landingX).toBe(shot2.landingX);
    expect(shot1.lossEV).toBe(shot2.lossEV);
    expect(shot1.flightTime).toBe(shot2.flightTime);
    expect(shot1.finalSpeed).toBe(shot2.finalSpeed);
    expect(shot1.trail.length).toBe(shot2.trail.length);

    // Verify trail array byte-for-byte
    for (let i = 0; i < shot1.trail.length; i++) {
      expect(shot1.trail[i]).toBe(shot2.trail[i]);
    }
  });

  it('conserves total mechanical energy to < 0.1% in cloud-free elastic collisions', () => {
    const energies = [50, 100, 200, 300];
    const impacts = [-100, -60, -30, -15, 15, 30, 60, 100];
    const atom = sampleScene.atoms[0];

    for (const energy of energies) {
      for (const impact of impacts) {
        const shot = simulateShot(sampleScene, { energyKeV: energy, impactPm: impact });

        if (shot.outcome === 'exited') {
          // Initial mechanical energy: E0 = 0.5 * v0^2 + U(r0)
          const r0 = Math.hypot(CENTER_X + impact - atom.x, 36 - atom.y);
          const u0 = -(COULOMB_A * atom.Z) / Math.sqrt(r0 * r0 + SOFT2);
          const e0 = 0.5 * shot.initialSpeed * shot.initialSpeed + u0;

          // Final mechanical energy: E1 = 0.5 * v1^2 + U(r1)
          const trail = shot.trail;
          const lastX = trail[trail.length - 2];
          const lastY = trail[trail.length - 1];
          const r1 = Math.hypot(lastX - atom.x, lastY - atom.y);
          const u1 = -(COULOMB_A * atom.Z) / Math.sqrt(r1 * r1 + SOFT2);
          const e1 = 0.5 * shot.finalSpeed * shot.finalSpeed + u1;

          const energyError = Math.abs(e1 - e0) / Math.abs(e0);
          expect(
            energyError,
            `Total energy drift exceeded 0.1% at E=${energy}keV, b=${impact}pm (drift: ${(energyError * 100).toFixed(4)}%)`
          ).toBeLessThan(0.001);
          expect(shot.lossEV).toBe(0);
        }
      }
    }
  });

  it('exhibits Bethe 1/v² energy loss behavior in electron clouds', () => {
    const cloudScene: Scene = {
      atoms: [
        {
          x: CENTER_X,
          y: CENTER_Y,
          Z: 79,
          cloud: { peakR: 70, width: 40, maxR: 160, strength: 1 },
        },
      ],
    };

    const impact = -70; // Peak density radius pass
    const slowShot = simulateShot(cloudScene, { energyKeV: 40, impactPm: impact });
    const fastShot = simulateShot(cloudScene, { energyKeV: 200, impactPm: impact });

    expect(slowShot.lossEV).toBeGreaterThan(0);
    expect(fastShot.lossEV).toBeGreaterThan(0);
    // Faster electrons must pay less energy loss per path
    expect(fastShot.lossEV).toBeLessThan(slowShot.lossEV);
  });

  it('stops the electron at the edge of a wall, and only there', () => {
    const wall = { x: 400, y: 200, w: 100, h: 20 };
    const drop = (x: number) => simulateShot({ atoms: [], walls: [wall] }, { energyKeV: 100, impactPm: x - CENTER_X });
    for (const x of [400 - WALL_PAD, 450, 500 + WALL_PAD]) {
      const shot = drop(x);
      expect(shot.outcome).toBe('blocked');
      expect(shot.marker).toBeNull();
      expect(Math.abs(shot.trail[shot.trail.length - 1] - (200 - WALL_PAD))).toBeLessThan(1);
    }
    for (const x of [399 - WALL_PAD, 501 + WALL_PAD]) expect(drop(x).landingX).toBeCloseTo(x, 8);
  });

  it('pushes away from a negative body and pulls toward a positive one', () => {
    const bend = (Z: number) => simulateShot({ atoms: [{ ...sampleScene.atoms[0], Z }] }, { energyKeV: 100, impactPm: -90 }).finalVx;
    expect(bend(50)).toBeGreaterThan(20);
    expect(bend(-50)).toBeLessThan(-20);
  });

  it('picks up only the stars the path reaches, at the moment it reaches them', () => {
    const { trail } = simulateShot({ atoms: [] }, { energyKeV: 100, impactPm: 0 });
    const [near, late, far] = starPickups(trail, [{ x: 470, y: 150 }, { x: 490, y: 400 }, { x: 540, y: 300 }]);
    expect(near).toBeGreaterThan(0);
    expect(late).toBeGreaterThan(near);
    expect(far).toBe(-1);
  });
});

describe('Level Validation', () => {
  it('validates all campaign levels against the Zod schema', () => {
    expect(LEVELS.length).toBe(15);
    for (const level of LEVELS) {
      const result = LevelSchema.safeParse(level);
      expect(result.success, `Level ${level.id} failed validation`).toBe(true);
      expect(level.par).toBeGreaterThan(0);
      expect(level.atoms.length).toBeGreaterThan(0);
    }
  });

  it('registers a flat-surface hit on Level 1-03 (56 keV, -82 pm)', () => {
    const lvl103 = LEVELS.find((l) => l.id === 'w1-03')!;
    const shot = simulateShot(lvl103, { energyKeV: 56, impactPm: -82 }, lvl103.goal);

    expect(shot.outcome).toBe('exited');
    expect(shot.marker).toBeDefined();
    expect(shot.marker?.hit).toBe(true);
    expect(shot.band).toBe('TARGET');
    expect(shot.landingX).toBeGreaterThanOrEqual(lvl103.goal.landing.min);
    expect(shot.landingX).toBeLessThanOrEqual(lvl103.goal.landing.max);
    expect(shot.marker!.y).toBeCloseTo(FLOOR_Y, 3);
  });

  it('records cumulative loss aligned with every rendered trail point', () => {
    const level = LEVELS.find((l) => l.id === 'w3-01')!;
    const shot = simulateShot(level, { energyKeV: 140, impactPm: -80 }, level.goal);
    expect(shot.lossEV).toBeGreaterThan(0);
    expect(shot.losses.length).toBe(shot.trail.length / 2);
    expect(shot.losses[0]).toBe(0);
    expect(shot.losses[shot.losses.length - 1]).toBeCloseTo(shot.lossEV, 4);
    for (let i = 1; i < shot.losses.length; i++) {
      expect(shot.losses[i]).toBeGreaterThanOrEqual(shot.losses[i - 1]);
    }
  });

  it('ends every exited trail and marker on the same detector point', () => {
    for (const level of LEVELS) {
      const { minImpact, defaultImpact, maxImpact, defaultEnergy } = level.beam;
      for (const impactPm of [minImpact, defaultImpact, maxImpact]) {
        const shot = simulateShot(level, { energyKeV: defaultEnergy, impactPm }, level.goal);
        if (shot.outcome !== 'exited') continue;
        const endX = shot.trail[shot.trail.length - 2];
        const endY = shot.trail[shot.trail.length - 1];
        expect(endX).toBeCloseTo(shot.marker!.x, 3);
        expect(endY).toBeCloseTo(shot.marker!.y, 3);
        if (shot.landingX !== null) expect(endY).toBeCloseTo(FLOOR_Y, 3);
      }
    }
  });
});
