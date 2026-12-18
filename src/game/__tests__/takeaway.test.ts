import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types';
import stored from '../puzzles/beginner.json';
import { place } from '../board';
import { readPuzzle } from '../puzzle';
import { difference, newGame, readBoard, writeBoard } from '../save';
import { findTakeaway, skillStops } from '../takeaway';

const made = readPuzzle(stored[0]);
const open = made.puzzle.flatMap((v, i) => (v ? [] : [i]));

/** A solved game in which the player thought `ms` before digit number n. */
function solved(ms: (n: number) => number): GameState {
  let game = newGame('beginner', made);
  for (const i of open) {
    const before = readBoard(game);
    const after = place(before, i, made.solution[i]);
    game = {
      ...writeBoard(game, after),
      past: [...game.past!, difference(before, after)],
    };
  }
  const thoughts = open.map((_, at) => ({ at, ms: ms(at) }));
  return { ...game, isCompleted: true, thoughts };
}

describe('takeaway', () => {
  it('AC-11, AC-13: is the longest stop, on the board as it was', () => {
    const found = findTakeaway(
      solved(n => ({ 5: 40_000, 8: 90_000 })[n] ?? 4_000)
    )!;
    expect(found.ms).toBe(90_000);
    expect(found.board.values.filter(v => !v)).toHaveLength(open.length - 8);
    expect(found.board.values[open[7]]).toBe(made.solution[open[7]]);
    expect(found.hint.skill).toBeTruthy();
  });

  it('AC-11: needs 30 seconds, three times the usual, and under 5 minutes', () => {
    const one = (ms: number, usual: number) =>
      findTakeaway(solved(n => (n === 8 ? ms : usual)));
    expect(one(29_000, 2_000)).toBeNull();
    expect(one(40_000, 20_000)).toBeNull();
    expect(one(301_000, 2_000)).toBeNull();
    expect(one(31_000, 2_000)).not.toBeNull();
  });

  it('AC-11: a hint counts, however quick', () => {
    const game = solved(() => 4_000);
    game.thoughts!.push({ at: 3, ms: 9_000, hinted: true });
    expect(findTakeaway(game)).toMatchObject({ ms: 9_000, hinted: true });
  });

  it('AC-18: a game without timing has none', () => {
    expect(
      findTakeaway({ ...solved(() => 4_000), thoughts: undefined })
    ).toBeNull();
  });

  it('AC-30: names the skill of every stop, and which were long', () => {
    const stops = skillStops(solved(n => (n === 8 ? 90_000 : 4_000)));
    expect(stops).toHaveLength(open.length);
    expect(stops[0]).toEqual({ lesson: 'hiddenSingle', ms: 4_000 });
    expect(stops.filter(s => s.long).map(s => s.ms)).toEqual([90_000]);
    // A break is no stop
    expect(skillStops(solved(n => (n ? 4_000 : 301_000)))).toHaveLength(
      open.length - 1
    );
  });

  it('AC-11, AC-30: crossing out in several moves is one stop', () => {
    const game = solved(() => 4_000);
    game.thoughts!.splice(
      3,
      0,
      { at: 3, ms: 50_000, crossed: true },
      { at: 3, ms: 2_000, crossed: true }
    );
    expect(findTakeaway(game)!.ms).toBe(56_000);
    expect(skillStops(game)).toHaveLength(open.length);
  });
});
