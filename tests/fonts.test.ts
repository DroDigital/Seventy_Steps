import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { serveFrom } from '../desktop/serve.js';
import { FONT_FILES } from '../src/ui/fonts';
import { applySerif, canvasPeriod, canvasSerif, DEFAULT_SERIF, DISPLAY, FACES, FELL_SERIF, GARAMOND_SERIF, TYPEWRITER } from '../src/ui/hudKit';
import { SIGN_RANGE, SIGNS } from '../src/ui/signs';
import { SETTINGS } from '../src/data/tuning';

const families = [...new Set(FONT_FILES.map((f) => f.family))];
const names = (stack: string): string[] => stack.split(',').map((f) => f.trim().replace(/'/g, ''));
/** A CSS unicode-range, asked whether it holds a character. */
const holds = (range: string | undefined, ch: string): boolean => !range || range.split(',').some((part) => {
  const [from, to] = part.trim().replace('U+', '').split('-').map((n) => parseInt(n, 16));
  const code = ch.codePointAt(0)!;
  return code >= from! && code <= (to ?? from!);
});
/** The file that sets `ch` in `stack`: the first loaded face whose range holds it (what a face has no glyph for, the faces behind it set). */
const setBy = (stack: string, ch: string): string | undefined => names(stack).flatMap((n) => FONT_FILES.filter((f) => f.family === n && f.style === 'normal' && (f.weight ?? '400') === '400')).find((f) => holds(f.range, ch))?.file;

describe('the interface typefaces (round 74)', () => {
  it('ships each font as a WOFF2 file, small, with its licence and credit beside it', () => {
    const credits = readFileSync('public/fonts/CREDITS.md', 'utf8');
    for (const f of FONT_FILES) {
      const path = `public/fonts/${f.file}`;
      expect(existsSync(path), path).toBe(true);
      expect(Array.from(readFileSync(path).subarray(0, 4)), `${path} is not WOFF2`).toEqual([0x77, 0x4f, 0x46, 0x32]); // 'wOF2'
      expect(statSync(path).size, `${path} is large for a subset`).toBeLessThan(120_000);
      expect(credits, `${f.file} is not credited`).toContain(f.file);
    }
    for (const f of FONT_FILES) {
      const name = f.file.split('-')[0]; // the licence goes with the file, whatever family a face of it is registered as
      expect(existsSync(`public/fonts/OFL-${name}.txt`) || existsSync(`public/fonts/LICENSE-${name}.txt`), `${f.file} licence`).toBe(true);
    }
  });

  it('puts loaded families before the system faces in each stack, and ends in a generic one', () => {
    expect(FACES).toEqual([DEFAULT_SERIF, FELL_SERIF, GARAMOND_SERIF]);
    expect(FACES).toHaveLength(SETTINGS.font[1] + 1); // each of the setting's choices is a face
    for (const stack of [...FACES, TYPEWRITER]) {
      expect(families).toContain(names(stack)[0]);
      expect(stack).toMatch(stack === TYPEWRITER ? /,monospace$/ : /,serif$/);
    }
    expect(families).toContain(names(DISPLAY)[0]);
  });

  it('sets the menus in Vollkorn unless an older face is chosen: IM Fell English and EB Garamond are there still (2026-12-23, asked)', () => {
    expect(FACES.map((stack) => setBy(stack, 'a'))).toEqual(['Vollkorn-Regular.woff2', 'IMFellEnglish-Regular.woff2', 'EBGaramond-Regular.woff2']);
    expect(FONT_FILES.some((f) => f.family === 'Vollkorn' && f.weight === '600')).toBe(true);
  });

  it('sets figures in lining digits: from EB Garamond ahead of IM Fell English (whose figures are oldstyle), and never from the titling face', () => {
    expect(setBy(FELL_SERIF, '7')).toBe('EBGaramond-Regular.woff2');
    expect(setBy(FELL_SERIF, '%')).toBe('EBGaramond-Regular.woff2');
    for (const f of FONT_FILES.filter((x) => x.family === 'Fell Figures')) expect(f.range).toBe('U+0025, U+0030-0039');
    const titling = FONT_FILES.find((f) => f.family === 'Seventy Titling')!;
    for (const ch of '0123456789%') expect(holds(titling.range, ch), ch).toBe(false);
    for (const ch of 'AZaz&é’—…') expect(holds(titling.range, ch), ch).toBe(true);
  });

  it('draws the game\'s own marks in its own face, whichever text face is chosen, and those alone', () => {
    const signs = FONT_FILES.find((f) => f.family === 'Seventy Signs')!;
    expect(signs.range).toBe(SIGN_RANGE);
    for (const stack of FACES) {
      for (const [name, ch] of Object.entries(SIGNS)) expect(setBy(stack, ch), name).toBe(signs.file);
      for (const ch of '→★◈✦▲◇−≥✓') expect(setBy(stack, ch), ch).toBe(signs.file);
      for (const ch of 'aZ0.,·—’') expect(setBy(stack, ch), ch).not.toBe(signs.file);
    }
  });

  it('switches the canvas face along with the setting, and keeps the print of the world in a period face', () => {
    for (const [choice, stack] of FACES.entries()) {
      applySerif(choice);
      expect(canvasSerif()).toBe(stack);
      expect(canvasPeriod()).toBe(stack === GARAMOND_SERIF ? GARAMOND_SERIF : FELL_SERIF);
    }
    applySerif(0);
  });

  it('is served as a font by the desktop shell', async () => {
    const res = await serveFrom('public')(new Request('app://seventy-steps/fonts/IMFellEnglish-Regular.woff2'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('font/woff2');
  });
});
