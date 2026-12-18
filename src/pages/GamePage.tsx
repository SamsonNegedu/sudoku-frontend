import { GameBoard, GameLoadingView } from '../components/features/game'
import { CompletionAnimation } from '../components/features/completion'
import { MistakesModal } from '../components/features/mistakes'
import { useGameStore } from '../stores/gameStore'

export function GamePage() {
  const {
    currentGame,
    isGeneratingPuzzle,
    showCompletionAnimation,
    showMistakesModal,
    continueWithUnlimitedMistakes,
    restartCurrentGame,
    startNewGame,
  } = useGameStore()

  // Show welcome/loading screen if no active game
  if (!currentGame) {
    return (
      <GameLoadingView
        isGeneratingPuzzle={isGeneratingPuzzle}
        onNewGame={startNewGame}
      />
    )
  }

  // Show game board if there's an active game
  return (
    <>
      <GameBoard />

      {currentGame && (
        <CompletionAnimation
          isVisible={showCompletionAnimation}
        />
      )}

      {currentGame && (
        <MistakesModal
          isVisible={showMistakesModal}
          mistakes={currentGame.mistakes}
          maxMistakes={currentGame.maxMistakes}
          onRestart={() => restartCurrentGame()}
          onContinue={() => continueWithUnlimitedMistakes()}
        />
      )}
    </>
  )
}
