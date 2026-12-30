/**
 * What the desktop shell and the tools look for on the page is there to be found (2026-12-30). They know the page's parts by marks it sets (`[data-…]`).
 * The new opening took one away (`data-veil`), and the packed game's check waited for it for ever: on every platform "the title never appeared", with the
 * menu standing on the screen. Only the long release build could say so; this says it in the everyday check.
 */

import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (files: readonly string[]): string => files.map((f) => readFileSync(f, 'utf8')).join('\n');
const kebab = (name: string): string => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
/** The marks that `code` puts on a part of the page: by `dataset`, by `setAttribute`, or in markup it writes. */
const setBy = (code: string): string[] => [
  ...[...code.matchAll(/dataset\.(\w+)\s*(?:\?\?)?=(?!=)/g)].map(([, name]) => kebab(name!)),
  ...[...code.matchAll(/setAttribute\(\s*['"`]data-([\w-]+)/g)].map(([, name]) => name!),
  ...[...code.matchAll(/<\w+[^>]*?\sdata-([\w-]+)/g)].map(([, name]) => name!),
];

const tools = globSync(['desktop/**/*.{js,cjs}', 'tools/**/*.{js,mjs}']);
const set = new Set(setBy(read([...globSync('src/**/*.ts'), 'index.html', ...tools]))); // (a tool may look for a mark of its own)

describe('the marks on the page that the shell and the tools look for', () => {
  it('are found where there are any', () => {
    expect(tools.length).toBeGreaterThan(20);
    expect(set).toContain('title-new-game');
  });

  it('are all still set by the game', () => {
    const gone = tools.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/\[data-([\w-]+)/g)].filter(([, mark]) => !set.has(mark!)).map(([, mark]) => `${file} looks for data-${mark}`));
    expect([...new Set(gone)]).toEqual([]);
  });
});
