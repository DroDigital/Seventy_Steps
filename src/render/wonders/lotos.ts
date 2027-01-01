/**
 * The white lotos on the Dreamlands' sea (2027-01-01; data/wonders.ts LOTOS): each comes up as a bud in the shallows, opens as it is carried off, turning, and far out closes again and goes
 * under. Where one is depends on nothing but the hour, so none has to be remembered. They are the lamp-flower's sculpt (bloom.ts), broad, and two heads to a blossom, the smaller standing in the larger.
 * Without the sculpt there are none. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { WORLD } from '../../data/tuning';
import { LOTOS as L } from '../../data/wonders';
import { seaHeight } from '../../world/seaSurface';
import { inDungeon, surface } from '../../world/terrain';
import { worldUniforms } from '../worldMaterial';
import { bloomBatch, bloomMaterial, type BloomBatch } from './bloom';
import { FLECK, type Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import { sculptGeometry, sculptOf } from './sculpts';
import type { Wonder } from './wonder';

const SQUARE = 16;
const ASKED = 7; // places asked of a square, each way
const WHOLE = 7; // metres within which the sculpt is drawn whole

/** Where one comes up, which way is out from there (on the level, one metre), and a chance of its own. */
export interface Rises { x: number; z: number; ox: number; oz: number; seed: number }

const fract = (v: number): number => v - Math.floor(v);
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const depth = (x: number, z: number): number => WORLD.seaLevel - surface(x, z);

/** Where they come up in the square (i, j): some in the shallows, more in one bay than in the next. */
export function risesOf(i: number, j: number): readonly Rises[] {
  const out: Rises[] = [];
  const many = Math.round(L.of * smooth(0.15, 0.9, 0.5 + 0.5 * Math.sin(i * 1.7 + 0.6) * Math.cos(j * 1.3 + 0.4 * i)));
  for (let k = 0; k < ASKED * ASKED && out.length < many; k++) {
    const n = (k * 23) % (ASKED * ASKED); // (not one row after another)
    const seed = fract(Math.sin((i * 57 + n) * 12.9898 + (j * 131 + n * 3) * 78.233) * 43758.5453);
    const [x, z] = [(i + ((n % ASKED) + seed) / ASKED) * SQUARE, (j + (Math.floor(n / ASKED) + fract(seed * 7.3)) / ASKED) * SQUARE];
    const deep = depth(x, z);
    if (deep < L.shallow[0] || deep > L.shallow[1] || inDungeon(x, z)) continue;
    const [dx, dz] = [depth(x + 7, z) - depth(x - 7, z), depth(x, z + 7) - depth(x, z - 7)];
    const off = Math.hypot(dx, dz);
    if (off < 0.2 || depth(x + (dx / off) * 12, z + (dz / off) * 12) < deep) continue; // (no way out from there)
    out.push({ x, z, ox: dx / off, oz: dz / off, seed });
  }
  return out;
}

/** One of them at `time`: where it is on the level, how large (0..1 of its size), how far open, and how it is turned. */
export function lotosAt(r: Rises, time: number): { x: number; z: number; grown: number; open: number; yaw: number; way: number } {
  const way = fract(time / (L.life * (0.8 + 0.4 * r.seed)) + r.seed * 7.7);
  const out = L.out * way * (0.6 + 0.4 * way) * (0.7 + 0.6 * fract(r.seed * 3.3));
  const aside = L.swirl * way * Math.sin(way * 9 + r.seed * 40);
  return {
    x: r.x + r.ox * out - r.oz * aside, z: r.z + r.oz * out + r.ox * aside,
    grown: smooth(0, 0.09, way) * (1 - smooth(0.93, 1, way)), open: smooth(0.05, 0.22, way) * (1 - smooth(0.8, 0.93, way)),
    yaw: r.seed * 44 + time * L.spins * (r.seed > 0.5 ? 1 : -1) * (0.6 + 0.8 * fract(r.seed * 5.1)), way,
  };
}

export function createLotos(scene: THREE.Object3D, lights: GlowLights, flecks: Flecks): Wonder {
  let heads: readonly BloomBatch[] | null = null;
  const about = new Map<string, readonly Rises[]>();
  let seen: V3[] = [];
  const clear = (): void => {
    about.clear();
    seen = [];
    for (const h of heads ?? []) h.begin(), h.end();
  };
  return {
    names: ['lotos'],
    regions: [L.region],
    places: () => seen,
    update(f, here) {
      if (!here) return clear();
      if (!heads) {
        const from = sculptOf('lamp_flower');
        if (!from) return;
        const skin = bloomMaterial(from, { value: Array.from({ length: 9 }, () => new THREE.Vector3(...L.tint)) }, { petal: L.petal, broad: L.broad, afloat: true });
        heads = from.lods.map((l, k) => bloomBatch(scene, sculptGeometry(l, new THREE.InstancedBufferGeometry()) as THREE.InstancedBufferGeometry, skin, k ? 480 : 60));
      }
      const reach = Math.ceil((L.near + L.out) / SQUARE);
      const [ci, cj] = [Math.floor(f.eye.x / SQUARE), Math.floor(f.eye.z / SQUARE)];
      const keep = new Set<string>();
      let made = 0;
      for (let i = ci - reach; i <= ci + reach; i++) for (let j = cj - reach; j <= cj + reach; j++) {
        const key = `${i},${j}`;
        keep.add(key);
        if (!about.has(key) && made < 10) made++, about.set(key, risesOf(i, j));
      }
      for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
      const clock = worldUniforms.uTime.value;
      const near: { s: ReturnType<typeof lotosAt>; r: Rises; d: number; deep: number }[] = [];
      for (const list of about.values()) for (const r of list) {
        const s = lotosAt(r, f.time);
        const d = Math.hypot(s.x - f.eye.x, s.z - f.eye.z);
        if (d > L.near || s.grown <= 0) continue;
        const deep = depth(s.x, s.z);
        if (deep > 0.06) near.push({ s, r, d, deep });
      }
      near.sort((p, q) => p.d - q.d);
      for (const h of heads) h.begin();
      let lit = 0;
      for (const { s, r, d, deep } of near) {
        const size = (L.size[0] + (L.size[1] - L.size[0]) * fract(r.seed * 11.1)) * s.grown * Math.min(1, (L.near - d) / 10) * smooth(0.06, 0.25, deep);
        if (size < 0.02) continue;
        const lift = Math.min(1, Math.max(0.1, deep / 2));
        const at = (x: number, z: number): number => seaHeight(x, z, clock) * lift;
        const y = at(s.x, s.z);
        // it lies as the water does; and the face of one near him comes round to him as it is borne away
        const [mx, mz] = [f.seen.me.x - s.x, f.seen.me.z - s.z];
        const off = Math.max(0.5, Math.hypot(mx, mz));
        const stare = 0.62 * (1 - smooth(L.stares * 0.5, L.stares, off)) * s.open * f.seen.peace;
        const [lx, lz] = [(at(s.x - 0.4, s.z) - at(s.x + 0.4, s.z)) / 0.8 + (mx / off) * stare, (at(s.x, s.z - 0.4) - at(s.x, s.z + 0.4)) / 0.8 + (mz / off) * stare];
        const burns = (0.5 + 0.5 * s.open) * (0.9 + 0.1 * Math.sin(f.time * 0.9 + r.seed * 30));
        const foot = [s.x, WORLD.seaLevel + y + 0.035 * size, s.z] as const;
        const head = heads[Math.min(heads.length - 1, d < WHOLE ? 0 : 1)]!;
        head.put([...foot, size], [s.yaw, s.open, lx, lz], [0, r.seed, burns, 1]);
        head.put([foot[0], foot[1] + 0.02 * size, foot[2], size * 0.7], [s.yaw + 0.42, s.open * 0.72, lx, lz], [0, fract(r.seed + 0.37), burns, 1]);
        if (s.open > 0.1) {
          flecks.put(FLECK.sheen, s.x, WORLD.seaLevel + y + 0.03, s.z, 1.15 * size + 0.35, L.tint, L.light.sheen * burns * s.open, r.seed);
          if (lit < L.light.most && lights.put(s.x, foot[1] + 0.35, s.z, L.light.reach * size, L.tint, L.light.gain * s.open)) lit++;
        }
      }
      for (const h of heads) h.end();
      seen = near.filter((n) => n.s.open > 0.8).map(({ s }) => ({ x: s.x, y: WORLD.seaLevel + 0.1, z: s.z }));
    },
  };
}
