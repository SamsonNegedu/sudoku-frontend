import type { CSSProperties } from 'react';
import { LEVELS } from '../../config/difficulty';
import { CELLS, col, row } from '../../game/board';
import type { Difficulty } from '../../types';

/** A finished sudoku, so a full board is a correct one. */
const digitAt = (i: number) =>
  ((row(i) * 3 + Math.floor(row(i) / 3) + col(i)) % 9) + 1;

/** One square per solved puzzle, in the colour of its level. */
export function SolvedBoard({
  levels,
  label,
}: {
  levels: Difficulty[];
  label: string;
}) {
  return (
    <div className="dk-mini" role="img" aria-label={label}>
      {CELLS.map(i => (
        <span
          key={i}
          data-level={
            i < levels.length ? LEVELS.indexOf(levels[i]) + 1 : undefined
          }
          data-next={i === levels.length}
          data-r={col(i) % 3 === 2 && col(i) < 8}
          data-b={row(i) % 3 === 2 && row(i) < 8}
          style={{ '--i': row(i) + col(i) } as CSSProperties}
        >
          <em>{digitAt(i)}</em>
        </span>
      ))}
    </div>
  );
}
