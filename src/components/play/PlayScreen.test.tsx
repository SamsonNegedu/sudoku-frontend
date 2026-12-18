import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import '../../i18n';
import save from '../../game/__tests__/save-before-rebuild.json';
import { loadGame } from '../../game/save';
import { GamePage } from '../../pages/GamePage';
import { useGameStore } from '../../stores/gameStore';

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

  it('AC-10: pausing hides the digits, and the same button resumes', () => {
    fireEvent.click(button('Pause'));
    expect(cells().every(c => c.textContent === '')).toBe(true);
    fireEvent.click(screen.getAllByRole('button', { name: 'Resume' })[0]);
    expect(button('Pause')).toBeTruthy();
    expect(cells()[0].textContent).toBe('8');
  });

  it('AC-16: a hint shows where, then why, and only then the digit', () => {
    fireEvent.pointerDown(cells()[5]); // the mistake in this save
    fireEvent.click(button('Erase it'));
    const before = empty();
    fireEvent.click(button('Hint'));
    fireEvent.click(button('Why?'));
    expect(empty()).toBe(before);
    fireEvent.click(button('Place it'));
    expect(empty()).toBe(before - 1);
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
