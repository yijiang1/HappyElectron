import { Outcome, ShotResult } from '../engine/types';

export interface ShotLogEntry {
  id: string;
  shotNumber: number;
  levelId: string;
  energyKeV: number;
  impactPm: number;
  exitAngleDeg: number | null;
  lossEV: number;
  band: string;
  outcome: Outcome;
  hit: boolean;
  timestamp: number;
}

export interface LevelRecord {
  completed: boolean;
  bestAttempts: number | null;
  stars: number; // 0: none, 1: any clear, 2: par+2, 3: par
  ghostTrails: Float32Array[];
  shotLogs: ShotLogEntry[];
  currentAttempts: number;
}

export interface GameSettings {
  audioMuted: boolean;
  speedMultiplier: number;
  reducedMotion: boolean;
  showAimGuide: boolean;
}

export interface GameState {
  currentLevelId: string;
  energy: number;
  impact: number;
  isFiring: boolean;
  activeResult: ShotResult | null;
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
  | { type: 'FINISH_SHOT'; result: ShotResult; levelId: string; par: number }
  | { type: 'RESET_LEVEL'; levelId: string }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<GameSettings> }
  | { type: 'SET_PAGE'; page: 'play' | 'sandbox' | 'tune' }
  | { type: 'CLEAR_GHOSTS'; levelId: string };
