// Bridges the saved game and the rules, and reads saves from older versions.
import type { Difficulty, GameState, SudokuBoard } from '../types';
import { DifficultyConfigManager } from '../config/difficulty';
import type { Board } from './board';
import { CELLS, col, row } from './board';
import type { Puzzle } from './puzzle';

/** The cells one action changed, as they were on the other side of it. */
export type Change = { i: number; value: number; notes: number[] }[];

const cellAt = (board: SudokuBoard, i: number) => board[row(i)][col(i)];

export const readBoard = (game: GameState): Board => ({
  values: CELLS.map(i => cellAt(game.board, i).value ?? 0),
  notes: CELLS.map(i => cellAt(game.board, i).notes),
});
export const readSolution = (game: GameState) => game.solution.flat();
export const readGiven = (game: GameState) =>
  CELLS.map(i => cellAt(game.board, i).isFixed);

const makeBoard = (b: Board, given: boolean[], solution: number[]) =>
  Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => {
      const i = r * 9 + c;
      const value = b.values[i] || null;
      const judged = value !== null && !given[i];
      return {
        value,
        notes: b.notes[i],
        isFixed: given[i],
        isSelected: false,
        isHighlighted: false,
        isCorrect: judged ? value === solution[i] : null,
        isIncorrect: judged && value !== solution[i],
        row: r,
        col: c,
      };
    })
  );

export const writeBoard = (game: GameState, b: Board): GameState => ({
  ...game,
  board: makeBoard(b, readGiven(game), readSolution(game)),
  currentTime: new Date(),
});

export function newGame(difficulty: Difficulty, made: Puzzle): GameState {
  const now = new Date();
  const { maxHints, maxAttempts } =
    DifficultyConfigManager.getConfig(difficulty).gameSettings;
  return {
    id: `game_${now.getTime()}`,
    board: makeBoard(
      { values: made.puzzle, notes: CELLS.map(() => []) },
      made.puzzle.map(Boolean),
      made.solution
    ),
    solution: Array.from({ length: 9 }, (_, r) =>
      made.solution.slice(r * 9, r * 9 + 9)
    ),
    difficulty,
    startTime: now,
    currentTime: now,
    isPaused: false,
    isCompleted: false,
    hintsUsed: 0,
    maxHints,
    attempts: 0,
    maxAttempts,
    moves: [],
    totalPausedTime: 0,
    mistakes: 0,
    maxMistakes: 3,
    mistakeLimitDisabled: false,
    past: [],
    future: [],
    thoughts: [],
    actedAt: 0,
  };
}

/** What `from` held in every cell where the two boards differ. */
export const difference = (from: Board, to: Board): Change =>
  CELLS.filter(
    i =>
      from.values[i] !== to.values[i] ||
      from.notes[i].join() !== to.notes[i].join()
  ).map(i => ({ i, value: from.values[i], notes: from.notes[i] }));

export function applyChange(b: Board, change: Change): Board {
  const values = [...b.values];
  const notes = [...b.notes];
  for (const c of change) {
    values[c.i] = c.value;
    notes[c.i] = c.notes;
  }
  return { values, notes };
}

export const emptyLeft = (game: GameState) =>
  game.board.flat().filter(c => c.value === null).length;

/** An unfinished game the player has put something into. */
export const isUnderway = (game: GameState | null): game is GameState =>
  !!game &&
  !game.isCompleted &&
  game.board.flat().some(c => !c.isFixed && (c.value || c.notes.length));

/** Playing time in ms, without pauses. */
export function elapsed(game: GameState, now = Date.now()): number {
  const end = game.isCompleted
    ? new Date(game.currentTime).getTime()
    : game.isPaused && game.pauseStartTime
      ? new Date(game.pauseStartTime).getTime()
      : now;
  return Math.max(
    0,
    end - new Date(game.startTime).getTime() - (game.totalPausedTime || 0)
  );
}

export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor(s / 60) % 60;
  return hours
    ? `${hours}:${two(minutes)}:${two(s % 60)}`
    : `${minutes}:${two(s % 60)}`;
}

/**
 * Reads a stored game, including saves from before undo history existed.
 * An unfinished game comes back paused at its last move, so time spent with
 * the app closed does not count. Returns null when the save is unusable.
 */
export function loadGame(saved: unknown): GameState | null {
  const game = saved as GameState | null | undefined;
  const nine = (x: unknown) => Array.isArray(x) && x.length === 9;
  if (
    !game ||
    !nine(game.board) ||
    !game.board.every(nine) ||
    !nine(game.solution) ||
    !game.solution.every(nine)
  )
    return null;
  const loaded = { ...game, past: game.past ?? [], future: game.future ?? [] };
  if (game.isCompleted || (game.isPaused && game.pauseStartTime)) return loaded;
  return { ...loaded, isPaused: true, pauseStartTime: game.currentTime };
}
