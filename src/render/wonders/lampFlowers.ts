/**
 * The lamp-flowers (2026-12-31; data/wonders.ts LAMP_FLOWERS; shaders/lampFlower.ts): where they stand is worked out from the land (beds.ts), and each holds how far it is open and which way
 * its head has come round. They open for whoever walks near and for a medusa that goes over, and shut in a fight. Those open lay a small light about them (glowLights.ts). Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { LAMP_FLOWERS as F } from '../../data/wonders';
import { FLOWER_PART as PART, LAMP_FLOWER_FRAG, LAMP_FLOWER_VERT } from '../shaders/lampFlower';
import { worldUniforms } from '../worldMaterial';
import { bloomBatch, bloomMaterial, type BloomBatch } from './bloom';
import { chunksWithin, spotsOf, type Spot } from './beds';
import type { GlowLights } from './glowLights';
import type { Seen } from './medusaLife';
import { sculptGeometry, sculptOf } from './sculpts';

const CAPACITY = 640;
const PETALS = { outer: 8, inner: 6, along: 7, across: 4 } as const;
export const FLOWER_SALT = 0x666c6f77;
const WHOLE = 9; // metres within which the sculpt's head is drawn whole

interface Flower { spot: Spot; tint: number; open: number; lx: number; lz: number }

/** One flower: which part a vertex is of, and how far along and across it (the shader lays it). `head`: its petals and its lamp too, not the stalk and the blades alone. */
export function lampFlowerGeometry(head = true): THREE.InstancedBufferGeometry {
  const [part, more, index]: number[][] = [[], [], []];
  const sheet = (rows: number, cols: number, kind: number, which: number, own: readonly [number, number, number, number], across: (c: number) => number): void => {
    const first = part.length / 4;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) part.push(kind, r / rows, across(c / cols), which), more.push(...own);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = first + r * (cols + 1) + c;
      index.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1);
    }
  };
  const chance = (k: number): number => (k * 0.6180339 + 0.21) % 1;
  sheet(7, 5, PART.stalk, 0, [0, 0, 0, 0], (c) => c);
  for (let k = 0; k < 3; k++) sheet(5, 2, PART.blade, k, [0.12 + k / 3 + 0.09 * chance(k), 0.62 - 0.13 * k, 0.05, chance(k)], (c) => c * 2 - 1);
  if (head) for (const [ring, n, long, wide] of [[0, PETALS.outer, 0.4, 0.088], [1, PETALS.inner, 0.3, 0.078]] as const) {
    for (let k = 0; k < n; k++) sheet(PETALS.along, PETALS.across, PART.petal, ring, [(k + 0.5 * ring) / n + 0.02 * (chance(k + 9) - 0.5), long * (0.92 + 0.16 * chance(k + 3)), wide, chance(k + 5 * ring)], (c) => c * 2 - 1);
  }
  if (head) sheet(5, 8, PART.lamp, 0, [0, 0, 0, 0], (c) => c);
  for (let k = 0; head && k < 10; k++) sheet(6, 1, PART.thread, 0, [k / 10 + 0.03 * chance(k), 0.115 + 0.03 * chance(k), 0, chance(k)], (c) => c * 2 - 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((part.length / 4) * 3), 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4));
  geo.setAttribute('aMore', new THREE.Float32BufferAttribute(more, 4));
  geo.setIndex(index);
  return geo;
}

export interface LampFlowers {
  update(eye: V3, dt: number, seen: Seen, over: readonly V3[], hidden: boolean): void;
  readonly beds: () => readonly V3[];
}

/** One moment of a flower's: how far it would be open, and where its head would lean. `over`: what else it opens to. */
export function stir(f: Flower, dt: number, seen: Seen, over: readonly V3[]): void {
  const [dx, dz] = [seen.me.x - f.spot.x, seen.me.z - f.spot.z];
  const off = Math.hypot(dx, dz);
  const wake = F.wake * (0.75 + 0.5 * f.spot.seed);
  let want = seen.peace > 0.6 ? Math.min(1, Math.max(0, (wake - off) / (wake * 0.35))) : 0;
  const lean = want > 0 ? F.leans * Math.min(1, off / 1.2) : 0;
  let [wx, wz] = off > 0.01 ? [(dx / off) * lean, (dz / off) * lean] : [0, 0];
  if (want < 1 && seen.peace > 0.6) for (const m of over) {
    const d = Math.hypot(m.x - f.spot.x, m.z - f.spot.z);
    if (d > F.under || m.y - f.spot.y > 9) continue;
    const k = Math.min(1, (F.under - d) / 1.5);
    if (k > want) [want, wx, wz] = [k, ((m.x - f.spot.x) / F.under) * F.leans, ((m.z - f.spot.z) / F.under) * F.leans];
  }
  const pace = want > f.open ? F.opens * (0.7 + 0.6 * f.spot.seed) : F.shuts;
  f.open += Math.max(-pace * dt, Math.min(pace * dt, want - f.open));
  const k = 1 - Math.exp(-dt * F.turns);
  [f.lx, f.lz] = [f.lx + (wx - f.lx) * k, f.lz + (wz - f.lz) * k];
}

export function createLampFlowers(scene: THREE.Object3D, lights: GlowLights): LampFlowers {
  const uTints = { value: F.tints.flatMap((row) => row.map((c) => new THREE.Vector3(...c))) };
  let stems: BloomBatch | null = null;
  let heads: readonly BloomBatch[] = []; // the sculpt's: whole, and thinned out
  const make = (): BloomBatch => {
    const from = sculptOf('lamp_flower');
    if (from) {
      const skin = bloomMaterial(from, uTints, { petal: F.petal });
      heads = from.lods.map((l) => bloomBatch(scene, sculptGeometry(l, new THREE.InstancedBufferGeometry()) as THREE.InstancedBufferGeometry, skin, CAPACITY));
    }
    return bloomBatch(scene, lampFlowerGeometry(!from), new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uTints }, vertexShader: LAMP_FLOWER_VERT, fragmentShader: LAMP_FLOWER_FRAG, side: THREE.DoubleSide }), CAPACITY);
  };

  const about = new Map<string, Flower[]>();
  let looked = 0;
  const gather = (eye: V3): void => {
    const keep = new Set<string>();
    for (const [cx, cz] of chunksWithin(eye.x, eye.z, F.near)) {
      const key = `${cx},${cz}`;
      keep.add(key);
      if (!about.has(key)) about.set(key, spotsOf(F.bed, cx, cz, FLOWER_SALT).map((spot) => ({ spot, tint: (Math.floor(spot.seed * 97) % 5 === 0 ? spot.bed + 1 : spot.bed + cx + cz + 8192) % F.tints.length, open: 0, lx: 0, lz: 0 })));
    }
    for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
  };
  return {
    beds: () => {
      const out: V3[] = [];
      for (const [, all] of about) for (const b of new Set(all.map((f) => f.spot.bed))) {
        const of_ = all.filter((f) => f.spot.bed === b);
        if (of_.length > 3) out.push({ x: of_.reduce((s, f) => s + f.spot.x, 0) / of_.length, y: of_[0]!.spot.y + 0.8, z: of_.reduce((s, f) => s + f.spot.z, 0) / of_.length });
      }
      return out;
    },
    update(eye, dt, seen, over, hidden) {
      if (hidden) {
        about.clear();
        looked = 0;
        for (const b of stems ? [stems, ...heads] : []) b.begin(), b.end();
        return;
      }
      stems ??= make();
      const all_ = [stems, ...heads];
      for (const b of all_) b.begin();
      if ((looked -= dt) <= 0) gather(eye), (looked = 0.7);
      const near: { f: Flower; d: number }[] = [];
      for (const all of about.values()) for (const f of all) {
        const d = Math.hypot(f.spot.x - eye.x, f.spot.z - eye.z);
        if (d < F.near) near.push({ f, d });
      }
      near.sort((p, q) => p.d - q.d);
      let lit = 0;
      for (const { f, d } of near.slice(0, CAPACITY)) {
        stir(f, dt, seen, over);
        const up = Math.min(1, (F.near - d) / F.rise);
        const burns = 0.42 + 0.75 * f.open;
        const { spot } = f;
        const head = heads[Math.min(heads.length - 1, d < WHOLE ? 0 : 1)];
        for (const b of head ? [stems, head] : [stems]) {
          b.put([spot.x, spot.y - (1 - up) * 0.3, spot.z, spot.size], [spot.yaw, f.open, f.lx, f.lz], [f.tint, spot.seed, burns, up]);
        }
        if (lit < F.light.most && f.open > 0.05 && lights.put(spot.x + f.lx * 0.25, spot.y + spot.size * 1.1, spot.z + f.lz * 0.25, F.light.reach * (0.6 + 0.5 * f.open), F.tints[f.tint]![2], F.light.gain * f.open)) lit++;
      }
      for (const b of all_) b.end();
    },
  };
}
