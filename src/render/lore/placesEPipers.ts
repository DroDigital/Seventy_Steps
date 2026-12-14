/**
 * The Piping Dark's own pieces (2026-12-12; world/places/pipers.ts stands them, data/lore/kitsPlacesE.ts sizes them). Lovecraft gives the
 * pipers flutes and drums and nothing else: "the muffled, maddening beating of vile drums and the thin, monotonous whine of accursed flutes"
 * (The Dream-Quest of Unknown Kadath), "a daemoniac flute held in nameless paws" (The Haunter of the Dark), "the amorphous flute-player"
 * (The Festival). So: the flute-player itself, a shapeless heap taller than the tallest of the court's pipes, holding down to the floor a flute
 * of bone longer than a house, its nameless paws stopping the holes, the whole of it swaying as it plays; the vile drums, barrels of dark hide
 * laced with gut, each beaten by a bone arm on a post that rises and falls on the stained head; and more flutes of black stone stood leaning
 * among the court's, open at the top, a cold light in their holes. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tileUv, tint } from '../meshKit';
import { moving } from '../motion';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { curve, mass, merged, rnd, sweep, type P3 } from './placesEKit';

const BONE: Rgb = [0.66, 0.61, 0.5];
const NOTE: Rgb = [0.56, 0.42, 0.78]; // the light in a flute's holes: the pipers' violet, dimmed
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cyl = (r0: number, r1: number, h: number, y: number, c: Rgb, seg = 14): THREE.BufferGeometry => tint(tileUv(new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, y + h / 2, 0), Math.max(r0, r1) * 6, h), c);

/** A point along the segment from a to b at share t. */
const along = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * A flute of bone from `a` (the mouth end) to `b` (the flared foot): its shaft, rings of darker bone, six holes of cold light down its length
 * and the mouth's lip. Returns the bone and the light apart, and where its holes are.
 */
function flute(a: P3, b: P3, r: number, seed: number): { bone: THREE.BufferGeometry; light: THREE.BufferGeometry; holes: P3[] } {
  const path = Array.from({ length: 24 }, (_, i) => along(a, b, i / 23));
  const bone = [sweep(path, (t) => r * (1 + 0.6 * Math.max(0, (t - 0.84) / 0.16) ** 1.6 + 0.12 * Math.max(0, 1 - t / 0.05)), 12, (t, ang) => mix(mix(BONE, [0.36, 0.32, 0.26], 0.25 + 0.2 * Math.sin(t * 30 + seed)), [0.3, 0.27, 0.22], 0.15 + 0.15 * Math.sin(ang * 3)))];
  for (const t of [0.12, 0.3, 0.62, 0.9]) bone.push(sweep([along(a, b, t - 0.008), along(a, b, t + 0.008)], () => r * 1.18, 12, () => [0.34, 0.3, 0.24]));
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const up = Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(dir, up).normalize();
  const top = new THREE.Vector3().crossVectors(side, dir).normalize(); // the face of the flute the holes are on
  const holes: P3[] = [];
  const light: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const t = 0.36 + k * 0.075 + (k > 2 ? 0.05 : 0);
    const c = along(a, b, t);
    const at: P3 = [c[0] + top.x * r * 0.93, c[1] + top.y * r * 0.93, c[2] + top.z * r * 0.93];
    holes.push(at);
    light.push(sweep([at, [at[0] + top.x * r * 0.12, at[1] + top.y * r * 0.12, at[2] + top.z * r * 0.12]], () => r * 0.26, 10, () => mix(NOTE, [0.86, 0.82, 0.96], 0.2)));
  }
  return { bone: merged(bone), light: merged(light), holes };
}

/**
 * The amorphous flute-player: `p.h` tall, `p.w` its girth. A heap of glistening shapeless matter on a broad foot, an upper heave with a
 * puckered mouth where a head would be, a flute of bone held from the mouth down and forward to the floor, and five nameless paws that come
 * out of the heap to stop its holes. All of it sways slowly as one, to and fro, as a player does.
 */
export function pipPlayer(p: Prop): Piece[] {
  const [H, W] = [p.h, p.w];
  const SKIN: Rgb = p.set?.tint ?? [0.22, 0.2, 0.25];
  const shade = (up: number, n: THREE.Vector3): Rgb => mix(mix(SKIN, [0.05, 0.05, 0.07], 0.55), mix(SKIN, [0.5, 0.48, 0.52], 0.3 + 0.2 * Math.max(0, n.y)), 0.5 + 0.5 * up);
  const s = p.seed;
  const body: THREE.BufferGeometry[] = [
    mass(W, H * 0.24, W * 0.88, [0, H * 0.2, 0], s, 0.16, shade),
    mass(W * 0.78, H * 0.22, W * 0.72, [W * 0.06, H * 0.47, -W * 0.08], s + 1, 0.2, shade),
    mass(W * 0.55, H * 0.16, W * 0.5, [-W * 0.04, H * 0.7, 0], s + 2, 0.22, shade),
    mass(W * 0.36, H * 0.1, W * 0.36, [W * 0.02, H * 0.86, W * 0.08], s + 3, 0.25, shade),
  ];
  // the flute: from the mouth, low on the upper heave's front, down and forward to rest on the floor before the player
  const mouth: P3 = [0, H * 0.74, W * 0.5];
  const foot: P3 = [W * 1.9, H * 0.025, W * 1.2]; // (held across it, to its left hand: it does not reach out over what stands before it)
  const r = H * 0.022;
  const fl = flute(mouth, foot, r, s);
  body.push(sweep(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [mouth[0] + Math.cos(a) * r * 2.2, mouth[1] + Math.sin(a) * r * 2.2, mouth[2] - r * 0.6] as const; }), () => r * 0.7, 8, () => mix(SKIN, [0.04, 0.03, 0.05], 0.6))); // the puckered lip about it
  // the nameless paws: out of the heap's sides and front to the holes, each ending in a lump that covers its hole
  for (const [k, hole] of fl.holes.entries()) {
    if (k === 2) continue; // (one hole left open: the note)
    const left = k < 3 ? -1 : 1;
    const from: P3 = [left * W * (0.5 + 0.08 * k), H * (0.42 + 0.05 * k), W * 0.25];
    const path = curve([from, [left * W * 0.9, (from[1] + hole[1]) / 2 + H * 0.05, (from[2] + hole[2]) / 2], hole], 18);
    body.push(sweep(path, (t) => W * (0.17 - t * 0.08), 8, (t) => shade(0.3 - t * 0.4, new THREE.Vector3(0, 1, 0))));
    body.push(mass(W * 0.14, W * 0.1, W * 0.14, hole, s + 10 + k, 0.3, shade, 2));
  }
  const move = { pivot: [0, 0, 0] as const, axis: [1, 0, 0] as const, swing: 0.028, rate: 0.5, phase: rnd(s, 1) * 6 };
  return [
    { mat: 'rock', geo: moving(merged(body), move) },
    { mat: 'bone', geo: moving(fl.bone, move) },
    { mat: 'glow', geo: moving(fl.light, move) },
  ];
}

/**
 * A vile drum: a barrel `p.w` in radius of dark hide stretched over staves, laced top to foot with gut, its head pale and stained; beside it
 * a post of bone and from its fork a beating arm, knobbed with hide, that rises and falls on the head, slowly (the beat a drum's own:
 * `p.seed`). `p.h` the post's height.
 */
export function pipDrum(p: Prop): Piece[] {
  const r = p.w * 0.86;
  const hd = Math.min(p.h * 0.5, r * 1.35);
  const HIDE: Rgb = p.set?.tint ?? [0.3, 0.22, 0.18];
  const wood: THREE.BufferGeometry[] = [];
  const barrel = new THREE.LatheGeometry([[r * 0.86, 0], [r * 0.98, hd * 0.25], [r, hd * 0.5], [r * 0.97, hd * 0.78], [r * 0.9, hd]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  wood.push(tint(tileUv(barrel, r * 6, hd), HIDE));
  wood.push(cyl(r * 0.88, r * 0.88, 0.12, -0.02, [0.18, 0.14, 0.12], 24), cyl(r * 0.93, r * 0.93, 0.14, hd - 0.1, [0.18, 0.14, 0.12], 24)); // the hoops
  const head = new THREE.CircleGeometry(r * 0.9, 24).rotateX(-Math.PI / 2).translate(0, hd + 0.045, 0);
  const headColour = (x: number, z: number): Rgb => mix([0.62, 0.55, 0.44], [0.32, 0.22, 0.18], Math.max(0, 0.6 - Math.hypot(x, z) / r) * 0.9 + 0.15 * Math.sin(x * 3 + z * 2));
  const hc = new Float32Array(head.getAttribute('position').count * 3);
  for (let i = 0; i < hc.length / 3; i++) hc.set(headColour(head.getAttribute('position').getX(i), head.getAttribute('position').getZ(i)), i * 3);
  head.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  wood.push(head);
  // the lacing: gut drawn zigzag from the head's hoop to the foot's
  const trim: THREE.BufferGeometry[] = [];
  const n = 12;
  for (let k = 0; k < n; k++) {
    const [a0, a1] = [(k / n) * Math.PI * 2, ((k + 0.5) / n) * Math.PI * 2];
    trim.push(sweep([[Math.cos(a0) * r * 0.95, hd - 0.05, Math.sin(a0) * r * 0.95], [Math.cos(a1) * r * 1.03, hd * 0.5, Math.sin(a1) * r * 1.03], [Math.cos(a0 + Math.PI / n * 2) * r * 0.89, 0.05, Math.sin(a0 + Math.PI / n * 2) * r * 0.89]], () => 0.025, 4, () => [0.55, 0.5, 0.4]));
  }
  // the post of bone at the drum's side, forked at its top, and the arm: from the fork to the head's middle, a knob of hide at its end;
  // laid level it rests the knob on the head, and it is built raised by its swing, so it rises and falls between
  const px = -(r + 0.22);
  const A = 0.34;
  const knobR = 0.2 + r * 0.06;
  const py = hd + 0.06 + knobR * 0.85;
  const bone: THREE.BufferGeometry[] = [cyl(0.13, 0.09, py + 0.1, 0, BONE).translate(px, 0, 0)];
  for (const z of [-0.12, 0.12]) bone.push(cyl(0.05, 0.04, 0.3, py - 0.05, BONE).translate(px, 0, z));
  bone.push(tint(tileUv(new THREE.SphereGeometry(0.17, 10, 8).translate(px, 0.05, 0), 1, 1), [0.5, 0.46, 0.38]));
  const arm = merged([
    cyl(0.055, 0.045, -px, 0, BONE).rotateZ(-Math.PI / 2).translate(px, py, 0),
    tint(tileUv(new THREE.SphereGeometry(0.05, 6, 5).translate(px, py, 0), 1, 1), BONE),
    tint(tileUv(new THREE.SphereGeometry(knobR, 12, 9).scale(1, 0.85, 1).translate(0, py, 0), 1, 1), [0.4, 0.3, 0.24]),
  ]).translate(-px, -py, 0).rotateZ(A).translate(px, py, 0);
  const pivot: [number, number, number] = [px, py, 0];
  return [
    { mat: 'wood', geo: merged(wood) },
    { mat: 'trim', geo: merged(trim) },
    { mat: 'bone', geo: merged(bone) },
    { mat: 'bone', geo: moving(arm, { pivot, axis: [0, 0, 1], swing: A, rate: 0.75 + rnd(p.seed, 1) * 0.35, phase: rnd(p.seed, 2) * 6.28 }) },
  ];
}

/**
 * A flute of black stone stood leaning among the court's (v: how far it leans, of twenty degrees): `p.h` long, `p.w` its girth, its foot a
 * flared bulb on the floor, its top open (a dark mouth within the rim), six holes of cold light down the side it leans toward.
 */
export function pipFlute(p: Prop): Piece[] {
  const lean = ((p.set?.v ?? 0.5) * 20 * Math.PI) / 180;
  const [L, r] = [p.h / Math.cos(lean), p.w * 0.55];
  const a: P3 = [0, L * Math.cos(lean), L * Math.sin(lean)]; // the top, leaning toward +z
  const b: P3 = [0, -0.3, 0];
  const STONE: Rgb = p.set?.tint ?? [0.17, 0.16, 0.2];
  const path = Array.from({ length: 30 }, (_, i) => along(b, a, i / 29));
  const stone = [sweep(path, (t) => r * (1 + 0.8 * Math.max(0, 1 - t / 0.07) ** 1.5 + 0.1 * Math.max(0, (t - 0.97) / 0.03)), 12, (t, ang) => mix(STONE, [0.3, 0.28, 0.34], 0.2 + 0.2 * Math.sin(t * 40 + ang * 2)))];
  for (const t of [0.08, 0.5, 0.82]) stone.push(sweep([along(b, a, t - 0.006), along(b, a, t + 0.006)], () => r * 1.15, 12, () => mix(STONE, [0, 0, 0], 0.4)));
  const mouth = sweep([along(b, a, 0.985), along(b, a, 1.002)], () => r * 0.8, 12, () => [0.02, 0.02, 0.03]); // the dark within its open top
  const dir = new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize();
  const face = new THREE.Vector3(0, -dir.z, dir.y).normalize().multiplyScalar(-1); // the side it leans toward, out of its shaft
  const light: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const c = along(b, a, 0.3 + k * 0.08);
    const at: P3 = [c[0] + face.x * r * 0.94, c[1] + face.y * r * 0.94, c[2] + face.z * r * 0.94];
    light.push(sweep([at, [at[0] + face.x * r * 0.1, at[1] + face.y * r * 0.1, at[2] + face.z * r * 0.1]], () => r * 0.24, 10, () => NOTE));
  }
  return [{ mat: 'stone', geo: merged([...stone, mouth]) }, { mat: 'glow', geo: merged(light) }];
}
