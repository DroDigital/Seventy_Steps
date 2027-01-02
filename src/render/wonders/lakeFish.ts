/**
 * The lit fish of the Dreamlands' lakes (2027-01-01; data/waterLives.ts LAKE_FISH): under the medusae, in the black water, slow lines of light that cross and never touch. One hardly sees what draws
 * them: a long small shape at the head of each. They keep to the deep of it, and go dark where somebody comes to the edge. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { V3 } from '../../core/geom';
import { WORLD } from '../../data/tuning';
import { LAKE_FISH as L } from '../../data/waterLives';
import { watersOf, type StandingWater } from '../../world/inlandWater';
import { marshIn, type MarshPool } from '../../world/marsh';
import { surface } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';
import { ADDED } from '../blend';
import { LAKE_FISH_FRAG, LAKE_FISH_VERT } from '../shaders/lakeFish';
import { worldUniforms } from '../worldMaterial';
import type { GlowLights } from './glowLights';
import type { Wonder } from './wonder';

const TAU = Math.PI * 2;

/** One of them: the way it goes, a closed line about a place of its own, and how it shines. */
export interface Swimmer { at(s: number): { x: number; z: number }; long: number; trail: number; speed: number; seed: number; gold: boolean; lit: number }
export interface Lake { water: StandingWater; x: number; z: number; fish: Swimmer[] }

/** Those of one water: each goes round a line of its own, all of which lies in the deep of it. */
export function lakeOf(water: StandingWater, seed: number): Lake {
  const rng = createRng(seed);
  const { x0, z0, x1, z1 } = water.bounds;
  const deep = (x: number, z: number): boolean => water.within(x, z) && water.y - surface(x, z) > L.deep;
  const fish: Swimmer[] = [];
  const deeps: { x: number; z: number }[] = []; // (a hollow's deep is a small part of it, and not its middle: a round is laid about a place that is in it)
  for (let x = x0 + 0.4; x < x1; x += 0.8) for (let z = z0 + 0.4; z < z1; z += 0.8) if (deep(x, z)) deeps.push({ x, z });
  const want = Math.min(L.most, Math.ceil((deeps.length * 0.64) / L.each));
  if (!deeps.length) return { water, x: (x0 + x1) / 2, z: (z0 + z1) / 2, fish };
  for (let k = 0; k < want * 14 && fish.length < want; k++) {
    const shrink = 1 - 0.75 * (k / (want * 14)); // (a small water: smaller rounds are tried)
    const { x: cx, z: cz } = deeps[Math.floor(rng() * deeps.length)]!;
    const [rx, rz] = [(1.1 + 0.42 * (x1 - x0) * rng()) * shrink, (1.1 + 0.42 * (z1 - z0) * rng()) * shrink];
    const [p, q, turn] = [rng() * TAU, rng() * TAU, rng() < 0.5 ? 1 : -1];
    const at = (a: number): { x: number; z: number } => ({ x: cx + rx * (Math.cos(a) + 0.22 * Math.cos(2 * a + p)), z: cz + rz * (Math.sin(a) + 0.22 * Math.sin(3 * a + q) * 0.6) });
    let long = 0;
    let fits = true;
    for (let i = 0; i < 36 && fits; i++) {
      const [a, b] = [at((i / 36) * TAU), at(((i + 1) / 36) * TAU)];
      long += Math.hypot(b.x - a.x, b.z - a.z);
      fits = deep(a.x, a.z);
    }
    if (!fits || long < L.round) continue;
    const size = long;
    fish.push({ at: (s) => at(turn * (s / size) * TAU), long, trail: Math.min(L.trail, long * 0.66), speed: L.speed[0] + (L.speed[1] - L.speed[0]) * rng(), seed: rng(), gold: rng() < L.golds, lit: 1 });
  }
  return { water, x: (x0 + x1) / 2, z: (z0 + z1) / 2, fish };
}

export function createLakeFish(scene: THREE.Object3D, lights: GlowLights): Wonder {
  const N = L.most * 2;
  const row = (L.steps + 1) * 2;
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(N * row * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const line = new THREE.BufferAttribute(new Float32Array(N * row * 4), 4).setUsage(THREE.DynamicDrawUsage); // metres back along it, to which side, its own chance, how bright
  const tint = new THREE.BufferAttribute(new Float32Array(N * row * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  geo.setAttribute('aLine', line);
  geo.setAttribute('aTint', tint);
  const index: number[] = [];
  for (let n = 0; n < N; n++) for (let i = 0; i < L.steps; i++) {
    const v = n * row + i * 2;
    index.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
  }
  geo.setIndex(index);
  geo.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uLong: { value: new THREE.Vector3(L.long, L.trail, L.wide) } },
    vertexShader: LAKE_FISH_VERT, fragmentShader: LAKE_FISH_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...ADDED,
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 3; // (over the sheet of the water)
  scene.add(mesh);
  let courts: Lake[] | null = null;
  const tarns = new Map<MarshPool, Lake>();
  let lakes: Lake[] = [];
  let looked = 0;
  /** Those within sight: the courts' lakes, and the small waters of the land. */
  const lakesBy = (x: number, z: number): Lake[] => {
    const out = [...(courts ??= watersOf(L.region).map((w, i) => lakeOf(w, 9109 + i * 31)))];
    const r = Math.ceil(L.near / WORLD.chunk);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const p of marshIn(chunkOf(x) + i, chunkOf(z) + j)) {
      if (!tarns.has(p)) tarns.set(p, lakeOf(p, 9109 + Math.round(p.x * 31 + p.z * 17)));
      out.push(tarns.get(p)!);
    }
    return out.filter((l) => l.fish.length);
  };

  return {
    names: ['lakefish'],
    regions: [L.region],
    places: () => lakes.map((l): V3 => ({ x: l.x, y: l.water.y, z: l.z })),
    update(f, here) {
      if (!here) return void (mesh.visible = false);
      if ((looked -= f.dt) <= 0) [lakes, looked] = [lakesBy(f.eye.x, f.eye.z), 0.7];
      let n = 0;
      for (const l of lakes) {
        const { x0, z0, x1, z1 } = l.water.bounds;
        const [ox, oz] = [Math.max(x0 - f.eye.x, 0, f.eye.x - x1), Math.max(z0 - f.eye.z, 0, f.eye.z - z1)];
        const share = Math.min(1, (L.near - Math.hypot(ox, oz)) / 15);
        if (share <= 0) continue;
        for (const q of l.fish) {
          if (n >= N) break;
          const s = f.time * q.speed + q.seed * q.long;
          const head = q.at(s);
          const near = Math.hypot(head.x - f.seen.me.x, head.z - f.seen.me.z) < L.shy ? 1 : 0;
          q.lit += Math.max(-f.dt * 1.4, Math.min(f.dt * 0.25, 1 - near - q.lit));
          const breath = L.breathes[0] + (L.breathes[1] - L.breathes[0]) * q.seed;
          const bright = L.strong * share * q.lit * (0.62 + 0.38 * Math.sin((f.time * TAU) / breath + q.seed * 40));
          const colour = q.gold ? L.tint[2] : L.tint[q.seed * 97 % 1 < 0.6 ? 0 : 1]!;
          const off = Math.hypot(head.x - f.eye.x, l.water.y - f.eye.y, head.z - f.eye.z);
          const half = Math.max(L.wide, off * L.least);
          for (let i = 0; i <= L.steps; i++) {
            const back = (i / L.steps) ** 1.5 * q.trail; // (closer together where it is the fish)
            const [p, o] = [q.at(s - back), q.at(s - back - 0.05)];
            const d = Math.hypot(p.x - o.x, p.z - o.z) || 1;
            const [nx, nz] = [(p.z - o.z) / d, -(p.x - o.x) / d];
            const told = back <= L.long ? back : L.long + ((back - L.long) * (L.trail - L.long)) / (q.trail - L.long); // (on a small round the line is shorter, and goes out sooner)
            const beat = Math.sin(f.time * 5.5 * (0.7 + q.speed) + q.seed * 50 - back * 9) * 0.05 * Math.min(1, back * 3); // (it goes by its tail, and the line keeps that)
            for (const side of [0, 1]) {
              const v = n * row + i * 2 + side;
              const w = (side ? 1 : -1) * half + beat;
              pos.setXYZ(v, p.x + nx * w, l.water.y + 0.015, p.z + nz * w);
              line.setXYZW(v, told, side ? 1 : -1, q.seed, bright);
              tint.setXYZ(v, colour[0], colour[1], colour[2]);
            }
          }
          if (bright > 0.1) lights.put(head.x, l.water.y + 0.12, head.z, 1.5, colour, L.light * bright);
          n++;
        }
      }
      mesh.visible = n > 0;
      geo.setDrawRange(0, n * L.steps * 6);
      if (n) pos.needsUpdate = line.needsUpdate = tint.needsUpdate = true;
    },
  };
}
