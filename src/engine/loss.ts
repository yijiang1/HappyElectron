import { CloudProfile } from './types';
import { DEFAULT_CLOUD, LOSS_C } from './constants';

/**
 * Calculates electron cloud density at distance r from atom nucleus.
 * Density follows a gaussian shell peaking around peakR.
 */
export function calculateCloudDensity(r: number, profile: CloudProfile = DEFAULT_CLOUD): number {
  if (r > profile.maxR) return 0;
  const dr = (r - profile.peakR) / profile.width;
  return Math.exp(-(dr * dr));
}

/**
 * Normalizes atom cloud configuration into a full CloudProfile object.
 */
export function resolveCloudProfile(cloud?: boolean | CloudProfile): CloudProfile | null {
  if (!cloud) return null;
  if (cloud === true) return { ...DEFAULT_CLOUD };
  return {
    peakR: cloud.peakR ?? DEFAULT_CLOUD.peakR,
    width: cloud.width ?? DEFAULT_CLOUD.width,
    maxR: cloud.maxR ?? DEFAULT_CLOUD.maxR,
    strength: cloud.strength ?? DEFAULT_CLOUD.strength,
  };
}

/**
 * Calculates energy loss for a step in the electron cloud.
 * Rate ∝ density * strength * ds / (E / 100)  (Bethe-like 1/v² behavior).
 */
export function calculateStepLoss(
  r: number,
  profile: CloudProfile,
  ds: number,
  energyKeV: number
): number {
  const density = calculateCloudDensity(r, profile);
  if (density <= 0) return 0;
  const energyFactor = energyKeV / 100;
  return (LOSS_C * profile.strength * density * ds) / energyFactor;
}
