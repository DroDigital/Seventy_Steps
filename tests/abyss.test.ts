/** The title's ground (data/abyss.ts, 2026-12-28): one deep blue-black, from the desktop window's first moment to the menu, wherever it is painted. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABYSS, ABYSS_GROUND, hexOf } from '../src/data/abyss';
import { BRIGHT, DIM } from '../src/ui/menuCss';

const read = (path: string): string => readFileSync(path, 'utf8');
const plain = (css: string): string => css.replace(/\s+/g, '');
/** WCAG 2 relative luminance of a display colour. */
const luminance = (c: readonly number[]): number => {
  const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

describe('the abyss the title stands in', () => {
  it('is blue-black: blue in its middle, all but black at its edges, and never grey or violet', () => {
    for (const c of [ABYSS.heart, ABYSS.edge]) {
      const [r, g, b] = c;
      expect(b).toBeGreaterThan(g * 1.5);
      expect(g).toBeGreaterThanOrEqual(r);
    }
    expect(luminance(ABYSS.heart)).toBeLessThan(0.01);
    expect(luminance(ABYSS.edge)).toBeLessThan(0.0015);
  });

  it('lets the menu\'s words be read on the lightest of it, and those that stand back too', () => {
    const contrast = (hex: string): number => (luminance([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))) + 0.05) / (luminance(ABYSS.heart) + 0.05);
    expect(contrast(BRIGHT)).toBeGreaterThan(12);
    expect(contrast(DIM)).toBeGreaterThan(6);
  });

  it('is on the page before any script has run, and in the desktop window before there is a page', () => {
    const page = read('index.html');
    expect(plain(page)).toContain(plain(ABYSS_GROUND));
    expect(page).toContain(`<meta name="theme-color" content="${hexOf(ABYSS.edge)}" />`);
    expect(read('desktop/main.js')).toContain(`backgroundColor: '${hexOf(ABYSS.edge)}'`);
  });

  it('is the drawn water\'s own, and the crash screen\'s', () => {
    expect(read('src/render/deep/water.ts')).toMatch(/vec\(ABYSS\.edge\).*vec\(ABYSS\.heart\)/);
    for (const file of ['src/ui/deep.ts', 'src/ui/crashScreen.ts']) expect(read(file), file).toContain('${ABYSS_GROUND}');
  });
});
