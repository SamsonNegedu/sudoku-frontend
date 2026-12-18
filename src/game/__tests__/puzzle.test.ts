import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../config/difficulty';
import { CELLS } from '../board';
import { grade } from '../grade';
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
        expect(grade(original.puzzle)?.level).toBe(level);
        expect(grade(shown.puzzle)?.level).toBe(level);
        expect(countSolutions(shown.puzzle)).toBe(1);
        expect(shown.puzzle).not.toEqual(original.puzzle);
        expect(
          shown.puzzle.every((v, i) => !v || v === shown.solution[i])
        ).toBe(true);
      }
    },
    30_000
  );

  it('AC-28: the hard levels mix their skills', () => {
    for (const [level, skills] of Object.entries({
      expert: ['nakedPair', 'hiddenPair', 'nakedTriple', 'hiddenTriple'],
      master: ['xWing', 'skyscraper', 'xyWing'],
      grandmaster: ['xyzWing', 'swordfish'],
    })) {
      const hardest = stored[`../puzzles/${level}.json`].map(
        text => grade(readPuzzle(text).puzzle)?.hardest
      );
      for (const skill of skills)
        expect(
          hardest.filter(s => s === skill).length,
          skill
        ).toBeGreaterThanOrEqual(15);
    }
  });
});
