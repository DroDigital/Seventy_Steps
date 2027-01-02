/**
 * The serpent mound's own pieces ("The Curse of Yig", "The Mound"; 2026-12-12; world/places/yig.ts stands them): the Father of Serpents
 * as the plains knew his children, a rattlesnake of red stone coiled on the Mound with his neck reared thirty metres over the court,
 * his head swaying very slowly and the rattle on his tail shivering (Lovecraft's Yig is "the snake-god of the central plains tribes":
 * the cobra's hood that stood here was Asia's); the medicine-men's poles with their gourd rattles, feathers and a shed skin on thongs;
 * the shocks of the corn harvest, when "the tom-toms ... pounded ceaselessly" to keep him off; and the dens in the red rock where his
 * children winter. Each in its own frame, feet at the origin, front toward +z. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { box, tileUv, tint } from '../meshKit';
import { moving } from '../motion';
import { BASE, mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { stem } from '../propKit';
import { drum, glowOf, stone } from '../workKit';
import { ball, blade, curve, fuse, HIDE, RED_ROCK, rnd, STRAW, stoneLump, sweep, type V3 } from './kitPlacesC';

const BONE: Rgb = [0.9, 0.86, 0.74];
const DARK: Rgb = scaleRgb(BASE.charcoal, 0.5);
const WOOD: Rgb = [0.5, 0.4, 0.3];

/** A rattlesnake's hide over stone: paler under the belly, dark diamonds down the back. */
const hide = (base: Rgb) => (_t: number, a: number, ring: number): Rgb => {
  const belly = Math.abs(a) > 2.1;
  const cell = ring % 7;
  const diamond = Math.abs(a) / 1.1 + Math.abs(cell - 3) / 3.2 < 1;
  const edge = !diamond && Math.abs(a) / 1.35 + Math.abs(cell - 3) / 3.9 < 1;
  return scaleRgb(base, belly ? 1.22 : diamond ? 0.5 : edge ? 1.18 : 0.86);
};

/** The Father of Serpents: `p.h` to the crown of his head, the coil `p.w` across at its foot. */
export function yigFather(p: Prop): Piece[] {
  const k = p.h / 26;
  const base = stone(p, 1.1);
  const m = (v: V3): V3 => [v[0] * k, v[1] * k, v[2] * k];
  // the spine: the tail raised at his flank, two turns and a quarter of coil, the neck reared in a slow S, the head thrust out over the court
  const ctrl: V3[] = [[-7.1, 8.2, 3.6], [-7.3, 5.6, 3.2], [-7.5, 3.0, 2.2], [-7.2, 1.7, 0.9]];
  const N = 27;
  for (let j = 0; j <= N; j++) {
    const u = j / N;
    const th = Math.PI + u * 4.5 * Math.PI;
    const R = 6.9 - 3.6 * u;
    ctrl.push([Math.cos(th) * R, 1.55 + 4.4 * u ** 1.15, Math.sin(th) * R]);
  }
  ctrl.push([2.3, 8.0, -2.9], [2.5, 11.0, -1.5], [1.2, 14.0, -1.0], [0.1, 17.0, -1.7], [0, 20.0, -2.2], [0, 22.6, -1.3], [0, 24.2, 0.7], [0, 24.7, 2.6], [0, 24.6, 4.7], [0, 24.2, 6.7], [0, 23.9, 7.7]);
  const path = curve(ctrl.map(m), 230);
  const len: number[] = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1], path[i]![2] - path[i - 1]![2]));
  const total = len[len.length - 1]!;
  const headFrom = total - 7.6 * k; // where the neck ends and the head begins
  const ease = (x: number): number => Math.min(1, Math.max(0, x)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, x)));
  const at = path.map((_, i) => {
    const s = len[i]!;
    const h = (s - headFrom) / (7.6 * k); // 0..1 along the head
    const tail = ease(s / (13 * k));
    const neck = 1 - 0.3 * ease((s - (total - 26 * k)) / (18 * k));
    if (h <= 0) return { r: (0.42 + 1.2 * tail) * neck * k, wide: 1.14, tall: 0.86 };
    // the head: a viper's arrow, broad behind the eyes, a blunt snout
    const broad = Math.sin(Math.min(1, h * 1.9) * Math.PI * 0.5);
    const snout = ease((h - 0.45) / 0.55);
    return { r: (1.13 + 0.42 * broad - 1.0 * snout) * k, wide: 1.14 + 0.5 * broad - 0.1 * snout, tall: 0.86 - 0.2 * broad - 0.1 * snout };
  });
  const piv = path.findIndex((q, i) => len[i]! > total - 19 * k && q[1] >= 16.2 * k); // the neck sways from here up
  const part = (from: number, to: number): THREE.BufferGeometry => {
    const n = to - from;
    const pick = (t: number): { r: number; wide: number; tall: number } => at[from + Math.round(t * n)]!;
    return sweep(path.slice(from, to + 1), (t) => pick(t).r, { sides: 14, wide: (t) => pick(t).wide, tall: (t) => pick(t).tall, colour: (t, a, ring) => hide(base)(t, a, ring + from), tile: 2.4 });
  };
  const still: THREE.BufferGeometry[] = [part(0, piv)];
  still.push(drum(9.8 * k, 8.1 * k, 5.1 * k, 20, -4 * k, scaleRgb(base, 0.7))); // the cap of the Mound's own red stone he lies on, its foot sunk in the earth of the Mound
  for (let i = 0; i < 9; i++) { // the rock of the cap broken at its rim, as a ledge of the plains breaks
    const a = (i / 9) * Math.PI * 2 + rnd(p.seed, i) * 0.4;
    still.push(stoneLump(1.6 * k, Math.cos(a) * 8.9 * k, 0.3 * k, Math.sin(a) * 8.9 * k, scaleRgb(RED_ROCK, 0.8 + rnd(p.seed, i + 9) * 0.3), p.seed + i, 0.25, [1.4, 0.7, 1]));
  }
  const P = path[piv]!;
  still.push(tint(tileUv(new THREE.TorusGeometry(at[piv]!.r * 1.12, 0.3 * k, 8, 18).rotateX(Math.PI / 2), 6, 1), scaleRgb(base, 0.55)).translate(P[0], P[1], P[2])); // a band cut about the neck, where the stone turns
  // the head's own: the brows, the lower jaw dropped, the fangs, the forked tongue
  const [hx, hy, hz] = [0, 24.6 * k, 4.2 * k];
  const up: THREE.BufferGeometry[] = [part(piv, path.length - 1)];
  for (const s of [-1, 1]) {
    up.push(tint(tileUv(new THREE.BoxGeometry(1.5 * k, 0.34 * k, 1.9 * k).rotateZ(s * -0.32).rotateY(s * 0.25), 1, 1), scaleRgb(base, 1.15)).translate(hx + s * 1.3 * k, hy + 0.78 * k, hz - 0.5 * k)); // the brow's plate over each eye
  }
  const jaw = curve(([[0, 23.5, 1.9], [0, 22.7, 3.9], [0, 21.9, 5.7], [0, 21.5, 6.9]] as const).map((v) => m(v)), 10);
  up.push(sweep(jaw, (t) => (1.05 - 0.6 * t) * k, { sides: 10, wide: 1.5, tall: 0.42, colour: (_t, a) => scaleRgb(base, Math.abs(a) < 1.2 ? 0.36 : 1.1), tile: 2.4 }));
  const fangs: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    fangs.push(tint(tileUv(new THREE.ConeGeometry(0.2 * k, 1.9 * k, 6).rotateX(Math.PI + 0.22), 1, 1), BONE).translate(s * 0.62 * k, 22.95 * k, 6.5 * k));
    fangs.push(tint(tileUv(new THREE.ConeGeometry(0.11 * k, 0.8 * k, 5).rotateX(Math.PI + 0.1), 1, 1), BONE).translate(s * 0.95 * k, 23.45 * k, 5.4 * k));
  }
  const tongue = [-1, 1].flatMap((s) => [blade(m([0, 22.95, 4.1]), m([s * 0.12, 22.1, 8.4]), 0.34 * k, 0.26 * k, [1, 0, 0], [0.42, 0.07, 0.08]), blade(m([s * 0.12, 22.1, 8.4]), m([s * 0.7, 21.7, 9.9]), 0.24 * k, 0.03 * k, [1, 0, 0.3 * s], [0.42, 0.07, 0.08])]);
  const eyes = [-1, 1].map((s) => ball(0.5 * k, s * 1.72 * k, hy + 0.36 * k, hz - 0.35 * k, glowOf(p), [0.6, 1, 1.25]));
  const sway = { pivot: P, axis: [0, 0, 1] as const, swing: 0.055, rate: 0.31, phase: p.seed };
  // the rattle: seven dry buttons on the raised tail
  const [rx, ry, rz] = m(ctrl[0]!);
  const buttons: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) buttons.push(ball((0.5 - i * 0.035) * k, rx + i * 0.05 * k, ry + (0.2 + i * 0.52 - i * i * 0.022) * k, rz + i * 0.07 * k, scaleRgb(STRAW, 0.92 - (i % 2) * 0.16), [1, 0.62, 0.8], 1));
  const out: Piece[] = [
    { mat: 'stone', geo: fuse(still) },
    { mat: 'stone', geo: moving(fuse(up), sway) },
    { mat: 'bone', geo: moving(fuse(fangs), sway) },
    { mat: 'cloth', geo: moving(fuse(tongue), sway) },
    { mat: 'glow', geo: moving(fuse(eyes), sway) },
    { mat: 'bone', geo: moving(fuse(buttons), { pivot: [rx, ry, rz], axis: [1, 0, 0.3], swing: 0.075, rate: 9.5, phase: 1 }) },
  ];
  return out;
}

/** A medicine pole: a peeled trunk, a bar lashed across it, a bison's skull at its head; gourd rattles, feathers and a shed skin hang from the bar and swing. */
export function yigPole(p: Prop): Piece[] {
  const [H, W] = [p.h, p.w];
  const wood: THREE.BufferGeometry[] = [stem([0, 0, 0], [0.05, H, 0], 0.14, 0.09, 8, WOOD), stem([-W, H * 0.83, 0], [W, H * 0.85, 0], 0.06, 0.05, 6, scaleRgb(WOOD, 0.9))];
  wood.push(tint(tileUv(new THREE.TorusGeometry(0.13, 0.035, 5, 10).rotateX(Math.PI / 2), 1, 1), HIDE).translate(0.03, H * 0.84, 0)); // the lashing
  for (let i = 0; i < 3; i++) wood.push(tint(tileUv(new THREE.TorusGeometry(0.15 - i * 0.008, 0.02, 4, 10).rotateX(Math.PI / 2), 1, 1), [0.5, 0.16, 0.12]).translate(0.01 * i, H * (0.3 + i * 0.045), 0)); // bands of red ochre
  const skull: THREE.BufferGeometry[] = [ball(0.26, 0.05, H * 0.95, 0.1, BONE, [1, 1.25, 0.8], 1), ball(0.15, 0.05, H * 0.9, 0.24, BONE, [0.9, 1.3, 0.8], 1)];
  for (const s of [-1, 1]) skull.push(stem([0.05 + s * 0.2, H * 0.97, 0.06], [0.05 + s * 0.62, H * 0.99, 0.02], 0.07, 0.05, 6, BONE), stem([0.05 + s * 0.62, H * 0.99, 0.02], [0.05 + s * 0.8, H * 1.05, 0.1], 0.05, 0.012, 6, scaleRgb(BONE, 0.7)));
  const out: Piece[] = [{ mat: 'wood', geo: fuse(wood) }, { mat: 'bone', geo: fuse(skull) }];
  // what hangs: at each of five places along the bar, by the pole's seed
  const spots = [-0.92, -0.5, 0.3, 0.62, 0.95];
  for (const [i, u] of spots.entries()) {
    const top: V3 = [u * W, H * 0.84 + u * H * 0.01, 0];
    const what = (i + (p.seed % 3)) % 3;
    const drop = 0.4 + rnd(p.seed, i) * 0.6;
    const parts: THREE.BufferGeometry[] = [stem(top, [top[0], top[1] - drop, 0], 0.012, 0.012, 4, HIDE)];
    let mat: Piece['mat'] = 'wood';
    if (what === 0) { // a gourd rattle, a feather tied under it
      parts.push(ball(0.13, top[0], top[1] - drop - 0.1, 0, [0.72, 0.56, 0.3], [1, 1.2, 1], 1), stem([top[0], top[1] - drop - 0.2, 0], [top[0], top[1] - drop - 0.46, 0], 0.025, 0.02, 5, WOOD));
      parts.push(blade([top[0], top[1] - drop - 0.44, 0], [top[0] + 0.06, top[1] - drop - 0.86, 0.05], 0.09, 0.03, [1, 0, 0.4], [0.9, 0.88, 0.8], [0.2, 0.18, 0.16]));
    } else if (what === 1) { // a shed skin, long and papery
      mat = 'cloth';
      const L = Math.min(1.2 + rnd(p.seed, i + 9) * 0.9, top[1] - drop - 1.85); // (its tail kept over a man's head: it hangs outside the pole's collider)
      for (let j = 0; j < 4; j++) parts.push(blade([top[0] + Math.sin(j * 1.3) * 0.04, top[1] - drop - (j * L) / 4, 0], [top[0] + Math.sin((j + 1) * 1.3) * 0.04, top[1] - drop - ((j + 1) * L) / 4, 0.03 * j], 0.16 - j * 0.02, 0.14 - j * 0.02, [1, 0, 0.2 * j], scaleRgb([0.88, 0.84, 0.7], 1 - j * 0.06)));
    } else { // a bunch of feathers
      mat = 'cloth';
      for (let j = 0; j < 4; j++) parts.push(blade([top[0], top[1] - drop, 0], [top[0] + (j - 1.5) * 0.1, top[1] - drop - 0.52 - rnd(p.seed, i * 7 + j) * 0.2, (j % 2) * 0.08 - 0.04], 0.05, 0.11, [1, 0, (j - 1.5) * 0.3], [0.86, 0.84, 0.78], j % 2 ? [0.5, 0.16, 0.12] : [0.16, 0.15, 0.14]));
    }
    out.push({ mat, geo: moving(fuse(parts), { pivot: top, axis: [1, 0, 0], swing: 0.16 + rnd(p.seed, i + 3) * 0.14, rate: 0.9 + rnd(p.seed, i + 5) * 0.6, phase: p.seed * 1.7 + i * 2.1 }) });
  }
  return out;
}

/** A shock of corn: the cut stalks stood together and bound, their tassels fanned out over the binding, a few ears left at its foot. */
export function yigStook(p: Prop): Piece[] {
  const [H, R] = [p.h, p.w];
  const stalks: THREE.BufferGeometry[] = [];
  const leaves: THREE.BufferGeometry[] = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(p.seed, i) * 0.3;
    const r0 = R * (0.62 + rnd(p.seed, i + 20) * 0.3);
    const tie: V3 = [Math.cos(a) * R * 0.13, H * 0.62, Math.sin(a) * R * 0.13];
    const foot: V3 = [Math.cos(a) * r0, 0, Math.sin(a) * r0];
    const tip: V3 = [-Math.cos(a) * R * (0.3 + rnd(p.seed, i + 40) * 0.5), H * (0.9 + rnd(p.seed, i + 60) * 0.1), -Math.sin(a) * R * (0.3 + rnd(p.seed, i + 40) * 0.5)];
    const c = scaleRgb(STRAW, 0.8 + rnd(p.seed, i + 80) * 0.3);
    stalks.push(stem(foot, tie, 0.035, 0.028, 5, c), stem(tie, tip, 0.028, 0.012, 5, c));
    // a dry leaf hanging off the stalk, and one at its tassel
    const mid: V3 = [foot[0] * 0.55 + tie[0] * 0.45, H * 0.3 + rnd(p.seed, i) * H * 0.2, foot[2] * 0.55 + tie[2] * 0.45];
    leaves.push(blade(mid, [mid[0] + Math.cos(a) * 0.42, mid[1] - 0.34, mid[2] + Math.sin(a) * 0.42], 0.1, 0.02, [-Math.sin(a), 0, Math.cos(a)], scaleRgb(STRAW, 0.95), scaleRgb(STRAW, 0.6)));
    leaves.push(blade(tip, [tip[0] * 1.5, tip[1] - 0.3, tip[2] * 1.5], 0.08, 0.02, [-Math.sin(a), 0, Math.cos(a)], scaleRgb(STRAW, 1.05), scaleRgb(STRAW, 0.7)));
  }
  for (const y of [0.56, 0.66]) stalks.push(tint(tileUv(new THREE.TorusGeometry(R * 0.2, 0.03, 5, 12).rotateX(Math.PI / 2), 1, 1), HIDE).translate(0, H * y, 0)); // the binding
  stalks.push(tint(tileUv(new THREE.ConeGeometry(R * 0.6, H * 0.6, 9, 1, true), 2, 2), scaleRgb(STRAW, 0.5)).translate(0, H * 0.3, 0)); // the dark of its heart, seen between the stalks
  for (let i = 0; i < 4; i++) { // the ears left for him at its foot
    const a = rnd(p.seed, i + 100) * 6.28;
    stalks.push(ball(0.09, Math.cos(a) * R * 0.95, 0.07, Math.sin(a) * R * 0.95, [0.95, 0.72, 0.22], [1, 0.75, 2.2], 1).rotateY(a * 0.3));
  }
  return [{ mat: 'wood', geo: fuse(stalks) }, { mat: 'cloth', geo: fuse(leaves) }];
}

/** A den in the red rock: slabs fallen together, the black mouths of the holes under them, a rattler coiled on the warmest stone and a skin left in a cleft. */
export function yigDen(p: Prop): Piece[] {
  const [W, D, H] = [p.w, p.d, p.h];
  const c = p.set?.tint ? mixRgb(RED_ROCK, p.set.tint, 0.5) : RED_ROCK;
  const rock: THREE.BufferGeometry[] = [];
  const spots: readonly (readonly [number, number, number, number, number])[] = [[-0.5, -0.2, 0.62, 0.9, 0.5], [0.42, -0.3, 0.7, 1.0, 0.62], [0, 0.35, 0.6, 0.62, 0.46], [-0.72, 0.42, 0.4, 0.44, 0.34], [0.74, 0.4, 0.42, 0.5, 0.36], [0.05, -0.55, 0.5, 0.7, 0.4]];
  for (const [i, [u, v, r, h, flat]] of spots.entries()) rock.push(stoneLump(W * r, u * (W - W * r * 0.8), H * h * 0.42, v * (D - D * 0.4), scaleRgb(c, 0.8 + rnd(p.seed, i) * 0.35), p.seed + i, 0.16, [1, (H * h) / (W * r) * 0.5, (D / W) * (0.75 + flat * 0.4)]));
  rock.push(tint(tileUv(new THREE.BoxGeometry(W * 1.5, H * 0.16, D * 1.1).rotateZ(0.12).rotateY(0.3), 2, 1), scaleRgb(c, 1.1)).translate(-W * 0.1, H * 0.84, -D * 0.1)); // the cap slab, tilted
  const holes: THREE.BufferGeometry[] = [];
  for (const [i, [x, y]] of ([[-0.34, 0.2], [0.3, 0.16], [0.02, 0.3]] as const).entries()) holes.push(ball(W * (0.13 + i * 0.02), x * W, y * H + 0.08, D * 0.86, DARK, [1.2, 0.8, 0.5], 1));
  const snake: V3[] = [];
  for (let j = 0; j <= 30; j++) {
    const th = (j / 30) * 5 * Math.PI;
    const R = 0.42 - 0.32 * (j / 30);
    snake.push([-W * 0.1 + Math.cos(th) * R, H * 0.93 + 0.06 + 0.16 * (j / 30), -D * 0.1 + Math.sin(th) * R]);
  }
  const body = sweep(snake, (t) => 0.035 + 0.03 * Math.sin(Math.min(1, t * 6) * 1.57) - 0.02 * t, { sides: 6, tall: 0.8, colour: hide([0.62, 0.52, 0.36]), tile: 1 });
  const skin = blade([W * 0.5, H * 0.5, D * 0.7], [W * 0.86, 0.05, D * 0.98], 0.08, 0.05, [0.4, 0, -1], [0.86, 0.82, 0.68]);
  return [{ mat: 'rock', geo: fuse([...rock, body]) }, { mat: 'trim', geo: fuse(holes) }, { mat: 'cloth', geo: skin }];
}

void box;

const AMBER: readonly Rgb[] = [[0.98, 0.56, 0.13], [0.84, 0.37, 0.06], [0.3, 0.11, 0.03]]; // an iris from its slit outward (the roof's blue takes the red out of it: laid on yellow, it turned it green)
const TO = (Math.PI / 180) * 84; // how far round the ball is seen

/** The eye of a serpent: an amber iris rayed from its slit, its rim dark, the lid's shade over the top of it. `x` and `y` are where a point of the ball stands off its axis, in its radii. */
function irisAt(x: number, y: number): Rgb {
  const out = Math.hypot(x, y);
  const slit = 0.13 * Math.sqrt(Math.max(0, 1 - (y / 0.66) ** 2));
  if (Math.abs(x) < slit) return [0.014, 0.01, 0.01];
  const shade = 1 - 0.55 * Math.min(1, Math.max(0, (y - 0.12) / 0.5));
  if (out > 0.76) return scaleRgb([0.13, 0.085, 0.05], shade);
  const t = out / 0.76;
  const ray = 0.8 + 0.34 * rnd(7, Math.round(Math.atan2(y, x) * 9));
  const c = t < 0.55 ? mixRgb(AMBER[0]!, AMBER[1]!, t / 0.55) : mixRgb(AMBER[1]!, AMBER[2]!, (t - 0.55) / 0.45);
  return scaleRgb(c, shade * ray * (Math.abs(x) < slit + 0.05 ? 0.66 : 1));
}

/** One of the two eyes of the coil at its gate: a ball in an orbit of scales, a brow laid slantwise over it (`v` 1: the other side's). */
export function yigEye(p: Prop): Piece[] {
  const k = p.h / 2.5;
  const side = p.set?.v ? -1 : 1;
  const base = stone(p, 1);
  const [R, cy, cz] = [0.76 * k, 1.28 * k, 0.66 * k];
  // the ball, drawn as far round as it is seen
  const N = 40;
  const spread = (i: number): number => { // (finer toward the slit)
    const t = (i / N) * 2 - 1;
    return Math.sign(t) * Math.abs(t) ** 1.45 * TO;
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const dir = (i: number, j: number): V3 => {
    const [a, b] = [spread(i), ((j / N) * 2 - 1) * TO];
    return [Math.sin(a), Math.sin(b) * Math.cos(a), Math.cos(a) * Math.cos(b)];
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const [a, b, c, d] = [dir(i, j), dir(i + 1, j), dir(i + 1, j + 1), dir(i, j + 1)];
    const hue = irisAt((a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
    for (const q of [a, b, c, a, c, d]) {
      pos.push(q[0] * R, cy + q[1] * R, cz + q[2] * R);
      nor.push(...q);
      col.push(...hue);
    }
  }
  const eye = new THREE.BufferGeometry();
  eye.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  eye.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  eye.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 2 ? [] : [pos[i]!])), 2));
  eye.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // the orbit: the coil's own scales, in rows, each with its lower edge in the shade of the next
  const [rows, round] = [13, 22];
  const scales = new THREE.SphereGeometry(1, round, rows).scale(1.42 * k, 1.2 * k, 1.3 * k).toNonIndexed();
  const under = tint(tileUv(new THREE.SphereGeometry(0.97, 14, 10).scale(1.42 * k, 1.2 * k, 1.3 * k), 4, 3), scaleRgb(base, 0.3)).translate(0, 1.16 * k, -0.28 * k); // (the dark between them)
  const at = scales.getAttribute('position');
  for (let i = 0; i < at.count; i += 6) {
    const lift = 1 + 0.06 * rnd(p.seed, i);
    for (let q = i; q < i + 6 && q < at.count; q++) at.setXYZ(q, at.getX(q) * lift, at.getY(q) * lift, at.getZ(q) * lift);
  }
  scales.computeVertexNormals();
  const skin = tint(tileUv(scales, 4, 3), base);
  const paint = skin.getAttribute('color');
  for (let i = 0; i < paint.count; i++) {
    const own = 0.62 + 0.5 * rnd(p.seed + 3, Math.floor(i / 6));
    const c = scaleRgb(base, own * (i % 6 === 2 || i % 6 === 4 || i % 6 === 5 ? 0.66 : 1));
    paint.setXYZ(i, c[0], c[1], c[2]);
  }
  skin.translate(0, 1.16 * k, -0.28 * k);
  // the lids, over the ball's edge: the brow's heavy, and lower toward the jaw
  const lid = (from: number, to: number, slant: number, thick: number, dark: number): THREE.BufferGeometry => {
    const pts = curve(Array.from({ length: 7 }, (_, i): V3 => {
      const a = from + ((to - from) * i) / 6;
      return [Math.cos(a) * 0.98 * k, cy + Math.sin(a) * 0.72 * k - side * slant * Math.cos(a) * k, cz + (0.16 + 0.34 * Math.abs(Math.sin(a))) * k];
    }), 18);
    return sweep(pts, (t) => (0.07 + thick * Math.sin(Math.PI * t) ** 0.7) * k, { sides: 8, wide: 1.25, tall: 0.9, colour: (_t, a, ring) => scaleRgb(base, dark * (ring % 2 ? 0.8 : 1.08) * (Math.abs(a) > 2 ? 0.5 : 1)), tile: 1.2 });
  };
  return [
    { mat: 'stone', geo: fuse([under, skin, lid(0.02, Math.PI - 0.02, 0.2, 0.2, 1.1), lid(-0.1, -Math.PI + 0.1, 0.05, 0.1, 0.84)]) },
    { mat: 'wax', geo: eye },
  ];
}
