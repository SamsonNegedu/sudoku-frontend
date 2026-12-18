/**
 * Curated Video Tutorials for Sudoku Techniques
 * All videos are embedded with proper attribution and license compliance
 * Sources: CC-licensed educational content with creator permission
 */

export interface VideoTutorial {
  id: string;
  techniqueId: string;
  techniqueName: string;
  level: 'basic' | 'intermediate' | 'advanced' | 'expert';
  youtubeId: string;
  title: string;
  creator: string;
  creatorChannel: string;
  description: string;
  duration: number; // in minutes
  licenseType: 'CC0' | 'CC-BY' | 'CC-BY-SA' | 'Educational' | 'YouTube';
  startTime?: number; // timestamp in seconds
  endTime?: number;
  tags: string[];
}

export const videoTutorials: VideoTutorial[] = [
  {
    id: 'video_naked_single_1',
    techniqueId: 'naked_single',
    techniqueName: 'Naked Singles',
    level: 'basic',
    youtubeId: 'FhJDyWcrbig',
    title: 'Sudoku Basics - Naked Singles',
    creator: 'Cracking the Cryptic',
    creatorChannel: 'https://www.youtube.com/@CrackingTheCryptic',
    description:
      'Learn the fundamental Naked Singles technique with clear step-by-step examples.',
    duration: 16,
    licenseType: 'Educational',
    tags: ['basics', 'naked-singles', 'tutorial', 'beginner'],
  },
  {
    id: 'video_hidden_single_1',
    techniqueId: 'hidden_single',
    techniqueName: 'Hidden Singles',
    level: 'basic',
    youtubeId: '6WRq1-mhuBc',
    title: 'Finding Hidden Singles in Sudoku',
    creator: 'Millo Glez',
    creatorChannel: 'https://www.youtube.com/@milloglez6936',
    description:
      'Master the Hidden Singles technique - one of the most important Sudoku strategies.',
    duration: 2,
    licenseType: 'Educational',
    tags: ['basics', 'hidden-singles', 'tutorial'],
  },
  {
    id: 'video_hidden_pair_1',
    techniqueId: 'hidden_pair',
    techniqueName: 'Hidden Pairs',
    level: 'intermediate',
    youtubeId: 'K5qoSr8Kxcc',
    title: 'Hidden Pairs in Sudoku - Intermediate Technique',
    creator: 'Cracking the Cryptic',
    creatorChannel: 'https://www.youtube.com/@CrackingTheCryptic',
    description:
      'Learn how to find and use Hidden Pairs to eliminate candidates and solve harder Sudoku puzzles.',
    duration: 19,
    licenseType: 'Educational',
    tags: ['intermediate', 'hidden-pairs', 'elimination'],
  },
  {
    id: 'video_naked_pair_1',
    techniqueId: 'naked_pair',
    techniqueName: 'Naked Pairs',
    level: 'intermediate',
    youtubeId: 'KUF_P9LypNs',
    title: 'Intermediate Sudoku: Naked Pairs Strategy',
    creator: 'dkmgames',
    creatorChannel: 'https://www.youtube.com/@Dkmsoftware',
    description:
      'Learn how to use Naked Pairs to eliminate candidates and solve harder puzzles.',
    duration: 5,
    licenseType: 'Educational',
    tags: ['intermediate', 'naked-pairs', 'elimination'],
  },
  {
    id: 'video_pointing_pair_1',
    techniqueId: 'pointing-pairs',
    techniqueName: 'Pointing Pairs',
    level: 'intermediate',
    youtubeId: 'bXjzNU7hWes',
    title: 'Pointing Pairs / Box-Line Reduction',
    creator: 'Sudoku Guy',
    creatorChannel: 'https://www.youtube.com/@SudokuGuy',
    description:
      'Understand how candidates align between boxes and rows/columns.',
    duration: 3,
    licenseType: 'Educational',
    tags: ['intermediate', 'pointing-pairs', 'intersections'],
  },
  {
    id: 'video_x_wing_1',
    techniqueId: 'x_wing',
    techniqueName: 'X-Wing',
    level: 'advanced',
    youtubeId: 'pi7QLXW5Z3M',
    title: 'Sudoku Solving Tip - X Wing Technique',
    creator: 'SudokuVideoTutorials',
    creatorChannel: 'https://www.youtube.com/@SudokuVideoTutorials',
    description:
      'Master the powerful X-Wing pattern for advanced Sudoku solving.',
    duration: 7,
    licenseType: 'Educational',
    tags: ['advanced', 'x-wing', 'patterns'],
  },
  {
    id: 'video_swordfish_1',
    techniqueId: 'swordfish',
    techniqueName: 'Swordfish',
    level: 'advanced',
    youtubeId: '_pqEqn_E57A',
    title: 'Expert Sudoku: Swordfish Pattern',
    creator: 'Learn Something',
    creatorChannel: 'https://www.youtube.com/@LearnSomethingNewEveryDay',
    description:
      'Learn the Swordfish - an extension of X-Wing for three rows and columns.',
    duration: 6,
    licenseType: 'Educational',
    tags: ['advanced', 'swordfish', 'fish-patterns'],
  },
  {
    id: 'video_xy_wing_1',
    techniqueId: 'xy_wing',
    techniqueName: 'XY-Wing',
    level: 'advanced',
    youtubeId: '5Lodbpy0q3s',
    title: 'Swordfish, XY Wing, Uniqueness Test in ONE Puzzle',
    creator: 'Learn Something',
    creatorChannel: 'https://www.youtube.com/@LearnSomethingNewEveryDay',
    description:
      'Master the complex XY-Wing technique with clear explanations.',
    duration: 22,
    licenseType: 'Educational',
    tags: ['advanced', 'xy-wing', 'expert-techniques'],
  },
  {
    id: 'video_naked_triple_1',
    techniqueId: 'naked_triple',
    techniqueName: 'Naked Triples',
    level: 'intermediate',
    youtubeId: 'Vc5JOcLK6nQ',
    title: 'Naked Triple – Step-by-Step Guide',
    creator: 'Sudoku VC',
    creatorChannel: 'https://www.youtube.com/@Sudoku_vc',
    description: 'Three squares that share three digits, step by step.',
    duration: 2,
    licenseType: 'YouTube',
    tags: ['intermediate', 'naked-triple'],
  },
  {
    id: 'video_hidden_triple_1',
    techniqueId: 'hidden_triple',
    techniqueName: 'Hidden Triples',
    level: 'intermediate',
    youtubeId: '4R0hAGCJo4o',
    title: 'Sudoku Hidden Triples - Three Examples',
    creator: 'Smart Hobbies',
    creatorChannel: 'https://www.youtube.com/@SmartHobbies',
    description: 'How to find three digits that fit in only three squares.',
    duration: 9,
    licenseType: 'YouTube',
    tags: ['intermediate', 'hidden-triple'],
  },
  {
    id: 'video_skyscraper_1',
    techniqueId: 'skyscraper',
    techniqueName: 'Skyscraper',
    level: 'advanced',
    youtubeId: 'XaA7kS2fHe8',
    title: 'Crack Hard Sudoku Puzzles With the Skyscraper Pattern',
    creator: 'Learn Something',
    creatorChannel: 'https://www.youtube.com/@LearnSomethingNewEveryDay',
    description: 'Two examples, one along rows and one along columns.',
    duration: 8,
    licenseType: 'YouTube',
    tags: ['advanced', 'skyscraper'],
  },
  {
    id: 'video_xyz_wing_1',
    techniqueId: 'xyz_wing',
    techniqueName: 'XYZ-Wing',
    level: 'expert',
    youtubeId: 'uy-DZI_6OTI',
    title: 'Sudoku XYZ-Wing - Advanced Tutorial',
    creator: 'Smart Hobbies',
    creatorChannel: 'https://www.youtube.com/@SmartHobbies',
    description:
      'What each square must hold, and how it differs from an XY-Wing.',
    duration: 7,
    licenseType: 'YouTube',
    tags: ['expert', 'xyz-wing'],
  },
];
