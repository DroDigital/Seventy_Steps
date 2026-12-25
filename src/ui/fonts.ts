/**
 * The interface's typefaces (round 74, asked for; 2026-12-23: new ones, the old still to be chosen in Settings › Accessibility):
 * Vollkorn for what is read in the menus and on the HUD, IM Fell English for what is print in the world (a note, a tome, the great words,
 * the map's names) and, chosen, for all of it, EB Garamond likewise; Seventy Titling, the game's own engraved capitals cut from a Fell
 * type, for titles; Seventy Signs, the game's own marks (tools/fonts). Their licences and credits are in public/fonts. They are loaded
 * before the game's module (boot.ts), so a canvas card, which draws once and is never repainted, is never set in the fallback. One that
 * does not arrive leaves the system stack behind it in `hudKit` (which also sets what the fonts have no glyph for).
 */

import { SIGN_RANGE } from './signs';

export interface FontFile {
  family: string;
  file: string; // under public/fonts
  style: 'normal' | 'italic';
  weight?: string; // 400, if none
  range?: string; // the characters this face is used for (CSS unicode-range); all it has, if none
}

export const FONT_FILES: readonly FontFile[] = [
  { family: 'Vollkorn', file: 'Vollkorn-Regular.woff2', style: 'normal' },
  { family: 'Vollkorn', file: 'Vollkorn-Italic.woff2', style: 'italic' },
  { family: 'Vollkorn', file: 'Vollkorn-SemiBold.woff2', style: 'normal', weight: '600' },
  { family: 'Seventy Titling', file: 'SeventyTitling-Regular.woff2', style: 'normal', range: 'U+0020-0024, U+0026-002F, U+003A-024F, U+2013-2014, U+2018-201E, U+2026' }, // (its figures are oldstyle: a number in a title is the text face's)
  { family: 'Seventy Signs', file: 'SeventySigns-Regular.woff2', style: 'normal', range: SIGN_RANGE },
  { family: 'IM Fell English', file: 'IMFellEnglish-Regular.woff2', style: 'normal' },
  { family: 'IM Fell English', file: 'IMFellEnglish-Italic.woff2', style: 'italic' },
  { family: 'EB Garamond', file: 'EBGaramond-Regular.woff2', style: 'normal' },
  { family: 'EB Garamond', file: 'EBGaramond-Italic.woff2', style: 'italic' },
  // IM Fell English has oldstyle figures only, so "100" read "ıoo" and "0" an "o" on the HUD, whose root asks for lining, tabular
  // figures it could not give. Its digits and percent sign are taken from EB Garamond (already shipped; lining by default, with tnum):
  // `Fell Figures` stands first in `DEFAULT_SERIF` for those characters alone, and IM Fell English sets the rest.
  { family: 'Fell Figures', file: 'EBGaramond-Regular.woff2', style: 'normal', range: 'U+0025, U+0030-0039' },
  { family: 'Fell Figures', file: 'EBGaramond-Italic.woff2', style: 'italic', range: 'U+0025, U+0030-0039' },
  { family: 'Special Elite', file: 'SpecialElite-Regular.woff2', style: 'normal' },
];

const GIVE_UP = 4000; // ms: a slow disk or a blocked file never holds the title back for longer

/** Never rejects: the fonts that load are added to the page, the rest are left to the stack's fallbacks. */
export async function loadFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const loads = FONT_FILES.map(async (f) => {
    try {
      const face = new FontFace(f.family, `url(${import.meta.env.BASE_URL}fonts/${f.file}) format('woff2')`, { style: f.style, weight: f.weight ?? '400', ...(f.range && { unicodeRange: f.range }) });
      document.fonts.add(await face.load());
    } catch (error) {
      console.warn(`font ${f.file} did not load; the system face stands in`, error);
    }
  });
  await Promise.race([Promise.all(loads), new Promise<void>((done) => setTimeout(done, GIVE_UP))]);
}
