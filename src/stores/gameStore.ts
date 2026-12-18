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
import type { Thought } from '../game/takeaway';
import { skillStops } from '../game/takeaway';
import { useAnalyticsStore } from './analyticsStore';

export interface OpenHint {
  data: Hint;
  /** First where to look, then why. */
  step: 1 | 2;
  byKey: boolean;
}

interface GameStore {
  currentGame: GameState | null;
  /** The unfinished game a new one replaced, until the first move in the new one. */
  replacedGame: GameState | null;
  screen: 'home' | 'play';
  /** A puzzle made ahead, so the start screen can show it and Play is instant. */
  nextPuzzle: (Puzzle & { level: Difficulty }) | null;
  isGeneratingPuzzle: boolean;
  generationFailed: boolean;
  /** Kept here, not in the screen, so a visit to its lesson leaves it open. */
  openHint: OpenHint | null;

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
  showHint: (hint: OpenHint | null) => void;
}

/** The names used in saved statistics. */
const TECHNIQUE: Record<Skill, string> = {
  hiddenSingle: 'hidden_single',
  nakedSingle: 'naked_single',
  pointing: 'pointing-pairs',
  boxLine: 'pointing-pairs',
  nakedPair: 'naked_pair',
  hiddenPair: 'hidden_pair',
  nakedTriple: 'naked_triple',
  hiddenTriple: 'hidden_triple',
  xWing: 'x_wing',
  skyscraper: 'skyscraper',
  xyWing: 'xy_wing',
  xyzWing: 'xyz_wing',
  swordfish: 'swordfish',
};

/** Notes how long the player thought. Games from before this was kept have no start to count from. */
const think = (
  game: GameState,
  kind?: 'hinted' | 'crossed'
): Thought[] | undefined =>
  game.actedAt === undefined
    ? game.thoughts
    : [
        ...(game.thoughts ?? []),
        {
          at: game.past?.length ?? 0,
          ms: elapsed(game) - game.actedAt,
          ...(kind && { [kind]: true }),
        },
      ];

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
            // Stops from before a step that was taken back no longer lead anywhere
            thoughts: game.thoughts?.filter(
              s => from === 'future' || s.at < game.past!.length
            ),
            actedAt: elapsed(game),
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
        openHint: null,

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
              openHint: null,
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
          set({
            currentGame: replacedGame,
            replacedGame: null,
            openHint: null,
          });
          get().resumeGame();
        },

        openGame: () => {
          set({ screen: 'play' });
          get().resumeGame();
        },

        openHome: () => {
          get().pauseGame();
          set({ screen: 'home', openHint: null });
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
          // Only possibilities taken away, and none of them the answer
          const crossed = change.every(
            c =>
              !c.value &&
              !next.values[c.i] &&
              next.notes[c.i].length < c.notes.length &&
              next.notes[c.i].every(d => c.notes.includes(d)) &&
              next.notes[c.i].includes(solution[c.i])
          );
          const solved = isSolved(next, solution);
          const updated: GameState = {
            ...writeBoard(game, next),
            isCompleted: solved,
            mistakes: game.mistakes + (wrong ? 1 : 0),
            attempts: game.attempts + (placed ? 1 : 0),
            past: [...(game.past ?? []), change],
            future: [],
            thoughts:
              hinted || wrong || !(placed || crossed)
                ? game.thoughts
                : think(game, crossed ? 'crossed' : undefined),
            actedAt: elapsed(game),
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
          if (solved)
            analytics.recordGameCompletion(
              true,
              elapsed(updated),
              skillStops(updated)
            );
        },

        undo: () => step('past'),
        redo: () => step('future'),

        showHint: openHint => set({ openHint }),

        recordHint: hint => {
          const game = get().currentGame;
          if (!game) return;
          set({
            currentGame: {
              ...game,
              hintsUsed: game.hintsUsed + 1,
              thoughts: think(game, 'hinted'),
            },
          });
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
