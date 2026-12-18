import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../i18n';
import save from '../../game/__tests__/save-before-rebuild.json';
import { place } from '../../game/board';
import { loadGame, readBoard } from '../../game/save';
import { GamePage } from '../../pages/GamePage';
import { useGameStore } from '../../stores/gameStore';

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
    fireEvent.click(button('Pause'));
    expect(cells().every(c => c.textContent === '')).toBe(true);
    fireEvent.click(screen.getAllByRole('button', { name: 'Resume' })[0]);
    expect(button('Pause')).toBeTruthy();
    expect(cells()[0].textContent).toBe('8');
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
