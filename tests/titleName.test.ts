/**
 * Where the title's name stands (ui/titleScreen.ts `nameAt`; 2026-12-28, asked for: "Lower the logo slightly, as its current placement appears
 * disproportionate"): lower than it stood, in the room over the menu, nearer to the menu than to the window's edge, and never into either.
 */
import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => { // (the menus listen from the moment they are read)
  const none = (): void => undefined;
  Object.assign(globalThis, { addEventListener: none, removeEventListener: none });
});
import { nameAt } from '../src/ui/titleScreen';

/** Windows as they were measured (CSS pixels over the menu's scale): the menu's top, half the name's height, and where the name's middle stood before. */
const SEEN = [
  { at: '1280x720, no save', menu: 414, half: 67, was: 198 },
  { at: '1280x720, a save', menu: 351, half: 67, was: 166 },
  { at: '1280x800, a save', menu: 403, half: 67, was: 193 },
  { at: '1024x768, a save', menu: 382, half: 67, was: 182 },
  { at: '960x540, no save', menu: 295, half: 67, was: 139 },
  { at: '960x540, a save', menu: 232, half: 67, was: 107 },
] as const;

describe('the name over the menu', () => {
  it.each(SEEN)('is lower than it was, and one thing with the menu: $at', ({ menu, half, was }) => {
    const middle = nameAt(menu, half);
    expect(middle).toBeGreaterThan(was + 0.02 * menu);
    const [above, between] = [middle - half, menu - (middle + half)];
    expect(between).toBeGreaterThanOrEqual(14);
    expect(above).toBeGreaterThan(0);
    if (between > 14) expect(above).toBeGreaterThan(between);
  });

  it('keeps clear of the menu first where there is little room, and of the window\'s edge where there is none', () => {
    expect(nameAt(180, 66)).toBe(100); // fourteen pixels over the menu
    expect(nameAt(120, 66)).toBe(74); // (the name is drawn smaller there: `settle`)
    for (let menu = 60; menu < 700; menu += 7) for (const half of [30, 50, 67]) expect(nameAt(menu, half) - half).toBeGreaterThanOrEqual(8);
  });

  it('moves evenly as the menu\'s height changes from page to page', () => {
    for (let menu = 80; menu < 700; menu++) expect(Math.abs(nameAt(menu + 1, 67) - nameAt(menu, 67))).toBeLessThanOrEqual(1);
  });
});
