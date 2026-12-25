import { CloudProfile } from './types';

export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 540;
export const CENTER_X = 480;
export const CENTER_Y = 270;
export const DETECTOR_MIN_X = 24;
export const DETECTOR_MAX_X = WORLD_WIDTH - 24;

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
export const WALL_PAD = 8; // Walls stop the electron's body, not just its centre
export const STAR_REACH = 24; // Centre-to-centre pickup distance (drawn electron touching drawn star)

export const DEFAULT_CLOUD: CloudProfile = {
  peakR: 70,
  width: 40,
  maxR: 160,
  strength: 1,
};
