import { it } from 'vitest';
import { createRng } from '../src/core/rng';
import { PUSH } from '../src/data/impact';
import { fell } from './dollBench';
import { modelOf } from './modelRig';
import { ENTITIES } from '../src/data/registry';

it('trace', () => {
  const id = 'albino_penguin';
  const model = modelOf(ENTITIES.find((e) => e.id === id)!.model!.asset);
  const real = Math.random;
  Math.random = createRng(1001510) as unknown as () => number;
  const { doll, step, f } = fell(id)!;
  const names = doll.plan.bodies.map((b) => (model.bones[b.bone] as { name?: string }).name ?? String(b.bone));
  console.log('limbs', doll.plan.bodies.map((b, i) => `${i}:${names[i]}(up ${b.parent}, ${doll.bodies[i].mass().toFixed(2)} kg)`).join(' '));
  doll.strike(doll.plan.bodies[doll.plan.trunk].bone, doll.middle(), [0.94, 0.34, 0], PUSH.axe[1]);
  const L = 8;
  const out: string[] = [];
  let last = doll.bodies.map((b) => ({ p: b.worldCom(), t: b.translation() }));
  const w = f.world;
  const orig = w.step.bind(w);
  let n = 0;
  (w as unknown as { step: typeof orig }).step = (q, h) => {
    const b = doll.bodies[L];
    const before = { v: b.linvel(), a: b.angvel(), p: b.worldCom() };
    orig(q, h);
    n++;
    const t = n * w.timestep;
    if (t > 0.98 && t < 1.08) {
      const v = b.linvel(); const p = b.worldCom(); const a = b.angvel();
      const go = [p.x - before.p.x, p.y - before.p.y, p.z - before.p.z].map((d) => d / w.timestep);
      const near: string[] = [];
      for (let k = 0; k < b.numColliders(); k++) {
        const c = b.collider(k);
        w.contactPairsWith(c, (o) => {
          w.contactPair(c, o, (m, flipped) => {
            const parent = o.parent();
            const other = parent ? doll.bodies.findIndex((x) => x.handle === parent.handle) : -1;
            for (let i = 0; i < m.numContacts(); i++) near.push(`${other < 0 ? 'ground' : names[other]} depth ${(-m.contactDist(i) * 100).toFixed(1)}cm imp ${m.contactImpulse(i).toFixed(3)}${flipped ? '' : ''}`);
          });
        });
      }
      const up = doll.bodies[doll.plan.bodies[L].parent];
      out.push(`${t.toFixed(4)} h ${w.timestep.toFixed(4)} before v ${Math.hypot(before.v.x, before.v.y, before.v.z).toFixed(2)} (y ${before.v.y.toFixed(2)}) spin ${Math.hypot(before.a.x, before.a.y, before.a.z).toFixed(1)} | after v ${Math.hypot(v.x, v.y, v.z).toFixed(2)} (y ${v.y.toFixed(2)}) spin ${Math.hypot(a.x, a.y, a.z).toFixed(1)} | went ${Math.hypot(...go).toFixed(2)} (y ${go[1].toFixed(2)}) at y ${p.y.toFixed(3)} parent v ${Math.hypot(up.linvel().x, up.linvel().y, up.linvel().z).toFixed(2)} spin ${Math.hypot(up.angvel().x, up.angvel().y, up.angvel().z).toFixed(1)} | ${near.join('; ')}`);
    }
  };
  step(1.1, () => {
    const now = doll.bodies.map((b) => ({ p: b.worldCom(), t: b.translation() }));
    last = now;
  });
  void last;
  Math.random = real;
  console.log(out.join('\n'));
}, 60000);
