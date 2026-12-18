import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../i18n';
import { useAnalyticsStore } from '../stores/analyticsStore';
import type { GameAnalytics, UserAnalytics } from '../types/analytics';
import { AnalyticsPage } from './AnalyticsPage';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, ...rest }: ComponentProps<'a'> & { to: string }) => (
    <a href={to} {...rest} />
  ),
}));

const show = (levels: string[]) => {
  const gamesPlayed = levels.map(
    (difficulty, n) =>
      ({
        gameId: `${n}`,
        difficulty,
        completed: true,
        duration: 60_000,
        accuracy: 100,
        startTime: new Date(),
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
});
