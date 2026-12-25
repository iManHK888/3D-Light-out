export const GRID_SIZE = 5;
export const CELL_COUNT = GRID_SIZE * GRID_SIZE;
export const ALL_ON_MASK = (1 << CELL_COUNT) - 1;

export interface SolveResult {
  solvable: boolean;
  solutionMask: number;
  minMoves: number;
  nextHintIndex: number | null;
}

function buildToggleMasks(): readonly number[] {
  const masks: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    const r = Math.floor(i / GRID_SIZE);
    const c = i % GRID_SIZE;
    let m = 1 << i;
    if (r > 0) m |= 1 << (i - GRID_SIZE);
    if (r < GRID_SIZE - 1) m |= 1 << (i + GRID_SIZE);
    if (c > 0) m |= 1 << (i - 1);
    if (c < GRID_SIZE - 1) m |= 1 << (i + 1);
    masks.push(m);
  }
  return masks;
}

export const TOGGLE_MASKS: readonly number[] = buildToggleMasks();

export function popcount(mask: number): number {
  let x = mask >>> 0;
  let count = 0;
  while (x !== 0) {
    x &= x - 1;
    count++;
  }
  return count;
}

export function applyPress(boardMask: number, index: number): number {
  if (index < 0 || index >= CELL_COUNT) {
    throw new RangeError(`Cell index out of range: ${index}`);
  }
  return ((boardMask ^ TOGGLE_MASKS[index]) & ALL_ON_MASK) >>> 0;
}

export function applyPressMask(pressMask: number): number {
  let board = 0;
  const masked = pressMask & ALL_ON_MASK;
  for (let i = 0; i < CELL_COUNT; i++) {
    if ((masked >>> i) & 1) {
      board ^= TOGGLE_MASKS[i];
    }
  }
  return (board & ALL_ON_MASK) >>> 0;
}

// Precompute exact GF(2) RREF and 4-element nullspace of the 25x25 symmetric toggle matrix.
interface SolverSystem {
  transformRows: readonly number[];
  pivotCols: readonly number[];
  nullspace: readonly number[];
  rank: number;
}

function initSolverSystem(): SolverSystem {
  const rows: [number, number][] = TOGGLE_MASKS.map((m, r) => [m, 1 << r]);
  const pivotCols: number[] = [];
  let pr = 0;

  for (let c = 0; c < CELL_COUNT; c++) {
    let found = -1;
    for (let r = pr; r < CELL_COUNT; r++) {
      if ((rows[r][0] >>> c) & 1) {
        found = r;
        break;
      }
    }
    if (found === -1) continue;

    if (found !== pr) {
      const tmp = rows[pr];
      rows[pr] = rows[found];
      rows[found] = tmp;
    }

    const pivotRowA = rows[pr][0];
    const pivotRowT = rows[pr][1];
    for (let r = 0; r < CELL_COUNT; r++) {
      if (r !== pr && ((rows[r][0] >>> c) & 1)) {
        rows[r][0] ^= pivotRowA;
        rows[r][1] ^= pivotRowT;
      }
    }

    pivotCols.push(c);
    pr++;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < CELL_COUNT; c++) {
    if (!pivotSet.has(c)) {
      freeCols.push(c);
    }
  }

  const nullBasis = freeCols.map((fc) => {
    let vec = 1 << fc;
    for (let i = 0; i < pivotCols.length; i++) {
      if ((rows[i][0] >>> fc) & 1) {
        vec |= 1 << pivotCols[i];
      }
    }
    return vec >>> 0;
  });

  const nullspace: number[] = [0];
  for (const basis of nullBasis) {
    const len = nullspace.length;
    for (let i = 0; i < len; i++) {
      nullspace.push((nullspace[i] ^ basis) >>> 0);
    }
  }

  return {
    transformRows: rows.map((r) => r[1] >>> 0),
    pivotCols,
    nullspace,
    rank: pivotCols.length,
  };
}

const SYSTEM = initSolverSystem();

export function getSolverRank(): number {
  return SYSTEM.rank;
}

export function getNullspaceBasis(): readonly number[] {
  return SYSTEM.nullspace;
}

function lowestSetBitIndex(mask: number): number | null {
  if (mask === 0) return null;
  for (let i = 0; i < CELL_COUNT; i++) {
    if ((mask >>> i) & 1) return i;
  }
  return null;
}

export function solveBoard(boardMask: number): SolveResult {
  const board = (boardMask & ALL_ON_MASK) >>> 0;
  if (board === 0) {
    return {
      solvable: true,
      solutionMask: 0,
      minMoves: 0,
      nextHintIndex: null,
    };
  }

  let particular = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    const rhsBit = popcount(SYSTEM.transformRows[i] & board) & 1;
    if (i < SYSTEM.pivotCols.length) {
      if (rhsBit !== 0) {
        particular |= 1 << SYSTEM.pivotCols[i];
      }
    } else if (rhsBit !== 0) {
      return {
        solvable: false,
        solutionMask: 0,
        minMoves: -1,
        nextHintIndex: null,
      };
    }
  }

  let bestMask = particular >>> 0;
  let bestMoves = popcount(bestMask);
  for (const q of SYSTEM.nullspace) {
    const candidate = (particular ^ q) >>> 0;
    const moves = popcount(candidate);
    if (moves < bestMoves) {
      bestMask = candidate;
      bestMoves = moves;
    }
  }

  const litSolutionOverlap = (bestMask & board) >>> 0;
  const nextHintIndex =
    lowestSetBitIndex(litSolutionOverlap) ?? lowestSetBitIndex(bestMask);

  return {
    solvable: true,
    solutionMask: bestMask,
    minMoves: bestMoves,
    nextHintIndex,
  };
}

export function computeStars(moves: number, par: number): 1 | 2 | 3 {
  if (moves <= par) return 3;
  if (moves <= par + Math.max(2, Math.ceil(par * 0.35))) return 2;
  return 1;
}

export function getNeighborIndices(index: number): number[] {
  if (index < 0 || index >= CELL_COUNT) return [];
  const mask = TOGGLE_MASKS[index];
  const indices: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if ((mask >>> i) & 1) indices.push(i);
  }
  return indices;
}
