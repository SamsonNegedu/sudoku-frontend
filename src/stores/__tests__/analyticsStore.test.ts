import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useAnalyticsStore } from '../analyticsStore';

const START = new Date('2026-01-01T12:00:00Z');
const GAME_DURATION_MS = 60_000;
const initialState = useAnalyticsStore.getState();

describe('Analytics Store', () => {
  const store = useAnalyticsStore;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
    localStorage.clear();
    store.setState(initialState, true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('initializeUser', () => {
    it('should initialize a new user with default analytics', () => {
      const { initializeUser } = store.getState();

      initializeUser();

      const state = store.getState();
      // After initialization, userId should be set
      expect(state.userAnalytics!.userId).not.toBe('');
      expect(state.userAnalytics!.gamesPlayed).toEqual([]);
      expect(state.userAnalytics!.overallStats.totalGames).toBe(0);
    });
  });

  describe('startGameRecording', () => {
    it('should start recording a new game', () => {
      const { initializeUser, startGameRecording } = store.getState();

      initializeUser();
      startGameRecording('test-game-id', 'intermediate');

      const state = store.getState();
      expect(state.isRecording).toBe(true);
      expect(state.currentGameAnalytics).toBeDefined();
      expect(state.currentGameAnalytics?.gameId).toBe('test-game-id');
      expect(state.currentGameAnalytics?.difficulty).toBe('intermediate');
    });

    it('should not start recording if already recording same game', () => {
      const { initializeUser, startGameRecording } = store.getState();

      initializeUser();
      startGameRecording('test-game-id', 'intermediate');

      const firstState = store.getState();
      const firstStartTime = firstState.currentGameAnalytics?.startTime;

      // Try to start recording the same game again
      startGameRecording('test-game-id', 'intermediate');

      const secondState = store.getState();
      expect(secondState.currentGameAnalytics?.startTime).toBe(firstStartTime);
    });
  });

  describe('switching games', () => {
    it('keeps recording the new game after abandoning the previous one', () => {
      const { startGameRecording } = store.getState();

      startGameRecording('first-game', 'beginner');
      startGameRecording('second-game', 'beginner');
      vi.runAllTimers();

      const state = store.getState();
      expect(state.isRecording).toBe(true);
      expect(state.currentGameAnalytics?.gameId).toBe('second-game');
      expect(state.userAnalytics!.gamesPlayed).toMatchObject([
        { gameId: 'first-game', completed: false },
      ]);
    });
  });

  describe('recordGameCompletion', () => {
    it('should record game completion successfully', () => {
      const {
        initializeUser,
        startGameRecording,
        recordCellSelection,
        recordGameCompletion,
      } = store.getState();

      initializeUser();
      startGameRecording('test-game-id', 'intermediate');

      recordCellSelection({ row: 0, col: 0 }, 5, true, false);
      recordGameCompletion(true);

      const finalState = store.getState();
      expect(finalState.isRecording).toBe(false);
      expect(finalState.currentGameAnalytics).toBeNull();
      expect(finalState.userAnalytics!.gamesPlayed).toHaveLength(1);
      expect(finalState.userAnalytics!.overallStats.totalGames).toBe(1);
      expect(finalState.userAnalytics!.overallStats.completedGames).toBe(1);
    });

    it('should not record completion if not recording', () => {
      const { initializeUser, recordGameCompletion } = store.getState();

      initializeUser();
      recordGameCompletion(true);

      const state = store.getState();
      expect(state.userAnalytics!.gamesPlayed).toHaveLength(0);
    });

    it('should not record completion twice for same game', () => {
      const { initializeUser, startGameRecording, recordGameCompletion } =
        store.getState();

      initializeUser();
      startGameRecording('test-game-id', 'intermediate');

      recordGameCompletion(true);

      // Try to record completion again
      recordGameCompletion(true);

      const secondState = store.getState();
      expect(secondState.userAnalytics!.gamesPlayed).toHaveLength(1);
    });
  });

  describe('recordCellSelection', () => {
    it('should record cell selections during active recording', () => {
      const { initializeUser, startGameRecording, recordCellSelection } =
        store.getState();

      initializeUser();
      startGameRecording('test-game-id', 'intermediate');

      recordCellSelection({ row: 0, col: 0 }, 5, true, false);

      const state = store.getState();
      expect(state.currentGameAnalytics?.moves).toHaveLength(1);
      expect(state.currentGameAnalytics?.moves[0]).toMatchObject({
        row: 0,
        col: 0,
        value: 5,
        isCorrect: true,
      });
    });

    it('should not record cell selections when not recording', () => {
      const { initializeUser, recordCellSelection } = store.getState();

      initializeUser();
      recordCellSelection({ row: 0, col: 0 }, 5, true, false);

      const state = store.getState();
      expect(state.currentGameAnalytics).toBeNull();
    });
  });

  describe('calculateOverallStats', () => {
    it('should calculate correct overall statistics', () => {
      const {
        initializeUser,
        startGameRecording,
        recordGameCompletion,
        recordCellSelection,
      } = store.getState();

      initializeUser();

      // Simulate completing a game
      startGameRecording('game-1', 'beginner');
      recordCellSelection({ row: 0, col: 0 }, 5, true, false);
      recordCellSelection({ row: 0, col: 1 }, 3, true, false);
      vi.advanceTimersByTime(GAME_DURATION_MS);
      recordGameCompletion(true);

      // Simulate completing another game
      startGameRecording('game-2', 'intermediate');
      recordCellSelection({ row: 1, col: 0 }, 7, true, false);
      recordCellSelection({ row: 1, col: 1 }, 2, false, false); // incorrect move
      vi.advanceTimersByTime(GAME_DURATION_MS);
      recordGameCompletion(true);

      const state = store.getState();
      expect(state.userAnalytics!.overallStats.totalGames).toBe(2);
      expect(state.userAnalytics!.overallStats.completedGames).toBe(2);
      expect(state.userAnalytics!.overallStats.averageAccuracy).toBe(75);
      expect(state.userAnalytics!.overallStats.averageTimePerGame).toBe(
        GAME_DURATION_MS
      );
    });
  });

  describe('edge cases', () => {
    it('should handle completing incomplete game', () => {
      const { initializeUser, startGameRecording, recordGameCompletion } =
        store.getState();

      initializeUser();
      startGameRecording('test-game-id', 'intermediate');

      // Complete game as incomplete
      recordGameCompletion(false);

      const state = store.getState();
      expect(state.userAnalytics!.gamesPlayed).toHaveLength(1);
      expect(state.userAnalytics!.gamesPlayed[0].completed).toBe(false);
      expect(state.userAnalytics!.overallStats.totalGames).toBe(1);
      expect(state.userAnalytics!.overallStats.completedGames).toBe(0);
    });

    it('should handle games with no moves', () => {
      const { initializeUser, startGameRecording, recordGameCompletion } =
        store.getState();

      initializeUser();
      startGameRecording('test-game-id', 'intermediate');
      recordGameCompletion(true);

      const state = store.getState();
      expect(state.userAnalytics!.gamesPlayed).toHaveLength(1);
      expect(state.userAnalytics!.gamesPlayed[0].accuracy).toBe(0);
    });
  });
});
