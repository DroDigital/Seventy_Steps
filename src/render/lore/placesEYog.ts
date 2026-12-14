/**
 * The Gate's own pieces (2026-12-12; world/places/yog.ts stands them, data/lore/kitsPlacesE.ts sizes them). "Only a congeries of iridescent
 * globes, yet stupendous in its malign suggestiveness" (The Horror in the Museum); "Yog-Sothoth is the gate. Yog-Sothoth is the key and guardian
 * of the gate. Past, present, future, all are one in Yog-Sothoth" (The Dunwich Horror); the "huge silver key" of Through the Gates of the Silver
 * Key, "covered with cryptic arabesques". So: the congeries itself, a great globe and a score and more of lesser ones heaped about it, each
 * group of them wheeling about the one middle on an axis of its own; the three rings of what was, is and will be, turning through one another;
 * a lone globe let go into the air, bobbing; the key, stood in the table-like rock as in a lock, turning. All the globes are drawn self-lit in
 * the pale bands of an oil film (render/lore/placesEKit.ts `orb`), so the Gate is the brightest thing in the dark. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tileUv, tint } from '../meshKit';
import { moving } from '../motion';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { hoop, merged, orb, rnd, sheen, sweep } from './placesEKit';

type V3 = readonly [number, number, number];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** A lone globe of the congeries let go, `p.w` its radius: v 0 one globe, 1 three or four fused. It turns on a tilted axis and bobs. */
export function yogGlobe(p: Prop): Piece[] {
  const r = p.w;
  const c: V3 = [0, r, 0];
  const parts = [orb(r, c, p.seed, 0.92, 0.46, 3)];
  if ((p.set?.v ?? 0) === 1) {
    for (let i = 0; i < 4; i++) {
      const th = rnd(p.seed, i) * Math.PI * 2;
      const ph = (rnd(p.seed, i + 9) - 0.4) * 1.6;
      const k = 0.36 + rnd(p.seed, i + 20) * 0.3;
      const d = r * (0.95 + k * 0.5);
      parts.push(orb(r * k, [c[0] + Math.cos(th) * Math.cos(ph) * d, c[1] + Math.sin(ph) * d, c[2] + Math.sin(th) * Math.cos(ph) * d], p.seed + i * 3.1, 0.88, 0.5, 2));
    }
  }
  const axis = norm([rnd(p.seed, 31) - 0.5, 1, rnd(p.seed, 32) - 0.5]);
  const geo = moving(merged(parts), { pivot: c, axis, spin: (rnd(p.seed, 33) < 0.5 ? -1 : 1) * (0.06 + rnd(p.seed, 34) * 0.08), bob: 0.25 + r * 0.12, bobRate: 0.3 + rnd(p.seed, 35) * 0.25, phase: rnd(p.seed, 36) * 6.28 });
  const out: Piece[] = [{ mat: 'glow', geo }];
  if (p.set?.lit) out.push({ mat: 'glow', light: p.set.lit, at: c, halo: r * 2.6, haloGain: 0.42 });
  return out;
}

/**
 * The congeries: one great globe and twenty-nine lesser heaped about it, in four groups that wheel about its middle, each on its own axis
 * at its own pace, and a few let go at the rim that bob as they go. `p.w` the heap's half breadth, `p.h` its height (its middle at half).
 */
export function yogCongeries(p: Prop): Piece[] {
  const C: V3 = [0, p.h * 0.5, 0];
  const big = p.w * 0.4;
  const groups: THREE.BufferGeometry[][] = [[orb(big, C, p.seed, 0.95, 0.42, 4)], [], [], []];
  const N = 29;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const ph = Math.acos(1 - 2 * t); // (spread over a sphere by the golden angle)
    const th = i * 2.399963 + rnd(p.seed, i) * 0.5;
    const r = big * (0.18 + 0.32 * rnd(p.seed, i + 40) ** 1.4);
    const d = big + r * (0.35 + 0.9 * rnd(p.seed, i + 80)) + (i % 5 === 0 ? big * 0.25 : 0);
    const dir: V3 = [Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.92, Math.sin(ph) * Math.sin(th)];
    groups[i % 4]!.push(orb(r, [C[0] + dir[0] * d, C[1] + dir[1] * d, C[2] + dir[2] * d], p.seed + i * 1.7, 0.86 + 0.1 * rnd(p.seed, i + 120), 0.4 + 0.15 * rnd(p.seed, i + 160), r > 1.2 ? 3 : 2));
  }
  const moves = [
    { axis: [0, 1, 0] as V3, spin: 0.035 },
    { axis: norm([0.5, 1, 0.2]), spin: -0.06 },
    { axis: norm([-0.6, 0.8, 0.4]), spin: 0.085 },
    { axis: norm([0.25, 0.35, 1]), spin: -0.045 },
  ];
  const out: Piece[] = groups.map((g, i) => ({ mat: 'glow' as const, geo: moving(merged(g), { pivot: C, axis: moves[i]!.axis, spin: moves[i]!.spin, bob: i === 0 ? 0.35 : 0.2 + i * 0.12, bobRate: 0.22 + i * 0.07, phase: i * 1.9 }) }));
  // the light of it: a wide halo that the mist does not put out, and a smaller one under, toward the floor of no colour
  out.push({ mat: 'glow', light: 'sigil', at: C, halo: p.w * 1.25, haloGain: 0.5 }, { mat: 'glow', light: 'sigil', at: [0, C[1] - big * 1.6, 0], halo: p.w * 0.6, haloGain: 0.35 });
  return out;
}

/**
 * The three rings of the Gate about one middle (what was, is and will be): each a ring of film with knots of light on it, turning on its
 * own axis through the middle at its own pace, so they pass through one another's places and never meet. `p.w` the outer ring's radius.
 */
export function yogRings(p: Prop): Piece[] {
  const C: V3 = [0, p.h * 0.5, 0];
  const out: Piece[] = [];
  const specs = [
    { r: p.w, tilt: (g: THREE.BufferGeometry) => g, axis: [0, 1, 0] as V3, spin: 0.07, seed: 0.1 },
    { r: p.w * 0.9, tilt: (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2), axis: [1, 0, 0] as V3, spin: -0.052, seed: 0.45 },
    { r: p.w * 0.82, tilt: (g: THREE.BufferGeometry) => g.rotateY(Math.PI / 4).rotateZ(Math.PI / 3), axis: norm([0.7, 0.2, 0.7]), spin: 0.09, seed: 0.8 },
  ];
  for (const [i, s] of specs.entries()) {
    const tube = 0.22 + s.r * 0.022;
    const parts = [hoop(s.r, tube, (a) => sheen(s.seed + a / (Math.PI * 2) * 2, 0.9 + 0.1 * Math.sin(a * 9), 0.42), 128, 10)];
    for (let k = 0; k < 7; k++) { // knots of light along it, unevenly
      const a = (k / 7) * Math.PI * 2 + rnd(p.seed + i, k) * 0.6;
      parts.push(orb(tube * (2.2 + rnd(p.seed + i, k + 10) * 2.4), [Math.cos(a) * s.r, Math.sin(a) * s.r, 0], p.seed + k + i * 7, 0.95, 0.45, 2));
    }
    const g = s.tilt(merged(parts)).translate(C[0], C[1], C[2]);
    out.push({ mat: 'glow', geo: moving(g, { pivot: C, axis: s.axis, spin: s.spin, phase: i * 2.1 }) });
  }
  return out;
}

/**
 * The silver key, stood upright with its bit sunk in the table-like rock as in a lock, turning: a bow of three rings knotted, a collar, a
 * long shaft wound with arabesques, the bit's wards, all of silver gone grey; a thread of pale light in the arabesques. `p.h` its whole
 * length (its bit's foot at the ground, under the rock that hides it), `p.w` the bow's half breadth.
 */
export function yogKey(p: Prop): Piece[] {
  const L = p.h;
  const SILVER: Rgb = p.set?.tint ?? [0.7, 0.72, 0.78];
  const DULL: Rgb = [SILVER[0] * 0.62, SILVER[1] * 0.62, SILVER[2] * 0.66];
  const bowR = p.w * 0.62;
  const bowY = L - bowR * 1.05;
  const shaftR = L * 0.022;
  const cyl = (r0: number, r1: number, h: number, y: number, c: Rgb, seg = 16): THREE.BufferGeometry => tint(tileUv(new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, y + h / 2, 0), r0 * 6, h), c);
  const metal: THREE.BufferGeometry[] = [
    cyl(shaftR, shaftR, bowY - bowR * 0.9, 0, SILVER),
    cyl(shaftR * 1.9, shaftR * 1.9, L * 0.03, bowY - bowR * 1.25, DULL), // the collar under the bow
    cyl(shaftR * 1.5, shaftR * 1.5, L * 0.02, bowY - bowR * 1.05, SILVER),
    cyl(shaftR * 1.5, shaftR * 1.5, L * 0.02, L * 0.32, DULL), // the shoulder over the bit
  ];
  // the bow: one great ring and two lesser knotted through it, upright, facing the way
  const ring = (R: number, t: number, x: number, y: number, turn: number): THREE.BufferGeometry => tint(tileUv(new THREE.TorusGeometry(R, t, 10, 40).rotateY(turn).translate(x, y, 0), R * 6, t * 4), SILVER);
  metal.push(ring(bowR, shaftR * 1.2, 0, bowY, 0), ring(bowR * 0.5, shaftR * 0.9, -bowR * 0.62, bowY + bowR * 0.25, Math.PI / 2), ring(bowR * 0.5, shaftR * 0.9, bowR * 0.62, bowY + bowR * 0.25, Math.PI / 2));
  metal.push(tint(tileUv(new THREE.OctahedronGeometry(bowR * 0.28, 0).translate(0, bowY, 0), 1, 1), DULL)); // a stone at the bow's heart
  // the bit: wards cut in steps, on one side of the shaft's foot (the lowest of it is hidden in the rock)
  for (const [i, [w, h]] of ([[0.9, 0.5], [0.65, 0.35], [1.1, 0.4], [0.55, 0.45]] as const).entries()) {
    const y = L * 0.08 + i * L * 0.055;
    metal.push(tint(tileUv(new THREE.BoxGeometry(shaftR * 4 * w, L * 0.05 * h + L * 0.02, shaftR * 1.6).translate(shaftR * (1 + 2 * w), y, 0), 1, 1), i % 2 ? DULL : SILVER));
  }
  // the arabesques: a pair of threads wound round the shaft, the other way each, and a thread of light between them
  const wind = (dir: number, r: number, turns: number, lo: number, hi: number): [number, number, number][] => Array.from({ length: 90 }, (_, k) => { const t = k / 89; const a = dir * t * turns * Math.PI * 2; return [Math.cos(a) * r, lo + (hi - lo) * t, Math.sin(a) * r]; });
  const [lo, hi] = [L * 0.36, bowY - bowR * 1.3];
  const trim = [sweep(wind(1, shaftR * 1.12, 7, lo, hi), () => shaftR * 0.22, 5, () => DULL), sweep(wind(-1, shaftR * 1.12, 7, lo, hi), () => shaftR * 0.22, 5, () => DULL)];
  const light = [sweep(wind(1, shaftR * 1.05, 3.5, lo + 0.2, hi - 0.2), () => shaftR * 0.12, 4, (t) => sheen(0.6 + t, 0.8, 0.3))];
  const move = { pivot: [0, 0, 0] as V3, spin: 0.11, bob: 0.0 };
  return [
    { mat: 'metal', geo: moving(merged(metal), move) },
    { mat: 'trim', geo: moving(merged(trim), move) },
    { mat: 'glow', geo: moving(merged(light), move) },
  ];
}
