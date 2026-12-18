// Finds puzzles for every level and grades them with the app's own solver.
// Run: npx vite-node scripts/build-puzzles.ts <seconds> <output folder>
// It adds to what the folder already holds, so it can be run again for more.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/config/difficulty';
import { grade } from '../src/game/grade';
import { SKILLS } from '../src/game/solver';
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
/** Puzzles by level and then by the hardest skill they take. */
const found = Object.fromEntries(
  LEVELS.map(level => [level, new Map(SKILLS.map(s => [s, new Set<string>()]))])
);
const size = (level: string) =>
  [...found[level].values()].reduce((n, set) => n + set.size, 0);
function add(stored: string): string {
  const is = grade(readPuzzle(stored).puzzle);
  if (!is) return 'none';
  const set = found[is.level].get(is.hardest)!;
  // Rare skills keep coming in after the common ones have filled the level
  if (set.size < PER_LEVEL) set.add(stored);
  return is.hardest;
}
/** Takes turns between the skills, so a level has a fair share of each. */
function mix(level: string): string[] {
  const sets = [...found[level].values()].map(set => [...set]);
  return Array.from({ length: PER_LEVEL }, (_, n) =>
    sets.flatMap(set => set.slice(n, n + 1))
  )
    .flat()
    .slice(0, PER_LEVEL);
}
// What is there already is graded again, in case the rules have changed
for (const level of LEVELS)
  if (existsSync(file(level)))
    JSON.parse(readFileSync(file(level), 'utf8')).forEach(add);

/** The skills that should each get a share of their level. */
const SHARED = {
  expert: ['nakedPair', 'hiddenPair', 'nakedTriple', 'hiddenTriple'],
  master: ['xWing', 'skyscraper', 'xyWing'],
  grandmaster: ['xyzWing', 'swordfish'],
} as const;
const done = () =>
  LEVELS.every(level => size(level) >= PER_LEVEL) &&
  Object.entries(SHARED).every(([level, skills]) =>
    skills.every(
      s => found[level].get(s)!.size >= Math.ceil(PER_LEVEL / skills.length)
    )
  );

const end = Date.now() + seconds * 1000;
let tried = 0;
const rates: Record<string, number> = {};
while (Date.now() < end && !done()) {
  const solution = fullGrid();
  // Easy levels keep more numbers; the others go down as far as they can
  const clues = [
    ...(size('beginner') < PER_LEVEL
      ? [40 + Math.floor(Math.random() * 5)]
      : []),
    ...(size('intermediate') < PER_LEVEL
      ? [30 + Math.floor(Math.random() * 5)]
      : []),
    17,
  ];
  for (const n of clues) {
    tried++;
    const hardest = add(encode(dig(solution, n), solution));
    rates[hardest] = (rates[hardest] ?? 0) + 1;
  }
}
for (const level of LEVELS) {
  const puzzles = mix(level);
  writeFileSync(file(level), JSON.stringify(puzzles) + '\n');
  console.log(
    level,
    puzzles.length,
    [...found[level]].map(([s, set]) => `${s} ${set.size}`).join(', ')
  );
}
console.log(tried, 'tried', JSON.stringify(rates));
