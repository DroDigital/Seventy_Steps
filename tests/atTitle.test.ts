/** The packed game's own check that it stands at its title (desktop/atTitle.js; docs/RELEASE.md): it says so when whoever sits there could choose "New game", and not before. */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { lookForTitle, wordsIn } from '../desktop/atTitle.js';

const BOX = { x: 590.4, y: 396.2, width: 98.5, height: 26.1 };
/** A page with a "New game" that is shown or not, and what is found at its middle. */
function page(o: { line?: boolean; shown?: boolean; covered?: boolean; bridge?: boolean }): void {
  const letters = {};
  const line = { checkVisibility: () => o.shown ?? true, getBoundingClientRect: () => BOX, contains: (el: unknown) => el === line || el === letters };
  vi.stubGlobal('document', { querySelector: (asked: string) => ((o.line ?? true) && asked.includes('[data-title-new-game]') ? line : null), elementFromPoint: () => (o.covered ? {} : letters) });
  vi.stubGlobal('desktop', o.bridge ? { quit: () => undefined, importAutomobileDlc: () => undefined } : undefined);
}
/** A picture of a line of the menu: letters of one lightness on a ground of another, `share` of it letters. */
const picture = (letters: number, ground: number, share = 0.12): Uint8Array => Uint8Array.from({ length: 100 * 26 * 4 }, (_, i) => (i % 4 === 3 ? 255 : (i >> 2) % 100 < share * 100 ? letters : ground));

describe('a packed game at its title', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is there once "New game" stands with nothing over it, and says where', () => {
    page({ bridge: true });
    expect(lookForTitle()).toEqual({ line: { x: 590, y: 396, width: 99, height: 27 }, bridge: true, dlcImport: true });
  });

  it('is not there while there is no such line, or it is not shown yet, or something lies over it', () => {
    for (const not of [{ line: false }, { shown: false }, { covered: true }]) {
      page(not);
      expect(lookForTitle(), JSON.stringify(not)).toEqual({ line: null, bridge: false, dlcImport: false });
    }
  });

  it('is asked in the page by its own source, which leans on nothing outside it', () => {
    page({ bridge: true });
    expect((0, eval)(`(${lookForTitle})()`).line).not.toBeNull();
  });

  it('is seen by its letters: bone on black water, and as they come', () => {
    expect(wordsIn(picture(226, 6))).toBe(true);
    expect(wordsIn(picture(226, 48))).toBe(true); // on the light under a chosen line
    expect(wordsIn(picture(130, 6))).toBe(true);
  });

  it('is not seen in a black picture, an even one, the faint water alone, or none', () => {
    for (const [name, p] of Object.entries({ black: picture(0, 0), even: picture(200, 200), water: picture(60, 6), none: new Uint8Array() })) expect(wordsIn(p), name).toBe(false);
  });
});
