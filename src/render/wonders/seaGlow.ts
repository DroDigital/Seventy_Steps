/**
 * The sea's own light at Innsmouth (2026-12-31; data/wonders.ts SEA_GLOW): cold fire in the water where it is stirred. It lies along the shore in threads that wake as a wave comes in and
 * die behind it; every step in the shallows strikes sparks and leaves a slow bloom; and small fish go off from a wader's feet like lit arrows. The Deep Ones wade in it too, and are given
 * away by it. The Shadow over Innsmouth: "the moonlit waters between the reef and the shore were far from empty". Render only.
 */

import { WORLD } from '../../data/tuning';
import { SEA_GLOW } from '../../data/wonders';
import type { Game } from '../../systems/components';
import { seaHeight } from '../../world/seaSurface';
import { inDungeon, surface } from '../../world/terrain';
import { waterOver } from '../wading';
import { worldUniforms } from '../worldMaterial';
import { FLECK, type Flecks } from './flecks';
import type { Wonder } from './wonder';

interface Spark { x: number; z: number; vx: number; vz: number; age: number; life: number; half: number; grow: number; strong: number; sheen: boolean; seed: number; up: number; vy: number }

export function createSeaGlow(g: Game, flecks: Flecks): Wonder {
  const S = SEA_GLOW;
  const sparks: Spark[] = [];
  const steps = new Map<number, { x: number; z: number; owed: number }>();
  const shore = new Map<string, { x: number; z: number; seed: number; deep: number }[]>();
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
  /** The spots of one 16 m square where the sea is no deeper than a man's knee. */
  const shoreOf = (i: number, j: number): { x: number; z: number; seed: number; deep: number }[] => {
    const out: { x: number; z: number; seed: number; deep: number }[] = [];
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) {
      const seed = Math.abs(Math.sin((i * 57 + a) * 12.9898 + (j * 57 + b) * 78.233) * 43758.5453) % 1;
      const [x, z] = [(i + (a + seed) / 7) * 16, (j + (b + ((seed * 7.3) % 1)) / 7) * 16];
      const deep = WORLD.seaLevel - surface(x, z);
      if (deep > 0.02 && deep < S.deep && !inDungeon(x, z)) out.push({ x, z, seed, deep });
    }
    return out;
  };
  return {
    names: ['seaglow'],
    regions: [S.region],
    places: () => [...shore.values()].filter((l) => l.length > 3).map((l) => ({ x: l[0]!.x, y: WORLD.seaLevel + 0.2, z: l[0]!.z })),
    update(f, here) {
      if (!here) {
        sparks.length = 0;
        steps.clear();
        shore.clear();
        return;
      }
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
      const night = 0.5 + 0.5 * f.dark;
      const level = (x: number, z: number): number => WORLD.seaLevel + seaHeight(x, z, clock) * Math.min(1, Math.max(0.1, (WORLD.seaLevel - surface(x, z)) / 2)) + 0.05;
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
        flecks.put(s.sheen ? FLECK.sheen : FLECK.pip, s.x, level(s.x, s.z) + s.up, s.z, s.half + s.grow * Math.sqrt(t), S.tint, S.strong * s.strong * (1 - t) ** 1.5 * Math.min(1, s.age / 0.08) * night, s.seed);
      }
      const n = Math.floor(S.near / 16) + 1;
      const [ci, cj] = [Math.floor(f.eye.x / 16), Math.floor(f.eye.z / 16)];
      const keep = new Set<string>();
      let made = 0;
      for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
        const key = `${i},${j}`;
        keep.add(key);
        if (!shore.has(key) && made < 12) made++, shore.set(key, shoreOf(i, j));
      }
      for (const key of [...shore.keys()]) if (!keep.has(key)) shore.delete(key);
      for (const list of shore.values()) for (const s of list) {
        const d = Math.hypot(s.x - f.eye.x, s.z - f.eye.z);
        if (d > S.near) continue;
        // a wave of light comes in to the shore, farthest out first, and dies behind
        const along = clock / S.lap + s.deep * 0.9 + 0.35 * Math.sin(s.x * 0.06) + 0.3 * Math.sin(s.z * 0.05 + 1.7);
        const u = along - Math.floor(along);
        const wake = Math.max(0, 1 - u / 0.42) * Math.min(1, u / 0.05);
        const b = (0.05 + 0.95 * wake * wake) * (0.45 + 0.55 * s.seed) * Math.min(1, (S.near - d) / 12);
        flecks.put(FLECK.sheen, s.x, level(s.x, s.z), s.z, 0.8 + 1.1 * s.seed, S.tint, S.shore * b * night, s.seed);
      }
    },
  };
}
