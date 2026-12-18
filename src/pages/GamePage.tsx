import { HomeScreen } from '../components/play/HomeScreen';
import { PlayScreen } from '../components/play/PlayScreen';
import { useGameStore } from '../stores/gameStore';

export function GamePage() {
  const game = useGameStore(s => s.currentGame);
  const screen = useGameStore(s => s.screen);
  return screen === 'play' && game ? (
    <PlayScreen key={game.id} game={game} />
  ) : (
    <HomeScreen />
  );
}
