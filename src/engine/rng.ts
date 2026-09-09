/**
 * Mulberry32 seeded 32-bit PRNG.
 * Deterministic pseudo-random number generator for reproducible statistical bursts and testing.
 */
export function createRNG(seed: number = 0x12345678) {
  let s = seed >>> 0;
  return function next(): number {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns normally distributed random numbers (mean = 0, stdDev = 1) using Box-Muller transform.
 */
export function createGaussianRNG(seed: number = 0x12345678) {
  const rng = createRNG(seed);
  let haveNext = false;
  let nextVal = 0;

  return function nextGaussian(mean = 0, stdDev = 1): number {
    if (haveNext) {
      haveNext = false;
      return mean + nextVal * stdDev;
    }
    let u = 0, v = 0, s = 0;
    do {
      u = rng() * 2 - 1;
      v = rng() * 2 - 1;
      s = u * u + v * v;
    } while (s >= 1 || s === 0);

    const mul = Math.sqrt(-2.0 * Math.log(s) / s);
    nextVal = v * mul;
    haveNext = true;
    return mean + u * mul * stdDev;
  };
}
