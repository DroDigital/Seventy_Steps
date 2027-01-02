/**
 * What stands in the gardens the city remembers (2026-12-31; data/wondersFar.ts CITY_MEMORY.garden, shaders/ghostBody.ts GHOST_PLANT_VERT). The Shadow Out of Time has "abnormally vast fern-like
 * growths", some green and some of a fungoid pallor, "great spectral things resembling calamites, whose bamboo-like trunks towered to fabulous heights", and "tufted forms like fabulous cycads":
 * one shape of each, made in code, each drawn as often as it stands there. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { CITY_MEMORY } from '../../data/wondersFar';
import { GHOST_PLANT_VERT } from '../shaders/ghostBody';
import { worldUniforms } from '../worldMaterial';
import { ghostMeshes } from './ghosts';
import type { Plant } from './memoryLife';

type P3 = readonly [number, number, number];
const TAU = Math.PI * 2;

/** Triangles with a colour and how freely they sway. */
class Shape {
  pos: number[] = [];
  nrm: number[] = [];
  leaf: number[] = [];
  tri(a: P3, b: P3, c: P3, tone: P3, sway: readonly [number, number, number], n?: readonly [P3, P3, P3]): void {
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as const;
    const flat: P3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const long = Math.hypot(...flat) || 1;
    [a, b, c].forEach((p, i) => {
      this.pos.push(...p);
      this.nrm.push(...(n ? n[i]! : flat.map((x) => x / long)));
      this.leaf.push(...tone, sway[i]!);
    });
  }
  /** A round stem through `line`, `r` metres thick at each point of it. */
  stem(line: readonly P3[], r: readonly number[], sides: number, tone: P3, sway: (k: number) => number): void {
    for (let k = 0; k + 1 < line.length; k++) for (let s = 0; s < sides; s++) {
      const [a0, a1] = [(s / sides) * TAU, ((s + 1) / sides) * TAU];
      const at = (i: number, a: number): P3 => [line[i]![0] + Math.cos(a) * r[i]!, line[i]![1], line[i]![2] + Math.sin(a) * r[i]!];
      const out = (a: number): P3 => [Math.cos(a), 0, Math.sin(a)];
      const [w0, w1] = [sway(k), sway(k + 1)];
      this.tri(at(k, a0), at(k + 1, a0), at(k, a1), tone, [w0, w1, w0], [out(a0), out(a0), out(a1)]);
      this.tri(at(k, a1), at(k + 1, a0), at(k + 1, a1), tone, [w0, w1, w1], [out(a1), out(a0), out(a1)]);
    }
  }
  /**
   * A frond from `from`, out the way `a` and over in an arch: one whole blade, toothed on both its sides by a few broad leaflets that have grown together half way out. (2027-01-02: it was a rib with
   * nineteen pairs of leaflets, each thinner than a point of the picture from where such a garden is seen, and a whole crown of them was glitter and no tree.)
   */
  frond(from: P3, a: number, long: number, rise: number, droop: number, wide: number, pairs: number, tone: P3, tip: P3): void {
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const at = (t: number): P3 => {
      const r = long * (t - 0.18 * t * t);
      const y = rise * t * 1.6 - droop * t * t;
      return [from[0] + ca * r, from[1] + y, from[2] + sa * r];
    };
    const sway = (t: number): number => t * t;
    const broad = (t: number): number => wide * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * (1 - t))) ** 0.8;
    for (let k = 0; k < pairs; k++) {
      const [t0, t1] = [0.04 + (0.96 * k) / pairs, 0.04 + (0.96 * (k + 1)) / pairs];
      const [p, q] = [at(t0), at(t1)];
      const mix = (i: 0 | 1 | 2): number => tone[i] + (tip[i] - tone[i]) * t0;
      const c: P3 = [mix(0), mix(1), mix(2)];
      for (const side of [-1, 1]) {
        const out = (o: P3, w: number, on: number): P3 => [o[0] - sa * side * w + ca * on, o[1] - 0.24 * w, o[2] + ca * side * w + sa * on];
        const [w0, w1] = [broad(t0), broad(t1)];
        const [m0, m1, end] = [out(p, w0 * 0.5, 0), out(q, w1 * 0.5, 0), out([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], (w0 + w1) / 2, (w0 + w1) * 0.3)];
        const [rib, rim]: readonly [P3, P3] = [[ca * 0.3, 0.95, sa * 0.3], [-sa * side * 0.62 + ca * 0.2, 0.75, ca * side * 0.62 + sa * 0.2]]; // (it is round from rim to rim, and lit as one)
        const [s0, s1] = [sway(t0), sway(t1)];
        this.tri(p, q, m0, c, [s0, s1, s0 + 0.1], [rib, rib, rim]);
        this.tri(m0, q, m1, c, [s0 + 0.1, s1, s1 + 0.1], [rim, rib, rim]);
        this.tri(m0, m1, end, c, [s0 + 0.1, s1 + 0.1, s1 + 0.25], [rim, rim, rim]);
      }
    }
  }
  geometry(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('aLeaf', new THREE.Float32BufferAttribute(this.leaf, 4));
    return geo;
  }
}

const BARK: P3 = [0.5, 0.44, 0.36];
const GREEN: P3 = [0.62, 0.68, 0.42];
const PALE: P3 = [0.84, 0.8, 0.66];

/** A fern as high as a house: a leaning stem, ringed, and a crown of fronds. */
function fern(): THREE.BufferGeometry {
  const s = new Shape();
  const rng = createRng(0x6665726e);
  const line = Array.from({ length: 8 }, (_, k): P3 => [0.34 * (k / 7) ** 2, (k / 7) * 3.7, 0.16 * Math.sin(k * 0.6)]);
  s.stem(line, line.map((_, k) => 0.17 - 0.008 * k + (k % 2 ? 0.02 : 0)), 7, BARK, () => 0);
  const top = line[7]!;
  for (let k = 0; k < 11; k++) s.frond(top, k * 2.39996 + rng() * 0.2, 2.5 + 0.8 * rng(), 0.7 + 0.9 * (k / 11), 1.9 + 0.9 * rng(), 0.46, 6, GREEN, PALE);
  for (let k = 0; k < 4; k++) s.frond(top, (k / 4) * TAU + 0.5, 0.9, 1.5, 0.5, 0.2, 3, PALE, PALE); // (young ones, that stand up yet)
  return s.geometry();
}

/** A calamite: a jointed trunk like a bamboo's, with a whorl of leaves at each joint. */
function calamite(): THREE.BufferGeometry {
  const s = new Shape();
  const rng = createRng(0x63616c61);
  const line: P3[] = [];
  const r: number[] = [];
  let y = 0;
  const joints: [number, number][] = [];
  for (let k = 0; k < 15; k++) {
    const thick = 0.27 * (1 - k / 17);
    line.push([0, y, 0], [0, y + 0.05, 0]);
    r.push(thick * 1.16, thick);
    joints.push([y, k]);
    y += 1.02 - 0.03 * k;
  }
  line.push([0, y, 0]);
  r.push(0.01);
  s.stem(line, r, 8, [0.58, 0.58, 0.44], (k) => 0.012 * k);
  for (const [at, k] of joints.slice(4)) {
    const long = 1.9 * (1 - (k - 4) / 13);
    for (let b = 0; b < 6; b++) s.frond([0, at, 0], (b / 6) * TAU + k * 0.5 + rng() * 0.1, long * (0.85 + 0.3 * rng()), 0.75 * long, 0.55 * long, 0.26 * (0.5 + 0.5 * (long / 1.9)), 3, GREEN, PALE);
  }
  return s.geometry();
}

/** A cycad: a short thick stem under a tuft of stiff leaves. */
function cycad(): THREE.BufferGeometry {
  const s = new Shape();
  const rng = createRng(0x63796361);
  const line = Array.from({ length: 15 }, (_, k): P3 => [0.05 * Math.sin(k * 0.3), k * 0.1, 0]);
  s.stem(line, line.map((_, k) => (0.21 + 0.03 * Math.sin(k * 0.22)) * (k % 2 ? 1.05 : 0.97) * (k === 14 ? 0.5 : 1)), 8, BARK, () => 0); // (rough with the stumps of old leaves)
  for (let k = 0; k < 15; k++) s.frond([0, 1.4, 0], k * 2.39996, 1.5 + 0.5 * rng(), 0.35 + 1.25 * ((k % 7) / 7), 0.7 + 0.5 * rng(), 0.3, 5, GREEN, [0.72, 0.72, 0.5]);
  return s.geometry();
}

export interface GhostGarden {
  draw(all: readonly Plant[]): void;
}

export function createGhostGarden(scene: THREE.Object3D): GhostGarden {
  const C = CITY_MEMORY.garden;
  const forms = [fern(), calamite(), cycad()].map((shape) => {
    const geo = new THREE.InstancedBufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) geo.setAttribute(name, a);
    const [stand, turn] = ['aStand', 'aTurn'].map((name) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(C.most * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
    geo.instanceCount = 0;
    const meshes = ghostMeshes(scene, GHOST_PLANT_VERT, { ...worldUniforms }, C.look, { GHOST_PLANT: '' }, THREE.DoubleSide);
    for (const m of meshes) {
      m.geometry = geo;
      m.renderOrder -= 0.5; // (the gardens, and then those who walk in them)
    }
    return { geo, stand, turn, meshes };
  });
  return {
    draw(all) {
      const counts = forms.map(() => 0);
      for (const p of all) {
        if (p.shown <= 0) continue;
        const k = p.form < 0.45 ? 0 : p.form < 0.7 ? 1 : 2;
        const f = forms[k]!;
        const n = counts[k]!++;
        f.stand.setXYZW(n, p.x, p.y - 0.06, p.z, p.size);
        f.turn.setXYZW(n, Math.sin(p.yaw), Math.cos(p.yaw), p.shown, p.seed);
      }
      forms.forEach((f, k) => {
        f.geo.instanceCount = counts[k]!;
        for (const m of f.meshes) m.visible = counts[k]! > 0;
        if (counts[k]) f.stand.needsUpdate = f.turn.needsUpdate = true;
      });
    },
  };
}
