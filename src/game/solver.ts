// Solves the way a person does: the easiest skill that works, one step at a time.
import type { Board, UnitName } from './board';
import { CELLS, DIGITS, UNITS, candidates, place, related } from './board';

/** Easiest first. The order is the order in which they are tried. */
export type Skill =
  | 'hiddenSingle'
  | 'nakedSingle'
  | 'pointing'
  | 'boxLine'
  | 'nakedPair'
  | 'hiddenPair'
  | 'xWing'
  | 'xyWing'
  | 'swordfish';

interface Note {
  cell: number;
  digit: number;
}
export interface Step {
  skill: Skill;
  /** Where to look. */
  area: number[];
  /** The row, column or box it is about. For fish: the lines that hold the digit. */
  unit?: UnitName;
  /** The squares that show it, and the digits that matter in them. */
  cells: number[];
  digits: number[];
  /** Either a digit to place, or possibilities to cross out. */
  place?: Note;
  removes: Note[];
}
export interface Hint extends Omit<Step, 'skill'> {
  /** Null when none of the skills opens this board. */
  skill: Skill | null;
  /** Possible digits to show in the squares the hint is about. */
  options: Map<number, number[]>;
}

/** The digits still possible in each square. */
type Options = number[][];

const LINES = UNITS.filter(u => u.name !== 'box');
const BOXES = UNITS.filter(u => u.name === 'box');

const pairs = <T>(list: T[]) =>
  list.flatMap((a, n) => list.slice(n + 1).map(b => [a, b] as const));

const removals = (options: Options, cells: number[], digits: number[]) =>
  cells.flatMap(cell =>
    digits
      .filter(digit => options[cell].includes(digit))
      .map(digit => ({ cell, digit }))
  );
const without = (cells: number[], not: number[]) =>
  cells.filter(i => !not.includes(i));
const same = (a: number[], b: number[]) =>
  a.length === b.length && a.every((x, n) => x === b[n]);

type Finder = (options: Options) => Generator<Step>;

const hiddenSingle: Finder = function* (options) {
  for (const { name, cells } of UNITS)
    for (const digit of DIGITS) {
      const spots = cells.filter(i => options[i].includes(digit));
      if (spots.length === 1)
        yield {
          skill: 'hiddenSingle',
          area: cells,
          unit: name,
          cells: spots,
          digits: [digit],
          place: { cell: spots[0], digit },
          removes: [],
        };
    }
};

const nakedSingle: Finder = function* (options) {
  for (const cell of CELLS)
    if (options[cell].length === 1)
      yield {
        skill: 'nakedSingle',
        area: CELLS.filter(i => related(i, cell)),
        cells: [cell],
        digits: options[cell],
        place: { cell, digit: options[cell][0] },
        removes: [],
      };
};

/** A digit that one unit can only hold where it crosses another leaves the rest of the other. */
const crossing = (skill: 'pointing' | 'boxLine'): Finder =>
  function* (options) {
    const [from, to] = skill === 'pointing' ? [BOXES, LINES] : [LINES, BOXES];
    for (const a of from)
      for (const digit of DIGITS) {
        const spots = a.cells.filter(i => options[i].includes(digit));
        if (spots.length < 2) continue;
        for (const b of to)
          if (spots.every(i => b.cells.includes(i)))
            yield {
              skill,
              area: a.cells,
              unit: skill === 'pointing' ? b.name : a.name,
              cells: spots,
              digits: [digit],
              removes: removals(options, without(b.cells, spots), [digit]),
            };
      }
  };

const nakedPair: Finder = function* (options) {
  for (const { name, cells } of UNITS)
    for (const two of pairs(cells.filter(i => options[i].length === 2)))
      if (same(options[two[0]], options[two[1]]))
        yield {
          skill: 'nakedPair',
          area: cells,
          unit: name,
          cells: [...two],
          digits: options[two[0]],
          removes: removals(options, without(cells, [...two]), options[two[0]]),
        };
};

const hiddenPair: Finder = function* (options) {
  for (const { name, cells } of UNITS) {
    const spots = (d: number) => cells.filter(i => options[i].includes(d));
    for (const two of pairs(DIGITS.filter(d => spots(d).length === 2)))
      if (same(spots(two[0]), spots(two[1])))
        yield {
          skill: 'hiddenPair',
          area: cells,
          unit: name,
          cells: spots(two[0]),
          digits: [...two],
          removes: removals(
            options,
            spots(two[0]),
            DIGITS.filter(d => !two.includes(d))
          ),
        };
  }
};

/** Two (X-Wing) or three (Swordfish) lines whose digit fits only in as many crossing lines. */
const fish = (skill: 'xWing' | 'swordfish', size: 2 | 3): Finder =>
  function* (options) {
    for (const name of ['row', 'column'] as const) {
      const lines = LINES.filter(u => u.name === name);
      const crossings = LINES.filter(u => u.name !== name);
      for (const digit of DIGITS) {
        const open = lines
          .map(u => ({
            cells: u.cells,
            at: [...u.cells.keys()].filter(n =>
              options[u.cells[n]].includes(digit)
            ),
          }))
          .filter(l => l.at.length > 1 && l.at.length <= size);
        const groups =
          size === 2
            ? pairs(open)
            : pairs(open).flatMap(([a, b]) =>
                open.slice(open.indexOf(b) + 1).map(c => [a, b, c])
              );
        for (const group of groups) {
          const across = [...new Set(group.flatMap(l => l.at))];
          if (across.length !== size) continue;
          const area = group.flatMap(l => l.cells);
          yield {
            skill,
            area,
            unit: name,
            cells: area.filter(i => options[i].includes(digit)),
            digits: [digit],
            removes: removals(
              options,
              without(
                across.flatMap(n => crossings[n].cells),
                area
              ),
              [digit]
            ),
          };
        }
      }
    }
  };

const xyWing: Finder = function* (options) {
  const two = CELLS.filter(i => options[i].length === 2);
  for (const pivot of two) {
    const wings = two.filter(
      i =>
        i !== pivot &&
        related(i, pivot) &&
        options[i].filter(d => options[pivot].includes(d)).length === 1
    );
    for (const [a, b] of pairs(wings)) {
      const shared = options[a].filter(d => options[b].includes(d));
      if (shared.length !== 1 || options[pivot].includes(shared[0])) continue;
      const cells = [pivot, a, b];
      yield {
        skill: 'xyWing',
        area: cells,
        cells,
        digits: shared,
        removes: removals(
          options,
          CELLS.filter(
            i => !cells.includes(i) && related(i, a) && related(i, b)
          ),
          shared
        ),
      };
    }
  }
};

const FINDERS: [Skill, Finder][] = [
  ['hiddenSingle', hiddenSingle],
  ['nakedSingle', nakedSingle],
  ['pointing', crossing('pointing')],
  ['boxLine', crossing('boxLine')],
  ['nakedPair', nakedPair],
  ['hiddenPair', hiddenPair],
  ['xWing', fish('xWing', 2)],
  ['xyWing', xyWing],
  ['swordfish', fish('swordfish', 3)],
];

/** The easiest step that gets anywhere, or null if no skill does. */
export function nextStep(options: Options, not: Skill[] = []): Step | null {
  for (const [skill, find] of FINDERS) {
    if (not.includes(skill)) continue;
    for (const step of find(options))
      if (step.place || step.removes.length) return step;
  }
  return null;
}

/**
 * Every step from the first to the last, or null if the skills are not enough.
 * Leave skills out to learn whether a puzzle needs them.
 */
export function solveBySkill(
  puzzle: number[],
  not: Skill[] = []
): Step[] | null {
  const b: Board = { values: puzzle, notes: [] };
  const options = CELLS.map(i => candidates(b, i));
  let left = puzzle.filter(v => !v).length;
  const steps: Step[] = [];
  while (left) {
    const step = nextStep(options, not);
    if (!step) return null;
    steps.push(step);
    for (const { cell, digit } of step.removes)
      options[cell] = options[cell].filter(d => d !== digit);
    if (step.place) {
      const { cell, digit } = step.place;
      left--;
      for (const i of CELLS)
        if (i === cell) options[i] = [];
        else if (options[i].includes(digit) && related(i, cell))
          options[i] = options[i].filter(d => d !== digit);
    }
  }
  return steps;
}

/**
 * The easiest step the player has not taken yet. Expects a board with no mistakes.
 *
 * It reasons from the digits only, since notes can be missing or wrong. Notes
 * just tell which crossings-out are already done, so those are not shown again.
 */
export function findHint(b: Board, solution: number[]): Hint | null {
  const open = CELLS.filter(i => !b.values[i]);
  if (!open.length) return null;
  const options = CELLS.map(i => candidates(b, i));
  const done = ({ cell, digit }: Note) =>
    b.notes[cell].length > 0 && !b.notes[cell].includes(digit);
  const show = (cells: number[]) =>
    new Map(cells.map(i => [i, options[i]] as const));

  let skipped = false;
  for (let step = nextStep(options); step; step = nextStep(options)) {
    if (step.place)
      // Only the notes show why, once earlier steps have crossed some out
      return { ...step, options: show(skipped ? step.area : []) };
    const removes = step.removes.filter(r => !done(r));
    if (removes.length) {
      const cells = [...step.cells, ...removes.map(r => r.cell)];
      return { ...step, removes, options: show(cells) };
    }
    skipped = true;
    for (const { cell, digit } of step.removes)
      options[cell] = options[cell].filter(d => d !== digit);
  }

  const cell = open.reduce((a, i) =>
    options[i].length < options[a].length ? i : a
  );
  return {
    skill: null,
    area: CELLS.filter(i => related(i, cell)),
    cells: [cell],
    digits: [],
    place: { cell, digit: solution[cell] },
    removes: [],
    options: new Map(),
  };
}

/** Does what the hint says: places its digit, or crosses out its possibilities. */
export function applyHint(b: Board, hint: Hint): Board {
  if (hint.place) return place(b, hint.place.cell, hint.place.digit);
  return {
    ...b,
    notes: b.notes.map((n, i) => {
      const out = hint.removes.filter(r => r.cell === i).map(r => r.digit);
      if (!out.length) return n;
      return (n.length ? n : candidates(b, i)).filter(d => !out.includes(d));
    }),
  };
}
