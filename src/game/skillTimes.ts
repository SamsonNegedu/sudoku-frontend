import type { SkillStop } from './takeaway';
import { LESSONS } from './lessons';

/** Only the latest games count, so the advice changes as the player improves. */
const GAMES = 10;
/** One or two stops say nothing about a usual time. */
const ENOUGH = 3;
/** One long stop is chance. */
const OFTEN = 2;

export interface SkillTime {
  lesson: (typeof LESSONS)[number];
  /** The usual time to the next digit, if there were enough stops to tell. */
  usual: number | null;
  stops: number;
  long: number;
}

/** How the player does with each skill they met, easiest first. */
export function skillTimes(games: { skills?: SkillStop[] }[]): SkillTime[] {
  const stops = games
    .flatMap(g => (g.skills ? [g.skills] : []))
    .slice(-GAMES)
    .flat();
  return LESSONS.flatMap(lesson => {
    const mine = stops.filter(s => s.lesson === lesson.id);
    if (!mine.length) return [];
    const times = mine
      .filter(s => !s.hinted)
      .map(s => s.ms)
      .sort((a, b) => a - b);
    return {
      lesson,
      usual: times.length < ENOUGH ? null : times[Math.floor(times.length / 2)],
      stops: mine.length,
      long: mine.filter(s => s.long).length,
    };
  });
}

/** The skill at which the largest share of stops was long, if any stands out. */
export const toPractise = (times: SkillTime[]): SkillTime | undefined =>
  times
    .filter(t => t.long >= OFTEN)
    .sort((a, b) => b.long / b.stops - a.long / a.stops)[0];
