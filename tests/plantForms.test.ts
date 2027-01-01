/**
 * The plants of every planted realm (render/planting/family.ts; docs/FLORA.md, "Planting a realm"): each of its drawings is put together whole, of cells its sheet has, a unit high from its foot; the
 * farther ones are lighter; its leaves are of no colour an anomaly has; and its sheet's smaller copies show as much of a plant as the whole one.
 */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { PLANTINGS } from '../src/data/plantings';
import { isStand } from '../src/data/stands';
import { drain } from '../src/core/slicer';
import { Brush } from '../src/render/planting/brush';
import { FAMILIES, type Form } from '../src/render/planting/family';
import { Sprout } from '../src/render/planting/sprout';
import { makeForms, Plot, UNITS } from '../src/render/planting/stamp';

const ANOMALIES = [0.909, 0.757, 0.426];
const hueOf = (r: number, g: number, b: number): [hue: number, saturation: number] => {
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = high - low;
  if (d === 0) return [0, 0];
  const h = high === r ? ((g - b) / d + 6) % 6 : high === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, d / high];
};

/** How tall the tallest of each form is set in a realm: a mat a hand high is as wide as a bush is when it is set three metres tall, and reaches as far down a slope. */
function tallest(of: unknown, out: Record<string, number> = {}): Record<string, number> {
  if (typeof of !== 'object' || of === null) return out;
  const { form, tall } = of as { form?: unknown; tall?: readonly number[] };
  if (typeof form === 'string' && tall) out[form] = Math.max(out[form] ?? 0, ...tall);
  for (const part of Object.values(of)) tallest(part, out);
  return out;
}

it('every planted realm has a family, and every family a planting', () => {
  expect(Object.keys(FAMILIES).sort()).toEqual(Object.keys(PLANTINGS).sort());
});

describe.each(Object.entries(FAMILIES))('the plants of %s', (_, family) => {
  const { sheet, forms } = family!;
  const hangs = new Set((PLANTINGS[family!.region]?.climbs?.down ?? []).map((d) => d.form));
  const make = (form: Form, level: 0 | 1 | 2, n: number): Sprout => {
    const b = new Sprout(sheet);
    form.make(b, level, createRng(77 + n), n);
    return b;
  };

  it.each(Object.entries(forms))('%s is whole in each of its drawings', (name, form) => {
    const faces: number[] = [];
    for (const level of [0, 1, 2] as const) {
      let most = 0;
      for (let n = 0; n < form.variants[level]; n++) {
        const b = make(form, level, n);
        expect(b.count).toBeGreaterThan(3);
        expect(b.index.length % 3).toBe(0);
        expect(Math.max(...b.index)).toBeLessThan(b.count);
        for (const list of [b.place, b.normal, b.uv, b.tint, b.wind]) expect(list.every(Number.isFinite)).toBe(true);
        expect(Math.min(...b.uv)).toBeGreaterThanOrEqual(0);
        expect(Math.max(...b.uv)).toBeLessThanOrEqual(1);
        const ys = b.place.filter((__, i) => i % 3 === 1);
        if (hangs.has(name)) expect(Math.min(...ys)).toBeGreaterThan(-1.3);
        else expect(Math.max(...ys), `${name} ${level}.${n}`).toBeLessThan(1.8);
        expect(Math.max(...b.tint.filter((__, i) => i % 4 === 3)), 'a light of its own').toBeLessThanOrEqual(0.7);
        most = Math.max(most, b.index.length / 3);
      }
      faces.push(most);
    }
    expect(faces[1]).toBeLessThanOrEqual(faces[0]!);
    expect(faces[2]).toBeLessThanOrEqual(faces[1]!);
  });

  it('bear no sculpt\'s name, for that would stand in their place', () => {
    expect(Object.keys(forms).filter(isStand)).toEqual([]);
  });

  it('are set down within what their points can hold', () => {
    drain(makeForms(family!));
    const plot = new Plot();
    plot.begin(family!, 0, 100, 20, 200);
    const high = tallest(PLANTINGS[family!.region]);
    for (const form of Object.keys(forms)) if (!hangs.has(form)) plot.set({ form, x: 108, y: 26, z: 192, tall: high[form] ?? 3, yaw: 1, lean: 0.4, gx: 0.3, gz: -0.3, seed: 0.37, tone: 0.5 });
    const cut = plot.cut()!;
    expect(cut.plants).toBe(Object.keys(forms).length - hangs.size);
    expect(Math.max(...cut.place.filter((__, i) => i % 4 < 3).map(Math.abs))).toBeLessThan(32 * UNITS);
    expect(cut.low).toBeGreaterThan(1);
  });

  it('are painted in no anomaly\'s colour, each cell of the sheet with something in it, and keep their cover as they shrink', () => {
    const brush = new Brush(sheet);
    family!.paint(brush);
    const copies = brush.copies();
    const whole = copies[0]!;
    let [seen, wrong] = [0, 0];
    for (let i = 0; i < whole.w * whole.h; i++) {
      if (whole.data[i * 4 + 3]! < 128) continue;
      seen++;
      const [hue, saturation] = hueOf(whole.data[i * 4]!, whole.data[i * 4 + 1]!, whole.data[i * 4 + 2]!);
      if (Math.max(whole.data[i * 4]!, whole.data[i * 4 + 1]!, whole.data[i * 4 + 2]!) > 80 && saturation >= 0.3 && ANOMALIES.some((a) => Math.abs(a - hue) < 0.06)) wrong++;
    }
    expect(wrong / seen).toBeLessThan(0.01);
    const share = (n: number, cell: { x: number; y: number; w: number; h: number }): number => {
      const c = copies[n]!;
      let k = 0;
      for (let y = cell.y >> n; y < (cell.y + cell.h) >> n; y++) for (let x = cell.x >> n; x < (cell.x + cell.w) >> n; x++) if (c.data[(y * c.w + x) * 4 + 3]! >= 128) k++;
      return k / (((cell.w >> n) * cell.h) >> n);
    };
    for (const [name, cell] of Object.entries(sheet.cells)) {
      const full = share(0, cell);
      expect(full, name).toBeGreaterThan(0.03);
      if (Math.min(cell.w, cell.h) >= 128) expect(share(3, cell) / full, `${name}, an eighth of its size`).toBeGreaterThan(0.6);
    }
  }, 60_000);
});
