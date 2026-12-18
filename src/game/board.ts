// The rules of play. Pure functions: a board and an action in, a new board out.
export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const CELLS = Array.from({ length: 81 }, (_, i) => i);

/** Cells are numbered 0 to 80, left to right and top to bottom. 0 is an empty value. */
export interface Board {
  values: number[];
  notes: number[][];
}

export const row = (i: number) => Math.floor(i / 9);
export const col = (i: number) => i % 9;
export const box = (i: number) =>
  Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);
/** The digits of one finished sudoku, for the board of solved puzzles. */
export const finishedDigit = (i: number) =>
  ((row(i) * 3 + Math.floor(row(i) / 3) + col(i)) % 9) + 1;
export const related = (a: number, b: number) =>
  row(a) === row(b) || col(a) === col(b) || box(a) === box(b);

export type UnitName = 'box' | 'row' | 'column';
const units = (name: UnitName, of: (i: number) => number) =>
  DIGITS.map(n => ({ name, cells: CELLS.filter(i => of(i) === n - 1) }));
export const UNITS = [
  ...units('box', box),
  ...units('row', row),
  ...units('column', col),
];

/** Placing the digit a cell already holds clears it. */
export function place(b: Board, cell: number, digit: number): Board {
  const value = b.values[cell] === digit ? 0 : digit;
  return {
    values: b.values.map((v, i) => (i === cell ? value : v)),
    notes: b.notes.map((n, i) =>
      i === cell
        ? []
        : value && related(i, cell) && n.includes(digit)
          ? n.filter(x => x !== digit)
          : n
    ),
  };
}

/** Adds the note to every empty cell given, or removes it if they all have it. */
export function note(b: Board, cells: number[], digit: number): Board {
  const open = cells.filter(i => !b.values[i]);
  if (!open.length) return b;
  const remove = open.every(i => b.notes[i].includes(digit));
  return {
    ...b,
    notes: b.notes.map((n, i) => {
      if (!open.includes(i)) return n;
      if (remove) return n.filter(x => x !== digit);
      return n.includes(digit) ? n : [...n, digit].sort((x, y) => x - y);
    }),
  };
}

export function erase(b: Board, cells: number[]): Board {
  const filled = cells.filter(i => b.values[i] || b.notes[i].length);
  if (!filled.length) return b;
  return {
    values: b.values.map((v, i) => (filled.includes(i) ? 0 : v)),
    notes: b.notes.map((n, i) => (filled.includes(i) ? [] : n)),
  };
}

export const candidates = (b: Board, cell: number) =>
  b.values[cell]
    ? []
    : DIGITS.filter(
        d => !CELLS.some(i => b.values[i] === d && related(i, cell))
      );

export const fillNotes = (b: Board): Board => ({
  ...b,
  notes: CELLS.map(i => candidates(b, i)),
});

export const isWrong = (b: Board, solution: number[], i: number) =>
  b.values[i] !== 0 && b.values[i] !== solution[i];

export const isSolved = (b: Board, solution: number[]) =>
  b.values.every((v, i) => v === solution[i]);

/** Cells of every row, column and box that this change completed. */
export const completedCells = (
  before: Board,
  after: Board,
  solution: number[]
) =>
  UNITS.filter(({ cells }) => {
    const done = (b: Board) => cells.every(i => b.values[i] === solution[i]);
    return done(after) && !done(before);
  }).flatMap(u => u.cells);
