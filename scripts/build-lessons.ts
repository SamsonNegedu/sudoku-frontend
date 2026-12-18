// Picks the lesson boards out of the app's own puzzles. Run:
// npx vite-node scripts/build-lessons.ts
// A board qualifies when the skill is the easiest next step from its digits alone.
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/config/difficulty';
import { CELLS, candidates } from '../src/game/board';
import { disguise, readPuzzle } from '../src/game/puzzle';
import type { Skill, Step } from '../src/game/solver';
import { nextStep, solveBySkill } from '../src/game/solver';

/** The first board is the example, the others are for practice. */
const WANTED: Record<string, [Skill, Step['unit']?][]> = {
  hiddenSingle: [
    ['hiddenSingle', 'box'],
    ['hiddenSingle', 'box'],
    ['hiddenSingle', 'row'],
    ['hiddenSingle', 'column'],
  ],
  nakedSingle: Array(4).fill(['nakedSingle']),
  pointing: [['pointing'], ['boxLine'], ['pointing'], ['boxLine']],
  nakedPair: Array(4).fill(['nakedPair']),
  hiddenPair: Array(4).fill(['hiddenPair']),
  xWing: Array(4).fill(['xWing']),
  xyWing: Array(4).fill(['xyWing']),
  swordfish: Array(4).fill(['swordfish']),
};

interface Found {
  board: string;
  source: string;
  open: number;
  skill: Skill;
  unit: Step['unit'];
}
const found: Found[] = [];
for (const level of LEVELS)
  for (const stored of JSON.parse(
    readFileSync(`src/game/puzzles/${level}.json`, 'utf8')
  ) as string[])
    // Turned and shuffled, the same puzzle is solved in another order
    for (let n = 0; n < 8; n++) {
      const { puzzle, solution } = disguise(readPuzzle(stored));
      const values = [...puzzle];
      const look = () => {
        const b = { values, notes: [] };
        const step = nextStep(CELLS.map(i => candidates(b, i)));
        if (!step) return;
        found.push({
          board: solution
            .map((v, i) => (values[i] ? v : 'abcdefghi'[v - 1]))
            .join(''),
          source: stored,
          open: values.filter(v => !v).length,
          skill: step.skill,
          unit: step.unit,
        });
      };
      look();
      for (const { place } of solveBySkill(puzzle) ?? [])
        if (place) {
          values[place.cell] = place.digit;
          look();
        }
    }

const used = new Set<string>();
const lessons = Object.fromEntries(
  Object.entries(WANTED).map(([lesson, wanted]) => [
    lesson,
    wanted.map(([skill, unit]) => {
      // A calm board: few open squares, but not nearly solved
      const pick = found
        .filter(
          f =>
            f.skill === skill &&
            (!unit || f.unit === unit) &&
            f.open >= 24 &&
            !used.has(f.source)
        )
        .sort((a, b) => a.open - b.open)[0];
      if (!pick) throw new Error(`No board for ${skill}`);
      used.add(pick.source);
      return pick.board;
    }),
  ])
);
const count: Record<string, number> = {};
for (const f of found) count[f.skill] = (count[f.skill] ?? 0) + 1;
console.log(count);
writeFileSync('src/data/lessons.json', JSON.stringify(lessons, null, 2) + '\n');
