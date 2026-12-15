/**
 * The court of Azathoth's own pieces (2026-12-12; world/places/azathoth.ts stands them, data/lore/kitsPlacesE.ts sizes them). "The spiral
 * black vortices of that ultimate void" (The Dreams in the Witch House) and "the black throne of Azathoth at the centre of ultimate Chaos";
 * "the gigantic ultimate gods, the blind, voiceless, tenebrous, mindless Other Gods" that "dance slowly, awkwardly, and absurdly" to the drums
 * and flutes (The Dream-Quest of Unknown Kadath), his "flopping horde of mindless and amorphous dancers" (The Haunter of the Dark). So: the
 * vortex over the court, seven black arms wheeling slowly about the god's middle and five shorter ones within turning faster, its throat
 * hanging toward the fight, each arm edged with a thin cold light so it reads against the dark; the same seven arms cut into the floor and
 * risen as black ridges beyond the wall; and the dancers beyond it, shapeless masses twenty metres tall with flopping limbs, each rocking
 * slowly on its foot to a beat of its own. The vortex and its throat are drawn self-lit and nearly black: a hole in the sky's own colour,
 * not a thing lit by it. Render only.
 */

import * as THREE from 'three';
import { AZA_VORTEX } from '../../data/lore/kitsPlacesE';
import type { Prop } from '../../world/props';
import { moving } from '../motion';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { curve, mass, merged, ribbon, rnd, sweep, type P3 } from './placesEKit';

const VOID: Rgb = [0.025, 0.018, 0.04];
const EDGE: Rgb = [0.5, 0.46, 0.62]; // the cold thin light on an arm's leading edge: grey, not a hue of its own
const DIM: Rgb = [0.16, 0.13, 0.22];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** One arm of a vortex: a spiral from radius r0 to r1, `turns` radians wound, at heights from y0 (inner) to y1 (outer), as `n` points. */
const spiral = (r0: number, r1: number, start: number, turns: number, y0: number, y1: number, n: number, sag = 0): P3[] =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const r = r0 * (r1 / r0) ** t;
    const a = start + turns * Math.log(r / r0) / Math.log(r1 / r0);
    return [Math.cos(a) * r, y0 + (y1 - y0) * t ** 0.8 - sag * Math.sin(Math.PI * t), Math.sin(a) * r] as const;
  });

/**
 * The vortex over the court: `p.w` its outer radius, `p.h` the height of its rim (the eye hangs at 0.55 of it). Seven long arms turning
 * slowly and five short ones within them turning faster (the inside of a whirl goes round quicker), a throat that hangs toward the floor,
 * shards of black caught in the arms; every arm's leading edge a thread of pale light.
 */
export function azaVortex(p: Prop): Piece[] {
  const [R1, top] = [p.w, p.h];
  const eye = top * 0.55;
  const outer: THREE.BufferGeometry[] = [];
  const inner: THREE.BufferGeometry[] = [];
  const arm = (into: THREE.BufferGeometry[], r0: number, r1: number, start: number, turns: number, y0: number, y1: number, wide: number, seed: number): void => {
    const path = spiral(r0, r1, start, turns, y0, y1, 110, (y1 - y0) * 0.12);
    const width = (t: number): number => wide * Math.sin(Math.PI * t) ** 0.45 * (0.35 + t);
    into.push(ribbon(path, width, (t) => 0.25 + 0.9 * t * (1 - t), (t, side) => (side < 0 ? mix(DIM, EDGE, 0.5 + 0.5 * Math.sin(t * 7 + seed)) : side > 0 ? DIM : mix(VOID, DIM, 0.25 * t))));
    // the leading edge's thread, a hand's breadth outside the arm and a little under it, so it is seen from below
    const lead = path.map(([x, y, z], i) => {
      const [q0, q1] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!];
      const [tx, tz] = [q1[0] - q0[0], q1[2] - q0[2]];
      const l = Math.hypot(tx, tz) || 1;
      const w = width(i / (path.length - 1)) + 0.1;
      return [x + (tz / l) * w, y - 0.15, z - (tx / l) * w] as const; // (the left edge: the ribbon's side is the path's tangent crossed with up)
    });
    into.push(sweep(lead, (t) => 0.05 + 0.12 * Math.sin(Math.PI * t), 4, (t) => mix(EDGE, [0.82, 0.8, 0.92], 0.5 + 0.5 * Math.sin(t * 11 + seed))));
    // shards of black caught along it
    for (let k = 0; k < 9; k++) {
      const [x, y, z] = path[Math.floor(10 + rnd(seed, k) * (path.length - 20))]!;
      const s = 0.4 + rnd(seed, k + 30) * 1.4;
      const g = new THREE.TetrahedronGeometry(s, 0).rotateX(rnd(seed, k + 50) * 6).rotateZ(rnd(seed, k + 60) * 6).translate(x, y + (rnd(seed, k + 70) - 0.5) * 4, z);
      into.push(paintFlat(g, mix(VOID, DIM, 0.4)));
    }
  };
  for (let k = 0; k < 7; k++) arm(outer, 7, R1, (k / 7) * Math.PI * 2, 2.2, eye + 1, top + (k % 3) * 1.6, 1.5 + R1 * 0.075, p.seed + k);
  for (let k = 0; k < 5; k++) arm(inner, 2.5, R1 * 0.34, (k / 5) * Math.PI * 2 + 0.4, 2.6, eye - 1.5, eye + 3, 1.2 + R1 * 0.02, p.seed + 20 + k);
  // the throat: a funnel hanging from the eye toward the fight, wound with its own threads
  const throat = new THREE.LatheGeometry([[0.25, eye - 9], [1.2, eye - 7], [2.6, eye - 4], [4.4, eye - 1], [6.6, eye + 1.2]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  inner.push(paintAll(throat, (pt) => mix(VOID, DIM, 0.3 + 0.3 * Math.sin(Math.atan2(pt.z, pt.x) * 5 + pt.y * 0.9))));
  inner.push(paintAll(new THREE.LatheGeometry([[6.6, eye + 1.21], [4.4, eye - 0.99], [2.6, eye - 3.99], [1.2, eye - 6.99], [0.25, eye - 8.99]].map(([r, y]) => new THREE.Vector2(r * 0.985, y)), 28), () => VOID)); // (its inside: seen from under)
  for (let k = 0; k < 3; k++) inner.push(sweep(Array.from({ length: 60 }, (_, i) => { const t = i / 59; const y = eye - 8.6 + t * 9.6; const r = 0.4 + 6.3 * t ** 1.6 + 0.08; const a = k * 2.094 + t * 7; return [Math.cos(a) * r, y, Math.sin(a) * r] as const; }), () => 0.07, 4, (t) => mix(DIM, EDGE, 0.4 + 0.5 * t)));
  return [
    { mat: 'glow', geo: moving(merged(outer), { pivot: [0, 0, 0], spin: -0.032 }) },
    { mat: 'glow', geo: moving(merged(inner), { pivot: [0, 0, 0], spin: -0.085 }) },
  ];
}

function paintAll(g: THREE.BufferGeometry, fn: (p: THREE.Vector3) => Rgb): THREE.BufferGeometry {
  const geo = g.index ? g.toNonIndexed() : g;
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) col.set(fn(v.fromBufferAttribute(pos, i)), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const paintFlat = (g: THREE.BufferGeometry, c: Rgb): THREE.BufferGeometry => paintAll(g, () => c);

/**
 * The seven arms cut into the floor and risen beyond the wall: from `p.d` metres out from the middle (inside the court, a black glassy
 * seam a hand high with a fissure of cold light along it) to `p.w` (beyond the wall, a ridge `p.h` high). Built at the court's middle,
 * facing the way out of the gate, so the arms lie as the planner's (data/lore/kitsPlacesE.ts AZA_VORTEX); none on the throne's ground.
 */
export function azaSeams(p: Prop): Piece[] {
  const [r0, r1] = [p.d, p.w];
  const wall = AZA_VORTEX.wall(r0, r1);
  const rock: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const bearing = (th: number): number => Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
  for (let k = 0; k < AZA_VORTEX.arms; k++) {
    const pts: P3[] = [];
    for (let i = 0; i <= 90; i++) {
      const r = r0 + ((r1 - r0) * i) / 90;
      const th = AZA_VORTEX.angle(k, r, r0, r1);
      if (bearing(th) > Math.PI - 0.45 && r < wall) { if (pts.length > 2) break; continue; } // (the throne's ground)
      pts.push([-Math.sin(th) * r, 0, Math.cos(th) * r]); // (the court's (a, c) is the piece's (z, -x))
    }
    if (pts.length < 4) continue;
    const n = pts.length;
    const out = (i: number): number => { const r = Math.hypot(pts[i]![0], pts[i]![2]); return Math.max(0, Math.min(1, (r - wall + 1) / (r1 - wall))); };
    const path = pts.map(([x, , z], i) => [x, 0.04 + p.h * 0.5 * out(i) ** 0.8, z] as const);
    rock.push(ribbon(path, (t) => (0.5 + 1.4 * out(Math.round(t * (n - 1)))) * Math.min(1, (1 - t) * 6, t * 12 + 0.3), (t) => 0.1 + p.h * out(Math.round(t * (n - 1))) ** 0.8, (t, side) => (side ? [0.09, 0.08, 0.12] : mix([0.05, 0.045, 0.07], [0.12, 0.11, 0.16], 0.5 + 0.5 * Math.sin(t * 40)))));
    glow.push(ribbon(path.map(([x, y, z], i) => [x, y + 0.05 + p.h * 0.5 * out(i) ** 0.8 + 0.02, z] as const), (t) => 0.07 * Math.min(1, (1 - t) * 8, t * 16), () => 0.03, (t) => mix(DIM, EDGE, 0.55 + 0.35 * Math.sin(t * 23 + k))));
  }
  return [{ mat: 'rock', geo: merged(rock) }, { mat: 'glow', geo: merged(glow) }];
}

/**
 * A dancer, one of the gigantic ultimate gods: a shapeless tenebrous mass `p.h` tall, heaped lump on lump with a blind knob for a head,
 * and four or five limbs flopping out of it as they will; the whole rocks slowly on its foot, each to its own beat (`p.seed`).
 */
export function azaDancer(p: Prop): Piece[] {
  const H = p.h;
  const s = p.seed;
  const lean = (rnd(s, 1) - 0.5) * 0.25;
  const DARK: Rgb = p.set?.tint ?? [0.12, 0.1, 0.16];
  const shade = (up: number): Rgb => mix(mix(DARK, [0.03, 0.025, 0.05], 0.5), mix(DARK, [0.3, 0.27, 0.36], 0.35), 0.5 + 0.5 * up);
  const parts: THREE.BufferGeometry[] = [];
  const lumps: [number, number, number, number][] = [[0.24, 0.22, 0.19, 0], [0.19, 0.2, 0.47, 0.06], [0.15, 0.15, 0.7, -0.05], [0.07, 0.06, 0.88, 0.1]]; // (rx, ry, y, x) as shares of H
  for (const [i, [rx, ry, y, x]] of lumps.entries()) parts.push(mass(rx * H * (0.9 + rnd(s, i + 5) * 0.3), ry * H, rx * H * (0.75 + rnd(s, i + 9) * 0.25), [x * H + lean * y * H, y * H, (rnd(s, i + 13) - 0.5) * 0.06 * H], s + i, 0.18, (up) => shade(up * 0.5 + (y - 0.4))));
  const limbs = 4 + Math.floor(rnd(s, 20) * 2);
  for (let k = 0; k < limbs; k++) {
    const a = (k / limbs) * Math.PI * 2 + rnd(s, k + 30) * 0.8;
    const y0 = H * (0.42 + rnd(s, k + 40) * 0.36);
    const reach = H * (0.3 + rnd(s, k + 50) * 0.25);
    const droop = rnd(s, k + 60) < 0.5 ? -1 : 0.6; // some hang, some are flung up
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const path = curve([[dx * H * 0.1, y0, dz * H * 0.1], [dx * reach * 0.5, y0 + H * 0.08, dz * reach * 0.5], [dx * reach * 0.85, y0 + droop * H * 0.1, dz * reach * 0.85 + H * 0.04], [dx * reach, y0 + droop * H * 0.24, dz * reach]], 24);
    const r = H * (0.03 + rnd(s, k + 70) * 0.02);
    parts.push(sweep(path, (t) => r * (1.2 - t) + 0.05, 7, (t) => shade(0.2 - t * 0.6)));
  }
  const geo = moving(merged(parts), { pivot: [0, 0, 0], axis: [Math.cos(rnd(s, 80) * 6.28), 0, Math.sin(rnd(s, 80) * 6.28)], swing: 0.06 + rnd(s, 81) * 0.04, rate: 0.32 + rnd(s, 82) * 0.22, phase: rnd(s, 83) * 6.28 });
  return [{ mat: 'rock', geo }];
}
