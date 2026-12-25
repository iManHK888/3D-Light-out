export type CasingStyle = 'handheld' | 'artisan' | 'mechanical';
export type Language = 'zh-HK' | 'zh-CN' | 'en';
export type PlatformEdition = 'desktop' | 'mobile';

export interface LevelProgress {
  bestMoves: number;
  stars: number;
}

export interface PersistedState {
  currentLevel: number;
  casing: CasingStyle;
  language: Language;
  soundEnabled: boolean;
  crossGuide: boolean;
  completed: Record<number, LevelProgress>;
}

export const STORAGE_KEY = 'lightsout3d_state_v1';

const VALID_CASINGS: readonly CasingStyle[] = ['handheld', 'artisan', 'mechanical'];
const VALID_LANGUAGES: readonly Language[] = ['zh-HK', 'zh-CN', 'en'];

export function createDefaultState(): PersistedState {
  return {
    currentLevel: 1,
    casing: 'handheld',
    language: 'zh-HK',
    soundEnabled: true,
    crossGuide: false,
    completed: {},
  };
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sanitizeState(raw: unknown): PersistedState {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;

  const data = raw as Partial<PersistedState>;
  const currentLevel =
    typeof data.currentLevel === 'number' && Number.isFinite(data.currentLevel)
      ? Math.max(1, Math.min(100, Math.floor(data.currentLevel)))
      : defaults.currentLevel;

  const casing = VALID_CASINGS.includes(data.casing as CasingStyle)
    ? (data.casing as CasingStyle)
    : defaults.casing;

  const language = VALID_LANGUAGES.includes(data.language as Language)
    ? (data.language as Language)
    : defaults.language;

  const soundEnabled =
    typeof data.soundEnabled === 'boolean' ? data.soundEnabled : defaults.soundEnabled;

  const crossGuide =
    typeof data.crossGuide === 'boolean' ? data.crossGuide : defaults.crossGuide;

  const completed: Record<number, LevelProgress> = {};
  if (data.completed && typeof data.completed === 'object') {
    for (const [key, value] of Object.entries(data.completed)) {
      const levelId = Number(key);
      if (!Number.isInteger(levelId) || levelId < 1 || levelId > 100) continue;
      if (!value || typeof value !== 'object') continue;
      const entry = value as Partial<LevelProgress>;
      if (
        typeof entry.bestMoves === 'number' &&
        Number.isFinite(entry.bestMoves) &&
        entry.bestMoves >= 1 &&
        typeof entry.stars === 'number' &&
        entry.stars >= 1 &&
        entry.stars <= 3
      ) {
        completed[levelId] = {
          bestMoves: Math.floor(entry.bestMoves),
          stars: Math.floor(entry.stars),
        };
      }
    }
  }

  return {
    currentLevel,
    casing,
    language,
    soundEnabled,
    crossGuide,
    completed,
  };
}

export interface StateStorageAdapter {
  load(): PersistedState;
  save(state: PersistedState): void;
  clear(): void;
}

export class GameStorage implements StateStorageAdapter {
  load(): PersistedState {
    const store = getSafeStorage();
    if (!store) return createDefaultState();
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      return sanitizeState(JSON.parse(raw));
    } catch {
      return createDefaultState();
    }
  }

  save(state: PersistedState): void {
    const store = getSafeStorage();
    if (!store) return;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / privacy mode failures cleanly.
    }
  }

  clear(): void {
    const store = getSafeStorage();
    if (!store) return;
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors cleanly.
    }
  }
}
