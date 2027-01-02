import { appendFileSync } from 'node:fs';
import { it } from 'vitest';
import { createRng } from '../src/core/rng';
import { deathOf } from '../src/data/bossDeaths';
import { DOLL } from '../src/data/dollTuning';
import { goreOf } from '../src/data/gore';
import { PUSH } from '../src/data/impact';
import { ENTITIES } from '../src/data/registry';
import { fell } from './dollBench';

it('compare', () => {
  const only = process.env.ONLY?.split(',');
  const foes = ENTITIES.filter((d) => !!d.model && !d.model.keeps && !deathOf(d.id) && !['none', 'split'].includes(goreOf(d.id)[0])).map((d) => d.id).filter((id) => !only || only.includes(id));
  const [from, to] = [Number(process.env.FROM ?? 0), Number(process.env.TO ?? 10)];
  const real = Math.random;
  for (let seed = from; seed < to; seed++) for (const id of foes) {
    Math.random = createRng(seed) as unknown as () => number;
    const r = fell(id);
    if (!r) continue;
    const { doll, height, step } = r;
    const start = doll.middle();
    doll.strike(doll.plan.bodies[doll.plan.trunk].bone, start, [0.94, 0.34, 0], PUSH.axe[1]);
    const limit = DOLL.fast[0] + DOLL.fast[1] * Math.sqrt(2 * 9.81 * height);
    let last = doll.bodies.map((b) => b.worldCom());
    let [worst, at, wild, still] = [0, 0, 0, 0];
    step(Number(process.env.SECS ?? 6), (t) => {
      const now = doll.bodies.map((b) => b.worldCom());
      now.forEach((p, i) => {
        const v = Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z) * 60;
        if (v > worst) [worst, at] = [v, t];
      });
      if (doll.bodies.some((b) => { const v = b.linvel(); return Math.hypot(v.x, v.y, v.z) > limit; })) wild++;
      if (!still && doll.still) still = t;
      last = now;
    });
    const end = doll.middle();
    appendFileSync(process.env.OUT!, JSON.stringify({ id, seed, share: +(worst / limit).toFixed(3), at: +at.toFixed(2), wild, still: +still.toFixed(2), high: +end[1].toFixed(3), far: +Math.hypot(end[0] - start[0], end[2] - start[2]).toFixed(3), top: +Math.max(...last.map((p) => p.y)).toFixed(3) }) + '\n');
  }
  Math.random = real;
}, 2000000);
