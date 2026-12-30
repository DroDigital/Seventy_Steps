import { afterEach, describe, expect, it, vi } from 'vitest';
import { locale, setLocale, story } from '../src/core/i18n';
import { emptyInput } from '../src/core/input';
import { candlesOf } from '../src/systems/candles';
import { gatePlace, signPlace, travel } from '../src/systems/checkpoints';
import { CLOSES, CLOSES_IN, LAST_FLIGHT, NAME_AFTER } from '../src/data/passage';
import { FALL, WORLD } from '../src/data/tuning';
import * as candles from '../src/systems/candles';
import { createWorldGame, stepGame } from '../src/systems/game';
import { createJourneys, DYING_MS, FALLEN_MS, gateCalled, UNMADE_MS } from '../src/ui/journeys';
import { epigraphHold, LINE_THERE } from '../src/data/uiMood';
import { sentencesOf } from '../src/ui/typeset';
import type { How, Veil } from '../src/ui/veil';
import type { Collider } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { ATTACK_IDS } from '../src/data/schema';
import { tipOf } from '../src/systems/deathNotes';
import { press, scriptedGame } from './helpers';
import { goTo, record, slay } from './worldHelpers';

/** A veil that covers only when told to, and says what it was asked. */
function fakeVeil() {
  let covered = false;
  let landing = false;
  let finish: (() => void) | null = null;
  let fill = 0;
  const asked: string[] = [];
  const hows: (How & { seconds?: number })[] = [];
  const veil: Veil = {
    cover: (words = '', seconds?: number, line?: string, how: How = {}) => (asked.push(line ? `cover ${words} · ${line}` : `cover ${words}`), hows.push({ ...how, seconds }), (fill = 0), new Promise<void>((r) => (finish = () => ((covered = true), r())))),
    lift: () => (asked.push('lift'), (covered = false), Promise.resolve()),
    back: () => (asked.push('back'), (covered = false), Promise.resolve()),
    darken: () => void (covered = true),
    hidden: () => undefined,
    settled: () => Promise.resolve(),
    progress: (share) => void (fill = Math.max(fill, share)),
    sees: () => undefined,
    hears: () => undefined,
    frame: () => undefined,
    get fill() {
      return fill;
    },
    get covered() {
      return covered;
    },
    get active() {
      return covered;
    },
    get bare() {
      return covered;
    },
    get landing() {
      return landing;
    },
    says: false,
  };
  return { veil, lands: (on: boolean) => void (landing = on), asked, hows, covers: async () => (finish?.(), await Promise.resolve()) };
}
/** What waits on what is done already comes to its turn. */
const flushed = async (): Promise<void> => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

let now = 0;
const at = (ms: number): void => void (now = ms);
vi.spyOn(performance, 'now').mockImplementation(() => now);
afterEach(() => at(0));

const pos = (g: ReturnType<typeof createWorldGame>) => g.ecs.c.transform.get(g.player.id)!.pos;

describe('journeys (ui/journeys.ts)', () => {
  /** Walked into the gate `hub_australia`, as far as its veil. */
  const enters = () => {
    const g = createWorldGame();
    const f = fakeVeil();
    const j = createJourneys(g, f.veil);
    const gate = gatePlace('hub_australia')!;
    goTo(g, gate.arrive.x, gate.arrive.z);
    stepGame(g, emptyInput());
    for (let i = 0; i < 400 && !g.player.gatePass; i++) {
      const p = pos(g);
      g.camera.yaw = g.camera.prevYaw = Math.atan2(gate.x - p.x, gate.z - p.z);
      const f = j.before({ ...emptyInput(), moveY: 1 });
      if (f) stepGame(g, f);
    }
    expect(g.player.gatePass).not.toBeNull();
    return { g, j, gate, ...f };
  };

  it('a gate walked into is a journey: this side of it goes into its mouth over the walk, in the light of the realm beyond, the world still stepping, and holds once they are through (round 60)', async () => {
    const { g, j, gate, asked, hows, covers } = enters();
    expect(asked).toEqual([`cover ${gateCalled(gate.id).toUpperCase()}`]); // the gate that is walked into: the realm beyond is named by its own card
    expect(hows[0]).toMatchObject({ way: 'gate', gate: gate.id });
    expect(hows[0]!.light).toHaveLength(3); // the far realm's light
    expect(hows[0]!.seconds).toBeLessThan(g.player.gatePass!.frames / 60 - 0.3); // (and its last pixels are in before the walk is done)
    expect(j.busy).toBe(true);
    expect(j.still).toBe(false); // the walk on into the light goes on under it
    for (let i = 0; i < 400; i++) {
      const f = j.before(emptyInput());
      if (f) stepGame(g, f);
    }
    expect(g.player.gatePass).toMatchObject({ frame: g.player.gatePass!.frames - 1 }); // its last step waits until nothing of this side is seen (2026-12-28)
    await covers();
    while (g.player.gatePass) stepGame(g, j.before(emptyInput()) ?? emptyInput());
    expect(pos(g)).toMatchObject({ x: gatePlace(gate.to)!.arrive.x, z: gatePlace(gate.to)!.arrive.z });
    expect(j.before(emptyInput())).toEqual(emptyInput()); // then as any journey: one step on arrival...
    expect(j.before(emptyInput())).toBeNull(); // ...and the world waits while the far side is made
  });

  it('one who falls on the last steps into a gate has died, and wakes from under the veil (2026-12-28): the world goes on into death at once, and not as the gate\'s for as long as a fall is seen elsewhere (2026-12-30)', async () => {
    const { g, j, asked, hows, covers } = enters();
    const respawned = record(g, 'Respawned');
    const id = g.player.id;
    const a = g.ecs.c.actor.get(id)!;
    g.ecs.c.health.get(id)!.hp = 0;
    Object.assign(a, { move: 'death', frame: 0 });
    g.events.emit('Died', { entity: id, killer: null, at: { ...pos(g) } });
    for (let i = 0; i < 5; i++) stepGame(g, j.before(emptyInput()) ?? emptyInput());
    expect(g.player.gatePass).toBeNull();
    j.update(0);
    expect(asked[1]).toMatch(/^cover MISKATONIC QUAD · \S/);
    expect(hows[1]).toMatchObject({ way: 'death' });
    expect(hows[1]!.lull! * 1000).toBeGreaterThan(UNMADE_MS); // (that has the water to itself)
    await covers();
    at(DYING_MS + 100);
    j.update(0);
    expect(asked).toHaveLength(2); // (it is said once, and nothing draws back: they are not to be seen lying there and then not)
    for (let i = 0; i < 400 && !respawned.length; i++) {
      const f = j.before(emptyInput());
      if (f) stepGame(g, f);
    }
    expect(respawned).toHaveLength(1);
    j.update(0);
    at(DYING_MS + 1200);
    j.update(0);
    await flushed();
    expect(asked).toHaveLength(2); // (the name came late, and is to be read as long as another death's)
    at(DYING_MS + 100 + FALLEN_MS + 100);
    j.update(0);
    await flushed();
    expect(asked).toHaveLength(2); // (and so is what the blow teaches, under it: 2026-12-29)
    at(DYING_MS + 100 + FALLEN_MS + epigraphHold(asked[1]!.split(' · ')[1]!));
    j.update(0);
    await flushed();
    expect(asked.at(-1)).toBe('lift');
  });

  it('a walk that a fight ends is no journey: the veil draws back as soon as they do, and they are free (2026-12-30)', () => {
    const { g, j, asked } = enters();
    stepGame(g, j.before(emptyInput()) ?? emptyInput());
    j.update(0);
    expect(asked).toHaveLength(1);
    const { x, z } = pos(g);
    g.player.gatePass!.back = { from: { x, z }, to: { x, z: z + 1 }, frame: 0, frames: 12 };
    j.update(0);
    expect([asked.at(-1), j.busy]).toEqual(['back', false]);
    j.update(0);
    expect(asked).toHaveLength(2);
  });

  it('each goes its own way: across the land, down into the dream, into death; and out of the world to the title, which stands still meanwhile (2026-12-28)', async () => {
    const g = createWorldGame();
    const { veil, hows, covers } = fakeVeil();
    createJourneys(g, veil).go('ARKHAM', () => undefined);
    createJourneys(g, veil).go('THE WOOD', () => undefined, 'A line of its own.');
    expect(hows.map((h) => h.way)).toEqual(['travel', 'dream']);
    const j = createJourneys(g, veil);
    const left = vi.fn();
    j.leave(left);
    expect(hows[2]!.way).toBe('title');
    expect([j.busy, j.still, j.before(emptyInput())]).toEqual([true, true, null]);
    expect(left).not.toHaveBeenCalled();
    await covers();
    await flushed();
    expect(left).toHaveBeenCalledOnce();
    expect(j.still).toBe(true); // (nothing goes on in a world that has been left)
  });

  it('a jump waits under the veil: the world stands still while it covers, takes a step on arrival, waits for the chunks, then the veil lifts', async () => {
    const g = createWorldGame();
    g.overworld!.discovered.add('arkham_streets');
    const { veil, asked, covers } = fakeVeil();
    const j = createJourneys(g, veil);
    j.go('ARKHAM', () => travel(g, 'arkham_streets'));
    expect(asked).toEqual(['cover ARKHAM']);
    expect(j.before(emptyInput())).toBeNull();
    expect(pos(g).x).not.toBeCloseTo(signPlace('arkham_streets')!.rest.x);
    await covers();
    expect(pos(g)).toMatchObject({ x: signPlace('arkham_streets')!.rest.x, z: signPlace('arkham_streets')!.rest.z });
    expect(j.before(press('light'))).toEqual(emptyInput()); // one step without the investigator's hand...
    expect(j.before(emptyInput())).toBeNull(); // ...then the world waits in the dark
    expect(j.budget).toBeGreaterThan(10);
    j.update(6); // its first frame: the hold's clock starts, six chunk jobs pending
    at(2000);
    j.update(3); // chunks still building
    expect(asked).toEqual(['cover ARKHAM']);
    j.update(0);
    await flushed();
    expect(asked).toEqual(['cover ARKHAM', 'lift']);
    expect(j.still).toBe(false);
  });

  it('a journey with its own line (the descent) says it, and holds until it can be read (round 17)', async () => {
    const g = createWorldGame();
    g.overworld!.discovered.add('arkham_streets');
    const { veil, asked, covers } = fakeVeil();
    const j = createJourneys(g, veil);
    j.go('ARKHAM', () => travel(g, 'arkham_streets'), 'A line of its own.');
    expect(asked).toEqual(['cover ARKHAM · A line of its own.']);
    await covers();
    j.before(emptyInput());
    j.update(0); // its first frame: nothing to build
    at(2000);
    j.update(0);
    expect(asked).toHaveLength(1); // a journey without a line would have lifted by now
    at(3500);
    j.update(0);
    await flushed();
    expect(asked.at(-1)).toBe('lift');
  });

  it('E at a gate is not a journey: no veil falls and the key goes on to the world, which does nothing with it (round 60)', () => {
    const g = createWorldGame();
    const gate = worldLayout().gates[0];
    const back = (WORLD.reach - 0.7) / WORLD.gateArrive;
    goTo(g, gate.x + (gate.arrive.x - gate.x) * back, gate.z + (gate.arrive.z - gate.z) * back);
    const before = { ...pos(g) };
    const { veil, asked } = fakeVeil();
    const j = createJourneys(g, veil);
    expect(j.before(press('interact'))?.pressed.interact).toBe(true);
    expect([asked, j.busy]).toEqual([[], false]);
    expect(pos(g)).toMatchObject({ x: before.x, z: before.z });
  });

  it('dying, the veil falls and the death throes wait for it before the respawn', async () => {
    const { g, deepOne } = scriptedGame();
    const { veil, asked, hows, covers } = fakeVeil();
    const j = createJourneys(g, veil);
    const respawned = record(g, 'Respawned');
    slay(g, deepOne);
    at(DYING_MS - 100);
    j.update(0);
    expect(asked).toEqual([]); // the fall shows first, UNMADE over it (round 14)
    at(DYING_MS + 100);
    j.update(0);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatch(/^cover THE ELDER SIGN · \S/); // in the dark, where UNMADE stood alone before it, what the last blow teaches is read (round 54)
    expect(hows[0]!.way).toBe('death');
    for (let i = 0; i < 400; i++) {
      const input = j.before(emptyInput());
      if (input) stepGame(g, input);
    }
    expect(respawned).toEqual([]); // held at the last of the fall
    await covers();
    for (let i = 0; i < 5; i++) {
      const input = j.before(emptyInput());
      if (input) stepGame(g, input);
    }
    expect(respawned).toHaveLength(1);
    at(DYING_MS + 2100);
    j.update(0);
    at(DYING_MS + 3100);
    j.update(0);
    await flushed();
    expect(asked.at(-1)).not.toBe('lift'); // what the blow teaches stands until it can be read (2026-12-29: it had nine tenths of a second)...
    at(DYING_MS + 2100 + NAME_AFTER.death * 1000 + epigraphHold(asked[0].split(' · ')[1]));
    j.update(0);
    await flushed();
    expect(asked.at(-1)).toBe('lift');
  });

  it('...and whoever has read it goes on with any button, once the line is wholly there (2026-12-29)', async () => {
    const { g, deepOne } = scriptedGame();
    const { veil, asked, covers } = fakeVeil();
    const j = createJourneys(g, veil);
    slay(g, deepOne);
    at(DYING_MS + 100);
    j.update(0);
    for (let i = 0; i < 400; i++) {
      const input = j.before(emptyInput());
      if (input) stepGame(g, input);
    }
    await covers();
    for (let i = 0; i < 5; i++) {
      const input = j.before(emptyInput());
      if (input) stepGame(g, input);
    }
    const dark = DYING_MS + 1400;
    at(dark);
    j.update(0); // the hold's clock starts
    const there = dark + NAME_AFTER.death * 1000 + LINE_THERE; // (the words come a little after the dark is whole)
    at(there - 50);
    expect(j.before(press('dodge'))).toBeNull(); // a roll still mashed from the fight does not take it away unread
    at(there + 20);
    j.update(0);
    await flushed();
    expect(asked.at(-1)).not.toBe('lift');
    expect(j.before(press('light'))).toBeNull();
    j.update(4); // the ground they wake on is not whole yet: it waits for that as ever
    await flushed();
    expect(asked.at(-1)).not.toBe('lift');
    j.update(0);
    await flushed();
    expect(asked.at(-1)).toBe('lift');
  });

  it('a fall whose line is read on the page that asks where to rise holds no longer for a journey broken off before it', async () => {
    const kept = new Map<string, string>(); // (where the epigraphs already said are kept: without it none is)
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
    const g = createWorldGame();
    const { veil, asked, covers } = fakeVeil();
    const j = createJourneys(g, veil);
    const gate = gatePlace('hub_australia')!;
    g.events.emit('GateEntering', { gate: gate.id, x: gate.x, z: gate.z, frames: 60 }); // a walk into a gate, whose realm's epigraph takes seconds to read, broken off by a fight
    j.update(0);
    expect(asked).toEqual([expect.stringMatching(/^cover .+ · \S/), 'back']);
    vi.unstubAllGlobals();
    const candle = candlesOf()[0];
    g.overworld!.candles.add(candle.id);
    goTo(g, candle.x, candle.z);
    g.player.ask = true;
    g.events.emit('Died', { entity: g.player.id, killer: null, at: pos(g) });
    at(DYING_MS + 100);
    j.update(0);
    expect(asked.at(-1)).toBe('cover '); // the page stands on the dark, and nothing is written on it
    await covers();
    g.events.emit('Respawned', { entity: g.player.id });
    j.before(emptyInput());
    const dark = DYING_MS + 2000;
    at(dark);
    j.update(0);
    at(dark + 1000);
    j.update(0);
    await flushed();
    expect(asked.at(-1)).toBe('lift');
  });
});

describe('over an edge (2026-12-30)', () => {
  /** On the lip of a pit, on flat ground, and then over it. */
  const falls = () => {
    const g = createWorldGame();
    const f = fakeVeil();
    const j = createJourneys(g, f.veil);
    const home = g.player.checkpoint;
    const pit: Collider = { kind: 'box', fall: true, min: { x: home.x + 10, y: -9, z: home.z - 3 }, max: { x: home.x + 16, y: 9, z: home.z + 3 } };
    g.world = { ground: () => 0, colliders: [pit], off: new Set(), contain: () => {} };
    goTo(g, home.x + 13, home.z);
    const died = record(g, 'Died');
    const respawned = record(g, 'Respawned');
    const step = (): void => {
      const input = j.before(emptyInput());
      if (input) stepGame(g, input);
      j.update(0);
    };
    for (let i = 0; i < 5 && !g.player.falling; i++) step();
    expect(g.player.falling).not.toBeNull();
    return { g, j, died, respawned, step, ...f };
  };

  it('they fall out of the world: it begins to go while they fall, is gone at the foot of it, and is not made to go twice', async () => {
    const { g, j, died, respawned, step, asked, hows, covers } = falls();
    for (let i = 0; i < 60 && !asked.length; i++) step();
    expect(g.player.falling!.frame).toBe(FALL.goes);
    expect(asked[0]).toMatch(/^cover MISKATONIC QUAD · \S/); // what an edge teaches, and where they wake
    expect(hows[0]!.way).toBe('fall');
    expect(hows[0]!.seconds! + LAST_FLIGHT * CLOSES.fall.life).toBeCloseTo((FALL.frames - FALL.goes) / 60);
    expect([j.busy, j.still]).toEqual([true, false]); // they go on falling under it
    expect(died).toHaveLength(0);
    for (let i = 0; i < 100 && !died.length; i++) step();
    expect(died).toHaveLength(1);
    await covers();
    at(DYING_MS + 100);
    for (let i = 0; i < 400 && !respawned.length; i++) step();
    expect(respawned).toHaveLength(1);
    expect(asked).toHaveLength(1);
    at(DYING_MS + FALLEN_MS); // UNMADE has only just gone: the name is there to be read
    step();
    await flushed();
    expect(asked).not.toContain('lift');
    at(DYING_MS + FALLEN_MS + 200);
    step();
    await flushed();
    expect(asked).not.toContain('lift'); // (and what the edge teaches, under it, takes longer to read: 2026-12-29)
    at(DYING_MS + 100 + FALLEN_MS + epigraphHold(asked[0]!.split(' · ')[1]!));
    step();
    await flushed();
    expect(asked.at(-1)).toBe('lift');
  });

  it('a picture that is slow to go is waited for at the foot of it, as at any death', () => {
    const { died, respawned, step } = falls();
    for (let i = 0; i < 500; i++) step();
    expect(died).toHaveLength(1);
    expect(respawned).toHaveLength(0);
  });

  it('where a candle reaches the fall it is asked where to rise: no place is named, and nothing waits for a name', async () => {
    const { g, step, asked, covers } = falls();
    g.player.ask = true;
    const pos = g.ecs.c.transform.get(g.player.id)!.pos;
    vi.spyOn(candles, 'candleFor').mockReturnValue({ x: pos.x + 2, z: pos.z, yaw: 0, wall: 'w' } as never);
    for (let i = 0; i < 60 && !asked.length; i++) step();
    expect(asked).toEqual(['cover ']);
    await covers();
    vi.mocked(candles.candleFor).mockRestore();
  });
});

describe('loading under the veil (playtest round 10)', () => {
  const arrived = (ready?: () => Promise<void>) => {
    const g = createWorldGame();
    const f = fakeVeil();
    f.veil.darken();
    const j = createJourneys(g, f.veil, ready);
    return { g, j, ...f };
  };

  it('the line fills on from what the making filled before the hold, as the chunks about the arrival stand', () => {
    const { veil, j } = arrived();
    veil.progress(0.5); // the game's own making
    j.arrive();
    j.update(8);
    expect(veil.fill).toBeCloseTo(0.5);
    j.update(4);
    expect(veil.fill).toBeCloseTo(0.75);
    j.update(0);
    expect(veil.fill).toBe(1);
  });

  it('what is left to make only farther out, in the mist, is not told on the line, and holds the journey no longer than a moment (2026-12-28)', async () => {
    const { veil, j, asked } = arrived();
    veil.progress(0.5);
    j.arrive();
    j.update(6, 2); // four jobs about the arrival, two sites farther out
    expect(veil.fill).toBeCloseTo(0.5);
    j.update(4, 2);
    expect(veil.fill).toBeCloseTo(0.75);
    j.update(2, 2);
    expect(veil.fill).toBe(1);
    at(1700);
    j.update(1, 1);
    await flushed();
    expect(asked).not.toContain('lift');
    at(1900);
    j.update(1, 1);
    await flushed();
    expect(asked).toContain('lift');
  });

  it('and does not wait for them at all once they are made', async () => {
    const { j, asked } = arrived();
    j.arrive();
    j.update(2, 2);
    at(1000);
    j.update(0, 0);
    await flushed();
    expect(asked).toContain('lift');
  });

  it('what is seen in the dark comes to its end before the other place does (2026-12-28)', async () => {
    let whole = (): void => undefined;
    const { j, asked, veil } = arrived(() => Promise.resolve());
    veil.settled = () => new Promise<void>((r) => (whole = r));
    j.arrive();
    j.update(0);
    at(1000);
    j.update(0);
    await flushed();
    expect(asked).not.toContain('lift'); // (the world is ready; the last of the seventy is not down yet)
    expect(j.still).toBe(true);
    whole();
    await flushed();
    expect(asked).toContain('lift');
  });

  it('the hold counts from its first frame, so a slow making does not rob the chunks of their time', async () => {
    const { j, asked } = arrived();
    j.arrive();
    at(5000); // the making took five seconds
    j.update(3);
    at(8000);
    j.update(3);
    await flushed();
    expect(asked).not.toContain('lift'); // three seconds of building so far: they wait on
    at(9100);
    j.update(3);
    await flushed();
    expect(asked).toContain('lift'); // at most four
  });

  it('the world is made ready to be seen (its shaders) before the veil lifts, standing still meanwhile', async () => {
    let done = (): void => undefined;
    const ready = vi.fn(() => new Promise<void>((r) => (done = r)));
    const { j, asked } = arrived(ready);
    const reveal = vi.fn();
    j.arrive(reveal);
    expect(j.before(emptyInput())).toEqual(emptyInput()); // the one step on arrival...
    j.update(0);
    at(1000);
    expect(j.before(emptyInput())).toBeNull(); // ...then it waits
    j.update(0);
    expect(ready).toHaveBeenCalledOnce();
    expect(asked).not.toContain('lift');
    expect(j.before(emptyInput())).toBeNull(); // still, while it is made ready
    expect(j.still).toBe(true);
    done();
    await flushed();
    expect(asked).toEqual(['lift']);
    expect(reveal).toHaveBeenCalledOnce();
    expect(j.still).toBe(false);
  });
});

describe('what is said on the way', () => {
  const was = locale();
  afterEach(() => setLocale(was));

  it('a gate is called what it is, and no more, in every language: where it leads is a note for the map', () => {
    for (let l = 0; l < 4; l++) {
      setLocale(l);
      for (const { id } of worldLayout().gates) {
        const name = gateCalled(id);
        expect(name.length, `${id} in ${l}`).toBeGreaterThan(3);
        expect(name, `${id} in ${l}`).not.toMatch(/[()]/);
      }
    }
    setLocale(0);
    expect(['innsmouth_alert', 'dream_wood_gate', 'dream_deeper', 'vermont_cylinder'].map(gateCalled)).toEqual(['The Alert', 'Gate of Deeper Slumber', 'Gate of Deeper Slumber', 'Brain Cylinder']);
  });

  it('UNMADE stands on while the world is unmade behind it, and has begun to go before nothing of that is left', () => {
    expect(UNMADE_MS).toBeGreaterThan(DYING_MS);
    expect(UNMADE_MS).toBeLessThan(DYING_MS + CLOSES_IN.death * 1000);
  });

  it('keeps each sentence of what is taught whole, in every language, and loses no letter by it (2026-12-29)', () => {
    expect(sentencesOf('It comes down where it stands. The weight lands late: roll to the side as it does.')).toEqual(['It comes down where it stands.', 'The weight lands late: roll to the side as it does.']);
    expect(sentencesOf('Es holt aus… dann erst schlägt es zu. „Zurück!“ Und zur Seite.')).toEqual(['Es holt aus… dann erst schlägt es zu.', '„Zurück!“', 'Und zur Seite.']);
    expect(sentencesOf('Il recule ? Suivez-le. « Non ! » Attendez.')).toEqual(['Il recule ?', 'Suivez-le.', '« Non ! »', 'Attendez.']);
    expect(sentencesOf('¿Se aparta? ¡Sígalo!')).toEqual(['¿Se aparta?', '¡Sígalo!']);
    for (let l = 0; l < 4; l++) {
      setLocale(l);
      for (const move of ATTACK_IDS) {
        const line = story(tipOf(move)!);
        const said = sentencesOf(line);
        expect(said.join(' '), `${move}, ${l}`).toBe(line);
        expect(said.every((x) => x.length > 2), `${move}, ${l}: ${said.join(' | ')}`).toBe(true);
      }
    }
    setLocale(0);
  });
});
