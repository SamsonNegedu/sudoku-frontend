import { describe, expect, it } from 'vitest';
import { skillTimes, toPractise } from '../skillTimes';
import type { SkillStop } from '../takeaway';

const stop = (lesson: string, seconds: number, long?: true): SkillStop => ({
  lesson,
  ms: seconds * 1000,
  ...(long && { long }),
});

describe('skill times', () => {
  it('AC-30: gives the usual time per skill, easiest first', () => {
    const times = skillTimes([
      { skills: [stop('nakedPair', 40), stop('hiddenSingle', 5)] },
      { skills: [stop('hiddenSingle', 90, true), stop('hiddenSingle', 7)] },
      {},
    ]);
    expect(times.map(t => [t.lesson.id, t.usual, t.stops, t.long])).toEqual([
      ['hiddenSingle', 7_000, 3, 1],
      ['nakedPair', null, 1, 0],
    ]);
  });

  it('AC-30: looks at the last 10 games with timing', () => {
    const games = [
      { skills: [stop('xWing', 200, true), stop('xWing', 200, true)] },
      ...Array(10).fill({ skills: [stop('hiddenSingle', 5)] }),
      {},
    ];
    expect(skillTimes(games).map(t => t.lesson.id)).toEqual(['hiddenSingle']);
  });

  it('AC-31: suggests the skill with the largest share of long stops, from two on', () => {
    const often = [
      ...Array(20).fill(stop('hiddenSingle', 5)),
      ...Array(3).fill(stop('hiddenSingle', 60, true)),
    ];
    const pairs = [stop('nakedPair', 80, true), stop('nakedPair', 20)];
    const pick = (skills: SkillStop[]) =>
      toPractise(skillTimes([{ skills }]))?.lesson.id;
    expect(pick([...often, ...pairs])).toBe('hiddenSingle');
    expect(pick([...often, ...pairs, stop('nakedPair', 70, true)])).toBe(
      'nakedPair'
    );
    expect(pick(pairs)).toBeUndefined();
  });
});
