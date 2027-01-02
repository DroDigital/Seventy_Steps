import { appendFileSync } from 'node:fs';
import { it } from 'vitest';
import { PUSH } from '../src/data/impact';
import { DOLL } from '../src/data/dollTuning';
import { createRng } from '../src/core/rng';
import { fell } from './dollBench';

const part = Number(process.env.PART ?? 0);
const id = process.env.FOE ?? 'albino_penguin';
const secs = Number(process.env.SECS ?? 1.8);
it('many falls', () => {
  const real = Math.random;
  const from0 = part * 1000000;
  const end = Date.now() + Number(process.env.MS ?? 45000);
  let n = 0;
  for (; Date.now() < end; n++) {
    const seed = from0 + n;
    Math.random = createRng(seed) as unknown as () => number;
    const { doll, height, step } = fell(id)!;
    const from = doll.middle();
    doll.strike(doll.plan.bodies[doll.plan.trunk].bone, from, [0.94, 0.34, 0], PUSH.axe[1]);
    const limit = DOLL.fast[0] + DOLL.fast[1] * Math.sqrt(2 * 9.81 * height);
    let last = doll.bodies.map((b) => b.worldCom());
    let worst = { v: 0, i: -1, t: 0, up: 0, lin: 0 };
    step(secs, (t) => {
      const now = doll.bodies.map((b) => b.worldCom());
      now.forEach((p, i) => {
        const v = Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z) * 60;
        const l = doll.bodies[i].linvel();
        if (v > worst.v) worst = { v, i, t, up: (p.y - last[i].y) * 60, lin: Math.hypot(l.x, l.y, l.z) };
      });
      last = now;
    });
    appendFileSync(process.env.OUT!, JSON.stringify({ seed, ...worst, bone: doll.plan.bodies[worst.i].bone, limit, height }) + '\n');
  }
  Math.random = real;
}, 2000000);
