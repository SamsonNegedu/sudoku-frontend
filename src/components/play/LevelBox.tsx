/** A single sudoku box, the mark of every level tile. A space is an empty square. */
export function LevelBox({ digits }: { digits: string }) {
  return (
    <i aria-hidden="true">
      {[...digits.padEnd(9)].map((d, n) => (
        <u key={n}>{d}</u>
      ))}
    </i>
  );
}
