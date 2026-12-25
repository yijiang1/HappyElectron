import { useCallback, useEffect, useRef } from 'react';
import { sound } from '../audio/sound';
import { starPickups } from '../engine/goals';
import { simulateShot } from '../engine/integrate';
import { BeamParams, Goal, Point, Scene, ShotResult } from '../engine/types';
import { GameSettings } from '../game/types';
import { TrajectoryPlayback } from './playback';

export interface Flight {
  result: ShotResult;
  /** Trail sample at which each star is picked up, or -1. */
  pickups: number[];
  /** Nearest pass of each atom, and the trail sample where it happens. */
  passes: { at: number; distance: number }[];
  /** Trail samples revealed so far. */
  count: number;
  landed: boolean;
}

/** A shoved electron only "boings" when it really brushed past the bouncer, in pm. */
export const BOING_DISTANCE = 110;

function closestPasses({ atoms }: Scene, trail: Float32Array): Flight['passes'] {
  return atoms.map(({ x, y }) => {
    let best = { at: 0, distance: Infinity };
    for (let i = 0; i < trail.length; i += 2) {
      const distance = Math.hypot(trail[i] - x, trail[i + 1] - y);
      if (distance < best.distance) best = { at: i / 2, distance };
    }
    return best;
  });
}

/**
 * Runs one electron at a time. The flight lives in a ref that the canvas reads
 * every frame, so React only re-renders when something happens to the player.
 */
export function useFlight(settings: GameSettings) {
  const flight = useRef<Flight | null>(null);
  const playback = useRef<TrajectoryPlayback | null>(null);

  const clear = useCallback(() => {
    playback.current?.cancel();
    playback.current = null;
    flight.current = null;
    sound.stopFlight();
  }, []);
  useEffect(() => clear, [clear]);

  const launch = useCallback((
    scene: Scene, beam: BeamParams, goal: Goal | undefined, stars: Point[],
    events: { onStar?: (collected: number) => void; onLand: (flight: Flight) => void },
  ) => {
    clear();
    const result = simulateShot(scene, beam, goal);
    const current: Flight = {
      result,
      pickups: starPickups(result.trail, stars),
      passes: closestPasses(scene, result.trail),
      count: 1,
      landed: false,
    };
    flight.current = current;
    sound.startFlight(result.initialSpeed);

    playback.current = new TrajectoryPlayback(result, {
      speedMultiplier: settings.speedMultiplier,
      reducedMotion: settings.reducedMotion,
      onFrame: (count, speed) => {
        const crossed = (at: number) => at >= current.count && at < count;
        const collected = current.pickups.filter((at) => at >= 0 && at < count).length;
        if (current.pickups.some((at) => at >= 0 && crossed(at))) {
          sound.playStar(collected - 1);
          events.onStar?.(collected);
        }
        if (current.passes.some((pass, i) => scene.atoms[i].Z < 0 && pass.distance < BOING_DISTANCE && crossed(pass.at))) {
          sound.playBoing();
        }
        current.count = count;
        sound.updateFlightPitch(speed);
      },
      onComplete: () => {
        current.landed = true;
        sound.stopFlight();
        if (result.outcome === 'absorbed') sound.playAbsorbed();
        else if (result.outcome === 'blocked') sound.playBlocked();
        else if (result.marker?.hit) sound.playHit(goal ? current.pickups.filter((at) => at >= 0).length : 0);
        else sound.playMiss();
        events.onLand(current);
      },
    });
    playback.current.start();
  }, [clear, settings.speedMultiplier, settings.reducedMotion]);

  const skip = useCallback(() => playback.current?.finish(), []);

  return { flight, launch, skip, clear };
}
