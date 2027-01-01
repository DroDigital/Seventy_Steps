/**
 * An arm out of the deep, as a body (2026-12-31; docs/HORIZON.md): a long tube, round on its back and flat within, two rows of cups down the flat of it, each
 * with its lip and its hollow; dark and mottled on the back, pale within, wet all over. Whoever owns it gives it the frames of its line
 * (armLine.ts, or its own: render/dragTentacle.ts), and it lies along them. Render only.
 */

import * as THREE from 'three';
import { createWorldMaterial } from '../worldMaterial';
import { FRAME } from './armLine';

export const SIDES = 18;
const CUPS = 27; // to a row
const RIM = 8; // corners to a cup
const PROFILE = [[1, -0.12], [1.04, 0.42], [0.8, 0.58], [0.42, 0.22]] as const; // a cup's rings: out from its middle, and up off the arm, in its own radii
const CUP_AT = 0.47; // radians from the middle of the flat to a row

export interface ArmLook { back: readonly [number, number, number]; within: readonly [number, number, number] }
export const ARM_LOOK: ArmLook = { back: [0.15, 0.22, 0.21], within: [0.72, 0.62, 0.55] };

/** Its face `a` radians round from the middle of its flat: how far out, as a share. */
const round = (a: number): number => 1 - 0.24 * Math.exp(-((a / 0.95) ** 2)) + 0.05 * Math.exp(-(((Math.PI - Math.abs(a)) / 0.5) ** 2));

const angle = (j: number): number => ((j / SIDES) * 2 - 1) * Math.PI + Math.PI / SIDES;
/** The same at every ring and for every cup: the cosine and the sine of each side and its share of the thickness; of each corner of a cup's rim. */
const AROUND = Array.from({ length: SIDES }, (_, j) => [Math.cos(angle(j)), Math.sin(angle(j)), round(angle(j))] as const);
const CUP_ROUND = round(CUP_AT);
const LIP = Array.from({ length: RIM }, (_, q) => [Math.cos((q / RIM) * 2 * Math.PI), Math.sin((q / RIM) * 2 * Math.PI)] as const);

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Its hide lies in folds across it and between its muscles along it: how far the face at ring `i`, side `j`, leans along it and round it. So what light lies on it lies in broken glints and not in one stripe down a pipe. */
const fold = (i: number, j: number, seed: number): readonly [along: number, round: number] => {
  const back = Math.min(1, Math.abs(angle(j)) / 1.3); // (the flat of it is drawn smooth)
  const ring = Math.sin(i * 2.4 + seed + 1.1 * Math.sin(j * 0.7 + seed)) * 0.34;
  return [(ring + (hash(i * 3.1 + Math.floor(j / 2) * 17.3 + seed) - 0.5) * 0.5) * back, (hash(i * 0.5 + j * 9.7 + seed * 2.3) - 0.5) * 0.7 * back];
};

export interface ArmBody {
  readonly mesh: THREE.Mesh;
  /** Lays it along `frames` (armLine.ts), as thick at each ring as `thick` says; `at` and `yaw` carry it to where it stands, and which way it leans. */
  pose(frames: Float32Array, thick: (ring: number) => number, at: THREE.Vector3, yaw: number, twist?: number): void;
}

let shared: THREE.ShaderMaterial | null = null;
const wetHide = (): THREE.ShaderMaterial => (shared ??= createWorldMaterial({ texture: 'flesh', uvScale: [1.5, 3], vertexColors: true, vary: 0.35, seed: 4, gloss: [0.9, 64, 0.1] }));

export function createArmBody(rings: number, look: ArmLook = ARM_LOOK, seed = 1): ArmBody {
  const tube = (rings + 1) * SIDES;
  const per = RIM * PROFILE.length + 1;
  const n = tube + CUPS * 2 * per;
  const [pos, nrm, col, uv] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 2)];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j < SIDES; j++) {
      const [k, a] = [i * SIDES + j, Math.abs(angle(j))];
      const flat = 1 - Math.min(1, Math.max(0, (a - 0.6) / 0.7));
      const blotch = 0.72 + 0.5 * hash(seed + Math.floor(i / 2) * 7.3 + Math.floor(j / 2) * 3.1) * (0.6 + 0.4 * hash(i * 1.7 + j + seed));
      const band = 1 - 0.3 * Math.max(0, Math.sin(i * 0.95 + seed)) * (1 - flat);
      const pale = i / rings;
      for (let c = 0; c < 3; c++) col[k * 3 + c] = (look.back[c]! * (1 + 0.5 * pale) * blotch * band) * (1 - flat) + look.within[c]! * 0.5 * (0.9 + 0.1 * blotch) * flat;
      uv.set([(j / SIDES) * 2, (i / rings) * 9], k * 2);
      if (i < rings) {
        const [p, q, r, s] = [k, i * SIDES + ((j + 1) % SIDES), (i + 1) * SIDES + j, (i + 1) * SIDES + ((j + 1) % SIDES)];
        index.push(p, q, r, q, s, r);
      }
    }
  }
  for (let c = 0; c < CUPS * 2; c++) {
    const o = tube + c * per;
    PROFILE.forEach((_, p) => {
      const lit = [0.75, 1.05, 1.15, 0.42][p]!;
      for (let k = 0; k < RIM; k++) {
        const v = o + p * RIM + k;
        for (let q = 0; q < 3; q++) col[v * 3 + q] = Math.min(1, look.within[q]! * lit);
        uv.set([k / RIM, p * 0.2], v * 2);
        const next = o + p * RIM + ((k + 1) % RIM);
        if (p + 1 < PROFILE.length) index.push(v, next, v + RIM, next, next + RIM, v + RIM);
        else index.push(v, next, o + per - 1);
      }
    });
    for (let q = 0; q < 3; q++) col[(o + per - 1) * 3 + q] = look.within[q]! * 0.2;
  }
  const folds = new Float32Array((rings + 1) * SIDES * 2);
  for (let i = 0; i <= rings; i++) for (let j = 0; j < SIDES; j++) folds.set(fold(i, j, seed), (i * SIDES + j) * 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, wetHide());
  mesh.frustumCulled = false;
  mesh.name = 'arm';
  const lengthOf = (f: Float32Array): number => {
    let l = 0;
    for (let i = 1; i <= rings; i++) l += Math.hypot(f[i * FRAME]! - f[i * FRAME - FRAME]!, f[i * FRAME + 1]! - f[i * FRAME - FRAME + 1]!, f[i * FRAME + 2]! - f[i * FRAME - FRAME + 2]!);
    return l;
  };
  const [T, N, B, P, out] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  return {
    mesh,
    pose(frames, thick, at, yaw, twist = 0) {
      const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
      const put = (i: number, k: number, to: THREE.Vector3): void => { // a frame's vector, its lean turned to its heading
        const [x, y, z] = [frames[i * FRAME + k]!, frames[i * FRAME + k + 1]!, frames[i * FRAME + k + 2]!];
        to.set(x * sy + z * cy, y, x * cy - z * sy);
      };
      const [ct, st] = [Math.cos(twist), Math.sin(twist)];
      const frame = (i: number, k: number): void => { // ring i, k of the way to the next
        const j = Math.min(rings, i + 1);
        put(i, 0, P);
        put(j, 0, out);
        P.lerp(out, k).add(at);
        put(i, 3, T);
        put(j, 3, out);
        T.lerp(out, k).normalize();
        put(i, 6, N);
        put(j, 6, out);
        N.lerp(out, k).addScaledVector(T, -N.dot(T)).normalize();
        B.crossVectors(T, N);
        if (twist) {
          out.copy(N);
          N.multiplyScalar(ct).addScaledVector(B, st);
          B.multiplyScalar(ct).addScaledVector(out, -st);
        }
      };
      for (let i = 0; i <= rings; i++) {
        frame(i, 0);
        const r = thick(i);
        for (let j = 0; j < SIDES; j++) { // (written by index: some two thousand corners an arm, each frame)
          const side = AROUND[j]!;
          const q = side[2] * r;
          const v = (i * SIDES + j) * 3;
          const x = N.x * side[0] + B.x * side[1];
          const y = N.y * side[0] + B.y * side[1];
          const z = N.z * side[0] + B.z * side[1];
          const [along, about] = [folds[(i * SIDES + j) * 2]!, folds[(i * SIDES + j) * 2 + 1]!];
          const l = 1 / Math.sqrt(1 + along * along + about * about); // (the three lie square to each other)
          nrm[v] = (x + T.x * along + (B.x * side[0] - N.x * side[1]) * about) * l;
          nrm[v + 1] = (y + T.y * along + (B.y * side[0] - N.y * side[1]) * about) * l;
          nrm[v + 2] = (z + T.z * along + (B.z * side[0] - N.z * side[1]) * about) * l;
          pos[v] = P.x + x * q;
          pos[v + 1] = P.y + y * q;
          pos[v + 2] = P.z + z * q;
        }
      }
      const long = lengthOf(frames);
      for (let c = 0; c < CUPS * 2; c++) { // the cups: of one size to two fifths of the way up, then less and less toward the tip, and closer together as they go
        const row = c % 2;
        const s = 0.05 + 0.945 * (1 - (1 - (c + 0.5) / (CUPS * 2)) ** 1.25);
        const [i, k] = [Math.min(rings - 1, Math.floor(s * rings)), s * rings - Math.floor(s * rings)];
        frame(i, k);
        const r = thick(i) + (thick(i + 1) - thick(i)) * k;
        const size = Math.min(r * 0.33, (long / CUPS) * 0.42);
        const a = row ? CUP_AT : -CUP_AT;
        const [ca, sa] = [Math.cos(a), Math.sin(a)];
        out.copy(N).multiplyScalar(ca).addScaledVector(B, sa); // the way the cup faces
        const [ox, oy, oz] = [out.x, out.y, out.z];
        const [ex, ey, ez] = [B.x * ca - N.x * sa, B.y * ca - N.y * sa, B.z * ca - N.z * sa]; // across
        const seat = CUP_ROUND * r;
        const o = tube + c * per;
        for (let p = 0; p < PROFILE.length; p++) {
          const u = seat + PROFILE[p]![1] * size;
          const d = PROFILE[p]![0] * size;
          const f = p < 2 ? 1 : p === 2 ? 0.1 : -0.6; // its lip turns out, its hollow in
          const l = 1 / Math.hypot(0.8, f); // (the two lie square to each other)
          for (let q = 0; q < RIM; q++) {
            const corner = LIP[q]!;
            const v = (o + p * RIM + q) * 3;
            const dx = ex * corner[0] + T.x * corner[1];
            const dy = ey * corner[0] + T.y * corner[1];
            const dz = ez * corner[0] + T.z * corner[1];
            pos[v] = P.x + ox * u + dx * d;
            pos[v + 1] = P.y + oy * u + dy * d;
            pos[v + 2] = P.z + oz * u + dz * d;
            nrm[v] = (ox * 0.8 + dx * f) * l;
            nrm[v + 1] = (oy * 0.8 + dy * f) * l;
            nrm[v + 2] = (oz * 0.8 + dz * f) * l;
          }
        }
        const v = (o + per - 1) * 3;
        const u = seat + 0.05 * size;
        pos[v] = P.x + ox * u;
        pos[v + 1] = P.y + oy * u;
        pos[v + 2] = P.z + oz * u;
        nrm[v] = ox;
        nrm[v + 1] = oy;
        nrm[v + 2] = oz;
      }
      for (const k of ['position', 'normal']) geo.getAttribute(k).needsUpdate = true;
      geo.boundingSphere ??= new THREE.Sphere();
      geo.boundingSphere.center.copy(at);
      geo.boundingSphere.radius = long;
    },
  };
}
