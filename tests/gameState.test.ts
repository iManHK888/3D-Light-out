import { describe, expect, it, vi } from 'vitest';
import { GameEngine } from '../src/game/gameState';
import {
  createDefaultState,
  sanitizeState,
  type PersistedState,
  type StateStorageAdapter,
} from '../src/game/storage';

class MemoryStorage implements StateStorageAdapter {
  data: PersistedState = createDefaultState();

  load(): PersistedState {
    return structuredClone(this.data);
  }

  save(state: PersistedState): void {
    this.data = structuredClone(state);
  }

  clear(): void {
    this.data = createDefaultState();
  }
}

describe('GameEngine state & persistence', () => {
  it('handles moves, undo, reset, and optimal hint clearing', () => {
    const store = new MemoryStorage();
    const engine = new GameEngine(store);

    const initial = engine.getSnapshot();
    expect(initial.level.id).toBe(1);
    expect(initial.moves).toBe(0);
    expect(initial.canUndo).toBe(false);

    // Request hint on Level 1 (center cross -> index 12)
    const hint = engine.requestHint();
    expect(hint).toBe(12);
    expect(engine.getSnapshot().hintIndex).toBe(12);

    // Press non-winning cell (corner 0) -> clears hint and increments moves
    engine.pressCell(0);
    let snap = engine.getSnapshot();
    expect(snap.moves).toBe(1);
    expect(snap.canUndo).toBe(true);
    expect(snap.hintIndex).toBeNull();
    expect(snap.isWon).toBe(false);

    // Undo restores exact starting board
    expect(engine.undo()).toBe(true);
    snap = engine.getSnapshot();
    expect(snap.moves).toBe(0);
    expect(snap.boardMask).toBe(initial.boardMask);
    expect(snap.canUndo).toBe(false);

    // Reset works cleanly after presses
    engine.pressCell(1);
    engine.resetLevel();
    expect(engine.getSnapshot().boardMask).toBe(initial.boardMask);
    expect(engine.getSnapshot().moves).toBe(0);
  });

  it('records win event, best moves, stars, and persists across instances', () => {
    const store = new MemoryStorage();
    const engine = new GameEngine(store);
    const onWin = vi.fn();
    engine.on('win', onWin);

    // Solve Level 1 in 1 move (par 1 -> 3 stars)
    engine.pressCell(12);
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(onWin).toHaveBeenCalledWith({
      levelId: 1,
      moves: 1,
      par: 1,
      stars: 3,
      isNewBest: true,
    });
    expect(engine.getClearedCount()).toBe(1);
    expect(engine.getTotalStars()).toBe(3);

    // Settings persist across instances
    engine.setCasing('artisan');
    engine.setLanguage('en');
    engine.setSoundEnabled(false);
    engine.setCrossGuide(true);
    engine.selectLevel(100);

    const reloaded = new GameEngine(store);
    const snap = reloaded.getSnapshot();
    expect(snap.level.id).toBe(100);
    expect(snap.casing).toBe('artisan');
    expect(snap.language).toBe('en');
    expect(snap.soundEnabled).toBe(false);
    expect(snap.crossGuide).toBe(true);
    expect(snap.completed[1]).toEqual({ bestMoves: 1, stars: 3 });

    // Replaying Level 1 with worse score preserves bestMoves & 3 stars
    reloaded.selectLevel(1);
    reloaded.pressCell(0);
    reloaded.pressCell(0);
    reloaded.pressCell(12);
    expect(reloaded.getSnapshot().completed[1]).toEqual({ bestMoves: 1, stars: 3 });
  });

  it('sanitizes corrupt or partial persisted state safely', () => {
    const cleaned = sanitizeState({
      currentLevel: 999,
      casing: 'invalid',
      language: 'fr',
      soundEnabled: 'nope',
      completed: {
        1: { bestMoves: 2, stars: 3 },
        101: { bestMoves: 1, stars: 3 },
        2: { bestMoves: 0, stars: 5 },
      },
    });

    expect(cleaned.currentLevel).toBe(100);
    expect(cleaned.casing).toBe('handheld');
    expect(cleaned.language).toBe('zh-HK');
    expect(cleaned.soundEnabled).toBe(true);
    expect(cleaned.completed).toEqual({ 1: { bestMoves: 2, stars: 3 } });
  });
});
