import { describe, expect, it } from 'vitest';
import { drawScene } from '../src/render/draw/scene';
import { simulateShot } from '../src/engine/integrate';
import { CENTER_X, CENTER_Y, DETECTOR_RING_R, WORLD_HEIGHT, WORLD_WIDTH } from '../src/engine/constants';
import { LEVELS } from '../src/levels';

// Capture the actual canvas arcs so this checks rendering against simulation.
function targetArcs(goal: { angle: { min: number; max: number } }) {
  const arcs: { start: number; end: number }[] = [];
  const context = new Proxy({ strokeStyle: '', lineWidth: 1 }, {
    get(target, key) {
      if (key === 'arc') return (x: number, y: number, radius: number, start: number, end: number) => {
        if (target.strokeStyle === '#FBBF24' && target.lineWidth === 7 &&
            x === CENTER_X && y === CENTER_Y && radius === DETECTOR_RING_R) {
          arcs.push({ start, end });
        }
      };
      if (key === 'createRadialGradient') return () => ({ addColorStop() {} });
      return Reflect.get(target, key) ?? (() => {});
    },
  }) as unknown as CanvasRenderingContext2D;
  drawScene(context, { atoms: [], impactPm: 0, goal });
  return arcs;
}

function contains(arcs: ReturnType<typeof targetArcs>, x: number, y: number) {
  let angle = Math.atan2(y - CENTER_Y, x - CENTER_X);
  if (angle < -Math.PI / 2) angle += Math.PI * 2;
  return arcs.some(({ start, end }) => angle >= start - 1e-10 && angle <= end + 1e-10);
}

describe('Visible detector target', () => {
  it.each([0, 10])('draws both sides of an absolute angle window starting at %s°', (min) => {
    const arcs = targetArcs({ angle: { min, max: min + 10 } });
    for (const degrees of [-25, -15, -5, 0, 5, 15, 25]) {
      const radians = degrees * Math.PI / 180;
      expect(contains(arcs,
        CENTER_X + Math.sin(radians) * DETECTOR_RING_R,
        CENTER_Y + Math.cos(radians) * DETECTOR_RING_R,
      )).toBe(Math.abs(degrees) >= min && Math.abs(degrees) <= min + 10);
    }
  });

  it('matches first-level hit scoring to the visible target on either side', () => {
    const level = LEVELS.find((entry) => entry.id === 'w1-01')!;
    const arcs = targetArcs(level.goal);
    let hits = 0;
    let misses = 0;
    for (const impactPm of [-120, -80, -74, -40, 40, 74, 80, 120]) {
      const shot = simulateShot(
        { atoms: level.atoms, bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT } },
        { energyKeV: 40, impactPm }, level.goal,
      );
      expect(shot.marker).not.toBeNull();
      const marker = shot.marker!;
      expect(contains(arcs, marker.x, marker.y)).toBe(marker.hit);
      if (marker.hit) hits++; else misses++;
    }
    expect(hits).toBeGreaterThan(0);
    expect(misses).toBeGreaterThan(0);
  });
});
