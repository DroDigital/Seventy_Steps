/**
 * What the creatures' throats and bodies give out (2026-12-25, render/audio/creatureVoices.ts): their own recordings fetched as the first of
 * a kind comes about and let go when it has long been gone; a shared one or a recipe until they are there; the nearest bodies held as loops,
 * and let go as they fall, hide or the world stands still; a cry let out with a blow, never over another.
 */
import { describe, expect, it } from 'vitest';
import { ANY_NIGHT } from '../src/data/claimHush';
import { CREATURE_SETS } from '../src/data/creatureSets';
import { ATTACKS } from '../src/data/attacks';
import { fileOf, setOf } from '../src/data/samples';
import type { AttackId } from '../src/data/schema';
import { CREATURE_VOICE as V } from '../src/data/tuning';
import { createCreatureVoices, filesOf, throat } from '../src/render/audio/creatureVoices';
import type { AudioEngine } from '../src/render/audio/engine';
import { strikeFrame } from '../src/render/audio/foley';
import { CLAIM_QUIET } from '../src/render/claimQuiet';
import type { Sampler } from '../src/render/audio/sampler';
import { drawn, isOwn } from '../src/render/audio/soundPick';
import { moveDef } from '../src/systems/actions';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';


const param = () => ({ value: 0, setTargetAtTime(v: number) { this.value = v; } });

/** A game with an ear in it: what is asked of the sampler, and the loops that run. */
function ear(loaded: (file: string) => boolean = () => true) {
  const g = createGame();
  g.ecs.c.dread.clear(); // (the arena's own)
  const [heard, recipes, fetched, forgotten]: [{ id: string; pitch?: number; gain?: number }[], string[], string[], string[]] = [[], [], [], []];
  const loops: { on: boolean; from: number; to: number; level: { value: number } }[] = [];
  const node = <T extends object>(o: T) => ({ ...o, connect: <N,>(n: N): N => n, disconnect() {} });
  const ctx = {
    currentTime: 0,
    createGain: () => node({ gain: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createBiquadFilter: () => node({ type: '', frequency: param() }),
    createBufferSource: () => {
      const l = { on: false, from: 0, to: 0, level: { value: 0 } };
      loops.push(l);
      return node({ buffer: null, loop: false, loopStart: 0, loopEnd: 0, playbackRate: param(), detune: { value: 0 }, start(this: { loopStart: number; loopEnd: number }) { l.on = true; [l.from, l.to] = [this.loopStart, this.loopEnd]; }, stop() { l.on = false; } });
    },
  };
  const has = (file: string): boolean => fetched.includes(file) && loaded(file);
  const sampler = {
    load: async (f: readonly string[]) => void fetched.push(...f),
    forget: (f: readonly string[]) => void (forgotten.push(...f), f.forEach((x) => fetched.splice(fetched.indexOf(x), 1))),
    buffer: (f: string) => (has(f) ? ({ duration: 8 } as AudioBuffer) : null),
  } as unknown as Sampler;
  let busy = false;
  const voices = createCreatureVoices({
    e: { ctx, sfx: {}, detune: 0 } as unknown as AudioEngine,
    g,
    sampler,
    place: () => ({ gain: 1, pan: 0, lowpass: 20000 }),
    recorded: (id, _at, _range, o) => {
      const there = isOwn(id as never) ? setOf(id as never).files.some((f) => has(fileOf(f))) : loaded(id);
      if (there) heard.push({ id, pitch: o?.pitch, gain: o?.gain });
      return there;
    },
    recipe: (key) => (recipes.push(key), true),
    busy: () => busy,
  });
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const put = (id: string, away: number) => spawnCreature(g, id, { x: me.x + away, z: me.z, yaw: 0 })!;
  return { g, voices, heard, recipes, fetched, forgotten, loops, put, crowd: (b: boolean) => void (busy = b), on: () => loops.filter((l) => l.on).length };
}

describe('which sound is made (soundPick.ts)', () => {
  it("draws each of a pick's sounds, its own the oftener, and has the rest behind it", () => {
    const first = new Map<string, number>();
    for (let k = 0; k < 3000; k++) {
      const order = drawn(['deep_one.call', 'gargle'], Math.random);
      expect([...order].sort()).toEqual(['deep_one.call', 'gargle']);
      first.set(order[0], (first.get(order[0]) ?? 0) + 1);
    }
    expect(first.get('deep_one.call')! / 3000).toBeGreaterThan(0.6);
    expect(first.get('gargle')! / 3000).toBeGreaterThan(0.25);
    expect(drawn('gargle', Math.random)).toEqual(['gargle']);
  });
});

describe("a creature's own recordings", () => {
  it('are fetched as the first of its kind comes about, all that it needs, and let go when none has been there for a while', () => {
    const t = ear();
    t.voices.update(0);
    expect(t.fetched).toEqual([]);
    const id = t.put('deep_one', 6);
    t.voices.update(2);
    expect([...t.fetched].sort()).toEqual([...filesOf('deep_one')].sort());
    expect(t.fetched).toContain('foes/deep_one/call1');
    t.voices.update(4);
    expect(new Set(t.fetched).size).toBe(t.fetched.length); // asked for once
    t.g.ecs.c.dread.delete(id);
    t.voices.update(4 + V.forget / 2);
    expect(t.forgotten).toEqual([]);
    t.voices.update(6 + V.forget);
    expect([...t.forgotten].sort()).toEqual([...filesOf('deep_one')].sort());
  });

  it("the archivist's body is his kind's", () => {
    expect(filesOf('yithian_archivist')).toContain('foes/yithian/loop1');
  });

  it('until they are there a shared one is heard, or its recipe; after, its own, near its own pitch', () => {
    const t = ear((f) => !f.startsWith('foes/'));
    const ghoul = t.put('ghoul', 6);
    t.voices.update(0);
    t.voices.died(ghoul);
    expect(t.heard.map((h) => h.id)).toEqual(['dieMid']);
    const u = ear();
    const id = u.put('deep_one', 6);
    u.voices.update(0);
    u.voices.died(id);
    expect(u.heard.map((h) => h.id)).toEqual(['deep_one.die']);
    expect(Math.abs(u.heard[0].pitch! - 1)).toBeLessThanOrEqual(V.throat);
  });

  it('two of a kind have not one throat, and each keeps its own', () => {
    const all = Array.from({ length: 200 }, (_, k) => throat(k));
    for (const p of all) expect(Math.abs(p - 1)).toBeLessThanOrEqual(V.throat);
    expect(new Set(all.map((p) => p.toFixed(4))).size).toBeGreaterThan(150);
    expect(throat(7)).toBe(throat(7));
  });

  it("a small life cries in its own voice once that is there, and a thing passing over in its kind's", () => {
    const t = ear();
    t.voices.cry('caw', { x: 0, y: 0, z: 0 }, 1, 'crow');
    expect(t.fetched).toEqual(['foes/crow/call1', 'foes/crow/call2', 'foes/crow/call3'].slice(0, CREATURE_SETS.crow.call.takes));
    t.voices.cry('squawk', { x: 0, y: 0, z: 0 }, 1, 'shantak');
    expect(t.heard.map((h) => h.id)).toEqual(['crow.call', 'shantak.call']);
    t.voices.cry('squawk', { x: 0, y: 0, z: 0 }, 1, 'nobody');
    expect(t.recipes).toEqual(['voice:squawk']);
  });
});

describe('the bodies heard', () => {
  it('the nearest few, two of a kind at the most, each held between the ends of its loop', () => {
    const t = ear();
    for (const [id, away] of [['deep_one', 3], ['deep_one', 4], ['deep_one', 5], ['ghoul', 6], ['zoog', 7], ['mi_go', 8]] as const) t.put(id, away);
    t.voices.update(0);
    t.voices.update(0.1);
    expect(t.on()).toBe(V.loop.most);
    const turn = CREATURE_SETS.deep_one.loop.loop;
    expect(t.loops.filter((l) => l.from === turn[0] && l.to === turn[1]).length).toBeGreaterThanOrEqual(1);
    for (const l of t.loops) expect(l.to - l.from).toBeGreaterThan(5);
  });

  it('is let go as it falls, is far off, or the world stands still, and is there again after', () => {
    const t = ear();
    const id = t.put('ghoul', 5);
    t.voices.update(0);
    expect(t.on()).toBe(1);
    for (let s = 0.1; s < 2; s += 0.1) t.voices.pause(s);
    expect(t.on()).toBe(0);
    t.voices.update(2);
    t.voices.update(2.1);
    expect(t.on()).toBe(1);
    t.g.ecs.c.transform.get(id)!.pos.x += 200;
    for (let s = 2.2; s < 4; s += 0.1) t.voices.update(s);
    expect(t.on()).toBe(0);
  });

  it('the night-gaunt is not heard at all, and no loop is of a creature that is not there', () => {
    const t = ear();
    t.put('night_gaunt', 4);
    for (let s = 0; s < 60; s += 0.5) t.voices.update(s);
    expect(t.on()).toBe(0);
    expect(t.heard).toEqual([]);
    expect(t.recipes).toEqual([]);
  });

  it('every loop turns within its recording, and is long enough not to be heard turning', () => {
    for (const [who, sets] of Object.entries(CREATURE_SETS)) {
      const loop = (sets as Record<string, { loop?: readonly [number, number] }>).loop?.loop;
      if (!loop) continue;
      expect(loop[0], who).toBeGreaterThan(0.1); // a margin before it, for an MP3's decoder
      expect(loop[1] - loop[0], who).toBeGreaterThan(5);
    }
  });
});

describe('in the silence about the thing in the night sky (2027-01-02, docs/OUTSIDENESS.md 4.3)', () => {
  it('nobody calls, whoever is there, and their bodies are heard no more; and then they are again', () => {
    const t = ear();
    for (const [id, away] of [['ghoul', 5], ['deep_one', 7], ['mi_go', 9]] as const) t.put(id, away);
    try {
      for (let s = 0; s < 90; s += 0.5) t.voices.update(s);
      expect(t.heard.length + t.recipes.length).toBeGreaterThan(0);
      Object.assign(CLAIM_QUIET, { calls: 0, far: 0 });
      [t.heard.length, t.recipes.length] = [0, 0];
      for (let s = 90; s < 180; s += 0.5) t.voices.update(s);
      expect([t.heard, t.recipes]).toEqual([[], []]);
      Object.assign(CLAIM_QUIET, ANY_NIGHT);
      for (let s = 180; s < 270; s += 0.5) t.voices.update(s);
      expect(t.heard.length + t.recipes.length).toBeGreaterThan(0);
    } finally {
      Object.assign(CLAIM_QUIET, ANY_NIGHT);
    }
  });
});

describe('a cry with a blow', () => {
  const strike = (t: ReturnType<typeof ear>, id: number, move: AttackId, seconds: number): void => {
    const a = t.g.ecs.c.actor.get(id)!;
    a.move = move;
    a.frame = 0;
    const at = strikeFrame(moveDef(a)!)!;
    for (a.frame = 0; a.frame <= at; a.frame++) {
      t.g.frame++;
      t.voices.update(seconds);
    }
    a.move = null;
  };

  it('is let out now and then, before the weight, and not twice running nor with a blow that has its own warning', () => {
    const t = ear();
    const id = t.put('ghoul', 3);
    const [plain, told] = ['ghoul_snap' as AttackId, 'ghoul_bone' as AttackId];
    expect(ATTACKS[plain]).toBeDefined();
    const efforts = (): number => t.heard.filter((h) => h.id === 'ghoul.effort').length;
    for (let k = 0; k < 200; k++) {
      t.g.frame += V.effort.gap;
      strike(t, id, plain, 0);
    }
    expect(efforts() / 200).toBeGreaterThan(V.effort.chance - 0.15);
    expect(efforts() / 200).toBeLessThan(V.effort.chance + 0.15);
    const before = efforts();
    for (let k = 0; k < 40; k++) {
      t.g.frame += V.effort.gap;
      strike(t, id, told, 0);
    }
    expect(efforts()).toBe(before);
    t.crowd(true); // the voices all taken: the blow comes first
    for (let k = 0; k < 40; k++) {
      t.g.frame += V.effort.gap;
      strike(t, id, plain, 0);
    }
    expect(efforts()).toBe(before);
  });

  it('never comes over the cry of being struck', () => {
    const t = ear();
    const id = t.put('ghoul', 3);
    for (let k = 0; k < 60; k++) {
      t.g.frame += V.effort.gap;
      const cries = t.heard.filter((h) => h.id === 'ghoul.hurt').length;
      t.voices.struck(id);
      const cried = t.heard.filter((h) => h.id === 'ghoul.hurt').length > cries;
      const before = t.heard.length;
      strike(t, id, 'ghoul_snap' as AttackId, 0);
      if (cried) expect(t.heard.slice(before).some((h) => h.id === 'ghoul.effort')).toBe(false);
    }
  });
});
