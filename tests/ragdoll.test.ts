/** The slain fall as bodies (docs/IMPACT.md §1): every ordinary foe, struck down by the heaviest blow the investigator has, comes down without being thrown, comes to rest, and never goes through the floor or into nonsense. */

import { describe, expect, it } from 'vitest';
import { deathOf } from '../src/data/bossDeaths';
import { goreOf } from '../src/data/gore';
import { PUSH } from '../src/data/impact';
import { ENTITIES } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { cutAt, dollPlan, shareOf } from '../src/render/physics/dollPlan';
import { partJoints } from '../src/render/models/modelParts';
import { fell, field } from './dollBench';
import { modelOf } from './modelRig';

const falls = (d: EntityDef): boolean => !!d.model && !d.model.keeps && !deathOf(d.id) && !['none', 'split'].includes(goreOf(d.id)[0]);
const foes = ENTITIES.filter(falls).map((d) => d.id);

describe('the slain', () => {
  it('are most of the ordinary foes', () => expect(foes.length).toBeGreaterThan(25));

  it.each(foes)('%s falls, and is not thrown', (id) => {
    const r = fell(id);
    if (!r) return expect(dollPlan(modelOf(ENTITIES.find((e) => e.id === id)!.model!.asset))).toBeNull();
    const { doll, height } = r;
    const from = doll.middle();
    doll.strike(doll.plan.bodies[doll.plan.trunk].bone, from, [0.94, 0.34, 0], PUSH.axe[1]);
    let [rise, fastest, still] = [0, 0, 0];
    r.step(7, (t) => {
      const m = doll.middle();
      expect(m.every(Number.isFinite)).toBe(true);
      rise = Math.max(rise, m[1] - from[1]);
      for (const b of doll.bodies) {
        const v = b.linvel();
        fastest = Math.max(fastest, Math.hypot(v.x, v.y, v.z));
      }
      if (!still && doll.still) still = t;
    });
    const to = doll.middle();
    expect(rise).toBeLessThan(0.1 + 0.05 * height);
    expect(Math.hypot(to[0] - from[0], to[2] - from[2])).toBeLessThan(1.2 + height * 0.7); // (as far as it is tall, and a stagger)
    expect(fastest).toBeLessThan(4 + 2 * Math.sqrt(2 * 9.81 * height)); // (a head at the end of a falling body goes a little faster than one let fall)
    expect(to[1]).toBeGreaterThan(0);
    expect(still).toBeGreaterThan(0);
  }, 60000);

  it('comes to rest on a slope and against a wall', () => {
    const slope = fell('ghoul', 'idle', 0, field((x) => x * 0.25))!;
    slope.step(8);
    expect(slope.doll.still).toBe(true);
    const walled = fell('ghoul', 'idle', 0, field(() => 0, [{ kind: 'box', min: { x: 0.9, y: 0, z: -4 }, max: { x: 1.4, y: 3, z: 4 } }]))!;
    walled.doll.strike(walled.doll.plan.bodies[walled.doll.plan.trunk].bone, walled.doll.middle(), [1, 0, 0], 45);
    walled.step(6);
    expect(walled.doll.middle()[0]).toBeLessThan(0.9);
  }, 60000);

  it('lets go of what is cut from it, each half its own body', () => {
    const r = fell('ghoul')!;
    const model = modelOf(ENTITIES.find((e) => e.id === 'ghoul')!.model!.asset);
    const joints = partJoints(model);
    const part = joints.findIndex((j) => j.sever === 'kill' && j.below.length < 5);
    const below = new Set(model.bones.map((_, b) => b).filter((b) => { for (let k = b; k >= 0; k = model.bones[k].parent) if (k === joints[part].bone) return true; return false; }));
    expect(cutAt(r.doll.plan, below)).toBeDefined();
    expect(shareOf(r.doll.plan, below)).toBeLessThan(0.5);
    expect(r.doll.cut(below)).toBe(true);
    r.doll.strike(joints[part].bone, r.doll.middle(1), [1, 0, 0], 20);
    r.step(6);
    const [a, b] = [r.doll.middle(0), r.doll.middle(1)];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeGreaterThan(0.1);
    expect(b[1]).toBeGreaterThan(0);
    const n = model.bones.length;
    for (const side of [0, 1] as const) {
      const out = { wq: new Float32Array(n * 4), wp: new Float32Array(n * 3) };
      r.doll.places(out, side);
      expect([...out.wq, ...out.wp].every(Number.isFinite)).toBe(true);
    }
  }, 60000);

  it.each([['ghoul', 'ghoul'], ['deep_one', 'ghoul'], ['cthulhu_cultist', 'deep_one']])('a foe slain where a %s already lies falls onto it, and neither is flung (%s)', (first, second) => {
    const one = fell(first)!;
    const trunk = (d: typeof one.doll): number => d.plan.bodies[d.plan.trunk].bone;
    one.doll.strike(trunk(one.doll), one.doll.middle(), [0.2, 0, 0.1], 5);
    one.step(5);
    const two = fell(second, 'idle', 0, undefined, one)!; // (standing in it, as a foe does who has walked over the dead)
    two.doll.strike(trunk(two.doll), two.doll.middle(), [1, 0, 0], 20);
    const top = Math.max(...two.doll.bodies.map((b) => b.worldCom().y));
    let [high, quick] = [0, 0];
    two.step(5, () => {
      for (const b of [...one.doll.bodies, ...two.doll.bodies]) {
        const v = b.linvel();
        high = Math.max(high, b.worldCom().y);
        quick = Math.max(quick, Math.hypot(v.x, v.y, v.z));
      }
    });
    expect(high).toBeLessThan(top + 0.15);
    expect(quick).toBeLessThan(14);
  }, 60000);

  it('comes loose again when it is struck where it lies, and the limb struck gives', () => {
    const r = fell('cthulhu_cultist')!;
    const { bodies, trunk } = r.doll.plan;
    r.doll.strike(bodies[trunk].bone, r.doll.middle(), [1, 0, 0], 20);
    r.step(6);
    expect(r.doll.still).toBe(true);
    const i = bodies.findIndex((b) => !b.leg && !bodies.some((o) => o.parent === bodies.indexOf(b)) && b.parent !== trunk && b.parent >= 0); // the end of an arm, or the head
    const at = (): [number, number, number] => { const p = r.doll.bodies[i].worldCom(); return [p.x, p.y, p.z]; };
    const before = at();
    r.doll.strike(bodies[i].bone, before, [1, 0, 0], 30);
    expect(r.doll.still).toBe(false);
    let far = 0;
    r.step(4, () => { const p = at(); far = Math.max(far, Math.hypot(p[0] - before[0], p[2] - before[2])); });
    expect(far).toBeGreaterThan(0.03);
    expect(far).toBeLessThan(1);
    expect(r.doll.still).toBe(true);
  }, 60000);
});
