/**
 * The frames of the waking world's gates (round 104; data/gateFrames.ts says which gate wears which; every one built anew 2026-12-24, docs/PORTALS.md): each a work of the realm it
 * opens onto, as its tale has it, about its own opening (gateOpenings.ts), whole on both faces, from the kit's pieces (gateFrameKit.ts). Its glyphs, eyes and lamps glow in
 * the anomaly hues, and only they: the stone, wood and ice are the near-colourless matter of the world.
 */

import { BufferGeometry, Float32BufferAttribute } from 'three';
import { ANOMALY, BASE, type Rgb } from './palette';
import {
  along, archStones, barky, boulder, carve, circle, dice, menhir, mirrored, mix, moulding, orb, plate, roll, script, shade, SIDES, spiral, stone, studs, thorn, tube, turned, upright,
  type Frame, type Geo, type P, type V3,
} from './gateFrameKit';
import { arch, GATE_OPENING } from './gateOpenings';

const BONE = BASE.bone;
const LIME: Rgb = shade(mix(BASE.bone, BASE.seaGrey, 0.25), 1.15);
const DARK: Rgb = shade(mix(BASE.charcoal, BASE.seaGrey, 0.55), 2.1);
const ICE: Rgb = shade(mix(BASE.bone, [0.62, 0.78, 0.9], 0.6), 1.2);
const GOLD: Rgb = [1.15, 0.86, 0.42];
const IRON: Rgb = [0.42, 0.42, 0.46];
const TIMBER: Rgb = [0.78, 0.66, 0.54];

/** An arch with its jambs, as one line about the opening from the right foot to the left. */
const doorway = (half: number, spring: number, top: number, steps = 9): P[] => [[half, 0], ...arch(half, spring, top, steps), [-half, 0]];
/** The line `out` metres outside another. */
const off = (line: readonly P[], out: number): P[] => {
  const a = along(line);
  return line.map((_, i) => {
    let run = 0;
    for (let k = 1; k <= i; k++) run += Math.hypot(line[k]![0] - line[k - 1]![0], line[k]![1] - line[k - 1]![1]);
    return a.at(run / a.length, out);
  });
};
const both = (make: (s: 1 | -1) => Geo | Geo[]): Geo[] => SIDES.flatMap((s) => make(s));

// ---- letters: each a few strokes in a box one wide and one high ----------------------------------------------------

type Letters = readonly (readonly (readonly P[])[])[];
/** Black letter, as over a college door. */
const LATIN: Letters = [
  [[[0.2, 0], [0.2, 1], [0.8, 0], [0.8, 1]]], [[[0.15, 0], [0.5, 1], [0.85, 0]], [[0.3, 0.4], [0.7, 0.4]]], [[[0.8, 0.85], [0.4, 1], [0.15, 0.5], [0.4, 0], [0.8, 0.15]]],
  [[[0.2, 0], [0.2, 1], [0.7, 0.95], [0.75, 0.6], [0.2, 0.5], [0.8, 0]]], [[[0.5, 0], [0.5, 1]], [[0.15, 1], [0.85, 1]]], [[[0.75, 0], [0.2, 0], [0.2, 1], [0.75, 1]], [[0.2, 0.52], [0.6, 0.52]]], [[[0.5, 0], [0.5, 1]]],
];
/** The curling hieroglyphs of the Great Race. */
const CURLS: Letters = [
  [spiral(0.45, 0.45, 0.42, 1.6), [[0.86, 0.5], [0.95, 0.95]]], [circle(0.5, 0.72, 0.24, -0.4, 4.2, 12), [[0.45, 0.5], [0.3, 0.2], [0.6, 0]]], [[[0.05, 0.1], [0.3, 0.75], [0.55, 0.2], [0.8, 0.85], [0.95, 0.6]]],
  [circle(0.5, 0.5, 0.42, 0.8, 5.6, 16), [[0.35, 0.5], [0.65, 0.5]]], [spiral(0.6, 0.6, 0.36, -1.4, 2), [[0.25, 0.55], [0.1, 0.05], [0.5, 0.1]]],
];
/** R'lyehian: hooks and barbs that no hand made. */
const HOOKS: Letters = [
  [[[0.1, 0.9], [0.5, 0.55], [0.35, 0.05]], [[0.5, 0.55], [0.95, 0.75]]], [circle(0.5, 0.4, 0.36, 0.3, 4.4, 12), [[0.5, 0.75], [0.7, 1.05]]], [[[0.15, 0], [0.4, 0.9], [0.9, 0.95]], [[0.3, 0.5], [0.8, 0.35], [0.9, 0]]],
  [spiral(0.45, 0.5, 0.4, 1.2, 1), [[0.9, 0.1], [0.8, 0.45]]], [[[0.1, 0.3], [0.5, 1], [0.6, 0.35], [0.95, 0.6]], [[0.45, 0.2], [0.65, 0]]],
];

// ---- the frames ----------------------------------------------------------------------------------------------------

/** Miskatonic: the university's own door: a gabled front of old brick and limestone, buttressed and pinnacled, its pointed arch cut in three orders, and in the gable the seal, a book with an eye. */
export function miskatonic(f: Frame): void {
  const BRICK: Rgb = shade(mix(BASE.rust, BASE.bone, 0.35), 1.45);
  const door = doorway(1.62, 3.0, 4.75);
  // the wall, up to its gable
  const wall = plate([[1.95, 0], ...off(door, 0.33).slice(1, -1), [-1.95, 0], [-2.75, 0], [-2.75, 4.35], [0, 7.0], [2.75, 4.35], [2.75, 0]], 0.72, 0, BRICK, { bevel: 0.01 });
  f.add('brick', wall);
  // the arch's orders: a splayed inner one, a roll on little shafts, and the hood over all
  f.add('hewn', moulding(door, [[0, -0.14], [0.1, -0.34], [0.36, -0.42], [0.36, 0.42], [0.1, 0.34], [0, 0.14]], LIME));
  for (const s of SIDES) {
    f.add('hewn', moulding(off(arch(1.62, 3.0, 4.75, 14), 0.24), roll(0, s * 0.42, 0.075, 8), shade(LIME, 1.08)));
    f.add('hewn', moulding(off(arch(1.62, 3.0, 4.75, 14), 0.4), roll(0, s * 0.4, 0.05, 8), shade(LIME, 1.05)));
    for (const x of SIDES) f.add('hewn', turned([[0.16, 0], [0.16, 0.2], [0.11, 0.26], [0.12, 0.34], [0.075, 0.4], [0.075, 2.72], [0.09, 2.76], [0.08, 2.8], [0.15, 2.96], [0.17, 2.98], [0.17, 3.06]], x * 1.88, s * 0.44, shade(LIME, 1.06)));
    const hood: P[] = [[0.02, 0.3], [0.05, 0.56], [0.16, 0.56], [0.24, 0.36], [0.24, 0.3]];
    f.add('hewn', moulding(off([[1.62, 2.75], ...arch(1.62, 3.0, 4.75, 14), [-1.62, 2.75]], 0.46), s > 0 ? hood : mirrored(hood), LIME));
  }
  // the motto, cut in a band about the arch
  const band = moulding(off(arch(1.62, 3.0, 4.75, 14), 0.48), [[0, -0.4], [0.24, -0.4], [0.24, 0.4], [0, 0.4]], shade(LIME, 0.92));
  f.add('hewn', band);
  f.glow(carve([band], script(off(arch(1.62, 3.0, 4.75, 14), 0.48), LATIN, 27, 0.15, 0.045, { s0: 0.03, s1: 0.97, seed: 5 }), 0.022, ANOMALY.purple));
  // the gable's coping, crockets climbing it, and the finial
  const slope: P[] = [[2.95, 4.12], [0, 6.98], [-2.95, 4.12]];
  f.add('hewn', moulding(slope, [[0, -0.46], [0.08, -0.5], [0.2, -0.44], [0.27, 0], [0.2, 0.44], [0.08, 0.5], [0, 0.46]], LIME));
  for (const s of SIDES) for (let k = 0; k < 6; k++) {
    const [x, y] = [s * (2.55 - k * 0.42), 4.76 + k * 0.407];
    f.add('hewn', [boulder(0.1, 0.13, 0.11, x + s * 0.06, y + 0.1, 0, LIME, { seed: 20 + k, detail: 1, rough: 0.2 }), tube([[x, y, 0], [x + s * 0.12, y + 0.16, 0], [x + s * 0.24, y + 0.16, 0], [x + s * 0.24, y + 0.06, 0]], (t) => 0.06 * (1 - t * 0.6), { c: shade(LIME, 1.05), sides: 6, step: 0.06 })]);
  }
  f.add('hewn', turned([[0.2, 7.0], [0.2, 7.12], [0.09, 7.2], [0.07, 7.42], [0.15, 7.48], [0.07, 7.56], [0.17, 7.72], [0.12, 7.86], [0.03, 8.12], [0.005, 8.2]], 0, 0, LIME, { sides: 12, lobes: (a) => 1 + 0.12 * Math.cos(a * 4) }));
  // the buttresses: brick quoined in stone, stepped back at two weathered offsets, with a pinnacle on each
  for (const s of SIDES) {
    const x = s * 2.95;
    f.add('brick', [upright(0.62, 1.3, x, 0.3, 2.2, 0, BRICK, { wear: 0.004, edge: 0.01 }), upright(0.56, 1.04, x, 2.2, 3.9, 0, BRICK, { wear: 0.004, edge: 0.01 }), upright(0.5, 0.8, x, 3.9, 4.7, 0, BRICK, { wear: 0.004, edge: 0.01 })]);
    f.add('hewn', [upright(0.82, 1.5, x, 0, 0.32, 0, LIME, { edge: 0.05 }), upright(0.72, 1.4, x, 0.32, 0.42, 0, shade(LIME, 1.08), { edge: 0.05 })]);
    for (const [y, d] of [[2.2, 1.3], [3.9, 1.04]] as const) f.add('hewn', moulding([[x + 0.36, y], [x - 0.36, y]], [[0.04, -d / 2 - 0.05], [-0.02, -d / 2 - 0.05], [-0.26, -d / 2 + 0.13], [-0.26, d / 2 - 0.13], [-0.02, d / 2 + 0.05], [0.04, d / 2 + 0.05]], LIME));
    for (const z of SIDES) for (let k = 0; k < 7; k++) { // the quoins, long and short
      const [y, long, d] = [0.62 + k * 0.5, k % 2 ? 0.3 : 0.2, k < 3 ? 0.65 : 0.52];
      if (Math.abs(y - 2.2) > 0.2) for (const q of SIDES) f.add('hewn', stone(long, 0.24, 0.1, x + q * ((k < 3 ? 0.32 : 0.29) - long / 2 + 0.01), y, z * d, shade(LIME, 0.96), { wear: 0.008, edge: 0.02 }));
    }
    f.add('hewn', [upright(0.62, 0.92, x, 4.7, 4.84, 0, LIME, { edge: 0.04 }), turned([[0.3, 4.84], [0.27, 5.3], [0.33, 5.36], [0.33, 5.44], [0.24, 5.5], [0.03, 6.5], [0.08, 6.58], [0.02, 6.72]], x, 0, LIME, { sides: 8, lobes: (a, y) => (y < 5.45 ? 1 : 1 + 0.1 * Math.cos(a * 4)) })]);
  }
  // the seal
  const seal = turned([[0.54, -0.44], [0.54, 0.44]], 0, 0, LIME, { sides: 32 }).rotateX(Math.PI / 2).translate(0, 5.98, 0);
  f.add('hewn', seal);
  for (const s of SIDES) f.add('hewn', moulding(circle(0, 5.98, 0.54, Math.PI * 2, 0, 32).slice(0, -1).reverse(), roll(0, s * 0.44, 0.05, 8), shade(LIME, 1.1), true));
  f.glow(carve([seal], [circle(0, 5.98, 0.43), [[-0.3, 5.8], [-0.3, 6.12], [-0.15, 6.17], [0, 6.1], [0.15, 6.17], [0.3, 6.12], [0.3, 5.8], [0.15, 5.85], [0, 5.78], [-0.15, 5.85], [-0.3, 5.8]], [[0, 5.78], [0, 6.1]], [[-0.1, 6.27], [0, 6.33], [0.1, 6.27], [0, 6.21], [-0.1, 6.27]]], 0.026, ANOMALY.purple));
  f.add('hewn', stone(3.3, 0.08, 1.5, 0, 0, 0, shade(LIME, 0.9), { wear: 0.01, edge: 0.03 }));
}

/** The Mountains of Madness: a five-sided door of dark cyclopean blocks, dotted with the Old Ones' grouped points, between two of themselves in stone, five-ridged barrels under a star; over it their star; ice on everything. */
export function antarctic(f: Frame): void {
  const SOAP: Rgb = shade(mix(BASE.seaGrey, [0.5, 0.62, 0.55], 0.5), 1.35);
  const r = dice(31);
  const line = GATE_OPENING.antarctic.slice(1).concat([GATE_OPENING.antarctic[0]!]); // right foot, up, the apex, down to the left foot
  const [right, slopeR, slopeL, left] = [0, 1, 2, 3].map((i) => [line[i]!, line[i + 1]!] as P[]);
  const blocks = [
    ...archStones(right!, 3, 0.62, 1.05, 0, SOAP, { seed: 3, wear: 0.03, edge: 0.05 }), ...archStones(left!, 3, 0.62, 1.05, 0, SOAP, { seed: 4, wear: 0.03, edge: 0.05 }),
    ...archStones(slopeR!, 2, 0.74, 1.15, 0, SOAP, { seed: 5, wear: 0.03, edge: 0.05 }), ...archStones(slopeL!, 2, 0.74, 1.15, 0, SOAP, { seed: 6, wear: 0.03, edge: 0.05 }),
  ];
  f.add('hewn', blocks);
  f.add('hewn', moulding(line, [[-0.0, -0.2], [0.14, -0.3], [0.14, 0.3], [0, 0.2]], shade(SOAP, 0.7)));
  // the points, in their groups, in a sunk band along the stones
  const dots: [number, number, number][] = [];
  for (const run of [right!, slopeR!, slopeL!, left!]) {
    const a = along(run);
    for (let s = 0.12; s < 0.92; s += 0.33 / a.length) {
      const n = 1 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) {
        const [x, y] = a.at(s + ((k % 2) * 0.09 - 0.045) / a.length, 0.24 + Math.floor(k / 2) * 0.085);
        dots.push([x, y, 0.022 + 0.008 * r()]);
      }
    }
  }
  f.glow(studs(blocks, dots, ANOMALY.green));
  // two of the Old Ones, in stone: the barrel's five ridges, the bulbous neck and the star of the head, its five arms each with an eye; at the foot the five feet
  for (const s of SIDES) {
    const [x, z] = [s * 2.95, 0];
    const five = (a: number): number => 0.86 + 0.24 * Math.abs(Math.cos(a * 2.5)) ** 0.7;
    f.add('starstone', turned([[0.5, 0], [0.55, 0.18], [0.4, 0.34], [0.36, 0.5], [0.48, 1.0], [0.56, 1.7], [0.54, 2.3], [0.42, 2.95], [0.3, 3.2], [0.27, 3.34], [0.36, 3.5], [0.34, 3.66], [0.2, 3.8]], x, z, (y) => shade(SOAP, 0.85 + 0.25 * Math.min(1, y / 3)), { sides: 40, lobes: (a, y) => (y > 0.4 && y < 3.2 ? five(a) : 1) }));
    for (const y of [0.92, 1.72, 2.5]) f.add('starstone', turned([[0.5, y - 0.05], [0.62, y], [0.5, y + 0.05]], x, z, shade(SOAP, 1.1), { sides: 40, lobes: five }));
    for (let k = 0; k < 5; k++) {
      const a = Math.PI / 2 + (k * Math.PI * 2) / 5;
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      f.add('starstone', tube([[x + cx * 0.1, 3.72, z + cz * 0.1], [x + cx * 0.42, 3.78, z + cz * 0.42], [x + cx * 0.72, 3.9, z + cz * 0.72]], (t) => 0.13 - 0.07 * t, { c: shade(SOAP, 1.12), flat: 0.75, step: 0.08 }));
      f.glow(orb(0.05, x + cx * 0.75, 3.92, z + cz * 0.75, ANOMALY.green, 1));
      f.add('starstone', tube([[x + cx * 0.3, 0.14, z + cz * 0.3], [x + cx * 0.65, 0.1, z + cz * 0.65], [x + cx * 0.95, 0.03, z + cz * 0.95]], (t) => 0.15 - 0.09 * t, { c: SOAP, step: 0.1 }));
    }
  }
  // their star, over the apex
  const star = SIDES.flatMap((s) => Array.from({ length: 10 }, (_, k): Geo => {
    const p = (i: number): V3 => {
      const [a, q] = [Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? 0.34 : 0.86];
      return [Math.cos(a) * q, 6.25 + Math.sin(a) * q, 0];
    };
    const [a, b, m] = [p(k), p(k + 1), [0, 6.25, s * 0.26] as V3];
    return tri(s > 0 ? [m, a, b] : [m, b, a], shade(SOAP, k % 2 ? 1.25 : 1.0));
  }));
  f.add('starstone', star);
  f.add('hewn', stone(0.9, 0.36, 0.8, 0, 5.62, 0, SOAP, { edge: 0.05 }));
  f.glow(carve(star, [0, 1, 2, 3, 4].map((k): P[] => { const a = Math.PI / 2 + (k * Math.PI * 2) / 5; return [[Math.cos(a) * 0.1, 6.25 + Math.sin(a) * 0.1], [Math.cos(a) * 0.68, 6.25 + Math.sin(a) * 0.68]]; }), 0.03, ANOMALY.green));
  // ice: what lies on the stones, what hangs from them, what has blown up against their feet
  for (const s of SIDES) {
    f.add('snow', tube([[s * 2.7, 3.86, 0], [s * 1.7, 4.62, 0.05], [s * 0.72, 5.55, 0]], (t) => 0.42 + 0.16 * Math.sin(t * 9 + s) * (1 - t), { c: ICE, flat: 0.42, up: [0, 0, 1], sides: 12, skin: (t, a) => 1 + 0.12 * Math.sin(a * 3 + t * 20) }));
    f.add('snow', boulder(0.36, 0.13, 0.36, s * 2.95, 3.92, 0, ICE, { seed: 8 + s, rough: 0.3 }));
    for (const [x, z, rx, rz, h] of [[2.55, 0.75, 1.0, 0.6, 0.42], [3.4, 0.1, 0.8, 0.9, 0.3], [2.5, -0.8, 0.9, 0.6, 0.36]] as const) f.add('snow', boulder(rx, h, rz, s * x, 0, z, ICE, { seed: Math.round(x * 10 + z * 7 + s), rough: 0.35 }));
    for (const z of SIDES) for (let k = 0; k < 15; k++) {
      const t = (k + 0.5) / 15;
      const [x, y] = [s * (1.72 - t * 1.62), 3.42 + t * 1.46];
      const len = 0.12 + 0.55 * r() ** 2.2;
      f.add('snow', thorn([x, y + 0.1, z * r(0.36, 0.5)], [x + s * 0.02, y - len, z * 0.44], 0.035 + len * 0.06, shade(ICE, 1.1), 5));
    }
    for (let k = 0; k < 6; k++) { // rime grown out from the jambs, all one way, as the wind had it
      const [x, y] = [s * r(2.26, 2.4), r(0.6, 3.3)];
      f.add('snow', thorn([x, y, 0.5], [x + 0.25, y - 0.06, 0.85], 0.07, ICE, 5));
    }
  }
}

/** One face, its corners said in the order they are seen from its front. */
function tri(p: readonly V3[], c: Rgb): Geo {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p.flat(), 3));
  g.setAttribute('uv', new Float32BufferAttribute(p.flatMap(([x, y]) => [x / 2, y / 2]), 2));
  g.setAttribute('color', new Float32BufferAttribute(p.flatMap(() => [...c]), 3));
  g.computeVertexNormals();
  return g;
}

/** Pnakotus: a round-headed door of the Great Race in blocks a yard thick, their curling hieroglyphs about it; on either side one of them, a ridged cone ten feet tall with its four limbs, in the same basalt; the desert against their feet. */
export function pnakotic(f: Frame): void {
  const BASALT: Rgb = shade(mix(BASE.seaGrey, BASE.bone, 0.35), 1.15);
  const SAND: Rgb = shade(mix(BASE.bone, BASE.rust, 0.25), 1.2);
  const head = arch(1.64, 3.05, 4.69, 14);
  const ring = archStones(head, 9, 0.95, 1.3, 0, BASALT, { seed: 11, wear: 0.03, edge: 0.05, key: 0.28 });
  f.add('hewn', ring);
  for (const s of SIDES) {
    f.add('hewn', [upright(1.12, 1.35, s * 2.2, 0, 1.12, 0, BASALT, { wear: 0.03, edge: 0.05, seed: 1 + s }), upright(1.0, 1.25, s * 2.14, 1.12, 2.1, 0, BASALT, { wear: 0.03, edge: 0.05, seed: 4 + s }), upright(1.06, 1.3, s * 2.17, 2.1, 3.06, 0, BASALT, { wear: 0.03, edge: 0.05, seed: 7 + s })]);
  }
  const sweep = [[1.64, 0], ...head, [-1.64, 0]] as P[];
  const inner = moulding(sweep, [[0, -0.3], [0.05, -0.36], [0.05, 0.36], [0, 0.3]], shade(BASALT, 0.75));
  f.add('hewn', inner);
  // the band of writing, sunk between two rolls
  for (const s of SIDES) for (const o of [0.2, 0.62]) f.add('hewn', moulding(off(sweep, o), roll(0, s * 0.64, 0.045, 7), shade(BASALT, 1.12)));
  f.glow(carve([...ring, ...both((s) => [upright(1.12, 1.3, s * 2.2, 0, 3.06, 0, BASALT, { wear: 0, edge: 0.01 })])], script(sweep, CURLS, 34, 0.3, 0.26, { s0: 0.035, s1: 0.965, wide: 1, seed: 3 }), 0.03, ANOMALY.green, { lift: 0.012 }));
  // the attic: one long stone, stepped, over the arch
  f.add('hewn', [stone(3.6, 0.42, 1.2, 0, 5.98, 0, BASALT, { edge: 0.06, seed: 21 }), stone(2.5, 0.3, 1.0, 0, 6.34, 0, shade(BASALT, 1.05), { edge: 0.05, seed: 22 })]);
  // the Great Race
  for (const s of SIDES) {
    const [x, z] = [s * 3.7, 0.05];
    const profile: P[] = [[0.98, 0]];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const q = 0.95 * (1 - t) ** 0.85 * 0.8 + 0.2;
      profile.push([q + 0.045, 0.1 + t * 2.75], [q - 0.02, 0.1 + (t + 0.05) * 2.75]);
    }
    f.add('hewn', turned(profile, x, z, (y) => shade(BASALT, 0.8 + 0.13 * y), { sides: 26 }));
    const top: V3 = [x, 2.85, z];
    const limb = (dx: number, dy: number, dz: number, r0: number, r1: number): { geo: Geo; end: V3 } => {
      const end: V3 = [x + dx, 2.85 + dy, z + dz];
      return { end, geo: tube([[top[0], top[1] - 0.15, top[2]], [x + dx * 0.25, 2.95 + Math.max(dy, 0) * 0.7 + 0.25, z + dz * 0.3], [x + dx * 0.85, 2.85 + dy + 0.18, z + dz * 0.9], end], (t) => r0 + (r1 - r0) * t, { c: shade(BASALT, 1.1), skin: (t) => 1 + 0.08 * Math.sin(t * 70), step: 0.05 }) };
    };
    const [headed, claw, claw2, horn] = [limb(-s * 0.1, 0.95, 0.15, 0.13, 0.09), limb(-s * 0.95, 0.35, 0.42, 0.12, 0.08), limb(s * 0.75, -0.3, 0.45, 0.12, 0.08), limb(s * 0.5, 0.55, -0.3, 0.11, 0.07)];
    f.add('hewn', [headed.geo, claw.geo, claw2.geo, horn.geo]);
    f.add('hewn', boulder(0.27, 0.24, 0.27, headed.end[0], headed.end[1] + 0.12, headed.end[2], shade(BASALT, 1.15), { rough: 0.08 }));
    for (let k = 0; k < 3; k++) f.glow(orb(0.05, headed.end[0] + (k - 1) * 0.13, headed.end[1] + 0.17, headed.end[2] + 0.245 - Math.abs(k - 1) * 0.03, ANOMALY.green, 1)); // the three eyes
    for (let k = 0; k < 5; k++) f.add('hewn', tube([[headed.end[0] + (k - 2) * 0.07, headed.end[1] - 0.06, headed.end[2] + 0.16], [headed.end[0] + (k - 2) * 0.12, headed.end[1] - 0.3, headed.end[2] + 0.26], [headed.end[0] + (k - 2) * 0.1, headed.end[1] - 0.5, headed.end[2] + 0.2]], (t) => 0.026 * (1 - t * 0.7), { c: BASALT, sides: 5, step: 0.07 }));
    for (const c of [claw, claw2]) for (const q of SIDES) f.add('hewn', tube([c.end, [c.end[0] + (c === claw ? -s : s) * 0.12, c.end[1] + q * 0.13, c.end[2] + 0.1], [c.end[0] + (c === claw ? -s : s) * 0.32, c.end[1] + q * 0.03, c.end[2] + 0.16]], (t) => 0.075 * (1 - t) + 0.01, { c: shade(BASALT, 1.2), sides: 7, step: 0.05 }));
    for (let k = 0; k < 4; k++) { // the trumpet mouths
      const a = (k * Math.PI) / 2 + 0.5;
      f.add('hewn', tube([horn.end, [horn.end[0] + Math.cos(a) * 0.12, horn.end[1] + 0.12, horn.end[2] + Math.sin(a) * 0.12], [horn.end[0] + Math.cos(a) * 0.24, horn.end[1] + 0.26, horn.end[2] + Math.sin(a) * 0.24]], (t) => 0.03 + 0.07 * t ** 3, { c: shade(BASALT, 1.15), sides: 8, step: 0.04 }));
    }
    for (const [dx, dz, rx, rz, h] of [[2.5, 0.9, 1.1, 0.7, 0.34], [3.7, 0.9, 1.1, 0.7, 0.26], [2.7, -1.0, 1.3, 0.6, 0.4]] as const) f.add('sand', boulder(rx, h, rz, s * dx, 0, dz, SAND, { seed: Math.round(dx * 9 + dz * 5 + s), rough: 0.25 }));
  }
  f.add('octa', stone(3.3, 0.08, 2.0, 0, 0, 0, BASALT, { wear: 0.01, edge: 0.02 }));
}

/** K'n-yan: a stepped gate, course corbelled over course as the old mounds of the south are, banded with the gold they did not value; down either side of it a serpent of Yig, coiled at its foot and reared at whoever comes. */
export function serpent(f: Frame): void {
  const STONE: Rgb = shade(mix(BASE.seaGrey, BASE.bone, 0.4), 1.15);
  const r = dice(77);
  const rows: readonly (readonly [y0: number, y1: number, inner: number, outer: number])[] = [
    [0, 0.62, 1.62, 3.35], [0.62, 1.2, 1.62, 3.35], [1.2, 1.78, 1.62, 3.02], [1.78, 2.36, 1.62, 3.02], [2.36, 2.86, 1.62, 2.7], [2.86, 3.35, 1.62, 2.7], [3.35, 3.85, 1.28, 2.4], [3.85, 4.3, 0.9, 2.4],
  ];
  const walls: Geo[] = [];
  for (const [i, [y0, y1, a, b]] of rows.entries()) for (const s of SIDES) {
    const n = i % 2 ? 2 : 3;
    const cuts = [a, ...Array.from({ length: n - 1 }, (_, k) => a + ((b - a) * (k + 1 + r(-0.15, 0.15))) / n), b];
    for (let k = 0; k < n; k++) walls.push(stone(cuts[k + 1]! - cuts[k]! - 0.012, y1 - y0 - 0.012, 1.1 - i * 0.03 + r(-0.03, 0.03), (s * (cuts[k]! + cuts[k + 1]!)) / 2, (y0 + y1) / 2, 0, STONE, { seed: i * 9 + k + (s > 0 ? 50 : 0), wear: 0.012, edge: 0.03 }));
  }
  for (const [x, w] of [[-1.35, 1.32], [0, 1.36], [1.35, 1.32]] as const) walls.push(stone(w, 0.62, 1.0, x, 4.62, 0, STONE, { seed: Math.round(x * 5) + 90, wear: 0.012, edge: 0.03 }));
  for (const [x, w] of [[-0.8, 1.58], [0.8, 1.58]] as const) walls.push(stone(w, 0.5, 0.92, x, 5.19, 0, STONE, { seed: Math.round(x * 5) + 95, wear: 0.012, edge: 0.03 }));
  f.add('hewn', walls);
  // the gold: a band under each step, and the crest
  const gold = (w: number, x: number, y: number, d: number): Geo => stone(w, 0.07, d, x, y, 0, GOLD, { wear: 0.004, edge: 0.012 });
  f.add('hewn', [...both((s) => [gold(1.8, s * 2.5, 1.2, 1.2), gold(1.46, s * 2.33, 2.36, 1.16), gold(1.42, s * 2.06, 3.35, 1.1)]), gold(4.9, 0, 4.31, 1.06), gold(3.3, 0, 4.93, 1.02), gold(2.0, 0, 5.46, 0.98)], { emissive: 0.12 });
  // the crest: Yig's crescent between two coils
  const crest = turned([[0.62, -0.2], [0.68, -0.12], [0.68, 0.12], [0.62, 0.2]], 0, 0, GOLD, { sides: 36 }).rotateX(Math.PI / 2).translate(0, 6.08, 0);
  f.add('hewn', crest, { emissive: 0.12 });
  f.glow(carve([crest], [circle(0, 6.08, 0.5, 0.5, Math.PI - 0.5 + Math.PI * 2 - Math.PI, 20), circle(0, 6.24, 0.43, Math.PI + 0.2, Math.PI * 2 - 0.2, 14), [[-0.2, 6.32], [-0.06, 6.2], [0.06, 6.32], [0.2, 6.2]]], 0.034, ANOMALY.purple));
  // a running serpent cut along the lintel's courses, and a stair of keys up the jambs
  f.glow(carve(walls, [Array.from({ length: 41 }, (_, k): P => [-1.9 + k * 0.095, 4.62 + 0.14 * Math.sin(k * 0.78)]), ...SIDES.flatMap((s) => [0, 1, 2, 3].map((k): P[] => { const [x, y] = [s * 1.98, 0.42 + k * 0.74]; return [[x - 0.16, y], [x + 0.16, y], [x + 0.16, y + 0.3], [x - 0.06, y + 0.3], [x - 0.06, y + 0.14]]; }))], 0.032, ANOMALY.purple));
  // the serpents
  const pale: Rgb = [0.92, 0.86, 0.56];
  const [olive, dark]: readonly [Rgb, Rgb] = [[0.52, 0.56, 0.3], [0.17, 0.19, 0.12]];
  const scales = (t: number, a: number): Rgb => { // diamonds, dark and edged with gold, down the back; a yellow belly; every scale a little its own
    const [back, u] = [Math.cos(a), t * 34];
    const d = Math.abs((u % 1) - 0.5) * 2 + Math.abs(Math.sin(a / 2)) * 1.5;
    const grain = 0.86 + 0.28 * Math.abs(Math.sin(t * 420) * Math.sin(a * 9 + (Math.floor(t * 134) % 2) * 1.57));
    return shade(back < -0.72 ? pale : d < 0.72 ? dark : d < 0.98 ? pale : mix(olive, dark, 0.2 + 0.2 * Math.sin(a * 3 + u)), grain);
  };
  for (const s of SIDES) for (const z of SIDES) {
    const q = (x: number, y: number, d: number): V3 => [s * x, y, z * d];
    // out of the wall's shoulder, down its steps, a coil on the ground, and up
    const path = [q(1.1, 5.5, 0.1), q(1.75, 5.36, 0.35), q(2.35, 4.6, 0.6), q(2.75, 3.75, 0.62), q(3.05, 2.85, 0.68), q(3.4, 1.7, 0.7), q(3.55, 0.7, 0.8), q(3.3, 0.22, 1.25), q(2.6, 0.2, 1.62), q(2.0, 0.24, 1.3), q(2.25, 0.36, 0.95), q(2.75, 0.52, 1.1), q(2.8, 0.95, 1.42), q(2.45, 1.6, 1.38), q(2.2, 2.2, 1.12), q(2.12, 2.65, 1.2), q(2.05, 2.86, 1.5)];
    f.add('hide', tube(path, (t) => (t < 0.08 ? 0.05 + t * 1.7 : 0.19 - 0.05 * Math.max(0, t - 0.75) * 4) * (t > 0.86 ? 1 + 0.45 * Math.sin(((t - 0.86) / 0.14) * Math.PI) : 1), { c: scales, sides: 18, step: 0.05, up: [0, 0, z], skin: (t, a) => 1 + 0.035 * Math.sin(t * 330 + Math.cos(a * 7) * 2), flat: 1 }));
    // the head: a wedge, jaws open
    const h = q(2.05, 2.92, 1.46);
    const to = (x: number, y: number, d: number): V3 => [h[0] + s * x, h[1] + y, h[2] + z * d];
    f.add('hide', [
      tube([to(0, -0.05, -0.1), to(0, 0.06, 0.12), to(0, 0.05, 0.38), to(0, 0.0, 0.58)], (t) => 0.15 + 0.13 * Math.sin(Math.min(1, t * 1.9) * Math.PI) ** 1 * (1 - t) + 0.03 * (1 - t), { c: (t, a) => shade(mix(olive, dark, 0.35 + 0.35 * Math.sin(a * 4 + t * 12)), 1.05), sides: 12, step: 0.05, flat: 0.62, up: [1, 0, 0] }),
      tube([to(0, -0.12, 0.0), to(0, -0.16, 0.2), to(0, -0.24, 0.42)], (t) => 0.13 * (1 - t * 0.55), { c: pale, sides: 10, step: 0.05, flat: 0.45, up: [1, 0, 0] }),
    ]);
    for (const k of SIDES) {
      f.add('bone', thorn(to(k * 0.07, -0.01, 0.46), to(k * 0.06, -0.19, 0.45), 0.02, shade(BONE, 1.2), 5));
      f.glow(orb(0.042, ...to(k * 0.15, 0.1, 0.24), ANOMALY.purple, 1));
      f.add('flesh', tube([to(0, -0.09, 0.3), to(0, -0.12, 0.62), to(k * 0.06, -0.1, 0.78)], (t) => 0.014 * (1 - t * 0.6), { c: shade(BASE.rust, 1.6), sides: 4, step: 0.06 }));
    }
  }
}

/** The Round Hills: a dolmen older than the tribes: two standing stones and a capstone of some twenty tons, moss on them and rings and spirals cut in them, in what is left of its kerb. */
export function dolmen(f: Frame): void {
  const ROCK: Rgb = shade(mix(BASE.seaGrey, BASE.bone, 0.45), 1.2);
  const MOSS: Rgb = [0.5, 0.62, 0.34];
  const stones = [
    menhir(0, 0, -0.2, 4.25, (t) => [0.78 - 0.16 * t + 0.08 * Math.sin(t * 5), 0.62 - 0.1 * t], ROCK, { seed: 3, moss: MOSS, weather: 0.09 }).rotateZ(-0.03).translate(2.42, 0, 0),
    menhir(0, 0, -0.2, 4.4, (t) => [0.72 - 0.05 * t - 0.1 * Math.sin(t * 4), 0.66 - 0.16 * t], ROCK, { seed: 8, moss: MOSS, weather: 0.09 }).rotateZ(0.035).translate(-2.36, 0, 0),
  ];
  const cap = menhir(0, 0, -3.45, 3.4, (t) => [0.5 + 0.12 * Math.sin(t * Math.PI), 0.98 - 0.22 * Math.abs(t - 0.45)], ROCK, { seed: 15, weather: 0.12, square: 4, sides: 34, rows: 30 }).rotateZ(Math.PI / 2 - 0.045).translate(0.05, 4.82, 0);
  f.add('rock', [...stones, cap]);
  f.add('rock', [boulder(0.4, 0.22, 0.4, 2.0, 4.26, 0.1, ROCK, { seed: 4, rough: 0.2 }), boulder(0.4, 0.2, 0.42, -2.1, 4.36, 0, ROCK, { seed: 5, rough: 0.2 })]); // the chocks it sits on
  f.add('leaves', [boulder(1.5, 0.12, 0.62, 0.9, 5.36, 0.1, MOSS, { seed: 6, rough: 0.3 }), boulder(0.9, 0.1, 0.5, -1.7, 5.46, -0.1, MOSS, { seed: 7, rough: 0.3 })]);
  // the kerb: what stands of it
  for (const s of SIDES) for (const [x, z, w, d, h, turn] of [[3.55, 0.9, 0.42, 0.34, 1.9, 0.09], [3.35, -1.1, 0.4, 0.3, 1.45, -0.05], [4.35, 0.15, 0.36, 0.3, 1.1, 0.2], [2.75, 1.45, 0.34, 0.28, 0.62, -0.1]] as const) {
    f.add('rock', menhir(0, 0, -0.2, h * (s > 0 ? 1 : 0.86), (t) => [w * (1 - 0.35 * t), d * (1 - 0.25 * t)], ROCK, { seed: Math.round(x * 10 + z * 3 + s * 7), weather: 0.12, moss: MOSS, sides: 18, rows: 9 }).rotateZ(-s * turn).translate(s * x, 0, z));
  }
  f.add('rock', dolmenRubble(ROCK));
  // what is cut in them
  f.glow(carve([cap], [spiral(0, 4.84, 0.4, 3.2), circle(-1.15, 4.92, 0.26), circle(-1.15, 4.92, 0.14), circle(1.2, 4.78, 0.27), circle(1.2, 4.78, 0.15), [[-0.42, 4.86], [-0.88, 4.9]], [[0.42, 4.83], [0.92, 4.79]], spiral(-2.1, 4.96, 0.25, 2.2, 1), spiral(2.15, 4.72, 0.25, -2.2, 1)], 0.034, ANOMALY.purple, { lift: 0.0 }));
  f.glow(carve(stones, SIDES.flatMap((s) => [spiral(s * 2.4, 2.75, 0.3, s * 2.6), circle(s * 2.42, 1.85, 0.2), circle(s * 2.42, 1.85, 0.09), [[s * 2.2, 1.35], [s * 2.42, 1.2], [s * 2.62, 1.35]], [[s * 2.2, 1.15], [s * 2.42, 1.0], [s * 2.62, 1.15]]]), 0.032, ANOMALY.purple, { lift: 0.0 }));
}
const dolmenRubble = (c: Rgb): Geo[] => {
  const r = dice(210);
  return Array.from({ length: 22 }, (_, k) => {
    const a = r(0, Math.PI * 2);
    const [x, z] = [Math.cos(a) * r(2.4, 4.4), Math.sin(a) * r(0.9, 1.9)];
    const q = r(0.08, 0.22);
    return boulder(q * r(1, 1.6), q * 0.7, q, Math.abs(x) < 1.75 ? x + Math.sign(x || 1) * 1.8 : x, q * 0.2, z, c, { seed: 300 + k, detail: 1, faceted: true });
  });
};

/** Yuggoth: a ring of living fungus grown up about the opening strand on strand, great caps shelved out from it, spores alight on their gills; over it the claws of the Outer Ones, and beside it the bright cylinders with what they carry. */
export function fungoid(f: Frame): void {
  const FLESH: Rgb = shade(mix([0.86, 0.6, 0.6], BASE.bone, 0.4), 1.05);
  const CAP: Rgb = shade(mix([0.72, 0.38, 0.42], BASE.bone, 0.2), 1.1);
  const METAL: Rgb = shade(BASE.seaGrey, 1.9);
  const r = dice(61);
  const ring = (a: number, out: number): P => [Math.cos(a) * (1.85 + out), 2.05 + Math.sin(a) * (2.75 + out)];
  const [from, to] = [-0.86, Math.PI + 0.86];
  for (let k = 0; k < 6; k++) { // the strands, plaited about one another
    const pts = Array.from({ length: 26 }, (_, i): V3 => {
      const a = from + ((to - from) * i) / 25;
      const w = a * 3.2 + (k / 6) * Math.PI * 2;
      const [x, y] = ring(a, 0.42 + Math.cos(w) * 0.18);
      return [x, Math.max(-0.1, y), Math.sin(w) * 0.34];
    });
    f.add('mycel', tube(pts, (t) => 0.17 + 0.05 * Math.sin(t * 21 + k * 2) + 0.12 * Math.abs(t - 0.5) ** 2, { c: (_, a) => shade(k % 2 ? FLESH : mix(FLESH, CAP, 0.5), 0.85 + 0.25 * Math.cos(a)), sides: 10, step: 0.13, skin: (t, a) => 1 + 0.07 * Math.sin(t * 90) + 0.05 * Math.sin(a * 4) }));
  }
  // the caps: a wide head on a bent stalk, gilled beneath
  const cap = (x: number, y: number, z: number, big: number, lean: number): void => {
    const root: V3 = [x * 0.8, Math.max(0, y - big * 1.5), z * 0.3];
    f.add('mycel', tube([root, [x * 0.92, y - big * 0.7, z * 0.8], [x, y - 0.02, z]], (t) => big * (0.3 - 0.14 * t), { c: FLESH, sides: 10, step: 0.12, skin: barky(Math.round(x * 9 + y), 0.1) }));
    const turnTo = (g: Geo): Geo => g.rotateZ(lean).translate(x, y, z);
    f.add('mycel', turnTo(turned([[big * 0.16, -0.03], [big * 0.9, 0.0], [big, 0.035 * big + 0.03], [big * 0.93, 0.16 * big], [big * 0.7, 0.3 * big], [big * 0.35, 0.4 * big], [0.02, 0.43 * big]], 0, 0, (h, a) => (h < 0.01 ? shade(FLESH, 0.62) : mix(CAP, FLESH, 0.5 + 0.5 * Math.sin(a * 5 + h * 30) * 0.5)), { sides: 30, lobes: (a) => 1 + 0.05 * Math.sin(a * 5 + x) + 0.03 * Math.sin(a * 11) })));
    const n = Math.round(10 + big * 16);
    f.add('mycel', Array.from({ length: n }, (_, i) => turnTo(stone(big * 0.76, 0.09 * big, 0.016, big * 0.54, -0.045 * big, 0, shade(FLESH, 0.8), { wear: 0, edge: 0.003 }).rotateY((i / n) * Math.PI * 2))));
    f.glow(Array.from({ length: Math.round(4 + big * 9) }, (_, i) => { const [a, q] = [r(0, 6.28), big * r(0.3, 0.85)]; return turnTo(orb(0.018 + 0.022 * r(), Math.cos(a) * q, -0.09 * big - 0.015 - 0.1 * r() * (i % 2), Math.sin(a) * q, ANOMALY.green, 0)); }));
  };
  for (const s of SIDES) {
    cap(s * 2.95, 3.55, 0.35, 0.82, -s * 0.16);
    cap(s * 3.3, 2.25, -0.35, 0.72, -s * 0.12);
    cap(s * 2.95, 1.25, 0.75, 0.46, -s * 0.2);
    cap(s * 2.2, 5.0, -0.2, 0.62, -s * 0.34);
    cap(s * 3.75, 1.0, 0.25, 0.36, -s * 0.1);
    for (let k = 0; k < 14; k++) { // a troop of small ones about the foot
      const [x, z, h] = [s * r(2.3, 4.0), r(-1.2, 1.3), r(0.12, 0.42)];
      f.add('mycel', [tube([[x, 0, z], [x + r(-0.04, 0.04), h * 0.6, z], [x + r(-0.05, 0.05), h, z]], 0.02 + h * 0.03, { c: FLESH, sides: 6, step: 0.08 }), turned([[h * 0.36, h - 0.02], [h * 0.4, h + 0.02], [h * 0.26, h + h * 0.2], [0.01, h + h * 0.28]], x, z, CAP, { sides: 10 })]);
    }
    // the claws
    const [hx, hy] = [s * 0.85, 5.35];
    f.add('sinew', tube([[s * 1.5, 4.5, 0], [s * 1.55, 5.2, 0.05], [hx, hy, 0]], (t) => 0.2 - 0.05 * t, { c: shade(CAP, 1.1), sides: 10, step: 0.08, skin: (t) => 1 + 0.12 * Math.sin(t * 40) }));
    f.add('sinew', [
      tube([[hx, hy, 0], [s * 0.45, 5.95, 0], [s * 0.08, 5.95, 0], [-s * 0.1, 5.72, 0]], (t) => 0.27 * Math.sin(Math.min(1, t * 1.5 + 0.3) * Math.PI * 0.62) * (1 - t) ** 0.6 + 0.012, { c: shade(CAP, 1.2), sides: 10, step: 0.06, flat: 0.6 }),
      tube([[hx, hy - 0.05, 0], [s * 0.5, 5.35, 0], [s * 0.15, 5.42, 0], [-s * 0.02, 5.58, 0]], (t) => 0.17 * (1 - t) ** 0.7 + 0.01, { c: shade(CAP, 1.05), sides: 9, step: 0.06, flat: 0.6 }),
    ]);
  }
  // the cylinders on their shelf of bracket, corded to the ring
  for (const [x, z, h] of [[2.35, 1.0, 0.74], [2.78, 1.12, 0.8], [-2.45, 1.02, 0.78]] as const) {
    f.add('hewn', turned([[0.2, 0], [0.2, 0.07], [0.165, 0.09], [0.165, h - 0.1], [0.2, h - 0.08], [0.2, h], [0.1, h + 0.05], [0.1, h + 0.1]], x, z, METAL, { sides: 20 }), { emissive: 0.12 });
    f.add('hewn', [0.2, 0.32].map((y) => turned([[0.168, y - 0.012], [0.182, y], [0.168, y + 0.012]], x, z, shade(METAL, 1.25), { sides: 20 })), { emissive: 0.12 });
    f.glow([orb(0.055, x, h * 0.66, z + 0.155, ANOMALY.green, 1), orb(0.02, x - 0.07, h * 0.42, z + 0.15, ANOMALY.green, 0), orb(0.02, x + 0.07, h * 0.42, z + 0.15, ANOMALY.green, 0)]);
    f.add('hide', tube([[x, h + 0.08, z], [x + 0.02, h + 0.4, z - 0.1], [x * 0.98, h + 0.3, z * 0.6], [x * 0.95, h + 0.55, 0.2]], 0.022, { c: IRON, sides: 6, step: 0.08 }));
  }
}

/** Akeley's hills: a farm's gate, pegged oak on walls of the field's own stones, under a little shingled roof with a whippoorwill for a vane; a sign against what walks the hills painted on its gable, and the lantern left lit. */
export function farmstead(f: Frame): void {
  const FIELD: Rgb = shade(mix(BASE.seaGrey, BASE.bone, 0.45), 1.15);
  const r = dice(71);
  for (const s of SIDES) {
    f.add('wood', [
      upright(0.36, 0.36, s * 1.82, 0, 4.25, 0, TIMBER, { wear: 0.012, edge: 0.03 }), upright(0.26, 0.26, s * 2.75, 0, 4.3, 0, TIMBER, { wear: 0.012, edge: 0.025 }),
      beam([s * 1.76, 2.85, 0], [s * 0.85, 4.08, 0], 0.2, 0.24, TIMBER), beam([s * 1.95, 3.1, 0], [s * 2.7, 4.08, 0], 0.16, 0.2, TIMBER), beam([s * 1.9, 1.35, 0], [s * 2.72, 0.62, 0], 0.14, 0.16, TIMBER),
      stone(1.1, 0.18, 0.2, s * 2.28, 1.62, 0, TIMBER, { wear: 0.01, edge: 0.02 }),
    ]);
    for (const [x, y] of [[1.82, 4.12], [2.75, 4.12], [1.82, 1.62], [2.75, 1.62]] as const) f.add('wood', turned([[0.03, -0.26], [0.03, 0.26]], 0, 0, shade(TIMBER, 0.7), { sides: 7 }).rotateX(Math.PI / 2).translate(s * x, y, 0)); // the pegs
    // the walls: field stones, bedded large to small
    for (let y = 0.0, row = 0; row < 5; row++) {
      const h = 0.3 - row * 0.025;
      for (let x = 2.02; x < 4.25 - row * 0.12; ) {
        const w = r(0.2, 0.58);
        for (const z of [0.2, -0.2]) f.add('rock', boulder(w * 0.56, h * r(0.55, 0.8), 0.27, s * (x + w / 2), y + h / 2 + r(-0.05, 0.05), z + r(-0.05, 0.05), shade(FIELD, r(0.8, 1.15)), { seed: Math.round(r(0, 9999)), rough: 0.3, detail: 1 }));
        x += w;
      }
      y += h * 0.92;
    }
    f.add('hewn', [0, 1, 2].map((k) => stone(0.74, 0.09, 0.78, s * (2.45 + k * 0.72), 1.17, 0, shade(FIELD, 0.95), { seed: 40 + k + s, wear: 0.03, edge: 0.02, turn: r(-0.03, 0.03) })));
  }
  // the head: plate, king post, braces, rafters
  f.add('wood', [stone(6.3, 0.34, 0.36, 0, 4.24, 0, TIMBER, { wear: 0.015, edge: 0.03 }), upright(0.2, 0.2, 0, 4.4, 5.75, 0, TIMBER), ...both((s) => [beam([s * 0.06, 4.62, 0], [s * 1.15, 5.1, 0], 0.13, 0.16, TIMBER)])]);
  for (const z of [-0.62, 0, 0.62]) for (const s of SIDES) f.add('wood', beam([s * 3.3, 4.26, z], [0, 5.98, z], 0.15, 0.12, shade(TIMBER, 0.9)));
  f.add('wood', both((s) => [0.62, -0.62].map((z) => stone(0.18, 0.18, 1.6, s * 2.75, 4.34, z * 0.05, TIMBER, { seed: Math.round(z * 10) }))));
  // the gable's boards, and the roof, shingle over shingle
  for (const z of [0.36, -0.36]) for (let k = 0; k < 17; k++) {
    const x = -2.4 + k * 0.3;
    const top = 5.83 - Math.abs(x) * 0.521;
    f.add('wood', upright(0.285, 0.035, x, 4.36, Math.max(4.46, top), z + (k % 2 ? 0.01 : -0.01), shade(TIMBER, r(0.75, 1.05)), { seed: k + (z > 0 ? 100 : 0), wear: 0.004, edge: 0.006 }));
  }
  const a = Math.atan2(1.72, 3.3);
  for (const s of SIDES) for (let row = 0; row < 9; row++) for (let k = 0; k < 7; k++) {
    const t = (row + 0.5) / 9; // from the eaves up
    const [x, y] = [3.62 * (1 - t), 4.2 + 1.94 * t];
    f.add('shingle', stone(0.56, 0.035, 0.258, s * x, y + 0.03, -0.78 + (k + (row % 2 ? 0.5 : 0.18)) * 0.24, shade([0.72, 0.68, 0.64], r(0.75, 1.15)), { seed: row * 11 + k + (s > 0 ? 200 : 0), wear: 0.01, edge: 0.008, turn: -s * (a - 0.05) }));
  }
  f.add('wood', [stone(0.3, 0.05, 1.86, 0.1, 6.17, 0, shade(TIMBER, 0.8), { turn: -a, wear: 0.005, edge: 0.01 }), stone(0.3, 0.05, 1.86, -0.1, 6.18, 0, shade(TIMBER, 0.85), { turn: a, wear: 0.005, edge: 0.01 })]);
  // the sign on the gable
  const board = SIDES.map((z) => turned([[0.5, -0.02], [0.5, 0.02]], 0, 0, shade(BONE, 0.85), { sides: 28 }).rotateX(Math.PI / 2).translate(0, 4.98, z * 0.42));
  f.add('wood', board);
  f.glow(carve(board, [circle(0, 4.98, 0.44), ...[0, 1, 2, 3, 4, 5].map((k): P[] => petal(0, 4.98, 0.4, (k * Math.PI) / 3 + Math.PI / 6))], 0.026, ANOMALY.purple));
  // the vane: a whippoorwill on its arrow
  f.add('hewn', [turned([[0.03, 6.1], [0.022, 6.9], [0.05, 6.94], [0.01, 7.02]], 0, 0, IRON, { sides: 8 }), beam([-0.5, 6.78, 0], [0.5, 6.78, 0], 0.03, 0.03, IRON), plate([[0.5, 6.78], [0.36, 6.88], [0.36, 6.68]], 0.02, 0, IRON, { bevel: 0.004 }), plate([[-0.62, 6.9], [-0.42, 6.79], [-0.62, 6.66], [-0.5, 6.78]], 0.02, 0, IRON, { bevel: 0.004 }),
    plate([[-0.42, 7.12], [-0.2, 7.02], [0.02, 6.98], [0.2, 7.04], [0.3, 7.16], [0.4, 7.17], [0.31, 7.24], [0.2, 7.27], [0.1, 7.2], [-0.08, 7.17], [-0.2, 7.36], [-0.3, 7.4], [-0.24, 7.16]], 0.025, 0, IRON, { bevel: 0.004 })]);
  // the lantern on its iron arm
  f.add('hewn', [tube([[1.95, 3.55, 0.18], [1.95, 3.72, 0.5], [1.95, 3.62, 0.72]], 0.018, { c: IRON, sides: 6, step: 0.06 }), turned([[0.012, 3.44], [0.012, 3.63]], 1.95, 0.72, IRON, { sides: 6 }),
    turned([[0.03, 3.44], [0.13, 3.34], [0.13, 3.31]], 1.95, 0.72, IRON, { sides: 12 }), turned([[0.12, 2.98], [0.13, 3.0], [0.13, 3.04], [0.1, 3.05]], 1.95, 0.72, IRON, { sides: 12 }), ...[0, 1, 2, 3].map((k) => turned([[0.009, 3.03], [0.009, 3.32]], 1.95 + Math.cos(k * 1.57 + 0.78) * 0.105, 0.72 + Math.sin(k * 1.57 + 0.78) * 0.105, IRON, { sides: 5 }))]);
  f.glow(turned([[0.05, 3.05], [0.075, 3.14], [0.06, 3.26], [0.02, 3.31]], 1.95, 0.72, ANOMALY.green, { sides: 10 }));
}
/** A timber from `a` to `b`. */
function beam(a: V3, b: V3, w: number, d: number, c: Rgb): Geo {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return stone(w, len, d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, c, { turn: -Math.atan2(b[0] - a[0], b[1] - a[1]), wear: 0.008, edge: 0.02 });
}
const petal = (x: number, y: number, r: number, a: number): P[] => Array.from({ length: 17 }, (_, k): P => {
  const t = k / 16;
  const [u, v] = t < 0.5 ? [t * 2, Math.sin(t * 2 * Math.PI) * 0.17] : [2 - t * 2, -Math.sin((2 - t * 2) * Math.PI) * 0.17];
  return [x + (Math.cos(a) * u - Math.sin(a) * v) * r, y + (Math.sin(a) * u + Math.cos(a) * v) * r];
});

/** R'lyeh: slabs of green stone too great for any earthly use, no edge level and no two of a plane; Cthulhu's image squatting over the lintel, His limbs down it, slime and weed on all of it. */
export function cyclopean(f: Frame): void {
  const SLIME: Rgb = shade(mix(BASE.seaGrey, [0.42, 0.62, 0.48], 0.55), 1.25);
  const r = dice(83);
  const slabs = [
    plate([[-1.78, -0.1], [-3.35, -0.1], [-3.0, 4.75], [-1.42, 4.05]], 1.5, 0, SLIME, { bevel: 0.07 }).rotateY(0.05),
    plate([[1.62, -0.1], [1.86, 3.5], [3.5, 2.95], [3.05, -0.1]], 1.35, 0.05, shade(SLIME, 0.92), { bevel: 0.07 }).rotateY(-0.07),
    plate([[1.86, 3.5], [0.55, 4.7], [2.45, 6.05], [3.75, 3.05]], 1.6, -0.05, shade(SLIME, 1.08), { bevel: 0.08 }).rotateY(0.06),
    plate([[0.55, 4.7], [-1.42, 4.05], [-3.2, 4.65], [-2.75, 6.0], [1.9, 5.65]], 1.7, 0.05, SLIME, { bevel: 0.08 }).rotateY(-0.03),
    plate([[-3.3, 5.15], [-1.1, 5.75], [-1.75, 7.15], [-2.5, 6.9]], 1.1, -0.15, shade(SLIME, 0.95), { bevel: 0.06 }).rotateY(0.1), // the one that juts at an angle no geometry allows
    plate([[1.4, 5.5], [3.0, 5.15], [2.2, 7.6]], 0.8, 0.1, shade(SLIME, 1.05), { bevel: 0.05 }).rotateY(-0.16),
    plate([[3.0, -0.1], [3.3, 2.1], [4.15, 1.45], [4.0, -0.1]], 1.0, 0.25, shade(SLIME, 0.9), { bevel: 0.05 }).rotateY(0.12),
    plate([[-3.2, -0.1], [-4.25, -0.1], [-3.95, 1.8], [-3.35, 2.6]], 0.9, -0.2, shade(SLIME, 1.0), { bevel: 0.05 }),
  ];
  f.add('drowned', slabs);
  f.add('drowned', moulding([...GATE_OPENING.cyclopean.slice(1), GATE_OPENING.cyclopean[0]!].map(([x, y]): P => [x, Math.max(y, 0)]), [[0, -0.5], [0.09, -0.62], [0.09, 0.62], [0, 0.5]], shade(SLIME, 0.62)));
  // the image: a pulpy head, tentacled, over the lintel on both faces
  for (const z of SIDES) {
    const at = (x: number, y: number, d: number): V3 => [-0.25 + x, 5.35 + y, z * d];
    f.add('drowned', [boulder(0.72, 0.86, 0.62, -0.25, 5.62, z * 0.95, shade(SLIME, 1.15), { seed: 12, rough: 0.12, detail: 4 }), boulder(0.62, 0.2, 0.32, -0.25, 5.62, z * 1.42, shade(SLIME, 1.1), { seed: 13, rough: 0.15 })]);
    for (const s of SIDES) {
      f.glow(boulder(0.115, 0.075, 0.07, -0.25 + s * 0.3, 5.47, z * 1.5, ANOMALY.green, { seed: 1, rough: 0.05, detail: 1 }));
      f.add('drowned', tube([at(s * 0.3, 0.9, 0.5), at(s * 1.05, 1.35, 0.45), at(s * 1.75, 0.85, 0.5), at(s * 2.0, -0.05, 0.75)], (t) => 0.17 * (1 - t) + 0.03, { c: shade(SLIME, 1.05), sides: 9, step: 0.1 })); // the wings, folded
    }
    for (let k = 0; k < 9; k++) { // the feelers
      const [u, len] = [(k - 4) / 4, 1.0 + 0.55 * Math.abs(Math.sin(k * 2.3))];
      f.add('drowned', tube([at(u * 0.36, -0.05, 1.32), at(u * 0.62, -0.35, 1.5), at(u * 0.8 + 0.08 * Math.sin(k * 3), -0.35 - len * 0.55, 1.22), at(u * 1.0 + 0.16 * Math.sin(k * 5), -0.35 - len, 1.18), at(u * 1.0 + 0.32 * Math.sin(k * 5), -0.28 - len, 1.32)], (t) => 0.105 * (1 - t * 0.85), { c: (t, a) => shade(SLIME, 1.15 - 0.25 * t + 0.1 * Math.cos(a)), sides: 8, step: 0.08, skin: (t) => 1 + 0.06 * Math.sin(t * 60) }));
    }
  }
  // the limbs up the jambs, suckered
  for (const s of SIDES) for (const z of SIDES) for (let k = 0; k < 2; k++) {
    const [x0, h, w] = [s * (2.15 + k * 0.62), 3.4 - k * 1.1, 0.17 - k * 0.04];
    const front = 0.78 + k * 0.03;
    const pts: V3[] = [[x0 + s * 0.5, -0.1, z * (front + 0.6)], [x0 + s * 0.1, 0.22, z * (front + 0.35)], [x0 - s * 0.12, 0.9, z * front], [x0 + s * 0.22, 1.6, z * front], [x0 - s * 0.05, h * 0.75, z * front], [x0 + s * 0.2, h, z * front], [x0 + s * 0.02, h + 0.22, z * (front + 0.06)], [x0 - s * 0.12, h + 0.02, z * (front + 0.1)]];
    f.add('drowned', tube(pts, (t) => w * (1 - t) ** 0.7 + 0.025, { c: (_, a) => shade(SLIME, 1.2 - 0.2 * Math.cos(a)), sides: 10, step: 0.09, skin: (t) => 1 + 0.05 * Math.sin(t * 80) }));
    f.add('drowned', Array.from({ length: 9 }, (_, i) => { const t = 0.1 + i * 0.085; const j = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))); const q = t * (pts.length - 1) - j; const p = [0, 1, 2].map((n) => pts[j]![n]! * (1 - q) + pts[j + 1]![n]! * q); return turned([[w * 0.5 * (1 - t), -0.03], [w * 0.55 * (1 - t), 0.0], [w * 0.28 * (1 - t), 0.0]], 0, 0, shade(BONE, 0.9), { sides: 9 }).rotateX((z * Math.PI) / 2).translate(p[0]! + (i % 2 ? 0.05 : -0.05), p[1]!, p[2]! + z * w * (1 - t) ** 0.7 * 0.95); }));
  }
  // weed hung from the slabs, ooze under it
  for (let k = 0; k < 26; k++) {
    const z = (k % 2 ? 1 : -1) * r(0.72, 0.9);
    const [x, y, len] = [r(-3.1, 3.2), 0, r(0.4, 1.3)];
    const top = Math.abs(x) < 1.9 ? 4.75 + r(0, 0.4) : r(2.2, 4.3);
    f.add('wrack', tube([[x, top, z * 0.92], [x + r(-0.05, 0.05), top - len * 0.5 + y, z * 1.02], [x + r(-0.12, 0.12), top - len, z * 1.0]], (t) => 0.05 * Math.sin(0.35 + t * 2.6), { c: shade([0.5, 0.58, 0.38], r(0.7, 1.2)), sides: 5, step: 0.14, flat: 0.3 }));
  }
  f.glow(carve(slabs.slice(0, 4), script([[2.38, 0.3], [2.7, 3.3], [0.9, 5.05], [-1.35, 4.72], [-2.2, 4.35], [-2.4, 0.3]], HOOKS, 26, 0.32, -0.1, { wide: 1, seed: 9 }), 0.036, ANOMALY.green));
}

/** Devil Reef: the jawbones of a whale set up for a door, as the captains' houses had them, lashed where they meet, ribs behind; the rotted piles and the nets of the wharves about it, shell and coral over all, and hung in its head the tall gold tiara no goldsmith of ours made. */
export function reef(f: Frame): void {
  const OLD: Rgb = shade(mix(BASE.bone, BASE.seaGrey, 0.15), 1.1);
  const ROT: Rgb = shade(mix(BASE.seaGrey, BASE.rust, 0.25), 1.15);
  const SHELL: Rgb = shade(BASE.bone, 1.05);
  const r = dice(91);
  const shells = (x: number, y: number, z: number, big: number): void => void f.add('rock', turned([[big, 0], [big * 0.62, big * 0.9], [big * 0.34, big * 0.92], [big * 0.28, big * 0.6]], 0, 0, shade(SHELL, r(0.75, 1.1)), { sides: 8, lobes: (a) => 1 + 0.12 * Math.cos(a * 5) }).rotateX(Math.sign(z) * 1.35).rotateY(r(-0.6, 0.6)).translate(x, y, z));
  for (const s of SIDES) {
    // the jaw: its line stands off the opening's own
    const line = along(GATE_OPENING.reef.slice(1, 1 + Math.ceil(GATE_OPENING.reef.length / 2)));
    const jaw = Array.from({ length: 9 }, (_, k): V3 => { const [x, y] = line.at(k / 8, 0.3 - 0.155 * (k / 8)); return [s * Math.max(k === 8 ? -0.1 : 0, x), k ? y : -0.25, s * 0.09 * (k / 8) ** 3]; });
    jaw.push([-s * 0.42, 5.98, s * 0.12]);
    f.add('bone', tube(jaw, (t) => 0.4 - 0.26 * t + 0.05 * Math.sin(t * 7), { c: (t, a) => shade(OLD, 0.86 + 0.2 * Math.cos(a * 2) + (t < 0.12 ? -0.25 : 0)), sides: 16, step: 0.12, flat: 0.72, up: [0, 0, 1], skin: (t, a) => 1 + 0.05 * Math.sin(a * 3 + t * 6) + 0.02 * Math.sin(t * 60) }));
    // the teeth along it
    for (let k = 0; k < 13; k++) for (const z of SIDES) { const [x, y] = line.at(0.14 + k * 0.058, 0.16); f.add('bone', thorn([s * (x + 0.06), y, z * 0.24], [s * (x - 0.05), y - 0.02, z * 0.42], 0.055, shade(SHELL, 1.12), 7)); }
    // the ribs before and behind, leaning out
    for (const z of SIDES) f.add('bone', tube([[s * 2.7, -0.2, z * 0.95], [s * 2.95, 1.6, z * 0.98], [s * 2.6, 3.4, z * 0.9], [s * 1.75, 4.7, z * 0.75], [s * 1.0, 5.35, z * 0.6]], (t) => 0.17 - 0.11 * t, { c: (t) => shade(OLD, 0.8 + 0.2 * t), sides: 11, step: 0.12, flat: 0.6 }));
    // the piles
    for (const [x, z, h, q] of [[3.45, 0.35, 3.3, 0.23], [3.95, -0.45, 2.35, 0.2], [3.3, -0.85, 1.5, 0.19]] as const) {
      const lean = r(-0.12, 0.12);
      f.add('rot', tube([[s * x, -0.3, z], [s * (x + lean * 0.5), h * 0.5, z], [s * (x + lean), h, z + 0.04]], (t) => q * (1 - 0.18 * t) * (t > 0.97 ? 0.8 : 1), { c: (t, a) => mix(shade(ROT, 0.85 + 0.2 * Math.cos(a * 3)), [0.4, 0.52, 0.36], Math.max(0, 0.55 - t * 1.3)), sides: 14, step: 0.14, skin: barky(Math.round(x * 10) + s, 0.12) }));
      for (let k = 0; k < 16; k++) { const a = r(0, 6.28); shells(s * x + Math.cos(a) * q * 0.96, r(0.05, h * 0.42), z + Math.sin(a) * q * 0.96, r(0.03, 0.075)); }
      f.add('hide', [0.86, 0.9].map((t) => tube(Array.from({ length: 13 }, (_, k): V3 => [s * (x + lean * t) + Math.cos(k * 0.55) * q * 1.02, h * t + k * 0.006, z + Math.sin(k * 0.55) * q * 1.02]), 0.03, { c: shade(BONE, 0.75), sides: 6, step: 0.08 })));
    }
    // the net, sagging from pile to rib
    const net = (u: number, v: number): V3 => [s * (2.75 + u * 0.75), 3.0 - v * 1.75 - Math.sin(u * Math.PI) * 0.35 * (0.4 + v), 0.98 - u * 0.4 + Math.sin(v * 3) * 0.08];
    for (let k = 0; k <= 7; k++) f.add('hide', [tube(Array.from({ length: 7 }, (_, i) => net((k / 7 + i / 14) % 1.0001, i / 6)).filter((_, i, l) => !i || Math.abs(l[i]![0] - l[i - 1]![0]) < 0.4), 0.011, { c: shade(BONE, 0.6), sides: 4, step: 0.2 }), tube(Array.from({ length: 6 }, (_, i) => net(i / 5, k / 7)), 0.011, { c: shade(BONE, 0.6), sides: 4, step: 0.2 })]);
    // coral and shell about the feet
    for (let k = 0; k < 9; k++) {
      const [x, z] = [s * r(2.05, 3.9), r(-1.2, 1.3)];
      const h = r(0.25, 0.75);
      for (let i = 0; i < 4; i++) f.add('rock', tube([[x, -0.05, z], [x + r(-0.1, 0.1), h * 0.5, z + r(-0.1, 0.1)], [x + r(-0.32, 0.32), h * r(0.7, 1.05), z + r(-0.25, 0.25)]], (t) => 0.055 - 0.025 * t, { c: shade(mix(SHELL, BASE.rust, 0.25), r(0.8, 1.1)), sides: 6, step: 0.09, skin: (t, a) => 1 + 0.18 * Math.sin(t * 40 + a * 2) }));
      f.add('rock', boulder(r(0.15, 0.4), r(0.08, 0.2), r(0.15, 0.35), x, 0, z, shade(DARK, 1.1), { seed: k * 3 + s, detail: 2 }));
    }
    for (let k = 0; k < 26; k++) { const [x, y] = line.at(r(0.02, 0.3), 0.32); shells(s * (x + r(-0.12, 0.16)), y, (k % 2 ? 1 : -1) * r(0.26, 0.31), r(0.03, 0.08)); }
  }
  // the lashing where the jaws cross
  f.add('hide', [0, 1, 2, 3, 4].map((k) => tube(Array.from({ length: 15 }, (_, i): V3 => [Math.cos(i * 0.45) * (0.27 - k * 0.012), 5.5 + k * 0.06 + i * 0.003, Math.sin(i * 0.45) * 0.27]), 0.034, { c: shade(BONE, 0.8), sides: 6, step: 0.08 })));
  // the tiara: tall, elliptic, worked with things half fish and half frog
  for (const z of SIDES) f.add('hide', tube([[0, 5.45, z * 0.24], [0, 5.2, z * 0.34], [0, 5.02, z * 0.36]], 0.014, { c: shade(BONE, 0.7), sides: 5, step: 0.06 }));
  const tiara = SIDES.map((z) => plate([[-0.34, 4.42], [0.34, 4.42], [0.4, 4.62], [0.36, 4.82], [0.24, 4.78], [0.2, 4.98], [0.09, 4.9], [0, 5.12], [-0.09, 4.9], [-0.2, 4.98], [-0.24, 4.78], [-0.36, 4.82], [-0.4, 4.62]], 0.05, z * 0.34, GOLD, { bevel: 0.015 }));
  f.add('hewn', tiara, { emissive: 0.12 });
  f.glow(carve([tiara[0]!], [circle(0, 4.66, 0.11), [[-0.28, 4.5], [0.28, 4.5]], spiral(-0.22, 4.64, 0.08, 1.4), spiral(0.22, 4.64, 0.08, -1.4)], 0.018, ANOMALY.green, { faces: [1] }));
  f.glow(carve([tiara[1]!], [circle(0, 4.66, 0.11), [[-0.28, 4.5], [0.28, 4.5]], spiral(-0.22, 4.64, 0.08, 1.4), spiral(0.22, 4.64, 0.08, -1.4)], 0.018, ANOMALY.green, { faces: [-1] }));
}
