/**
 * Things that were always there (2027-01-01; docs/SKIES.md, Part II; data/wondersDeep.ts INK). From Beyond: "great inky, jellyish monstrosities which flabbily quivered in harmony with the
 * vibrations from the machine. They were present in loathsome profusion, and I saw to my horror that they overlapped; that they were semi-fluid and capable of passing through one another and through
 * what we know as solids." On the waking earth, as the mind goes, one after another of them is seen: first a darkening in the air over the roofs, in the end a sky full of them. None has
 * to do with him, and none is of the tale's hunting kind (that one is a foe: creatures, being_from_beyond): they have no light and no eye, hang over his head or far from him, and are gone in a fight.
 * Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { INK } from '../../data/wondersDeep';
import { LAID, laidOverMist, OVER_MIST } from '../overMist';
import { INK_FRAG, INK_PART as PART, INK_VERT } from '../shaders/ink';
import { worldUniforms } from '../worldMaterial';
import { type Inky, inkAt, inkOf, inkSeen, pullOf } from './inkLife';
import type { Wonder } from './wonder';

const CAPACITY = 150;
const ROPES = 7;

/** One of them: which part a vertex is of, how far down it, how far round (shaders/ink.ts places it). */
export function inkGeometry(): THREE.InstancedBufferGeometry {
  const part: number[] = [];
  const index: number[] = [];
  const sheet = (rows: number, cols: number, at: (r: number, c: number) => readonly [number, number, number, number]): void => {
    const first = part.length / 4;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) part.push(...at(r, c));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = first + r * (cols + 1) + c;
      index.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1);
    }
  };
  for (let k = 0; k < ROPES; k++) sheet(12, 1, (r, c) => [PART.rope, r / 12, k + c * 0.5, (k * 0.6180339 + 0.2) % 1]);
  sheet(7, 16, (r, c) => [PART.bag, r / 7, c / 16, 0]);
  sheet(11, 32, (r, c) => [PART.bell, r / 11, c / 32, 0]);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((part.length / 4) * 3), 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4));
  geo.setIndex(index);
  return geo;
}

/** How hard all of them quiver at `time`: a bout that swells and dies away, and rest. */
export function quiverAt(time: number): number {
  const { every, lasts } = INK.quiver;
  const t = (((time % every) + every) % every) / lasts;
  return t >= 1 ? 0.12 : 0.12 + 0.88 * Math.sin(Math.PI * t) ** 2;
}

export function createInkThings(): Wonder {
  const W = worldUniforms;
  const geo = inkGeometry();
  const attr = (name: string, n: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, up, trail, own] = [attr('aAt', 4), attr('aUp', 4), attr('aTrail', 4), attr('aOwn', 1)];
  geo.instanceCount = 0;
  const quiver = new THREE.Vector2();
  const mesh = laidOverMist(new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...OVER_MIST, uCamPos: W.uCamPos, uRes: W.uRes, uTime: W.uTime, uAmbient: W.uAmbient, uFogColor: W.uFogColor, uLightColor: W.uLightColor, uMoonRound: W.uMoonRound, uQuiver: { value: quiver } },
    vertexShader: INK_VERT, fragmentShader: INK_FRAG, ...LAID,
  })));
  mesh.visible = mesh.frustumCulled = false;
  mesh.renderOrder = -1; // (before what gives light there)

  const squares = new Map<string, readonly Inky[]>();
  let [mind, looked] = [0, -1];
  const gather = (eye: V3): void => {
    const keep = new Set<string>();
    for (const great of [false, true]) {
      const cell = great ? INK.great.cell : INK.cell;
      const n = Math.ceil(INK.near / cell);
      const [ci, cj] = [Math.floor(eye.x / cell), Math.floor(eye.z / cell)];
      for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
        if (Math.hypot((i + 0.5) * cell - eye.x, (j + 0.5) * cell - eye.z) > INK.near + cell) continue;
        const key = `${great ? 'g' : ''}${i},${j}`;
        keep.add(key);
        if (!squares.has(key)) squares.set(key, inkOf(i, j, great));
      }
    }
    for (const key of [...squares.keys()]) if (!keep.has(key)) squares.delete(key);
  };
  const [p, was] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  const about: { x: number; y: number; z: number; d: number; seen: number; it: Inky }[] = [];
  return {
    names: ['ink'],
    regions: INK.regions,
    places: () => about.filter((a) => a.seen > 0.5),
    update(f, here) {
      const wants = here ? f.mind * f.seen.peace : 0;
      if (!here) mind = 0;
      else if (f.seen.peace < 1) mind = Math.min(mind, wants); // (a fight is quicker than the mind: none is there while it lasts)
      mind += Math.max(-f.dt / INK.wakes, Math.min(f.dt / INK.wakes, wants - mind));
      about.length = 0;
      if (mind <= INK.mind[0]) {
        if (mesh.visible) [mesh.visible, geo.instanceCount, looked] = [false, 0, -1], squares.clear();
        return;
      }
      if (looked < 0 || Math.abs(f.time - looked) > 0.7) gather(f.eye), (looked = f.time);
      for (const list of squares.values()) for (const it of list) {
        if (it.from >= mind) continue;
        inkAt(it, f.time, p);
        const d = Math.hypot(p.x - f.eye.x, p.y - f.eye.y, p.z - f.eye.z);
        const seen = inkSeen(it, mind, d);
        if (seen > 0.004) about.push({ x: p.x, y: p.y, z: p.z, d, seen, it });
      }
      about.sort((a, b) => b.d - a.d); // the farthest first: each dims what is behind it
      const first = Math.max(0, about.length - CAPACITY);
      for (let k = first; k < about.length; k++) {
        const { x, y, z, seen, it } = about[k]!;
        const n = k - first;
        inkAt(it, f.time - 0.3 * it.beat, was);
        const [dx, dy, dz] = [x - was.x, y - was.y, z - was.z];
        const lean = 0.45 / Math.max(0.4, it.size);
        at.setXYZW(n, x, y, z, it.size);
        up.setXYZW(n, dx * lean + 0.16 * Math.sin(f.time * 0.13 + it.chance * 30), 1, dz * lean + 0.16 * Math.cos(f.time * 0.17 + it.chance * 50), pullOf(it, f.time));
        trail.setXYZW(n, -dx * 1.3, -0.5 * dy, -dz * 1.3, seen);
        own.setX(n, it.chance);
      }
      geo.instanceCount = about.length - first;
      mesh.visible = geo.instanceCount > 0;
      for (const a of [at, up, trail, own]) a.needsUpdate = true;
      quiver.set(quiverAt(f.time), f.time * INK.quiver.rate * Math.PI * 2);
    },
  };
}
