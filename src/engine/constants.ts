import { CloudProfile, DetectorBand } from './types';

export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 540;
export const CENTER_X = 480;
export const CENTER_Y = 270;
export const DETECTOR_RING_R = 236;

export const COULOMB_A = 8000;
export const SOFT2 = 16;
export const V0 = 300; // px/s at 100 keV
export const LOSS_C = 0.35;
export const ABSORB_EV = 60;

export const SIM_DT = 0.001; // Fixed time step (seconds per step) for < 0.5% energy conservation
export const MAX_STEPS = 8000;
export const GUN_X = 36;
export const GUN_Y = 36;
export const BOUND_MARGIN = 0;
export const FLOOR_Y = 486;

export const DEFAULT_CLOUD: CloudProfile = {
  peakR: 70,
  width: 40,
  maxR: 160,
  strength: 1,
};

export const DETECTOR_BANDS: readonly DetectorBand[] = [
  { id: 'BF', a0: 0, a1: 10, label: 'BF · Bright Field', color: '#6EE7B7' },
  { id: 'ADF', a0: 10, a1: 25, label: 'ADF', color: '#38BDF8' },
  { id: 'HAADF', a0: 25, a1: 65, label: 'HAADF', color: '#FBBF24' },
  { id: 'GAP', a0: 65, a1: 120, label: 'Detector Gap', color: '#475569' },
  { id: 'BSD', a0: 120, a1: 180, label: 'BSD · Backscatter', color: '#FB7185' },
] as const;
