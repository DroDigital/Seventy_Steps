/**
 * The shining growths of three realms (2026-12-31; data/wonders.ts GROWTHS): the fungi at the feet of the enchanted wood's oaks, the foxfire on Vermont's trunks, the gardens of Yuggoth. Where
 * they stand is worked out from the land (beds.ts); how brightly each burns, moment by moment, is their way of telling something: a wave that goes over the wood, a dark that passes over it, a
 * light that is handed on. Those of the wood and the gardens are sculpts (sculpts.ts), the rest forms from render/growths.ts, a few of each; all are drawn instanced, and the nearest lay a little light about them. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { V3 } from '../../core/geom';
import { GROWTH_WAYS as W, GROWTHS, type GrowthDef } from '../../data/wonders';
import { bracket, troop } from '../growths';
import { FEET, SCULPT_GROWTH_FRAG, SCULPT_GROWTH_VERT } from '../shaders/sculptGrowth';
import { GLOW_GROWTH_FRAG, GLOW_GROWTH_VERT } from '../shaders/glowGrowth';
import { worldUniforms } from '../worldMaterial';
import { chunksWithin, spotsOf, type Spot } from './beds';
import type { GlowLights } from './glowLights';
import type { Seen } from './medusaLife';
import { sculptGeometry, sculptOf, type Sculpt } from './sculpts';

const CAPACITY = 420; // of each form
const FORMS = 4;
const NEAR = 15; // metres within which a sculpt is drawn whole
const WHITE = [1, 1, 1] as const;

const fract = (v: number): number => v - Math.floor(v);
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** One form of a growth: its light in `aGlow` (from the vertex colours it was made with), how much of it is its own in `w`. */
export function growthGeometry(form: GrowthDef['form'], seed: number): THREE.BufferGeometry {
  const parts: { geo: THREE.BufferGeometry; own: number }[] = [];
  if (form === 'troop') for (const g of troop(seed, WHITE, WHITE)) parts.push({ geo: g.geo, own: g.kind === 'glow' ? 1 : g.kind === 'faint' ? 0.4 : 0 });
  else { // shelves, one over another, up a trunk whose face is z = 0
    for (let k = 0; k < 3; k++) {
      const [r, y] = [0.17 - 0.03 * k + 0.02 * Math.sin(seed + k), 0.24 + k * (0.3 + 0.05 * Math.sin(seed * 2 + k))];
      parts.push({ geo: bracket(r, WHITE, seed + k * 3).translate(0.09 * Math.sin(seed * 3 + k * 2.3), y, 0.02), own: 1 });
    }
  }
  const made = parts.map(({ geo, own }) => {
    const n = geo.getAttribute('position').count;
    const col = geo.getAttribute('color');
    const glow = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) glow.set([col.getX(i), col.getY(i), col.getZ(i), own], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.getAttribute('position'));
    g.setAttribute('normal', geo.getAttribute('normal'));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 4));
    g.setIndex(geo.index);
    return g;
  });
  return mergeGeometries(made)!;
}

/** How bright a growth at (x, z) is now, 0..1 between its `dim` and its `bright`; `off`: metres from whoever is there. */
export function shineOf(way: GrowthDef['way'], x: number, z: number, seed: number, time: number, off: number): number {
  if (way === 'waves') {
    const u = (x * 0.8 + z * 0.6 + 7 * Math.sin(x * 0.05 + z * 0.03)) / W.wave - time / W.lap;
    const wave = Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 2), 3);
    return Math.min(1, wave * 0.85 + 0.1 * Math.sin(time * 1.3 + seed * 40) + 0.45 * smooth(6, 1.5, off));
  }
  if (way === 'passing') { // a dark goes over, from a side of its own each time
    const n = Math.floor(time / W.dark.every);
    const a = fract(Math.sin(n * 12.9898) * 43758.5453) * Math.PI * 2;
    const front = (time - n * W.dark.every) * W.dark.speed - 260;
    const along = (x % 512) * Math.sin(a) + (z % 512) * Math.cos(a) - 256 * (Math.sin(a) + Math.cos(a));
    const d = (along - front) / W.dark.wide;
    const dark = d > 0 ? Math.exp(-d * d) : Math.exp(-d * d * 0.12); // (it goes out at once, and comes back slowly)
    return Math.max(-1, 0.55 + 0.45 * Math.sin(time * 0.6 + seed * 50) - 1.9 * dark);
  }
  // by turns: each has its own moment in the round, and those near one another follow close
  const at = fract(x * 0.031 + z * 0.023 + seed * 0.16);
  const t = fract(time / (W.turn * W.answers) - at) * W.answers;
  return smooth(0, 0.35, t) * (1 - smooth(0.5, 1.9, t)) + 0.35 * smooth(7, 2, off);
}

export interface GlowGrowths {
  update(eye: V3, dt: number, time: number, seen: Seen, hidden: boolean): void;
  readonly places: () => readonly V3[];
}

/** What tells one kind's places from another's (beds.ts); a planted realm keeps low about them (render/planting/openings.ts). */
export const growthSalt = (kind: keyof typeof GROWTHS): number => 0x67726f77 ^ kind.length * 7919;

/** The growths of one kind. `near`: told of each that somebody has come up to, once until they go. */
export function createGlowGrowths(scene: THREE.Object3D, lights: GlowLights, kind: keyof typeof GROWTHS, near: (s: Spot) => void = () => undefined): GlowGrowths {
  const def = GROWTHS[kind];
  const salt = growthSalt(kind);
  let sculpt: Sculpt | null = null;
  let meshes: { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; way: THREE.InstancedBufferAttribute }[] | null = null;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uTone: { value: new THREE.Vector3(...def.tone) }, uSkin: { value: new THREE.Vector3(...def.skin) }, uSoil: { value: new THREE.Vector3(...def.soil) } },
    vertexShader: GLOW_GROWTH_VERT, fragmentShader: GLOW_GROWTH_FRAG, side: THREE.DoubleSide,
  });
  const sculpted = (from: Sculpt): THREE.ShaderMaterial => new THREE.ShaderMaterial({
    uniforms: {
      ...worldUniforms, uTone: { value: new THREE.Vector3(...def.tone) }, uPicture: { value: from.skin }, uShines: { value: new THREE.Vector2(...(def.shines ?? [1, 0.5])) },
      uFeet: { value: Array.from({ length: FEET }, (_, k) => new THREE.Vector4(...(from.told.feet?.[k] ?? [0, 0, 0]), from.told.tops?.[k] ?? 1)) },
    },
    vertexShader: SCULPT_GROWTH_VERT, fragmentShader: SCULPT_GROWTH_FRAG,
  });
  const make = (): NonNullable<typeof meshes> => {
    sculpt = def.sculpt ? sculptOf(def.sculpt) : null;
    const from = sculpt;
    if (from) {
      const skin = sculpted(from);
      return from.lods.map((l) => batch(sculptGeometry(l), skin));
    }
    return Array.from({ length: FORMS }, (_, k) => batch(growthGeometry(def.form, 31 + k * 17), material));
  };
  const batch = (from: THREE.BufferGeometry, skin: THREE.ShaderMaterial): NonNullable<typeof meshes>[number] => {
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = from.index;
    for (const [name, a] of Object.entries(from.attributes)) geo.setAttribute(name, a);
    const [at, way] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * 4), 4).setUsage(THREE.DynamicDrawUsage)) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
    geo.setAttribute('aAt', at);
    geo.setAttribute('aWay', way);
    geo.instanceCount = 0;
    const mesh = new THREE.Mesh(geo, skin);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, geo, at, way };
  };
  const about = new Map<string, readonly Spot[]>();
  const met = new Set<Spot>();
  let looked = 0;
  return {
    places: () => [...about.values()].flat().map((s) => ({ x: s.x, y: s.y + 0.6 * s.size, z: s.z })),
    update(eye, dt, time, seen, hidden) {
      if (hidden) {
        about.clear();
        met.clear();
        looked = 0;
        for (const m of meshes ?? []) [m.mesh.visible, m.geo.instanceCount] = [false, 0];
        return;
      }
      meshes ??= make();
      if ((looked -= dt) <= 0) {
        looked = 0.8;
        const keep = new Set<string>();
        for (const [cx, cz] of chunksWithin(eye.x, eye.z, def.near)) {
          const key = `${cx},${cz}`;
          keep.add(key);
          if (!about.has(key)) about.set(key, spotsOf(def, cx, cz, salt));
        }
        for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
      }
      const near_: { s: Spot; d: number }[] = [];
      for (const all of about.values()) for (const s of all) {
        const d = Math.hypot(s.x - eye.x, s.z - eye.z);
        if (d < def.near) near_.push({ s, d });
      }
      near_.sort((p, q) => p.d - q.d);
      const counts = meshes.map(() => 0);
      let lit = 0;
      for (const { s, d } of near_) {
        const k = sculpt ? Math.min(meshes.length - 1, d < NEAR ? 0 : 1) : Math.floor(s.seed * FORMS) % FORMS;
        if (counts[k]! >= CAPACITY) continue;
        const off = Math.hypot(s.x - seen.me.x, s.z - seen.me.z);
        if (off < 2.6 + s.size) { if (!met.has(s)) met.add(s), near(s); } else if (off > 7) met.delete(s);
        const shine = Math.max(0, def.dim + (def.bright - def.dim) * shineOf(def.way, s.x, s.z, s.seed, time, off)) * Math.min(1, (def.near - d) / 12);
        const { mesh, at, way } = meshes[k]!;
        const n = counts[k]!++;
        const shelf = def.form === 'shelf';
        const yaw = shelf ? Math.PI / 2 - s.out : s.yaw;
        // (a shelf grows out of its trunk, up it as high as its own chance says)
        const [x, y, z] = shelf ? [s.foot.x + Math.cos(s.out) * s.r * 0.88, s.y + 0.1 + 1.5 * fract(s.seed * 7.7), s.foot.z + Math.sin(s.out) * s.r * 0.88] : [s.x, s.y, s.z];
        at.setXYZW(n, x, y, z, s.size * Math.min(1, (def.near - d) / 6));
        way.setXYZW(n, Math.sin(yaw), Math.cos(yaw), shine, s.seed);
        mesh.visible = true;
        if (lit < def.light.most && shine > 0.12 && lights.put(x, y + (shelf ? 0.45 : 0.9) * s.size, z, def.light.reach * (0.6 + 0.4 * s.size), def.tone, def.light.gain * shine)) lit++;
      }
      meshes.forEach((m, k) => {
        m.geo.instanceCount = counts[k]!;
        m.mesh.visible = counts[k]! > 0;
        if (counts[k]) m.at.needsUpdate = m.way.needsUpdate = true;
      });
    },
  };
}
