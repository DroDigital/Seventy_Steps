/**
 * What a killing blade takes off, and what it leaves (docs/IMPACT.md §7): where its line goes through a body that stands there says which limbs it meets, and how thick they are which of them
 * it goes through; and a limb cut anywhere leaves two halves, each of them the other's rest, and closed where the blade went. Every creature's every limb: tests/limbCutAll.test.ts.
 */

import { describe, expect, it } from 'vitest';
import type { Matter, WeaponPush } from '../src/data/impact';
import { matterOf } from '../src/data/impact';
import { flatParting, fleshOf, RAW_PART, trianglesBy, type Limb } from '../src/render/models/flesh';
import { severing, type Severing } from '../src/render/models/limbCut';
import { cutThrough, insideOf, lengthsOf, mayCut, pointAlong, severed, wayOut } from '../src/render/models/modelCut';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { pointOn } from '../src/render/models/modelPose';
import { remnantOf } from '../src/render/models/modelSever';
import { cutsOf, faultsOf, halvesOf, hollow, nameOf, stood } from './cutBench';
import { modelOf } from './modelRig';

type P = [x: number, y: number, z: number];

/** The body `id` as it stands at rest, looking to +z with its left at +x, and what a blade does to it. */
function body(id: string, matter: Matter = 'flesh') {
  const m = modelOf(id);
  const { mats } = stood(m, { x: 0, z: 0 });
  const lost = new Uint8Array(m.bones.length);
  const at = { x: 0, y: 0, z: 0 };
  const lengthOf = (bone: string) => lengthsOf(m).find((x) => (bone === 'NECK' ? x.neck : bone === 'SKULL' ? x.skull : !x.neck && !x.skull && m.bones[x.bone].name === bone))!;
  /** A place on a limb, by its bone (the neck: 'NECK'), so far along it. */
  const on = (bone: string, share = 0.5): P => {
    const l = lengthOf(bone);
    pointOn(mats, 0, l.bone, [0, 1, 2].map((k) => l.a[k] + (l.b[k] - l.a[k]) * share) as P, at);
    return [at.x, at.y, at.z];
  };
  /** A blade whose line goes from `from` (his hand) to `to`, the way `way`, all in the world. */
  const swing = (from: P, to: P, way: P, arm: WeaponPush = 'axe', heavy = true): Severing => {
    const [f, t, w] = [from, to, way].map(([x, y, z]) => ({ x, y, z }));
    return severing({ model: m, mats, scale: 1, flesh: fleshOf(m), may: mayCut(m), lost, matter }, { edge: { from: f, to: t, way: w }, points: [(f.x + t.x) / 2, (f.y + t.y) / 2, (f.z + t.z) / 2], arm, heavy });
  };
  /** The same swung level across it from its left (1) or its right (-1), as high as `y`, by one who stands before it. */
  const across = (y: number, side: 1 | -1, arm?: WeaponPush, heavy?: boolean): string => said(m, swing([0.3 * side, y, 0.75], [0.3 * side, y, -0.35], [-side, 0, 0], arm, heavy));
  return { m, mats, lost, lengthOf, on, swing, across };
}
const said = (m: CreatureModel, s: Severing): string => [...s.off.map((c) => nameOf(m, c)), ...(s.opened ? [`stays in ${m.bones[s.opened.bone].name}`] : [])].join(', ') || 'nothing';

describe('what a killing blade takes off', () => {
  it('goes by where its line goes: at the neck the head, higher up it stays in the skull, lower down in the trunk', () => {
    const b = body('cthulhu_cultist');
    expect(b.across(b.on('NECK')[1], 1)).toBe('its neck');
    expect(b.across(b.on('SKULL', 0.75)[1], 1)).toBe('stays in head');
    const [, belly] = b.on('chest', 0.15);
    b.lost.fill(1); // (nothing of its limbs in the way)
    b.m.bones.forEach((x, i) => { if (/^(hips|spine|chest|clav)/.test(x.name)) b.lost[i] = 0; });
    expect(b.across(belly, 1)).toMatch(/^stays in (chest|spine|hips)$/);
  });

  it('what it comes to first comes off first, and the trunk behind it stops it: from the left the left arm, from the right the right', () => {
    const b = body('cthulhu_cultist');
    const [, elbow] = b.on('armL', 0.9);
    expect(b.across(elbow, 1)).toMatch(/^(arm|fore)L, stays in/);
    expect(b.across(b.on('armR', 0.9)[1], -1)).toMatch(/^(arm|fore)R, stays in/);
  });

  it('a chop straight down through a forearm held out takes that, and nothing beside it', () => {
    const b = body('cthulhu_cultist');
    const [x, y, z] = b.on('foreL');
    expect(said(b.m, b.swing([x, y + 0.1, z + 0.8], [x, y + 0.1, z - 0.1], [0, -1, 0], 'cutlass'))).toMatch(/^(fore|arm)L$/);
  });

  it('goes as far as the arm behind it: a razor takes nothing, a cane swung hard an ankle and no thigh, an axe both', () => {
    const b = body('cthulhu_cultist');
    const [ankle, thigh] = [b.on('shinL', 0.85)[1], b.on('thighL', 0.3)[1]];
    expect(b.across(ankle, 1, 'razor')).toMatch(/^stays in/);
    expect(b.across(ankle, 1, 'cane')).toMatch(/^(shin|foot)L/);
    expect(b.across(thigh, 1, 'cane')).toMatch(/^stays in thighL|, stays in thighL/);
    expect(b.across(thigh, 1, 'axe')).toMatch(/thighL(?!.*stays in thighL)/);
  });

  it('a light blow takes one thing off, a heavy one two at the most, and a limb once', () => {
    const b = body('cthulhu_cultist');
    for (let y = 0.1; y < 1.9; y += 0.06) for (const side of [1, -1] as const) for (const arm of ['axe', 'cutlass'] as const) for (const heavy of [false, true]) {
      const { off } = b.swing([0.3 * side, y, 0.75], [0.3 * side, y, -0.35], [-side, 0, 0], arm, heavy);
      expect(off.length, `${arm} at ${y.toFixed(2)}`).toBeLessThanOrEqual(heavy ? 2 : 1);
      if (off.length === 2) expect(off[0].off[off[1].length.bone] || off[1].off[off[0].length.bone], `one of them hangs from the other, ${arm} at ${y.toFixed(2)}`).toBe(0);
    }
  });

  it('what is brittle parts more easily than flesh, and hide and bone less', () => {
    const at = (matter: Matter): number => {
      const b = body('cthulhu_cultist', matter);
      let n = 0;
      for (let y = 0.1; y < 1.9; y += 0.03) n += b.swing([0.3, y, 0.75], [0.3, y, -0.35], [-1, 0, 0], 'cutlass', false).off.length;
      return n;
    };
    expect(at('dry')).toBeGreaterThan(at('flesh'));
    expect(at('bone')).toBeLessThan(at('flesh'));
  });

  it('what is gone is not in its way any more: a second blow at the same height meets what stood behind it', () => {
    const b = body('cthulhu_cultist');
    const [, y] = b.on('armL', 0.9);
    const first = b.swing([0.3, y, 0.75], [0.3, y, -0.35], [-1, 0, 0]).off[0];
    first.off.forEach((gone, i) => { if (gone || i === first.length.bone) b.lost[i] = 1; });
    expect(b.across(y, 1)).toMatch(/^stays in/);
  });

  it('a weapon is drawn sweeping at a man’s height: over what stands no higher than his knee it is brought down to it', () => {
    const b = body('zoog');
    const high = b.swing([0.3, 1.1, 0.75], [0.3, 1.1, -0.35], [-1, 0, 0]);
    expect(high.off.length + (high.opened ? 1 : 0), said(b.m, high)).toBeGreaterThan(0);
  });

  it('a skull is never gone through, not even a small one', () => {
    for (const id of ['zoog', 'cat_from_saturn', 'cthulhu_cultist']) {
      const b = body(id);
      const l = b.lengthOf('SKULL');
      expect(l, id).toBeDefined();
      const [x, y, z] = b.on('SKULL', 0.7);
      for (const [from, to, way] of [[[x + 0.3, y, z + 0.6], [x + 0.3, y, z - 0.3], [-1, 0, 0]], [[x, y + 0.2, z + 0.6], [x, y + 0.2, z - 0.3], [0, -1, 0]]] as [P, P, P][]) {
        const s = b.swing(from, to, way);
        expect(s.off.filter((c) => c.length.skull), id).toHaveLength(0);
      }
    }
  });
});

describe('a limb cut through', () => {
  it('what is left of it is seen as it was until it is next drawn, cut a second time or a third: no frame is without it', () => { // (2026-12-30: a body cut before was gone for the frame of the next cut)
    const model = modelOf('ghoul');
    const log: string[] = [];
    let made = 0;
    const r = remnantOf(model, () => { const n = ++made; return { put: () => n, reddened: () => undefined, drop: () => void log.push(`drop ${n}`) }; });
    const [first, second, third] = cutsOf(model).filter((c, i, all) => all.findIndex((o) => o.length.part === c.length.part) === i);
    const how = { matter: 'flesh' as const, ragged: 1 };
    r.sever(first!, how, 0);
    expect(r.put(0)).toBe(1);
    r.sever(second!, how, 0);
    r.sever(third!, how, 0);
    expect(log, 'the frame it was cut in').toEqual([]);
    expect(r.put(0.02)).toBe(2);
    expect(log).toEqual(['drop 1']);
    r.drop();
    expect(log).toEqual(['drop 1', 'drop 2']);
  });

  it('one that is not closed is seen to be open (what the next ones go by)', () => {
    const m = modelOf('cthulhu_cultist');
    for (const cut of cutsOf(m)) halvesOf(m, cut, 'flesh').forEach((h, n) => {
      const open = { ...h, index: h.index.slice(0, h.raw) };
      expect(hollow(fleshOf(m), open, cut.parting.rings[0], n === 1), `${nameOf(m, cut)}, ${n ? 'what comes off' : 'the stump'}`).toBeGreaterThan(0.7); // (not all of it: down an open sleeve the arm in it is seen)
    });
  });

  for (const id of ['cthulhu_cultist', 'deep_one', 'ghoul', 'hybrid_mummy', 'mi_go', 'zoog']) {
    it(`${id}: each half is what the other is not, and both are closed`, () => {
      const m = modelOf(id);
      const cuts = cutsOf(m);
      expect(cuts.length).toBeGreaterThan(8);
      expect(cuts.flatMap((c) => faultsOf(m, c, matterOf(id)))).toEqual([]);
    });
  }

  it('its raw face looks out of what stays and back out of what comes off, and is of the raw flesh’s own part', () => {
    const m = modelOf('cthulhu_cultist');
    for (const cut of cutsOf(m)) halvesOf(m, cut, 'flesh').forEach((h, n) => {
      const { position: pos, aPart: part } = h.carried;
      const way = [0, 0, 0];
      for (let t = h.raw; t < h.index.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((d) => pos.data[h.index[t + k] * 3 + d]));
        const [u, v] = [[0, 1, 2].map((d) => b[d] - a[d]), [0, 1, 2].map((d) => c[d] - a[d])];
        for (let d = 0; d < 3; d++) way[d] += u[(d + 1) % 3] * v[(d + 2) % 3] - u[(d + 2) % 3] * v[(d + 1) % 3];
        for (let k = 0; k < 3; k++) expect(part.data[h.index[t + k]], nameOf(m, cut)).toBe(RAW_PART);
      }
      const looks = way.reduce((s, v, d) => s + v * cut.out[d], 0) / Math.hypot(...way);
      expect(looks * (n ? -1 : 1), `${nameOf(m, cut)}, ${n ? 'what comes off' : 'the stump'}`).toBeGreaterThan(0.75);
    });
  });

  it('is looked for about the limb alone, and the ring found there is the one the whole body has (2027-01-02: every place tried went over every triangle of it)', () => {
    let found = 0;
    for (const id of ['cthulhu_cultist', 'zoog']) {
      const m = modelOf(id);
      const flesh = fleshOf(m);
      for (const l of lengthsOf(m).filter((x) => mayCut(m)[x.bone] && !x.skull)) {
        const limb: Limb = { of: () => true, past: (b) => b !== l.bone, r: l.r, reach: 2.5 * l.r, size: m.height / 1.8 };
        const near = trianglesBy(flesh, [l.a, l.b], limb.reach);
        for (const share of [0.3, 0.7]) {
          const whole = flatParting(flesh, pointAlong(l, share), wayOut(l), limb);
          const about = flatParting(flesh, pointAlong(l, share), wayOut(l), { ...limb, near });
          expect(about?.rings.map((r) => r.points.length), `${id} ${m.bones[l.bone].name}`).toEqual(whole?.rings.map((r) => r.points.length));
          expect(about?.far, `${id} ${m.bones[l.bone].name}`).toEqual(whole?.far);
          if (whole) found++;
        }
        expect(near.length, `${id} ${m.bones[l.bone].name}`).toBeLessThan(flesh.index.length / 3);
      }
    }
    expect(found).toBeGreaterThan(20);
  });

  it('can be cut again: a shin off a leg whose thigh is parted, and the first cut stays closed', () => {
    const m = modelOf('cthulhu_cultist');
    const whole = fleshOf(m);
    const [thigh, neck] = ['thighL', 'NECK'].map((bone) => lengthsOf(m).find((l) => (bone === 'NECK' ? l.neck : !l.neck && m.bones[l.bone].name === bone))!);
    const face = { matter: 'flesh' as const, ragged: 0.5, seed: 3 };
    const first = cutThrough(m, whole, neck, 0.5, wayOut(neck))!;
    const [beheaded] = severed(whole, first, { ...face, inside: insideOf(m, neck, 'flesh'), r: first.across / 2 });
    const second = cutThrough(m, beheaded, thigh, 0.4, wayOut(thigh))!;
    const [stays, off] = severed(beheaded, second, { ...face, inside: insideOf(m, thigh, 'flesh'), r: second.across / 2 });
    expect(hollow(whole, stays, first.parting.rings[0], false), 'the neck, after the leg').toBeLessThan(0.04);
    expect(hollow(beheaded, stays, second.parting.rings[0], false), 'the thigh’s stump').toBeLessThan(0.04);
    expect(hollow(beheaded, off, second.parting.rings[0], true), 'the leg').toBeLessThan(0.04);
  });
});
