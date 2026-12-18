import type { Difficulty } from '../types';
import type { Puzzle } from './puzzle';
import { disguise, readPuzzle } from './puzzle';

/** Graded puzzles, made by scripts/build-puzzles.ts. Each level loads on its own. */
const STORED: Record<Difficulty, () => Promise<{ default: string[] }>> = {
  beginner: () => import('./puzzles/beginner.json'),
  intermediate: () => import('./puzzles/intermediate.json'),
  advanced: () => import('./puzzles/advanced.json'),
  expert: () => import('./puzzles/expert.json'),
  master: () => import('./puzzles/master.json'),
  grandmaster: () => import('./puzzles/grandmaster.json'),
};

export async function requestPuzzle(difficulty: Difficulty): Promise<Puzzle> {
  const { default: puzzles } = await STORED[difficulty]();
  return disguise(
    readPuzzle(puzzles[Math.floor(Math.random() * puzzles.length)])
  );
}
