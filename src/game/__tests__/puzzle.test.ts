import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../config/difficulty';
import { CELLS } from '../board';
import { levelOf } from '../grade';
import { countSolutions, disguise, readPuzzle } from '../puzzle';

const stored = import.meta.glob<string[]>('../puzzles/*.json', {
  eager: true,
  import: 'default',
});

describe('puzzles', () => {
  it('counts solutions', () => {
    expect(countSolutions(CELLS.map(() => 0))).toBe(2);
  });

  it.each(LEVELS)(
    'AC-27, AC-28: every stored %s puzzle has one solution and needs that level, also in disguise',
    level => {
      const puzzles = stored[`../puzzles/${level}.json`];
      expect(new Set(puzzles).size).toBe(100);
      for (const text of puzzles) {
        const original = readPuzzle(text);
        const shown = disguise(original);
        expect(levelOf(original.puzzle)).toBe(level);
        expect(levelOf(shown.puzzle)).toBe(level);
        expect(countSolutions(shown.puzzle)).toBe(1);
        expect(shown.puzzle).not.toEqual(original.puzzle);
        expect(
          shown.puzzle.every((v, i) => !v || v === shown.solution[i])
        ).toBe(true);
      }
    },
    30_000
  );
});
