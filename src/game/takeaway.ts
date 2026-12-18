import type { GameState } from '../types';
import type { Board } from './board';
import { lessonFor } from './lessons';
import { isWrong } from './board';
import { applyChange, readBoard, readSolution } from './save';
import type { Hint, Skill } from './solver';
import { findHint } from './solver';

/** One stop while playing: how long the player thought, and where. */
export interface Thought {
  /** How many steps were on the board, so it can be rebuilt from the undo history. */
  at: number;
  ms: number;
  hinted?: true;
  /** It ended in crossing out a possibility, not in a digit. */
  crossed?: true;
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

/** One stop, by the lesson of the easiest skill on the board then. */
export interface SkillStop {
  lesson: string;
  ms: number;
  hinted?: true;
  long?: true;
}

/** The player's usual stop in a game. */
function usualStop(thoughts: Thought[]): number {
  const times = thoughts
    .filter(t => !t.hinted && !t.crossed)
    .map(t => t.ms)
    .sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)] ?? 0;
}

interface Stop {
  ms: number;
  hinted?: true;
  long: boolean;
  board: Board;
  hint: Hint & { skill: Skill };
}

/**
 * Every stop that can be explained. Crossing out takes several moves, so moves
 * at the same skill count as one stop until a digit is placed.
 */
function findStops(game: GameState): Stop[] {
  const thoughts = game.thoughts ?? [];
  const usual = usualStop(thoughts);
  const solution = readSolution(game);
  const stops: Stop[] = [];
  let goesOn = false;
  for (const { at, ms, hinted, crossed } of thoughts) {
    const board = (game.past ?? [])
      .slice(at)
      .reduceRight(applyChange, readBoard(game));
    // With a mistake on the board, no step could be explained from it
    const clean = !board.values.some((_, i) => isWrong(board, solution, i));
    const hint = ms <= MOST && clean ? findHint(board, solution) : null;
    const last = stops.at(-1);
    if (!hint?.skill) {
      goesOn = false;
      continue;
    }
    if (
      goesOn &&
      last &&
      lessonFor(last.hint.skill) === lessonFor(hint.skill)
    ) {
      last.ms += ms;
      last.hinted ||= hinted;
    } else
      stops.push({
        ms,
        hinted,
        long: false,
        board,
        hint: { ...hint, skill: hint.skill },
      });
    goesOn = !!crossed;
  }
  for (const stop of stops)
    stop.long =
      stop.ms <= MOST &&
      (!!stop.hinted || (stop.ms >= LEAST && stop.ms >= TIMES * usual));
  return stops;
}

/** Every stop of a solved game, for the statistics. */
export const skillStops = (game: GameState): SkillStop[] =>
  findStops(game)
    .filter(stop => stop.ms <= MOST)
    .map(({ ms, hinted, long, hint }) => ({
      lesson: lessonFor(hint.skill),
      ms: Math.round(ms),
      ...(hinted && { hinted }),
      ...(long && { long }),
    }));

/** The one moment of a solved game that is worth another look, if there is one. */
export function findTakeaway(game: GameState): Takeaway | null {
  if (!game.isCompleted) return null;
  const [longest] = findStops(game)
    .filter(stop => stop.long)
    .sort((a, b) => b.ms - a.ms);
  if (!longest) return null;
  const { ms, hinted = false, board, hint } = longest;
  return { ms, hinted, board, hint };
}
