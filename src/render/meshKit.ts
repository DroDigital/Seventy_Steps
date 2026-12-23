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
  const plane = planes(geo); // (first: it may give the geometry more vertices)
  const [pos, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  for (let i = 0; i < uv.count; i++) {
    const [x, y, z] = [(pos.getX(i) - origin.x) / metres, pos.getY(i) / metres, (pos.getZ(i) - origin.z) / metres];
    if (plane[i] === 1) uv.setXY(i, x, z);
    else if (plane[i] === 0) uv.setXY(i, z, y);
    else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true;
  return geo;
}

/** The axis a normal lies most along: 0 x, 1 y, 2 z. A tie goes one way whatever the rounding (2026-12-23: the two halves of an octagon's slant face had gone two ways). */
function planeOf(nx: number, ny: number, nz: number): 0 | 1 | 2 {
  const [x, y, z] = [Math.abs(nx) + 1e-3, Math.abs(ny) + 2e-3, Math.abs(nz)];
  return y >= x && y >= z ? 1 : x >= z ? 0 : 2;
}

/**
 * Which plane each vertex of a geometry is laid in, one for all three of a triangle (2026-12-23: chosen a vertex at a time, a slant face of the Elder City's cones had a
 * corner laid by x beside one laid by z, and forty courses squeezed across it). A vertex that two triangles would lay two ways is parted in two.
 */
function planes(geo: THREE.BufferGeometry): number[] {
  const [pos, normal] = [geo.getAttribute('position'), geo.getAttribute('normal')];
  let index = geo.getIndex();
  if (index && index.array instanceof Uint16Array && pos.count * 2 > 65535) geo.setIndex((index = new THREE.BufferAttribute(new Uint32Array(index.array), 1)));
  const count = pos.count;
  const [nor, step] = [normal.array, normal.itemSize]; // (read straight from the array: every wall of a dungeon passes here)
  const plane: number[] = new Array<number>(count);
  for (let i = 0, k = 0; i < count; i++, k += step) plane[i] = planeOf(nor[k], nor[k + 1], nor[k + 2]);
  const parted = new Map<number, number>();
  const from: number[] = [];
  const n = index ? index.count : count;
  const tri = [0, 0, 0];
  for (let t = 0; t + 2 < n; t += 3) {
    for (let k = 0; k < 3; k++) tri[k] = index ? index.getX(t + k) : t + k;
    const [a, b, c] = tri;
    if (plane[a] === plane[b] && plane[b] === plane[c]) continue;
    const sum = (axis: number): number => nor[a * step + axis] + nor[b * step + axis] + nor[c * step + axis];
    const p = planeOf(sum(0), sum(1), sum(2));
    for (let k = 0; k < 3; k++) {
      const v = tri[k];
      if (plane[v] === p) continue;
      if (!index) {
        plane[v] = p;
        continue;
      }
      let w = parted.get(v * 3 + p);
      if (w === undefined) {
        parted.set(v * 3 + p, (w = count + from.length));
        from.push(v);
        plane.push(p);
      }
      index.setX(t + k, w);
    }
  }
  if (from.length) {
    for (const name of Object.keys(geo.attributes)) {
      const a = geo.getAttribute(name) as THREE.BufferAttribute;
      const array = new (a.array.constructor as Float32ArrayConstructor)(a.array.length + from.length * a.itemSize);
      array.set(a.array);
      from.forEach((v, k) => array.set(a.array.subarray(v * a.itemSize, (v + 1) * a.itemSize), a.array.length + k * a.itemSize));
      geo.setAttribute(name, new THREE.BufferAttribute(array, a.itemSize, a.normalized));
    }
    index!.needsUpdate = true;
  }
  return plane;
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
