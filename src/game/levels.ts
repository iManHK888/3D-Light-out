import {
  ALL_ON_MASK,
  CELL_COUNT,
  GRID_SIZE,
  applyPressMask,
  popcount,
  solveBoard,
} from './solver';

export type LevelTier = 'novice' | 'apprentice' | 'tactician' | 'expert' | 'master';

export interface LevelDef {
  id: number;
  tier: LevelTier;
  boardMask: number;
  par: number;
  initialLitCount: number;
}

function tierForLevel(id: number): LevelTier {
  if (id <= 20) return 'novice';
  if (id <= 40) return 'apprentice';
  if (id <= 60) return 'tactician';
  if (id <= 80) return 'expert';
  return 'master';
}

function idx(r: number, c: number): number {
  return r * GRID_SIZE + c;
}

function maskFromCoords(coords: readonly (readonly [number, number])[]): number {
  let m = 0;
  for (const [r, c] of coords) {
    m |= 1 << idx(r, c);
  }
  return m >>> 0;
}

// Seeded PRNG (Mulberry32) for deterministic, reproducible 100-level curation.
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hand-authored iconic press masks for Levels 1–20 (Novice, par 1..5).
const NOVICE_PRESS_PATTERNS: readonly (readonly (readonly [number, number])[])[] = [
  // L1 (par 1): Center cross
  [[2, 2]],
  // L2 (par 1): Top-left corner
  [[0, 0]],
  // L3 (par 2): Opposite corners
  [[0, 0], [4, 4]],
  // L4 (par 2): Twin horizontal crosses
  [[2, 1], [2, 3]],
  // L5 (par 2): Twin vertical crosses
  [[1, 2], [3, 2]],
  // L6 (par 3): Classic triangle
  [[1, 2], [3, 1], [3, 3]],
  // L7 (par 3): Diagonal triad
  [[1, 1], [2, 2], [3, 3]],
  // L8 (par 3): Center bar
  [[2, 0], [2, 2], [2, 4]],
  // L9 (par 3): Inverted crown
  [[0, 2], [2, 0], [2, 4]],
  // L10 (par 3): Side chevron
  [[0, 1], [2, 3], [4, 1]],
  // L11 (par 4): Diamond ring
  [[0, 2], [2, 0], [2, 4], [4, 2]],
  // L12 (par 4): Four corners
  [[0, 0], [0, 4], [4, 0], [4, 4]],
  // L13 (par 4): Inner square
  [[1, 1], [1, 3], [3, 1], [3, 3]],
  // L14 (par 4): Twin pillars
  [[1, 0], [3, 0], [1, 4], [3, 4]],
  // L15 (par 4): Offset wings
  [[0, 1], [1, 3], [3, 1], [4, 3]],
  // L16 (par 5): X-star
  [[0, 0], [0, 4], [2, 2], [4, 0], [4, 4]],
  // L17 (par 5): Framed center
  [[0, 2], [2, 0], [2, 2], [2, 4], [4, 2]],
  // L18 (par 5): H-frame
  [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]],
  // L19 (par 5): Wide crown
  [[0, 0], [0, 4], [1, 2], [3, 1], [3, 3]],
  // L20 (par 5): Twin diamonds
  [[0, 2], [2, 1], [2, 3], [3, 0], [3, 4]],
];

// Monotonically non-decreasing target par schedule for Levels 21–99.
const TARGET_PAR_21_TO_99: readonly number[] = [
  // Apprentice (21–40): par 5..8
  5, 5, 5, 5,
  6, 6, 6, 6, 6,
  7, 7, 7, 7, 7, 7,
  8, 8, 8, 8, 8,
  // Tactician (41–60): par 8..10
  8, 8, 8, 8, 8, 8,
  9, 9, 9, 9, 9, 9, 9,
  10, 10, 10, 10, 10, 10, 10,
  // Expert (61–80): par 10..12
  10, 10, 10, 10, 10,
  11, 11, 11, 11, 11, 11, 11, 11,
  12, 12, 12, 12, 12, 12, 12,
  // Master (81–99): par 12..15
  12, 12, 12, 12,
  13, 13, 13, 13, 13, 13,
  14, 14, 14, 14, 14,
  14, 14,
  15, 15,
];

function randomSymmetricPressMask(rng: () => number, mode: number, density: number): number {
  let mask = 0;
  if (mode === 0) {
    // Horizontal mirror symmetry (left <-> right)
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c <= 2; c++) {
        if (rng() < density) {
          mask |= 1 << idx(r, c);
          mask |= 1 << idx(r, GRID_SIZE - 1 - c);
        }
      }
    }
  } else if (mode === 1) {
    // Vertical mirror symmetry (top <-> bottom)
    for (let r = 0; r <= 2; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (rng() < density) {
          mask |= 1 << idx(r, c);
          mask |= 1 << idx(GRID_SIZE - 1 - r, c);
        }
      }
    }
  } else if (mode === 2) {
    // 180-degree rotational symmetry
    for (let i = 0; i <= 12; i++) {
      if (rng() < density) {
        mask |= 1 << i;
        mask |= 1 << (CELL_COUNT - 1 - i);
      }
    }
  } else {
    // 90-degree rotational symmetry
    const orbits: [number, number][][] = [
      [[0, 0], [0, 4], [4, 4], [4, 0]],
      [[0, 1], [1, 4], [4, 3], [3, 0]],
      [[0, 2], [2, 4], [4, 2], [2, 0]],
      [[0, 3], [3, 4], [4, 1], [1, 0]],
      [[1, 1], [1, 3], [3, 3], [3, 1]],
      [[1, 2], [2, 3], [3, 2], [2, 1]],
      [[2, 2]],
    ];
    for (const orbit of orbits) {
      if (rng() < density) {
        for (const [r, c] of orbit) {
          mask |= 1 << idx(r, c);
        }
      }
    }
  }
  return mask >>> 0;
}

function randomAsymmetricPressMask(rng: () => number, targetCount: number): number {
  const indices = Array.from({ length: CELL_COUNT }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  let mask = 0;
  for (let i = 0; i < targetCount; i++) {
    mask |= 1 << indices[i];
  }
  return mask >>> 0;
}

function buildLevels(): readonly LevelDef[] {
  const levels: LevelDef[] = [];
  const usedBoards = new Set<number>();

  // Reserve Level 100 boss board upfront so no generated level duplicates it.
  const allOnBoard = ALL_ON_MASK >>> 0;
  usedBoards.add(allOnBoard);

  // Levels 1–20: Hand-authored novice patterns
  for (let i = 0; i < NOVICE_PRESS_PATTERNS.length; i++) {
    const id = i + 1;
    const pressMask = maskFromCoords(NOVICE_PRESS_PATTERNS[i]);
    const boardMask = applyPressMask(pressMask);
    const solved = solveBoard(boardMask);
    if (!solved.solvable || boardMask === 0 || usedBoards.has(boardMask)) {
      throw new Error(`Invalid novice level ${id}`);
    }
    usedBoards.add(boardMask);
    levels.push({
      id,
      tier: tierForLevel(id),
      boardMask,
      par: solved.minMoves,
      initialLitCount: popcount(boardMask),
    });
  }

  // Levels 21–99: Deterministically generated unique puzzles matching target par curve.
  const rng = createRng(0x5195_100c);
  for (let offset = 0; offset < TARGET_PAR_21_TO_99.length; offset++) {
    const id = 21 + offset;
    const targetPar = TARGET_PAR_21_TO_99[offset];
    // Aim for ~45% symmetric candidates across the generated set.
    const preferSymmetric = offset % 9 === 0 || offset % 9 === 2 || offset % 9 === 4 || offset % 9 === 7;
    let foundBoard: number | null = null;

    for (let attempt = 0; attempt < 25000; attempt++) {
      const useSym = preferSymmetric && attempt < 4000;
      let pressMask: number;
      if (useSym) {
        const mode = (offset + attempt) % 4;
        const density = Math.min(0.85, Math.max(0.2, targetPar / CELL_COUNT + (rng() - 0.5) * 0.25));
        pressMask = randomSymmetricPressMask(rng, mode, density);
      } else {
        // Choose random press count slightly >= targetPar (or higher when seeking par 14–15).
        const extra = targetPar >= 14 ? Math.floor(rng() * 5) : Math.floor(rng() * 3);
        const pressCount = Math.min(CELL_COUNT - 1, Math.max(targetPar, targetPar + extra));
        pressMask = randomAsymmetricPressMask(rng, pressCount);
      }

      if (pressMask === 0) continue;
      const boardMask = applyPressMask(pressMask);
      if (boardMask === 0 || usedBoards.has(boardMask)) continue;

      const litCount = popcount(boardMask);
      if (targetPar >= 8 && litCount < 4) continue;

      const solved = solveBoard(boardMask);
      if (solved.solvable && solved.minMoves === targetPar) {
        foundBoard = boardMask;
        break;
      }
    }

    if (foundBoard === null) {
      throw new Error(`Failed to generate level ${id} with targetPar=${targetPar}`);
    }

    usedBoards.add(foundBoard);
    levels.push({
      id,
      tier: tierForLevel(id),
      boardMask: foundBoard,
      par: targetPar,
      initialLitCount: popcount(foundBoard),
    });
  }

  // Level 100: Classic All-Lights-On final challenge (par 15).
  const bossSolved = solveBoard(allOnBoard);
  if (!bossSolved.solvable || bossSolved.minMoves !== 15) {
    throw new Error(`Unexpected boss par: ${bossSolved.minMoves}`);
  }
  levels.push({
    id: 100,
    tier: tierForLevel(100),
    boardMask: allOnBoard,
    par: bossSolved.minMoves,
    initialLitCount: popcount(allOnBoard),
  });

  return levels;
}

export const LEVELS: readonly LevelDef[] = buildLevels();

export function getLevel(id: number): LevelDef {
  const clamped = Math.max(1, Math.min(LEVELS.length, Math.floor(id)));
  return LEVELS[clamped - 1];
}
