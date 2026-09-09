export interface CloudProfile {
  peakR: number;    // pm, density peak radius (default 70)
  width: number;    // pm, gaussian shell width (default 40)
  maxR: number;     // pm, cutoff radius (default 160)
  strength: number; // multiplier on LOSS_C (default 1)
}

export interface Atom {
  x: number;
  y: number;
  Z: number;
  cloud?: boolean | CloudProfile;
  label?: string;
}

export interface Scene {
  atoms: Atom[];
  bounds: { w: number; h: number };
}

export interface BeamParams {
  energyKeV: number;
  impactPm: number;
}

export type Outcome = 'exited' | 'absorbed' | 'trapped';

export interface DetectorBand {
  id: string;
  a0: number;
  a1: number;
  label: string;
  color: string;
}

export interface Goal {
  angle: { min: number; max: number };
  loss?: { min: number; max: number };
}

export interface ShotEvaluation {
  hit: boolean;
  targetMatch: boolean;
  lossMatch: boolean;
  angleMatch?: boolean;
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
  angleDeg?: number;
  signedAngleDeg?: number;
}

export interface ShotResult {
  trail: Float32Array;          // Interleaved [x0, y0, x1, y1, ...]
  speeds: Float32Array;         // Speed at each recorded point (for audio synthesis)
  losses: Float32Array;         // Cumulative loss at each recorded point
  exitAngleDeg: number | null;  // Signed detector angle in degrees (-180 to 180)
  exitAbsAngleDeg: number | null;// |exitAngleDeg| (0 to 180)
  lossEV: number;               // Accumulated energy loss in eV
  outcome: Outcome;
  flightTime: number;           // Total sim seconds elapsed
  band: string;                 // Detector band id, e.g. BF, ADF, HAADF, BSD, gap
  evaluation?: ShotEvaluation;
  marker: ExitMarker | null;
  finalVx: number;
  finalVy: number;
  initialSpeed: number;
  finalSpeed: number;
}
