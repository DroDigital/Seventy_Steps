/**
 * The Gardner place's own pieces ("The Colour Out of Space"; 2026-12-12; world/places/colour.ts stands them). The orchard's trees as the tale
 * has them on the last night: "grey and brittle", and "the boughs surely moved, and there was no wind", "twitching morbidly and spasmodically,
 * clawing in convulsive and epileptic madness at the moonlit clouds", "all straining skyward", each "tipped with a tongue of foul flame"
 * like "the fire of St. Elmo": the trunk and limbs stand, every bough at a limb's end is a body of its own that twitches (render/motion.ts),
 * and its tips burn in the Colour. And the well: its frame, rope and pail (the men "hauled up pail after pail"), and out of its mouth the
 * "shaft of phosphorescence" that "was no longer shining out, it was pouring out", flowing "directly into the sky". Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { Prop } from '../../world/props';
import { tint } from '../meshKit';
import { tongues, type Wick } from '../fireSpot';
import type { Move } from '../motion';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { lump, roots, stem } from '../propKit';
import type { Piece } from '../propShapes';
import { ball, bx, drum, live, rnd, rod, set, still } from './placesAKit';

const ASH: Rgb = [0.56, 0.55, 0.58];
/** The Colour: "it was only by analogy that they called it colour at all". The game's own is a magenta toward violet. */
const COLOUR: Rgb = [0.95, 0.32, 0.8];
const DEEP: Rgb = [0.5, 0.16, 0.78];
const PALE: Rgb = [0.86, 0.72, 1];

/** Tongues of the Colour's fire from `feet`, `size` times a torch's: hundreds of them, so they light nothing (`power`); what they tip carries them with it (`swings`). */
function foulFlames(feet: readonly Wick[], size: number, glow: { halo: number; haloGain: number }, swings?: Move): Piece {
  const mean = (k: 0 | 1 | 2): number => feet.reduce((sum, f) => sum + f[k], 0) / feet.length;
  return { mat: 'glow', ...tongues('lamp', feet, size, [mean(0), mean(1) + 0.2 * size, mean(2)]), hue: 'magenta', power: 0, ...glow, ...(swings && { swings }) };
}

const along = (a: readonly number[], yaw: number, pitch: number, len: number): [number, number, number] => [a[0]! + Math.sin(yaw) * Math.sin(pitch) * len, a[1]! + Math.cos(pitch) * len, a[2]! + Math.cos(yaw) * Math.sin(pitch) * len];

/** A dead tree of the orchard: grey, brittle, its boughs twitching with no wind and tipped with the Colour's fire. */
export function colTree(p: Prop): Piece[] {
  const h = p.h;
  const seed = p.seed * 3.17 + (p.set?.v ?? 0) * 101.3;
  const R = (i: number): number => rnd(seed, i);
  const tone: Rgb = p.set?.tint ?? ASH;
  const [bark, pale] = [scaleRgb(tone, 0.86), scaleRgb(tone, 1.14)];
  const r0 = Math.max(0.2, h * 0.04);
  const wood: THREE.BufferGeometry[] = [];
  const fork = h * (0.34 + 0.1 * R(1));
  const lean = [(R(2) - 0.5) * h * 0.12, (R(3) - 0.5) * h * 0.12] as const;
  const [p0, p1, p2] = [[0, -0.25, 0], [lean[0] * 0.2, fork * 0.5, lean[1] * 0.55], [lean[0], fork, lean[1]]] as const;
  wood.push(stem(p0, p1, r0 * 1.2, r0 * 0.86, 7, bark), stem(p1, p2, r0 * 0.86, r0 * 0.7, 7, bark), ball(r0 * 0.88, p1[0], p1[1], p1[2], bark, 1, 1, 1, 7), ball(r0 * 0.78, p2[0], p2[1], p2[2], bark, 1, 0.9, 1, 7));
  wood.push(...roots(r0, 5, r0 * 2.4, bark, createRng(Math.floor(seed * 7) + 3)));
  // a wound where a limb is gone: paler wood, a knot
  wood.push(ball(r0 * 0.36, p1[0] + r0 * 0.7 * Math.sin(R(5) * 6), p1[1] + 0.2, p1[2] + r0 * 0.7 * Math.cos(R(5) * 6), pale, 1, 1.2, 1, 6));
  const out: Piece[] = [];
  const n = 4 + Math.floor(R(4) * 3);
  const bough = (from: readonly number[], yaw: number, reach: number, k: number): void => {
    // the bough: fingers of twig clawing up from the limb's end, each crooked once, a tongue of the Colour at every tip
    const twigs: THREE.BufferGeometry[] = [];
    const tips: Wick[] = [];
    const fingers = 3 + Math.floor(R(k * 13 + 7) * 2.99);
    for (let f = 0; f < fingers; f++) {
      const fy = yaw + (f - (fingers - 1) / 2) * 0.62 + (R(k * 17 + f) - 0.5) * 0.4;
      const fp = 0.16 + 0.5 * R(k * 19 + f);
      const len = reach * (0.55 + 0.6 * R(k * 23 + f));
      const knee = along(from, fy, fp + 0.3, len * 0.5);
      const tip = along(knee, fy + (R(k * 29 + f) - 0.5) * 0.9, Math.max(0.04, fp - 0.28), len * 0.6);
      twigs.push(stem(from, knee, r0 * 0.2, r0 * 0.12, 4, pale), stem(knee, tip, r0 * 0.12, r0 * 0.05, 4, pale));
      if (R(k * 31 + f) < 0.6) { // a spur off the knee
        const spur = along(knee, fy + (R(k * 37 + f) < 0.5 ? 1.1 : -1.1), 0.5, len * 0.3);
        twigs.push(stem(knee, spur, r0 * 0.09, r0 * 0.04, 4, pale));
        tips.push([spur[0], spur[1] - 0.01, spur[2], 0.55 + 0.25 * R(k * 41 + f)]);
      }
      tips.push([tip[0], tip[1] - 0.01, tip[2], 0.8 + 0.4 * R(k * 43 + f)]);
    }
    const quick = R(k * 53 + 1) < 0.5; // half of them tremble, half heave
    const m = { pivot: [from[0]!, from[1]!, from[2]!] as const, axis: [Math.cos(yaw), 0, -Math.sin(yaw)] as const, swing: quick ? 0.03 + 0.03 * R(k * 59) : 0.07 + 0.07 * R(k * 61), rate: quick ? 3.2 + 2 * R(k * 67) : 0.8 + 0.8 * R(k * 71), phase: R(k * 73) * 6.283 };
    out.push({ mat: 'wood', geo: live(twigs, m) }, foulFlames(tips, h * 0.15, { halo: h * 0.14, haloGain: 0.3 }, m));
  };
  for (let k = 0; k < n; k++) {
    const yaw = (k / n) * Math.PI * 2 + (R(k * 3 + 11) - 0.5) * 0.7;
    const t = k % 3 === 2 ? 0.55 + 0.25 * R(k + 80) : 1; // most from the fork, one in three from lower on the trunk
    const from = [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t, p1[2] + (p2[2] - p1[2]) * t];
    const elbow = along(from, yaw, 0.95 + 0.3 * R(k + 90), h * (0.16 + 0.1 * R(k + 100)));
    const wrist = along(elbow, yaw + (R(k + 110) - 0.5) * 0.5, 0.32 + 0.3 * R(k + 120), h * (0.15 + 0.08 * R(k + 130))); // straining skyward
    wood.push(stem(from, elbow, r0 * 0.5, r0 * 0.36, 6, bark), stem(elbow, wrist, r0 * 0.36, r0 * 0.22, 5, bark), ball(r0 * 0.38, elbow[0], elbow[1], elbow[2], bark, 1, 1, 1, 6));
    bough(wrist, yaw, h * 0.2, k + 1);
  }
  // the leader: what is left of the trunk above the fork, broken short, and its own claw
  const top = along(p2, R(140) * 6.283, 0.12, h * 0.2);
  wood.push(stem(p2, top, r0 * 0.6, r0 * 0.3, 6, bark));
  bough(top, R(141) * 6.283, h * 0.2, 9);
  out.unshift({ mat: 'wood', geo: still(wood) });
  if ((p.set?.scale ?? 1) >= 1.3) out.push({ mat: 'glow', light: 'sigil', at: [lean[0], h * 0.82, lean[1]], hue: 'magenta', haloGain: 0 }); // the great ones light the dust about them (the flames are what is seen to burn: its own glow was a violet dot by the trunk)
  return out;
}

/** The well's frame, rope and pail, and the shaft of the Colour pouring up out of its mouth into the sky. All within the well's own curb. */
export function colShaft(p: Prop): Piece[] {
  const h = p.h;
  const W: Rgb = [0.5, 0.49, 0.51];
  const [wood, iron]: THREE.BufferGeometry[][] = [[], []];
  const [px, beam, ridge] = [2.56, 3.3, 4.3];
  for (const e of [-1, 1]) {
    wood.push(set(bx(0.26, ridge + 0.2, 0.26, 0, (ridge + 0.2) / 2 - 0.1, 0, scaleRgb(W, e > 0 ? 1 : 0.9)), e * px, 0, 0, 0, 0, -e * 0.025));
    wood.push(rod([e * px, 1.5, 0], [e * (px - 1.25), beam, 0], 0.07, scaleRgb(W, 0.8), 4)); // a brace up to the roller
    wood.push(bx(0.5, 0.12, 0.5, e * px, 0.96, 0, scaleRgb(W, 0.75))); // its shoe on the curb
  }
  wood.push(set(drum(0.14, 0.14, px * 2 + 0.5, 8, -px - 0.25, scaleRgb(W, 1.05)), 0, beam, 0, 0, 0, -Math.PI / 2)); // the roller, across
  wood.push(bx(px * 2 + 0.7, 0.14, 0.14, 0, ridge, 0, scaleRgb(W, 0.9))); // the ridge of its little roof
  // the roof: boards down either side of the ridge, most of one side gone
  for (const [side, boards] of [[1, [0, 1, 2, 3, 4, 5, 6]], [-1, [0, 3, 6]]] as const) for (const i of boards) {
    const x = -px + 0.35 + i * ((px * 2 - 0.7) / 6);
    const len = 1.2 - (side < 0 ? 0.3 * rnd(i, 3) : 0.12 * rnd(i, 5));
    wood.push(set(bx(0.72, 0.035, len, 0, 0, len / 2, scaleRgb(W, 0.78 + 0.25 * rnd(i, side + 2))), x, ridge + 0.05, 0, side > 0 ? 0.72 : Math.PI - 0.72, 0, 0));
  }
  // the crank at one end, iron gone to scale
  const I: Rgb = [0.3, 0.29, 0.31];
  iron.push(rod([px + 0.25, beam, 0], [px + 0.5, beam, 0], 0.03, I, 5), rod([px + 0.5, beam, 0], [px + 0.5, beam - 0.42, 0.1], 0.03, I, 5), rod([px + 0.5, beam - 0.42, 0.1], [px + 0.78, beam - 0.42, 0.1], 0.035, I, 5));
  for (const x of [-0.5, 0, 0.5]) iron.push(set(drum(0.16, 0.16, 0.05, 8, -0.025, I), x * 0.5, beam, 0, 0, 0, Math.PI / 2)); // the rope's turns held by hoops
  // the rope and the pail, swinging a little over the mouth with nothing to swing them
  const R: Rgb = [0.46, 0.44, 0.4];
  const m = { pivot: [0, beam, 0] as const, axis: [0.3, 0, 1] as const, swing: 0.085, rate: 0.9, phase: 1.3 };
  const pail = [
    rod([0, beam - 0.1, 0], [0, 2.02, 0], 0.022, R, 4),
    drum(0.2, 0.26, 0.4, 9, 1.5, scaleRgb(W, 0.85)),
    drum(0.27, 0.27, 0.035, 9, 1.84, I), drum(0.215, 0.215, 0.035, 9, 1.56, I),
    rod([-0.26, 1.88, 0], [0, 2.04, 0], 0.014, I, 4), rod([0.26, 1.88, 0], [0, 2.04, 0], 0.014, I, 4),
  ];
  // the shaft: a sheath of the Colour from the water's mouth, wide where it pours out and drawn to nothing far overhead
  const rows = 60;
  const sheath = new THREE.CylinderGeometry(1, 1, 1, 14, rows, true);
  const pos = sheath.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5; // 0 at the mouth, 1 at the top
    const y = 0.04 + (h - 0.04) * t * t; // from the well's own floor (it stands on it); rows close together low down, where it is seen from near
    const a = Math.atan2(pos.getX(i), pos.getZ(i));
    const r = (0.9 * Math.exp(-y / 2) + 1.1 * (1 - t) + 0.15) * (1 + 0.16 * Math.sin(a * 3 + y * 1.7) * (1 - t)); // broad enough to be seen over the dam from the road
    pos.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
    const band = 0.5 + 0.5 * Math.sin(a * 2 + y * 0.55 + 2.2 * Math.sin(y * 0.23));
    const vein = Math.pow(0.5 + 0.5 * Math.sin(a * 5 - y * 1.3), 6);
    const c = mixRgb(mixRgb(DEEP, COLOUR, band), PALE, vein * 0.7);
    col.set(scaleRgb(c, 0.75 + 0.5 * (1 - t)), i * 3);
  }
  sheath.setAttribute('color', new THREE.BufferAttribute(col, 3));
  sheath.computeVertexNormals();
  // and its heart: a thread of it, bright, turning
  const core = tint(new THREE.CylinderGeometry(0.1, 0.38, h * 0.95, 7, 10, true).translate(0, 0.4 + h * 0.475, 0), PALE);
  // the glow lying in the mouth
  const mouth = tint(new THREE.CircleGeometry(2.2, 14).rotateX(-Math.PI / 2).translate(0, 0.42, 0), scaleRgb(COLOUR, 0.85));
  return [
    { mat: 'wood', geo: still(wood) },
    { mat: 'metal', geo: still(iron) },
    { mat: 'wood', geo: live(pail, m) },
    { mat: 'liquid', geo: live([sheath], { pivot: [0, 0, 0], spin: 0.22 }) },
    { mat: 'glow', geo: live([core], { pivot: [0, 0, 0], spin: -0.7 }) },
    { mat: 'glow', geo: still([mouth]), light: 'sigil', at: [0, 2.2, 0], halo: 1.6, haloGain: 0.7 },
    { mat: 'glow', light: 'sigil', at: [0, 7, 0], halo: 1.2, haloGain: 0.5 },
  ];
}

/**
 * What is left of the stone from the sky in its pit: "brownish" and glossy, gone small, split where the professors' hammer broke it; in
 * the break "a large coloured globule embedded in the substance", "almost impossible to describe", and others smaller, which turn in it.
 */
export function colStone(p: Prop): Piece[] {
  const [w, h] = [p.w, p.h];
  const rng = createRng(p.seed * 17 + 5);
  const BROWN: Rgb = [0.36, 0.28, 0.24];
  const GLOSS: Rgb = [0.5, 0.42, 0.4];
  const halves: THREE.BufferGeometry[] = [];
  for (const e of [-1, 1]) { // two halves fallen apart from the break, their broken faces toward each other
    const g = lump(w * 0.52, h * 2.2, rng, BROWN, GLOSS, 0.4, { rough: 0.3, floor: -0.2, seg: 14, rows: 10 }).translate(0, -h * 1.2, 0); // most of it still in the pit's floor: `h` is what stands out of it
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) if (pos.getX(i) * e < 0) pos.setX(i, pos.getX(i) * 0.12); // the flat of the break
    g.computeVertexNormals();
    halves.push(set(g, e * w * 0.34, 0, 0, 0, e * 0.25, e * 0.18));
  }
  // flakes knocked off it, lying about
  for (let i = 0; i < 6; i++) { const a = i * 1.1 + rng(); halves.push(lump(0.08 + 0.08 * rng(), 0.06, rng, BROWN, GLOSS, 0.5, { rough: 0.5, seg: 6, rows: 4 }).translate(Math.cos(a) * w * 0.95, 0, Math.sin(a) * w * 0.8)); }
  // the globules in the break: one great one and three small, turning slowly where they sit
  const globes = [ball(w * 0.13, 0, h * 0.5, 0, COLOUR, 1, 1.1, 0.9, 12), ball(w * 0.06, 0.05, h * 0.85, 0.12, PALE, 1, 1, 1, 8), ball(w * 0.055, -0.04, h * 0.2, -0.14, DEEP, 1, 1, 1, 8), ball(w * 0.04, 0.02, h * 0.7, -0.2, COLOUR, 1, 1, 1, 8)];
  return [
    { mat: 'rock', geo: still(halves) },
    { mat: 'glow', geo: live(globes, { pivot: [0, h * 0.5, 0], axis: [0.2, 1, 0.1], spin: 0.25 }), light: 'sigil', at: [0, h + 0.3, 0], halo: 0.9, haloGain: 0.55 },
  ];
}

/**
 * "The ridgepoles of house, barn and sheds" in the Colour's fire, as the orchard's boughs were: it runs along a ridge from -w to w, tongue by tongue, high and low. Its own foot (y 0) is
 * the top of the ridge.
 */
export function colRidge(p: Prop): Piece[] {
  const w = p.w;
  const h = Math.max(0.3, p.h);
  const n = Math.max(4, Math.round((w * 2) / 0.3));
  const feet = Array.from({ length: n + 1 }, (_, i): Wick => [-w + (i * w * 2) / n + (i % n && (rnd(p.seed, i) - 0.5) * 0.16), -0.02, (rnd(p.seed, i + 160) - 0.5) * 0.08, 0.45 + 0.75 * rnd(p.seed, i + 40)]);
  return Array.from({ length: Math.ceil(feet.length / 6) }, (_, k) => foulFlames(feet.slice(k * 6, k * 6 + 6), h * 2.8, { halo: 1.4, haloGain: 0.3 })); // (a glow to each stretch of it)
}
