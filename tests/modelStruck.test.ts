/** A living foe answers a blow with the whole of it (docs/IMPACT.md §2): away from the blow and closed about the wound, on feet that stay, no joint past what it can do, and back to where it was. */

import { describe, expect, it } from 'vitest';
import { getEntity } from '../src/data/registry';
import { PUSH } from '../src/data/impact';
import { JOLT } from '../src/data/joltTuning';
import { createStruck, frameOf, jolt, layStruck, stepStruck, type Struck } from '../src/render/models/modelStruck';
import { boneMatrices, createPose, createScratch, sampleClip, type Pose } from '../src/render/models/modelPose';
import { dollPlan } from '../src/render/physics/dollPlan';
import { conj, log, mul, quatAt, rotate, type Q, type V } from '../src/render/physics/turns';
import { modelOf } from './modelRig';

const FRONT: V = [0, 0, 1];
const LEFT: V = [-1, 0, 0]; // (of the picture: what comes from there goes toward +x)

const rig = (id: string) => {
  const model = modelOf(getEntity(id)!.model!.asset);
  const frame = frameOf(model, dollPlan(model)!);
  const n = model.bones.length;
  const pose = createPose(n);
  sampleClip(model.clips.get('idle')!, 0, pose);
  const placed = (p: Pose): Float32Array => {
    const s = createScratch(n);
    boneMatrices(model, p, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, new Float32Array(n * 12), 0);
    return s.wp;
  };
  const at = (wp: Float32Array, b: number): V => [wp[b * 3], wp[b * 3 + 1], wp[b * 3 + 2]];
  const rest = placed(pose);
  const [foot, neck] = [frame.foot, frame.column[frame.column.length - 1]];
  /** The part of the trunk a blow at the height `h` of it (0 the hips, 1 the neck) meets, and where. */
  const trunkAt = (h: number): { bone: number; at: V } => {
    const [a, b] = [at(rest, foot), at(rest, neck)];
    const p: V = [a[0] + (b[0] - a[0]) * h, a[1] + (b[1] - a[1]) * h, a[2] + (b[2] - a[2]) * h];
    const on = [foot, ...frame.column.slice(0, -1)].reduce((x, y) => (at(rest, y)[1] <= p[1] + 1e-6 && at(rest, y)[1] >= at(rest, x)[1] ? y : x), foot);
    return { bone: h >= 1 ? neck : on, at: p };
  };
  /** Strikes it, and shows what it does frame by frame. */
  const strike = (bone: number, where: V, from: V, push: number, see: (now: Float32Array, s: Struck, p: Pose, f: number) => void, seconds = 0.8): Struck => {
    const s = createStruck();
    jolt(s, frame, { bone, at: where, dir: [-from[0], -from[1], -from[2]], from, push }, rest, 1);
    for (let f = 1; f <= seconds * 60; f++) {
      stepStruck(s, 1 / 60);
      const p = layStruck(s, frame, model, pose, true);
      see(placed(p), s, p, f);
    }
    return s;
  };
  /** How each bone is turned in the body's frame. */
  const world = (p: Pose): Q[] => {
    const wq: Q[] = [];
    model.bones.forEach((b, i) => { const own = quatAt(p.rot, i * 4); wq[i] = b.parent < 0 ? own : mul(wq[b.parent], own); });
    return wq;
  };
  return { model, frame, pose, rest, foot, neck, at, trunkAt, strike, world };
};
const gap = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FOES = ['ghoul', 'cthulhu_cultist', 'deep_one', 'serpent_man', 'man_of_leng', 'innsmouth_hybrid'] as const;

describe('a foe struck', () => {
  it.each(FOES)('%s: struck in the head it goes the way of the blow, on feet that stay, and comes back', (id) => {
    const r = rig(id);
    expect(r.frame.legs.length).toBeGreaterThanOrEqual(2);
    const { bone, at } = r.trunkAt(1);
    let [far, slid] = [0, 0];
    const s = r.strike(bone, [at[0], at[1] + 0.1, at[2]], LEFT, PUSH.axe[1], (now) => {
      far = Math.max(far, now[bone * 3] - r.rest[bone * 3]);
      for (const leg of r.frame.legs) slid = Math.max(slid, gap(r.at(now, leg[leg.length - 1]), r.at(r.rest, leg[leg.length - 1])));
    }, 2.6);
    expect(far).toBeGreaterThan(0.09);
    expect(far).toBeLessThan(0.6);
    expect(slid).toBeLessThan(0.03);
    expect(s.live).toBe(false);
  });

  it.each(FOES)('%s: struck in the belly it doubles up over the place while its hips are driven from it, and struck there from behind it arches', (id) => {
    const r = rig(id);
    const { bone, at } = r.trunkAt(0);
    for (const from of [1, -1]) {
      const had = r.world(r.pose)[r.neck];
      let [closed, hips] = [0, 0];
      r.strike(bone, at, [0, 0, from], PUSH.cane[1], (now, _, p) => {
        closed = Math.max(closed, log(mul(r.world(p)[r.neck], conj(had)))[0] * from); // (radians its neck is turned over toward the side the blow came from)
        hips = Math.min(hips, (r.at(now, r.foot)[2] - r.at(r.rest, r.foot)[2]) * from);
      });
      expect(closed, from > 0 ? 'from the front' : 'from behind').toBeGreaterThan(0.2);
      expect(closed).toBeLessThan(1.2);
      expect(hips).toBeLessThan(-0.02);
      expect(hips).toBeGreaterThan(-0.2);
    }
  });

  it('its arms stay where they were as the trunk is thrown from under them', () => {
    const r = rig('cthulhu_cultist');
    const arm = r.frame.limbs.find((l) => l.length > 1)!;
    const [shoulder, hand] = [arm[1].bone, arm[arm.length - 1].tip];
    const { bone, at } = r.trunkAt(1);
    const [went, came]: [number[], number[]] = [[], []];
    r.strike(bone, [at[0], at[1] + 0.1, at[2]], FRONT, PUSH.axe[1], (now, _, __, f) => {
      if (f > 6) return;
      went.push(r.rest[shoulder * 3 + 2] - now[shoulder * 3 + 2]);
      came.push(r.rest[hand * 3 + 2] - now[hand * 3 + 2]);
    });
    expect(went[5]).toBeGreaterThan(0.05);
    expect(came[5]).toBeLessThan(went[5] * 0.8);
  });

  it('answers a heavier blow more, small bodies too, and a bigger body less', () => {
    const swing = (id: string, push: number): number => {
      const r = rig(id);
      const { bone, at } = r.trunkAt(1);
      let far = 0;
      r.strike(bone, at, LEFT, push, (now) => (far = Math.max(far, gap(r.at(now, bone), r.at(r.rest, bone)))), 0.6);
      return far / r.model.height;
    };
    for (const id of ['ghoul', 'cthulhu_cultist', 'ghast']) expect(swing(id, PUSH.axe[1]), id).toBeGreaterThan(swing(id, PUSH.razor[0]) * 1.4);
    expect(swing('gug', PUSH.cane[0])).toBeLessThan(swing('ghoul', PUSH.cane[0]) * 0.5);
  });

  it('drops on the leg that is struck', () => {
    const r = rig('ghoul');
    const leg = r.frame.legs[0];
    let low = 0;
    r.strike(leg[1], r.at(r.rest, leg[1]), LEFT, PUSH.axe[0], (now) => (low = Math.min(low, now[leg[0] * 3 + 1] - r.rest[leg[0] * 3 + 1])), 0.4);
    expect(low).toBeLessThan(-0.03);
    expect(low).toBeGreaterThan(-0.25);
  });

  it.each([...FOES, 'ghast', 'moon_beast', 'mi_go', 'gug'])('%s: no joint is asked for more than it can do, whatever strikes it and wherever', (id) => {
    const r = rig(id);
    const had = r.world(r.pose);
    const worst = { past: 0, what: '' };
    for (const from of [FRONT, LEFT, [0, 0, -1] as V, [1, 0, 0] as V]) for (const { bone } of r.frame.plan.bodies) {
      r.strike(bone, r.at(r.rest, bone), from, PUSH.axe[1], (_, s, p, f) => {
        if (f % 4) return;
        const wq = r.world(p);
        for (const b of s.joints.keys()) {
          const j = r.frame.joints.get(b);
          if (!j) continue;
          const about = (q: readonly Q[]): V => rotate(conj(j.axes), log(mul(conj(j.mean), mul(conj(q[j.from]), q[b]))));
          const [now, was] = [about(wq), about(had)];
          now.forEach((x, k) => {
            const past = Math.max(x - Math.max(j.high[k], was[k], 0), Math.min(j.low[k], was[k], 0) - x);
            if (past > worst.past) Object.assign(worst, { past, what: `${r.model.bones[b].name} struck on ${r.model.bones[bone].name}` });
          });
        }
      }, 0.35);
    }
    expect(worst.past, worst.what).toBeLessThan(JOLT.past);
  });
});
