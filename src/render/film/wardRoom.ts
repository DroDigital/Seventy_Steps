/**
 * The sleepers' ward as a building (2026-12-26, out of setWard.ts and made richer): twenty-one metres of tiles between limewashed walls, a radiator under each window, enamel lamps that are out at
 * night, screens on wheels, a cross over the doors at its far end; and the passage behind them, where one lamp burns. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { BRASS, IRON, LINEN, rod, turned } from './furnish';
import { pendant } from './lamps';
import { panelled } from './panelling';
import { pierced, sash, sheet, slab, type Kit, type Opening } from './setKit';
import { panes, type Panes } from './wardPanes';

export const [HALF, NEAR, FAR, HIGH] = [4, 10, -11, 5];
export const FRAME: Rgb = [0.62, 0.6, 0.55];
const LIME: Rgb = [0.6, 0.62, 0.6];
const DADO: Rgb = [0.3, 0.42, 0.38]; // the passage's tiles...
const [WASHED, CAP]: Rgb[] = [[0.2, 0.28, 0.255], [0.075, 0.095, 0.09]]; // ...and the room's, behind the beds, where nothing is to draw the eye from a face; and what runs along over them (2027-01-02: white, it was a wire through every picture)
const DOOR: Rgb = [0.42, 0.46, 0.42];
const SASH: Rgb = [0.055, 0.062, 0.066]; // the bars of the windows, and the frames of the screens, painted dark (2027-01-02; the review: white, they took the moon along every edge, and the one were a row of crumbs before the panes, the other a bright wire beside the sleepers)
const [INTO, ACROSS, UP] = [0.26, 2, 4]; // how deep in the wall they stand, metres, and how many panes there are
const WINDOWS: readonly Opening[] = [-8.45, 5.05, 2.35, -0.35, -3.05, -5.75].map((z) => ({ x: z, wide: 1.25, sill: 1.35, head: 3.5, arch: true }));
/** Where the passage's lamp hangs: over and behind whoever stands in the doors. */
export const PASSAGE_LAMP = [0, 2.42, FAR - 2.1] as const;
const DEEP = 6; // metres the passage goes on

/** An iron radiator, its columns side by side along x. */
function radiator(kit: Kit, at: { x: number; z: number; yaw: number }): void {
  const [n, step, tall] = [11, 0.062, 0.66];
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * step;
    for (const z of [0.06, 0.13]) parts.push(rod([x, 0.13, z], [x, tall - 0.02, z], 0.021, FRAME, 14));
    for (const y of [0.13, tall - 0.02]) parts.push(rod([x, y, 0.06], [x, y, 0.13], 0.027, FRAME, 14), new THREE.SphereGeometry(0.0275, 14, 10).translate(x, y, 0.06), new THREE.SphereGeometry(0.0275, 14, 10).translate(x, y, 0.13));
    if (i % 10 === 0) parts.push(rod([x, 0, 0.095], [x, 0.13, 0.095], 0.022, FRAME, 12));
  }
  for (const g of parts) if (!g.getAttribute('color')) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).map((_, i) => FRAME[i % 3]), 3));
  kit.put('enamel', at, ...parts);
  const end = (n / 2) * step;
  kit.put('iron', at, rod([end, 0.13, 0.095], [end + 0.09, 0.13, 0.095], 0.013, IRON), rod([end + 0.09, 0, 0.095], [end + 0.09, 0.19, 0.095], 0.013, IRON), turned([[0, 0], [0.026, 0.003], [0.026, 0.014], [0, 0.018]], IRON, 16).translate(end + 0.09, 0.19, 0.095));
}

/** Three leaves of linen in iron frames on wheels, stood as they were pushed aside. */
function screen(kit: Kit, x: number, z: number, yaw: number): void {
  let [at, turn] = [new THREE.Vector3(x, 0, z), yaw];
  for (const [k, folds] of [0.5, -0.85, 0.7].entries()) {
    turn += folds;
    const place = { x: at.x, z: at.z, yaw: turn };
    const [w, h] = [0.56, 1.62];
    for (const s of [0, w]) kit.put('paint', place, rod([s, 0.05, 0], [s, h, 0], 0.011, SASH, 14));
    for (const y of [0.24, h - 0.01]) kit.put('paint', place, rod([0, y, 0], [w, y, 0], 0.009, SASH, 12));
    for (const s of [0, w]) kit.put('iron', place, rod([s, 0.028, -0.01], [s, 0.028, 0.01], 0.028, IRON, 18));
    kit.put('cloth', place, sheet(44, 24, (u, v) => {
      const gathers = 0.011 * Math.sin(u * 47 + k * 2) * (0.55 + 0.45 * Math.cos(v * Math.PI * 2)) + 0.006 * Math.sin(u * 93 + v * 3);
      return [0.016 + (w - 0.032) * u, 0.25 + (h - 0.27) * v, gathers];
    }, LINEN));
    at = at.clone().add(new THREE.Vector3(Math.cos(turn) * w, 0, -Math.sin(turn) * w));
  }
}

function passage(kit: Kit): void {
  const far = FAR - DEEP;
  kit.lay('tile', slab(-1.3, 1.3, -0.1, 0, far, FAR, [0.42, 0.45, 0.43]));
  kit.lay('plaster', slab(-1.3, 1.3, 2.9, 3, far, FAR, LIME), slab(-1.4, -1.2, 1.2, 3, far, FAR - 0.3, LIME), slab(1.2, 1.4, 1.2, 3, far, FAR - 0.3, LIME), slab(-1.4, 1.4, 0, 3, far - 0.1, far, LIME));
  for (const s of [-1, 1]) kit.lay('glazed', slab(s * 1.4, s * 1.19, 0, 1.2, far, FAR - 0.3, DADO));
  kit.lay('glazed', slab(-1.2, 1.2, 0, 1.2, far, far + 0.01, DADO));
  for (const s of [-1, 1]) kit.lay('paint', slab(s * 1.19 - 0.012, s * 1.19 + 0.012, 1.2, 1.25, far, FAR - 0.3, FRAME));
  // the doors along it, and the one at its end
  for (const [x, z, yaw] of [[-1.19, FAR - 1.7, Math.PI / 2], [1.19, FAR - 2.9, -Math.PI / 2], [-1.19, FAR - 4.4, Math.PI / 2], [0, far + 0.01, 0]] as const) {
    kit.put('enamel', { x, z, yaw }, slab(-0.5, -0.42, 0, 2.12, 0, 0.05, FRAME), slab(0.42, 0.5, 0, 2.12, 0, 0.05, FRAME), slab(-0.5, 0.5, 2.05, 2.14, 0, 0.05, FRAME));
    kit.put('enamel', { x, z, yaw }, ...panelled(0.84, 2.05, DOOR, { across: [0], up: [0.95], rail: 0.1, proud: 0.022 }));
    kit.put('metal', { x, z, yaw }, turned([[0, 0], [0.026, 0.006], [0.028, 0.022], [0.012, 0.03], [0.012, 0.042], [0, 0.044]], BRASS, 20).rotateX(Math.PI / 2).translate(0.35, 1.0, 0.022));
  }
  pendant(kit, { x: PASSAGE_LAMP[0], y: PASSAGE_LAMP[1], z: PASSAGE_LAMP[2] }, 0.48, true);
}

/** A cross of dark wood, and what hangs on it. */
function cross(kit: Kit): void {
  const at = { x: 0, y: 2.98, z: FAR };
  const c: Rgb = [0.2, 0.12, 0.08];
  kit.put('polish', at, slab(-0.03, 0.03, 0, 0.72, 0, 0.026, c, 0.004), slab(-0.2, 0.2, 0.48, 0.54, 0, 0.028, c, 0.004));
  kit.put('metal', at, rod([-0.155, 0.527, 0.04], [0, 0.49, 0.042], 0.0075, BRASS, 10), rod([0.155, 0.527, 0.04], [0, 0.49, 0.042], 0.0075, BRASS, 10), rod([0, 0.5, 0.044], [0, 0.31, 0.04], 0.017, BRASS, 14), rod([0, 0.32, 0.042], [0.012, 0.21, 0.052], 0.012, BRASS, 12), rod([0.012, 0.21, 0.052], [0, 0.1, 0.034], 0.009, BRASS, 12));
  const head = new THREE.SphereGeometry(0.021, 16, 12).translate(0.01, 0.535, 0.05);
  head.setAttribute('color', new THREE.BufferAttribute(new Float32Array(head.getAttribute('position').count * 3).map((_, i) => BRASS[i % 3]), 3));
  kit.put('metal', at, head);
}

/** Builds it; gives the glass of its windows, which a scene lights. */
export function wardRoom(kit: Kit): Panes {
  const long = NEAR - FAR;
  kit.lay('tile', slab(-HALF, HALF, -0.2, 0, FAR, NEAR, [0.5, 0.52, 0.5]));
  const outer = { x: -HALF, yaw: Math.PI / 2 };
  kit.put('plaster', { ...outer, z: 0 }, pierced(long + 2, HIGH, 0.45, WINDOWS.map((o) => ({ ...o, x: -o.x })), LIME));
  for (const o of WINDOWS) kit.put('paint', outer, ...sash({ ...o, x: -o.x }, INTO, ACROSS, UP, SASH, 0.045));
  for (const o of WINDOWS) kit.put('enamel', outer, slab(-o.x - 0.74, -o.x + 0.74, o.sill - 0.06, o.sill, -0.24, 0.1, FRAME, 0.012));
  for (const o of WINDOWS.slice(1)) radiator(kit, { x: -HALF + 0.03, z: o.x + 0.12, yaw: Math.PI / 2 });
  kit.lay('plaster', slab(HALF, HALF + 0.3, 0, HIGH, FAR - 1, NEAR + 1, LIME), slab(-HALF, HALF, HIGH, HIGH + 0.2, FAR, NEAR, [0.5, 0.5, 0.48]), slab(-HALF, HALF, 0, HIGH, NEAR, NEAR + 0.3, LIME));
  for (const s of [-1, 1]) {
    kit.lay('dado', slab(s > 0 ? HALF - 0.03 : -HALF, s > 0 ? HALF : -HALF + 0.03, 0, 1.2, FAR, NEAR, WASHED));
    kit.lay('dado', slab(s > 0 ? HALF - 0.044 : -HALF, s > 0 ? HALF : -HALF + 0.044, 1.2, 1.25, FAR, NEAR, CAP, 0.02));
    kit.lay('enamel', slab(s > 0 ? HALF - 0.045 : -HALF, s > 0 ? HALF : -HALF + 0.045, 0, 0.12, FAR, NEAR, [0.16, 0.2, 0.19], 0.01));
    kit.lay('enamel', rod([s * (HALF - 0.09), HIGH - 0.42, FAR], [s * (HALF - 0.09), HIGH - 0.42, NEAR], 0.032, FRAME, 14), rod([s * (HALF - 0.08), HIGH - 0.52, FAR], [s * (HALF - 0.08), HIGH - 0.52, NEAR], 0.018, FRAME, 12)); // the pipes
  }
  for (let z = FAR + 2.4; z < NEAR; z += 2.7) kit.lay('plaster', slab(-HALF, HALF, HIGH - 0.26, HIGH, z - 0.11, z + 0.11, LIME, 0.015));
  for (const z of [6.4, 1, -4.4, -8.6]) pendant(kit, { x: 0, y: 3.35, z }, HIGH - 3.35, false);
  // the far wall, and the doorway in the middle of it
  kit.put('plaster', { z: FAR }, pierced(2 * HALF, HIGH, 0.3, [{ x: 0, wide: 1.9, sill: 0, head: 2.5 }], LIME));
  for (const s of [-1, 1]) {
    kit.lay('enamel', slab(s * 1.02 - 0.08, s * 1.02 + 0.08, 0, 2.6, FAR - 0.05, FAR + 0.06, FRAME, 0.014), slab(s * 0.955 - 0.02, s * 0.955 + 0.02, 0, 2.52, FAR - 0.3, FAR - 0.02, FRAME));
    kit.lay('dado', slab(s * 1.1, s * HALF, 0, 1.2, FAR, FAR + 0.02, WASHED));
    kit.lay('paint', slab(s * 1.1, s * HALF, 1.2, 1.26, FAR, FAR + 0.05, CAP, 0.012));
  }
  kit.lay('enamel', slab(-1.1, 1.1, 2.5, 2.66, FAR - 0.05, FAR + 0.06, FRAME, 0.014), slab(-1.16, 1.16, 2.66, 2.7, FAR - 0.03, FAR + 0.09, FRAME, 0.012));
  cross(kit);
  passage(kit);
  screen(kit, 1.72, 4.9, 0.35);
  screen(kit, -2.05, -8.35, -0.5);
  return panes(kit.root, WINDOWS, -HALF, INTO, ACROSS, UP);
}

/** One of the doors at the ward's end, hung at x 0, 0.95 m wide, three panes in its upper half. */
export function wardDoor(): { paint: THREE.BufferGeometry[]; brass: THREE.BufferGeometry[]; panes: THREE.BufferGeometry[] } {
  const [c, t] = [DOOR, 0.021];
  const stile = (x0: number, x1: number, y0: number, y1: number): THREE.BufferGeometry => slab(x0, x1, y0, y1, -t, t, c, 0.004);
  const panel = panelled(0.71, 0.86, c, { rail: 0.012, proud: 0.012 }).map((g) => g.translate(0.475, 0.2, 0.004));
  return {
    paint: [stile(0, 0.12, 0, 2.5), stile(0.83, 0.95, 0, 2.5), stile(0.12, 0.83, 0, 0.2), stile(0.12, 0.83, 1.06, 1.2), stile(0.12, 0.83, 2.38, 2.5), slab(0.12, 0.83, 0.2, 1.06, -0.008, 0.004, c, 0), ...panel, stile(0.12, 0.83, 1.58, 1.61), stile(0.12, 0.83, 1.97, 2.0)],
    brass: [slab(0.855, 0.915, 0.95, 1.32, t, t + 0.003, BRASS, 0.001), rod([0.885, 1.0, t + 0.035], [0.885, 1.27, t + 0.035], 0.009, BRASS), rod([0.885, 1.02, t], [0.885, 1.02, t + 0.035], 0.007, BRASS), rod([0.885, 1.25, t], [0.885, 1.25, t + 0.035], 0.007, BRASS), slab(0.02, 0.93, 0.02, 0.2, t, t + 0.002, BRASS, 0.0008)],
    panes: [slab(0.12, 0.83, 1.2, 2.38, -0.002, 0.002, [0.8, 0.86, 0.84], 0)],
  };
}
