import { describe, expect, it } from 'vitest';
import type { Board } from '../board';
import { CELLS, candidates, isSolved } from '../board';
import { countSolutions } from '../puzzle';
import { requestPuzzle } from '../requestPuzzle';
import type { Hint } from '../solver';
import { applyHint, findHint } from '../solver';

const digits = (s: string) => [...s].map(Number);

/** Puzzles that need the skill at some point on the way. */
const EXAMPLES: [string, string, string][] = [
  [
    'hiddenSingle',
    '005104070081052040040769180024600790030000400506908012058000020007003000400597800',
    '695184273781352649243769185124635798839271456576948312358416927917823564462597831',
  ],
  [
    'nakedSingle',
    '000000250021080000500900000004210006000074000000000030310005900000000720900000004',
    '789436251421587693563921847834219576256374189197658432312745968648193725975862314',
  ],
  [
    'pointing',
    '010000004000000089096108200000000000951006000000700360000005000407200800020000040',
    '718932654342567189596148237673814592951326478284759361139485726467293815825671943',
  ],
  [
    'boxLine',
    '000000250021080000500900000004210006000074000000000030310005900000000720900000004',
    '789436251421587693563921847834219576256374189197658432312745968648193725975862314',
  ],
  [
    'nakedPair',
    '000000237000508100000006800100000070500094000080000009032080000000300000007200001',
    '658419237729538164341726895196852473573194628284673519432981756815367942967245381',
  ],
  [
    'hiddenPair',
    '000000250021080000500900000004210006000074000000000030310005900000000720900000004',
    '789436251421587693563921847834219576256374189197658432312745968648193725975862314',
  ],
  [
    'xWing',
    '100000569492056108056109240009640801064010000218035604040500016905061402621000005',
    '187423569492756138356189247539647821764218953218935674843592716975361482621874395',
  ],
  [
    'xyWing',
    '509000060700040005000090030070001300000000800600375000000800000008000604040002090',
    '539718462761243985824596731975481326413629857682375149196854273258937614347162598',
  ],
  [
    'nakedTriple',
    '000090257000000000700600408051806009600000700040000000000329080500000000003005060',
    '364198257829547631715632498251876349638914725947253816176329584582461973493785162',
  ],
  [
    'hiddenTriple',
    '010200050007300010000000020050006900000570003034100000000001600800000207600084000',
    '316249758287365419495817326158436972962578143734192865573921684841653297629784531',
  ],
  [
    'skyscraper',
    '040000700002000000100008300060530008405000000000870509030900000004300200906700030',
    '648293715352617984197458362769534128485129673213876549831962457574381296926745831',
  ],
  [
    'xyzWing',
    '000700405400003000310000008070510000209006000100400900000090500086000040000800007',
    '892761435465983712317245698678519324249376851153428976721694583586137249934852167',
  ],
  [
    'swordfish',
    '000002560260000037100079200019005000500000000800003100090000006030021090000080000',
    '987432561264518937153679248319845672542167389876293154791354826638721495425986713',
  ],
  [
    'none',
    '092000400000080010300000090600000000000300001103028000020004503006007200000800007',
    '892761435465983712317245698678519324249376851153428976721694583586137249934852167',
  ],
];

/** Follows every hint to the end, checking each against the solution. */
function follow(puzzle: number[], solution: number[], notes?: number[][]) {
  let b: Board = { values: puzzle, notes: notes ?? CELLS.map(() => []) };
  const seen: { hint: Hint; before: Board; after: Board }[] = [];
  while (!isSolved(b, solution)) {
    const hint = findHint(b, solution)!;
    if (hint.place) expect(hint.place.digit).toBe(solution[hint.place.cell]);
    else expect(hint.removes.length).toBeGreaterThan(0);
    for (const { cell, digit } of hint.removes)
      expect(solution[cell]).not.toBe(digit);
    const after = applyHint(b, hint);
    expect(after).not.toEqual(b);
    seen.push({ hint, before: b, after });
    expect(seen.length).toBeLessThan(400);
    b = after;
  }
  expect(findHint(b, solution)).toBeNull();
  return seen;
}

describe('solver', () => {
  it.each(EXAMPLES)('AC-1, AC-3: finds %s', (skill, puzzle, solution) => {
    expect(countSolutions(digits(puzzle))).toBe(1);
    const { hint, before } = follow(digits(puzzle), digits(solution)).find(
      s => (s.hint.skill ?? 'none') === skill
    )!;
    // Each crossed-out digit is proven wrong without using the solver
    for (const { cell, digit } of hint.removes)
      expect(
        countSolutions(before.values.map((v, i) => (i === cell ? digit : v)))
      ).toBe(0);
  });

  it.each([
    'beginner',
    'intermediate',
    'advanced',
    'expert',
    'master',
    'grandmaster',
  ] as const)('AC-2: never contradicts a %s puzzle', async level => {
    for (let n = 0; n < 15; n++) {
      const { puzzle, solution } = await requestPuzzle(level);
      follow(puzzle, solution);
    }
  });

  it('AC-2: missing and wrong notes never mislead it', () => {
    for (const [, puzzle, solution] of EXAMPLES) {
      const notes = CELLS.map(i =>
        puzzle[i] !== '0' ? [] : i % 3 ? [((i * 7) % 9) + 1] : []
      );
      follow(digits(puzzle), digits(solution), notes);
    }
  });

  it('AC-7: squares without notes get their possible digits first', () => {
    const [, puzzle, solution] = EXAMPLES[2];
    const { hint, before, after } = follow(
      digits(puzzle),
      digits(solution)
    ).find(s => s.hint.removes.length)!;
    const { cell } = hint.removes[0];
    const out = hint.removes.filter(r => r.cell === cell).map(r => r.digit);
    expect(before.notes[cell]).toEqual([]);
    expect(after.notes[cell]).toEqual(
      candidates(before, cell).filter(d => !out.includes(d))
    );
    expect(after.values).toEqual(before.values);
  });
});
