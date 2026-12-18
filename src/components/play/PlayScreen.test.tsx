import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../i18n';
import save from '../../game/__tests__/save-before-rebuild.json';
import { place } from '../../game/board';
import { loadGame, readBoard, readSolution } from '../../game/save';
import { GamePage } from '../../pages/GamePage';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySettings } from '../../stores/playSettingsStore';

vi.mock('../../game/requestPuzzle', () => ({
  requestPuzzle: async () => ({
    puzzle: [
      ...'010000004000000089096108200000000000951006000000700360000005000407200800020000040',
    ].map(Number),
    solution: [
      ...'718932654342567189596148237673814592951326478284759361139485726467293815825671943',
    ].map(Number),
  }),
}));

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    params,
    children,
  }: {
    to: string;
    params: { skill: string };
    children: string;
  }) => <a href={to.replace('$skill', params.skill)}>{children}</a>,
}));

const button = (name: string) => screen.getByRole('button', { name });
const cells = () => screen.getAllByRole('gridcell');
const empty = () =>
  cells().filter(c => c.getAttribute('aria-label')!.endsWith('empty')).length;

describe('play screen', () => {
  beforeEach(() => {
    useGameStore.setState({ currentGame: loadGame(save.state.currentGame) });
    act(() => useGameStore.getState().openGame());
    render(<GamePage />);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('AC-10: pausing hides the digits, and the same button resumes', () => {
    const marks = () =>
      cells().filter(c =>
        ['sel', 'peer', 'same', 'wrong', 'flash'].some(
          m => c.getAttribute(`data-${m}`) === 'true'
        )
      ).length;
    fireEvent.pointerDown(cells()[0]);
    const before = marks();
    expect(before).toBeGreaterThan(0);
    fireEvent.click(button('Pause'));
    expect(cells().every(c => c.textContent === '')).toBe(true);
    expect(marks()).toBe(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Resume' })[0]);
    expect(button('Pause')).toBeTruthy();
    expect(cells()[0].textContent).toBe('8');
    expect(marks()).toBe(before);
  });

  it('AC-27: the clock runs, and stands still while paused', () => {
    vi.useFakeTimers({ now: Date.now() });
    act(() => useGameStore.getState().pauseGame());
    act(() => useGameStore.getState().resumeGame());
    const time = () => screen.getByRole('timer').textContent;
    expect(time()).toBe('0:00');
    act(() => vi.advanceTimersByTime(65_000));
    expect(time()).toBe('1:05');
    fireEvent.click(button('Pause'));
    act(() => vi.advanceTimersByTime(60_000));
    expect(time()).toBe('1:05');
    fireEvent.click(screen.getAllByRole('button', { name: 'Resume' })[0]);
    act(() => vi.advanceTimersByTime(2_000));
    expect(time()).toBe('1:07');
  });

  it('AC-16: a hint shows where, then why, and only then the digit', () => {
    fireEvent.pointerDown(cells()[5]); // the mistake in this save
    fireEvent.click(button('Erase it'));
    const before = empty();
    fireEvent.click(button('Hint'));
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    fireEvent.click(button('Why?'));
    expect(empty()).toBe(before);
    fireEvent.click(button('Place it'));
    expect(empty()).toBe(before - 1);
    fireEvent.click(button('Hint'));
    fireEvent.click(button('Close'));
    expect(button('Undo')).toBeTruthy();
  });

  it('coach AC-6: a hint can cross out notes, named and in one undoable step', async () => {
    await act(() => useGameStore.getState().startNewGame('advanced'));
    const ask = () => {
      fireEvent.click(button('Hint'));
      fireEvent.click(button('Why?'));
    };
    ask();
    for (let n = 0; n < 80 && screen.queryByText('Place it'); n++) {
      fireEvent.click(button('Place it'));
      ask();
    }
    expect(screen.getByText('Pointing pair.')).toBeTruthy();
    const notes = () =>
      readBoard(useGameStore.getState().currentGame!).notes.flat().length;
    const before = notes();
    fireEvent.click(button('Cross out'));
    expect(notes()).not.toBe(before);
    fireEvent.click(button('Undo'));
    expect(notes()).toBe(before);
  });

  it('coach AC-9: a hint links to its lesson and is still open after it', async () => {
    await act(() => useGameStore.getState().startNewGame('advanced'));
    fireEvent.click(button('Hint'));
    expect(screen.queryByRole('link', { name: 'Lesson' })).toBeNull();
    fireEvent.click(button('Why?'));
    const href = screen
      .getByRole('link', { name: 'Lesson' })
      .getAttribute('href');
    expect(href).toBe('/learn/hiddenSingle');
    const { id } = useGameStore.getState().currentGame!;
    cleanup();
    act(() => useGameStore.getState().pauseGame());
    render(<GamePage />);
    expect(useGameStore.getState().currentGame).toMatchObject({
      id,
      isPaused: false,
    });
    expect(button('Place it')).toBeTruthy();
  });

  it('coach AC-10, AC-12, AC-13, AC-15: a solved game shows its longest stop, if there was one', async () => {
    for (const stop of [0, 70_000]) {
      vi.useFakeTimers({ now: Date.now() });
      await act(() => useGameStore.getState().startNewGame('beginner'));
      const game = () => useGameStore.getState().currentGame!;
      const solution = readSolution(game());
      const open = readBoard(game()).values.flatMap((v, i) => (v ? [] : [i]));
      for (const i of open) {
        act(() => vi.advanceTimersByTime(2_000 + (i === open[9] ? stop : 0)));
        act(() =>
          useGameStore
            .getState()
            .commit(place(readBoard(game()), i, solution[i]))
        );
      }
      expect(button('New game')).toBeTruthy();
      expect(!!screen.queryByText(/Your longest stop: 1:12/)).toBe(stop > 0);
      const { skills } = useAnalyticsStore
        .getState()
        .userAnalytics!.gamesPlayed.at(-1)!;
      expect(skills).toHaveLength(open.length);
      expect(skills!.filter(s => s.long)).toHaveLength(stop ? 1 : 0);
      if (!stop) continue;
      act(() => usePlaySettings.getState().change({ showTime: false }));
      expect(
        screen.getByText(/On the board at your longest stop/)
      ).toBeTruthy();
      expect(document.body.textContent).not.toMatch(/\d:\d\d/);
      act(() => usePlaySettings.getState().change({ showTime: true }));
      fireEvent.click(button('Show me'));
      expect(empty()).toBe(open.length - 9);
      expect(screen.getByRole('link', { name: 'Lesson' })).toBeTruthy();
      expect(button('New game')).toBeTruthy();
      fireEvent.click(button('Close'));
      expect(empty()).toBe(0);
    }
  });

  it('AC-28: the clock can be hidden, and the pause button stays', () => {
    act(() => usePlaySettings.getState().change({ showTime: false }));
    expect(screen.queryByRole('timer')).toBeNull();
    expect(button('Pause')).toBeTruthy();
    act(() => usePlaySettings.getState().change({ showTime: true }));
    expect(screen.getByRole('timer')).toBeTruthy();
  });

  it('coach AC-11: crossing out a possibility is a stop, writing one or losing the answer is not', async () => {
    await act(() => useGameStore.getState().startNewGame('advanced'));
    const store = () => useGameStore.getState();
    const game = () => store().currentGame!;
    const i = readBoard(game()).values.indexOf(0);
    const answer = readSolution(game())[i];
    const other = (answer % 9) + 1;
    const note = (digits: number[]) => {
      const board = readBoard(game());
      const notes = board.notes.map((n, c) => (c === i ? digits : n));
      act(() => store().commit({ ...board, notes }));
    };
    note([answer, other]);
    expect(game().thoughts).toHaveLength(0);
    note([answer]);
    expect(game().thoughts).toMatchObject([{ crossed: true }]);
    note([]);
    expect(game().thoughts).toHaveLength(1);
  });

  it('AC-18: filling all notes is offered from Advanced up', async () => {
    for (const [level, offered] of [
      ['intermediate', false],
      ['advanced', true],
    ] as const) {
      await act(() => useGameStore.getState().startNewGame(level));
      act(() =>
        useGameStore
          .getState()
          .commit(place(readBoard(useGameStore.getState().currentGame!), 0, 5))
      );
      fireEvent.click(button('Notes'));
      expect(!!screen.queryByRole('button', { name: 'Fill all notes' })).toBe(
        offered
      );
      fireEvent.click(button('Digit'));
    }
  });

  it('AC-4: each key press acts once', () => {
    fireEvent.pointerDown(cells()[6]);
    const before = empty();
    fireEvent.keyDown(window, { code: 'Digit9', key: '9' });
    expect(empty()).toBe(before - 1);
    fireEvent.keyDown(window, { code: 'KeyZ', key: 'z', ctrlKey: true });
    expect(empty()).toBe(before);
  });
});
