import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('src/styles/app.css', 'utf8');

/** The table colour of a theme in app.css. */
const table = (selector: string) =>
  css.slice(css.indexOf(selector)).match(/--bg: (#\w+)/)![1];

describe('colour before the app has loaded', () => {
  it.each(['ocean', 'plum', 'lagoon'])('is that of the %s table', name => {
    const theme = name === 'ocean' ? '' : `[data-theme='${name}']`;
    const light = table(`.dk${theme},`);
    const dark = table(`.dk[data-dark='true']${theme},`);
    expect(html).toContain(`${name}: ['${light}', '${dark}']`);
  });
});
