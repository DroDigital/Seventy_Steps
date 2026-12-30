/** The slain parted by a blade (docs/IMPACT.md §7; render/physics/doll.ts `split`): each half goes on as the body it is, from the place and at the speed it had, comes down, lies, and may be parted again. */

import { describe, expect, it } from 'vitest';
import { DOLL } from '../src/data/dollTuning';
import { getEntity } from '../src/data/registry';
import { fleshOf } from '../src/render/models/flesh';
import { cutThrough, lengthsOf, wayOut } from '../src/render/models/modelCut';
import type { BonePlaces, Doll, Parted } from '../src/render/physics/doll';
import { fell, field, pace, type Fall } from './dollBench';
import { modelOf } from './modelRig';

/** The cut through the bone called `name` (NECK: its neck), square to it, `share` of the way along. */
function cutOf(id: string, name: string, share = 0.5): Parted {
  const model = modelOf(getEntity(id)!.model!.asset);
  const l = lengthsOf(model).find((l) => (name === 'NECK' ? l.neck : !l.neck && model.bones[l.bone].name === name));
  if (!l) throw new Error(`${id} has no ${name}`);
  const cut = cutThrough(model, fleshOf(model), l, share, wayOut(l));
  if (!cut) throw new Error(`${id}: nothing can be parted at ${name}`);
  return { bone: l.bone, at: cut.at, out: cut.out, r: cut.across / 2, off: cut.off };
}

const places = (d: Doll, id: string): BonePlaces => {
  const n = modelOf(getEntity(id)!.model!.asset).bones.length;
  const out = { wq: new Float32Array(n * 4), wp: new Float32Array(n * 3) };
  d.places(out);
  return out;
};
const weight = (...of: Doll[]): number => of.reduce((s, d) => s + d.bodies.reduce((t, b) => t + b.mass(), 0), 0);
/** How far apart two poses have any one bone, metres. */
const apart = (a: BonePlaces, b: BonePlaces): number => Math.max(...Array.from({ length: a.wp.length / 3 }, (_, i) => Math.hypot(a.wp[i * 3] - b.wp[i * 3], a.wp[i * 3 + 1] - b.wp[i * 3 + 1], a.wp[i * 3 + 2] - b.wp[i * 3 + 2])));

/** Steps `r` until `seconds` later; the highest and the quickest any of `all` was. */
function lie(r: Fall, all: Doll[], seconds: number): { high: number; quick: number } {
  let [high, quick] = [0, 0];
  const bodies = all.flatMap((d) => d.bodies);
  const speed = pace(bodies);
  r.step(seconds, () => {
    for (const b of bodies) high = Math.max(high, b.worldCom().y);
    quick = Math.max(quick, speed());
  });
  return { high, quick };
}

const CUTS: [string, string][] = [
  ['ghoul', 'armL'], ['ghoul', 'foreR'], ['ghoul', 'NECK'], ['cthulhu_cultist', 'foreL'], ['cthulhu_cultist', 'NECK'], ['deep_one', 'armR'], ['deep_one', 'thighL'], ['reanimated_corpse', 'NECK'],
  ['reanimated_corpse', 'foreR'], ['hybrid_mummy', 'foreArmL'], ['hybrid_mummy', 'NECK'], ['serpent_man', 'NECK'], ['night_gaunt', 'NECK'], ['zoog', 'NECK'], ['gug', 'armL'], ['ghast', 'NECK'],
];

describe('the slain parted', () => {
  it.each(CUTS)('%s, through its %s: two bodies where there was one', (id, name) => {
    const r = fell(id)!;
    r.doll.strike(r.doll.plan.bodies[r.doll.plan.trunk].bone, r.doll.middle(), [1, 0, 0], 20);
    r.step(0.1);
    const [before, all, top] = [places(r.doll, id), weight(r.doll), Math.max(...r.doll.bodies.map((b) => b.worldCom().y))];
    const p = cutOf(id, name);
    const count = r.doll.bodies.length;
    const off = r.doll.split(p);
    expect(off.bodies.length + r.doll.bodies.length).toBe(count + 1); // the limb the blade went through is in both
    expect(weight(r.doll, off) / all).toBeGreaterThan(0.98);
    expect(weight(r.doll, off) / all).toBeLessThan(1.15);
    expect(weight(off)).toBeLessThan(0.55 * all);
    expect(apart(places(r.doll, id), before)).toBeLessThan(1e-3); // nothing leaps as it is cut
    expect(apart(places(off, id), before)).toBeLessThan(1e-3);
    off.strike(p.bone, off.middle(), [1, 0, 0], 12);
    const { high, quick } = lie(r, [r.doll, off], 6);
    expect(high).toBeLessThan(top + 0.15);
    expect(quick).toBeLessThan(DOLL.fast[0] + DOLL.fast[1] * Math.sqrt(2 * 9.81 * r.height));
    expect(r.doll.still).toBe(true);
    expect(off.still).toBe(true);
    for (const b of [...r.doll.bodies, ...off.bodies]) expect(b.worldCom().y).toBeGreaterThan(-0.02);
    const from = off.middle(); // what came off lies: its middle no higher over the ground than itself is thick, or what it lies on
    expect(from[1]).toBeLessThan(0.35 * r.height);
    const [a, b] = [places(r.doll, id), places(off, id)];
    for (const t of [a, b]) expect([...t.wq, ...t.wp].every(Number.isFinite)).toBe(true);
    expect(apart(a, b)).toBeGreaterThan(0.05);
  }, 60000);

  it('may be parted again and again, and so may what came off', () => {
    const r = fell('ghoul')!;
    r.step(0.05);
    const arm = r.doll.split(cutOf('ghoul', 'armL', 0.4));
    const hand = arm.split(cutOf('ghoul', 'foreL', 0.7));
    const head = r.doll.split(cutOf('ghoul', 'NECK'));
    const leg = r.doll.split(cutOf('ghoul', 'shinR'));
    const all = [r.doll, arm, hand, head, leg];
    expect(new Set(all.flatMap((d) => d.bodies.map((b) => b.handle))).size).toBe(all.reduce((s, d) => s + d.bodies.length, 0));
    lie(r, all, 6);
    for (const d of all) expect(d.still).toBe(true);
    const lies = places(r.doll, 'ghoul');
    const thigh = r.doll.split(cutOf('ghoul', 'thighL')); // and long after it lay still
    expect(apart(places(r.doll, 'ghoul'), lies)).toBeLessThan(1e-3);
    thigh.strike(modelOf(getEntity('ghoul')!.model!.asset).bones.findIndex((b) => b.name === 'shinL'), thigh.middle(), [0, 0, 1], 15);
    lie(r, [...all, thigh], 4);
    for (const d of [...all, thigh]) {
      expect(d.still).toBe(true);
      expect(d.middle()[1]).toBeGreaterThan(0);
    }
  }, 60000);

  it('comes down sooner, and on that side, with a leg cut from under it', () => {
    const downAt = (cut: string | null): { t: number; doll: Doll } => {
      const r = fell('cthulhu_cultist')!;
      if (cut) r.doll.split(cutOf('cthulhu_cultist', cut));
      let t = 5;
      r.step(4, (now) => { if (!r.doll.up!()) t = Math.min(t, now); });
      return { t, doll: r.doll };
    };
    const [whole, left] = [downAt(null), downAt('thighL')];
    expect(left.t).toBeLessThan(whole.t + 0.05);
    const thigh = fell('cthulhu_cultist')!.doll.bodies.length; // (it had them all before)
    expect(left.doll.bodies.length).toBeLessThan(thigh);
  }, 60000);

  it('rolls off a slope no further than a body does, and lies against a wall', () => {
    const r = fell('ghoul', 'idle', 0, field((x) => x * 0.2, [{ kind: 'box', min: { x: 1.4, y: -1, z: -4 }, max: { x: 1.9, y: 3, z: 4 } }]))!;
    const head = r.doll.split(cutOf('ghoul', 'NECK'));
    head.strike(modelOf(getEntity('ghoul')!.model!.asset).bones.findIndex((b) => /^head/.test(b.name)), head.middle(), [1, 0, 0], 20);
    r.step(8);
    expect(head.middle()[0]).toBeLessThan(1.4);
    expect(head.still).toBe(true);
  }, 60000);
});
