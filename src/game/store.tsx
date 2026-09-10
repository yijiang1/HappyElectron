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
import { LEVELS } from '../levels';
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
const initialLevelId = loadLastLevelId(LEVELS[0]?.id || 'w1-01');
const initialLevel = LEVELS.find((level) => level.id === initialLevelId) ?? LEVELS[0];

const initialState: GameState = {
  currentLevelId: initialLevelId,
  energy: initialLevel?.beam?.defaultEnergy ?? 100,
  impact: initialLevel?.beam?.defaultImpact ?? -60,
  isFiring: false,
  activeResult: null,
  levelRecords: initialRecords,
  settings: initialSavedSettings,
  activePage: 'play',
};

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_LEVEL': {
      saveLastLevelId(action.levelId);
      const lvl = LEVELS.find((l) => l.id === action.levelId);
      const defaultEnergy = lvl?.beam?.defaultEnergy ?? 100;
      const defaultImpact = lvl?.beam?.defaultImpact ?? -60;

      return {
        ...state,
        currentLevelId: action.levelId,
        energy: defaultEnergy,
        impact: defaultImpact,
        activeResult: null,
        isFiring: false,
      };
    }

    case 'SET_ENERGY': {
      if (state.isFiring) return state;
      const beam = LEVELS.find(l => l.id === state.currentLevelId)?.beam;
      return { ...state, energy: Math.max(beam?.minEnergy ?? 20, Math.min(beam?.maxEnergy ?? 300, action.energy)) };
    }

    case 'SET_IMPACT': {
      if (state.isFiring) return state;
      const beam = LEVELS.find(l => l.id === state.currentLevelId)?.beam;
      return { ...state, impact: Math.max(beam?.minImpact ?? -150, Math.min(beam?.maxImpact ?? 150, action.impact)) };
    }

    case 'NUDGE_IMPACT': {
      if (state.isFiring) return state;
      const beam = LEVELS.find(l => l.id === state.currentLevelId)?.beam;
      return { ...state, impact: Math.max(beam?.minImpact ?? -150, Math.min(beam?.maxImpact ?? 150, state.impact + action.delta)) };
    }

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
        levelRecords: updatedRecords,
      };
    }

    case 'FINISH_SHOT': {
      const { result, levelId, par } = action;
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

      let newStars = currentRec.stars;
      let newBest = currentRec.bestAttempts;
      const completed = currentRec.completed || isHit;

      if (isHit) {
        const attempts = currentRec.currentAttempts;
        newBest = newBest === null ? attempts : Math.min(newBest, attempts);
        let shotStars = 1;
        if (attempts <= par) shotStars = 3;
        else if (attempts <= par + 2) shotStars = 2;
        newStars = Math.max(newStars, shotStars);
      }

      const updatedRecord: LevelRecord = {
        ...currentRec,
        completed,
        bestAttempts: newBest,
        stars: newStars,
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
        activeResult: result,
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
        activeResult: null,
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
      return { ...state, activePage: action.page };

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
