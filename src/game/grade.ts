import type { Difficulty } from '../types';
import type { Skill } from './solver';
import { solveBySkill } from './solver';

const filled = (puzzle: number[]) => puzzle.filter(Boolean).length;

/**
 * The level a puzzle belongs to, by the hardest skills it cannot be solved without.
 * Null if it needs more than our skills, or fits no level well.
 */
export function levelOf(puzzle: number[]): Difficulty | null {
  const steps = solveBySkill(puzzle);
  if (!steps) return null;
  // Skills are tried easiest first, so a harder one is used only when needed
  const needs = (...skills: Skill[]) =>
    steps.some(s => skills.includes(s.skill));

  if (needs('swordfish')) return 'grandmaster';
  if (needs('xWing', 'xyWing'))
    // Which wing was used can be chance, so check that neither does it alone
    return solveBySkill(puzzle, ['xWing', 'swordfish']) ||
      solveBySkill(puzzle, ['xyWing', 'swordfish'])
      ? 'master'
      : 'grandmaster';
  if (needs('nakedPair', 'hiddenPair')) return 'expert';
  if (needs('pointing', 'boxLine')) return 'advanced';
  const clues = filled(puzzle);
  // Boxes are the easiest to scan, so a first puzzle never needs a row or column
  if (steps.every(s => s.unit === 'box'))
    return clues >= 38 ? 'beginner' : null;
  return clues >= 28 && clues <= 36 ? 'intermediate' : null;
}
