export interface CloudProfile {
  peakR: number;    // pm, density peak radius (default 70)
  width: number;    // pm, gaussian shell width (default 40)
  maxR: number;     // pm, cutoff radius (default 160)
  strength: number; // multiplier on LOSS_C (default 1)
}

export interface Point { x: number; y: number }

/** Solid block (an aperture edge / beam stop); x, y is the top-left corner. */
export interface Wall { x: number; y: number; w: number; h: number }

export interface Atom {
  x: number;
  y: number;
  Z: number;        // Net charge: positive attracts the electron, negative repels it
  cloud?: boolean | Partial<CloudProfile>;
  hidden?: boolean; // Drawn as a mystery crate until it has been probed
}

export interface Scene {
  atoms: Atom[];
  walls?: Wall[];
}

export interface BeamParams {
  energyKeV: number;
  impactPm: number;
}

export type Outcome = 'exited' | 'absorbed' | 'blocked' | 'trapped';

export interface Goal {
  landing: { min: number; max: number };
  loss?: { min: number; max: number };
}

export interface ShotEvaluation {
  hit: boolean;
  targetMatch: boolean;
  lossMatch: boolean;
  band: string;
}

export interface ExitMarker {
  x: number;
  y: number;
  hit: boolean;
  targetMatch?: boolean;
  lossMatch?: boolean;
  lossEV?: number;
  band?: string;
}

export interface ShotResult {
  trail: Float32Array;          // Interleaved [x0, y0, x1, y1, ...]
  speeds: Float32Array;         // Speed at each recorded point (for audio synthesis)
  losses: Float32Array;         // Cumulative loss at each recorded point
  landingX: number | null;     // Position on the flat surface; null if it was missed
  lossEV: number;               // Accumulated energy loss in eV
  outcome: Outcome;
  flightTime: number;           // Total sim seconds elapsed
  band: string;                 // Surface result: TARGET, SURFACE, MISS, or a non-exit outcome
  evaluation?: ShotEvaluation;
  marker: ExitMarker | null;
  finalVx: number;
  finalVy: number;
  initialSpeed: number;
  finalSpeed: number;
}
