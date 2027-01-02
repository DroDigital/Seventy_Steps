import { describe, expect, it, vi } from 'vitest';
import { LEAP } from '../src/data/journeySounds';
import { PLACE } from '../src/data/placeSound';
import { AUDIO } from '../src/data/tuning';
import { createHaunts, pathOf } from '../src/render/audio/haunts';
import { PLACES_NOW } from '../src/render/audio/loopVoices';
import { createWeariness, shaken } from '../src/render/audio/hallAnswer';
import { held, planPlaces, ringShare, sounding, type LoopWant, type PlaceView, type StageState } from '../src/render/audio/placePlan';
import { arenaSites, dungeonSites, entranceSites, type StageSite } from '../src/render/audio/placeSites';
import { beatAfter, createPlaces } from '../src/render/audio/atm/places';
import type { AtmAudioContext } from '../src/render/audio/atmosphereAudio';
import { takeSeen, tellSeen } from '../src/render/seenPlays';
import { createWorldGame } from '../src/systems/game';
import { worldLayout } from '../src/world/placements';
import type { FxParams } from '../src/render/fx';
import type * as THREE from 'three';

const CALM: StageState = { dead: false, engaged: false, roused: 0 };
const dungeon = (id: string) => dungeonSites(worldLayout().dungeons.find((d) => d.layout.def.id === id)!.layout)!;
const view = (o: Partial<PlaceView>): PlaceView => ({ me: { x: 0, y: 0, z: 0 }, inside: null, arenas: [], entrances: [], state: () => CALM, fighting: false, land: [], held: new Set(), ...o });
const level = (wants: readonly LoopWant[], key: string): number => wants.find((w) => w.key === key)?.level ?? 0;
const airs = (wants: readonly LoopWant[]): LoopWant[] => wants.filter((w) => !w.at);

describe('what is heard of a place from where one stands (render/audio/placePlan.ts)', () => {
  it('a room has one air about the listener, its things where they stand, and the next zone at its doorway, dull', () => {
    for (const d of worldLayout().dungeons) {
      const sites = dungeonSites(d.layout)!;
      for (const room of d.layout.rooms) {
        const me = { x: room.x, y: room.level, z: room.z };
        const wants = planPlaces(view({ me, inside: { sites, room } }));
        expect(airs(wants).length, `${d.layout.def.id}/${room.def.id}`).toBe(1);
        expect(new Set(wants.map((w) => w.key)).size, `${d.layout.def.id}/${room.def.id}: a key twice`).toBe(wants.length);
        expect(wants.filter((w) => w.key.startsWith('thing:')).length).toBeLessThanOrEqual(PLACE.things);
        const like = new Map<string, number>();
        for (const w of wants) if (w.key.startsWith('thing:')) like.set(w.file, (like.get(w.file) ?? 0) + 1);
        expect(Math.max(0, ...like.values())).toBeLessThanOrEqual(PLACE.alike);
        for (const w of wants.filter((x) => x.key.startsWith('door:'))) expect(w.at && w.lowpass <= PLACE.door.lowpass, w.key).toBeTruthy();
      }
    }
  });

  it('a doorway between two airs is one key from the one side and another from the other: it never plays on the air one has come into', () => {
    for (const d of worldLayout().dungeons) {
      const sites = dungeonSites(d.layout)!;
      for (const door of d.layout.doors) {
        if (!door.a || !door.b) continue;
        const from = (room: typeof door.a): LoopWant[] => planPlaces(view({ me: { x: door.x, y: door.level, z: door.z }, inside: { sites, room: room! } })).filter((w) => w.at && Math.hypot(w.at.x - door.x, w.at.z - door.z) < 0.01 && w.key.startsWith('door:'));
        const [a, b] = [from(door.a), from(door.b)];
        for (const x of a) for (const y of b) if (x.key === y.key) expect(x.file, `${d.layout.def.id}: ${x.key}`).toBe(y.file);
      }
    }
  });

  it('a hall answers its horror: its air sinks as the fight is joined, the second rises phase by phase, and once it is dead only what is left is heard', () => {
    for (const d of worldLayout().dungeons) {
      const sites = dungeonSites(d.layout)!;
      for (const s of sites.stages) {
        const at = (st: StageState): LoopWant[] => planPlaces(view({ me: { x: s.x, y: s.y, z: s.z }, inside: { sites, room: s.room! }, state: () => st, fighting: st.engaged && !st.dead }));
        const [calm, first, half, last, dead] = [CALM, { ...CALM, engaged: true }, { ...CALM, engaged: true, roused: 0.5 }, { ...CALM, engaged: true, roused: 1 }, { dead: true, engaged: false, roused: 0 }].map(at);
        expect(level(first!, `bed:${s.id}`)).toBeLessThan(level(calm!, `bed:${s.id}`));
        expect(level(calm!, `roused:${s.id}`) + level(first!, `roused:${s.id}`)).toBe(0);
        expect(level(half!, `roused:${s.id}`)).toBeGreaterThan(0);
        expect(level(last!, `roused:${s.id}`)).toBeGreaterThan(level(half!, `roused:${s.id}`));
        expect(level(dead!, `roused:${s.id}`)).toBe(0);
        expect(level(dead!, `bed:${s.id}`)).toBeGreaterThan(0);
        for (const w of dead!) if (w.site) expect(w.site.thing.when, `${s.id}: ${w.site.thing.id} outlives it`).not.toBe('living');
      }
    }
  });

  it("a hall is heard through the fog at its gate while its horror lives, and an open arena's air comes up as one nears its ring", () => {
    const sites = dungeon('witch_house');
    const hall = sites.stages.at(-1)!;
    const gate = sites.doorsOf(hall.room!)[0]!;
    const before = gate.a === hall.room ? gate.b! : gate.a;
    const at = (st: StageState): LoopWant => planPlaces(view({ me: { x: gate.x, y: gate.level, z: gate.z }, inside: { sites, room: before }, state: () => st })).find((w) => w.file.includes('keziah_mason') && w.key.startsWith('door:'))!;
    expect(at(CALM).lowpass).toBe(PLACE.fog.lowpass);
    expect(at({ dead: true, engaged: false, roused: 0 }).lowpass).toBe(PLACE.door.lowpass);
    for (const s of arenaSites()) {
      const near = (d: number): number => level(planPlaces(view({ me: { x: s.x + d, y: s.y, z: s.z }, arenas: [s] })), `bed:${s.id}`);
      expect(near(0), s.id).toBeGreaterThan(0);
      expect(near(s.radius + 20), s.id).toBeLessThan(near(0));
      expect(near(s.radius + PLACE.ring.outer + 1), s.id).toBe(0);
    }
    expect(ringShare(0, 30)).toBe(1);
  });

  it("a dungeon is heard at its way in from outside, and the land's air from within", () => {
    expect(entranceSites().length).toBe(worldLayout().dungeons.filter((d) => d.layout.doors.some((x) => x.b === null)).length);
    const w = entranceSites()[0]!;
    const out = planPlaces(view({ me: { x: w.x, y: w.y, z: w.z }, entrances: [w] }));
    expect(out.length).toBe(1);
    expect(out[0]!.at).not.toBeNull();
    const room = w.sites.layout.rooms[0]!;
    const inner = planPlaces(view({ me: { x: w.x, y: w.y, z: w.z }, inside: { sites: w.sites, room }, land: [['wind.mp3', 0.4]] }));
    expect(inner.some((x) => x.file === 'amb/wind')).toBe(true);
  });

  it('a thing sounds when it says: while the horror lives, after, in the fight, out of it, or in its later phases', () => {
    const [live, fight, dead] = [CALM, { ...CALM, engaged: true, roused: 0.5 }, { dead: true, engaged: false, roused: 0 }];
    expect([undefined, 'living', 'after', 'fight', 'calm'].map((w) => sounding(w as never, live))).toEqual([true, true, false, false, true]);
    expect([undefined, 'living', 'after', 'fight', 'calm'].map((w) => sounding(w as never, fight))).toEqual([true, true, false, true, false]);
    expect([undefined, 'living', 'after', 'fight', 'calm'].map((w) => sounding(w as never, dead))).toEqual([true, false, true, false, false]);
    expect(sounding('living', fight, [0.6, 1])).toBe(false);
    expect(sounding('living', { ...fight, roused: 0.7 }, [0.6, 1])).toBe(true);
  });

  it('a thing already heard is not dropped for one a hair louder', () => {
    const crowded = arenaSites().map((s) => ({ s, n: s.things.filter((t) => held(t.thing)).length })).sort((a, b) => b.n - a.n)[0]!.s;
    const plan = (me: { x: number; z: number }, keys: ReadonlySet<string>): string[] => planPlaces(view({ me: { x: me.x, y: crowded.y, z: me.z }, arenas: [crowded], held: keys })).map((w) => w.key).sort();
    const first = plan({ x: crowded.x + 3, z: crowded.z }, new Set());
    expect(plan({ x: crowded.x + 3.2, z: crowded.z }, new Set(first))).toEqual(first);
  });
});

describe('what goes by, what shakes, and what is seen', () => {
  it('a haunt keeps its way: overhead stays overhead, one far off stays far, one from below comes up', () => {
    const me = { x: 5, y: 2, z: -3 };
    for (let k = 0; k <= 1; k += 0.1) {
      expect(pathOf('over', k, me, 1).y).toBeGreaterThan(me.y + 4);
      const far = pathOf('past', k, me, 1);
      expect(Math.hypot(far.x - me.x, far.z - me.z)).toBeGreaterThan(10);
      const round = pathOf('round', k, me, 1);
      expect(Math.hypot(round.x - me.x, round.z - me.z)).toBeCloseTo(PLACE.haunt.round, 5);
    }
    expect(pathOf('up', 1, me, 1).y).toBeGreaterThan(pathOf('up', 0, me, 1).y);
  });

  it('a haunt never comes in a fight, nor soon after one has entered, and a tread falls step by step along its way', () => {
    const recorded = vi.fn(() => true);
    const zone = [...worldLayout().dungeons].map((d) => dungeonSites(d.layout)!).flatMap((s) => s.zones).find((z) => z.sound.haunts?.some((h) => h.steps))!;
    const only = { ...zone, sound: { ...zone.sound, haunts: zone.sound.haunts!.filter((h) => h.steps) } };
    const haunts = createHaunts({ e: {}, recorded, listener: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 } } as unknown as AtmAudioContext);
    const me = { x: 0, y: 0, z: 0 };
    const run = (from: number, to: number, fighting: boolean): void => {
      for (let t = from; t < to; t += 0.05) {
        haunts.at(only, null, fighting, false, t);
        haunts.update(t, me);
      }
    };
    run(0, PLACE.haunt.first[0] - 1, false);
    expect(recorded).not.toHaveBeenCalled();
    run(PLACE.haunt.first[0] - 1, 400, true);
    expect(recorded).not.toHaveBeenCalled();
    run(400, 700, false);
    expect(recorded.mock.calls.length).toBeGreaterThanOrEqual(3);
  });

  it('a hall struck again and again answers less each time, and rests', () => {
    const worn = createWeariness();
    const first = worn(0);
    expect(first).toBe(1);
    expect(worn(0.1)).toBe(0); // (too soon)
    const second = worn(1);
    expect(second).toBeLessThan(first);
    expect(worn(2)).toBeLessThan(second);
    expect(worn(60)).toBeCloseTo(1, 1);
    expect(shaken(1, 0)).toBe(1);
    expect(shaken(1, PLACE.answer.range)).toBe(0);
  });

  it('a pendulum is heard on the swing it is seen to make, and what is seen is told once', () => {
    expect(beatAfter({ s: 2 }, 0)).toBe(2);
    expect(beatAfter({ s: 2 }, 2)).toBe(4);
    expect(beatAfter({ s: 2, at: 0.5 }, 0.4)).toBeCloseTo(0.5);
    takeSeen();
    tellSeen('drum', { x: 1, y: 2, z: 3 }, 1);
    expect(takeSeen()).toEqual([{ what: 'drum', at: { x: 1, y: 2, z: 3 }, share: 1 }]);
    expect(takeSeen()).toEqual([]);
    for (let i = 0; i < 100; i++) tellSeen('signal', { x: i, y: 0, z: 0 }, 0);
    expect(takeSeen().length).toBeLessThanOrEqual(32); // (nobody listening: it does not pile up)
  });
});

describe('the places as they are played (render/audio/atm/places.ts)', () => {
  const setUp = (s: StageSite, o: { audio?: ReturnType<typeof silent>; leap?: () => number | undefined } = {}) => {
    const g = createWorldGame();
    const recorded = vi.fn((..._a: unknown[]) => true);
    const yieldBeds = vi.fn();
    const sampler = { load: () => Promise.resolve(), forget: () => undefined, buffer: () => (o.audio ? { duration: 12 } : undefined), settled: () => true };
    const e = { ctx: o.audio?.ctx ?? null, placed: o.audio?.out, playing: 0 };
    const places = createPlaces({ e, g, sampler, recorded, yieldBeds, leap: o.leap ?? (() => undefined), listener: { x: s.x, y: s.y, z: s.z }, right: { x: 1, y: 0, z: 0 } } as unknown as AtmAudioContext);
    const pos = g.ecs.c.transform.get(g.player.id)!.pos;
    Object.assign(pos, { x: s.x, y: s.y, z: s.z });
    const frame = (t: number, paused = false): void => places.update({} as FxParams, t, {} as THREE.PerspectiveCamera, paused);
    const names = (): string[] => recorded.mock.calls.map((c) => c[0] as string);
    return { e, g, pos, recorded, yieldBeds, frame, names };
  };
  /** A WebAudio that sounds nothing, and says when each recording begun in it is to end. */
  const silent = () => {
    const param = () => ({ value: 0, setTargetAtTime: () => undefined, setValueAtTime: () => undefined, cancelScheduledValues: () => undefined });
    const node = () => {
      const n = { gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), ends: Infinity, connect: (to: unknown) => to, disconnect: () => undefined, start: () => undefined, stop: (at?: number) => void (n.ends = Math.min(n.ends, at ?? ctx.currentTime)) };
      return n;
    };
    const begun: ReturnType<typeof node>[] = [];
    const ctx = { currentTime: 0, createGain: node, createBiquadFilter: node, createStereoPanner: node, createBufferSource: () => (begun.push(node()), begun.at(-1)!) };
    return { ctx, begun, out: node() };
  };

  it('under a journey a place is left, and another come to, out of hearing, though the world and its clock stand still; behind a menu it goes on as it was', () => {
    const s = arenaSites().find((a) => a.id === 'cthulhu')!;
    const audio = silent();
    let leap: number | undefined;
    const wall = vi.spyOn(performance, 'now').mockReturnValue(0);
    try {
      const { pos, frame, yieldBeds } = setUp(s, { audio, leap: () => leap });
      const sounds = (): string[] => [...PLACES_NOW.sounding.keys()];
      frame(0);
      expect(sounds()).toContain(`bed:${s.id}`);
      const left = [...audio.begun];
      const sign = worldLayout().signs.find((x) => x.id === 'arkham_streets')!;
      Object.assign(pos, { x: sign.x, z: sign.z });

      wall.mockReturnValue(1000);
      frame(0, true); // (a menu: nobody has gone anywhere by it)
      expect(sounds()).toContain(`bed:${s.id}`);

      leap = LEAP;
      wall.mockReturnValue(2000);
      frame(0, true);
      expect(sounds()).not.toContain(`bed:${s.id}`);
      expect(yieldBeds.mock.lastCall![0]).toBe(1);
      audio.ctx.currentTime = LEAP + 0.01;
      wall.mockReturnValue(3000);
      frame(0, true);
      for (const src of left) expect(src.ends).toBeLessThanOrEqual(LEAP + 0.01);

      const { layout } = worldLayout().dungeons.find((d) => d.layout.def.id === 'witch_house')!;
      Object.assign(pos, { x: layout.rooms[0]!.x, y: layout.rooms[0]!.level, z: layout.rooms[0]!.z });
      wall.mockReturnValue(4000);
      frame(0, true);
      expect(sounds().filter((k) => k.startsWith('bed:'))).toHaveLength(1);
    } finally {
      wall.mockRestore();
    }
  });

  it("the horror's fight wakes its place, a blow shakes it, its fall is answered; the land's own beds sink beneath it", () => {
    const s = arenaSites().find((a) => a.id === 'cthulhu')!;
    const { g, frame, names, yieldBeds } = setUp(s);
    frame(0);
    expect(yieldBeds.mock.lastCall![0]).toBeCloseTo(PLACE.region);
    const boss = g.ecs.spawn();
    g.ecs.c.origin.set(boss, s.spawns[0]!);
    g.events.emit('BossEngaged', { entity: boss } as never);
    expect(names()).toContain(s.sound.wake);
    g.events.emit('BossEngaged', { entity: boss } as never);
    expect(names().filter((n) => n === s.sound.wake).length).toBe(1);
    g.events.emit('StrikeLanded', { at: { x: s.x + 4, y: s.y, z: s.z } } as never);
    expect(names().some((n) => n.startsWith('shared/shake_'))).toBe(true);
    for (const id of s.spawns) g.overworld!.slain.add(id);
    g.events.emit('Vanquished', { entity: boss, name: 'Cthulhu' } as never);
    expect(names()).toContain(s.sound.end);
  });

  it('what is seen in a court is heard there', () => {
    const s = arenaSites().find((a) => a.sound.seen?.some((x) => x.what === 'signal'))!;
    const { frame, recorded } = setUp(s);
    frame(0);
    recorded.mockClear();
    tellSeen('signal', { x: s.x + 6, y: s.y + 3, z: s.z }, 0.5);
    frame(1);
    const call = recorded.mock.calls.find((c) => c[0] === s.sound.seen!.find((x) => x.what === 'signal')!.id)!;
    expect((call[1] as { x: number }).x).toBeCloseTo(s.x + 6);
  });

  it("with the voices taken the place's own sounds give way, so that no warning wants for one; its answer to the fight does not", () => {
    const s = arenaSites().find((a) => a.sound.seen?.some((x) => x.what === 'signal'))!;
    const { e, g, frame, recorded, names } = setUp(s);
    frame(0);
    recorded.mockClear();
    e.playing = Math.ceil(AUDIO.polyphony * PLACE.voices.calm);
    tellSeen('signal', { x: s.x + 6, y: s.y + 3, z: s.z }, 0.5);
    frame(1);
    expect(names()).toEqual([]);
    const boss = g.ecs.spawn();
    g.ecs.c.origin.set(boss, s.spawns[0]!);
    g.events.emit('BossEngaged', { entity: boss } as never);
    expect(names()).toEqual([s.sound.wake]);
  });

  it('a horror with no script wakes its place once as it begins to hunt, not again and again, whatever other horrors are about', () => {
    const s = dungeon('curwen_catacombs').stages.at(-1)!;
    const { g, frame, names } = setUp({ ...s, y: worldLayout().dungeons.find((d) => d.layout.def.id === 'curwen_catacombs')!.layout.rooms.at(-1)!.level });
    const boss = g.ecs.spawn();
    g.overworld!.alive.set(s.spawns[0]!, boss);
    g.ecs.c.brain.set(boss, { state: 'idle' } as never);
    g.ecs.c.fight.set(g.ecs.spawn(), { engaged: false, script: { phases: [] } } as never); // (another's fight, not begun)
    frame(0);
    expect(names()).not.toContain(s.sound.wake);
    g.ecs.c.brain.get(boss)!.state = 'engage';
    for (let t = 1; t < 90; t += 0.3) frame(t);
    expect(names().filter((n) => n === s.sound.wake).length).toBe(1);
  });
});
