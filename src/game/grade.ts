import type { Difficulty } from '../types';
import type { Skill } from './solver';
import { SKILLS, solveBySkill } from './solver';

const LEVEL: Record<
  Exclude<Skill, 'hiddenSingle' | 'nakedSingle'>,
  Difficulty
> = {
  pointing: 'advanced',
  boxLine: 'advanced',
  nakedPair: 'expert',
  hiddenPair: 'expert',
  nakedTriple: 'expert',
  hiddenTriple: 'expert',
  xWing: 'master',
  skyscraper: 'master',
  xyWing: 'master',
  xyzWing: 'grandmaster',
  swordfish: 'grandmaster',
};

/**
 * The level a puzzle belongs to, and the hardest skill it takes. Skills are
 * tried easiest first, so a hard one is used only where no easier one works.
 * Null if it needs more than our skills, or fits no level well.
 */
export function grade(
  puzzle: number[]
): { level: Difficulty; hardest: Skill } | null {
  const steps = solveBySkill(puzzle);
  if (!steps) return null;
  const hardest = SKILLS[Math.max(...steps.map(s => SKILLS.indexOf(s.skill)))];
  if (hardest !== 'hiddenSingle' && hardest !== 'nakedSingle')
    return { level: LEVEL[hardest], hardest };

  const clues = puzzle.filter(Boolean).length;
  // Boxes are the easiest to scan, so a first puzzle never needs a row or column
  if (steps.every(s => s.unit === 'box'))
    return clues >= 38 ? { level: 'beginner', hardest } : null;
  return clues >= 28 && clues <= 36 ? { level: 'intermediate', hardest } : null;
}
