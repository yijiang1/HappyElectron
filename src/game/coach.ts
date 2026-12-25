import { LevelData } from '../levels/schema';
import { LastShot } from './types';

/** One friendly line about what just happened. It never gives away a winning setting. */
export function coachLine({ result, stars }: LastShot, { goal }: LevelData): string {
  const { outcome, landingX, lossEV, marker } = result;
  if (outcome === 'absorbed') return 'Splat! Stuck in the mud. Go faster, or find a cleaner way through.';
  if (outcome === 'blocked') return 'Bonk! That’s solid rock.';
  if (outcome === 'trapped') return 'Round and round it went, and never came down.';
  if (landingX === null) {
    return marker!.y <= 0 ? 'Whoosh! Bounced straight back into the sky.' : 'Whoosh! Flew right off the edge.';
  }

  const { landing, loss } = goal;
  const toll = Math.round(lossEV * 10) / 10;
  const miss = Math.round(Math.max(landing.min - landingX, landingX - landing.max));
  if (landingX < landing.min || landingX > landing.max) {
    const side = landingX < landing.min ? 'left' : 'right';
    const kept = stars > 0 ? ' Stars only count if you land it.' : '';
    return `${miss <= 25 ? 'So close!' : 'Landed'} ${Math.max(1, miss)} pm ${side} of the pad.${kept}`;
  }
  if (loss && toll > loss.max) return `On the pad, but too muddy: ${toll} eV, and ${loss.max} is the limit.`;
  if (loss && toll < loss.min) return `On the pad, but too clean: ${toll} eV, and it wants at least ${loss.min}.`;
  return 'Safe landing!';
}

/** Golf talk for the win card. */
export function golfLine(attempts: number, par: number): string {
  if (attempts === 1) return 'Hole in one!';
  const over = attempts - par;
  return `${attempts} shots, ${over === 0 ? 'right on par' : `${Math.abs(over)} ${over < 0 ? 'under' : 'over'} par`}`;
}
