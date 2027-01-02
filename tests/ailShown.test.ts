/** What is seen of the afflictions on a body (render/ailShown.ts) and of an oil on a blade (render/bladeCoat.ts): how it comes, stands and goes (docs/AFFLICTIONS.md §2, §4). */
import { beforeEach, describe, expect, it } from 'vitest';
import { AFFLICTION_IDS } from '../src/data/afflictions';
import { AIL_BODY, AIL_EASE, BLADE_SPAN } from '../src/data/ailLook';
import { COAT_FX, OIL_LOOK } from '../src/data/oilLook';
import { BLADE_OIL_IDS, COATING } from '../src/data/bladeOils';
import { PLAYER_MOVES } from '../src/data/moves';
import { WEAPONS } from '../src/data/weapons';
import { AIL_FLOATS, ailsKept, ailsOn, ailTarget, clearAils, fadeAils, goneOf, heartOf, layAils, stepAils } from '../src/render/ailShown';
import { clothAt, oilDry, oilShare } from '../src/render/bladeCoat';
import { GORE_SETTING } from '../src/render/blood';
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

  it('swells with its gauge, from next to nothing to the whole, and sinks with what is left of it', () => {
    const at = (load: number, left = 0): never => ({ load: { frost: load }, held: left ? { frost: { left, total: 100 } } : {}, times: {} }) as never;
    expect(ailTarget(undefined, 'frost', 100)).toBe(0);
    expect(ailTarget(at(10), 'frost', 100), 'a tenth full: hardly to be seen').toBeLessThan(0.02);
    expect(ailTarget(at(25), 'frost', 100)).toBeLessThan(0.1);
    expect(ailTarget(at(50), 'frost', 200), 'a longer gauge is not as full').toBe(ailTarget(at(25), 'frost', 100));
    for (let n = 1; n <= 100; n++) {
      const step = ailTarget(at(n), 'frost', 100) - ailTarget(at(n - 1), 'frost', 100);
      expect(step, `${n}: more than before, and no leap`).toBeGreaterThan(0);
      expect(step).toBeLessThan(0.025);
    }
    expect(ailTarget(at(100), 'frost', 100), 'full, and it takes hold: no step between the two').toBe(1);
    for (const kind of AFFLICTION_IDS) {
      const held = (left: number): number => ailTarget({ load: {}, held: { [kind]: { left, total: 200 } }, times: {} } as never, kind, 100);
      expect(held(200), kind).toBe(1);
      for (let left = 199; left > 0; left--) expect(held(left), kind).toBeLessThan(held(left + 1));
      expect(held(1), `${kind}: all but gone as it ends`).toBeLessThan(0.17);
    }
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
    t = watch(g, t, 1.5);
    expect(ailsOn(e)!.frost).toBe(1);
    expect(ailsOn(e)!.burn).toBe(0);
    cure(g, e, 'frost');
    goneOf(e, 'frost');
    for (let was = 1, i = 0; i < 60; i++) {
      t = watch(g, t, 1 / 60);
      const now = ailsOn(e)!.frost;
      expect(was - now, 'it goes as one fades, without a leap').toBeLessThan(0.04);
      expect(now).toBeLessThan(was);
      was = now;
    }
    expect(ailsOn(e)!.frost).toBeLessThan(0.25);
    expect(goneOf(e, 'frost'), 'what drips from it is as much as went').toBeCloseTo(1 - ailsOn(e)!.frost, 5);
    expect(goneOf(e, 'frost')).toBe(0);
    watch(g, t, 3);
    expect(ailsOn(e)?.frost ?? 0).toBe(0);
  });

  it('is written into its own texels of its row that nothing else has, and wiped from the row of one who is whole', () => {
    const g = createGame();
    const e = spawnCreature(g, 'ghoul', { x: 4, z: 4, yaw: 0 })!;
    load(g, e, g.player.id, { kind: 'burn', load: fullOf(g, e, 'burn') * 4 });
    watch(g, 0, 1);
    const rows = new Float32Array(SKIN_HEADER * 4 * 2).fill(7);
    layAils(e, rows, SKIN_HEADER * 4);
    const at = (SKIN_HEADER + SKIN_AIL) * 4;
    expect([...rows.subarray(at, at + 8)]).toEqual([0, 0, 1, 0, 0, 0, 0, 0]);
    expect(rows[at - 1], 'the texel before').toBe(7);
    expect(SKIN_AIL * 4 + AIL_FLOATS, 'all within the header').toBeLessThanOrEqual(SKIN_HEADER * 4);
    layAils(g.player.id, rows, SKIN_HEADER * 4);
    expect([...rows.subarray(at, at + AIL_FLOATS)]).toEqual(Array(AIL_FLOATS).fill(0));
  });
});

describe('with Gore off', () => {
  it('a wound lays no blood on a body, and everything else shows as it did', () => {
    clearAils();
    const g = createGame();
    const e = spawnCreature(g, 'ghoul', { x: 4, z: 4, yaw: 0 })!;
    load(g, e, g.player.id, { kind: 'bleed', load: 1e4 });
    load(g, e, g.player.id, { kind: 'poison', load: 1e4 });
    watch(g, 0, 4);
    expect(ailsKept(e)[0]).toBeGreaterThan(0.8);
    try {
      GORE_SETTING.on = false;
      expect(ailsKept(e)[0]).toBe(0);
      expect(ailsKept(e)[1]).toBeGreaterThan(0.8);
    } finally {
      GORE_SETTING.on = true;
    }
  });
});

describe('his heart', () => {
  it('is one for his wounds, his picture and his gauge, and counts from the first drop', () => {
    clearAils();
    const g = createGame();
    const me = g.player.id;
    expect(heartOf(me)).toBeUndefined();
    load(g, me, me, { kind: 'bleed', load: 1e4 });
    const beats: number[] = [];
    for (let i = 1; i <= 120; i++) {
      stepAils(g, i / 60);
      const now = heartOf(me);
      if (now !== undefined) beats.push(now);
    }
    expect(beats.length).toBeGreaterThan(100);
    beats.forEach((b, i) => expect(b, `picture ${i}`).toBeGreaterThanOrEqual(beats[i - 1] ?? 0));
    expect(beats.at(-1)!).toBeGreaterThan(2); // (it races)
    expect(ailsOn(me)!.body.beat).toBeCloseTo(Math.exp(-(beats.at(-1)! % 1) * AIL_BODY.heart.dies), 5);
  });
});

describe('a body that has fallen', () => {
  it('burns out and thaws as it lies, is left charred and frozen through by it, and nothing else of its row is touched', () => {
    const row = new Float32Array(SKIN_HEADER * 4).fill(0.5);
    const at = SKIN_AIL * 4;
    const [charred, frozen] = [at + 5, at + 6];
    row[charred] = row[frozen] = 0;
    fadeAils(row, 0.1);
    AFFLICTION_IDS.forEach((kind, i) => expect(row[at + i], kind).toBeCloseTo(0.5 * Math.exp(-(AIL_EASE[kind].lies ?? AIL_EASE[kind].goes) * 0.1), 5));
    expect(AIL_EASE.burn.lies!, 'what died in flames burns on where it lies').toBeLessThan(AIL_EASE.burn.goes / 4);
    for (let i = 0; i < 1200; i++) fadeAils(row, 1 / 60);
    expect([...row.subarray(at, at + AFFLICTION_IDS.length)]).toEqual(AFFLICTION_IDS.map(() => 0));
    expect([...row.subarray(0, at)].every((v) => v === 0.5)).toBe(true);
    expect(row[charred], 'charred by all the fire it lay in').toBeCloseTo(0.5, 5);
    expect(row[frozen], 'frozen through by all the cold').toBeCloseTo(0.5, 5);
    expect([...row.subarray(at + 7)].every((v) => v === 0.5)).toBe(true);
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

  it('is fresh at first, thins over its minute, and dries in its last seconds, with no jump anywhere', () => {
    expect(oilShare(COATING.frames)).toBe(1);
    expect(oilDry(COATING.frames)).toBe(0);
    expect(oilDry(COATING.dry)).toBe(0);
    expect(oilDry(0)).toBe(1);
    for (let left = COATING.frames; left > 0; left--) {
      const fell = oilShare(left) - oilShare(left - 1);
      expect(fell, `${left} left`).toBeGreaterThan(0);
      expect(fell, `${left} left`).toBeLessThan(0.002);
    }
    const [dry, before] = [oilShare(COATING.dry) - oilShare(0), oilShare(2 * COATING.dry) - oilShare(COATING.dry)];
    expect(dry, 'the last ten seconds take more than any ten before').toBeGreaterThan(before * 3);
  });
});
