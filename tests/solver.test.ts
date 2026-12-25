import { describe, expect, it } from 'vitest';
import {
  ALL_ON_MASK,
  TOGGLE_MASKS,
  applyPress,
  applyPressMask,
  computeStars,
  getNullspaceBasis,
  getSolverRank,
  popcount,
  solveBoard,
} from '../src/game/solver';

describe('5x5 Tiger Lights Out solver', () => {
  it('toggles orthogonal cross neighbors without wrap-around', () => {
    // Top-left corner (0,0) affects (0,0), (0,1), (1,0) -> bits 0, 1, 5
    expect(TOGGLE_MASKS[0]).toBe((1 << 0) | (1 << 1) | (1 << 5));
    // Center (2,2) = index 12 affects 12, 7, 17, 11, 13
    expect(TOGGLE_MASKS[12]).toBe((1 << 12) | (1 << 7) | (1 << 17) | (1 << 11) | (1 << 13));
    // Bottom-right corner (4,4) = index 24 affects 24, 19, 23
    expect(TOGGLE_MASKS[24]).toBe((1 << 24) | (1 << 19) | (1 << 23));
    // Pressing twice returns to original board
    expect(applyPress(applyPress(0b10110, 12), 12)).toBe(0b10110);
  });

  it('has exact GF(2) rank 23 and 4-element nullspace', () => {
    expect(getSolverRank()).toBe(23);
    const ns = getNullspaceBasis();
    expect(ns).toHaveLength(4);
    for (const q of ns) {
      expect(applyPressMask(q)).toBe(0);
    }
  });

  it('solves empty board in 0 moves and All-On board in 15 moves', () => {
    const empty = solveBoard(0);
    expect(empty).toEqual({
      solvable: true,
      solutionMask: 0,
      minMoves: 0,
      nextHintIndex: null,
    });

    const allOn = solveBoard(ALL_ON_MASK);
    expect(allOn.solvable).toBe(true);
    expect(allOn.minMoves).toBe(15);
    expect(applyPressMask(allOn.solutionMask)).toBe(ALL_ON_MASK);
    expect(allOn.nextHintIndex).not.toBeNull();
  });

  it('returns unsolvable for single lit corner', () => {
    // Classic 5x5 invariant: single corner light violates the orthogonal quiet-pattern parity.
    const singleCorner = solveBoard(1 << 0);
    expect(singleCorner.solvable).toBe(false);
    expect(singleCorner.minMoves).toBe(-1);
    expect(singleCorner.nextHintIndex).toBeNull();
  });

  it('finds minimum-weight solution across all 4 coset members', () => {
    const ns = getNullspaceBasis();
    const pressMasks = [
      (1 << 12),
      (1 << 0) | (1 << 24),
      (1 << 1) | (1 << 6) | (1 << 18) | (1 << 23),
      (1 << 2) | (1 << 7) | (1 << 10) | (1 << 14) | (1 << 17) | (1 << 22),
    ];

    for (const pm of pressMasks) {
      const board = applyPressMask(pm);
      const solved = solveBoard(board);
      expect(solved.solvable).toBe(true);
      expect(applyPressMask(solved.solutionMask)).toBe(board);

      const trueMin = Math.min(...ns.map((q) => popcount(pm ^ q)));
      expect(solved.minMoves).toBe(trueMin);
    }
  });

  it('computes fair star ratings relative to par', () => {
    expect(computeStars(3, 3)).toBe(3);
    expect(computeStars(2, 3)).toBe(3);
    expect(computeStars(5, 3)).toBe(2);
    expect(computeStars(6, 3)).toBe(1);
    expect(computeStars(15, 15)).toBe(3);
    expect(computeStars(21, 15)).toBe(2);
    expect(computeStars(22, 15)).toBe(1);
  });
});
