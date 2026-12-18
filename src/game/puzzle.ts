import { CELLS, DIGITS, box, col, row } from './board';

export interface Puzzle {
  puzzle: number[];
  solution: number[];
}

/** Counts solutions, stopping at `limit`. Fills the emptiest choice first. */
export function countSolutions(puzzle: number[], limit = 2): number {
  const rows = Array<number>(9).fill(0);
  const cols = Array<number>(9).fill(0);
  const boxes = Array<number>(9).fill(0);
  const open: number[] = [];
  const flip = (i: number, bit: number) => {
    rows[row(i)] ^= bit;
    cols[col(i)] ^= bit;
    boxes[box(i)] ^= bit;
  };
  for (const i of CELLS) {
    if (!puzzle[i]) {
      open.push(i);
      continue;
    }
    const bit = 1 << puzzle[i];
    if ((rows[row(i)] | cols[col(i)] | boxes[box(i)]) & bit) return 0;
    flip(i, bit);
  }
  let found = 0;
  const solve = (depth: number) => {
    if (depth === open.length) {
      found++;
      return;
    }
    let at = depth;
    let free = 0;
    let least = 10;
    for (let k = depth; k < open.length; k++) {
      const i = open[k];
      const bits = ~(rows[row(i)] | cols[col(i)] | boxes[box(i)]) & 0x3fe;
      let n = 0;
      for (let b = bits; b; b &= b - 1) n++;
      if (n < least) {
        least = n;
        free = bits;
        at = k;
        if (n < 2) break;
      }
    }
    [open[depth], open[at]] = [open[at], open[depth]];
    const cell = open[depth];
    for (let b = free; b && found < limit; b &= b - 1) {
      const bit = b & -b;
      flip(cell, bit);
      solve(depth + 1);
      flip(cell, bit);
    }
    [open[depth], open[at]] = [open[at], open[depth]];
  };
  solve(0);
  return found;
}

/** Stored as 81 characters: digits are given, letters answer the empty squares. */
export function readPuzzle(stored: string): Puzzle {
  const solution = [...stored].map(c => Number(c) || c.charCodeAt(0) - 96);
  return {
    puzzle: solution.map((v, i) => (Number(stored[i]) ? v : 0)),
    solution,
  };
}

const mixed = (list: number[]) =>
  list
    .map(x => ({ x, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ x }) => x);

/** The order of nine lines with bands kept together, as the rules allow. */
const mixedLines = () =>
  mixed([0, 1, 2]).flatMap(band => mixed([0, 1, 2]).map(n => band * 3 + n));

/**
 * The same puzzle in disguise: other digits, rows and columns. It stays just as
 * hard, and one puzzle has billions of these.
 */
export function disguise({ puzzle, solution }: Puzzle): Puzzle {
  const digit = [0, ...mixed(DIGITS)];
  const rows = mixedLines();
  const cols = mixedLines();
  const turned = Math.random() < 0.5;
  const from = CELLS.map(i => {
    const [r, c] = [rows[row(i)], cols[col(i)]];
    return turned ? c * 9 + r : r * 9 + c;
  });
  const change = (grid: number[]) => from.map(i => digit[grid[i]]);
  return { puzzle: change(puzzle), solution: change(solution) };
}
