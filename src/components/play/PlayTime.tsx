import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { clock, elapsed } from '../../game/save';
import type { GameState } from '../../types';

/** The running clock. On its own, so a tick never redraws the board. */
export function PlayTime({ game }: { game: GameState }) {
  const [, tick] = useState('');
  const running = !game.isPaused && !game.isCompleted;

  useEffect(() => {
    if (!running) return;
    // Twice a second, so no second is skipped; only a new text redraws.
    const timer = setInterval(() => tick(clock(elapsed(game))), 500);
    return () => clearInterval(timer);
  }, [game, running]);

  return (
    <span className="dk-time" role="timer">
      <Timer aria-hidden="true" />
      {clock(elapsed(game))}
    </span>
  );
}
