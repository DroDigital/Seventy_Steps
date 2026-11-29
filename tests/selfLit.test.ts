/**
 * A form whose light is its own (2026-11-29, asked: "in azathoth's fight he is barely visible and just grey/shaded"): Azathoth, thirty metres tall and
 * beyond the lantern's reach, took only the court's dim sky and, under its darkness, none; the mist greyed the rest. It now keeps most of its painted
 * colour whatever lights it, and only a share of the mist between it and the eye (data/bodyLight.ts SELF_LIT, render/shaders/sprite.ts).
 */
import { describe, expect, it } from 'vitest';
import { SELF_LIT } from '../src/data/bodyLight';
import { getEntity } from '../src/data/registry';
import { SPRITE_FRAG, SPRITE_VERT } from '../src/render/shaders/sprite';

describe('a form whose light is its own (2026-11-29)', () => {
  it('is Azathoth, and every form named is one the game has', () => {
    expect(SELF_LIT.forms).toContain('azathoth');
    for (const id of SELF_LIT.forms) expect(getEntity(id), id).toBeTruthy();
  });

  it('keeps most of its painted colour in the dark and sheds most of the mist', () => {
    expect(SELF_LIT.light).toBeGreaterThanOrEqual(0.85);
    expect(SELF_LIT.light).toBeLessThanOrEqual(1);
    expect(SELF_LIT.fog).toBeLessThanOrEqual(0.5);
    expect(SPRITE_VERT).toContain('vSelfLit = mod(floor(bits / 16.0), 2.0)'); // the sixteenth bit of the billboard's marks (creatureViews.ts)
    expect(SPRITE_FRAG).toMatch(/if \(vSelfLit > 0\.5\) light = max\(light, vec3\(0\.9\d+\)\)/);
    expect(SPRITE_FRAG).toMatch(/if \(vSelfLit > 0\.5\) fog \*= 0\.\d+/);
  });
});
