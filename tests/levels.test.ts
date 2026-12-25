import { describe, expect, it } from 'vitest';
import { LEVELS, getLevel } from '../src/game/levels';
import { ALL_ON_MASK, applyPressMask, solveBoard } from '../src/game/solver';

describe('100 curated Lights Out levels', () => {
  it('contains exactly 100 unique non-zero solvable levels', () => {
    expect(LEVELS).toHaveLength(100);
    const seenBoards = new Set<number>();

    for (let i = 0; i < LEVELS.length; i++) {
      const lvl = LEVELS[i];
      expect(lvl.id).toBe(i + 1);
      expect(lvl.boardMask).toBeGreaterThan(0);
      expect(seenBoards.has(lvl.boardMask)).toBe(false);
      seenBoards.add(lvl.boardMask);

      const solved = solveBoard(lvl.boardMask);
      expect(solved.solvable).toBe(true);
      expect(solved.minMoves).toBe(lvl.par);
      expect(applyPressMask(solved.solutionMask)).toBe(lvl.boardMask);
    }
  });

  it('has 20 levels per tier and monotonically non-decreasing par from 1 to 15', () => {
    const counts: Record<string, number> = {};
    for (const lvl of LEVELS) {
      counts[lvl.tier] = (counts[lvl.tier] ?? 0) + 1;
    }
    expect(counts).toEqual({
      novice: 20,
      apprentice: 20,
      tactician: 20,
      expert: 20,
      master: 20,
    });

    expect(LEVELS[0].par).toBe(1);
    expect(LEVELS[99].id).toBe(100);
    expect(LEVELS[99].boardMask).toBe(ALL_ON_MASK);
    expect(LEVELS[99].par).toBe(15);

    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].par).toBeGreaterThanOrEqual(LEVELS[i - 1].par);
    }
  });

  it('clamps getLevel safely within 1..100', () => {
    expect(getLevel(0).id).toBe(1);
    expect(getLevel(-5).id).toBe(1);
    expect(getLevel(150).id).toBe(100);
    expect(getLevel(42).id).toBe(42);
  });
});
