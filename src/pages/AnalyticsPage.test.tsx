import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../i18n';
import type { SkillStop } from '../game/takeaway';
import { useAnalyticsStore } from '../stores/analyticsStore';
import type { GameAnalytics, UserAnalytics } from '../types/analytics';
import { AnalyticsPage } from './AnalyticsPage';

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    params,
    ...rest
  }: ComponentProps<'a'> & { to: string; params?: { skill: string } }) => (
    <a href={to.replace('$skill', params?.skill ?? '')} {...rest} />
  ),
}));

const show = (levels: string[], skills?: SkillStop[]) => {
  const gamesPlayed = levels.map(
    (difficulty, n) =>
      ({
        gameId: `${n}`,
        difficulty,
        completed: true,
        duration: 60_000,
        accuracy: 100,
        startTime: new Date(),
        skills,
      }) as GameAnalytics
  );
  useAnalyticsStore.setState({
    userAnalytics: {
      gamesPlayed,
      overallStats: { averageTimePerGame: 60_000 },
    } as unknown as UserAnalytics,
  });
  const { container } = render(<AnalyticsPage />);
  return [...container.querySelectorAll<HTMLElement>('.dk-mini > span')]
    .filter(s => s.dataset.level)
    .map(s => s.dataset.level);
};

describe('statistics', () => {
  it('AC-21: shows an empty board and a way to play before the first game', () => {
    expect(show([])).toEqual([]);
    expect(screen.getByRole('link', { name: /Play/ })).toBeTruthy();
  });

  it('AC-21: every solved puzzle fills a square in its level colour', () => {
    expect(show(['beginner', 'expert'])).toEqual(['1', '4']);
  });

  it('AC-21: keeps a full board until the next puzzle starts a new one', () => {
    expect(show(Array(81).fill('master'))).toHaveLength(81);
    expect(show(Array(82).fill('master'))).toHaveLength(1);
  });

  it('coach AC-30, AC-31: lists the skills met and suggests a lesson', () => {
    const long = { lesson: 'nakedPair', ms: 80_000, long: true as const };
    show(['expert'], [long, long, { lesson: 'nakedPair', ms: 20_000 }]);
    expect(
      screen.getByRole('link', { name: 'Open lesson' }).getAttribute('href')
    ).toBe('/learn/nakedPair');
    const row = screen.getByRole('link', { name: /^Naked pair/ });
    expect(row.textContent).toMatch(/1:20.*Long stops: 2/);
  });

  it('coach AC-32: older games without timing say how to fill it', () => {
    show(['expert']);
    expect(screen.getByText(/Solve a puzzle to see which skills/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Open lesson' })).toBeNull();
  });
});
