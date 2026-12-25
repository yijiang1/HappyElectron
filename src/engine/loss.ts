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
export function resolveCloudProfile(cloud?: boolean | Partial<CloudProfile>): CloudProfile | null {
  if (!cloud) return null;
  return cloud === true ? DEFAULT_CLOUD : { ...DEFAULT_CLOUD, ...cloud };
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
