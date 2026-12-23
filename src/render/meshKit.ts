/** Small geometry helpers shared by scenes and figures: UV tiling, vertex tints, positioned boxes, light baked toward the ground. */

import * as THREE from 'three';
import type { Rgb } from './palette';

/** Scales a geometry's UVs so the texture repeats every `metres` metres. */
export function tileUv(geo: THREE.BufferGeometry, width: number, height: number, metres = 2): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / metres, (uv.getY(i) * height) / metres);
  return geo;
}

/**
 * UVs by where a face is in the world (round 21): the texture repeats every `metres` metres along
 * whichever plane the face lies most in, counted from `origin`. Two pieces that meet or overlap then
 * show the same bricks where they do (each piece's own UVs began afresh at its corner, so the bricks
 * of a pilaster, a lintel and the wall beside them ran out of step, and a box's ends were stretched
 * over its whole length). `origin` keeps the numbers small, for the affine mapping's precision.
 */
export function worldUv(geo: THREE.BufferGeometry, origin: { x: number; z: number }, metres = 2): THREE.BufferGeometry {
  const [pos, normal, uv] = [geo.getAttribute('position').array, geo.getAttribute('normal').array, geo.getAttribute('uv').array]; // (plain numbers, all three: read as such, for a dungeon has half a million points)
  for (let i = 0, k = 0; k < uv.length; i += 3, k += 2) {
    const [nx, ny, nz] = [Math.abs(normal[i]!), Math.abs(normal[i + 1]!), Math.abs(normal[i + 2]!)];
    const flat = ny >= nx && ny >= nz;
    uv[k] = !flat && nx >= nz ? (pos[i + 2]! - origin.z) / metres : (pos[i]! - origin.x) / metres;
    uv[k + 1] = flat ? (pos[i + 2]! - origin.z) / metres : pos[i + 1]! / metres;
  }
  return geo;
}

/** Paints every vertex one colour (multiplied into the texture by world materials with vertexColors). */
export function tint(geo: THREE.BufferGeometry, c: Rgb): THREE.BufferGeometry {
  const n = geo.getAttribute('position').count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set(c, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * A geometry turned inside out: its faces wound the other way and its normals turned with them, so the side that was hidden is the one
 * drawn and lit (the inside of a horn, a bowl, a well). Mirroring a geometry by a negative scale turns the faces but leaves the light
 * falling on it as on its outside.
 */
export function insideOut(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const index = geo.getIndex();
  if (index) {
    for (let i = 0; i + 2 < index.count; i += 3) {
      const [b, c] = [index.getX(i + 1), index.getX(i + 2)];
      index.setX(i + 1, c);
      index.setX(i + 2, b);
    }
    index.needsUpdate = true;
  } else {
    for (const name of Object.keys(geo.attributes)) {
      const a = geo.getAttribute(name);
      const n = a.itemSize;
      const arr = a.array as Float32Array;
      for (let i = 0; i + 2 < a.count; i += 3) for (let k = 0; k < n; k++) [arr[(i + 1) * n + k], arr[(i + 2) * n + k]] = [arr[(i + 2) * n + k], arr[(i + 1) * n + k]];
    }
  }
  const normal = geo.getAttribute('normal');
  if (normal) for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  return geo;
}

/** A tinted box centred at (x, y, z); `cell` > 0 splits its faces into cells at most that many metres wide (for vertex lighting). */
export function box(w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, cell = 0): THREE.BufferGeometry {
  const n = (size: number): number => (cell > 0 ? Math.max(1, Math.ceil(size / cell)) : 1);
  return tint(new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)).translate(x, y, z), c);
}

/**
 * Darkens a geometry's vertex colours toward the ground it stands on (y 0 in its own frame): whole
 * from `reach` metres up, `low` of itself at the foot, as light baked into the vertices of the
 * PS1's worlds (playtest round 7). `damp`: what the foot's colour is multiplied by besides.
 */
export function groundShade(geo: THREE.BufferGeometry, low = 0.55, reach = 1.6, damp?: readonly [number, number, number]): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  const col = geo.getAttribute('color');
  if (!col) return geo;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, pos.getY(i) / reach));
    const s = t * t * (3 - 2 * t);
    const k = low + (1 - low) * s;
    const g = damp ? 1 - s : 0; // 2026-12-12: and turned toward `damp` at the foot (the green of what stands in wet ground), gone by `reach`
    col.setXYZ(i, col.getX(i) * k * (1 + g * ((damp?.[0] ?? 1) - 1)), col.getY(i) * k * (1 + g * ((damp?.[1] ?? 1) - 1)), col.getZ(i) * k * (1 + g * ((damp?.[2] ?? 1) - 1)));
  }
  col.needsUpdate = true;
  return geo;
}
