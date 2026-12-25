import { describe, expect, it } from 'vitest';
import { createHeldPicture, HELD } from '../src/render/heldPicture';

describe('the picture held behind a menu (2026-12-25)', () => {
  it('draws every frame while the world runs', () => {
    const p = createHeldPicture();
    for (let i = 0; i < 100; i++) expect(p.holds(false, 'a', i * 16)).toBe(false);
  });

  it('draws a few frames as the world stops, then none', () => {
    const p = createHeldPicture();
    p.holds(false, 'a', 0);
    const drawn = Array.from({ length: 200 }, (_, i) => p.holds(true, 'a', 16 * (i + 1))).filter((held) => !held).length;
    expect(drawn).toBe(HELD.frames);
  });

  it('draws again while a change settles in, and holds once more', () => {
    const p = createHeldPicture();
    p.holds(false, 'a', 0);
    for (let t = 16; t < 400; t += 16) p.holds(true, 'a', t);
    expect(p.holds(true, 'b', 400)).toBe(false);
    expect(p.holds(true, 'b', 400 + HELD.settleMs - 1)).toBe(false);
    expect(p.holds(true, 'b', 400 + HELD.settleMs)).toBe(true);
  });

  it('draws afresh each time a menu opens', () => {
    const p = createHeldPicture();
    p.holds(false, 'a', 0);
    for (let t = 16; t < 400; t += 16) p.holds(true, 'a', t);
    expect(p.holds(true, 'a', 400)).toBe(true);
    expect(p.holds(false, 'a', 416)).toBe(false);
    expect(p.holds(true, 'a', 432)).toBe(false);
  });
});
