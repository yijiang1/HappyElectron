import React, { createContext, useContext, useReducer, useEffect, useMemo } from 'react';
import { GameState, GameAction, LevelRecord, ShotLogEntry } from './types';
import {
  loadSettings,
  saveSettings,
  loadLevelRecords,
  saveLevelRecords,
  loadLastLevelId,
  saveLastLevelId,
} from './storage';
import { getLevelById, LEVELS } from '../levels';
import { sound } from '../audio/sound';

function createDefaultRecord(): LevelRecord {
  return {
    completed: false,
    bestAttempts: null,
    stars: 0,
    ghostTrails: [],
    shotLogs: [],
    currentAttempts: 0,
  };
}

const initialSavedSettings = loadSettings();
sound.setMuted(initialSavedSettings.audioMuted);

const initialRecords = loadLevelRecords();
const initialLevel = getLevelById(loadLastLevelId()) ?? LEVELS[0];

const initialState: GameState = {
  currentLevelId: initialLevel.id,
  energy: initialLevel.beam.defaultEnergy,
  impact: initialLevel.beam.defaultImpact,
  isFiring: false,
  lastShot: null,
  levelRecords: initialRecords,
  settings: initialSavedSettings,
  activePage: window.location.hash.startsWith('#sandbox=') ? 'sandbox' : 'play',
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_LEVEL': {
      const level = getLevelById(action.levelId);
      if (!level) return state;
      saveLastLevelId(level.id);
      return {
        ...state,
        currentLevelId: level.id,
        energy: level.beam.defaultEnergy,
        impact: level.beam.defaultImpact,
        lastShot: null,
        isFiring: false,
      };
    }

    case 'SET_ENERGY': {
      if (state.isFiring) return state;
      const { minEnergy, maxEnergy } = getLevelById(state.currentLevelId)!.beam;
      return { ...state, energy: clamp(action.energy, minEnergy, maxEnergy) };
    }

    case 'SET_IMPACT': {
      if (state.isFiring) return state;
      const { minImpact, maxImpact } = getLevelById(state.currentLevelId)!.beam;
      return { ...state, impact: clamp(action.impact, minImpact, maxImpact) };
    }

    case 'NUDGE_IMPACT':
      return gameReducer(state, { type: 'SET_IMPACT', impact: state.impact + action.delta });

    case 'CLEAR_LAST_SHOT':
      return { ...state, lastShot: null };

    case 'START_FIRE': {
      const currentRec = state.levelRecords[state.currentLevelId] || createDefaultRecord();
      const updatedRec: LevelRecord = {
        ...currentRec,
        currentAttempts: currentRec.currentAttempts + 1,
      };
      const updatedRecords = {
        ...state.levelRecords,
        [state.currentLevelId]: updatedRec,
      };
      saveLevelRecords(updatedRecords);

      return {
        ...state,
        isFiring: true,
        lastShot: null,
        levelRecords: updatedRecords,
      };
    }

    case 'FINISH_SHOT': {
      const { result, levelId, stars } = action;
      const currentRec = state.levelRecords[levelId] || createDefaultRecord();
      const isHit = result.marker ? result.marker.hit : false;

      // Create log entry
      const logEntry: ShotLogEntry = {
        id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        shotNumber: currentRec.currentAttempts,
        levelId,
        energyKeV: state.energy,
        impactPm: state.impact,
        landingX: result.landingX !== null ? Math.round(result.landingX * 10) / 10 : null,
        lossEV: Math.round(result.lossEV * 10) / 10,
        band: result.band,
        outcome: result.outcome,
        hit: isHit,
        timestamp: Date.now(),
      };

      // Ghost trails (keep up to 4)
      const nextGhostTrails = [...currentRec.ghostTrails.slice(-3), result.trail];

      const attempts = currentRec.currentAttempts;
      const updatedRecord: LevelRecord = {
        ...currentRec,
        completed: currentRec.completed || isHit,
        bestAttempts: isHit ? Math.min(currentRec.bestAttempts ?? attempts, attempts) : currentRec.bestAttempts,
        // Stars only count if you bring them home.
        stars: isHit ? Math.max(currentRec.stars, stars) : currentRec.stars,
        // A clear ends the round, so the next one can beat this score.
        currentAttempts: isHit ? 0 : attempts,
        ghostTrails: nextGhostTrails,
        shotLogs: [...currentRec.shotLogs, logEntry],
      };

      const updatedRecords = {
        ...state.levelRecords,
        [levelId]: updatedRecord,
      };
      saveLevelRecords(updatedRecords);

      return {
        ...state,
        isFiring: false,
        lastShot: { result, stars, attempts },
        levelRecords: updatedRecords,
      };
    }

    case 'RESET_LEVEL': {
      const currentRec = state.levelRecords[action.levelId] || createDefaultRecord();
      const updatedRecord: LevelRecord = {
        ...currentRec,
        currentAttempts: 0,
      };
      const updatedRecords = {
        ...state.levelRecords,
        [action.levelId]: updatedRecord,
      };
      saveLevelRecords(updatedRecords);

      return {
        ...state,
        lastShot: null,
        levelRecords: updatedRecords,
      };
    }

    case 'CLEAR_GHOSTS': {
      const currentRec = state.levelRecords[action.levelId] || createDefaultRecord();
      const updatedRecord: LevelRecord = {
        ...currentRec,
        ghostTrails: [],
      };
      const updatedRecords = {
        ...state.levelRecords,
        [action.levelId]: updatedRecord,
      };

      return {
        ...state,
        levelRecords: updatedRecords,
      };
    }

    case 'UPDATE_SETTINGS': {
      const newSettings = { ...state.settings, ...action.settings };
      if (action.settings.audioMuted !== undefined) {
        sound.setMuted(action.settings.audioMuted);
      }
      saveSettings(newSettings);
      return { ...state, settings: newSettings };
    }

    case 'SET_PAGE':
      return { ...state, activePage: action.page, isFiring: false, lastShot: null };

    default:
      return state;
    }
}

interface GameContextType {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
}

const GameContext = createContext<GameContextType | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  useEffect(() => {
    sound.setMuted(state.settings.audioMuted);
  }, [state.settings.audioMuted]);

  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
