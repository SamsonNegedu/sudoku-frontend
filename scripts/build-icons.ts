// Makes every icon and launch screen from the logo. Needs rsvg-convert. Run:
// npx vite-node scripts/build-icons.ts
// It also prints the launch screen links for index.html.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import {
  LOGO_REST,
  LOGO_STROKE,
  LOGO_TILES,
} from '../src/components/play/logoShape';

const OCEAN = '#2a3fd0';
const NIGHT = '#10142b';

const shape = (d: string, opacity = 1) =>
  `<path d="${d}" stroke="#fff" stroke-width="3" stroke-linejoin="round" opacity="${opacity}"/>`;
const tiles = LOGO_TILES.map(
  ({ x, y }) => `<rect x="${x}" y="${y}" width="18" height="18" rx="3.5"/>`
).join('');
const FULL =
  tiles + shape(LOGO_STROKE) + LOGO_REST.map(d => shape(d, 0.35)).join('');
/** For browser tabs: no gaps between the tiles, they would only blur. */
const SMALL =
  [0, 42].map(y => `<rect y="${y}" width="60" height="18" rx="4"/>`).join('') +
  shape(LOGO_STROKE);

/** The logo on its coloured table. `size` is its share of the 96 wide picture. */
const icon = (logo: string, size: number, corner: number) => {
  const scale = (96 * size) / 60;
  const at = (96 - 96 * size) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><rect width="96" height="96" rx="${corner}" fill="${OCEAN}"/><g fill="#fff" transform="translate(${at} ${at}) scale(${scale})">${logo}</g></svg>`;
};
const png = (svg: string, width: number, file: string) =>
  execFileSync('rsvg-convert', ['-w', `${width}`, '-o', `public/${file}`], {
    input: svg,
  });

writeFileSync('public/favicon.svg', icon(SMALL, 0.7, 22) + '\n');
png(icon(SMALL, 0.7, 22), 16, 'favicon-16x16.png');
png(icon(SMALL, 0.7, 22), 32, 'favicon-32x32.png');
for (const size of [64, 192, 512])
  png(icon(FULL, 0.62, 22), size, `pwa-${size}x${size}.png`);
// These two are cut to shape by the phone, so their colour fills the corners
png(icon(FULL, 0.6, 0), 180, 'apple-touch-icon.png');
png(icon(FULL, 0.52, 0), 512, 'maskable-icon-512x512.png');

/** Width, height and pixel ratio of iPhones and iPads, held upright. */
const SCREENS = [
  [440, 956, 3],
  [430, 932, 3],
  [428, 926, 3],
  [420, 912, 3],
  [414, 896, 3],
  [414, 896, 2],
  [414, 736, 3],
  [402, 874, 3],
  [393, 852, 3],
  [390, 844, 3],
  [375, 812, 3],
  [375, 667, 2],
  [1032, 1376, 2],
  [1024, 1366, 2],
  [834, 1210, 2],
  [834, 1194, 2],
  [834, 1112, 2],
  [820, 1180, 2],
  [810, 1080, 2],
  [768, 1024, 2],
  [744, 1133, 2],
];
mkdirSync('public/splash', { recursive: true });
for (const [w, h, ratio] of SCREENS)
  for (const [scheme, colour] of [
    ['light', OCEAN],
    ['dark', NIGHT],
  ]) {
    const file = `splash/${w * ratio}x${h * ratio}-${scheme}.png`;
    const mark = Math.min(w * 0.3, 200);
    const at = `translate(${(w - mark) / 2} ${(h - mark) / 2}) scale(${
      mark / 60
    })`;
    png(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${colour}"/><g fill="#fff" transform="${at}">${FULL}</g></svg>`,
      w * ratio,
      file
    );
    console.log(
      `    <link rel="apple-touch-startup-image" media="screen and (device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait) and (prefers-color-scheme: ${scheme})" href="/${file}">`
    );
  }
