import { Outcome, ShotResult } from '../engine/types';

export interface ShotLogEntry {
  id: string;
  shotNumber: number;
  levelId: string;
  energyKeV: number;
  impactPm: number;
  landingX: number | null;
  lossEV: number;
  band: string;
  outcome: Outcome;
  hit: boolean;
  timestamp: number;
}

export interface LevelRecord {
  completed: boolean;
  bestAttempts: number | null;
  stars: number; // Most stars collected on a single winning flight (0–3)
  ghostTrails: Float32Array[];
  shotLogs: ShotLogEntry[];
  currentAttempts: number;
}

export interface GameSettings {
  audioMuted: boolean;
  speedMultiplier: number;
  reducedMotion: boolean;
  showAimGuide: boolean; // Dotted line showing where the electron would go if nothing bent it
}

/** What the player just did, for the win card and the coach line. */
export interface LastShot {
  result: ShotResult;
  stars: number;
  attempts: number;
}

export interface GameState {
  currentLevelId: string;
  energy: number;
  impact: number;
  isFiring: boolean;
  lastShot: LastShot | null;
  levelRecords: Record<string, LevelRecord>;
  settings: GameSettings;
  activePage: 'play' | 'sandbox' | 'tune';
}

export type GameAction =
  | { type: 'SET_LEVEL'; levelId: string }
  | { type: 'SET_ENERGY'; energy: number }
  | { type: 'SET_IMPACT'; impact: number }
  | { type: 'NUDGE_IMPACT'; delta: number }
  | { type: 'START_FIRE' }
  | { type: 'FINISH_SHOT'; result: ShotResult; levelId: string; stars: number }
  | { type: 'CLEAR_LAST_SHOT' }
  | { type: 'RESET_LEVEL'; levelId: string }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<GameSettings> }
  | { type: 'SET_PAGE'; page: 'play' | 'sandbox' | 'tune' }
  | { type: 'CLEAR_GHOSTS'; levelId: string };
