/**
 * The gauges of the afflictions, each filled by its own matter (src/ui/phials.ts, phialMotion.ts, markArt.ts, src/render/instrument/phial*.ts; docs/AFFLICTION_LOOKS.md §4, "The gauges"). The author, 2027-01-02: the looks "scale
 * smoothly in proportion to the gauge, reaching full intensity at completion and remaining nearly imperceptible at low levels; transitions during reagent-based remediation should also be visually seamless".
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AFFLICTION_IDS, type AfflictionId } from '../src/data/afflictions';
import { GAUGE_GOES, MARK, PHIAL, PHIAL_MATTERS } from '../src/data/gaugeTuning';
import { MATTER } from '../src/render/instrument/phialMatter';
import { phialPage, type PhialFrame } from '../src/render/instrument/phials';
import { phialFrag } from '../src/render/instrument/phialShaders';
import { drawMark, markSide } from '../src/ui/markArt';
import { createPhialMotion, type PhialNow } from '../src/ui/phialMotion';
import { createPhials } from '../src/ui/phials';

const stage = vi.hoisted(() => ({ canvas: { style: {} as Record<string, string>, setAttribute: () => undefined }, ready: true, drawn: [] as { frames: readonly unknown[]; time: number }[], draw(frames: readonly unknown[], time: number) { this.drawn.push({ frames, time }); } }));
vi.mock('../src/render/instrument/phials', async (whole) => ({ ...(await whole<typeof import('../src/render/instrument/phials')>()), phialStage: () => stage }));
vi.mock('../src/ui/uiScale', () => ({ hudScale: () => 1, hudSharpness: () => 1 }));
const still = vi.hoisted(() => ({ on: false }));
vi.mock('../src/ui/menuFx', () => ({ reducedMotion: () => still.on }));

const FRAME = 1 / 60;
type Motion = ReturnType<typeof createPhialMotion>;

/** Every frame of `seconds`. */
const run = (m: Motion, seconds: number): PhialNow[] => Array.from({ length: Math.round(seconds / FRAME) }, () => m.step(FRAME));
/** The farthest that any of these goes from one frame to the next. */
const leap = (frames: readonly PhialNow[], keys: readonly (keyof PhialNow)[]): number => Math.max(...frames.slice(1).flatMap((f, i) => keys.map((k) => Math.abs(f[k] - frames[i]![k]))));

describe('how what is in a gauge moves', () => {
  it('is hardly to be seen while there is hardly anything in it, and the more so the fuller it is', () => {
    const seen = [0.01, 0.08, 0.16, 0.3, 0.8].map((fill) => {
      const m = createPhialMotion();
      m.set({ fill, left: 0 });
      return run(m, 2).at(-1)!;
    });
    expect(seen[0]!.seen).toBeLessThan(0.45);
    expect(seen.map((s) => s.seen)).toEqual([...seen].map((s) => s.seen).sort((a, b) => a - b));
    expect(seen.at(-1)!.seen).toBeGreaterThan(0.99);
    expect(seen.at(-1)!.fill).toBeCloseTo(0.8, 2);
    expect(seen.every((s) => s.lit === 0), 'nothing of what has hold of him before it has').toBe(true);
  });

  it('goes on without a jump as a blow adds to it, as it wears off and as a dose ends it', () => {
    const m = createPhialMotion();
    m.set({ fill: 0.2, left: 0 });
    const all = run(m, 1);
    m.set({ fill: 0.6, left: 0 });
    all.push(...run(m, 1));
    for (let n = 0.6; n > 0.3; n -= 0.002) {
      m.set({ fill: n, left: 0 });
      all.push(...run(m, FRAME));
    }
    m.leaves();
    const ending = run(m, (GAUGE_GOES.drains + GAUGE_GOES.fades) / 1000);
    all.push(...ending);
    expect(leap(all, ['fill', 'rest', 'seen', 'lit', 'ends'])).toBeLessThan(0.14);
    expect(leap(ending, ['fill', 'rest', 'was', 'seen', 'lit', 'ends'])).toBeLessThan(0.1);
    const dry = ending.findIndex((f) => f.fill < 0.005);
    expect(ending[dry]!.seen, 'it runs dry before it fades').toBeGreaterThan(0.9);
    expect(ending.at(-1)!.seen, 'and nothing of it is left when its row goes').toBeLessThan(0.01);
  });

  it('takes hold from where it stood: the same stuff goes on, and the moment of it is known', () => {
    const m = createPhialMotion();
    m.set({ fill: 0.95, left: 0 });
    const before = run(m, 1).at(-1)!;
    m.set({ fill: 0, left: 1 });
    m.takes();
    const after = run(m, 1.5);
    expect(after[0]!.took).toBeLessThan(0.05);
    const has = [before, ...after].map((f) => Math.max(f.fill, f.rest));
    expect(Math.min(...has)).toBeGreaterThan(0.85);
    expect(after.at(-1)!.lit).toBeGreaterThan(0.95);
  });

  it('comes afresh after it is gone, with nothing of the last one on the glass', () => {
    const m = createPhialMotion();
    m.set({ fill: 0.9, left: 0.9 });
    run(m, 1);
    m.gone();
    m.set({ fill: 0.1, left: 0 });
    const first = m.step(FRAME);
    expect(first.was).toBeLessThan(0.1);
    expect(first.lit).toBe(0);
  });

  it('with Reduced motion no heart beats in it and nothing bursts', () => {
    const m = createPhialMotion();
    m.set({ fill: 0.5, left: 0.5 });
    m.takes();
    const [a, b] = [m.step(FRAME, true), m.step(FRAME, true)];
    expect(a.took).toBeGreaterThan(10);
    expect(b.beat).toBe(a.beat);
  });
});

describe('the gauges on the page', () => {
  afterEach(() => {
    still.on = false;
    stage.ready = true;
    stage.drawn.length = 0;
  });
  const box = { left: 0, top: 0, bottom: 30 };
  const page = () => {
    const column = { dataset: {} as Record<string, string>, prepend: () => undefined, getBoundingClientRect: () => box } as unknown as HTMLElement;
    const root = { style: { display: 'none' }, getBoundingClientRect: () => box } as unknown as HTMLElement;
    const phials = createPhials(column);
    return { column, root, phials, row: phials.add(root, 'burn') };
  };

  it('nothing is drawn while nobody is ill', () => {
    const { phials, column } = page();
    for (let t = 0; t < 2000; t += 16) phials.draw(t);
    expect(stage.drawn).toEqual([]);
    expect(stage.canvas.style['display']).toBe('none');
    expect(column.dataset['drawn'], 'the first wound does not show the plain runs for a frame').toBe('1');
  });

  it('the first to come after a quiet spell begins at its beginning, and the moment it takes hold is seen', () => {
    const { phials, root, row } = page();
    const frame = (): PhialFrame => stage.drawn.at(-1)!.frames[0] as PhialFrame;
    root.style.display = '';
    row.set({ fill: 0.5, left: 0 });
    for (let t = 0; t < 1000; t += 16) phials.draw(t);
    root.style.display = 'none';
    for (let t = 1000; t < 6000; t += 16) phials.draw(t);
    root.style.display = '';
    row.set({ fill: 0.5, left: 0 });
    phials.draw(6000);
    expect(frame().seen).toBeLessThan(0.05);
    expect(frame().fill).toBeLessThan(0.05);
    root.style.display = 'none';
    phials.draw(6040);
    root.style.display = '';
    row.set({ fill: 0, left: 1 });
    row.takes();
    phials.draw(16000);
    expect(frame().took).toBeLessThan(0.05);
    expect(frame().seen, 'what takes hold at one blow is there with its flash').toBeGreaterThan(0.6);
  });

  it('a gauge that stood before the canvas could be drawn on fades into it', () => {
    stage.ready = false;
    const { phials, root, row, column } = page();
    root.style.display = '';
    row.set({ fill: 0.6, left: 0 });
    for (let t = 0; t < 1000; t += 16) phials.draw(t);
    stage.ready = true;
    phials.draw(1000);
    expect(column.dataset['drawn']).toBe('1');
    expect((stage.drawn[0]!.frames[0] as PhialFrame).seen).toBeLessThan(0.05);
  });

  it('says when they stand high enough to reach what he has to do in a small window', () => {
    const { phials, root, column } = page();
    const more = Array.from({ length: PHIAL.many }, () => ({ style: { display: 'none' }, getBoundingClientRect: () => box }) as unknown as HTMLElement);
    for (const r of more) phials.add(r, 'frost').set({ fill: 0.5, left: 0 });
    root.style.display = '';
    phials.draw(0);
    expect(column.dataset['many']).toBe('0');
    for (const r of more) r.style.display = '';
    phials.draw(40);
    expect(column.dataset['many']).toBe('1');
  });

  it('with Reduced motion it is drawn once for each thing that changes', () => {
    still.on = true;
    const { phials, root, row } = page();
    root.style.display = '';
    row.set({ fill: 0.4, left: 0 });
    for (let t = 0; t < 6000; t += 16) phials.draw(t);
    const once = stage.drawn.length;
    for (let t = 6000; t < 12000; t += 16) phials.draw(t);
    expect(once).toBeGreaterThan(0);
    expect(stage.drawn.length).toBe(once);
    expect(new Set(stage.drawn.map((d) => d.time)).size).toBe(1);
  });

  it('where the canvas is not to be had the plain runs are seen', () => {
    stage.ready = false;
    const { phials, root, row, column } = page();
    root.style.display = '';
    row.set({ fill: 0.4, left: 0 });
    phials.draw(0);
    expect(column.dataset['drawn']).toBe('0');
    expect(stage.drawn).toEqual([]);
  });

  it('its page holds every row whole, with what stands over and under it', () => {
    const at = (y: number, long: number): PhialFrame => ({ matter: 'burn', x: PHIAL.rim, y, long, seen: 1, fill: 1, rest: 1, was: 1, lit: 1, flow: 0, took: 9, ends: 0, beat: 0 });
    const { wide, tall } = phialPage([at(15, 190), at(190, 420)]);
    expect(wide - PHIAL.margin).toBeGreaterThan(PHIAL.rim + PHIAL.from + 420 + 8);
    expect(tall - PHIAL.margin).toBeGreaterThan(190 + PHIAL.rim + 12);
  });
});

/** The hue (degrees), the saturation and the light of a colour. */
function hsv([r, g, b]: readonly number[]): { h: number; s: number; v: number } {
  const [v, low] = [Math.max(r!, g!, b!), Math.min(r!, g!, b!)];
  const d = v - low;
  const h = !d ? 0 : v === r ? ((g! - b!) / d + 6) % 6 : v === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4;
  return { h: h * 60, s: v ? d / v : 0, v };
}

describe('what fills them', () => {
  const colours = (src: string): number[][] => [...src.matchAll(/vec3\((\d\.\d+), (\d\.\d+), (\d\.\d+)\)/g)].map((m) => m.slice(1).map(Number)).filter((c) => Math.max(...c) > 0.2 && Math.max(...c) <= 1);

  it('is another program for each, whole in itself', () => {
    const all = PHIAL_MATTERS.map(phialFrag);
    expect(new Set(all).size).toBe(PHIAL_MATTERS.length);
    for (const src of all) for (const part of ['void within(', 'void pool(', 'void behind(', 'void over(', 'void main(']) expect(src.split(part).length, part).toBe(2);
  });

  it.each(['bleed', 'poison', 'burn', 'frost', 'stone'] as const)('%s has no colour an anomaly is known by', (matter) => {
    const odd = colours(MATTER[matter]).filter((c) => {
      const { h, s } = hsv(c);
      return s >= 0.3 && !((h >= 3.9 && h <= 117) || (h >= 190 && h <= 238));
    });
    expect(odd).toEqual([]);
  });

  it('never asks for a power of what may be under nothing', () => {
    for (const src of Object.values(MATTER)) for (const m of src.matchAll(/pow\(([^;]{0,12})/g)) expect(m[1]).toMatch(/^max\(/);
  });
});

describe('the small signs', () => {
  afterEach(() => void vi.unstubAllGlobals());

  /** A canvas that holds every number it is given to being one. */
  function paper() {
    const calls: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(_, name: string) {
        if (name === 'measureText') return () => ({ actualBoundingBoxLeft: 0, actualBoundingBoxRight: 15, actualBoundingBoxAscent: 14, actualBoundingBoxDescent: 1 });
        if (name === 'createLinearGradient') return () => ({ addColorStop: () => undefined });
        return (...args: unknown[]) => {
          calls.push(name);
          for (const a of args) if (typeof a === 'number') expect(Number.isFinite(a), `${name}(${args.join()})`).toBe(true);
        };
      },
      set(_, name: string, value: unknown) {
        if (typeof value === 'string') expect(value, name).not.toMatch(/NaN|undefined/);
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, calls };
  }
  const now = (s: Partial<PhialNow>): PhialNow => ({ seen: 1, fill: 0, rest: 0, was: 0, lit: 0, flow: 0, took: 60, ends: 0, beat: 0, ...s });
  const drawn = (kind: AfflictionId, s: Partial<PhialNow>): number => {
    const { ctx, calls } = paper();
    drawMark(ctx, kind, now(s), 3.3, 17, 2);
    return calls.length;
  };

  it.each(AFFLICTION_IDS)('%s: drawn at every stage of it, and something leaves the sign only while it has hold', (kind) => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paper().ctx }) });
    const loads = drawn(kind, { fill: 0.5 });
    const holds = drawn(kind, { rest: 0.7, lit: 1 });
    expect(holds).toBeGreaterThan(loads);
    expect(drawn(kind, { rest: 0.7, lit: 1, ends: 1 }), 'a dose takes that with it').toBeLessThan(holds);
    for (const s of [{}, { fill: 1 }, { fill: 0.3, rest: 0.6, lit: 1, took: 0 }, { rest: 0.01, lit: 0.4, ends: 1 }]) expect(drawn(kind, s)).toBeGreaterThan(0);
  });

  it('leaves room about a sign for what leaves it', () => {
    expect(markSide(17)).toBe(17 + MARK.pad * 2);
  });
});
