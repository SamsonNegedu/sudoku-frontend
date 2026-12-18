/**
 * The logo: a Z of board tiles, 60 units wide, with the middle row cut by its
 * stroke. The app draws it, and scripts/build-icons.ts makes every icon from it.
 */
export const LOGO_TILES = [0, 42].flatMap(y =>
  [0, 21, 42].map(x => ({ x, y }))
);
export const LOGO_STROKE = 'M28.5 22.5H58.5L31.5 37.5H1.5Z';
export const LOGO_REST = ['M1.5 22.5H18.5L1.5 32Z', 'M58.5 37.5H41.5L58.5 28Z'];
