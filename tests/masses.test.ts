/**
 * What stands gathered on the planted lands beyond the earth (data/plantings.ts `Mass`; world/massForms.ts, world/masses.ts, render/masses/; docs/FLORA_OUTER.md, "How it is laid"): each piece has its size and its
 * shape, and is drawn about as large as it is set down; every plan is laid in its realm, off the ways and the foes' posts; and from the roads something great is seen near by.
 */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { MASS_KITS } from '../src/data/massKits';
import { PLANTINGS } from '../src/data/plantings';
import { REGIONS } from '../src/data/regions';
import { MASS_SHAPES } from '../src/render/masses/index';
import { MASS_FORMS } from '../src/world/massForms';
import { makeProp } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { segmentDistance } from '../src/world/roads';

const realms = Object.entries(PLANTINGS).flatMap(([id, p]) => (p?.masses?.length ? [[id, p.masses] as const] : []));

it('every piece has a size and a shape, and every plan is made of them', () => {
  expect(Object.keys(MASS_SHAPES).sort()).toEqual(Object.keys(MASS_KITS).sort());
  for (const [name, form] of Object.entries(MASS_FORMS)) for (let seed = 1; seed < 9; seed++) {
    const pieces = form(createRng(seed), 1);
    expect(pieces.length, name).toBeGreaterThan(0);
    expect(pieces[0]!.of, `${name}: the first of it stands`).toBeUndefined();
    for (const q of pieces) {
      expect(MASS_KITS[q.id], `${name}: ${q.id}`).toBeDefined();
      expect(!!MASS_KITS[q.id]!.walk, `${name}: ${q.id} hangs, or stops him`).toBe(q.of !== undefined);
      if (q.of !== undefined) expect(pieces[q.of]!.of).toBeUndefined();
    }
  }
});

it.each(Object.entries(MASS_SHAPES))('%s is drawn within a stride of what it is set down as', (id, shape) => {
  const kit = MASS_KITS[id]!;
  for (const v of [0, 1]) for (let seed = 3; seed < 6; seed++) {
    const p = { ...makeProp('rock', 0, 0, createRng(seed)), kind: 'set' as const, w: kit.w, d: kit.d, h: kit.h, yaw: 0, seed, set: { id, scale: 1, v } };
    for (const { geo } of shape(p, [1, 1, 1])) {
      if (!geo) expect.fail('nothing of it');
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox!;
      for (const k of [min.x, min.y, min.z, max.x, max.y, max.z]) expect(Number.isFinite(k)).toBe(true);
      if (id !== 'pk_keel') expect(max.y).toBeLessThan(kit.h * 1.6 + 4); // (the post of its bow stands on it)
      if (kit.round && id !== 'pk_rib') expect(Math.max(-min.x, max.x)).toBeLessThan(kit.w * 1.7 + 1);
    }
  }
});

describe.each(realms)('the masses of %s', (id, masses) => {
  const plan = regionPlan(REGIONS.find((r) => r.id === id)!);
  const props = [...plan.props.values()].flat().filter((p) => p.set && p.set.id in MASS_KITS);
  const posts = [...plan.spawns.values()].flat().map((s) => s.at);

  it('are of plans there are, and each piece of them stands somewhere', () => {
    for (const m of masses) expect(MASS_FORMS[m.form], m.form).toBeDefined();
    const wanted = new Set(masses.flatMap((m) => [1, 2, 3, 4].flatMap((seed) => MASS_FORMS[m.form]!(createRng(seed), 1).map((q) => q.id))));
    expect([...new Set(props.map((p) => p.set!.id))].sort()).toEqual([...wanted].sort());
  });

  it('leave the ways and the posts clear', () => {
    for (const p of props) {
      if (MASS_KITS[p.set!.id]!.walk) continue;
      for (const r of plan.roads) for (let k = 1; k < r.pts.length; k++) expect(segmentDistance(p.x, p.z, r.pts[k - 1]!, r.pts[k]!) - r.width / 2, `${p.set!.id} at ${p.x}, ${p.z}`).toBeGreaterThan(0.5);
      if (posts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.5)) expect.fail(`${p.set!.id} on the post at ${p.x}, ${p.z}`);
    }
  });

  it('are seen from nearly all of the roads', () => {
    let [of, without] = [0, 0];
    const high = props.filter((p) => p.h >= 4 && !MASS_KITS[p.set!.id]!.walk);
    for (const r of plan.roads) for (let k = 1; k < r.pts.length; k++) {
      const [x, z] = [(r.pts[k - 1]!.x + r.pts[k]!.x) / 2, (r.pts[k - 1]!.z + r.pts[k]!.z) / 2];
      of++;
      if (!high.some((p) => Math.hypot(p.x - x, p.z - z) < 40)) without++;
    }
    expect(without / of).toBeLessThan(0.25); // (a god's own place is bare of them)
  });
});
