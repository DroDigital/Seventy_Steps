from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)

sub('tests/madeAhead.test.ts', [
('''import { SHOT_FORMS } from '../src/data/shotForms';
import { deal, makeAhead } from '../src/render/madeAhead';
''', '''import { GATE_FRAMES } from '../src/data/gateFrames';
import { SHOT_FORMS } from '../src/data/shotForms';
import { SKYLINES } from '../src/data/skylines';
import { drawSound } from '../src/render/audio/drawnSounds';
import { FALSE_CITY, farNumbers, farShape, keepFar } from '../src/render/farShapes';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { lampFor } from '../src/render/horizonGlow';
import { deal, makeAhead } from '../src/render/madeAhead';
'''),
('''import { keepForm, reliefFinish, reliefSlot, reliefStats, reliefUniforms, setRelief } from '../src/render/reliefAtlas';
''', '''import { everyOpening, keepOpening, openingOf, outlineField } from '../src/render/portalOutline';
import { keepForm, reliefFinish, reliefSlot, reliefStats, reliefUniforms, setRelief } from '../src/render/reliefAtlas';
'''),
('''    expect(waves.waves).toEqual(wavesTile());
  }, 60_000);
});
''', '''    expect(waves.waves).toEqual(wavesTile());
  }, 60_000);

  it('and so are a sound that is drawn, the far silhouettes and the openings of the gates', async () => {
    const [sound, far, openings] = await posted([{ sound: 'engine:3' }, { far: true }, { openings: true }]);
    if (!sound || !('sound' in sound) || !far || !('far' in far) || !openings || !('openings' in openings)) throw new Error('not in the order they were asked for');
    expect(sound).toEqual({ sound: 'engine:3', channels: drawSound('engine:3') });
    expect(far.far).toEqual(farNumbers());
    expect(openings.openings).toEqual(everyOpening());
  }, 60_000);
});
'''),
('''  it('a body is drawn from the numbers that came, the same for all who draw it', () => {
''', '''  it('every far silhouette of every realm, and the false city, is drawn from what came; and an opening too', () => {
    const [first, ...rest] = Object.entries(SKYLINES).flatMap(([region, list]) => list.map((def, i) => [region, def, lampFor(region, i)] as const)).concat([[FALSE_CITY.region, FALSE_CITY.def, undefined]]);
    const own = farShape(...first!); // (wanted before anything came)
    const numbers = farNumbers();
    expect(numbers).toHaveLength(rest.length + 1);
    numbers.forEach(keepFar);
    expect(farShape(...first!)).toBe(own);
    for (const [region, def, lamp] of rest) {
      const { geometry, lampAt } = farShape(region, def, lamp);
      const came = numbers.find((n) => n.attrs[0]!.array === geometry.getAttribute('position').array)!;
      expect(came, `${region} ${def.kind}`).toBeDefined();
      expect(lampAt).toEqual(came.lampAt);
      expect(geometry.index!.array).toBe(came.index);
      expect(lamp ? lampAt : null).toEqual(lampAt); // (none has a lamp that has none to its name)
    }
    const [mine, theirs] = [openingOf('ivory'), outlineField(GATE_OPENING.goat)];
    for (const frame of GATE_FRAMES) keepOpening(frame, theirs);
    expect(openingOf('ivory')).toBe(mine);
    expect(openingOf('goat')).toBe(theirs);
    expect(mine).toEqual(outlineField(GATE_OPENING.ivory));
  });

  it('a body is drawn from the numbers that came, the same for all who draw it', () => {
'''),
('''    for (const hand of Hand.all) for (const task of hand.tasks) if (!('body' in task)) hand.onmessage!({ data: made(task) });
    await settle();
    expect(shares)''', '''    const awaited = (task: Task): boolean => 'surface' in task || 'leaves' in task || 'waves' in task;
    for (const hand of Hand.all) for (const task of hand.tasks) if (awaited(task)) hand.onmessage!({ data: made(task) });
    await settle();
    expect(shares)'''),
('''      for (const task of hand.tasks) if ('body' in task) hand.onmessage!({ data: made(task) });
      hand.onmessage!({ data: null });
''', '''      expect(hand.tasks.map(awaited)).toEqual(hand.tasks.map(awaited).sort((a, b) => Number(b) - Number(a))); // (what the menu waits for, first)
      for (const task of hand.tasks) if (!awaited(task)) hand.onmessage!({ data: made(task) });
      hand.onmessage!({ data: null });
'''),
])

sub('tests/journeys.test.ts', [
('''  it('the hold counts from its first frame, so a slow making does not rob the chunks of their time', () => {
''', '''  it('what is left to make only farther out, in the mist, is not told on the line, and holds the journey no longer than a moment (2026-12-28)', () => {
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
    expect(asked).not.toContain('lift');
    at(1900);
    j.update(1, 1);
    expect(asked).toContain('lift');
  });

  it('and does not wait for them at all once they are made', () => {
    const { j, asked } = arrived();
    j.arrive();
    j.update(2, 2);
    at(1000);
    j.update(0, 0);
    expect(asked).toContain('lift');
  });

  it('what stands in the place of the veil\\'s dark comes to its end before the veil draws back (2026-12-28)', async () => {
    let whole = (): void => undefined;
    const { j, asked, veil } = arrived(() => Promise.resolve());
    veil.settled = () => new Promise<void>((r) => (whole = r));
    j.arrive();
    j.update(0);
    at(1000);
    j.update(0);
    for (let i = 0; i < 5; i++) await Promise.resolve();
    expect(asked).not.toContain('lift'); // (the world is ready; the last of the seventy is not down yet)
    expect(j.still).toBe(true);
    whole();
    for (let i = 0; i < 5; i++) await Promise.resolve();
    expect(asked).toContain('lift');
  });

  it('the hold counts from its first frame, so a slow making does not rob the chunks of their time', () => {
'''),
])

sub('tests/titleFlow.test.ts', [
('''const deep = vi.hoisted(() => ({ whole: Promise.resolve() as Promise<void>, sink: vi.fn(), end: vi.fn(), calm: vi.fn() }));
''', '''const deep = vi.hoisted(() => ({ whole: Promise.resolve() as Promise<void>, stands: false, sink: vi.fn(), end: vi.fn(), calm: vi.fn() }));
'''),
('''  deep.whole = Promise.resolve();
  for (const f of''', '''  deep.whole = Promise.resolve();
  deep.stands = false;
  for (const f of'''),
('''  it('begun anew from an ending, it goes the same way down with no menu and no theme between', async () => {
''', '''  it('leaves the water standing in the place of the veil\\'s dark, whose own it is to let go of', async () => {
    state.desktop = {};
    deep.sink.mockResolvedValue(undefined);
    deep.stands = true;
    const [s, start] = [shell(), vi.fn()];
    title(s, Promise.resolve(), start);
    await held();
    options.start(false, vi.fn(), undefined);
    await settle();
    expect(s.veil.darken).toHaveBeenCalledWith('', deep);
    expect(start).toHaveBeenCalledTimes(1);
    expect(deep.end).not.toHaveBeenCalled();
  });

  it('begun anew from an ending, it goes the same way down with no menu and no theme between', async () => {
'''),
])

(R / 'tests/veilUnder.test.ts').write_text('''/**
 * The veil with the water in the place of its dark (ui/veil.ts, 2026-12-28): the way from the menu into the world. It is dark at once and stays so,
 * whatever time a late frame bears; the place's name is written once, and by what goes on being drawn while the page is at work; how much is made is
 * told to the water, which is let go of once the veil's own dark has come over it, before anything of the world is seen.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVeil, OVER, type Under } from '../src/ui/veil';

type Frames = Record<string, string | number>[];
interface Node {
  style: Record<string, string>;
  dataset: Record<string, string>;
  textContent: string;
  children: Node[];
  played: { frames: Frames; cancelled: boolean }[];
}

let made: Node[];
let due: ((now: number) => void)[];
let clock: number;
const node = (): Node => {
  const self = {
    style: { cssText: '' } as Record<string, string>, dataset: {}, textContent: '', children: [] as Node[], played: [] as Node['played'],
    append: (...kids: (Node | string)[]) => void self.children.push(...kids.filter((k): k is Node => typeof k === 'object')),
    replaceChildren: () => void (self.children.length = 0),
    getContext: () => null,
    animate(frames: Frames) {
      const one = { frames, cancelled: false };
      self.played.push(one);
      return { cancel: () => void (one.cancelled = true) };
    },
  };
  made.push(self);
  return self;
};
/** A frame, bearing the time `at` (now, unless it is late). */
const frame = (at = clock): void => {
  const now = due;
  due = [];
  for (const f of now) f(at);
};
/** Lives through `seconds`. */
const pass = (seconds: number, each?: () => void): void => {
  for (const till = clock + seconds * 1000; clock < till; ) {
    clock += 16;
    frame();
    each?.();
  }
};
const water = (stands = true) => ({ stands, kindle: vi.fn(), again: vi.fn(() => Promise.resolve()), end: vi.fn() });

beforeEach(() => {
  [made, due, clock] = [[], [], 1000];
  vi.stubGlobal('document', { createElement: node, body: node() });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('requestAnimationFrame', (f: (now: number) => void) => due.push(f));
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const canvas = (): Node => made.find((n) => 'veil' in n.dataset)!;
const letters = (): Node[] => made.filter((n) => n.textContent.length === 1);

describe('the veil over the water', () => {
  it('is dark at once, and writes the name once, though the first frames bear a time from before it was asked for', () => {
    const veil = createVeil();
    veil.darken('', water());
    expect(veil.covered).toBe(true);
    clock += 40; // the game is being begun
    veil.darken('ARKHAM');
    frame(clock - 35);
    frame(clock - 5);
    frame(clock + 6);
    expect(veil.covered).toBe(true);
    clock += 900; // the page is at work, and draws nothing
    frame();
    pass(1);
    expect(letters().map((l) => l.textContent).join('')).toBe('ARKHAM');
    expect(letters().every((l) => l.played.length === 1 && !l.played[0]!.cancelled)).toBe(true);
  });

  it('writes it with nothing the browser cannot go on drawing by itself, and shows it whether or not a frame comes', () => {
    const veil = createVeil();
    const over = (under?: Under): [Frames, string | undefined] => {
      made.length = 0;
      const own = under ? veil : createVeil();
      own.darken('KADATH', under);
      frame();
      const words = made.find((n) => n.style.opacity !== undefined && n.children.length);
      return [letters()[0]!.played[0]!.frames, words?.style.opacity];
    };
    const [alone] = over();
    expect(alone.every((f) => 'filter' in f)).toBe(true); // (a journey's name comes out of a blur, as ever)
    const veil2 = createVeil();
    made.length = 0;
    veil2.darken('KADATH', water());
    frame();
    const inked = letters()[0]!.played[0]!.frames;
    expect(inked.some((f) => 'filter' in f)).toBe(false);
    expect(inked.map((f) => f.opacity)).toEqual([0, 1]);
  });

  it('tells the water how much is made, and leaves its own dark unseen while that stands', () => {
    const [veil, under] = [createVeil(), water()];
    veil.darken('', under);
    veil.progress(0.3);
    veil.progress(0.2); // (never less)
    expect(under.kindle.mock.calls.map(([share]) => share)).toEqual([0.3, 0.3]);
    pass(0.5, () => expect(canvas().style.display).toBe('none'));
    expect(under.end).not.toHaveBeenCalled();
  });

  it('comes over the water as it draws back, and lets go of it before it opens', () => {
    const [veil, under] = [createVeil(), water()];
    veil.darken('', under);
    pass(0.2);
    void veil.lift(1.4);
    const began = clock;
    let ended = -1;
    under.end.mockImplementation(() => (ended = (clock - began) / 1000));
    let last = -1;
    pass(OVER, () => {
      if (ended >= 0) return;
      const now = Number(canvas().style.opacity);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    });
    pass(0.05);
    expect(under.end).toHaveBeenCalledTimes(1);
    expect(ended).toBeCloseTo(OVER, 1);
    expect(canvas().style.opacity).toBe(''); // (the dark is the veil's own again: it opens as after any journey)
    expect(veil.covered).toBe(false);
  });

  it('is an ordinary veil where the water has been lost, or stands no more', () => {
    const [veil, under] = [createVeil(), water()];
    veil.darken('', under);
    frame();
    under.stands = false;
    pass(0.1);
    expect(under.end).toHaveBeenCalledTimes(1);
    expect(canvas().style.display).toBe('block');
    expect(veil.settled()).toBeUndefined();
  });

  it('waits for the last of the seventy, but not for ever', async () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    const [veil, under] = [createVeil(), water()];
    under.again.mockReturnValue(new Promise(() => undefined));
    veil.darken('', under);
    let over = false;
    void veil.settled()!.then(() => (over = true));
    await vi.advanceTimersByTimeAsync(1000);
    expect(over).toBe(false);
    await vi.advanceTimersByTimeAsync(500);
    expect(over).toBe(true);
    vi.useRealTimers();
  });
});
''')
