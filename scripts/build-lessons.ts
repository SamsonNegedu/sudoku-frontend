// Finds the lesson boards: moments from the app's own puzzles at which the
// skill is the easiest next step. Boards that still teach their skill are kept.
// Run: npx vite-node scripts/build-lessons.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { related } from '../src/game/board';
import { LESSONS } from '../src/game/lessons';
import { optionsOf, readPuzzle } from '../src/game/puzzle';
import type { Skill } from '../src/game/solver';
import { nextStep, solveBySkill } from '../src/game/solver';

const PER_LESSON = 4;
/** Few enough open squares to stay calm, but not nearly solved. */
const CALM = 24;

interface Moment {
  stored: string;
  from: string;
  skill: Skill;
  open: number;
  /** How many digits earlier steps had crossed out. */
  crossed: number;
}

/** Every moment on the way through a puzzle. */
function moments(from: string): Moment[] {
  const read = readPuzzle(from);
  const { solution } = read;
  const values = [...read.puzzle];
  let options = optionsOf(read);
  return (solveBySkill(read.puzzle) ?? []).map(step => {
    const crossed = optionsOf({ puzzle: values, solution }).map((all, i) =>
      all.filter(d => !options[i].includes(d))
    );
    const moment = {
      stored: [
        solution.map((v, i) => (values[i] ? v : 'abcdefghi'[v - 1])).join(''),
        ...crossed.flatMap((out, i) =>
          out.length ? `${i}:${out.join('')}` : []
        ),
      ].join(' '),
      from,
      skill: step.skill,
      open: values.filter(v => !v).length,
      crossed: crossed.flat().length,
    };
    options = options.map((all, i) =>
      all.filter(
        d =>
          !step.removes.some(r => r.cell === i && r.digit === d) &&
          !(
            step.place &&
            (i === step.place.cell ||
              (d === step.place.digit && related(i, step.place.cell)))
          )
      )
    );
    if (step.place) values[step.place.cell] = step.place.digit;
    return moment;
  });
}

const all = ['expert', 'master', 'grandmaster']
  .flatMap(
    level =>
      JSON.parse(
        readFileSync(`src/game/puzzles/${level}.json`, 'utf8')
      ) as string[]
  )
  .flatMap(moments)
  .filter(m => m.open >= CALM)
  // The less has happened before, the easier it is to follow
  .sort((a, b) => a.crossed - b.crossed || a.open - b.open);

const kept: Record<string, string[]> = JSON.parse(
  readFileSync('src/data/lessons.json', 'utf8')
);
const used = new Set<string>();
const lessons = Object.fromEntries(
  LESSONS.map(({ id, skills }) => {
    const boards = (kept[id] ?? []).filter(stored => {
      const step = nextStep(optionsOf(readPuzzle(stored)));
      return step && skills.includes(step.skill);
    });
    while (boards.length < PER_LESSON) {
      const skill = skills[boards.length % skills.length];
      const next = all.find(m => m.skill === skill && !used.has(m.from));
      if (!next) throw new Error(`No board for ${skill}`);
      used.add(next.from);
      boards.push(next.stored);
      console.log(skill, `${next.open} open, ${next.crossed} crossed out`);
    }
    return [id, boards];
  })
);
writeFileSync('src/data/lessons.json', JSON.stringify(lessons, null, 2) + '\n');
console.log(Object.keys(lessons).length, 'lessons');
