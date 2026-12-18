// Finds puzzles for every level and grades them with the app's own solver.
// Run: npx vite-node scripts/build-puzzles.ts <seconds> <output folder>
// It adds to what the folder already holds, so it can be run again for more.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/config/difficulty';
import { levelOf } from '../src/game/grade';
import { countSolutions, readPuzzle } from '../src/game/puzzle';
import { CELLS, DIGITS, candidates } from '../src/game/board';

const PER_LEVEL = 100;
const [seconds, folder] = [Number(process.argv[2]), process.argv[3]];

const shuffled = <T>(list: readonly T[]) =>
  list
    .map(x => ({ x, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ x }) => x);

function fullGrid(): number[] {
  const values = CELLS.map(() => 0);
  const fill = (): boolean => {
    let best = -1;
    let options: number[] = DIGITS;
    for (const i of CELLS) {
      if (values[i]) continue;
      const o = candidates({ values, notes: [] }, i);
      if (best < 0 || o.length < options.length) [best, options] = [i, o];
      if (o.length < 2) break;
    }
    if (best < 0) return true;
    for (const d of shuffled(options)) {
      values[best] = d;
      if (fill()) return true;
    }
    values[best] = 0;
    return false;
  };
  fill();
  return values;
}

/** Removes numbers while one solution remains, stopping at `clues`. */
function dig(solution: number[], clues: number): number[] {
  const puzzle = [...solution];
  let left = 81;
  for (const i of shuffled(CELLS)) {
    if (left <= clues) break;
    puzzle[i] = 0;
    if (countSolutions(puzzle) === 1) left--;
    else puzzle[i] = solution[i];
  }
  return puzzle;
}

/** Digits are given, letters are the answers to the empty squares. */
const encode = (puzzle: number[], solution: number[]) =>
  solution.map((v, i) => (puzzle[i] ? v : 'abcdefghi'[v - 1])).join('');

const file = (level: string) => `${folder}/${level}.json`;
mkdirSync(folder, { recursive: true });
const found = Object.fromEntries(
  LEVELS.map(level => [level, new Set<string>()])
);
// What is there already is graded again, in case the rules have changed
for (const level of LEVELS)
  if (existsSync(file(level)))
    for (const stored of JSON.parse(readFileSync(file(level), 'utf8'))) {
      const now = levelOf(readPuzzle(stored).puzzle);
      if (now && found[now].size < PER_LEVEL) found[now].add(stored);
    }

const end = Date.now() + seconds * 1000;
let tried = 0;
const rates: Record<string, number> = {};
while (
  Date.now() < end &&
  LEVELS.some(level => found[level].size < PER_LEVEL)
) {
  const solution = fullGrid();
  // Easy levels keep more numbers; the others go down as far as they can
  const clues = [
    ...(found.beginner.size < PER_LEVEL
      ? [40 + Math.floor(Math.random() * 5)]
      : []),
    ...(found.intermediate.size < PER_LEVEL
      ? [30 + Math.floor(Math.random() * 5)]
      : []),
    17,
  ];
  for (const n of clues) {
    tried++;
    const puzzle = dig(solution, n);
    const level = levelOf(puzzle);
    rates[level ?? 'none'] = (rates[level ?? 'none'] ?? 0) + 1;
    if (level && found[level].size < PER_LEVEL)
      found[level].add(encode(puzzle, solution));
  }
}
for (const level of LEVELS)
  writeFileSync(file(level), JSON.stringify([...found[level]], null, 0) + '\n');
console.log(
  tried,
  'tried;',
  LEVELS.map(l => `${l} ${found[l].size}`).join(', '),
  '; rates',
  JSON.stringify(rates)
);
