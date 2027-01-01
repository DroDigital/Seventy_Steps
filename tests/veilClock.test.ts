/**
 * The veil's clock (ui/veil.ts, docs/VEIL.md): the world comes apart over the water and is gone before a journey is made; the other place comes together
 * about the lantern; a late frame skips nothing that is to be seen, and a slow machine is not held by it for ever; a journey begun too soon, or come to
 * nothing, leaves no half of a world behind; and the water is told each of these things once, in time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOSES, CLOSES_IN, LAST_FLIGHT, LIGHTS_BEFORE, LULL, NAME_AFTER, OPENS, OPENS_AFTER, OPENS_BEYOND, OPENS_IN, TURNS_BACK, type WayId } from '../src/data/passage';
import { PLAYER_MOVES } from '../src/data/moves';
import { LANDS, type Walks } from '../src/render/deep/walker';
import type { Stand } from '../src/render/passage';
import type { JourneyEar } from '../src/render/audio/journeyAudio';
import type { GateSeen, Sight } from '../src/render/sight';
import type { Deep } from '../src/ui/deep';
import { FALLEN_MS, UNMADE_MS } from '../src/ui/journeys';
import { createVeil, type Veil } from '../src/ui/veil';
import type { VeilWords } from '../src/ui/veilWords';

let clock = 0;
beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const FLAME = { x: 3, y: 1.1, z: -4 };
/** A veil with a water, words and a world that only write down what they are told. */
function scene(world: Partial<Sight> = {}) {
  const told: string[] = [];
  let awake = false;
  let tread = (_foot: 1 | -1, _far: number): void => undefined;
  const deep = {
    begin: vi.fn((how: { way: string }, over = false) => (told.push(`begin ${how.way}${over ? ' over the page' : ''}`), void (awake = true))),
    turns: vi.fn((how: { way: string }) => void told.push(`turns ${how.way}`)),
    back: vi.fn((_seconds: number) => void told.push('back')),
    gate: vi.fn(() => void told.push('gate')),
    mouth: vi.fn(),
    burns: vi.fn(),
    stir: vi.fn(() => void told.push('stir')),
    shut: vi.fn(() => void told.push('shut')),
    kindle: vi.fn(),
    given: vi.fn(() => void told.push('given')),
    treads: vi.fn((heard: (foot: 1 | -1, far: number) => void) => void (tread = heard)),
    lift: vi.fn(() => void told.push('lift')),
    rest: vi.fn(() => (awake && told.push('rest'), void (awake = false))),
    again: vi.fn(() => Promise.resolve()),
    get awake() {
      return awake;
    },
    set awake(on) {
      awake = on;
    },
  };
  const words = { say: vi.fn((name: string, line?: string) => void told.push(line ? `say ${name} · ${line}` : `say ${name}`)), come: vi.fn(() => void told.push('come')), go: vi.fn(() => void told.push('go')), hide: vi.fn(), stays: false };
  const sight = { passage: { stand: null as Stand | null }, seen: () => ({ x: 0.4, y: 0.8, metre: 0.06 }), flame: () => ({ ...FLAME }), who: () => ({ x: 0, y: 0, z: 0, around: 0.8, tall: 2 }), roofed: () => false, stress: () => 0.2, gate: () => null, ...world } satisfies Sight;
  const veil = createVeil(() => deep as unknown as Deep, words satisfies VeilWords);
  veil.sees(sight);
  told.length = 0;
  return { veil, deep, words, sight, told, stand: () => sight.passage.stand, trodden: (foot: 1 | -1, far: number) => tread(foot, far) };
}
/** An ear that writes down what it is told, and how far under the world is by then. */
function listens(veil: Veil) {
  const heard: string[] = [];
  const under: number[] = [];
  const ear: JourneyEar = {
    closes: (way, seconds) => void heard.push(`closes ${way} ${seconds.toFixed(2)}`),
    turns: () => void heard.push('turns'),
    shuts: () => void heard.push('shuts'),
    opens: (way) => void heard.push(`opens ${way}`),
    whole: () => void heard.push('whole'),
    sinks: (k) => void under.push(k),
    steps: (foot, far) => void heard.push(`step ${foot} ${far}`),
  };
  veil.hears(ear);
  return { heard, under };
}
const frame = (veil: Veil, ms = 1000 / 60): void => {
  clock += ms;
  veil.frame(clock);
};
/** Frames until `done`, `each` after every one; the seconds they took. */
const until = (veil: Veil, done: () => boolean, each?: () => void, ms = 1000 / 60): number => {
  const from = clock;
  while (!done() && clock - from < 60_000) {
    frame(veil, ms);
    each?.();
  }
  return (clock - from) / 1000;
};
const flushed = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};
const nothing = (s: Stand | null): boolean => !!s && s.go === 1 && s.at > s.long + s.look.life;

/** A gate, seen from before its face, and its twin from out of it. */
const gateSeen = (over: Partial<GateSeen> = {}): GateSeen => ({
  heart: { x: 7, y: 2.2, z: 9 }, faces: { x: 0.6, z: 0.8 },
  eye: () => ({ at: [0, 2, 5], turn: 0, tilt: 0, roll: 0, focal: 0.77 }), beyond: () => ({ at: [0, 2, 2.8], turn: Math.PI, tilt: 0, roll: 0, focal: 0.77 }),
  pane: () => ({ time: 9, turn: 1, wake: 1, flare: 0, touch: 0, seen: 1, body: [0, 1, 0] }), walks: () => null, lit: { sky: [0, 0, 1], lamp: [1, 1, 0], mist: [0, 1, 0], edge: [0.4, 0, 0.7] },
  opening: { corners: [[-1, 0], [1, 0], [1, 3], [-1, 3]] } as unknown as GateSeen['opening'], land: Promise.resolve(null), ...over,
});

describe('a journey', () => {
  it('takes the world apart, and is made only once nothing of it stands and that has been seen', async () => {
    const { veil, stand, told, deep } = scene();
    let covered = false;
    void veil.cover('ARKHAM', undefined, 'A line.').then(() => (covered = true));
    expect(told).toEqual(['say ARKHAM · A line.', 'begin travel']);
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'travel', flame: [0.4, 0.8], stress: 0.2 });
    expect([veil.active, veil.bare, veil.covered]).toEqual([true, true, false]);
    let last = 0;
    let seenGone = 0;
    const took = until(veil, () => veil.covered, () => {
      const s = stand()!;
      if (nothing(s)) return void seenGone++;
      expect(s).toMatchObject({ go: 1, long: CLOSES_IN.travel, heart: FLAME, look: CLOSES.travel });
      expect(s.at).toBeGreaterThan(last);
      last = s.at;
      if (s.at < s.long) expect(told).not.toContain('shut');
    });
    await flushed();
    expect(covered).toBe(true);
    expect(seenGone).toBe(2); // (a frame of nothing, and the one that finds it shown)
    expect(took).toBeCloseTo(CLOSES_IN.travel + LAST_FLIGHT * CLOSES.travel.life, 1);
    expect(told).toEqual(['say ARKHAM · A line.', 'begin travel', 'stir', 'shut', 'come']);
  });

  it.each(['travel', 'gate', 'death', 'dream', 'fall'] as const satisfies readonly WayId[])('by %s sends the first light out behind the last of the world, and says where we are going once the flame is past it: all of it before a journey is made', (way) => {
    const { veil, stand, told } = scene({ gate: () => gateSeen() });
    void veil.cover('ARKHAM', undefined, undefined, { way, gate: way === 'gate' ? 'hub_australia' : undefined });
    const when: Record<string, number> = {};
    const long = CLOSES_IN[way];
    until(veil, () => veil.covered, () => {
      const s = stand()!;
      for (const what of ['stir', 'shut', 'come']) if (told.includes(what)) when[what] ??= nothing(s) ? long + LAST_FLIGHT * CLOSES[way].life : s.at;
    });
    expect(when.stir).toBeCloseTo(long - LIGHTS_BEFORE, 1);
    expect(when.shut).toBeCloseTo(long, 1);
    expect(when.come).toBeCloseTo(Math.min(long + NAME_AFTER[way], long + LAST_FLIGHT * CLOSES[way].life), 1);
  });

  it('and brings the other place together about the lantern, once it has been drawn unseen and the water knows where that hangs', async () => {
    const { veil, stand, told, deep, sight } = scene();
    void veil.cover('ARKHAM');
    until(veil, () => veil.covered);
    told.length = 0;
    let [flame, whole] = [{ x: 90, y: 2, z: 50 }, false];
    sight.flame = () => ({ ...flame });
    void veil.lift().then(() => (whole = true));
    expect(told).toEqual(['go']);
    expect(veil.covered).toBe(false); // its frames are drawn from here on...
    frame(veil, 900); // ...the first of them long in coming
    expect(nothing(stand())).toBe(true);
    expect(deep.lift).not.toHaveBeenCalled();
    flame = { x: 91, y: 2, z: 50 }; // (a scene that begins with it has its camera from the second)
    frame(veil);
    expect(deep.lift).toHaveBeenCalledWith([0.4, 0.8]);
    flame = { x: 95, y: 2, z: 50 }; // (it is walking on already)
    let [waited, last, back] = [0, 0, 0];
    const from = clock;
    until(veil, () => !veil.active, () => {
      const s = stand();
      if (nothing(s)) return void (waited = (clock - from) / 1000);
      if (s) {
        expect(s).toMatchObject({ go: -1, long: OPENS_IN, heart: { x: 91, y: 2, z: 50 }, look: OPENS });
        expect(s.at).toBeGreaterThan(last);
        last = s.at;
        if (!veil.bare && !back) back = s.at / s.long;
      }
    });
    await flushed();
    expect(waited).toBeCloseTo(OPENS_AFTER.travel, 1);
    expect(back).toBeGreaterThan(0.55); // the bars come back once most of it stands
    expect(back).toBeLessThan(0.75);
    expect(whole).toBe(true);
    expect(stand()).toBeNull(); // the picture itself, and not a pass more than that
    expect(told).toEqual(['go', 'lift', 'rest']);
  });

  it('skips nothing for a frame that came late, and is not for ever about it on a machine that has only such', () => {
    const { veil, stand } = scene();
    void veil.cover('ARKHAM');
    frame(veil);
    const before = stand()!.at;
    frame(veil, 1500);
    expect(stand()!.at - before).toBeCloseTo(1 / 12);
    const slow = scene();
    void slow.veil.cover('ARKHAM');
    expect(until(slow.veil, () => slow.veil.covered, undefined, 700)).toBeLessThan(8);
    void slow.veil.lift();
    expect(until(slow.veil, () => !slow.veil.active, undefined, 700)).toBeLessThan(8);
  });

  it('begins anew each time: another rift, another place in the sky', () => {
    const { veil, stand } = scene();
    const seen = [0, 1, 2].map(() => {
      void veil.cover('ARKHAM');
      frame(veil);
      const { seed, eye } = stand()!;
      expect(eye[0]).toBeGreaterThan(0.35);
      expect(eye[0]).toBeLessThan(0.65);
      expect(eye[1]).toBeGreaterThan(0.68);
      expect(eye[1]).toBeLessThan(0.8);
      until(veil, () => veil.covered);
      void veil.lift();
      until(veil, () => !veil.active);
      return `${seed} ${eye.join()}`;
    });
    expect(new Set(seen).size).toBe(3);
  });
});

describe('a journey that is not like the others', () => {
  it('begun while the world still comes together lets it be whole first, and hurries that', async () => {
    const { veil, stand, told } = scene();
    void veil.cover('ARKHAM');
    until(veil, () => veil.covered);
    let [lifted, covered] = [false, false];
    void veil.lift().then(() => (lifted = true));
    for (let i = 0; i < 30; i++) frame(veil);
    const at = stand()!.at;
    void veil.cover('KADATH').then(() => (covered = true));
    await flushed();
    expect([lifted, covered]).toEqual([true, false]);
    frame(veil);
    expect(stand()!.at - at).toBeCloseTo(3 / 60);
    told.length = 0;
    until(veil, () => veil.covered);
    await flushed();
    expect(covered).toBe(true);
    expect(told).toEqual(['rest', 'begin travel', 'stir', 'shut', 'come']);
  });

  it('that comes to nothing goes back the way it came, and leaves the world whole', async () => {
    const { veil, stand, told } = scene();
    void veil.cover('ARKHAM');
    for (let i = 0; i < 30; i++) frame(veil);
    let [last, whole] = [stand()!.at, false];
    void veil.lift().then(() => (whole = true));
    until(veil, () => !veil.active, () => {
      if (!stand()) return;
      expect(stand()!.go).toBe(1);
      expect(stand()!.at).toBeLessThan(last);
      last = stand()!.at;
    });
    await flushed();
    expect(whole).toBe(true);
    expect(stand()).toBeNull();
    expect(told).toEqual(['say ARKHAM', 'begin travel', 'go', 'back', 'rest']); // (nothing was said in a dark that never came)
  });

  it.each([0.3, 0.9, 1.05, 1.3])('that comes to nothing %f s after a step into a gate goes back the way it went, also from where nothing stands any more, and nothing is seen of the far side (2026-12-30)', async (after) => {
    const beyond = vi.fn(gateSeen().beyond);
    let walks: Walks | null = { at: [0, 0, 1.5], phase: 0.3 } as unknown as Walks;
    const { veil, stand, told, deep } = scene({ gate: () => gateSeen({ beyond, walks: () => walks }) });
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia' });
    until(veil, () => clock >= 1000 + after * 1000);
    const [covered, stood] = [veil.covered, stand()!.at];
    expect(covered).toBe(after > 1.2);
    let [last, whole] = [Infinity, false];
    void veil.back().then(() => (whole = true));
    expect([veil.covered, veil.bare, veil.landing]).toEqual([false, false, false]); // (the world is drawn again from here on, and the bars come back)
    expect(deep.back).toHaveBeenCalledOnce();
    expect(deep.back.mock.calls[0]![0]).toBeCloseTo(Math.max(0, Math.min(stood, 0.8 + LAST_FLIGHT * CLOSES.gate.life) - 0.8) / TURNS_BACK, 1); // (as long as it takes to where some of it stood)
    walks = null;
    const took = until(veil, () => !veil.active, () => {
      expect(veil.landing).toBe(false);
      if (!stand()) return;
      expect(stand()).toMatchObject({ look: CLOSES.gate, go: 1 });
      expect(stand()!.at).toBeLessThan(last);
      last = stand()!.at;
    });
    await flushed();
    expect([whole, stand()]).toEqual([true, null]);
    expect(took).toBeLessThan(0.8);
    expect(beyond).not.toHaveBeenCalled();
    expect(told).not.toContain('lift');
    expect(told.slice(-3)).toEqual(['go', 'back', 'rest']);
  });

  it('and one that is asked for again on the way back from there tells the water again that the world is gone (2026-12-30)', () => {
    const { veil, told } = scene();
    void veil.cover('ARKHAM');
    until(veil, () => veil.covered);
    void veil.back();
    for (let i = 0; i < 3; i++) frame(veil);
    told.length = 0;
    void veil.cover('ARKHAM');
    until(veil, () => veil.covered);
    expect(told).toEqual(['say ARKHAM', 'stir', 'shut', 'come']);
  });

  describe('that becomes another on its way (2026-12-30: whoever died on the walk into a gate was shown to come through it)', () => {
    const LULLS = 2.6;
    const dies = (after: number, name = 'MISKATONIC QUAD') => {
      const beyond = vi.fn(gateSeen().beyond);
      const who = { at: [0, 0, 1.5], phase: 0.3 } as unknown as Walks;
      const s = scene({ gate: () => gateSeen({ beyond, walks: () => who }) });
      const { heard } = listens(s.veil);
      void s.veil.cover('KADATH', 1.1, 'One line.', { way: 'gate', gate: 'hub_australia', light: [0.1, 0.4, 0.8] });
      until(s.veil, () => clock >= 1000 + after * 1000);
      const died = clock;
      s.told.length = heard.length = 0;
      const before = s.words.come.mock.calls.length;
      void s.veil.cover(name, undefined, 'It bled you.', { way: 'death', lull: LULLS });
      /** When the name was to come (s after the death): called for then, or so long before. */
      const named = (): number => {
        const [n, [wait = 0] = []] = [s.words.come.mock.calls.length, s.words.come.mock.calls.at(-1) as unknown as [number?]];
        return n > before ? (clock - died) / 1000 + wait : -1;
      };
      return { ...s, heard, beyond, who, died, named };
    };

    it.each([0.2, 0.7, 1.2, 1.5])('goes on as it had begun to, %f s in, and is a death in all that follows', (after) => {
      const { veil, deep, told, heard, stand, beyond, who, named } = dies(after);
      const over = veil.covered;
      expect(over).toBe(after > 1.45);
      expect(deep.turns).toHaveBeenCalledOnce();
      const how = deep.turns.mock.calls[0]![0] as unknown as { lull: number; gate?: unknown; flame: unknown };
      expect(how).toMatchObject({ way: 'death', gate: undefined, flame: [0.4, 0.8] });
      expect(how.lull).toBeCloseTo(over ? LULLS : LULLS - Math.max(0, 1.1 - after), 1); // (from when nothing stands)
      expect(heard[0]).toMatch(/^closes death/);
      let last = stand()!.at;
      const comes: number[] = named() >= 0 ? [named()] : [];
      deep.mouth.mockClear();
      until(veil, () => veil.covered, () => {
        if (!comes.length && named() >= 0) comes.push(named());
        const s = stand()!;
        if (nothing(s)) return;
        expect(s).toMatchObject({ look: CLOSES.gate, light: [0.1, 0.4, 0.8], pane: { x: 0.6, z: 0.8 } }); // (the picture goes as it did: a leap in it would be seen)
        expect(s.at).toBeGreaterThan(last);
        last = s.at;
        expect(deep.burns).toHaveBeenLastCalledWith([0.4, 0.8]); // (the lantern falls with them)
      });
      for (const [, , w] of deep.mouth.mock.calls as unknown as [unknown, unknown, unknown][]) expect(w).not.toBe(who);
      expect(comes[0]).toBeCloseTo(LULLS + NAME_AFTER.death, 1); // UNMADE has gone by then, however far on it was
      told.length = heard.length = 0;
      void veil.lift();
      until(veil, () => !veil.active, () => expect(veil.landing).toBe(false));
      expect(beyond).not.toHaveBeenCalled();
      expect(heard).toEqual(['opens death', 'whole']);
      expect(told).toEqual(['go', 'lift', 'rest']);
    });

    it('opens as any other place does, and in its own light', () => {
      const { veil, stand } = dies(1.5);
      void veil.lift();
      const looks = new Set<unknown>();
      until(veil, () => !veil.active, () => {
        const s = stand();
        if (s && !nothing(s)) looks.add(JSON.stringify([s.look, s.light, s.lands]));
      });
      expect([...looks]).toEqual([JSON.stringify([OPENS, undefined, undefined])]);
    });

    it('waits until the world is whole again, if that was on its way back, and is a journey of its own then', async () => {
      const { veil, told, stand, deep } = scene({ gate: () => gateSeen() });
      void veil.cover('KADATH', 1.1, 'One line.', { way: 'gate', gate: 'hub_australia' });
      until(veil, () => veil.covered);
      void veil.back();
      frame(veil);
      let covered = false;
      void veil.cover('MISKATONIC QUAD', undefined, 'It bled you.', { way: 'death' }).then(() => (covered = true));
      told.length = 0;
      let last = stand()!.at;
      until(veil, () => told.length > 0, () => {
        if (!told.length) expect(stand()!.at).toBeLessThan(last);
        last = stand()?.at ?? 0;
      });
      expect(deep.turns).not.toHaveBeenCalled();
      until(veil, () => veil.covered);
      await flushed();
      expect(covered).toBe(true);
      expect(told).toEqual(['rest', 'begin death', 'stir', 'shut', 'come']);
      expect(stand()).toMatchObject({ go: 1 });
    });

    it('has the name of the first taken away where it stood already, and says nothing where a menu asks', () => {
      const { told } = dies(1.75, '');
      expect(told).toEqual(['say ', 'say  · It bled you.', 'turns death', 'come']);
    });
  });

  it('into a gate: the world goes into its mouth, wherever that is seen from; the water has its window as the world does, frame by frame, and then the eye that sees the land beyond; and both sides lie in that land\'s light', () => {
    let [out, flare] = [5, 0];
    const gate = gateSeen({ eye: () => ({ at: [0, 2, out], turn: 0, tilt: 0, roll: 0, focal: 0.77 }), pane: () => ({ time: 9, turn: 1, wake: 1, flare, touch: 0, seen: 1, body: [0, 1, 0] }) });
    const { veil, stand, deep, told } = scene({ gate: (id) => (id === 'hub_australia' ? gate : null), seen: () => ({ x: 0.5, y: 0.4, metre: 0.05 }) });
    const light = [0.2, 0.4, 0.6] as const;
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia', light });
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'gate', gate: { corners: gate.opening.corners, eye: gate.eye(), pane: gate.pane() }, light, flame: [0.5, 0.4] });
    expect(deep.gate).toHaveBeenCalledWith(gate.opening, gate.lit, gate.land);
    frame(veil);
    expect(stand()).toMatchObject({ look: CLOSES.gate, long: 0.8, heart: gate.heart, light, eye: [0.5, 0.6], pane: gate.faces });
    [out, flare] = [4.4, 0.7];
    frame(veil);
    expect(deep.mouth).toHaveBeenLastCalledWith(gate.eye(), gate.pane(), null); // (it stands there until nothing else does)
    expect(gate.eye().at[2]).toBe(4.4);
    until(veil, () => veil.covered);
    void veil.lift();
    until(veil, () => !veil.active, () => {
      if (told.includes('lift')) expect(deep.mouth).toHaveBeenLastCalledWith(gate.beyond());
      expect(veil.landing).toBe(false); // (nobody was seen to walk in: nobody is waited for)
      if (!nothing(stand()) && stand()) expect(stand()).toMatchObject({ go: -1, light, heart: FLAME, look: OPENS_BEYOND, lands: undefined });
    });
    expect(told).toEqual(['say KADATH', 'begin gate', 'gate', 'stir', 'shut', 'come', 'go', 'lift', 'rest']);
  });

  it('behind a gate nothing flies over the land that comes: it was seen all the way, and is set down where it was seen', () => {
    expect(OPENS_BEYOND.life).toBeLessThan(OPENS.life / 2);
    expect({ ...OPENS_BEYOND, life: OPENS.life, heat: OPENS.heat }).toEqual(OPENS);
  });

  it('whoever walks into a gate is told of until the world is gone; is there when the water has them there; and the water lets go of them only once the world has shown them', () => {
    const who = { at: [0, 0, 1.5], phase: 0.3 } as unknown as Walks;
    const { veil, stand, deep, told } = scene({ gate: () => gateSeen({ walks: () => who }) });
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia' });
    frame(veil);
    expect(deep.mouth).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), who);
    until(veil, () => veil.covered);
    expect(veil.landing).toBe(false); // (the far side is being made, and nobody has it yet)
    void veil.lift();
    let [landed, given, since] = [0, 0, 0];
    until(veil, () => !veil.active, () => {
      if (!told.includes('lift')) return;
      since += 1 / 60;
      if (veil.landing) landed = since;
      if (told.includes('given') && !given) given = since;
      const s = stand();
      if (s && !nothing(s)) expect(s.lands! + OPENS_AFTER.gate).toBeCloseTo(LANDS); // (by the picture's own clock)
    });
    expect(landed).toBeCloseTo(LANDS, 1);
    expect(given).toBeGreaterThan(landed);
    expect(given - landed).toBeLessThan(0.12);
    expect(deep.given).toHaveBeenCalledTimes(1);
    expect(told.slice(-3)).toEqual(['lift', 'given', 'rest']);
  });

  it('over an edge: the world closes on them wherever they have fallen to, the water has their lantern where the world has it, and no name is said before UNMADE has had its time (2026-12-30)', () => {
    let y = 1.1;
    const { veil, stand, deep, words, sight } = scene({ flame: () => ({ ...FLAME, y }), seen: (p) => ({ x: 0.4, y: 0.8 - p.y / 20, metre: 0.06 }) });
    void veil.cover('ARKHAM', 0.6, 'A line.', { way: 'fall' });
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'fall', lull: LULL.fall });
    until(veil, () => veil.covered, () => {
      const s = stand()!;
      if (nothing(s)) return;
      expect(s).toMatchObject({ look: CLOSES.fall, long: 0.6, heart: sight.flame() });
      expect(s.who).toBeTruthy(); // (they are the last of it that is seen)
      expect(deep.burns).toHaveBeenLastCalledWith([0.4, 0.8 - y / 20]);
      y -= 0.2;
    });
    expect(words.come).toHaveBeenCalledOnce(); // the browser waits with it, for the page may be held up by then
    const [after] = words.come.mock.calls[0] as unknown as [number];
    const gone = LAST_FLIGHT * CLOSES.fall.life; // seconds from the water being alone there to the death at the foot of it, about
    expect(after + gone).toBeCloseTo(LULL.fall + NAME_AFTER.fall, 1);
    expect(LULL.fall).toBeGreaterThan(gone + UNMADE_MS / 1000 + 0.3); // it has begun to go before a light comes where it stands...
    expect(LULL.fall).toBeLessThan(gone + UNMADE_MS / 1000 + 0.9); // ...and nothing is waited for once it has
    expect(LULL.fall + NAME_AFTER.fall).toBeLessThan(gone + PLAYER_MOVES.death.frames / 60 + FALLEN_MS / 1000 - 0.8); // and the name is there to be read
  });

  it('the next journey waits for nobody of the last one', () => {
    const { veil, deep } = scene({ gate: () => gateSeen({ walks: () => ({}) as unknown as Walks }) });
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia' });
    until(veil, () => veil.covered);
    void veil.lift();
    until(veil, () => !veil.active);
    void veil.cover('ARKHAM');
    until(veil, () => veil.covered);
    void veil.lift();
    until(veil, () => !veil.active, () => expect(veil.landing).toBe(false));
    expect(deep.given).toHaveBeenCalledTimes(1);
  });

  it('through a gate that cannot be seen is one across the land', () => {
    const { veil, deep } = scene();
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'nowhere' });
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'travel', gate: undefined });
    expect(until(veil, () => veil.covered)).toBeLessThan(1.6);
  });

  it('out of the world, to the title, is into water alone: no sign, no words', async () => {
    const { veil, told, stand } = scene();
    let left = false;
    void veil.cover('', undefined, undefined, { way: 'title' }).then(() => (left = true));
    until(veil, () => veil.covered);
    await flushed();
    expect(left).toBe(true);
    expect(nothing(stand())).toBe(true);
    expect(told).toEqual(['say ', 'begin title']);
  });

  it('under a roof lays the way out over what there is, and nothing is seen of a sky', () => {
    const { veil, stand } = scene({ roofed: () => true });
    void veil.cover('ARKHAM');
    frame(veil);
    expect(stand()!.look.near).toBeLessThan(CLOSES.travel.near);
    expect(stand()!.look.land).toBeLessThan(CLOSES.travel.land);
  });

  it('where nothing is to move is told so to the picture, and has no last flight to wait for', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { veil, stand } = scene();
    void veil.cover('ARKHAM');
    frame(veil);
    expect(stand()!.calm).toBe(true);
    expect(until(veil, () => veil.covered)).toBeCloseTo(CLOSES_IN.travel, 1);
  });
});

describe('what the ear is told of it (2026-12-30)', () => {
  it.each(['travel', 'gate', 'death', 'dream', 'fall'] as const satisfies readonly WayId[])('by %s: each thing once, as it is seen; and the world sinks and comes back with what stands of it', (way) => {
    const { veil, stand, told } = scene({ gate: () => gateSeen() });
    const { heard, under } = listens(veil);
    void veil.cover('ARKHAM', undefined, undefined, { way, gate: way === 'gate' ? 'hub_australia' : undefined });
    const long = CLOSES_IN[way] + LAST_FLIGHT * CLOSES[way].life;
    expect(heard).toEqual([`closes ${way} ${long.toFixed(2)}`]);
    until(veil, () => heard.length > 1);
    expect(heard[1]).toBe('shuts');
    expect(nothing(stand())).toBe(true);
    expect(veil.covered).toBe(false); // (a frame before the journey is made, which may hold the page)
    expect(under.at(-1)).toBe(1);
    for (let i = 1; i < under.length; i++) expect(under[i]).toBeGreaterThan(under[i - 1]!);
    until(veil, () => veil.covered);
    under.length = 0;
    void veil.lift();
    until(veil, () => heard.length > 2);
    expect(heard[2]).toBe(`opens ${way}`);
    expect(told.at(-1)).toBe('lift'); // (with the water)
    until(veil, () => !veil.active);
    expect(heard.slice(3)).toEqual(['whole']);
    expect(under[0]).toBe(1);
    expect(under.at(-1)).toBe(0);
    for (let i = 1; i < under.length; i++) expect(under[i]).toBeLessThanOrEqual(under[i - 1]!);
  });

  it('a journey that comes to nothing turns back, and the world was never gone', () => {
    const { veil } = scene();
    const { heard, under } = listens(veil);
    void veil.cover('ARKHAM');
    for (let i = 0; i < 30; i++) frame(veil);
    const most = under.at(-1)!;
    void veil.lift();
    until(veil, () => !veil.active);
    expect(heard.slice(1)).toEqual(['turns', 'whole']);
    expect(Math.max(...under)).toBe(most);
    expect(under.at(-1)).toBe(0);
  });

  it('and goes on again if it is asked for on the way back', () => {
    const { veil } = scene();
    const { heard } = listens(veil);
    void veil.cover('ARKHAM');
    for (let i = 0; i < 30; i++) frame(veil);
    void veil.lift();
    for (let i = 0; i < 6; i++) frame(veil);
    void veil.cover('ARKHAM');
    until(veil, () => veil.covered);
    expect(heard.map((h) => h.split(' ')[0])).toEqual(['closes', 'turns', 'closes', 'shuts']);
  });

  it('a game that begins comes up out of the title, and nothing of it was under: its opening has a sound of its own', () => {
    const { veil } = scene();
    const { heard, under } = listens(veil);
    veil.darken('THE QUAD');
    for (let i = 0; i < 20; i++) frame(veil);
    expect([heard, under]).toEqual([[], []]);
    void veil.lift();
    until(veil, () => !veil.active);
    expect(heard).toEqual(['opens title', 'whole']);
    expect(under.every((k) => k === 0)).toBe(true);
  });

  it('whoever walks on in the window of a gate is heard to', () => {
    const { veil, trodden, deep } = scene({ gate: () => gateSeen() });
    const { heard } = listens(veil);
    void veil.cover('ARKHAM');
    expect(deep.treads).not.toHaveBeenCalled();
    until(veil, () => veil.covered);
    void veil.lift();
    until(veil, () => !veil.active);
    heard.length = 0;
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia' });
    trodden(-1, 4);
    expect(heard.at(-1)).toBe('step -1 4');
  });
});

describe('a world that is only being made', () => {
  it('is dark at once: the water, the sign as it is made, and where we are once that is known', () => {
    const { veil, told, deep, stand } = scene();
    veil.darken();
    expect([veil.covered, veil.active, veil.bare]).toEqual([true, true, true]);
    expect(nothing(stand())).toBe(true);
    veil.progress(0.4);
    veil.progress(0.2); // (never less)
    expect(veil.fill).toBe(0.4);
    veil.darken('THE QUAD');
    expect(veil.fill).toBe(0.4);
    expect(told).toEqual(['begin title over the page', 'shut', 'say ', 'come', 'say THE QUAD', 'come']);
    expect(deep.kindle.mock.calls.map(([share]) => share)).toEqual([0, 0.4, 0.4]);
  });

  it('goes on from the title in the water that we have sunk into', () => {
    const { veil, told, deep } = scene();
    deep.awake = true;
    veil.darken();
    expect(told).toEqual(['say ', 'come']);
  });

  it('is hidden by the opening of a new game, and shows the sign again once that is over and it is not made yet', () => {
    const { veil, told, deep } = scene();
    deep.awake = true;
    veil.darken();
    veil.hidden();
    veil.progress(0.7); // (made behind it: nobody is there to be told)
    expect(deep.kindle).not.toHaveBeenCalled();
    veil.darken('THE QUAD');
    expect(told).toEqual(['say ', 'come', 'rest', 'begin title over the page', 'shut', 'say THE QUAD', 'come']);
    expect(deep.kindle).toHaveBeenLastCalledWith(0.7);
  });

  it('hands its lights over to the first picture of an opening, and is gone when that has come up out of them (2027-01-01)', () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    try {
      const { veil, told, deep } = scene();
      deep.awake = true;
      veil.darken();
      told.length = 0;
      veil.gives([0.3, 0.2], 1.2);
      expect(told).toEqual(['go', 'lift']);
      expect(deep.lift).toHaveBeenCalledWith([0.3, 0.2]);
      vi.advanceTimersByTime(1100);
      expect(deep.awake).toBe(true); // (the film's picture is not whole yet)
      vi.advanceTimersByTime(200);
      expect(deep.awake).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('comes again under the last picture of an opening, and one that was passed at once does not take it away (2027-01-01)', () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    try {
      const { veil, told, deep } = scene();
      deep.awake = true;
      veil.darken();
      veil.progress(0.5);
      veil.gives([0.3, 0.2], 1.2);
      vi.advanceTimersByTime(300);
      told.length = 0;
      veil.darken('', true); // (passed while it was still coming up)
      expect(deep.begin.mock.calls.at(-1)).toEqual([expect.objectContaining({ way: 'title', down: true }), 'behind']);
      expect(deep.kindle).toHaveBeenLastCalledWith(0.5);
      vi.advanceTimersByTime(5000);
      expect(deep.awake).toBe(true);
      expect(told).not.toContain('rest');
      veil.darken(); // (and nothing of it is begun twice)
      expect(told.filter((t) => t.startsWith('begin'))).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens as every other does', () => {
    const { veil, stand, told } = scene();
    veil.darken('THE QUAD');
    void veil.lift();
    until(veil, () => !veil.active);
    expect(stand()).toBeNull();
    expect(told.slice(-3)).toEqual(['go', 'lift', 'rest']);
  });
});

describe('what it waits for, and what it keeps out of', () => {
  it('waits for the last of the seventy, but not for ever', async () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    const { veil, deep } = scene();
    deep.again.mockReturnValue(new Promise(() => undefined));
    veil.darken();
    let over = false;
    void veil.settled().then(() => (over = true));
    await vi.advanceTimersByTimeAsync(1000);
    expect(over).toBe(false);
    await vi.advanceTimersByTimeAsync(500);
    expect(over).toBe(true);
    vi.useRealTimers();
  });

  it('a line that stayed on is not read through a menu', () => {
    const { veil, words } = scene();
    veil.frame(clock, true);
    veil.frame(clock);
    expect(words.hide.mock.calls).toEqual([[true], [false]]);
  });

  it('the next journey is told from its own beginning', () => {
    const { veil } = scene();
    veil.darken();
    veil.progress(1);
    void veil.lift();
    until(veil, () => !veil.active);
    void veil.cover('ARKHAM');
    expect(veil.fill).toBe(0);
  });
});
