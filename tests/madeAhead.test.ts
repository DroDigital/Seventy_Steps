/**
 * What is made off the page's own thread from the moment the game is opened (render/madeAhead.ts, madeWorker.ts; 2026-12-28): the very things the page
 * would make, dealt out evenly, kept unless they were wanted first; and a thread that fails keeps nobody waiting.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GATE_FRAMES } from '../src/data/gateFrames';
import { SHOT_FORMS } from '../src/data/shotForms';
import { SKYLINES } from '../src/data/skylines';
import { FALSE_CITY, farNumbers, farShape, keepFar } from '../src/render/farShapes';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { lampFor } from '../src/render/horizonGlow';
import { deal, makeAhead } from '../src/render/madeAhead';
import type { Made, Task } from '../src/render/madeWorker';
import { everyOpening, keepOpening, openingOf, outlineField } from '../src/render/portalOutline';
import { keepForm, reliefFinish, reliefSlot, reliefStats, reliefUniforms, setRelief } from '../src/render/reliefAtlas';
import { bodyOf, keepBody } from '../src/render/shotBodies';
import { SHAPES } from '../src/render/shotShapes';
import { keepFoliage } from '../src/render/textureFoliage';
import { wavesTexture, wavesTile } from '../src/render/waterWaves';
import { createTexture, keepTexture } from '../src/render/worldMaterial';
import { WORN } from '../src/render/wornSurfaces';

/** The thread itself, told `tasks` here: what it posts. */
async function posted(tasks: unknown): Promise<Made[]> {
  const said: Made[] = [];
  const port = { onmessage: null as ((e: { data: unknown }) => void) | null, postMessage: (m: Made) => void said.push(m) };
  vi.stubGlobal('self', port);
  vi.resetModules();
  await import('../src/render/madeWorker');
  port.onmessage!({ data: tasks });
  return said;
}
afterEach(() => vi.unstubAllGlobals());

describe('what the thread makes', () => {
  it('skips unknown names and malformed tasks, then finishes the rest of the batch', async () => {
    const invalid = ['constructor', 'toString', '__proto__', 'unknown', ['shard'], ['hewn']].flatMap((name) => [
      { body: name }, { surface: name, seeds: [1] },
    ]);
    expect(await posted({ body: 'shard' })).toEqual([]);
    const replies = await posted([
      ...invalid, null, {}, { surface: 'hewn' }, { surface: 'hewn', seeds: [NaN] }, { body: 'shard' },
    ]);
    expect(replies).toEqual([expect.objectContaining({ body: 'shard' }), null]);
  });

  it('is what the page would have made: a surface in every seed it is worn with, its form, a thrown thing, the waves; and it says when it is done', async () => {
    const [surface, body, waves, end, ...more] = await posted([{ surface: 'hewn', seeds: [5, 8] }, { body: SHOT_FORMS[0] }, { waves: true }]);
    if (!surface || !('surface' in surface) || !body || !('body' in body) || !waves || !('waves' in waves)) throw new Error('not in the order they were asked for');
    expect([end, more]).toEqual([null, []]);
    expect(surface.painted.map((p) => p.seed)).toEqual([5, 8]);
    setRelief(true);
    for (const { seed, pixels, form } of surface.painted) {
      const map = createTexture('hewn', seed);
      expect(pixels).toEqual(map.image.data);
      const [layer] = reliefSlot('hewn', seed, () => map.image.data as Uint8Array)!;
      reliefFinish();
      expect(form).toEqual((reliefUniforms.uReliefMaps.value.image.data as Uint8Array).slice(layer * form!.length, (layer + 1) * form!.length));
    }
    setRelief(false);
    const own = SHAPES[SHOT_FORMS[0]]();
    expect([...body.index]).toEqual([...own.index!.array]);
    expect(body.attrs.map((a) => [a.name, a.size, [...a.array]])).toEqual(Object.entries(own.attributes).map(([name, a]) => [name, a.itemSize, [...a.array]]));
    expect(waves.waves).toEqual(wavesTile());
  }, 60_000);

  it('and so are the far silhouettes and the openings of the gates', async () => {
    const [far, openings] = await posted([{ far: true }, { openings: true }]);
    if (!far || !('far' in far) || !openings || !('openings' in openings)) throw new Error('not in the order they were asked for');
    expect(far.far).toEqual(farNumbers());
    expect(openings.openings).toEqual(everyOpening());
  }, 60_000);
});

describe('what is kept of it', () => {
  it('a picture is worn as it came, unless the page had to paint it first', () => {
    const [theirs, late] = [new Uint8Array(4), new Uint8Array(4)];
    keepTexture('cloth', 4242, theirs);
    expect(createTexture('cloth', 4242).image.data).toBe(theirs);
    const mine = createTexture('cloth', 4243);
    keepTexture('cloth', 4243, late);
    expect(createTexture('cloth', 4243)).toBe(mine);
    expect(mine.image.data).not.toBe(late);
    keepTexture('cloth', 4244, theirs);
    expect(createTexture('cloth', 4244, false).image.data).not.toBe(theirs); // (the plain cloth has no grain baked in: not the same picture)
  });

  it('a form is laid in its layer at once, whether it came before that was asked for or while it waited, and never over one already made', () => {
    setRelief(true);
    reliefFinish();
    const size = 128 * 128 * 4;
    const layerOf = (i: number): Uint8Array => (reliefUniforms.uReliefMaps.value.image.data as Uint8Array).slice(i * size, (i + 1) * size);
    const colour = vi.fn(() => { throw new Error('nothing is left to make'); });
    const [first, second, third] = [1, 2, 3].map((v) => new Uint8Array(size).fill(v));
    keepForm('stone', 4242, first!);
    const [before] = reliefSlot('stone', 4242, colour)!;
    expect(reliefStats.pending).toBe(0);
    expect(layerOf(before)).toEqual(first);
    const [waited] = reliefSlot('stone', 4243, colour)!;
    expect(reliefStats.pending).toBe(1);
    keepForm('stone', 4243, second!);
    expect(reliefStats.pending).toBe(0);
    expect(layerOf(waited)).toEqual(second);
    keepForm('stone', 4242, third!);
    expect(layerOf(before)).toEqual(first);
    expect(reliefFinish()).toBe(0);
    setRelief(false);
  });

  it('every far silhouette of every realm, and the false city, is drawn from what came; and an opening too', () => {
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
    const form = SHOT_FORMS[1]!;
    const array = new Float32Array(9);
    keepBody(form, { index: new Uint32Array([0, 1, 2]), attrs: [{ name: 'position', size: 3, array }] });
    const [a, b] = [bodyOf(form), bodyOf(form)];
    expect(a).not.toBe(b);
    expect(a.getAttribute('position').array).toBe(array);
    expect(b.getAttribute('position').array).toBe(array);
  });
});

describe('how it is dealt out', () => {
  const tasks: Task[] = [...WORN.map(([surface, ...seeds]): Task => ({ surface, seeds })), { leaves: true }, ...SHOT_FORMS.map((body): Task => ({ body }))];

  it.each([1, 2, 3, 4])('among %i threads: each task to one of them, in their order, and none left with much more than another', (threads) => {
    const hands = deal(tasks, threads);
    expect(hands).toHaveLength(threads);
    expect(new Set(hands.flat())).toEqual(new Set(tasks));
    expect(hands.flat()).toHaveLength(tasks.length);
    for (const hand of hands) expect(hand.map((x) => tasks.indexOf(x))).toEqual(hand.map((x) => tasks.indexOf(x)).sort((a, b) => a - b));
    const thrown = hands.map((hand) => hand.filter((x) => 'body' in x).length); // (the last to be dealt: they even it out)
    expect(Math.min(...thrown)).toBeGreaterThan(0);
  });
});

describe('those who wait for it', () => {
  class Hand {
    static all: Hand[] = [];
    onmessage: ((e: { data: Made }) => void) | null = null;
    onerror: ((e: { message: string }) => void) | null = null;
    tasks: readonly Task[] = [];
    terminate = vi.fn();
    constructor() {
      Hand.all.push(this);
    }
    postMessage(tasks: readonly Task[]): void {
      this.tasks = tasks;
    }
  }
  const leaves = [{ width: 1, height: 1, data: new Uint8Array(4) }];
  /** What it would post for a task, with next to nothing in it. */
  const made = (task: Task): Made => {
    if ('leaves' in task) return { leaves };
    if ('waves' in task) return { waves: wavesTile() };
    if ('surface' in task) return { surface: task.surface, painted: [] };
    if ('body' in task) return { body: task.body, index: new Uint32Array(3), attrs: [] };
    return 'far' in task ? { far: [] } : { openings: [] };
  };
  const settle = async (): Promise<void> => {
    for (let i = 0; i < 6; i++) await Promise.resolve();
  };
  beforeEach(() => {
    Hand.all = [];
    vi.stubGlobal('Worker', Hand);
    vi.stubGlobal('navigator', { hardwareConcurrency: 4 });
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    keepFoliage(leaves as never);
    wavesTexture();
  });
  afterEach(() => vi.restoreAllMocks());

  it('hear how much of the surfaces has come, and go on when all of them have, the thrown things still to come', async () => {
    const { surfaces, bodies } = makeAhead();
    expect(Hand.all).toHaveLength(3); // (one core is left to the page)
    const shares: number[] = [];
    const done = { surfaces: false, bodies: false };
    void surfaces((s) => void shares.push(s)).then(() => (done.surfaces = true));
    void bodies().then(() => (done.bodies = true));
    const awaited = (task: Task): boolean => 'surface' in task || 'leaves' in task || 'waves' in task;
    for (const hand of Hand.all) for (const task of hand.tasks) if (awaited(task)) hand.onmessage!({ data: made(task) });
    await settle();
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    expect(shares.at(-1)).toBe(1);
    expect(done).toEqual({ surfaces: true, bodies: false });
    for (const hand of Hand.all) {
      expect(hand.tasks.map(awaited)).toEqual(hand.tasks.map(awaited).sort((a, b) => Number(b) - Number(a))); // (what the menu waits for, first)
      for (const task of hand.tasks) if (!awaited(task)) hand.onmessage!({ data: made(task) });
      hand.onmessage!({ data: null });
      expect(hand.terminate).toHaveBeenCalledTimes(1);
    }
    await settle();
    expect(done.bodies).toBe(true);
  });

  it('go on when every thread has ended, one of them badly: the page makes what never came', async () => {
    const { surfaces } = makeAhead();
    let over = false;
    void surfaces().then(() => (over = true));
    const [bad, ...good] = Hand.all;
    bad!.onerror!({ message: 'out of memory' });
    await settle();
    expect(over).toBe(false);
    for (const hand of good) hand.onmessage!({ data: null });
    await settle();
    expect(over).toBe(true);
  });

  it('wait for nothing where there is no thread to be had', async () => {
    vi.stubGlobal('Worker', class { constructor() { throw new Error('refused'); } });
    await Promise.all([makeAhead().surfaces(), makeAhead().bodies()]);
    vi.stubGlobal('Worker', undefined);
    await Promise.all([makeAhead().surfaces(), makeAhead().bodies()]);
  });
});
