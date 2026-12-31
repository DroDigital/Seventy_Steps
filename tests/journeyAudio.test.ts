/** What is heard of a journey (render/audio/journeyAudio.ts, deepBus.ts, data/journeySounds.ts; docs/VEIL.md, "What is heard"). */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOSES_OVER, COMES, EYE_TURNS, GOES_DOWN, LEAP, LEAVES, SUNK, WALKS_ON, WATER_BED, type JourneySound, type JourneyWay } from '../src/data/journeySounds';
import { CLOSES, CLOSES_IN, LAST_FLIGHT, type WayId } from '../src/data/passage';
import { SAMPLE_LEVELS } from '../src/data/sampleLevels';
import { SAMPLE_SETS, type SampleSet } from '../src/data/samples';
import { AUDIO } from '../src/data/tuning';
import { createDeepBus, overWater, sunkTo, type DeepBus } from '../src/render/audio/deepBus';
import type { AudioEngine } from '../src/render/audio/engine';
import { createDescent, createJourneyAudio, leaps, musicUnder, treadBeyond } from '../src/render/audio/journeyAudio';
import type { SampleOptions, Sampler } from '../src/render/audio/sampler';
import { createEventBus } from '../src/core/events';
import type { Game, GameEvents } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import { worldLayout } from '../src/world/placements';

class Param {
  value = 0;
  told: number[] = [];
  setTargetAtTime(v: number): void {
    this.told.push(v);
  }
  get last(): number {
    return this.told.at(-1) ?? this.value;
  }
}
class Node {
  to: Node[] = [];
  gain = new Param();
  frequency = new Param();
  Q = new Param();
  type = '';
  began: number[] = [];
  ended: number[] = [];
  onended: (() => void) | null = null;
  connect<T extends Node>(to: T): T {
    this.to.push(to);
    return to;
  }
  disconnect(): void {
    this.to = [];
  }
  start(_at: number, from: number): void {
    this.began.push(from);
  }
  stop(at: number): void {
    this.ended.push(at);
  }
}
interface Played {
  set: SampleSet;
  o: SampleOptions;
}

function scene(o: { loaded?: boolean; sea?: boolean; rand?: number } = {}) {
  const made: Node[] = [];
  const node = (): Node => (made.push(new Node()), made.at(-1)!);
  const ctx = { currentTime: 3, createGain: node, createBiquadFilter: node, createBufferSource: node };
  const out = new Node();
  const deep = createDeepBus(ctx as unknown as AudioContext, out as unknown as AudioNode, 0.8);
  const e = { ctx, sfx: null, deep, playing: 0, detune: 0, onStart: () => undefined } as unknown as AudioEngine;
  const plays: Played[] = [];
  const loaded = o.loaded ?? true;
  const sampler = { load: vi.fn(async () => undefined), buffer: () => (loaded ? { duration: 12.5 } : null), play: (set: SampleSet, how: SampleOptions) => (loaded && plays.push({ set, o: how }), loaded) } as unknown as Sampler;
  const g = { events: createEventBus<GameEvents>(), player: { falling: o.sea === undefined ? null : { water: o.sea ? {} : null }, mount: { active: null } } } as unknown as Game;
  const j = createJourneyAudio(e, sampler, g, () => o.rand ?? 0.9);
  const heard = (): (keyof typeof SAMPLE_SETS)[] => plays.splice(0).map((p) => (Object.keys(SAMPLE_SETS) as (keyof typeof SAMPLE_SETS)[]).find((k) => SAMPLE_SETS[k] === p.set)!);
  const beds = (): Node[] => made.filter((n) => n.began.length);
  return { e, j, deep, plays, heard, beds, made, out };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('what is heard of a journey', () => {
  it.each([
    ['travel', undefined, ['journeyDraw', 'journeyEye'], ['journeyUnder'], ['journeyStone', 'journeyRise']],
    ['gate', undefined, ['journeyGate'], ['journeyUnder'], ['journeyGate']],
    ['death', undefined, ['journeyAsh'], ['journeyUnder'], ['journeyStone', 'journeyRise']],
    ['dream', undefined, ['journeyBreath'], ['journeyUnder'], ['journeyStone', 'journeyRise']],
    ['fall', false, ['journeyFall'], ['journeyUnder'], ['journeyStone', 'journeyRise']],
    ['fall', true, ['journeyUnder'], [], ['journeyStone', 'journeyRise']],
  ] as const)('by %s (the sea: %s) each thing that is seen of it is heard, once, and past the world that has gone under', (way, sea, leaves, over, comes) => {
    const { j, deep, plays, heard } = scene({ sea });
    j.closes(way, 1.2);
    expect(plays.every((p) => p.o.bus && p.o.bus !== deep.world)).toBe(true);
    expect(heard()).toEqual(leaves);
    j.shuts();
    expect(j.hidden).toBe(true);
    expect(heard()).toEqual(over);
    j.opens(way);
    expect(plays.every((p) => p.o.bus === deep.node)).toBe(true); // (it rings on into the world that comes)
    expect(heard()).toEqual(comes);
    j.whole();
    expect(j.hidden).toBe(false);
    expect(heard()).toEqual([]);
  });

  it('what draws the world away is as long as that takes', () => {
    const { j, plays } = scene();
    j.closes('travel', 1.17);
    expect(plays[0]!.o.fit).toBe(1.17);
    for (const [way, s] of Object.entries(LEAVES)) {
      if (!s.fits || way === 'title') continue;
      const seconds = CLOSES_IN[way as WayId] + LAST_FLIGHT * CLOSES[way as WayId].life;
      for (const f of (SAMPLE_SETS[s.set] as SampleSet).files) { // within what a take may be hurried or slowed by (sampler.ts `fit`), and not by much of that
        expect(SAMPLE_LEVELS[`sfx/${f}`]!.sec / seconds, `${way} ${f}`).toBeGreaterThan(0.76);
        expect(SAMPLE_LEVELS[`sfx/${f}`]!.sec / seconds, `${way} ${f}`).toBeLessThan(1.32);
      }
    }
  });

  it('the water is heard from the first of it until the other place comes, once, from another place in its loop each time', () => {
    const { j, beds, deep } = scene();
    j.closes('death', 1.8);
    expect(beds()).toHaveLength(1);
    j.shuts();
    expect(beds()).toHaveLength(1);
    const [src] = beds();
    expect(src!.began[0]).toBeCloseTo(0.9 * WATER_BED.begins);
    const level = src!.to[0]!.to[0]!;
    expect(level.to[0]).toBe(deep.node);
    expect(level.gain.last).toBe(WATER_BED.gain);
    j.opens('death');
    expect(level.gain.last).toBe(0);
    expect(src!.ended).toHaveLength(1);
    j.whole();
    expect(src!.ended).toHaveLength(1);
  });

  it('a journey that comes to nothing takes its sound back with it', () => {
    const { j, plays, beds, deep } = scene();
    j.closes('gate', 1);
    const own = plays[0]!.o.bus as unknown as Node;
    expect(own.to[0]).toBe(deep.node);
    j.turns();
    expect(own.gain.last).toBe(0);
    expect(beds()[0]!.ended).toHaveLength(1);
    vi.runAllTimers();
    expect(own.to).toEqual([]);
    j.whole();
    expect(plays).toHaveLength(1);
  });

  it('what looks in behind the sky is heard with the first journey over the land, and then only now and again', () => {
    const often = scene({ rand: 0.99 });
    const seldom = scene({ rand: 0.01 });
    const eyes = ({ j, heard }: ReturnType<typeof scene>): number => {
      let n = 0;
      for (let i = 0; i < 4; i++) {
        j.closes('travel', 1.2);
        n += heard().filter((s) => s === 'journeyEye').length;
        j.shuts();
        j.opens('travel');
        j.whole();
      }
      return n;
    };
    expect(eyes(often)).toBe(1);
    expect(eyes(seldom)).toBe(4);
    expect(EYE_TURNS.chance).toBeLessThan(0.5);
  });

  it('out of the title the world is only risen into: nothing of the water, and nothing went under', () => {
    const { j, heard, beds, deep } = scene();
    j.opens('title');
    expect(heard()).toEqual(['journeyRise']);
    expect(beds()).toEqual([]);
    expect(deep.sunk).toBe(0);
  });

  it('while no recording has come, or there is no sound at all, it is made all the same', () => {
    const { j, plays, beds } = scene({ loaded: false });
    j.closes('fall', 1);
    j.shuts();
    j.opens('fall');
    j.whole();
    expect([plays.length, beds().length]).toEqual([0, 0]);
    const g = { events: createEventBus<GameEvents>(), player: { falling: null, mount: { active: null } } } as unknown as Game;
    const mute = createJourneyAudio({ ctx: null } as unknown as AudioEngine, { load: async () => undefined } as unknown as Sampler, g);
    mute.closes('travel', 1);
    mute.sinks(1);
    mute.shuts();
    mute.steps(1, 3);
    mute.opens('travel');
    mute.whole();
    expect(mute.under).toBe(1);
  });
});

describe('the world goes under with the world', () => {
  it('its top closes from the first, its level only over the last of the way; and it is silent once nothing stands', () => {
    expect(sunkTo(0)).toEqual({ hz: SUNK.open, gain: 1 });
    expect(sunkTo(0.4).gain).toBe(1);
    expect(sunkTo(0.4).hz).toBeLessThan(4500);
    expect(sunkTo(1).gain).toBe(0);
    expect(sunkTo(1).hz).toBeCloseTo(SUNK.shut);
    let was = sunkTo(0);
    for (let k = 0.05; k <= 1; k += 0.05) {
      const now = sunkTo(k);
      expect(now.hz).toBeLessThan(was.hz);
      expect(now.gain).toBeLessThanOrEqual(was.gain);
      was = now;
    }
  });

  it('what is told every frame is passed on only as it changes; and the head and the menus are heard over the water while the world is under it', () => {
    const { j, e, deep, made } = scene();
    const top = deep.world as unknown as Node;
    j.sinks(0);
    expect(top.frequency.told).toEqual([]);
    expect(overWater(e)).toBeUndefined();
    j.sinks(1);
    j.sinks(1);
    expect(top.frequency.told).toHaveLength(1);
    expect([deep.sunk, j.under]).toEqual([1, 1]);
    expect(overWater(e)).toBe(deep.node);
    expect(musicUnder(j)).toBe(SUNK.music);
    j.sinks(0);
    expect(overWater(e)).toBeUndefined();
    expect(top.frequency.last).toBe(SUNK.open);
    expect(made.length).toBeGreaterThan(2);
    expect(overWater({ sfx: null } as unknown as AudioEngine)).toBeUndefined(); // (an engine that has not begun)
  });

  it('the beds of another land come in at once where it was the water that lay between', () => {
    const { j } = scene();
    expect(leaps(j)).toBeUndefined();
    j.closes('travel', 1.2);
    expect(leaps(j)).toBeUndefined();
    j.shuts();
    expect(leaps(j)).toBe(LEAP);
    j.whole();
    expect(leaps(j)).toBeUndefined();
    expect(LEAP).toBeLessThan(AUDIO.fade / 3);
  });

  it("the journey's own is as loud as the effects are set to be", () => {
    const { deep } = scene();
    const node = deep.node as unknown as Node;
    expect(node.gain.value).toBe(0.8);
    (deep as DeepBus).level(0.3);
    expect(node.gain.last).toBe(0.3);
  });
});

describe('whoever walks on in a gate\'s window is heard to', () => {
  const g = createWorldGame();
  const gates = worldLayout().gates;

  it('on the ground before the gate they come out of: from every gate there is one, soft and dull', () => {
    let led = 0;
    for (const gate of gates) {
      const t = treadBeyond(g, gate.id);
      if (!gates.some((x) => x.id === gate.to)) {
        expect(t, gate.id).toBeNull();
        continue;
      }
      led++;
      expect(t!.sounds, gate.id).toHaveLength(1);
      expect(t!.sounds[0]!.set, gate.id).toMatch(/^step/);
      expect(t!.sounds[0]!.lowpass!, gate.id).toBeLessThanOrEqual(WALKS_ON.lowpass);
      expect(t!.sounds[0]!.gain, gate.id).toBeLessThan(1);
    }
    expect(led).toBeGreaterThan(10);
  });

  it("a horse's by its hooves, and a motor car's not at all", () => {
    const gate = gates.find((x) => gates.some((y) => y.id === x.to))!;
    g.player.mount.active = 'grey';
    expect(treadBeyond(g, gate.id)!.sounds.map((s) => s.set.slice(0, 4))).toEqual(['hoof', 'hoof']);
    g.player.mount.active = 'automobile';
    expect(treadBeyond(g, gate.id)).toBeNull();
    g.player.mount.active = null;
  });

  it('each to its own side, fainter the farther off, and nobody once the world is whole', () => {
    const { e, plays } = scene();
    const sampler = { load: async () => undefined, buffer: () => null, play: (set: SampleSet, o: SampleOptions) => (plays.push({ set, o }), true) } as unknown as Sampler;
    const j = createJourneyAudio(e, sampler, g);
    const gate = gates.find((x) => gates.some((y) => y.id === x.to))!;
    j.steps(1, 3);
    expect(plays).toEqual([]);
    g.events.emit('GateEntering', { gate: gate.id, x: gate.x, z: gate.z, frames: 102 });
    j.steps(1, 3);
    j.steps(-1, 9);
    const [right, left] = plays.splice(0);
    expect(Math.sign(right!.o.pan!)).toBe(-Math.sign(left!.o.pan!));
    expect(left!.o.gain! * 2.9).toBeCloseTo(right!.o.gain! * 0.9667, 1);
    j.whole();
    j.steps(1, 3);
    expect(plays).toEqual([]);
  });
});

describe('down out of the title', () => {
  it('the water shuts and the thing goes by, past the world that is not there yet; what it needs is asked for before', () => {
    const { e, deep } = scene();
    const plays: Played[] = [];
    const sampler = { load: vi.fn(async () => undefined), play: (set: SampleSet, o: SampleOptions) => (plays.push({ set, o }), true) } as unknown as Sampler;
    const goesDown = createDescent(e, sampler);
    expect(vi.mocked(sampler.load).mock.calls[0]![0]).toEqual(expect.arrayContaining(['sfx/journey_under1', 'sfx/journey_eye1', 'sfx/journey_gate1']));
    expect(plays).toEqual([]);
    goesDown();
    expect(plays.map((p) => p.set)).toEqual(GOES_DOWN.map((s) => SAMPLE_SETS[s.set]));
    expect(plays.every((p) => p.o.bus === deep.node)).toBe(true);
  });

  it('is silent where nothing may sound yet', () => {
    const play = vi.fn();
    const sampler = { load: async () => undefined, play } as unknown as Sampler;
    createDescent({ ctx: null } as unknown as AudioEngine, sampler)();
    expect(play).not.toHaveBeenCalled();
  });

  it('is heard over the theme, and has begun by the time it is dark', () => {
    for (const s of GOES_DOWN) {
      expect(s.gain, s.set).toBeGreaterThan(1);
      expect(s.lowpass, s.set).toBeLessThanOrEqual(1300);
      expect(s.delay ?? 0, s.set).toBeLessThan(1.7); // (docs/TITLE.md, "Going down")
    }
  });
});

describe('the mix of a journey', () => {
  const db = (k: number): number => 20 * Math.log10(k);
  const levels = (s: JourneySound): number[] => {
    const set = SAMPLE_SETS[s.set] as SampleSet;
    const mean = set.files.reduce((n, f) => n + SAMPLE_LEVELS[`sfx/${f}`]!.rms, 0) / set.files.length;
    return [mean + db(set.gain) + db(s.gain)];
  };
  const all: [string, JourneySound][] = [
    ...(Object.entries(LEAVES) as [JourneyWay, JourneySound][]).map(([w, s]): [string, JourneySound] => [`leaves by ${w}`, s]),
    ...(Object.entries(CLOSES_OVER) as [JourneyWay, JourneySound | null][]).flatMap(([w, s]): [string, JourneySound][] => (s ? [[`closes over, by ${w}`, s]] : [])),
    ...(Object.entries(COMES) as [JourneyWay, readonly JourneySound[]][]).flatMap(([w, l]) => l.map((s): [string, JourneySound] => [`comes, by ${w}`, s])),
    ['the eye', EYE_TURNS],
  ];

  it('is soft: heard over the water, and never as loud as a blow; and dark, for it is heard a hundred times', () => {
    for (const [what, s] of all) {
      for (const l of levels(s)) {
        expect(l, `${what}: ${s.set}`).toBeGreaterThan(-42);
        expect(l, `${what}: ${s.set}`).toBeLessThan(-22);
      }
      expect(s.lowpass, `${what}: ${s.set}`).toBeLessThanOrEqual(5200);
      expect(s.delay ?? 0).toBeLessThan(0.6);
    }
    const bed = SAMPLE_LEVELS[WATER_BED.file]!.rms + db(WATER_BED.gain);
    expect(bed).toBeGreaterThan(-42);
    expect(bed).toBeLessThan(-32);
  });

  it('no sound of it is one take, heard each time', () => {
    for (const [what, s] of all) expect((SAMPLE_SETS[s.set] as SampleSet).files.length, what).toBeGreaterThan(1);
  });
});
