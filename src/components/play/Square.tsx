import type { HTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { DIGITS, box, col, row } from '../../game/board';

interface Props extends HTMLAttributes<HTMLDivElement> {
  i: number;
  value: number;
  given: boolean;
  notes: number[];
  /** Hides what is in it, while the game is paused. */
  hidden?: boolean;
  isKey?: (digit: number) => boolean;
  isOut?: (digit: number) => boolean;
}

/** One square of a board, in the game and in a lesson. */
export function Square({
  i,
  value,
  given,
  notes,
  hidden,
  isKey,
  isOut,
  ...rest
}: Props) {
  const { t } = useTranslation();
  return (
    <div
      role="gridcell"
      data-cell={i}
      data-given={given}
      data-r={col(i) % 3 === 2 && col(i) < 8}
      data-b={row(i) % 3 === 2 && row(i) < 8}
      data-deep={box(i) % 2 === 1}
      aria-label={t('play.cell', {
        row: row(i) + 1,
        column: col(i) + 1,
        value: hidden ? t('play.paused') : value || t('play.empty'),
      })}
      {...rest}
    >
      {hidden
        ? null
        : value || (
            <span className="dk-notes">
              {DIGITS.map(d => (
                <em key={d} data-same={isKey?.(d)} data-out={isOut?.(d)}>
                  {notes.includes(d) ? d : ''}
                </em>
              ))}
            </span>
          )}
    </div>
  );
}
