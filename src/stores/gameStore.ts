import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Difficulty, GameState } from '../types';
import type { Board } from '../game/board';
import type { Hint, Skill } from '../game/solver';
import { isSolved, isWrong } from '../game/board';
import {
  applyChange,
  difference,
  elapsed,
  isUnderway,
  loadGame,
  newGame,
  readBoard,
  readGiven,
  readSolution,
  writeBoard,
} from '../game/save';
import type { Puzzle } from '../game/puzzle';
import { requestPuzzle } from '../game/requestPuzzle';
import { useAnalyticsStore } from './analyticsStore';

interface GameStore {
  currentGame: GameState | null;
  /** The unfinished game a new one replaced, until the first move in the new one. */
  replacedGame: GameState | null;
  screen: 'home' | 'play';
  /** A puzzle made ahead, so the start screen can show it and Play is instant. */
  nextPuzzle: (Puzzle & { level: Difficulty }) | null;
  isGeneratingPuzzle: boolean;
  generationFailed: boolean;

  prepareNext: (level: Difficulty) => Promise<void>;
  startNewGame: (difficulty: Difficulty) => Promise<void>;
  goBackToReplacedGame: () => void;
  openGame: () => void;
  openHome: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  /** Saves the board after one action, as one undoable step. */
  commit: (next: Board, hinted?: boolean) => void;
  undo: () => void;
  redo: () => void;
  recordHint: (hint: Hint) => void;
}

/** The names used in saved statistics and by the video lessons. */
const TECHNIQUE: Record<Skill, string> = {
  hiddenSingle: 'hidden_single',
  nakedSingle: 'naked_single',
  pointing: 'pointing-pairs',
  boxLine: 'pointing-pairs',
  nakedPair: 'naked_pair',
  hiddenPair: 'hidden_pair',
  xWing: 'x_wing',
  xyWing: 'xy_wing',
  swordfish: 'swordfish',
};

/** A game joins the statistics at its first move, so one opened by mistake never does. */
const recordGame = (game: GameState) =>
  useAnalyticsStore.getState().startGameRecording(game.id, game.difficulty);

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      const step = (from: 'past' | 'future') => {
        const game = get().currentGame;
        const change = game?.[from]?.at(-1);
        if (!game || !change || game.isCompleted) return;
        const to = from === 'past' ? 'future' : 'past';
        const before = readBoard(game);
        const after = applyChange(before, change);
        set({
          currentGame: {
            ...writeBoard(game, after),
            [from]: game[from]!.slice(0, -1),
            [to]: [...(game[to] ?? []), difference(before, after)],
          },
        });
      };

      return {
        currentGame: null,
        replacedGame: null,
        screen: 'home',
        nextPuzzle: null,
        isGeneratingPuzzle: false,
        generationFailed: false,

        prepareNext: async level => {
          if (get().nextPuzzle?.level === level) return;
          try {
            set({ nextPuzzle: { level, ...(await requestPuzzle(level)) } });
          } catch (error) {
            // Play makes one itself, and reports it if that fails too
            console.error('Failed to prepare a puzzle:', error);
          }
        },

        startNewGame: async difficulty => {
          if (get().isGeneratingPuzzle) return;
          set({ isGeneratingPuzzle: true, generationFailed: false });
          try {
            const ready = get().nextPuzzle;
            const made =
              ready?.level === difficulty
                ? ready
                : await requestPuzzle(difficulty);
            get().pauseGame();
            const { currentGame, replacedGame } = get();
            set({
              currentGame: newGame(difficulty, made),
              replacedGame: isUnderway(currentGame)
                ? currentGame
                : isUnderway(replacedGame)
                  ? replacedGame
                  : null,
              screen: 'play',
              nextPuzzle: made === ready ? null : ready,
              isGeneratingPuzzle: false,
            });
          } catch (error) {
            console.error('Failed to start new game:', error);
            set({ isGeneratingPuzzle: false, generationFailed: true });
          }
        },

        goBackToReplacedGame: () => {
          const { replacedGame } = get();
          if (!replacedGame) return;
          set({ currentGame: replacedGame, replacedGame: null });
          get().resumeGame();
        },

        openGame: () => {
          set({ screen: 'play' });
          get().resumeGame();
        },

        openHome: () => {
          get().pauseGame();
          set({ screen: 'home' });
        },

        pauseGame: () => {
          const game = get().currentGame;
          if (!game || game.isPaused || game.isCompleted) return;
          const now = new Date();
          set({
            currentGame: {
              ...game,
              isPaused: true,
              pauseStartTime: now,
              currentTime: now,
            },
          });
        },

        resumeGame: () => {
          const game = get().currentGame;
          if (!game?.isPaused) return;
          const now = new Date();
          const pausedFor = game.pauseStartTime
            ? now.getTime() - new Date(game.pauseStartTime).getTime()
            : 0;
          set({
            currentGame: {
              ...game,
              isPaused: false,
              pauseStartTime: undefined,
              totalPausedTime: (game.totalPausedTime || 0) + pausedFor,
              currentTime: now,
            },
          });
        },

        commit: (next, hinted = false) => {
          const game = get().currentGame;
          if (!game || game.isPaused || game.isCompleted) return;
          const before = readBoard(game);
          const given = readGiven(game);
          const change = difference(before, next);
          if (!change.length || change.some(c => given[c.i])) return;

          const solution = readSolution(game);
          const placed = change.find(
            c => next.values[c.i] && next.values[c.i] !== c.value
          );
          const wrong = !!placed && isWrong(next, solution, placed.i);
          const solved = isSolved(next, solution);
          const updated: GameState = {
            ...writeBoard(game, next),
            isCompleted: solved,
            mistakes: game.mistakes + (wrong ? 1 : 0),
            attempts: game.attempts + (placed ? 1 : 0),
            past: [...(game.past ?? []), change],
            future: [],
          };
          set({ currentGame: updated, replacedGame: null });

          recordGame(updated);
          const analytics = useAnalyticsStore.getState();
          if (placed)
            analytics.recordCellSelection(
              { row: Math.floor(placed.i / 9), col: placed.i % 9 },
              next.values[placed.i],
              !wrong,
              hinted
            );
          if (solved) analytics.recordGameCompletion(true, elapsed(updated));
        },

        undo: () => step('past'),
        redo: () => step('future'),

        recordHint: hint => {
          const game = get().currentGame;
          if (!game) return;
          set({ currentGame: { ...game, hintsUsed: game.hintsUsed + 1 } });
          recordGame(game);
          useAnalyticsStore
            .getState()
            .recordHint(
              'technique',
              hint.skill ? TECHNIQUE[hint.skill] : 'none'
            );
        },
      };
    },
    {
      name: 'sudoku-game-store',
      partialize: ({ currentGame, replacedGame }) => ({
        currentGame,
        replacedGame,
      }),
      merge: (stored, current) => {
        const saved = stored as Partial<GameStore> | undefined;
        return {
          ...current,
          currentGame: loadGame(saved?.currentGame),
          replacedGame: loadGame(saved?.replacedGame),
        };
      },
    }
  )
);
