/**
 * What is made off the page's own thread from the moment the game is opened (render/madeAhead.ts, madeWorker.ts; 2026-12-28): the very things the page
 * would make, dealt out evenly, kept unless they were wanted first; and a thread that fails keeps nobody waiting.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GATE_FRAMES } from '../src/data/gateFrames';
import { SCAN_KINDS, SCAN_SIZE } from '../src/data/groundScans';
import { SHOT_FORMS } from '../src/data/shotForms';
import { SKYLINES } from '../src/data/skylines';
import { FALSE_CITY, farNumbers, farShape, keepFar } from '../src/render/farShapes';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { lampFor } from '../src/render/horizonGlow';
import { deal, makeAhead } from '../src/render/madeAhead';
import type { Made, Task } from '../src/render/madeWorker';
import { everyOpening, keepOpening, openingOf, outlineField } from '../src/render/portalOutline';
import { groundsOf } from '../src/render/groundFaces';
import { keepForm, layerOf, reliefFinish, reliefSlot, reliefStats, reliefUniforms, setRelief } from '../src/render/reliefAtlas';
import { bodyOf, keepBody } from '../src/render/shotBodies';
import { SHAPES } from '../src/render/shotShapes';
import { keepFoliage } from '../src/render/textureFoliage';
import { wavesTexture, wavesTile } from '../src/render/waterWaves';
import { generateTexture, RELIEF_SIZE } from '../src/render/textures';
import { createTexture, keepTexture, pairTexture } from '../src/render/worldMaterial';
import { WORN } from '../src/render/wornSurfaces';

/** The thread itself, told `tasks` here: what it posts. */
async function posted(tasks: unknown): Promise<Made[]> {
  const said: Made[] = [];
  const port = { onmessage: null as ((e: { data: unknown }) => unknown) | null, postMessage: (m: Made) => void said.push(m) };
  vi.stubGlobal('self', port);
  vi.resetModules();
  await import('../src/render/madeWorker');
  await port.onmessage!({ data: tasks });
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
      const laid = layerOf(form!); // (2027-01-01: a painted kind's is laid in its layer twice as large)
      expect(laid).toEqual((reliefUniforms.uReliefMaps.value.image.data as Uint8Array).slice(layer * laid.length, (layer + 1) * laid.length));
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

describe('a photographed ground (2026-12-31)', () => {
  const N = SCAN_SIZE;
  /** A file as tools/ground/bake.py writes one: its colour above, all one, and its height below, low on the left of it and high on the right. */
  const file = (wide = N): void => {
    const data = new Uint8ClampedArray(N * 2 * N * 4).fill(255);
    for (let i = 0; i < N * N; i++) data.set([10, 20, 30], i * 4);
    for (let i = N * N; i < 2 * N * N; i++) data.set(i % N < N / 2 ? [0, 0, 0] : [255, 255, 255], i * 4);
    vi.stubGlobal('createImageBitmap', async () => ({ width: wide, height: 2 * N, close: () => undefined }));
    // (a canvas holds what of the file was last drawn on it: each of the two tiles is drawn by itself)
    vi.stubGlobal('OffscreenCanvas', class {
      from = 0;
      getContext = () => ({ drawImage: (_file: unknown, _x: number, y: number) => void (this.from = -y * N * 4), getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: data.slice(this.from, this.from + w * h * 4) }) });
    });
  };

  it('is read from its file, its picture and the form it is lit by, and is kept as a surface is', async () => {
    file();
    const asked = vi.fn(async (_url: string) => ({ ok: true, blob: async () => new Blob() }));
    vi.stubGlobal('fetch', asked);
    const [ground, end] = await posted([{ scan: 'dune', base: 'https://here/game/' }]);
    expect(asked.mock.calls).toEqual([['https://here/game/ground/dune.webp']]);
    if (!ground || !('surface' in ground)) throw new Error('not a surface');
    expect(end).toBeNull();
    expect([ground.surface, ground.painted.map((p) => p.seed)]).toEqual(['dune', [1]]);
    const [{ pixels, form }] = ground.painted as unknown as [{ pixels: Uint8Array; form: Uint8Array }];
    expect(pixels).toHaveLength(N * N * 4);
    expect([...pixels.slice(0, 4), ...pixels.slice(-4)]).toEqual([10, 20, 30, 255, 10, 20, 30, 255]);
    const high = (x: number): number => form[((RELIEF_SIZE / 2) * RELIEF_SIZE + x) * 4 + 3]!;
    expect([high(RELIEF_SIZE / 4), high((RELIEF_SIZE * 3) / 4)]).toEqual([0, 255]); // (the height is the file's, not that of the sand painted in code)
  });

  it.each([
    ['there is no such file', () => vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }))],
    ['the file is not of its size', () => (file(N / 2), vi.stubGlobal('fetch', async () => ({ ok: true, blob: async () => new Blob() })))],
  ])('is the painted one that stands in for it where %s, and what comes after it comes', async (_, given) => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    given();
    const [ground, waves, end] = await posted([{ scan: 'dune', base: '/' }, { waves: true }]);
    if (!ground || !('surface' in ground)) throw new Error('not a surface');
    expect(ground.painted[0]!.pixels).toEqual(generateTexture('dune', 1));
    expect([...new Set(generateTexture('dune', 1))]).toEqual([...new Set(generateTexture('sand', 1))]);
    expect(waves && 'waves' in waves).toBe(true);
    expect(end).toBeNull();
    expect(warned).toHaveBeenCalledTimes(1);
    warned.mockRestore();
  });

  it('takes the place of the painted one where the land wore that first: alone, in a pair, and in its form', () => {
    setRelief(true);
    const [alone, pair] = [createTexture('drift', 1), pairTexture('drift', 'tread', 1)];
    const [layer] = reliefSlot('drift', 1, () => alone.image.data as Uint8Array)!;
    reliefFinish();
    const versions = [alone.version, pair.version];
    const [pixels, form] = [new Uint8Array(N * N * 4).fill(7), new Uint8Array(RELIEF_SIZE * RELIEF_SIZE * 4).fill(9)];
    const other = (pair.image.data as Uint8Array).slice(pixels.length);
    keepTexture('drift', 1, pixels);
    keepForm('drift', 1, form);
    expect(createTexture('drift', 1)).toBe(alone); // (the materials that wear it hold the same picture)
    expect(alone.image.data).toEqual(pixels);
    expect((pair.image.data as Uint8Array).slice(0, pixels.length)).toEqual(pixels);
    expect((pair.image.data as Uint8Array).slice(pixels.length)).toEqual(other);
    expect([alone.version, pair.version]).toEqual(versions.map((v) => v + 1));
    expect((reliefUniforms.uReliefMaps.value.image.data as Uint8Array).slice(layer * form.length, (layer + 1) * form.length)).toEqual(form);
    setRelief(false);
  });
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
    const size = RELIEF_SIZE * RELIEF_SIZE * 4;
    const layerAt = (i: number): Uint8Array => (reliefUniforms.uReliefMaps.value.image.data as Uint8Array).slice(i * size, (i + 1) * size);
    const colour = vi.fn(() => { throw new Error('nothing is left to make'); });
    const [first, second, third] = [1, 2, 3].map((v) => new Uint8Array(size).fill(v));
    keepForm('stone', 4242, first!);
    const [before] = reliefSlot('stone', 4242, colour)!;
    expect(reliefStats.pending).toBe(0);
    expect(layerAt(before)).toEqual(first);
    const [waited] = reliefSlot('stone', 4243, colour)!;
    expect(reliefStats.pending).toBe(1);
    keepForm('stone', 4243, second!);
    expect(reliefStats.pending).toBe(0);
    expect(layerAt(waited)).toEqual(second);
    keepForm('stone', 4242, third!);
    expect(layerAt(before)).toEqual(first);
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
    if ('scan' in task) return { surface: task.scan, painted: [] };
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
    const near = new Set<string>(groundsOf('hub')); // (2027-01-01: of the photographed grounds, those of the land one wakes on; the others are read behind the menu)
    const { surfaces, bodies } = makeAhead(groundsOf('hub'));
    expect(Hand.all).toHaveLength(3); // (one core is left to the page)
    const shares: number[] = [];
    const done = { surfaces: false, bodies: false };
    void surfaces((s) => void shares.push(s)).then(() => (done.surfaces = true));
    void bodies().then(() => (done.bodies = true));
    const awaited = (task: Task): boolean => 'surface' in task || ('scan' in task && near.has(task.scan)) || 'leaves' in task || 'waves' in task;
    for (const hand of Hand.all) for (const task of hand.tasks) if (awaited(task)) hand.onmessage!({ data: made(task) });
    await settle();
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    expect(shares.at(-1)).toBe(1);
    expect(Hand.all.flatMap((hand) => hand.tasks).filter((task) => 'scan' in task && awaited(task))).toHaveLength(near.size);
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

  it('are given every photographed ground with the rest, each once, and where the page is told to look for it', () => { // (2026-12-31: a thread's own address is another)
    makeAhead();
    const scans = Hand.all.flatMap((hand) => hand.tasks).flatMap((task) => ('scan' in task ? [task] : []));
    expect(scans.map((s) => s.scan).sort()).toEqual([...SCAN_KINDS].sort());
    expect(new Set(scans.map((s) => s.base)).size).toBe(1);
    expect(new URL(`ground/${scans[0]!.scan}.webp`, scans[0]!.base).pathname).toBe(`/ground/${scans[0]!.scan}.webp`);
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
