import { appendFileSync } from 'node:fs';
import { it } from 'vitest';
import { createRng } from '../src/core/rng';
import { deathOf } from '../src/data/bossDeaths';
import { DOLL } from '../src/data/dollTuning';
import { goreOf } from '../src/data/gore';
import { PUSH } from '../src/data/impact';
import { ENTITIES } from '../src/data/registry';
import { fell } from './dollBench';

const [part, of] = [Number(process.env.PART ?? 0), Number(process.env.OF ?? 1)];
it('survey', () => {
  const foes = ENTITIES.filter((d) => !!d.model && !d.model.keeps && !deathOf(d.id) && !['none', 'split'].includes(goreOf(d.id)[0])).map((d) => d.id).filter((_, i) => i % of === part);
  const real = Math.random;
  const end = Date.now() + Number(process.env.MS ?? 60000);
  for (let n = 0; Date.now() < end; n++) for (const id of foes) {
    const seed = Number(process.env.SEED ?? 0) + n;
    Math.random = createRng(seed) as unknown as () => number;
    const r = fell(id);
    if (!r) continue;
    const { doll, height, step } = r;
    doll.strike(doll.plan.bodies[doll.plan.trunk].bone, doll.middle(), [0.94, 0.34, 0], PUSH.axe[1]);
    const limit = DOLL.fast[0] + DOLL.fast[1] * Math.sqrt(2 * 9.81 * height);
    let last = doll.bodies.map((b) => b.worldCom());
    let worst = { v: 0, i: -1, t: 0, up: 0 };
    step(1.8, (t) => {
      const now = doll.bodies.map((b) => b.worldCom());
      now.forEach((p, i) => {
        const v = Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z) * 60;
        if (v > worst.v) worst = { v, i, t, up: (p.y - last[i].y) * 60 };
      });
      last = now;
    });
    appendFileSync(process.env.OUT!, JSON.stringify({ id, seed, ...worst, bone: doll.plan.bodies[worst.i].bone, limit, height, share: worst.v / limit }) + '\n');
  }
  Math.random = real;
}, 2000000);
