import { LEVELS, getLevel, type LevelDef } from './levels';
import { applyPress, computeStars, popcount, solveBoard } from './solver';
import {
  GameStorage,
  type CasingStyle,
  type Language,
  type LevelProgress,
  type PersistedState,
  type StateStorageAdapter,
} from './storage';

export type GameEventType = 'change' | 'press' | 'win' | 'hint' | 'casing' | 'language';

export interface PressEventPayload {
  index: number;
  becameLit: boolean;
  boardMask: number;
  moves: number;
}

export interface WinEventPayload {
  levelId: number;
  moves: number;
  par: number;
  stars: 1 | 2 | 3;
  isNewBest: boolean;
}

type EventMap = {
  change: void;
  press: PressEventPayload;
  win: WinEventPayload;
  hint: number | null;
  casing: CasingStyle;
  language: Language;
};

type Listener<K extends GameEventType> = (payload: EventMap[K]) => void;

export interface GameSnapshot {
  level: LevelDef;
  boardMask: number;
  litCount: number;
  moves: number;
  canUndo: boolean;
  hintIndex: number | null;
  isWon: boolean;
  lastStars: 1 | 2 | 3 | null;
  lastIsNewBest: boolean;
  casing: CasingStyle;
  language: Language;
  soundEnabled: boolean;
  crossGuide: boolean;
  clearedCount: number;
  totalStars: number;
  currentLevelProgress: LevelProgress | null;
  completed: Record<number, LevelProgress>;
}

export class GameEngine {
  private readonly storage: StateStorageAdapter;
  private state: PersistedState;
  private boardMask: number;
  private moves = 0;
  private history: number[] = [];
  private hintIndex: number | null = null;
  private isWon = false;
  private lastStars: 1 | 2 | 3 | null = null;
  private lastIsNewBest = false;

  private readonly listeners: { [K in GameEventType]: Set<Listener<K>> } = {
    change: new Set(),
    press: new Set(),
    win: new Set(),
    hint: new Set(),
    casing: new Set(),
    language: new Set(),
  };

  constructor(storage: StateStorageAdapter = new GameStorage()) {
    this.storage = storage;
    this.state = this.storage.load();
    this.boardMask = getLevel(this.state.currentLevel).boardMask;
  }

  on<K extends GameEventType>(event: K, listener: Listener<K>): () => void {
    this.listeners[event].add(listener);
    return () => {
      this.listeners[event].delete(listener);
    };
  }

  private emit<K extends GameEventType>(event: K, payload: EventMap[K]): void {
    for (const listener of this.listeners[event]) {
      listener(payload);
    }
  }

  private persist(): void {
    this.storage.save(this.state);
  }

  getLevel(): LevelDef {
    return getLevel(this.state.currentLevel);
  }

  getSnapshot(): GameSnapshot {
    const level = this.getLevel();
    return {
      level,
      boardMask: this.boardMask,
      litCount: popcount(this.boardMask),
      moves: this.moves,
      canUndo: this.history.length > 0 && !this.isWon,
      hintIndex: this.hintIndex,
      isWon: this.isWon,
      lastStars: this.lastStars,
      lastIsNewBest: this.lastIsNewBest,
      casing: this.state.casing,
      language: this.state.language,
      soundEnabled: this.state.soundEnabled,
      crossGuide: this.state.crossGuide,
      clearedCount: this.getClearedCount(),
      totalStars: this.getTotalStars(),
      currentLevelProgress: this.state.completed[level.id] ?? null,
      completed: { ...this.state.completed },
    };
  }

  getClearedCount(): number {
    return Object.keys(this.state.completed).length;
  }

  getTotalStars(): number {
    let total = 0;
    for (const entry of Object.values(this.state.completed)) {
      total += entry.stars;
    }
    return total;
  }

  pressCell(index: number): boolean {
    if (this.isWon || index < 0 || index >= 25) return false;

    const nextBoard = applyPress(this.boardMask, index);
    const becameLit = ((nextBoard >>> index) & 1) === 1;
    this.boardMask = nextBoard;
    this.history.push(index);
    this.moves += 1;
    this.hintIndex = null;

    this.emit('press', {
      index,
      becameLit,
      boardMask: this.boardMask,
      moves: this.moves,
    });

    if (this.boardMask === 0) {
      const level = this.getLevel();
      const stars = computeStars(this.moves, level.par);
      const prev = this.state.completed[level.id];
      const isNewBest = !prev || this.moves < prev.bestMoves || stars > prev.stars;

      this.isWon = true;
      this.lastStars = stars;
      this.lastIsNewBest = isNewBest;

      if (!prev) {
        this.state.completed[level.id] = { bestMoves: this.moves, stars };
      } else {
        this.state.completed[level.id] = {
          bestMoves: Math.min(prev.bestMoves, this.moves),
          stars: Math.max(prev.stars, stars),
        };
      }
      this.persist();

      this.emit('win', {
        levelId: level.id,
        moves: this.moves,
        par: level.par,
        stars,
        isNewBest,
      });
    }

    this.emit('change', undefined);
    return true;
  }

  undo(): boolean {
    if (this.isWon || this.history.length === 0) return false;
    const lastIndex = this.history.pop()!;
    this.boardMask = applyPress(this.boardMask, lastIndex);
    this.moves = Math.max(0, this.moves - 1);
    this.hintIndex = null;
    this.emit('change', undefined);
    return true;
  }

  resetLevel(): void {
    const level = this.getLevel();
    this.boardMask = level.boardMask;
    this.moves = 0;
    this.history = [];
    this.hintIndex = null;
    this.isWon = false;
    this.lastStars = null;
    this.lastIsNewBest = false;
    this.emit('change', undefined);
  }

  requestHint(): number | null {
    if (this.isWon) return null;
    const result = solveBoard(this.boardMask);
    this.hintIndex = result.solvable ? result.nextHintIndex : null;
    this.emit('hint', this.hintIndex);
    this.emit('change', undefined);
    return this.hintIndex;
  }

  selectLevel(id: number): void {
    const clamped = Math.max(1, Math.min(LEVELS.length, Math.floor(id)));
    this.state.currentLevel = clamped;
    this.boardMask = getLevel(clamped).boardMask;
    this.moves = 0;
    this.history = [];
    this.hintIndex = null;
    this.isWon = false;
    this.lastStars = null;
    this.lastIsNewBest = false;
    this.persist();
    this.emit('change', undefined);
  }

  nextLevel(): void {
    const next = this.state.currentLevel >= LEVELS.length ? 1 : this.state.currentLevel + 1;
    this.selectLevel(next);
  }

  prevLevel(): void {
    const prev = this.state.currentLevel <= 1 ? LEVELS.length : this.state.currentLevel - 1;
    this.selectLevel(prev);
  }

  setCasing(style: CasingStyle): void {
    if (this.state.casing === style) return;
    this.state.casing = style;
    this.persist();
    this.emit('casing', style);
    this.emit('change', undefined);
  }

  setLanguage(lang: Language): void {
    if (this.state.language === lang) return;
    this.state.language = lang;
    this.persist();
    this.emit('language', lang);
    this.emit('change', undefined);
  }

  setSoundEnabled(enabled: boolean): void {
    if (this.state.soundEnabled === enabled) return;
    this.state.soundEnabled = enabled;
    this.persist();
    this.emit('change', undefined);
  }

  setCrossGuide(enabled: boolean): void {
    if (this.state.crossGuide === enabled) return;
    this.state.crossGuide = enabled;
    this.persist();
    this.emit('change', undefined);
  }

  resetAllProgress(): void {
    this.state.completed = {};
    this.state.currentLevel = 1;
    this.boardMask = getLevel(1).boardMask;
    this.moves = 0;
    this.history = [];
    this.hintIndex = null;
    this.isWon = false;
    this.lastStars = null;
    this.lastIsNewBest = false;
    this.persist();
    this.emit('change', undefined);
  }
}
