// Solves the way a person does: the easiest skill that works, one step at a time.
import type { Board, UnitName } from './board';
import {
  CELLS,
  DIGITS,
  UNITS,
  candidates,
  col,
  place,
  related,
  row,
} from './board';

/** Easiest first. The order is the order in which they are tried. */
export type Skill =
  | 'hiddenSingle'
  | 'nakedSingle'
  | 'pointing'
  | 'boxLine'
  | 'nakedPair'
  | 'hiddenPair'
  | 'nakedTriple'
  | 'hiddenTriple'
  | 'xWing'
  | 'skyscraper'
  | 'xyWing'
  | 'xyzWing'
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

/** Every choice of `size` items from the list. */
const groups = <T>(list: T[], size: number): T[][] =>
  size
    ? list.flatMap((x, n) =>
        groups(list.slice(n + 1), size - 1).map(rest => [x, ...rest])
      )
    : [[]];
const union = (lists: number[][]) =>
  [...new Set(lists.flat())].sort((a, b) => a - b);

const removals = (options: Options, cells: number[], digits: number[]) =>
  cells.flatMap(cell =>
    digits
      .filter(digit => options[cell].includes(digit))
      .map(digit => ({ cell, digit }))
  );
const without = (cells: number[], not: number[]) =>
  cells.filter(i => !not.includes(i));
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

/** As many squares as digits: those digits are taken for the rest of the unit. */
const naked = (skill: Skill, size: 2 | 3): Finder =>
  function* (options) {
    for (const { name, cells } of UNITS) {
      const few = cells.filter(
        i => options[i].length > 1 && options[i].length <= size
      );
      for (const group of groups(few, size)) {
        const digits = union(group.map(i => options[i]));
        if (digits.length === size)
          yield {
            skill,
            area: cells,
            unit: name,
            cells: group,
            digits,
            removes: removals(options, without(cells, group), digits),
          };
      }
    }
  };

/** As many digits as squares they fit in: nothing else can go there. */
const hidden = (skill: Skill, size: 2 | 3): Finder =>
  function* (options) {
    for (const { name, cells } of UNITS) {
      const spots = (d: number) => cells.filter(i => options[i].includes(d));
      const few = DIGITS.filter(
        d => spots(d).length > 1 && spots(d).length <= size
      );
      for (const digits of groups(few, size)) {
        const group = union(digits.map(spots));
        if (group.length === size)
          yield {
            skill,
            area: cells,
            unit: name,
            cells: group,
            digits,
            removes: removals(options, group, without(DIGITS, digits)),
          };
      }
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
        for (const group of groups(open, size)) {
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

/** Two lines that hold a digit twice and line up at one end: one of the other ends has it. */
const skyscraper: Finder = function* (options) {
  for (const name of ['row', 'column'] as const) {
    const lines = LINES.filter(u => u.name === name);
    const across = name === 'row' ? col : row;
    for (const digit of DIGITS) {
      const open = lines
        .map(u => ({
          area: u.cells,
          ends: u.cells.filter(i => options[i].includes(digit)),
        }))
        .filter(l => l.ends.length === 2);
      for (const [a, b] of groups(open, 2))
        for (const n of [0, 1])
          for (const m of [0, 1]) {
            if (across(a.ends[n]) !== across(b.ends[m])) continue;
            const [endA, endB] = [a.ends[1 - n], b.ends[1 - m]];
            const cells = [...a.ends, ...b.ends];
            yield {
              skill: 'skyscraper',
              area: [...a.area, ...b.area],
              unit: name,
              cells,
              digits: [digit],
              removes: removals(
                options,
                CELLS.filter(
                  i =>
                    !cells.includes(i) && related(i, endA) && related(i, endB)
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
    for (const [a, b] of groups(wings, 2)) {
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

/** Like an XY-Wing, but the middle square can be the digit too, so it must be seen as well. */
const xyzWing: Finder = function* (options) {
  const two = CELLS.filter(i => options[i].length === 2);
  for (const pivot of CELLS.filter(i => options[i].length === 3)) {
    const wings = two.filter(
      i =>
        related(i, pivot) && options[i].every(d => options[pivot].includes(d))
    );
    for (const [a, b] of groups(wings, 2)) {
      const shared = options[a].filter(d => options[b].includes(d));
      if (shared.length !== 1) continue;
      const cells = [pivot, a, b];
      yield {
        skill: 'xyzWing',
        area: cells,
        cells,
        digits: shared,
        removes: removals(
          options,
          CELLS.filter(
            i => !cells.includes(i) && cells.every(c => related(i, c))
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
  ['nakedPair', naked('nakedPair', 2)],
  ['hiddenPair', hidden('hiddenPair', 2)],
  ['nakedTriple', naked('nakedTriple', 3)],
  ['hiddenTriple', hidden('hiddenTriple', 3)],
  ['xWing', fish('xWing', 2)],
  ['skyscraper', skyscraper],
  ['xyWing', xyWing],
  ['xyzWing', xyzWing],
  ['swordfish', fish('swordfish', 3)],
];

/** Easiest first. */
export const SKILLS = FINDERS.map(([skill]) => skill);

/** The easiest step that gets anywhere, or null if no skill does. */
export function nextStep(options: Options): Step | null {
  for (const [, find] of FINDERS)
    for (const step of find(options))
      if (step.place || step.removes.length) return step;
  return null;
}

/**
 * Every step from the first to the last, or null if the skills are not enough.
 */
export function solveBySkill(puzzle: number[]): Step[] | null {
  const b: Board = { values: puzzle, notes: [] };
  const options = CELLS.map(i => candidates(b, i));
  let left = puzzle.filter(v => !v).length;
  const steps: Step[] = [];
  while (left) {
    const step = nextStep(options);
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
