/**
 * The shining growths of two realms (2026-12-31; data/wonders.ts GROWTHS): the fungi at the feet of the enchanted wood's oaks, and the gardens of Yuggoth. Where they stand is worked out from
 * the land (beds.ts); how brightly each burns, moment by moment, is their way of telling something (growthWays.ts): a wave that goes over the wood, a light that is handed on. Forms from
 * render/growths.ts, a few of each, drawn instanced; the nearest lay a little light about them; the gardens' let go their spores where somebody goes by (spores.ts). Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { V3 } from '../../core/geom';
import { GROWTHS, SPORES } from '../../data/wonders';
import { troop } from '../growths';
import { GLOW_GROWTH_FRAG, GLOW_GROWTH_VERT } from '../shaders/glowGrowth';
import { worldUniforms } from '../worldMaterial';
import { chunksWithin, spotsOf, type Spot } from './beds';
import type { Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import { shineOf } from './growthWays';
import type { Seen } from './medusaLife';
import { createSpores } from './spores';

const CAPACITY = 420; // of each form
const FORMS = 4;
const WHITE = [1, 1, 1] as const;

/** One form of a growth: its light in `aGlow` (from the vertex colours it was made with), how much of it is its own in `w`. */
export function growthGeometry(seed: number): THREE.BufferGeometry {
  const parts = troop(seed, WHITE, WHITE).map((g) => ({ geo: g.geo, own: g.kind === 'glow' ? 1 : g.kind === 'faint' ? 0.4 : 0 }));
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

export interface GlowGrowths {
  update(eye: V3, dt: number, time: number, seen: Seen, hidden: boolean): void;
  readonly places: () => readonly V3[];
}

/** The growths of one kind. `flecks`: where their spores are drawn, for a kind that has any. */
export function createGlowGrowths(scene: THREE.Object3D, lights: GlowLights, kind: keyof typeof GROWTHS, flecks?: Flecks): GlowGrowths {
  const def = GROWTHS[kind];
  const salt = 0x67726f77 ^ kind.length * 7919;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uTone: { value: new THREE.Vector3(...def.tone) }, uSkin: { value: new THREE.Vector3(...def.skin) }, uSoil: { value: new THREE.Vector3(...def.soil) } },
    vertexShader: GLOW_GROWTH_VERT, fragmentShader: GLOW_GROWTH_FRAG, side: THREE.DoubleSide,
  });
  const meshes = Array.from({ length: FORMS }, (_, k) => { // (made with the world, so their program is ready before they are seen)
    const from = growthGeometry(31 + k * 17);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = from.index;
    for (const [name, a] of Object.entries(from.attributes)) geo.setAttribute(name, a);
    const [at, way] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * 4), 4).setUsage(THREE.DynamicDrawUsage)) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
    geo.setAttribute('aAt', at);
    geo.setAttribute('aWay', way);
    geo.instanceCount = 0;
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, geo, at, way };
  });
  const spores = flecks ? createSpores() : null;
  const about = new Map<string, readonly Spot[]>();
  const met = new Map<Spot, number>(); // (and how long until it has more to let go of)
  const near = (s: Spot, off: number, dt: number): void => {
    const rests = met.get(s);
    if (rests !== undefined) {
      if (rests > 0) met.set(s, rests - dt);
      else if (off > SPORES.near + 4) met.delete(s);
    } else if (off < SPORES.near + s.size) {
      met.set(s, SPORES.again);
      spores!.puff(s, s.size);
    }
  };
  let looked = 0;
  return {
    places: () => [...about.values()].flat().map((s) => ({ x: s.x, y: s.y + 0.6 * s.size, z: s.z })),
    update(eye, dt, time, seen, hidden) {
      if (hidden) {
        about.clear();
        met.clear();
        looked = 0;
        spores?.clear();
        for (const m of meshes) [m.mesh.visible, m.geo.instanceCount] = [false, 0];
        return;
      }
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
        const k = Math.floor(s.seed * FORMS) % FORMS;
        if (counts[k]! >= CAPACITY) continue;
        const off = Math.hypot(s.x - seen.me.x, s.z - seen.me.z);
        if (spores) near(s, off, dt);
        const shine = Math.max(0, def.dim + (def.bright - def.dim) * shineOf(def.way, s.x, s.z, s.seed, time, off)) * Math.min(1, (def.near - d) / 12);
        const { mesh, at, way } = meshes[k]!;
        const n = counts[k]!++;
        at.setXYZW(n, s.x, s.y, s.z, s.size * Math.min(1, (def.near - d) / 6));
        way.setXYZW(n, Math.sin(s.yaw), Math.cos(s.yaw), shine, s.seed);
        mesh.visible = true;
        if (lit < def.light.most && shine > 0.12 && lights.put(s.x, s.y + 0.9 * s.size, s.z, def.light.reach * (0.6 + 0.4 * s.size), def.tone, def.light.gain * shine)) lit++;
      }
      if (flecks) spores?.update(dt, flecks, def.tone);
      meshes.forEach((m, k) => {
        m.geo.instanceCount = counts[k]!;
        m.mesh.visible = counts[k]! > 0;
        if (counts[k]) m.at.needsUpdate = m.way.needsUpdate = true;
      });
    },
  };
}
