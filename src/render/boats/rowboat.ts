/**
 * A rowing boat, clinker-built: overlapping strakes on bent ribs, a stem post, a transom, bottom boards, three thwarts, rowlocks, and a pair
 * of oars laid along them. The boats drawn up on the shores of the world and the one in the Alert's davits (under its canvas cover) are
 * this one. Origin under its middle at the keel, bows toward +z; `long` metres from stem to stern.
 */

import * as THREE from 'three';
import { box, tint } from '../meshKit';
import { scaleRgb, type Rgb } from '../palette';
import { breadth, deck, rail, strake, transom, type HullLines } from './hull';
import { spar, type Spot } from './spars';

export interface BoatSize {
  long: number;
  beam: number; // half its breadth
  deep: number; // keel to gunwale amidships
  covered?: boolean; // a canvas cover laced over it, and nothing seen within
  oarOut?: boolean; // one of the oars run out over the side to the ground, as she lies on a shore
}

// (over the dark wood of the texture)
const PALE: Rgb = [1.2, 1.24, 1.12];
const TIMBER: Rgb = [0.9, 0.86, 0.74];
const TAR: Rgb = [0.34, 0.33, 0.32];
const CANVAS: Rgb = [0.9, 0.9, 0.78];
const IRON: Rgb = [0.18, 0.17, 0.17];

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

function linesOf({ long, beam, deep }: BoatSize): HullLines {
  const h = long / 2;
  return {
    from: -h,
    to: h,
    beam: (z) => beam * (z > 0 ? (1 - clamp01(z / h) ** 2.4) + 0.02 : 1 - 0.36 * clamp01(-z / h) ** 2),
    sheer: (z) => deep * (1 + (z > 0 ? 0.42 : 0.16) * (z / h) ** 2),
    keel: (z) => (z > 0.55 * h ? deep * 1.42 * (1 - Math.sqrt(1 - clamp01((z - 0.55 * h) / (0.45 * h)) ** 2.2)) * 0.96 : 0),
    full: (z) => 0.42 + 0.4 * clamp01(z / h),
  };
}

/** Its strakes, each lapped over the one below, painted down to the tarred ones about the keel. */
export function boatShell(size: BoatSize): THREE.BufferGeometry[] {
  const l = linesOf(size);
  const STRAKES = 6;
  const out: THREE.BufferGeometry[] = [];
  const at = (k: number) => (z: number): number => l.keel(z) + (l.sheer(z) - l.keel(z)) * (k / STRAKES);
  for (let k = 0; k < STRAKES; k++) {
    const c = k < 2 ? TAR : k === STRAKES - 1 ? scaleRgb(TIMBER, 1.1) : PALE;
    const lapped: HullLines = { ...l, beam: (z) => l.beam(z) + 0.018 * (l.beam(z) > 0.1 ? 1 : 0) };
    const plank = (z: number): Rgb => scaleRgb(c, 0.9 + 0.1 * Math.sin(z * 3.1 + k * 2));
    out.push(...strake(lapped, at(k), at(k + 1), plank, { rows: 1, stations: 16 }));
    // the edge of each where it laps the one below, and the shadow under it
    if (k > 0) out.push(...strake(lapped, (z) => at(k)(z) - 0.012, (z) => at(k)(z) + 0.02, () => scaleRgb(c, 0.42), { rows: 1, stations: 16, inset: -0.012 }));
  }
  out.push(transom(l, l.from, l.sheer(l.from), (_z, y) => (y < l.sheer(l.from) * 0.35 ? TAR : PALE), true, 4));
  out.push(...rail(l, (z) => l.sheer(z) + 0.012, 0.032, 0.028, TIMBER, { stations: 16 }));
  const stem = [0, 0.25, 0.5, 0.75, 1].map((t): Spot => {
    const z = l.to * (0.55 + 0.45 * t);
    return [0, l.keel(z), z + 0.02];
  });
  for (let i = 0; i + 1 < stem.length; i++) out.push(spar(stem[i], stem[i + 1], 0.035, 0.035, TIMBER, 5));
  out.push(spar(stem[4], [0, l.sheer(l.to) + 0.14, l.to + 0.03], 0.038, 0.034, TIMBER, 5), box(0.05, 0.07, size.long * 0.76, 0, -0.02, -size.long * 0.1, TAR));
  if (size.covered) out.push(deck({ ...l, sheer: (z) => l.sheer(z) + 0.05 }, (z) => scaleRgb(CANVAS, 0.85 + 0.15 * Math.sin(z * 7)), { stations: 14, across: 6, inset: -0.03, camber: 0.24 }));
  return out;
}

/** An oar's blade, on from the end `b` of its loom. */
function blade(a: Spot, b: Spot, colour: Rgb): THREE.BufferGeometry {
  const along = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const g = tint(new THREE.BoxGeometry(0.14, 0.02, 0.6), colour);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), along));
  return g.translate(b[0] + along.x * 0.27, b[1] + along.y * 0.27, b[2] + along.z * 0.27);
}

/** The whole boat, open: what is in it as well. */
export function rowboatParts(size: BoatSize): THREE.BufferGeometry[] {
  const l = linesOf(size);
  const h = size.long / 2;
  const out = boatShell(size);
  out.push(...strake(l, (z) => l.keel(z) + 0.02, l.sheer, () => scaleRgb(TIMBER, 0.72), { rows: 3, stations: 16, inset: 0.035 }));
  for (let i = 0; i < 11; i++) { // the ribs, bent to the section
    const z = -h * 0.88 + (i / 10) * h * 1.62;
    for (const side of [-1, 1]) {
      const pts = [0.12, 0.4, 0.7, 0.98].map((u): Spot => {
        const y = l.keel(z) + (l.sheer(z) - l.keel(z)) * u;
        return [side * Math.max(0.01, breadth(l, z, y) - 0.045), y, z];
      });
      for (let k = 0; k + 1 < pts.length; k++) out.push(spar(pts[k], pts[k + 1], 0.02, 0.02, TIMBER, 4));
    }
  }
  out.push(transom(l, l.from + 0.03, l.sheer(l.from), () => scaleRgb(TIMBER, 0.8), false, 4), box(0.09, 0.05, size.long * 0.8, 0, 0.03, -h * 0.08, scaleRgb(TIMBER, 0.7)));
  const floor = size.deep * 0.2;
  for (const x of [-1, 0, 1]) out.push(box(size.beam * 0.27, 0.02, size.long * 0.6, x * size.beam * 0.28, floor, -h * 0.12, scaleRgb(TIMBER, 0.8 + 0.08 * (Math.abs(x) % 2))));
  const seat = size.deep * 0.66;
  for (const [z, deep] of [[-h * 0.74, 0.34], [-h * 0.16, 0.22], [h * 0.36, 0.2]] as const) {
    out.push(box((breadth(l, z, seat) - 0.03) * 2, 0.035, deep, 0, seat, z, scaleRgb(TIMBER, 1.25)));
    out.push(box(0.05, seat - floor, 0.05, 0, (seat + floor) / 2, z, TIMBER));
  }
  for (const side of [-1, 1]) {
    const z = h * 0.08;
    const [x, y] = [side * l.beam(z), l.sheer(z)];
    out.push(spar([x, y, z - 0.05], [x, y + 0.13, z - 0.07], 0.012, 0.012, IRON, 4), spar([x, y, z + 0.05], [x, y + 0.13, z + 0.07], 0.012, 0.012, IRON, 4), box(0.07, 0.03, 0.2, x, y + 0.03, z, TIMBER));
    // an oar shipped along the thwarts: loom, leather, blade; or run out
    const [a, b]: [Spot, Spot] = size.oarOut && side < 0
      ? [[-size.beam * 0.1, y + 0.24, z - 0.55], [-size.beam * 1.42, y - 0.2, z + 0.95]]
      : [[side * size.beam * 0.2, seat + 0.05, -h * 0.94], [side * size.beam * 0.3, seat + 0.08, h * 0.36]];
    out.push(spar(a, b, 0.026, 0.022, scaleRgb(TIMBER, 1.5), 6), blade(a, b, scaleRgb(TIMBER, 1.45)));
  }
  out.push(...[0, 1, 2].map((k) => tint(new THREE.TorusGeometry(0.13 - k * 0.025, 0.02, 4, 10).rotateX(Math.PI / 2).translate(0, floor + 0.04 + k * 0.03, h * 0.6), scaleRgb(CANVAS, 0.8))));
  return out;
}
