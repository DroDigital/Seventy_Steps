/**
 * The dead where they fell (2026-12-22; reported: props hanging in pieces in the middle of the air). The halls had stood a toy's skeleton,
 * upright, its arms held out and daylight between its parts; this lies on the floor, every bone on the next or on the ground: flung on its
 * back, curled on its side about what it held, or face down with an arm out toward the door, by its seed. The body lies along its own x,
 * its head toward +x, 1.75 m of it at `w` 0.95. Render only.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../core/rng';
import type { Prop } from '../world/props';
import { groundShade, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { join, stem } from './propKit';
import type { Piece } from './propShapes';

type V = readonly [number, number, number];
type Geo = THREE.BufferGeometry;

const OLD: Rgb = mixRgb(scaleRgb(BASE.bone, 0.74), [0.5, 0.4, 0.26], 0.3); // bone gone brown with the years
const HOLLOW: Rgb = [0.05, 0.04, 0.04];

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const knob = (at: V, r: number, c: Rgb, flat = 0.82): Geo => tint(new THREE.SphereGeometry(r, 6, 4).scale(1, flat, 1).translate(...at), c);

/** A long bone from `a` to `b`: a shaft waisted at its middle, a swollen head at each end. */
function bone(out: Geo[], a: V, b: V, r: number, c: Rgb): void {
  const mid = lerp(a, b, 0.5);
  out.push(stem(a, mid, r * 1.25, r * 0.92, 6, c), stem(mid, b, r * 0.92, r * 1.2, 6, c), knob(a, r * 2, scaleRgb(c, 1.06)), knob(b, r * 1.85, scaleRgb(c, 1.06)));
}

/** A forearm or a shin: two bones side by side, `apart` along `across`. */
function pair(out: Geo[], a: V, b: V, r: number, across: V, apart: number, c: Rgb): void {
  bone(out, a, b, r, c);
  out.push(stem(add(a, across, apart), add(b, across, apart * 0.9), r * 0.75, r * 0.7, 5, scaleRgb(c, 0.94)));
}

/** A hand or a foot at `at`, reaching toward `dir`, spread across `side`: the wrist's block and five rays of bone. */
function rays(out: Geo[], at: V, dir: V, side: V, len: number, c: Rgb, rng: Rng): void {
  const palm = add(at, dir, len * 0.3);
  out.push(knob(add(at, dir, len * 0.08), len * 0.13, c, 0.6), knob(palm, len * 0.15, c, 0.5));
  for (let i = 0; i < 5; i++) {
    const s = (i - 2) / 2;
    const knuckle = add(add(at, dir, len * 0.52), side, s * len * 0.2);
    const tip = add(add(at, dir, len * (0.92 - 0.12 * Math.abs(s) - 0.1 * rng())), side, s * len * 0.32);
    out.push(stem(add(palm, side, s * len * 0.08), knuckle, len * 0.034, len * 0.03, 4, c), stem(knuckle, [tip[0], Math.max(0.008, tip[1] - 0.012 * rng()), tip[2]], len * 0.03, len * 0.016, 4, scaleRgb(c, 0.95)));
  }
}

/** A skull with its jaw fallen open by `gape`, its face toward its own +z and its crown up, before it is turned and set down. */
function skull(c: Rgb, gape: number): Geo[] {
  const bx = (w: number, h: number, d: number, x: number, y: number, z: number, t: Rgb): Geo => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), t);
  const face = new THREE.CylinderGeometry(0.062, 0.036, 0.088, 6).scale(1, 1, 0.72).translate(0, -0.03, 0.05);
  const out: Geo[] = [
    tint(new THREE.SphereGeometry(0.079, 9, 7).scale(0.94, 0.94, 1.16).translate(0, 0.03, -0.022), c),
    tint(face, scaleRgb(c, 0.96)),
    bx(0.108, 0.016, 0.034, 0, 0.021, 0.068, scaleRgb(c, 1.04)), // the brow
    bx(0.05, 0.02, 0.022, 0, -0.07, 0.074, scaleRgb(c, 1.12)), // the upper teeth
  ];
  for (const e of [-1, 1]) {
    out.push(tint(new THREE.SphereGeometry(0.021, 6, 5).scale(1, 0.9, 0.5).translate(e * 0.026, -0.002, 0.086), HOLLOW)); // a socket
    out.push(stem([e * 0.044, -0.014, 0.074], [e * 0.066, -0.012, -0.004], 0.009, 0.007, 4, c)); // the arch of its cheek
  }
  out.push(tint(new THREE.ConeGeometry(0.011, 0.026, 3).translate(0, -0.032, 0.092), HOLLOW));
  const jaw: Geo[] = [bx(0.042, 0.026, 0.02, 0, -0.1, 0.07, scaleRgb(c, 0.98)), bx(0.038, 0.012, 0.012, 0, -0.082, 0.072, scaleRgb(c, 1.1))];
  for (const e of [-1, 1]) jaw.push(stem([e * 0.054, -0.022, 0.0], [e * 0.046, -0.088, 0.012], 0.011, 0.012, 4, c), stem([e * 0.046, -0.088, 0.012], [e * 0.017, -0.1, 0.068], 0.012, 0.012, 4, c));
  out.push(join(jaw).translate(0, 0.022, 0).rotateX(gape).translate(0, -0.022, 0));
  return out;
}

const REACH = [0.07, 0.098, 0.118, 0.13, 0.136, 0.137, 0.133, 0.124, 0.11, 0.092]; // each rib's half breadth, from the neck down
const ROUND = [0.94, 0.94, 0.94, 0.94, 0.94, 0.94, 0.94, 0.74, 0.62, 0.42]; // how far about toward the breastbone it comes: the last hang free

/**
 * The cage of the ribs along a spine from `low` (its last rib) to `high` (its first): each pair springs from the spine and comes about
 * toward `front`, the first seven to the breastbone, `deep` in front of the spine. A rib in `gone` is broken off short.
 */
function cage(out: Geo[], at: (t: number) => V, front: V, deep: number, gone: ReadonlySet<number>, c: Rgb): void {
  const axis = unit(add(at(1), at(0), -1));
  const side = unit(cross(axis, front));
  const n = REACH.length;
  const breast = (t: number): V => add(add(at(t), front, deep), axis, -0.05);
  for (let i = 0; i < n; i++) {
    const t = 1 - i / (n - 1);
    for (const e of [-1, 1]) {
      const from = at(t);
      const end = ROUND[i]! * (gone.has(i * 2 + (e > 0 ? 1 : 0)) ? 0.42 : 1);
      let was: V = from;
      for (let k = 1; k <= 6; k++) {
        const a = (k / 6) * end * Math.PI;
        const now: V = k === 6 && end > 0.9 ? breast(t) : add(add(add(from, side, e * REACH[i]! * Math.sin(a)), front, (deep / 2) * (1 - Math.cos(a))), axis, -0.05 * (a / Math.PI));
        out.push(stem(was, now, 0.0085, k === 6 ? 0.006 : 0.0085, 4, scaleRgb(c, 0.94 + 0.1 * ((i * 7 + k) % 3) / 2)));
        was = now;
      }
    }
  }
  out.push(stem(breast(1), breast(0.62), 0.021, 0.015, 5, c), stem(breast(0.62), breast(0.34), 0.015, 0.009, 5, c));
}

/** The spine through its points: a string of knuckled blocks, each with its spur behind. */
function spine(out: Geo[], pts: readonly V[], back: V, n: number, c: Rgb): (t: number) => V {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const at = (t: number): V => { const p = curve.getPoint(Math.min(1, Math.max(0, t))); return [p.x, p.y, p.z]; };
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i / n), at((i + 0.86) / n)];
    const r = 0.024 - 0.009 * (i / n);
    out.push(stem(a, b, r, r * 0.86, 6, scaleRgb(c, 0.92 + 0.12 * (i % 2))));
    out.push(stem(lerp(a, b, 0.5), add(lerp(a, b, 0.4), back, r + 0.014), 0.007, 0.004, 4, c));
  }
  out.push(stem(at(0), at(1), 0.011, 0.009, 5, scaleRgb(c, 0.6))); // the cord between them
  return at;
}

/** The hips at `at`: a wing to either side of the sacrum, and the bridge of bone before it. */
function hips(out: Geo[], at: V, axis: V, front: V, c: Rgb): void {
  const side = unit(cross(axis, front));
  out.push(stem(add(at, axis, 0.05), add(at, axis, -0.09), 0.036, 0.012, 5, c));
  const turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(...side), new THREE.Vector3(...axis), new THREE.Vector3(...front));
  for (const e of [-1, 1]) {
    out.push(tint(new THREE.SphereGeometry(0.078, 7, 5).scale(0.42, 1, 0.8).rotateZ(-e * 0.5).rotateY(e * 0.5).translate(e * 0.085, 0.012, 0.028).applyMatrix4(turn).translate(...at), c));
    const socket = add(add(at, side, e * 0.095), axis, -0.065);
    out.push(knob(socket, 0.032, c, 1), stem(socket, add(add(at, axis, -0.1), front, 0.075), 0.015, 0.012, 5, c), stem(add(at, side, e * 0.03), socket, 0.022, 0.02, 5, c));
  }
}

interface Pose {
  spine: readonly V[]; // from the hips to the neck
  front: V; // the way its breast faces
  cage: readonly [number, number]; // where along the spine its last rib and its first spring
  skull: { at: V; turn: readonly [number, number, number]; gape: number };
  arms: readonly (readonly [V, V, V, V])[]; // shoulder, elbow, wrist, the way the hand reaches
  legs: readonly (readonly [V, V, V, V])[]; // hip, knee, ankle, the way the foot points
}

const POSES: readonly Pose[] = [
  { // flung on its back, an arm thrown up beside its head, a knee fallen aside
    spine: [[-0.08, 0.06, 0], [0.08, 0.05, 0.01], [0.26, 0.035, 0.005], [0.44, 0.04, 0], [0.57, 0.06, 0.015]],
    front: [0, 1, 0], cage: [0.36, 0.86],
    skull: { at: [0.67, 0.082, 0.03], turn: [-1.25, 1.571, 0.55], gape: 0.42 },
    arms: [
      [[0.46, 0.06, 0.165], [0.25, 0.034, 0.36], [0.02, 0.026, 0.29], [-0.92, -0.08, -0.38]],
      [[0.46, 0.06, -0.165], [0.65, 0.034, -0.37], [0.86, 0.026, -0.25], [0.5, -0.05, 0.86]],
    ],
    legs: [
      [[-0.145, 0.062, 0.095], [-0.5, 0.05, 0.13], [-0.88, 0.036, 0.15], [-0.12, 0.1, 0.99]],
      [[-0.145, 0.062, -0.095], [-0.36, 0.05, -0.37], [-0.68, 0.036, -0.16], [-0.72, 0.02, -0.69]],
    ],
  },
  { // curled on its side about what it held, its brow to its knees
    spine: [[-0.26, 0.125, -0.02], [-0.12, 0.13, -0.13], [0.06, 0.137, -0.18], [0.24, 0.135, -0.14], [0.37, 0.115, -0.03]],
    front: unit([0.02, 0, 1]), cage: [0.38, 0.86],
    skull: { at: [0.44, 0.076, 0.09], turn: [0.35, -0.55, 1.5], gape: 0.2 },
    arms: [
      [[0.27, 0.035, -0.04], [0.14, 0.032, 0.22], [0.36, 0.026, 0.28], [0.72, -0.05, 0.69]],
      [[0.25, 0.245, -0.06], [0.05, 0.16, 0.15], [0.22, 0.05, 0.34], [0.86, -0.06, 0.5]],
    ],
    legs: [
      [[-0.32, 0.036, 0.03], [0.02, 0.042, 0.3], [-0.38, 0.034, 0.35], [-0.5, 0, 0.86]],
      [[-0.32, 0.215, 0.03], [0.04, 0.12, 0.25], [-0.34, 0.09, 0.29], [-0.72, -0.1, 0.69]],
    ],
  },
  { // face down, an arm out toward the door and a knee drawn up to push
    spine: [[-0.08, 0.115, 0], [0.08, 0.15, -0.012], [0.26, 0.2, -0.006], [0.43, 0.185, 0.006], [0.56, 0.11, 0.02]],
    front: [0, -1, 0], cage: [0.34, 0.84],
    skull: { at: [0.665, 0.082, 0.03], turn: [0.5, 1.571, 0], gape: 0.12 },
    arms: [
      [[0.46, 0.11, 0.16], [0.66, 0.036, 0.31], [0.88, 0.026, 0.2], [0.94, -0.06, -0.34]],
      [[0.46, 0.11, -0.16], [0.26, 0.034, -0.36], [0.5, 0.026, -0.4], [0.95, -0.05, 0.3]],
    ],
    legs: [
      [[-0.145, 0.07, 0.095], [-0.5, 0.045, 0.1], [-0.88, 0.036, 0.07], [-0.95, -0.02, 0.3]],
      [[-0.145, 0.07, -0.095], [-0.16, 0.048, -0.46], [-0.52, 0.036, -0.4], [-0.98, 0, 0.18]],
    ],
  },
];

/** The dead man's bones. */
export function bonesLaid(p: Prop): Piece[] {
  const rng = createRng(p.seed * 7919 + 3);
  const pose = POSES[p.seed % POSES.length]!;
  const c = scaleRgb(p.set?.tint ? mixRgb(OLD, p.set.tint, 0.45) : OLD, 0.88 + 0.2 * rng());
  const out: Geo[] = [];
  const back: V = [-pose.front[0], -pose.front[1], -pose.front[2]];
  const at = spine(out, pose.spine, back, 17, c);
  const [low, high] = pose.cage;
  const ribs = (t: number): V => at(low + (high - low) * t);
  const gone = new Set(Array.from({ length: 2 }, () => Math.floor(rng() * 14)));
  cage(out, ribs, pose.front, 0.17, gone, c);
  hips(out, at(0.02), unit(add(at(0.12), at(0), -1)), pose.front, c);
  const breast = add(ribs(1), pose.front, 0.165);
  for (const [shoulder, elbow, wrist, reach] of pose.arms) {
    const hand = unit(reach);
    out.push(stem(breast, shoulder, 0.0085, 0.0085, 5, c)); // a collar-bone, and the blade of the shoulder behind
    out.push(tint(new THREE.CylinderGeometry(0.001, 0.062, 0.012, 3).rotateY(shoulder[2]).translate(...lerp(shoulder, ribs(0.72), 0.42)), scaleRgb(c, 0.92)), stem(shoulder, ribs(0.8), 0.009, 0.006, 4, c));
    bone(out, shoulder, elbow, 0.0135, c);
    pair(out, elbow, wrist, 0.0095, unit(cross(unit(add(wrist, elbow, -1)), [0, 1, 0])), 0.017, c);
    rays(out, wrist, hand, unit(cross(hand, [0, 1, 0])), 0.17, c, rng);
  }
  for (const [hip, knee, ankle, point] of pose.legs) {
    const foot = unit(point);
    bone(out, hip, knee, 0.0175, c);
    pair(out, knee, ankle, 0.0135, unit(cross(unit(add(ankle, knee, -1)), [0, 1, 0])), 0.022, c);
    out.push(knob(knee, 0.03, scaleRgb(c, 1.05)), knob(add(ankle, foot, -0.03), 0.026, c));
    rays(out, ankle, foot, unit(cross(foot, [0, 1, 0])), 0.21, c, rng);
  }
  const { at: head, turn, gape } = pose.skull;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(turn[0] + (rng() - 0.5) * 0.12, turn[1] + (rng() - 0.5) * 0.3, turn[2], 'YXZ'));
  const lolled = join(skull(scaleRgb(c, 1.06), gape)).applyQuaternion(q);
  lolled.computeBoundingBox();
  out.push(lolled.translate(head[0], -lolled.boundingBox!.min.y, head[2]), stem(at(1), [head[0], head[1], head[2]], 0.012, 0.012, 5, scaleRgb(c, 0.8)));
  const all = join(out.map((g) => (g.index ? g.toNonIndexed() : g)));
  const s = p.w / 0.95;
  return [{ mat: 'bone', geo: groundShade(all.scale(s, s, s), 0.62, 0.2 * s) }];
}
