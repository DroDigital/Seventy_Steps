/**
 * The sea's own light at Innsmouth (2026-12-31; data/wonders.ts SEA_GLOW): cold fire in the water where it is stirred. The sea itself burns with it, along the lip of a roller and the edge that
 * runs up the sand, in the rings about a body and under the rain (shaders/sea.ts `seaFire`); this says how brightly, and adds what comes up out of the water: every step in the shallows strikes
 * sparks and leaves a slow bloom, and small fish go off from a wader's feet like lit arrows. The Deep Ones wade in it too, and are given away by it. The Shadow over Innsmouth: "the moonlit waters between the reef and the shore were far from empty". Render only.
 */

import { WORLD } from '../../data/tuning';
import { SEA_GLOW } from '../../data/wonders';
import type { V3 } from '../../core/geom';
import type { Game } from '../../systems/components';
import { seaHeight } from '../../world/seaSurface';
import { inDungeon, surface } from '../../world/terrain';
import { SEA } from '../sea';
import { waterOver } from '../../systems/wet';
import { worldUniforms } from '../worldMaterial';
import { FLECK, type Flecks } from './flecks';
import type { Wonder } from './wonder';

interface Spark { x: number; z: number; vx: number; vz: number; age: number; life: number; half: number; grow: number; strong: number; sheen: boolean; seed: number; up: number; vy: number }

export function createSeaGlow(g: Game, flecks: Flecks): Wonder {
  const S = SEA_GLOW;
  const sparks: Spark[] = [];
  const steps = new Map<number, { x: number; z: number; owed: number }>();
  const eye = { x: 0, z: 0 };
  let on = 0; // how much of it there is: it comes up as they come to this coast, and goes as they leave it
  let was: V3 | null = null; // where they stood a moment ago
  const wade = (x: number, z: number, vx: number, vz: number, pace: number): void => {
    if (sparks.length > S.most) return;
    sparks.push({ x, z, vx: 0, vz: 0, age: 0, life: 2.6, half: 0.4, grow: 1.1, strong: 0.5 + 0.5 * pace, sheen: true, seed: Math.random(), up: 0, vy: 0 });
    for (let k = 0; k < 3 + 5 * pace; k++) {
      const a = Math.random() * Math.PI * 2;
      const out = 0.4 + 1.1 * Math.random() * pace;
      sparks.push({ x: x + Math.cos(a) * 0.2, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * out + vx * 0.25, vz: Math.sin(a) * out + vz * 0.25, age: 0, life: 0.6 + 0.9 * Math.random(), half: 0.1, grow: 0, strong: 0.9, sheen: false, seed: Math.random(), up: 0.02, vy: pace * (0.8 + 1.1 * Math.random()) });
    }
    if (Math.random() < 0.16) { // fish: away from him, in a line that bends
      const a = Math.random() * Math.PI * 2;
      for (let k = 0; k < 9; k++) sparks.push({ x: x + Math.cos(a) * (0.7 + 0.1 * k), z: z + Math.sin(a) * (0.7 + 0.1 * k), vx: Math.cos(a) * 3.4, vz: Math.sin(a) * 3.4, age: -0.03 * (9 - k), life: 1 + 0.05 * k, half: 0.13, grow: 0, strong: 0.25 + 0.08 * k, sheen: false, seed: 0.5, up: -0.02, vy: 0 });
    }
  };
  /** The sea's edge about the eye, a spot to each eight metres of it that has any (told only when asked: tools/wonder_shots.mjs). */
  const shore = (): V3[] => {
    const out: V3[] = [];
    for (let dx = -S.near; dx <= S.near; dx += 8) for (let dz = -S.near; dz <= S.near; dz += 8) {
      const [x, z] = [eye.x + dx, eye.z + dz];
      const deep = WORLD.seaLevel - surface(x, z);
      if (on > 0 && deep > 0.05 && deep < S.deep && !inDungeon(x, z)) out.push({ x, y: WORLD.seaLevel + 0.2, z });
    }
    return out;
  };
  return {
    names: ['seaglow'],
    regions: [S.region],
    places: shore,
    update(f, here) {
      const night = 0.5 + 0.5 * f.dark;
      const leapt = was && Math.hypot(f.seen.me.x - was.x, f.seen.me.z - was.z) > 30; // (by a gate, or on a journey: the sea he comes to is another)
      was = { ...f.seen.me };
      if (leapt) on = here ? 1 : 0;
      on = Math.min(1, Math.max(0, on + (here ? f.dt : -f.dt) / S.comes));
      SEA.fire.value.set(...S.tint).multiplyScalar(S.sea * on * night);
      if (!here) {
        sparks.length = 0;
        steps.clear();
        return;
      }
      [eye.x, eye.z] = [f.eye.x, f.eye.z];
      const c = g.ecs.c;
      for (const [id] of c.model) {
        const tr = c.transform.get(id);
        if (!tr || c.dead.has(id) || Math.hypot(tr.pos.x - f.eye.x, tr.pos.z - f.eye.z) > S.near) continue;
        const { x, y, z } = tr.pos;
        const over = waterOver(g, x, z);
        const deep = over === null ? 0 : over - y;
        const l = steps.get(id);
        if (deep < 0.05 || deep > 1.9 || !l) {
          steps.set(id, { x, z, owed: 0 });
          continue;
        }
        const went = Math.hypot(x - l.x, z - l.z);
        l.owed += went;
        const pace = f.dt > 0 ? Math.min(1, went / f.dt / 5) : 0;
        if (l.owed > 0.42 && went < 3) {
          l.owed = 0;
          wade(x, z, (x - l.x) / Math.max(f.dt, 0.01), (z - l.z) / Math.max(f.dt, 0.01), pace);
        }
        [l.x, l.z] = [x, z];
      }
      const clock = worldUniforms.uTime.value;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]!;
        s.age += f.dt;
        if (s.age >= s.life) {
          sparks.splice(i, 1);
          continue;
        }
        if (s.age < 0) continue;
        const slow = Math.exp(-f.dt * 1.6);
        [s.x, s.z, s.vx, s.vz] = [s.x + s.vx * f.dt, s.z + s.vz * f.dt, s.vx * slow, s.vz * slow];
        s.up = Math.max(0, s.up + s.vy * f.dt);
        s.vy = s.up > 0 ? s.vy - 6 * f.dt : 0;
        const t = s.age / s.life;
        if (surface(s.x, s.z) > WORLD.seaLevel - 0.03) continue; // (run out on the sand)
        flecks.put(s.sheen ? FLECK.sheen : FLECK.pip, s.x, WORLD.seaLevel + seaHeight(s.x, s.z, clock, SEA.chop.value) + 0.04 + s.up, s.z, s.half + s.grow * Math.sqrt(t), S.tint, S.strong * s.strong * (1 - t) ** 1.5 * Math.min(1, s.age / 0.08) * night, s.seed);
      }
    },
  };
}
