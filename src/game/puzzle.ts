import { getSudoku } from 'sudoku-gen';
import type { Difficulty } from '../types';
import { CELLS, box, col, row } from './board';

export interface Puzzle {
  puzzle: number[];
  solution: number[];
}

const SOURCE = {
  beginner: 'easy',
  intermediate: 'medium',
  advanced: 'hard',
  expert: 'expert',
  master: 'expert',
  grandmaster: 'expert',
} as const;

/** Numbers left to start with. Fewer are kept only while one solution remains. */
const CLUES: Partial<Record<Difficulty, number>> = {
  master: 23,
  grandmaster: 20,
};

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

const digits = (text: string) =>
  [...text].map(c => (c === '-' ? 0 : Number(c)));

export function makePuzzle(difficulty: Difficulty): Puzzle {
  const source = getSudoku(SOURCE[difficulty]);
  const puzzle = digits(source.puzzle);
  const target = CLUES[difficulty];
  if (target) {
    const clues = CELLS.filter(i => puzzle[i])
      .map(i => ({ i, order: Math.random() }))
      .sort((a, b) => a.order - b.order);
    let left = clues.length;
    for (const { i } of clues) {
      if (left <= target) break;
      const value = puzzle[i];
      puzzle[i] = 0;
      if (countSolutions(puzzle) === 1) left--;
      else puzzle[i] = value;
    }
  }
  return { puzzle, solution: digits(source.solution) };
}
