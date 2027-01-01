/**
 * The sea-lice of R'lyeh's slabs (2027-01-02; data/seaLice.ts; how they live is liceLife.ts's): they lie in heaps about the feet of the stones, each no more than a pale bead, and the edge of
 * the lantern's light drives them before it. All of them are one draw. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { SEA_LICE as L } from '../../data/seaLice';
import type { Game } from '../../systems/components';
import { surface } from '../../world/terrain';
import { createGroundLie } from '../groundLie';
import { SEA_LICE_FRAG, SEA_LICE_VERT } from '../shaders/seaLice';
import { worldUniforms } from '../worldMaterial';
import { companyAt, liveLouse, type Company, type Light } from './liceLife';
import type { Wonder } from './wonder';

const PLATES = 7;
const ACROSS = 6; // faces over its back

/** One of them, a metre long, its head toward +z: seven plates, each over the one behind it, a head and a tail, seven legs to a side, two feelers and the two blades of its tail. */
export function louseGeometry(): THREE.BufferGeometry {
  const [pos, nor, part, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  const point = (x: number, y: number, z: number, n: readonly [number, number, number], dark: number, leg = 0, out = 0): number => {
    pos.push(x, y, z);
    nor.push(...n);
    part.push(dark, leg, out);
    return pos.length / 3 - 1;
  };
  const half = (z: number): number => 0.27 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z * 2), 2.6)), 0.5); // how broad it is at z, to either side
  const row = (z: number, grown: number, dark: number, lean: number): number[] => Array.from({ length: ACROSS + 1 }, (_, k) => {
    const a = Math.PI * (k / ACROSS);
    const [w, h] = [half(z) * grown, half(z) * 0.72 * grown];
    const n = new THREE.Vector3(-Math.cos(a) * 0.72, Math.sin(a), lean).normalize();
    return point(-Math.cos(a) * w, 0.04 + Math.sin(a) * h, z, [n.x, n.y, n.z], dark);
  });
  const skin = (a: number[], b: number[]): void => { for (let k = 0; k < ACROSS; k++) index.push(a[k]!, a[k + 1]!, b[k + 1]!, a[k]!, b[k + 1]!, b[k]!); };
  const ends = [-0.495, -0.34, -0.22, -0.1, 0.02, 0.14, 0.26, 0.37, 0.495]; // tail, the plates, head
  for (let i = 0; i < ends.length - 1; i++) {
    const [z0, z1] = [ends[i]!, ends[i + 1]!];
    const head = i >= PLATES;
    skin(row(z1, head ? 1 : 0.9, head ? 0.25 : 0.5, 0.5 * z1 * 2), row(z0 + 0.012, head ? 0.94 : 1.06, head ? 0.2 : 0, 0.5 * z0 * 2));
    if (!head) skin(row(z0 + 0.012, 1.06, 0.9, -0.9), row(z0, 0.9, 1, -0.9));
  }
  const blade = (x0: number, z0: number, x1: number, z1: number, wide: number, y0: number, y1: number, leg: number): void => {
    const a = point(x0, y0, z0 - wide, [0, 1, 0], 0.35, leg, 0);
    const b = point(x0, y0, z0 + wide, [0, 1, 0], 0.35, leg, 0);
    const c = point(x1, y1, z1, [0, 1, 0], 0.55, leg, 1);
    index.push(a, b, c, a, c, b);
  };
  for (let i = 0; i < 7; i++) for (const m of [-1, 1]) {
    const z = -0.28 + i * 0.1;
    const w = half(z);
    blade(m * w * 0.8, z, m * (w + 0.17), z + (i - 3) * 0.035, 0.03, 0.06, 0, m * (i + 1) + (m < 0 ? Math.PI : 0));
  }
  for (const m of [-1, 1]) {
    blade(m * 0.06, 0.46, m * 0.2, 0.74, 0.015, 0.07, 0.1, 0);
    blade(m * 0.07, -0.44, m * 0.13, -0.64, 0.04, 0.05, 0.02, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 3));
  geo.setIndex(index);
  return geo;
}

export function createSeaLice(scene: THREE.Object3D, g: Game): Wonder {
  const geo = new THREE.InstancedBufferGeometry();
  const one = louseGeometry();
  geo.index = one.index;
  for (const [name, a] of Object.entries(one.attributes)) geo.setAttribute(name, a);
  const many = (name: string, size: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(L.most * size), size).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, way, gait] = [many('aAt', 4), many('aWay', 4), many('aGait', 2)];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uSkin: { value: new THREE.Vector3(...L.skin) }, uSeam: { value: new THREE.Vector3(...L.seam) }, uGlint: { value: L.glint } },
    vertexShader: SEA_LICE_VERT, fragmentShader: SEA_LICE_FRAG, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  const lie = createGroundLie(g);
  const ground = (x: number, z: number): number => lie.at(x, z) ?? surface(x, z);
  const about = new Map<string, Company | null>();
  const light: Light = { x: 0, z: 0, reach: 0 };
  let looked = 0;
  const clear = (): void => {
    about.clear();
    [looked, geo.instanceCount, mesh.visible] = [0, 0, false];
  };
  const places = (): readonly V3[] => [...about.values()].filter((c): c is Company => !!c).map(({ x, y, z }) => ({ x, y, z }));
  return {
    names: ['lice'],
    regions: [L.region],
    places,
    update(f, here) {
      if (!here) return mesh.visible || about.size ? clear() : undefined;
      if ((looked -= f.dt) <= 0) {
        looked = 0.1;
        let made = 0; // (one to a look: each asks the ground of every louse)
        const keep = new Set<string>();
        const [i0, i1, j0, j1] = [f.eye.x - L.near, f.eye.x + L.near, f.eye.z - L.near, f.eye.z + L.near].map((v) => Math.floor(v / L.square)) as [number, number, number, number];
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const key = `${i},${j}`;
          keep.add(key);
          if (!about.has(key) && made < 1) made++, about.set(key, companyAt(i, j, ground));
        }
        for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
      }
      const shines = worldUniforms.uLanternColor.value;
      const lit = Math.min(1, Math.max(shines.x, shines.y, shines.z) / 0.35);
      const { me } = f.seen;
      const lamp = lit > 0.05 ? worldUniforms.uLanternPos.value : me;
      [light.x, light.z, light.reach] = [lamp.x, lamp.z, Math.max(L.foot, lit * L.bears * worldUniforms.uLanternRange.value)];
      let n = 0;
      for (const c of about.values()) {
        if (!c) continue;
        const d = Math.hypot(c.x - f.eye.x, c.z - f.eye.z);
        if (d > L.near) continue;
        const share = Math.min(1, (L.near - d) / 5); // (come to the edge of what is drawn, they are smaller, and then not there)
        for (const q of c.lice) {
          liveLouse(q, c.rng, f.dt, light, ground);
          if (q.hid >= 1 || n >= L.most) continue;
          at.setXYZW(n, q.x, q.y, q.z, q.long * share);
          way.setXYZW(n, Math.sin(q.face), Math.cos(q.face), q.rise, q.hid);
          gait.setXY(n, q.gait, q.seed);
          n++;
        }
      }
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) at.needsUpdate = way.needsUpdate = gait.needsUpdate = true;
    },
  };
}
