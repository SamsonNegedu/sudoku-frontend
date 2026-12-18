import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import boards from '../data/lessons.json';
import { videoTutorials } from '../data/videoTutorials';
import { LESSONS } from '../game/lessons';
import {
  countSolutions,
  disguise,
  optionsOf,
  readPuzzle,
} from '../game/puzzle';
import { nextStep } from '../game/solver';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useGameStore } from '../stores/gameStore';
import { LearnPage, LessonPage } from './LearnPage';

let skill = '';
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: string }) => <a href="/">{children}</a>,
  useParams: () => ({ skill }),
  useSearch: () => ({}),
}));

const button = (name: string) => screen.getByRole('button', { name });

describe('learn', () => {
  it('AC-19: lists every skill with what each does', () => {
    render(<LearnPage />);
    for (const { id } of LESSONS)
      expect(screen.getByText(i18n.t(`learn.about.${id}`))).toBeTruthy();
    expect(LESSONS).toHaveLength(12);
  });

  it.each(LESSONS)('AC-22, AC-23, AC-24: boards and video of $id', lesson => {
    const stored = boards[lesson.id as keyof typeof boards];
    expect(new Set(stored).size).toBeGreaterThanOrEqual(4);
    if (lesson.video)
      expect(videoTutorials.some(v => v.id === lesson.video)).toBe(true);
    for (const text of stored)
      for (const board of [readPuzzle(text), disguise(readPuzzle(text))]) {
        expect(countSolutions(board.puzzle)).toBe(1);
        // What is crossed out already is never the answer
        board.crossed?.forEach((digits, i) =>
          expect(digits).not.toContain(board.solution[i])
        );
        expect(lesson.skills).toContain(nextStep(optionsOf(board))?.skill);
      }
  });

  it.each(LESSONS)(
    'AC-20, AC-21, AC-26: $id can be seen, tried and answered',
    ({ id }) => {
      const before = [
        useGameStore.getState().currentGame,
        useAnalyticsStore.getState().userAnalytics,
      ];
      skill = id;
      render(<LessonPage />);
      expect(document.querySelector('[data-hint="cell"]')).toBeTruthy();
      fireEvent.click(button('Try it'));
      for (let board = 0; board < 4; board++) {
        // Every wrong answer gets a reason, and one answer is right
        let wrong = 0;
        for (let n = 0; n < 81 && screen.queryByText('Show me'); n++) {
          if (id === 'nakedSingle') fireEvent.click(button(String(n + 1)));
          else fireEvent.click(screen.getAllByRole('gridcell')[n]);
          if (screen.queryByText('Show me')) {
            wrong++;
            expect(document.querySelector('.dk-say')!.textContent).not.toBe('');
          }
        }
        expect(screen.getByText("That's it!")).toBeTruthy();
        expect(wrong).toBeLessThan(81);
        fireEvent.click(button('Next board'));
      }
      fireEvent.click(button('Show me'));
      expect(button('Next board')).toBeTruthy();
      expect([
        useGameStore.getState().currentGame,
        useAnalyticsStore.getState().userAnalytics,
      ]).toEqual(before);
      cleanup();
    }
  );

  it('AC-25: every language has every text', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        typeof v === 'object' ? keys(v).map(x => `${k}.${x}`) : [k]
      );
    const of = (l: string) =>
      keys(i18n.getResourceBundle(l, 'translation')).sort();
    for (const l of ['de', 'es', 'fr', 'it']) expect(of(l)).toEqual(of('en'));
  });
});
