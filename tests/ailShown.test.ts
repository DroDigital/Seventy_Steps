/** What is seen of the afflictions on a body (render/ailShown.ts) and of an oil on a blade (render/bladeCoat.ts): how it comes, stands and goes (docs/AFFLICTIONS.md §2, §4). */
import { beforeEach, describe, expect, it } from 'vitest';
import { AFFLICTION_IDS } from '../src/data/afflictions';
import { AIL_EASE, BLADE_SPAN, COAT_FX, OIL_LOOK } from '../src/data/ailLook';
import { BLADE_OIL_IDS, COATING } from '../src/data/bladeOils';
import { PLAYER_MOVES } from '../src/data/moves';
import { WEAPONS } from '../src/data/weapons';
import { ailsOn, ailTarget, clearAils, fadeAils, layAils, stepAils } from '../src/render/ailShown';
import { clothAt, oilShare } from '../src/render/bladeCoat';
import { SKIN_AIL, SKIN_HEADER } from '../src/render/shaders/skinRow';
import { cure, fullOf, load } from '../src/systems/afflictions';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';

/** `seconds` of pictures, sixty of them a second, from `from`; the simulation stands. */
function watch(g: Game, from: number, seconds: number): number {
  for (let i = 1; i <= seconds * 60; i++) stepAils(g, from + i / 60);
  return from + seconds;
}

describe('an affliction on a body', () => {
  beforeEach(() => clearAils());

  it('is hinted at while its gauge fills, by how full it is, and stands whole while it holds', () => {
    const at = { load: { frost: 50 }, held: {}, times: {} } as never;
    expect(ailTarget(at, 'frost', 100)).toBeCloseTo(AIL_EASE.frost.hint / 2);
    expect(ailTarget(at, 'frost', 200), 'a longer gauge is not as full').toBeCloseTo(AIL_EASE.frost.hint / 4);
    expect(ailTarget(undefined, 'frost', 100)).toBe(0);
    for (const kind of AFFLICTION_IDS) expect(ailTarget({ load: {}, held: { [kind]: { left: 200, total: 200 } }, times: {} } as never, kind, 100), kind).toBe(1);
  });

  it('comes over it at its own pace, stands, and leaves it again with nothing kept of it', () => {
    const g = createGame();
    const e = spawnCreature(g, 'ghoul', { x: 4, z: 4, yaw: 0 })!;
    watch(g, 0, 0.1);
    expect(ailsOn(e)).toBeUndefined();
    load(g, e, g.player.id, { kind: 'frost', load: fullOf(g, e, 'frost') * 4 });
    expect(g.ecs.c.ail.get(e)!.held.frost, 'it holds').toBeDefined();
    let t = watch(g, 0.1, 0.1);
    const early = ailsOn(e)!.frost;
    expect(early, 'not all at once').toBeLessThan(0.6);
    expect(early).toBeGreaterThan(0.1);
    t = watch(g, t, 1);
    expect(ailsOn(e)!.frost).toBe(1);
    expect(ailsOn(e)!.burn).toBe(0);
    cure(g, e, 'frost');
    t = watch(g, t, 0.5);
    expect(ailsOn(e)!.frost, 'it does not vanish').toBeGreaterThan(0.3);
    watch(g, t, 3);
    expect(ailsOn(e)?.frost ?? 0).toBe(0);
  });

  it('is written into two texels of its row that nothing else has, and wiped from the row of one who is whole', () => {
    const g = createGame();
    const e = spawnCreature(g, 'ghoul', { x: 4, z: 4, yaw: 0 })!;
    load(g, e, g.player.id, { kind: 'burn', load: fullOf(g, e, 'burn') * 4 });
    watch(g, 0, 1);
    const rows = new Float32Array(SKIN_HEADER * 4 * 2).fill(7);
    layAils(e, rows, SKIN_HEADER * 4);
    const at = (SKIN_HEADER + SKIN_AIL) * 4;
    expect([...rows.subarray(at, at + 8)]).toEqual([0, 0, 1, 0, 0, 0, 0, 0]);
    expect(rows[at - 1], 'the texel before').toBe(7);
    expect(SKIN_AIL + 2, 'both within the header').toBeLessThanOrEqual(SKIN_HEADER);
    layAils(g.player.id, rows, SKIN_HEADER * 4);
    expect([...rows.subarray(at, at + 8)]).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

describe('a body that has fallen', () => {
  it('burns out and thaws as it lies, and nothing else of its row is touched', () => {
    const row = new Float32Array(SKIN_HEADER * 4).fill(0.5);
    const at = SKIN_AIL * 4;
    fadeAils(row, 0.1);
    AFFLICTION_IDS.forEach((kind, i) => expect(row[at + i], kind).toBeCloseTo(0.5 - AIL_EASE[kind].goes * 0.1, 5));
    for (let i = 0; i < 600; i++) fadeAils(row, 1 / 60);
    expect([...row.subarray(at, at + AFFLICTION_IDS.length)]).toEqual(AFFLICTION_IDS.map(() => 0));
    expect([...row.subarray(0, at)].every((v) => v === 0.5)).toBe(true);
  });
});

describe('an oil on a blade', () => {
  it('knows where the steel of every weapon is, from the hand out', () => {
    expect(Object.keys(BLADE_SPAN).map((k) => k.replace('cane_drawn', 'cane')).sort()).toEqual(Object.keys(WEAPONS).sort());
    for (const [name, [from, to]] of Object.entries(BLADE_SPAN)) {
      expect(from, name).toBeLessThan(0);
      expect(to, name).toBeLessThan(from);
    }
    expect(Object.keys(OIL_LOOK).sort()).toEqual([...BLADE_OIL_IDS].sort());
  });

  it('follows the cloth, never back, and has run the whole blade on the frame it counts from', () => {
    const last = COAT_FX.cloth[COAT_FX.cloth.length - 1];
    expect(last).toEqual([PLAYER_MOVES.coat.item, 1]);
    for (let f = 1, was = clothAt(0); f <= PLAYER_MOVES.coat.frames; f++) {
      const now = clothAt(f);
      expect(now, `frame ${f}`).toBeGreaterThanOrEqual(was);
      expect(now - was, `frame ${f}`).toBeLessThan(0.12);
      was = now;
    }
    expect(clothAt(0)).toBe(0);
    expect(clothAt(PLAYER_MOVES.coat.item!)).toBe(1);
  });

  it('is fresh at first, thins over its minute, and flickers only as the last of it goes', () => {
    expect(oilShare(COATING.frames, 0)).toBe(1);
    for (let left = COATING.frames; left > COATING.dry + 60; left -= 60) expect(oilShare(left, 3)).toBeGreaterThan(oilShare(left - 60, 8));
    const seen = Array.from({ length: 60 }, (_, i) => oilShare(COATING.dry / 2, i / 60));
    expect(Math.max(...seen) - Math.min(...seen), 'a flicker to be seen').toBeGreaterThan(0.08);
    expect(Math.min(...seen), 'never gone before its time').toBeGreaterThan(0.1);
  });
});
