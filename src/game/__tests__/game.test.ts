import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Board } from '../board';
import {
  CELLS,
  candidates,
  completedCells,
  erase,
  fillNotes,
  findHint,
  isSolved,
  note,
  place,
} from '../board';
import { countSolutions, makePuzzle } from '../puzzle';
import { elapsed, loadGame, readBoard, readSolution } from '../save';
import oldSave from './save-before-rebuild.json';

const digits = (s: string) => [...s].map(Number);
const PUZZLE = digits(
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
);
const SOLUTION = digits(
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179'
);
vi.mock('../requestPuzzle', () => ({
  requestPuzzle: async () => ({ puzzle: PUZZLE, solution: SOLUTION }),
}));

const start: Board = { values: PUZZLE, notes: CELLS.map(() => []) };

describe('rules', () => {
  it('AC-5: places a digit, and the same digit again clears it', () => {
    const once = place(start, 2, 4);
    expect(once.values[2]).toBe(4);
    expect(place(once, 2, 4).values[2]).toBe(0);
  });

  it('AC-6: notes every empty cell, then removes them together', () => {
    const noted = note(start, [0, 2, 3], 4);
    expect([noted.notes[0], noted.notes[2], noted.notes[3]]).toEqual([
      [],
      [4],
      [4],
    ]);
    expect(note(noted, [2, 3], 4).notes[2]).toEqual([]);
  });

  it('AC-18: fills every possible digit, and placing one tidies its neighbours', () => {
    const filled = fillNotes(start);
    expect(filled.notes[2]).toEqual([1, 2, 4]);
    const placed = place(filled, 2, 4);
    for (const i of CELLS)
      if (!placed.values[i])
        expect(placed.notes[i]).toEqual(candidates(placed, i));
  });

  it('erases digits and notes together', () => {
    const b = erase(note(place(start, 2, 4), [3], 2), [2, 3]);
    expect([b.values[2], b.notes[3]]).toEqual([0, []]);
  });

  it('AC-16: hints always lead to the solution, one true step at a time', () => {
    let b = start;
    for (let n = 0; n < 51; n++) {
      const hint = findHint(b, SOLUTION)!;
      expect(hint.digit).toBe(SOLUTION[hint.cell]);
      expect(hint.area).toContain(hint.cell);
      b = place(b, hint.cell, hint.digit);
    }
    expect(isSolved(b, SOLUTION)).toBe(true);
    expect(findHint(b, SOLUTION)).toBeNull();
  });

  it('AC-17: marks a row, column or box only when it becomes complete', () => {
    const almost = {
      ...start,
      values: SOLUTION.map((v, i) => (i === 80 ? 0 : v)),
    };
    expect(
      new Set(completedCells(almost, place(almost, 80, 9), SOLUTION)).size
    ).toBe(21);
    expect(completedCells(almost, place(almost, 80, 1), SOLUTION)).toEqual([]);
  });
});

describe('puzzles', () => {
  it('counts solutions', () => {
    expect(countSolutions(PUZZLE)).toBe(1);
    expect(countSolutions(CELLS.map(() => 0))).toBe(2);
  });

  it.each([
    'beginner',
    'intermediate',
    'advanced',
    'expert',
    'master',
    'grandmaster',
  ] as const)('%s puzzles have exactly one solution', level => {
    for (let n = 0; n < 15; n++) {
      const { puzzle, solution } = makePuzzle(level);
      expect(countSolutions(puzzle)).toBe(1);
      expect(puzzle.every((v, i) => !v || v === solution[i])).toBe(true);
    }
  });
});

describe('saved games', () => {
  it('AC-14: opens a game saved by the previous version', () => {
    const game = loadGame(oldSave.state.currentGame)!;
    const board = readBoard(game);
    expect([board.values[4], board.values[5], board.notes[14]]).toEqual([
      1,
      4,
      [4, 7],
    ]);
    expect([game.mistakes, game.past, game.isPaused]).toEqual([1, [], true]);
    expect(elapsed(game, Date.now() + 1e9)).toBe(127);
  });

  it('ignores a save it cannot read', () => {
    expect(loadGame({ board: [] })).toBeNull();
    expect(loadGame(undefined)).toBeNull();
  });
});

describe('store', () => {
  const load = async () => {
    const { useGameStore } = await import('../../stores/gameStore');
    const { useAnalyticsStore } = await import('../../stores/analyticsStore');
    return {
      game: () => useGameStore.getState(),
      board: () => readBoard(useGameStore.getState().currentGame!),
      history: () =>
        useAnalyticsStore.getState().userAnalytics?.gamesPlayed ?? [],
      recording: () => useAnalyticsStore.getState().currentGameAnalytics,
    };
  };
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('AC-8: undo and redo are exact for digits, notes, erase and filled notes', async () => {
    const s = await load();
    await s.game().startNewGame('beginner');
    const seen = [s.board()];
    const act = (next: Board) => {
      s.game().commit(next);
      seen.push(s.board());
    };
    act(fillNotes(s.board()));
    act(place(s.board(), 2, 4));
    act(note(s.board(), [3, 5, 6], 2));
    act(erase(s.board(), [2, 3]));
    for (let n = seen.length - 2; n >= 0; n--) {
      s.game().undo();
      expect(s.board()).toEqual(seen[n]);
    }
    for (let n = 1; n < seen.length; n++) {
      s.game().redo();
      expect(s.board()).toEqual(seen[n]);
    }
  });

  it('never changes a given digit, or a paused board', async () => {
    const s = await load();
    await s.game().startNewGame('beginner');
    s.game().commit(place(s.board(), 0, 9));
    s.game().pauseGame();
    s.game().commit(place(s.board(), 2, 4));
    expect(s.board()).toEqual(start);
  });

  it('a new game can be taken back until its first move, without touching statistics', async () => {
    const s = await load();
    await s.game().startNewGame('beginner');
    s.game().commit(place(s.board(), 2, 4));
    const first = s.game().currentGame!.id;
    await new Promise(r => setTimeout(r, 2));
    await s.game().startNewGame('expert');
    s.game().goBackToReplacedGame();
    expect(s.game().currentGame!.id).toBe(first);
    expect([s.history().length, s.recording()!.gameId]).toEqual([0, first]);

    await s.game().startNewGame('expert');
    s.game().commit(place(s.board(), 2, 4));
    expect(s.game().replacedGame).toBeNull();
    expect(s.history().map(g => [g.gameId, g.completed])).toEqual([
      [first, false],
    ]);
  });

  it('AC-15: Play starts exactly the puzzle shown on the start screen', async () => {
    const s = await load();
    await s.game().prepareNext('beginner');
    const shown = s.game().nextPuzzle!;
    await s.game().startNewGame('beginner');
    expect(s.board().values).toEqual(shown.puzzle);
    expect(s.game().nextPuzzle).toBeNull();
  });

  it('a replaced game can still be taken back after a reload', async () => {
    const before = await load();
    await before.game().startNewGame('beginner');
    before.game().commit(place(before.board(), 2, 4));
    const first = before.game().currentGame!.id;
    await new Promise(r => setTimeout(r, 2));
    await before.game().startNewGame('expert');

    vi.resetModules();
    const s = await load();
    expect(s.game().currentGame!.isPaused).toBe(true);
    s.game().goBackToReplacedGame();
    expect(s.game().currentGame!.id).toBe(first);
    expect(s.board().values[2]).toBe(4);
  });

  it('records each digit once, and the finished game once', async () => {
    const s = await load();
    await s.game().startNewGame('beginner');
    for (const i of CELLS)
      if (!PUZZLE[i]) s.game().commit(place(s.board(), i, SOLUTION[i]));
    const game = s.game().currentGame!;
    expect(game.isCompleted).toBe(true);
    expect(readSolution(game)).toEqual(s.board().values);
    expect(s.history()).toHaveLength(1);
    expect(s.history()[0]).toMatchObject({ completed: true, accuracy: 100 });
    expect(s.history()[0].moves).toHaveLength(51);
  });
});
