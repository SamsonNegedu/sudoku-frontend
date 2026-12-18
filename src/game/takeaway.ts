import type { GameState } from '../types';
import type { Board } from './board';
import { isWrong } from './board';
import { applyChange, readBoard, readSolution } from './save';
import type { Hint, Skill } from './solver';
import { findHint } from './solver';

/** One stop while playing: how long the player thought, and where. */
export interface Thought {
  /** How many steps were on the board, so it can be rebuilt from the undo history. */
  at: number;
  ms: number;
  hinted?: boolean;
}

/** First guesses: a stop is long from 30 seconds and 3 times the usual one. */
const LEAST = 30_000;
const TIMES = 3;
/** Anything longer is a break, not thinking. */
const MOST = 5 * 60_000;

export interface Takeaway {
  ms: number;
  hinted: boolean;
  board: Board;
  hint: Hint & { skill: Skill };
}

/** The one moment of a solved game that is worth another look, if there is one. */
export function findTakeaway(game: GameState): Takeaway | null {
  if (!game.isCompleted || !game.thoughts?.length) return null;
  const past = game.past ?? [];
  const solution = readSolution(game);
  const times = game.thoughts
    .filter(t => !t.hinted)
    .map(t => t.ms)
    .sort((a, b) => a - b);
  const usual = times[Math.floor(times.length / 2)] ?? 0;

  const stops = game.thoughts
    .filter(
      t =>
        t.ms <= MOST && (t.hinted || (t.ms >= LEAST && t.ms >= TIMES * usual))
    )
    .sort((a, b) => b.ms - a.ms);
  for (const { at, ms, hinted = false } of stops) {
    const board = past.slice(at).reduceRight(applyChange, readBoard(game));
    // With a mistake on the board, no step could be explained from it
    if (board.values.some((_, i) => isWrong(board, solution, i))) continue;
    const hint = findHint(board, solution);
    if (hint?.skill)
      return { ms, hinted, board, hint: { ...hint, skill: hint.skill } };
  }
  return null;
}
