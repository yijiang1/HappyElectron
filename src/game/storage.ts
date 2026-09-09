import { GameSettings, LevelRecord } from './types';

const SETTINGS_KEY = 'happy_electron_settings_v1';
// Angular-detector campaign data is intentionally versioned separately from
// the former landing-bar campaign; old wins and band names are not equivalent.
const RECORDS_KEY = 'cross_section_records_v2';
const CURRENT_LEVEL_KEY = 'cross_section_current_level_v2';

export const DEFAULT_SETTINGS: GameSettings = {
  audioMuted: false,
  speedMultiplier: 1.0,
  reducedMotion: false,
  showAimGuide: true,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadLevelRecords(): Record<string, LevelRecord> {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const records: Record<string, LevelRecord> = {};
    for (const [id, rec] of Object.entries(parsed as Record<string, Partial<LevelRecord>>)) {
      records[id] = {
        completed: rec.completed ?? false,
        bestAttempts: rec.bestAttempts ?? null,
        stars: rec.stars ?? 0,
        ghostTrails: [], // Don't persist large Float32Arrays across browser sessions to keep storage fast
        shotLogs: rec.shotLogs ?? [],
        currentAttempts: rec.currentAttempts ?? 0,
      };
    }
    return records;
  } catch {
    return {};
  }
}

export function saveLevelRecords(records: Record<string, LevelRecord>): void {
  try {
    const serialized: Record<string, unknown> = {};
    for (const [id, rec] of Object.entries(records)) {
      serialized[id] = {
        completed: rec.completed,
        bestAttempts: rec.bestAttempts,
        stars: rec.stars,
        shotLogs: rec.shotLogs.slice(-50), // Keep last 50 shots
        currentAttempts: rec.currentAttempts,
      };
    }
    localStorage.setItem(RECORDS_KEY, JSON.stringify(serialized));
  } catch {
    // ignore
  }
}

export function loadLastLevelId(defaultId = 'w1-01'): string {
  try {
    return localStorage.getItem(CURRENT_LEVEL_KEY) || defaultId;
  } catch {
    return defaultId;
  }
}

export function saveLastLevelId(levelId: string): void {
  try {
    localStorage.setItem(CURRENT_LEVEL_KEY, levelId);
  } catch {
    // ignore
  }
}
