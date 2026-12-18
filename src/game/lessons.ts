import type { Skill } from './solver';

export interface Lesson {
  id: string;
  /** Boards of these skills are in the lesson. */
  skills: Skill[];
  /** The first level that needs it, 1 to 6. Gives the tile its colour. */
  level: number;
  /** Nine squares that picture it on its tile. */
  mark: string;
  video: string;
}

/** Easiest first. */
export const LESSONS: Lesson[] = [
  {
    id: 'hiddenSingle',
    skills: ['hiddenSingle'],
    level: 1,
    mark: '5346721 8',
    video: 'video_hidden_single_1',
  },
  {
    id: 'nakedSingle',
    skills: ['nakedSingle'],
    level: 2,
    mark: '    5',
    video: 'video_naked_single_1',
  },
  {
    id: 'pointing',
    skills: ['pointing', 'boxLine'],
    level: 3,
    mark: '   77',
    video: 'video_pointing_pair_1',
  },
  {
    id: 'nakedPair',
    skills: ['nakedPair'],
    level: 4,
    mark: '2  2',
    video: 'video_naked_pair_1',
  },
  {
    id: 'hiddenPair',
    skills: ['hiddenPair'],
    level: 4,
    mark: ' 4     4',
    video: 'video_hidden_pair_1',
  },
  {
    id: 'nakedTriple',
    skills: ['nakedTriple'],
    level: 4,
    mark: '2  2  2',
    video: 'video_naked_triple_1',
  },
  {
    id: 'hiddenTriple',
    skills: ['hiddenTriple'],
    level: 4,
    mark: ' 4  4  4',
    video: 'video_hidden_triple_1',
  },
  {
    id: 'xWing',
    skills: ['xWing'],
    level: 5,
    mark: '9 9   9 9',
    video: 'video_x_wing_1',
  },
  {
    id: 'skyscraper',
    skills: ['skyscraper'],
    level: 5,
    mark: '8     8 8',
    video: 'video_skyscraper_1',
  },
  {
    id: 'xyWing',
    skills: ['xyWing'],
    level: 5,
    mark: '1 2   3',
    video: 'video_xy_wing_1',
  },
  {
    id: 'xyzWing',
    skills: ['xyzWing'],
    level: 6,
    mark: '1 2   1 3',
    video: 'video_xyz_wing_1',
  },
  {
    id: 'swordfish',
    skills: ['swordfish'],
    level: 6,
    mark: '66 6 6 66',
    video: 'video_swordfish_1',
  },
];

export const lessonFor = (skill: Skill) =>
  LESSONS.find(l => l.skills.includes(skill))!.id;
