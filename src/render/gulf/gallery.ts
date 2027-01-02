/**
 * The roofed stairs, and their going (2027-01-02; data/gallery.ts; shaders/gallery.ts): one drawing to each of the two, a stone to an instance. What moves them is where the investigator stands, a little late,
 * as what one sees in a sleep is. Render only.
 */

import * as THREE from 'three';
import { GALLERY } from '../../data/gallery';
import { GULF } from '../../data/gulf';
import { KITS } from '../../data/kits';
import type { DungeonLayout, RoomLayout } from '../../world/dungeonKit';
import { GALLERY_FRAG, GALLERY_VERT } from '../shaders/gallery';
import { createTexture, worldUniforms } from '../worldMaterial';
import { rows } from './batch';
import { galleryPlans, type GalleryPlan } from './galleryPlan';
import type { GulfFrame, GulfUniforms } from './index';

const NEVER = 1e5;

/** A block of stone, one metre each way, its edges taken off: what shows a stone for a stone and not for a box. */
export function block(bevel = 0.07): THREE.BufferGeometry {
  const pos: number[] = [], nrm: number[] = [];
  const [o, i] = [0.5, 0.5 - bevel];
  const tri = (a: number[], b: number[], c: number[], n: number[]): void => {
    const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], v = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const x = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const way = x[0]! * n[0]! + x[1]! * n[1]! + x[2]! * n[2]!;
    for (const p of way >= 0 ? [a, b, c] : [a, c, b]) {
      pos.push(...p);
      nrm.push(...n);
    }
  };
  const axis = (k: number, s: number): number[] => [0, 1, 2].map((m) => (m === k ? s : 0));
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { // its six faces
    const [a, b] = [(k + 1) % 3, (k + 2) % 3];
    const at = (x: number, y: number): number[] => { const p = [0, 0, 0]; p[k] = s * o; p[a] = x * i; p[b] = y * i; return p; };
    tri(at(-1, -1), at(1, -1), at(1, 1), axis(k, s));
    tri(at(-1, -1), at(1, 1), at(-1, 1), axis(k, s));
  }
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) for (const t of [-1, 1]) { // its twelve edges
    const [a, b] = [(k + 1) % 3, (k + 2) % 3];
    const at = (z: number, on: boolean): number[] => { const p = [0, 0, 0]; p[k] = z * i; p[a] = s * (on ? o : i); p[b] = t * (on ? i : o); return p; };
    const n = [0, 0, 0];
    [n[a], n[b]] = [s * Math.SQRT1_2, t * Math.SQRT1_2];
    tri(at(-1, true), at(1, true), at(1, false), n);
    tri(at(-1, true), at(1, false), at(-1, false), n);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { // its eight corners
    const q = 1 / Math.sqrt(3);
    tri([x * o, y * i, z * i], [x * i, y * o, z * i], [x * i, y * i, z * o], [x * q, y * q, z * q]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return geo;
}

/** Where the investigator is along one of them, metres from its head: before it, less than nothing; beyond it and below, its whole length and more. */
export function walkedOf(plan: GalleryPlan, me: { x: number; y: number; z: number }): number {
  const along = me.z - plan.z;
  const down = (me.y - plan.y) / plan.slope;
  return Math.abs(me.x - plan.x) < 9 && Math.abs(along - down) < 14 ? along : down; // (past the turn the stair comes back beneath it)
}

export interface Gallery {
  update(f: GulfFrame): void;
  readonly plans: readonly GalleryPlan[];
  /** How far along each one has walked, as they know it. */
  readonly walked: number[];
}

export function createGallery(group: THREE.Object3D, shared: GulfUniforms, d: DungeonLayout, cavern: RoomLayout): Gallery {
  const plans = galleryPlans(d);
  const walked = plans.map(() => 0);
  const shape = block();
  const mats = plans.map((plan, n) => {
    const tone = n === 0 ? KITS.dream.tone : KITS.dreamdeep.tone;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...worldUniforms, ...shared, uWalk: { value: 0 }, uTube: { value: new THREE.Vector4(plan.x, plan.y, plan.z, plan.slope) },
        uShell: { value: new THREE.Vector2(GALLERY.inner, 2.6) }, uStone: { value: createTexture('hewn', 8) }, uTone: { value: new THREE.Vector3(...tone).multiplyScalar(1.15) }, uFade: { value: 46 },
        uBehind: { value: n === 0 ? new THREE.Vector3(plan.x, plan.y + 3, plan.z - 1.5) : new THREE.Vector3(cavern.x, cavern.level + 3, cavern.z + cavern.half - 1) },
        uGlare: { value: n === 0 ? new THREE.Vector3(0.9, 0.5, 0.22) : new THREE.Vector3(...GULF.crag.ember).multiplyScalar(1.5) },
      },
      vertexShader: GALLERY_VERT, fragmentShader: GALLERY_FRAG,
    });
    const r = rows(shape, plan.stones.length);
    const [home, size, way, own] = [r.row('aHome', 3), r.row('aSize', 3), r.row('aWay', 4), r.row('aOwn', 2)];
    plan.stones.forEach((s, i) => {
      home.setXYZ(i, s.x, s.y, s.z);
      size.setXYZ(i, s.size[0], s.size[1] * 0.988, s.size[2] * 0.988);
      way.setXYZW(i, s.roll, Number.isFinite(s.from) ? s.from : NEVER, s.takes, s.reach);
      own.setXY(i, s.seed, (s.kind === 'rib' ? 1.12 : 0.94) * (0.86 + 0.28 * ((s.seed * 7.7) % 1)));
    });
    r.done(plan.stones.length);
    const mesh = new THREE.Mesh(r.geo, mat);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mat;
  });
  return {
    plans, walked,
    update({ me, dt }) {
      plans.forEach((plan, i) => {
        const want = Math.min(plan.long + 60, Math.max(-20, walkedOf(plan, me)));
        walked[i] = dt === 0 ? want : walked[i]! + (want - walked[i]!) * Math.min(1, dt * GALLERY.ease);
        mats[i]!.uniforms.uWalk!.value = walked[i];
      });
    },
  };
}
