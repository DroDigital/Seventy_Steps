/**
 * The things the side quests send one to fetch, as things one can turn in the hand (2026-12-27; data/errands.ts): each modelled from its own
 * line and from the tale it comes out of, as the curios are (curios.ts), and used both by the card that opens as it is taken up and by what
 * lies on the ground (errandFigures.ts). Three of them are sculptures, and are carved (carve.ts), which is done once for each, and off the
 * frame where it can be (errandCarveAhead.ts). Some are not quite still: `alive` says which piece moves, about what, and how; `live` moves it.
 * Render only.
 */

import * as THREE from 'three';
import { block, carve, cut, egg, heap, limb, melt, noting, strand, twin, type Cutting, type Solid } from './carve';
import { BLACK, BRASS, BRONZE, chance, GOLD, INK, IRON, LEATHER, p, PARCHMENT, ROPE, SILVER, slab, stain, STRAW, stroke, tube, V, warp, type Curio, type CurioPart } from './curioKit';
import { cyl, gem, jitter, lathe, merge, ring, rivet } from './lootKit';
import { box, tint } from './meshKit';
import { ANOMALY, mixRgb, scaleRgb, type Rgb } from './palette';
import { PLACE_FORMS } from './placeCurios';

export type Alive = 'stir' | 'turn' | 'lift' | 'wane' | 'tug';

export interface ErrandForm extends Curio {
  size: number; // how many times as large it lies on the ground
  on: 'stone' | 'ground'; // what it is set down on: a small thing on a flat stone, a large one on the ground itself
  lies?: readonly [x: number, y: number, z: number]; // how it is turned to lie there
  lift?: number; // metres (of its own size) its origin stands over what it lies on
  alive?: { parts: readonly number[]; way: Alive; about: readonly [number, number, number] };
}

/** Rows of a reckoning nobody can read: each mark two or three strokes of its own. */
function cipher(rows: number, columns: number, w: number, h: number, seed: number, put: (geo: THREE.BufferGeometry, x: number, y: number) => THREE.BufferGeometry): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const [dx, dy] = [w / columns, h / rows];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const i = r * columns + c + seed * 97;
    if (chance(i, 5) < 0.1 || (r === rows - 1 && c > columns * 0.6)) continue;
    const [x, y] = [-w / 2 + (c + 0.5) * dx + (chance(i, 1) - 0.5) * dx * 0.2, h / 2 - (r + 0.5) * dy];
    const kind = Math.floor(chance(i, 2) * 5);
    const s = Math.min(dx, dy) * 0.62;
    const bar = (a: number, l: number, ox: number, oy: number): THREE.BufferGeometry => put(box(s * 0.16, 0.0007, l, 0, 0, 0, INK).rotateY(a).translate(ox, 0, oy), x, y);
    out.push(bar(0.15, s, 0, 0));
    if (kind !== 1) out.push(bar(1.3 + chance(i, 3) * 0.5, s * 0.7, 0, kind % 2 ? -s * 0.34 : s * 0.3));
    if (kind > 2) out.push(bar(0.9, s * 0.55, s * 0.24, 0));
    if (kind === 1 || kind === 4) out.push(put(box(s * 0.22, 0.0007, s * 0.22, 0, 0, 0, INK), x + s * 0.34, y - s * 0.2));
  }
  return out;
}

/** A demijohn's glass, the liquor in it and its neck: `r` its half-width, `h` its height. */
const carboy = (r: number, h: number, glass: Rgb, liquor: Rgb, full: number): { glass: THREE.BufferGeometry; liquor: THREE.BufferGeometry } => ({
  glass: lathe([[0, 0.004], [r * 0.82, 0.004], [r * 0.97, h * 0.1], [r, h * 0.28], [r * 0.95, h * 0.46], [r * 0.74, h * 0.61], [r * 0.42, h * 0.71], [r * 0.25, h * 0.77], [r * 0.21, h * 0.83], [r * 0.21, h * 0.94], [r * 0.3, h * 0.955], [r * 0.3, h * 0.985], [r * 0.2, h]], glass, 22),
  liquor: lathe([[0, 0.008], [r * 0.78, 0.008], [r * 0.93, h * 0.11], [r * 0.955, h * 0.28], [r * 0.95 * Math.min(1, 1.55 - full), h * full], [0, h * full]], liquor, 20),
});

const JADE: Rgb = [0.43, 0.71, 0.51]; // the pale kind, that holds light: a darker green is black by night

/**
 * "...a crouching winged hound, or sphinx with a semi-canine face, and was exquisitely carved in antique Oriental fashion from a small piece
 * of green jade. The expression on its features was repellent in the extreme" (The Hound).
 */
function hound(cell: number): THREE.BufferGeometry {
  const body = melt(0.012,
    egg([0, 0.05, -0.022], 0.0265, 0.031, 0.029), // the haunch
    egg([0, 0.079, 0.004], 0.0215, 0.028, 0.024), // the chest
    limb([0, 0.092, 0.008], [0, 0.121, 0.019], 0.0165, 0.0135), // the neck
    twin(egg([0.0215, 0.045, -0.012], 0.0125, 0.0245, 0.024)), // the thighs
    twin(strand([[0.0125, 0.078, 0.02], [0.0145, 0.048, 0.031], [0.0145, 0.024, 0.034]], [0.0095, 0.0068, 0.0066])), // the forelegs
    twin(egg([0.0148, 0.0205, 0.0405], 0.0075, 0.0055, 0.0115)), // and its feet
    twin(egg([0.0255, 0.021, 0.012], 0.0082, 0.0058, 0.0165)),
  );
  const head = melt(0.005,
    egg([0, 0.1335, 0.0205], 0.0155, 0.0148, 0.0175),
    limb([0, 0.1305, 0.03], [0, 0.1255, 0.0535], 0.0098, 0.0062), // the muzzle
    egg([0, 0.1285, 0.0565], 0.0046, 0.0036, 0.0036), // the nose
    twin(limb([0.004, 0.1405, 0.034], [0.0125, 0.1435, 0.026], 0.0032, 0.0036)), // a brow drawn down over the eyes
    twin(strand([[0.0095, 0.143, 0.015], [0.0135, 0.159, 0.007], [0.0165, 0.171, -0.006]], [0.0058, 0.0044, 0.0014])), // the ears, laid back
    limb([0, 0.1185, 0.028], [0, 0.1135, 0.0485], 0.0062, 0.0036), // the jaw hung open
  );
  const mouth = cut(head, melt(0.002, twin(egg([0.0085, 0.1355, 0.0345], 0.0032, 0.0026, 0.0034)), limb([0, 0.1195, 0.036], [0, 0.118, 0.06], 0.0021, 0.0024)), 0.0014);
  const teeth = twin(heap(limb([0.0036, 0.1215, 0.053], [0.0036, 0.1168, 0.0535], 0.0011, 0.0004), limb([0.0046, 0.1222, 0.0465], [0.0046, 0.1188, 0.0465], 0.0009, 0.0004)));
  const plume = (i: number): Solid => { // the wings raised behind it, seven feathers hung from the arm that carries them, the longest at its end
    const u = i / 6;
    const root: P = [0.0165 + u * 0.0155, 0.1 + u * 0.052, -0.02 - u * 0.022];
    return strand([root, [root[0] + 0.007, root[1] - 0.012 + u * 0.006, root[2] - 0.022 - u * 0.006], [root[0] + 0.0085, root[1] - 0.036 + u * 0.016, root[2] - 0.034 - u * 0.012]], [0.0054, 0.0056, 0.0019]);
  };
  const wing = twin(melt(0.0032, strand([[0.0125, 0.088, -0.008], [0.0185, 0.112, -0.024], [0.0285, 0.14, -0.036], [0.0345, 0.16, -0.047]], [0.0086, 0.0072, 0.0058, 0.0036]), ...Array.from({ length: 7 }, (_, i) => plume(i))));
  const ribs = twin(heap(...[0, 1, 2, 3].map((i) => strand([[0.0205, 0.088 - i * 0.0075, 0.016 - i * 0.005], [0.0245, 0.08 - i * 0.0075, 0.002 - i * 0.005], [0.022, 0.073 - i * 0.0075, -0.01 - i * 0.004]], [0.0013, 0.0011]))));
  const tail = strand([[0, 0.034, -0.045], [0.022, 0.025, -0.052], [0.042, 0.022, -0.034], [0.0465, 0.021, -0.008], [0.041, 0.022, 0.018], [0.033, 0.0245, 0.033]], [0.0062, 0.0058, 0.0052, 0.0044, 0.0034, 0.0018]);
  const plinth = cut(melt(0.003, limb([0, 0.0085, -0.004], [0, 0.0086, -0.0039], 0.0001), block([0, 0.0082, -0.004], 0.051, 0.0082, 0.054, 0.0045)), heap(
    ...Array.from({ length: 14 }, (_, i) => { // the inscription round the base, in characters nobody has put a name to
      const front = i < 7;
      const u = (i % 7) * 0.0135 - 0.0405;
      const turn = chance(i, 1) * 1.4 - 0.7;
      const [a, b] = [Math.sin(turn) * 0.0038, Math.cos(turn) * 0.0044];
      return front ? limb([u - a, 0.0085 - b, 0.0505], [u + a, 0.0085 + b, 0.0505], 0.0011) : limb([0.0515, 0.0085 - b, u - a - 0.004], [0.0515, 0.0085 + b, u + a - 0.004], 0.0011);
    }),
    ...Array.from({ length: 7 }, (_, i) => limb([-0.0515, 0.0045, i * 0.0135 - 0.0445], [-0.0515, 0.0125, i * 0.0135 - 0.041], 0.0011)),
  ), 0.0012);
  const whole = heap(melt(0.0035, cut(body, ribs, 0.002), wing), melt(0.003, mouth, limb([0, 0.118, 0.012], [0, 0.124, 0.018], 0.0125)), teeth, tail, plinth);
  return carve(whole, [[-0.062, -0.002, -0.092], [0.062, 0.178, 0.068]], cell, (at, n, open) => {
    const vein = Math.sin(at.x * 90 + at.y * 46 + 2.4 * Math.sin(at.z * 70 + at.y * 30));
    const c = mixRgb(JADE, vein > 0 ? [0.68, 0.87, 0.7] : [0.2, 0.48, 0.36], Math.abs(vein) ** 3 * 0.5);
    return mixRgb(c, [0.82, 0.96, 0.82], Math.max(0, open - 0.72) * (0.5 + 0.5 * n.y)); // its edges worn pale by hands, and it lets the light in
  });
}

/**
 * "...young with the youth that is outside time, and with beauteous bearded face, curved, smiling lips, Olympian brow, and dense locks waving
 * and poppy-crowned" (Hypnos): its eyes closed, the name under it in the letters of Attica.
 */
function sleeper(cell: number): THREE.BufferGeometry {
  const skull = melt(0.02,
    egg([0, 0.171, -0.01], 0.0465, 0.049, 0.055),
    egg([0, 0.148, 0.011], 0.0375, 0.05, 0.0375), // the face
    egg([0, 0.1175, 0.0225], 0.0215, 0.0175, 0.0195), // the jaw
    limb([0, 0.082, -0.008], [0, 0.125, -0.006], 0.0305, 0.0285), // the neck
    twin(limb([0.0095, 0.082, 0.016], [0.0305, 0.128, -0.014], 0.0065, 0.0075)), // and the cords of it
  );
  const face = melt(0.0055, skull,
    twin(egg([0.0205, 0.1395, 0.0315], 0.0125, 0.0115, 0.0095)), // the cheeks
    twin(strand([[0.0035, 0.1625, 0.0468], [0.0145, 0.1652, 0.0442], [0.0285, 0.161, 0.0335]], [0.0036, 0.0036, 0.0028])), // the brow
    strand([[0, 0.1635, 0.0462], [0, 0.152, 0.0522], [0, 0.1412, 0.0582]], [0.0042, 0.0044, 0.0054]), // the nose, straight from the brow as theirs are
    twin(egg([0.0052, 0.1405, 0.0528], 0.0036, 0.0032, 0.0042)),
  );
  const eyes = melt(0.0016, cut(face, twin(egg([0.0158, 0.1535, 0.0505], 0.0098, 0.0056, 0.0085)), 0.006), twin(egg([0.0158, 0.1532, 0.0398], 0.0093, 0.0063, 0.0078)));
  const lids = cut(eyes, twin(strand([[0.0072, 0.1512, 0.0472], [0.0115, 0.1492, 0.0484], [0.0165, 0.1486, 0.048], [0.0235, 0.1506, 0.0438]], [0.0008, 0.001, 0.001, 0.0007])), 0.0012);
  const lips = melt(0.0016,
    twin(strand([[0, 0.1292, 0.0512], [0.0048, 0.1302, 0.0502], [0.0125, 0.1292, 0.0445]], [0.0026, 0.0026, 0.001])),
    twin(strand([[0, 0.1248, 0.0502], [0.005, 0.1253, 0.0488], [0.0115, 0.1283, 0.0448]], [0.003, 0.0029, 0.0011])),
  );
  const cheek = (a: number, y: number): number => { // how far out from the middle of the head its skin lies, at a height and to a side
    const at = Math.max(y, 0.106); // (the beard hangs on under the chin as it stands before it)
    let r = 0.06;
    for (let k = 0; k < 14; k++) r -= face.at(Math.sin(a) * r, at, Math.cos(a) * r + 0.006) * 0.8;
    return r;
  };
  const curls: Solid[] = [];
  for (let i = 0; i < 76; i++) { // the beard, in small close curls from ear to ear, four deep
    const low = Math.floor(i / 19);
    const u = ((i % 19) + (low % 2) * 0.5) / 9.25 - 1;
    const a = u * (1.5 - low * 0.09);
    const y = 0.1178 - low * 0.0066 + Math.abs(u) ** 1.6 * (0.041 - low * 0.0012);
    const r = cheek(a, y) + 0.0004;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r + 0.006];
    const t = i * 2.1;
    curls.push(strand([[x, y, z], [x + Math.cos(t) * 0.0032, y - 0.0034, z + 0.0024 * Math.cos(a)], [x + Math.cos(t + 1.8) * 0.003, y - 0.0074, z + 0.0004]], [0.0043, 0.0039, 0.0024]));
  }
  const lip = twin(strand([[0.0012, 0.1334, 0.0506], [0.0112, 0.1326, 0.0474], [0.0178, 0.1262, 0.0424], [0.0196, 0.1205, 0.0392]], [0.0021, 0.0025, 0.0026, 0.002])); // and what grows over the lip
  const locks: Solid[] = [];
  for (let i = 0; i < 17; i++) { // the hair, combed down from the crown of the head to the wreath...
    const a = (i / 17) * Math.PI * 2 + 0.1;
    locks.push(strand(Array.from({ length: 6 }, (_, k): [number, number, number] => {
      const down = 0.07 + 0.2 * k;
      const b = a + Math.sin(down * 4.2 + i * 1.9) * 0.07 + down * 0.25;
      return [Math.sin(b) * Math.sin(down) * 0.0485, 0.171 + Math.cos(down) * 0.0515, Math.cos(b) * Math.sin(down) * 0.0575 - 0.0105];
    }), [0.0052, 0.0062, 0.0072, 0.008, 0.0084, 0.0078]));
  }
  const falls = [ // ...and from under it in three falls, waving, one behind another, leaving the face open: how many locks, from what height and how far out, how long, how much further out at the end, how far round to the front (1 over the brow), and how thick
    { n: 17, y: 0.2, r: 0.0415, long: 0.036, out: 0.0135, open: 1, thick: 1 },
    { n: 19, y: 0.18, r: 0.0535, long: 0.043, out: -0.003, open: 0.5, thick: 0.92 },
    { n: 17, y: 0.163, r: 0.0485, long: 0.047, out: -0.011, open: 0.22, thick: 0.9 },
  ];
  for (const f of falls) for (let i = 0; i < f.n; i++) {
    const a = ((i + f.n * 0.031) / f.n) * Math.PI * 2;
    const front = Math.cos(a);
    if (front > f.open) continue;
    const long = front > 0.52 ? 0.018 : f.long + 0.005 * Math.sin(i * 2.7 + f.n);
    locks.push(strand(Array.from({ length: 6 }, (_, k): [number, number, number] => {
      const u = k / 5;
      const r = f.r + f.out * u + 0.003 * Math.sin(u * Math.PI) + 0.004 * u ** 4; // (its end turned out)
      const b = a + Math.sin(u * 7 + i * 1.9 + f.n) * 0.1 * (0.35 + u);
      return [Math.sin(b) * r * 0.93, f.y - long * u, Math.cos(b) * r * (front > 0 ? 0.98 : 1.1) - 0.0085];
    }), [0.0086, 0.009, 0.0084, 0.0076, 0.0062, 0.0036].map((w) => w * f.thick)));
  }
  const crown: Solid[] = [];
  for (let i = 0; i < 12; i++) { // poppy heads, each with its little star, and a leaf between
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const [x, y, z] = [Math.sin(a) * 0.053, 0.1935 + 0.006 * Math.cos(a), Math.cos(a) * 0.06 - 0.008];
    const n = [Math.sin(a), 0.35, Math.cos(a)] as const;
    crown.push(egg([x, y, z], 0.0072), limb([x + n[0] * 0.0065, y + 0.0035, z + n[2] * 0.0065], [x + n[0] * 0.0098, y + 0.005, z + n[2] * 0.0098], 0.0046, 0.0052));
    const b = a + 0.26;
    crown.push(limb([Math.sin(b) * 0.052, 0.1905, Math.cos(b) * 0.059 - 0.008], [Math.sin(b + 0.14) * 0.055, 0.197, Math.cos(b + 0.14) * 0.062 - 0.008], 0.0042, 0.0012));
  }
  const ears = twin(egg([0.0455, 0.15, -0.002], 0.0045, 0.0095, 0.0065));
  const foot = melt(0.003, block([0, 0.033, -0.006], 0.049, 0.0125, 0.042, 0.002), limb([0, 0.048, -0.006], [0, 0.066, -0.006], 0.035, 0.0235), egg([0, 0.0725, -0.006], 0.031, 0.0055, 0.031), egg([0, 0.086, -0.004], 0.0355, 0.0115, 0.0365));
  const whole = heap(melt(0.0025, lids, lips, ears), melt(0.002, ...curls, lip), melt(0.0016, ...locks), melt(0.0012, ...crown), foot);
  return carve(whole, [[-0.07, 0.018, -0.084], [0.07, 0.24, 0.072]], cell, (at, _n, open) => {
    const vein = Math.abs(Math.sin(at.x * 34 + at.y * 21 + 1.7 * Math.sin(at.y * 40 + at.z * 33)));
    const old = mixRgb([0.93, 0.9, 0.84], [0.62, 0.56, 0.47], Math.max(0, 0.75 - open) * 0.9); // ages of dust in the folds
    return vein < 0.05 ? mixRgb(old, [0.62, 0.64, 0.68], 0.5) : old;
  }, 5);
}

/** The letters of a name, cut in strokes: each a list of lines on a square one high. */
const ATTIC: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  Υ: [[-0.32, 1, 0, 0.5], [0.32, 1, 0, 0.5], [0, 0.5, 0, 0]],
  Π: [[-0.3, 0, -0.3, 1], [-0.36, 1, 0.36, 1], [0.3, 1, 0.3, 0]],
  Ν: [[-0.3, 0, -0.3, 1], [-0.3, 1, 0.3, 0], [0.3, 0, 0.3, 1]],
  Ο: [[-0.34, 0.5, 0, 1], [0, 1, 0.34, 0.5], [0.34, 0.5, 0, 0], [0, 0, -0.34, 0.5]],
  Σ: [[0.3, 1, -0.3, 1], [-0.3, 1, 0.08, 0.5], [0.08, 0.5, -0.3, 0], [-0.3, 0, 0.3, 0]],
};
type P = readonly [number, number, number];
const lettering = (word: string, high: number, z: number, y: number, c: Rgb): THREE.BufferGeometry[] =>
  [...word].flatMap((l, i) => ATTIC[l]!.map(([x0, y0, x1, y1]) => {
    const [dx, dy] = [(x1 - x0) * high * 0.8, (y1 - y0) * high];
    return box(Math.hypot(dx, dy) + high * 0.12, high * 0.15, 0.0016, 0, 0, 0, c).rotateZ(Math.atan2(dy, dx)).translate((i - (word.length - 1) / 2) * high * 1.02 + ((x0 + x1) / 2) * high * 0.8, y + ((y0 + y1) / 2) * high, z);
  }));

/** "...a sea-green stone idol chiselled in the likeness of Bokrug, the great water-lizard" (The Doom That Came to Sarnath). */
function lizard(cell: number): THREE.BufferGeometry {
  const trunk = melt(0.014, strand([[0, 0.047, -0.03], [0, 0.056, -0.004], [0, 0.068, 0.018], [0, 0.083, 0.03]], [0.0235, 0.026, 0.0215, 0.0165]), egg([0, 0.04, -0.006], 0.027, 0.018, 0.031));
  const head = melt(0.006,
    egg([0, 0.098, 0.039], 0.0225, 0.0145, 0.0225),
    egg([0, 0.0935, 0.055], 0.0178, 0.0092, 0.0145), // a broad flat snout
    twin(egg([0.0142, 0.1085, 0.0405], 0.0086, 0.0082, 0.0086)), // the eyes stand out of the skull
  );
  const lips = twin(strand([[0, 0.0905, 0.0692], [0.0095, 0.0905, 0.0655], [0.0168, 0.0915, 0.0555], [0.0205, 0.0945, 0.0425]], [0.0027, 0.0028, 0.0025, 0.0016]));
  const mouth = cut(melt(0.0022, head, lips), twin(strand([[0, 0.0928, 0.073], [0.0105, 0.0928, 0.068], [0.0195, 0.0942, 0.056], [0.0222, 0.0965, 0.044]], [0.0011, 0.0011, 0.0011, 0.0009])), 0.0008);
  const eyes = twin(cut(egg([0.0178, 0.1105, 0.0432], 0.0056), limb([0.0245, 0.107, 0.0465], [0.0245, 0.1145, 0.0445], 0.0012), 0.0008));
  const frill = twin(heap(...[0, 1, 2, 3].map((i) => limb([0.0185, 0.0985 - i * 0.004, 0.024], [0.0345 - i * 0.0012, 0.112 - i * 0.0125, 0.0085 - i * 0.001], 0.0029, 0.0016)), melt(0.004, ...[0, 1, 2, 3].map((i) => limb([0.0185, 0.0985 - i * 0.004, 0.0235], [0.0305 - i * 0.0012, 0.1085 - i * 0.0115, 0.011 - i * 0.001], 0.0014, 0.0011)))));
  const fore = twin(melt(0.004, strand([[0.0185, 0.063, 0.02], [0.0365, 0.05, 0.0155], [0.0345, 0.0265, 0.031]], [0.0102, 0.0085, 0.0064]), ...[-1, 0, 1].map((k) => limb([0.0345, 0.0235, 0.032], [0.0345 + k * 0.0085, 0.0205, 0.0465 - Math.abs(k) * 0.0028], 0.0044, 0.0024))));
  const hind = twin(melt(0.005, egg([0.026, 0.042, -0.0235], 0.0142, 0.0165, 0.0215), strand([[0.034, 0.038, -0.012], [0.0415, 0.0265, -0.0225], [0.04, 0.0225, -0.004]], [0.0098, 0.0078, 0.0058]), ...[-1, 0, 1].map((k) => limb([0.04, 0.0222, -0.002], [0.0405 + k * 0.0078, 0.02, 0.0125 - Math.abs(k) * 0.0025], 0.0042, 0.0022))));
  const tail = strand([[0, 0.041, -0.045], [-0.017, 0.029, -0.0575], [-0.041, 0.0245, -0.0465], [-0.0525, 0.023, -0.019], [-0.0525, 0.0225, 0.011], [-0.044, 0.0225, 0.036], [-0.0225, 0.0225, 0.0505], [0.001, 0.0225, 0.0535]], [0.0172, 0.0135, 0.011, 0.0092, 0.0076, 0.0062, 0.0044, 0.0018]);
  const crest = heap(...Array.from({ length: 11 }, (_, i) => {
    const u = i / 10;
    const [y, z] = [0.066 + 0.0465 * u ** 0.8 - 0.012 * (1 - u) ** 2, -0.041 + u * 0.066];
    const s = 0.7 + 0.5 * Math.sin(u * Math.PI);
    return limb([0, y, z], [0, y + 0.0125 * s, z - 0.0085 * s], 0.0036 * s, 0.0009);
  }));
  const plinth = cut(block([0, 0.0095, -0.002], 0.058, 0.0095, 0.0605, 0.0028), heap(limb([-0.054, 0.0098, 0.0588], [0.054, 0.0098, 0.0588], 0.0009), ...Array.from({ length: 9 }, (_, i) => limb([-0.046 + i * 0.0115, 0.0055 + (i % 2) * 0.0082, 0.0588], [-0.0405 + i * 0.0115, 0.0055 + ((i + 1) % 2) * 0.0082, 0.0588], 0.0009))), 0.001);
  const whole = heap(melt(0.0035, trunk, mouth, fore, hind, tail), eyes, frill, crest, plinth);
  return carve(whole, [[-0.07, -0.002, -0.08], [0.07, 0.132, 0.082]], cell, (at, n, open) => {
    const scale = Math.sin(at.x * 420) * Math.sin(at.y * 400 + at.z * 300);
    const c = mixRgb([0.3, 0.58, 0.5], [0.16, 0.36, 0.36], 0.5 + 0.5 * Math.sin(at.x * 40 + at.z * 55 + at.y * 25));
    return mixRgb(scaleRgb(c, 1 + 0.16 * scale * (at.y > 0.022 ? 1 : 0)), [0.66, 0.86, 0.74], Math.max(0, open - 0.76) * (0.6 + 0.4 * n.y));
  }, 5);
}

const FORMS: Readonly<Record<string, (fine: boolean) => ErrandForm>> = {
  /** A demijohn in its basket, the straw it was packed in standing up out of it, and rime grown over the glass. */
  ammonia: () => {
    const rings = Array.from({ length: 10 }, (_, k) => {
      const r = 0.0545 + 0.017 * Math.sin((k / 9) * 1.45);
      const at = Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const rr = r + 0.0034 * Math.cos(a * 9 + k * Math.PI);
        return V(Math.cos(a) * rr, 0.006 + k * 0.0105, Math.sin(a) * rr);
      });
      return tube(at, 0.0052, jitter([0.56, 0.4, 0.22], k * 3, 0.18), 5, 72, 1, true);
    });
    const posts = Array.from({ length: 18 }, (_, i) => {
      const a = ((i + 0.5) / 18) * Math.PI * 2;
      return tube([V(Math.cos(a) * 0.0545, 0, Math.sin(a) * 0.0545), V(Math.cos(a) * 0.066, 0.05, Math.sin(a) * 0.066), V(Math.cos(a) * 0.0715, 0.108, Math.sin(a) * 0.0715)], 0.0026, [0.42, 0.29, 0.16], 4, 8);
    });
    const rim = [tint(new THREE.TorusGeometry(0.0715, 0.0062, 6, 34).rotateX(Math.PI / 2), [0.5, 0.35, 0.19]).translate(0, 0.107, 0), ...[-1, 1].map((s) => tint(new THREE.TorusGeometry(0.0205, 0.0048, 5, 14, Math.PI), [0.5, 0.35, 0.19]).rotateY(Math.PI / 2).translate(s * 0.072, 0.11, 0))];
    const straw = Array.from({ length: 46 }, (_, i) => {
      const a = i * 2.39996;
      const [r, l] = [0.055 + 0.012 * chance(i), 0.035 + 0.03 * chance(i, 1)];
      return box(0.0021, l, 0.0021, 0, l / 2, 0, jitter(STRAW, i, 0.22)).rotateZ(-0.3 - 0.75 * chance(i, 2)).rotateY(-a + (chance(i, 3) - 0.5)).translate(Math.cos(a) * r, 0.09, Math.sin(a) * r);
    });
    const { glass, liquor } = carboy(0.0585, 0.205, [0.72, 0.86, 0.9], [0.7, 0.84, 0.86], 0.5);
    const frost: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 90; i++) { // needles standing off the shoulder and the neck
      const u = chance(i, 4);
      const y = 0.112 + u * 0.066;
      const r = u < 0.35 ? 0.0485 - u * 0.07 : u < 0.6 ? 0.024 - (u - 0.35) * 0.035 : 0.0145;
      const a = i * 2.39996;
      const l = 0.0055 + 0.0085 * chance(i, 5);
      frost.push(gem(0.0021 + 0.0018 * chance(i, 6), l / 0.0036, jitter([0.9, 0.96, 1], i, 0.08)).rotateZ(-1.1 - 0.5 * chance(i, 7)).rotateY(-a).translate(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const cork = [cyl(0.0108, 0.0125, 0.026, [0.5, 0.36, 0.22], 10).translate(0, 0.212, 0), ...[0, 1].map((k) => tube([V(-0.0165, 0.194, 0), V(-0.0125, 0.218, 0), V(0, 0.227, 0), V(0.0125, 0.218, 0), V(0.0165, 0.194, 0)], 0.0012, IRON, 4, 16).rotateY(k * 1.4))];
    const tag = [box(0.03, 0.043, 0.0016, 0, -0.026, 0, PARCHMENT), ...[0, 1, 2, 3].map((k) => box(0.021 - k * 0.003, 0.0021, 0.0006, -0.001 * k, -0.0155 - k * 0.0068, 0.0011, INK))].map((g) => g.rotateX(-0.42).rotateY(0.25).translate(0.013, 0.184, 0.037));
    return {
      parts: [p('wood', [...rings, ...posts, ...rim]), p('cloth', straw), p('liquid', liquor), p('glow', frost, 0.62), p('leather', cork), p('cloth', [...tag, tube([V(0.012, 0.188, 0.012), V(0.02, 0.186, 0.026), V(0.013, 0.182, 0.037)], 0.0012, ROPE, 4, 8)]), p('glass', glass)],
      pose: { way: 'stand', spin: 'round', from: 0.2, pitch: 0.2 }, size: 2.1, on: 'ground',
    };
  },
  /** A sheet folded in on itself, its black seal in two pieces and stuck down again. */
  counts_paper: () => {
    const [w, h] = [0.158, 0.104];
    const flap = (pts: readonly [number, number][], z: number, c: Rgb): THREE.BufferGeometry => {
      const s = new THREE.Shape();
      pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
      return slab(s, 0.0022, 0.0006, c).translate(0, 0, z);
    };
    const old = (g: THREE.BufferGeometry): THREE.BufferGeometry => stain(g, (x, y, _z, was) => mixRgb(was, [0.5, 0.35, 0.2], Math.min(0.75, Math.max(0, Math.max(Math.abs(x) / (w / 2), Math.abs(y) / (h / 2)) - 0.78) * 2.6 + 0.16 * (0.5 + 0.5 * Math.sin(x * 130 + y * 210)))));
    const sheet = [
      box(w, h, 0.0055, 0, 0, 0, PARCHMENT), box(w - 0.003, h - 0.002, 0.0055, 0.0012, -0.001, -0.0042, scaleRgb(PARCHMENT, 0.82)),
      flap([[-w / 2, -h / 2], [-w / 2, h / 2], [-w * 0.17, h * 0.12], [-w * 0.17, -h * 0.12]], 0.0042, scaleRgb(PARCHMENT, 0.94)), flap([[w / 2, -h / 2], [w / 2, h / 2], [w * 0.17, h * 0.12], [w * 0.17, -h * 0.12]], 0.0042, scaleRgb(PARCHMENT, 0.94)),
      flap([[-w / 2, -h / 2], [w / 2, -h / 2], [w * 0.13, h * 0.09], [-w * 0.13, h * 0.09]], 0.0062, scaleRgb(PARCHMENT, 1.02)), flap([[-w / 2, h / 2], [w / 2, h / 2], [w * 0.1, -h * 0.13], [-w * 0.1, -h * 0.13]], 0.0086, scaleRgb(PARCHMENT, 1.08)),
    ].map(old);
    const wax: Rgb = [0.13, 0.11, 0.13];
    const half = (s: 1 | -1): THREE.BufferGeometry[] => { // the seal, snapped across, its edge run out as wax runs
      const run = (a: number): number => 1 + 0.1 * Math.sin(a * 3 + 1) + 0.055 * Math.sin(a * 7 + 0.4) + 0.03 * Math.sin(a * 13);
      const from = (s > 0 ? 0 : Math.PI) - 0.42;
      const lay = (v: THREE.Vector3): void => void v.set(v.x * run(Math.atan2(v.y, v.x)), v.y * run(Math.atan2(v.y, v.x)), v.z);
      const cake = warp(tint(new THREE.CylinderGeometry(0.0195, 0.0245, 0.0052, 30, 1, false, from + Math.PI / 2, Math.PI).rotateX(Math.PI / 2), wax), lay);
      const lip = warp(tint(new THREE.TorusGeometry(0.0208, 0.0034, 6, 26, Math.PI), scaleRgb(wax, 1.5)).rotateZ(from).translate(0, 0, 0.0016), lay);
      const broken = Array.from({ length: 7 }, (_, i) => gem(0.0019 + 0.0012 * chance(i, 31), 1.1, scaleRgb(wax, 2.1)).translate((-0.017 + i * 0.0057) * Math.cos(from), (-0.017 + i * 0.0057) * Math.sin(from), 0.0016)); // the snapped edge, bright where it is new
      return [cake, lip, ...broken].map((q) => q.rotateZ(s * 0.13).translate(-Math.sin(from) * 0.0026 * (s > 0 ? 1 : 1), Math.cos(from) * 0.0026, 0.0128 + (s > 0 ? 0.0012 : 0)));
    };
    const pale: Rgb = [0.36, 0.33, 0.37];
    const device = [box(0.0098, 0.0145, 0.0022, 0, -0.0012, 0, pale), box(0.0138, 0.0026, 0.0024, 0, -0.0085, 0, pale), box(0.0128, 0.0026, 0.0024, 0, 0.0062, 0, pale), ...[-1, 0, 1].map((k) => box(0.0027, 0.0032, 0.0024, k * 0.0046, 0.0088, 0, pale)), box(0.0026, 0.0056, 0.003, 0, -0.0052, 0.0002, scaleRgb(wax, 0.5)), box(0.0013, 0.0036, 0.003, 0, 0.0016, 0.0002, scaleRgb(wax, 0.5))].map((g) => g.scale(1.22, 1.22, 1).translate(0.0005, 0, 0.0172)); // a tower: the house's arms
    const silk: Rgb = [0.34, 0.09, 0.12];
    const tail = (s: 1 | -1): THREE.BufferGeometry[] => Array.from({ length: 6 }, (_, i) => box(0.0092, 0.0112, 0.0009, 0, 0, 0, jitter(silk, i + s, 0.16)).rotateX(i % 2 ? 0.34 : -0.3).rotateZ(s * (0.2 + i * 0.035)).translate(s * (0.0052 + i * 0.0025), -0.0235 - i * 0.0102, 0.0116 + (i % 2) * 0.0012));
    const ribbon = [box(0.0115, h + 0.002, 0.0014, 0, 0, 0.0099, scaleRgb(silk, 0.72)), ...tail(1), ...tail(-1)];
    const hand = [0, 1].flatMap((row) => Array.from({ length: 7 }, (_, i) => stroke(Array.from({ length: 5 }, (_, k) => [-0.069 + i * 0.0068 + k * 0.0014, -0.034 - row * 0.0085 + (k % 2 ? 0.0024 : -0.0008) * (0.6 + chance(i, row))] as const), 0.00052, INK, (x, y) => V(x, y, 0.0078))));
    return {
      parts: [p('cloth', sheet), p('cloth', hand), p('leather', ribbon), p('metal', [...half(1), ...half(-1)]), p('metal', device)],
      pose: { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.12, fill: 0.94 }, size: 1.5, on: 'stone', lies: [-Math.PI / 2, 0, 0.18], lift: 0.007,
    };
  },
  /** A signals telephone out of the war: the lid thrown back, the receiver across it, the crank at its side and the wire going off. */
  field_telephone: () => {
    const [w, h, d] = [0.152, 0.094, 0.092];
    const oak: Rgb = [0.47, 0.33, 0.19];
    const wood = [box(w, h, d, 0, h / 2, 0, oak), ...[0.024, 0.05, 0.075].map((y, i) => box(w + 0.001, 0.0018, d + 0.001, 0, y, 0, scaleRgb(oak, 0.55 + i * 0.02)))];
    const lid = [box(w, 0.018, d, 0, 0, d / 2, scaleRgb(oak, 0.9)), box(w - 0.016, 0.0024, d - 0.016, 0, -0.0092, d / 2, [0.78, 0.7, 0.52]), ...Array.from({ length: 6 }, (_, k) => box(w - 0.05 - (k % 3) * 0.018, 0.0008, 0.0032, -0.008, -0.0108, 0.018 + k * 0.0105, INK))].map((g) => g.rotateX(-1.86).translate(0, h + 0.006, -d / 2 - 0.004));
    const deck = [box(w - 0.012, 0.004, d - 0.012, 0, h + 0.001, 0, [0.1, 0.1, 0.12])];
    const brass: THREE.BufferGeometry[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.007, h - 0.007]) brass.push(box(0.022, 0.015, 0.0034, sx * (w / 2 - 0.0095), y, sz * (d / 2 + 0.0008), BRASS), box(0.0034, 0.015, 0.022, sx * (w / 2 + 0.0008), y, sz * (d / 2 - 0.0095), BRASS), rivet(0.0024, GOLD).translate(sx * (w / 2 - 0.009), y, sz * (d / 2 + 0.0028)));
    for (const x of [-0.034, 0.034]) brass.push(lathe([[0.0175, 0], [0.017, 0.005], [0.0125, 0.0108], [0.005, 0.0134], [0, 0.0138]], x > 0 ? BRASS : GOLD, 16).translate(x, h + 0.004, -0.022), rivet(0.0032, IRON).translate(x, h + 0.018, -0.022)); // the two bells
    brass.push(cyl(0.0028, 0.0028, 0.018, IRON, 6).translate(0, h + 0.011, -0.022), rivet(0.0042, IRON).translate(0, h + 0.021, -0.022)); // and the hammer between them
    for (const x of [-0.058, 0.058]) brass.push(cyl(0.0052, 0.0052, 0.012, BRASS, 8).translate(x, h + 0.008, 0.026), cyl(0.0066, 0.0066, 0.004, GOLD, 8).translate(x, h + 0.0145, 0.026)); // the posts the wires are screwed to
    for (const x of [-0.042, 0.042]) brass.push(...[-1, 1].map((s) => box(0.006, 0.019, 0.0042, x, h + 0.0125, 0.012 + s * 0.0125, BRONZE)));
    const crank = [cyl(0.0125, 0.0125, 0.006, BRASS, 14).rotateZ(Math.PI / 2).translate(w / 2 + 0.003, 0.054, 0.006), cyl(0.0045, 0.0045, 0.02, IRON, 8).rotateZ(Math.PI / 2).translate(w / 2 + 0.014, 0.054, 0.006), box(0.0058, 0.05, 0.0105, 0, 0.0205, 0, IRON).rotateX(0.7).translate(w / 2 + 0.0245, 0.054, 0.006), cyl(0.0058, 0.0066, 0.026, BLACK, 10).rotateZ(Math.PI / 2).translate(w / 2 + 0.041, 0.087, 0.034)];
    const hard: Rgb = [0.15, 0.13, 0.15];
    const cup = (x: number, out: number): THREE.BufferGeometry[] => [lathe([[0.0085, 0], [0.0145, -0.006], [0.0205, -0.017], [0.0208, -0.022], [0.017, -0.0225], [0, -0.019]], hard, 16).rotateZ(out * 0.12).translate(x, h + 0.046, 0.012), ring(0.0195, 0.0018, SILVER, 18).translate(x, h + 0.0262, 0.012)];
    const handset = [tube([V(-0.057, h + 0.045, 0.012), V(-0.036, h + 0.0525, 0.012), V(0, h + 0.0535, 0.012), V(0.036, h + 0.0525, 0.012), V(0.057, h + 0.045, 0.012)], 0.0078, hard, 8, 26), ...cup(-0.058, 1), ...cup(0.058, -1)];
    const cord = tube(Array.from({ length: 60 }, (_, i) => {
      const u = i / 59;
      const a = u * 60;
      const [x, y, z] = [-0.062 - 0.03 * Math.sin(u * Math.PI), h + 0.036 - u * 0.074, 0.014 + u * 0.028];
      return V(x + Math.cos(a) * 0.0042, y + Math.sin(a) * 0.0042, z);
    }), 0.0017, hard, 4, 150);
    const wires = [-1, 1].map((s) => tube([V(s * 0.058, h + 0.012, 0.028), V(s * 0.07, h - 0.02, d / 2 + 0.012), V(0.03 + s * 0.022, 0.006, d / 2 + 0.034), V(0.075, 0.003, d / 2 + 0.05 + s * 0.006), V(0.14, 0.003, d / 2 + 0.036 + s * 0.007), V(0.19, 0.003, d / 2 + 0.062 + s * 0.004)], 0.0019, s > 0 ? [0.2, 0.17, 0.14] : [0.34, 0.15, 0.12], 4, 60));
    const strap = tube([V(-w / 2 - 0.003, 0.086, -0.02), V(-w / 2 - 0.028, 0.052, -0.03), V(-w / 2 - 0.036, 0.012, -0.004), V(-w / 2 - 0.024, 0.004, 0.034)], 0.0058, LEATHER, 5, 24);
    const stencil = [box(0.034, 0.0036, 0.0006, -0.022, 0.0605, d / 2 + 0.0008, [0.82, 0.78, 0.66]), box(0.022, 0.0036, 0.0006, -0.028, 0.0665 - 0.013, d / 2 + 0.0008, [0.82, 0.78, 0.66]), ...Array.from({ length: 5 }, (_, i) => box(0.0032, 0.0125, 0.0006, 0, 0.0062, 0, [0.82, 0.78, 0.66]).rotateZ((i / 5) * Math.PI * 2).translate(0.034, 0.0585, d / 2 + 0.0008))];
    return {
      parts: [p('wood', [...wood, ...lid]), p('leather', [...deck, strap]), p('metal', brass), p('metal', crank), p('leather', [...handset, cord]), p('leather', wires), p('cloth', stencil)],
      pose: { way: 'stand', spin: 'sway', from: 0.5, pitch: 0.3 }, size: 1.9, on: 'ground',
    };
  },
  /** A barn lantern that has stood in something hotter than any fire, and slumped where it stood. */
  merwins_lantern: () => {
    const sag = (v: THREE.Vector3): void => {
      const t = Math.max(0, v.y / 0.2);
      const a = Math.atan2(v.z, v.x);
      const swell = 1 + 0.34 * Math.exp(-(((v.y - 0.018) / 0.026) ** 2)) * (0.6 + 0.4 * Math.sin(a * 2 + 0.7)) + 0.1 * t * Math.sin(a * 3 + 2 + v.y * 40);
      v.x = v.x * swell + 0.052 * t ** 1.7;
      v.z = v.z * swell - 0.024 * t ** 2;
      v.y *= 1 - 0.13 * t * (0.5 + 0.5 * Math.sin(a + 0.4)) - 0.05 * t;
    };
    const rust = (g: THREE.BufferGeometry): THREE.BufferGeometry => stain(g, (x, y, z, was) => mixRgb(was, [0.42, 0.22, 0.13], Math.max(0, 0.5 * Math.sin(x * 160 + z * 90) * Math.sin(y * 120 + 1))));
    const iron: Rgb = [0.27, 0.26, 0.29];
    const bits = [
      lathe([[0, 0], [0.047, 0], [0.05, 0.006], [0.05, 0.03], [0.044, 0.038], [0.022, 0.044], [0.022, 0.05], [0.036, 0.053], [0.036, 0.058], [0, 0.06]], iron, 22),
      lathe([[0.03, 0.132], [0.041, 0.134], [0.043, 0.14], [0.03, 0.152], [0.024, 0.158], [0.027, 0.162], [0.026, 0.172], [0.014, 0.181], [0, 0.183]], iron, 20),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.2;
        return tube([V(Math.cos(a) * 0.036, 0.054, Math.sin(a) * 0.036), V(Math.cos(a) * 0.049, 0.076, Math.sin(a) * 0.049), V(Math.cos(a) * 0.047, 0.114, Math.sin(a) * 0.047), V(Math.cos(a) * 0.036, 0.136, Math.sin(a) * 0.036)], 0.0029, scaleRgb(iron, 1.15), 5, 16);
      }),
      ...[0.078, 0.108].map((y) => tint(new THREE.TorusGeometry(0.0495, 0.0026, 5, 26).rotateX(Math.PI / 2), scaleRgb(iron, 1.15)).translate(0, y, 0)),
      ...[-1, 1].map((s) => tube([V(s * 0.05, 0.022, 0), V(s * 0.066, 0.05, 0), V(s * 0.063, 0.12, 0), V(s * 0.04, 0.142, 0)], 0.0052, iron, 6, 20)),
    ].map((g) => rust(warp(g, sag)));
    const bail = rust(tube([V(0.082, 0.112, -0.02), V(0.108, 0.13, -0.028), V(0.122, 0.105, -0.02), V(0.11, 0.055, 0.004), V(0.098, 0.018, 0.016)], 0.0033, IRON, 5, 30)); // its bail bent over and hung down
    const runs = carve(melt(0.012, // what ran off it, and the pool that set round its foot
      egg([0.004, 0.0035, 0.004], 0.072, 0.0052, 0.062), egg([0.05, 0.003, 0.03], 0.036, 0.0042, 0.026), egg([-0.052, 0.003, -0.03], 0.03, 0.004, 0.024),
      limb([0.044, 0.05, 0.03], [0.054, 0.004, 0.036], 0.0044, 0.0075), limb([-0.03, 0.045, 0.042], [-0.034, 0.004, 0.05], 0.004, 0.0082), limb([-0.05, 0.04, -0.014], [-0.056, 0.004, -0.018], 0.0036, 0.0065), limb([0.018, 0.036, 0.052], [0.02, 0.005, 0.06], 0.003, 0.0072),
      egg([0.088, 0.004, 0.052], 0.0085, 0.0045, 0.0075), egg([-0.082, 0.0035, 0.02], 0.007, 0.004, 0.006),
    ), [[-0.1, -0.002, -0.07], [0.108, 0.062, 0.078]], 0.0028, (at) => mixRgb(iron, [0.42, 0.24, 0.16], 0.25 + 0.25 * Math.sin(at.x * 90 + at.z * 70)));
    const glass = [0, 1, 2].map((i) => tint(new THREE.CylinderGeometry(0.03, 0.033, 0.05 + 0.012 * i, 5, 1, true, i * 2.1, 1.1), [0.56, 0.62, 0.6]).translate(0.014, 0.082, -0.002));
    const hue = mixRgb(ANOMALY.magenta, [0.7, 0.75, 1], 0.32);
    // What is left in it of what melted it, round and shut in as the globule in the stone was: so large that the bars stand dark against it, or all that is seen from three metres is a lump.
    const ember = [tint(new THREE.IcosahedronGeometry(0.025, 1).scale(1, 1.15, 1), hue).translate(0.013, 0.088, -0.003), gem(0.0105, 1.4, mixRgb(hue, [1, 1, 1], 0.4)).translate(0.024, 0.066, 0.02), gem(0.0075, 1.4, hue).translate(-0.004, 0.118, -0.012)];
    return {
      parts: [p('metal', bits), p('metal', [runs, bail]), p('glow', ember, 0.95), p('glass', glass)],
      pose: { way: 'stand', spin: 'round', from: 0.3, pitch: 0.24 }, size: 2.1, on: 'ground', alive: { parts: [2], way: 'wane', about: [0.013, 0.088, -0.003] },
    };
  },
  /** The hound on its base, on the chain it was worn by. */
  jade_amulet: (fine) => {
    const chain = Array.from({ length: 34 }, (_, i) => {
      const u = i / 33;
      const at = (t: number): THREE.Vector3 => V(-0.012 + 0.086 * Math.sin(t * 5.4 + 0.2) * (0.55 + 0.45 * t), 0.004 + 0.07 * Math.max(0, 1 - t * 4.2) ** 1.5, -0.055 - 0.02 * Math.sin(t * 8) + (t > 0.35 ? (t - 0.35) * 0.19 : 0));
      const [a, b] = [at(u), at(u + 0.02)];
      const link = tint(new THREE.TorusGeometry(0.0042, 0.0013, 4, 10).scale(1.4, 1, 1), jitter(SILVER, i, 0.14));
      if (i % 2) link.rotateX(Math.PI / 2);
      return link.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), b.sub(a).normalize())).translate(a.x, a.y, a.z);
    });
    return {
      parts: [p('bone', hound(fine ? 0.0017 : 0.0034)), p('metal', chain)],
      pose: { way: 'stand', spin: 'sway', from: 0.55, pitch: 0.1 }, size: 1.7, on: 'stone',
    };
  },
  /** One vellum leaf, torn out along its inner edge, the name at the foot of it in what is not ink. */
  signed_leaf: () => {
    const [w, h] = [0.13, 0.182];
    const curl = (x: number, y: number): number => 0.03 * Math.max(0, x / (w / 2) - 0.1) ** 2 + 0.024 * Math.max(0, y / (h / 2) - 0.25) ** 2 + 0.004 * Math.sin(x * 60 + y * 34) + 0.012 * (x / w) * (y / h);
    const sheet = new THREE.PlaneGeometry(w, h, 18, 24);
    const pos = sheet.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      let [x, y] = [pos.getX(i), pos.getY(i)];
      if (x < -w / 2 + 1e-4) x += 0.0095 * Math.abs(Math.sin(y * 91 + 0.6)) + 0.005 * Math.abs(Math.sin(y * 233)); // the torn edge
      if (y < -h / 2 + 1e-4) y += 0.003 * Math.abs(Math.sin(x * 140));
      pos.setXYZ(i, x, y, curl(x, y));
    }
    sheet.computeVertexNormals();
    const leaf = stain(tint(sheet, PARCHMENT), (x, y, _z, was) => {
      const edge = Math.max(Math.abs(x) / (w / 2), Math.abs(y) / (h / 2));
      const damp = 0.5 + 0.5 * Math.sin(x * 48 + 1.3) * Math.sin(y * 39);
      return mixRgb(mixRgb(was, [0.4, 0.27, 0.17], Math.max(0, edge - 0.72) * 2.2), [0.55, 0.42, 0.28], damp * 0.35);
    });
    const at = (x: number, y: number): THREE.Vector3 => V(x, y, curl(x, y) + 0.0009);
    const rule = [[-0.045, 0.074, 0.054, 0.074], [-0.045, -0.078, 0.054, -0.078], [-0.045, 0.074, -0.045, -0.078], [0.054, 0.074, 0.054, -0.078]].map(([a, b, c, d]) => stroke(Array.from({ length: 7 }, (_, k) => [a! + (c! - a!) * (k / 6), b! + (d! - b!) * (k / 6)] as const), 0.00055, [0.36, 0.12, 0.1], at));
    const lines = Array.from({ length: 9 }, (_, r) => Array.from({ length: 11 }, (_, i) => { // the oath above it, in no hand of this century
      const [x, y] = [-0.0385 + i * 0.0083, 0.062 - r * 0.0098];
      if (chance(r * 11 + i, 8) < 0.12) return [];
      const k = chance(r * 11 + i, 9);
      return [stroke([[x, y], [x + 0.0018, y + 0.0036 * k + 0.0008], [x + 0.0034, y - 0.0012], [x + 0.0058, y + 0.0022 * (1 - k)]], 0.0005, scaleRgb(INK, 1.5), at)];
    }).flat()).flat();
    const BLOOD: Rgb = [0.42, 0.05, 0.04];
    const name: readonly (readonly (readonly [number, number])[])[] = [ // "W. Gilman"
      [[0, 1], [0.12, 0], [0.26, 0.72], [0.4, 0], [0.56, 1.05]], [[0.68, 0.02], [0.7, 0.06]],
      [[1.32, 0.92], [1.12, 1.08], [0.9, 0.62], [0.98, 0.08], [1.24, 0.06], [1.32, 0.44], [1.14, 0.44]], [[1.32, 0.3], [1.36, -0.3], [1.16, -0.42]],
      [[1.46, 0.46], [1.5, 0.02], [1.6, 0.1]], [[1.48, 0.68], [1.5, 0.72]], [[1.6, 0.1], [1.72, 0.98], [1.66, 1.02], [1.68, 0.06], [1.8, 0.08]],
      [[1.8, 0.08], [1.84, 0.44], [1.9, 0.02], [1.98, 0.44], [2.04, 0.02], [2.12, 0.42], [2.18, 0.02]], [[2.46, 0.4], [2.3, 0.44], [2.24, 0.12], [2.42, 0.06], [2.46, 0.42], [2.52, 0.02]], [[2.52, 0.02], [2.6, 0.42], [2.66, 0.02], [2.76, 0.42], [2.84, 0.02], [3.3, 0.24]],
    ];
    const signed = name.map((s) => stroke(s.map(([x, y]) => [-0.036 + x * 0.0268, -0.058 + y * 0.0215 + x * 0.0016] as const), 0.00125, BLOOD, at));
    const thumb = [0, 1, 2, 3].map((i) => tint(new THREE.TorusGeometry(0.0024 + i * 0.0017, 0.00042, 4, 14).scale(0.8, 1.15, 1), BLOOD).translate(0.041, -0.066, curl(0.041, -0.066) + 0.001));
    return {
      parts: [p('cloth', leaf), p('cloth', [...rule, ...lines]), p('leather', [...signed, ...thumb], 0.12)],
      pose: { way: 'stand', spin: 'sway', from: 0.18, pitch: 0.05, fill: 0.96 }, size: 1.7, on: 'stone', lies: [-1.36, 0, -0.14], lift: 0.02, alive: { parts: [0, 1, 2], way: 'lift', about: [-0.03, -0.09, 0] },
    };
  },
  /** The paschal candle: the cross on it, the five grains of incense, the letters over and under, and the old man's cap at its foot. */
  easter_candle: () => {
    const R = 0.0158;
    const H = 0.262;
    const wax = lathe([[0, 0.001], [R * 1.02, 0.001], [R, 0.006], [R, H * 0.6], [R * 0.985, H - 0.012], [R * 0.93, H - 0.002], [R * 0.72, H + 0.001], [R * 0.4, H - 0.005], [0, H - 0.007]], [0.94, 0.89, 0.76], 20);
    const drips = [0.3, 1.9, 2.6, 4.4, 5.3].map((a, i) => tube([V(Math.cos(a) * R * 0.86, H - 0.002, Math.sin(a) * R * 0.86), V(Math.cos(a) * R * 1.05, H - 0.01, Math.sin(a) * R * 1.05), V(Math.cos(a) * R * 1.05, H - 0.022 - 0.014 * chance(i, 3), Math.sin(a) * R * 1.05)], 0.0024, [0.96, 0.92, 0.8], 5, 10));
    const red: Rgb = [0.62, 0.11, 0.1];
    const on = (g: THREE.BufferGeometry): THREE.BufferGeometry => warp(g, (v) => { // laid round the wax
      const a = v.x / (R + 0.0006);
      const r = R + 0.0006 + v.z;
      v.set(Math.sin(a) * r, v.y, Math.cos(a) * r);
    });
    const flat = (w: number, h: number, x: number, y: number, c: Rgb, z = 0): THREE.BufferGeometry => tint(new THREE.BoxGeometry(w, h, 0.0012, 8, 1, 1), c).translate(x, y, z);
    const paint = [flat(0.0088, 0.086, 0, 0.142, GOLD), flat(0.038, 0.0088, 0, 0.156, GOLD), flat(0.0052, 0.082, 0, 0.142, red, 0.0006), flat(0.0344, 0.0052, 0, 0.156, red, 0.0006), ...[0.038, 0.044, 0.222].map((y, i) => flat(R * 6.4, i ? 0.0022 : 0.0052, 0, y, i ? GOLD : red))].map(on);
    const line = (x0: number, y0: number, x1: number, y1: number): THREE.BufferGeometry => flat(Math.hypot(x1 - x0, y1 - y0) + 0.0012, 0.0026, 0, 0, red).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    const letters = [line(-0.0058, 0.194, 0, 0.21), line(0, 0.21, 0.0058, 0.194), line(-0.0034, 0.1995, 0.0034, 0.1995), // alpha
      line(-0.0068, 0.074, -0.0026, 0.074), line(-0.0026, 0.074, -0.006, 0.083), line(-0.006, 0.083, 0, 0.0905), line(0, 0.0905, 0.006, 0.083), line(0.006, 0.083, 0.0026, 0.074), line(0.0026, 0.074, 0.0068, 0.074)].map(on); // and omega
    const grains = [[0, 0.156], [0, 0.178], [0, 0.112], [-0.0128, 0.156], [0.0128, 0.156]].map(([x, y]) => {
      const a = x! / R;
      return merge([rivet(0.0042, GOLD), gem(0.0021, 1.3, red).translate(0, 0, 0.0036)]).rotateY(a).translate(Math.sin(a) * (R + 0.002), y!, Math.cos(a) * (R + 0.002));
    });
    const wick = tube([V(0, H - 0.009, 0), V(0.0006, H + 0.003, 0), V(0.0034, H + 0.0095, 0.001)], 0.0013, [0.16, 0.13, 0.12], 5, 8);
    const foot = lathe([[0, -0.012], [0.03, -0.012], [0.0315, -0.008], [0.022, -0.003], [0.0195, 0.004], [0.0205, 0.017], [0.0178, 0.019], [0.0168, 0.017]], BRASS, 20);
    const tweed: Rgb = [0.46, 0.41, 0.34];
    const cap = carve(melt(0.01, egg([0.066, 0.008, 0.03], 0.047, 0.0205, 0.044), egg([0.061, 0.001, 0.024], 0.041, 0.0165, 0.038), cut(egg([0.078, -0.0035, 0.062], 0.035, 0.0062, 0.031), block([0.078, -0.022, 0.062], 0.07, 0.0145, 0.07))), [[0.012, -0.016, -0.022], [0.124, 0.036, 0.1]], 0.003, (at, n) => {
      const check = Math.sin(at.x * 420) * Math.sin(at.z * 420) > 0 ? 1.14 : 0.9;
      return scaleRgb(tweed, check * (0.86 + 0.34 * n.y));
    });
    const seams = [...Array.from({ length: 6 }, (_, i) => tube([V(0.066, 0.0288, 0.03), V(0.066 + Math.cos(i * 1.047) * 0.03, 0.0245, 0.03 + Math.sin(i * 1.047) * 0.028), V(0.066 + Math.cos(i * 1.047) * 0.0452, 0.0115, 0.03 + Math.sin(i * 1.047) * 0.0424)], 0.0011, scaleRgb(tweed, 0.5), 4, 10)), rivet(0.0044, scaleRgb(tweed, 1.2)).translate(0.066, 0.0292, 0.03)];
    return {
      parts: [p('bone', [wax, ...drips], 0.06), p('metal', [...paint, ...letters], 0.12), p('metal', [...grains, foot]), p('cloth', [cap, ...seams, wick])],
      pose: { way: 'stand', spin: 'sway', from: 0.12, pitch: 0.12 }, size: 2.5, on: 'ground', lift: 0.012,
    };
  },
  /** The last of the six, in its crate, and the corner of the crate it has eaten. */
  vitriol: () => {
    const [w, h] = [0.078, 0.128];
    const pine: Rgb = [0.63, 0.48, 0.3];
    const burnt = (g: THREE.BufferGeometry): THREE.BufferGeometry => stain(g, (x, y, z, was) => { // black where it leaked, and brown about that
      const d = Math.hypot(x - 0.07, (y - 0.02) * 0.62, z - 0.075);
      const k = Math.max(0, 1 - d / (0.085 + 0.012 * Math.sin(x * 120 + y * 90)));
      return mixRgb(was, k > 0.4 ? [0.06, 0.05, 0.05] : [0.27, 0.15, 0.08], Math.min(1, k * 2.3));
    });
    const plank = (a: number, b: number, c: number, x: number, y: number, z: number, i: number): THREE.BufferGeometry => tint(new THREE.BoxGeometry(a, b, c, a > 0.05 ? 10 : 1, b > 0.05 ? 8 : 2, c > 0.05 ? 10 : 1), jitter(pine, i, 0.14)).translate(x, y, z);
    const crate: THREE.BufferGeometry[] = [];
    for (const [k, y] of [[0, 0.02], [1, 0.062], [2, 0.106]] as const) for (const s of [-1, 1]) {
      const bite = s > 0 && k === 0 ? 0.026 : 0; // the low board at the front is eaten short
      crate.push(plank(w * 2 + 0.012 - bite, 0.03, 0.008, -bite / 2, y, s * (w + 0.002), k * 5 + s), plank(0.008, 0.03, w * 2 + 0.004, s * (w + 0.002), y, 0, k * 7 + s + 3));
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) crate.push(plank(0.014, h, 0.014, sx * (w - 0.008), h / 2 + 0.002, sz * (w - 0.008), sx + sz * 3));
    crate.push(plank(w * 2, 0.008, w * 2, 0, 0.004, 0, 9));
    const nails = [-1, 1].flatMap((sx) => [0.012, 0.028, 0.054, 0.07, 0.098, 0.114].map((y) => rivet(0.0021, IRON).translate(sx * (w - 0.008), y, w + 0.0066)));
    const { glass, liquor } = carboy(0.066, 0.225, [0.36, 0.62, 0.34], [0.72, 0.68, 0.32], 0.44);
    const packing = Array.from({ length: 60 }, (_, i) => {
      const a = i * 2.39996;
      const r = 0.062 + 0.013 * chance(i, 11);
      const l = 0.03 + 0.03 * chance(i, 12);
      return box(0.002, l, 0.002, 0, l / 2, 0, jitter(STRAW, i, 0.24)).rotateZ(-0.5 - 0.7 * chance(i, 13)).rotateY(-a + chance(i, 14) - 0.5).translate(Math.cos(a) * r, 0.092 + 0.016 * chance(i, 15), Math.sin(a) * r);
    });
    const stopper = [lathe([[0.0125, 0.216], [0.0135, 0.226], [0.021, 0.23], [0.0225, 0.24], [0.018, 0.25], [0.006, 0.2535], [0, 0.254]], [0.5, 0.74, 0.46], 14)];
    const seal = [lathe([[0.0205, 0.206], [0.022, 0.214], [0.0212, 0.224], [0.0165, 0.231], [0.0145, 0.228]], [0.46, 0.1, 0.08], 14), ...[0.4, 2.2, 3.9].map((a, i) => limbTube(a, 0.021, 0.214, 0.2 - 0.008 * i))];
    const six = tube(Array.from({ length: 13 }, (_, i) => { // the number painted on it
      const u = i / 12;
      return u < 0.42 ? V(0.0145 - 0.02 * (u / 0.42) - 0.004 * Math.sin((u / 0.42) * Math.PI), 0.086 - 0.036 * (u / 0.42), 0) : V(-0.0002 + 0.0095 * Math.cos(Math.PI + ((u - 0.42) / 0.58) * Math.PI * 2), 0.05 + 0.0105 * Math.sin(Math.PI + ((u - 0.42) / 0.58) * Math.PI * 2), 0);
    }), 0.0031, [0.9, 0.87, 0.78], 4, 40).scale(1, 1, 0.3).translate(-0.028, -0.002, w + 0.0068);
    const rope = [-1, 1].map((s) => tube([V(s * (w + 0.006), 0.096, -0.03), V(s * (w + 0.024), 0.078, -0.012), V(s * (w + 0.026), 0.074, 0.006), V(s * (w + 0.006), 0.096, 0.026)], 0.0048, ROPE, 6, 22));
    return {
      parts: [p('wood', crate.map(burnt)), p('metal', nails), p('cloth', [...packing, ...rope, six]), p('liquid', liquor), p('leather', seal), p('glass', [glass, ...stopper])],
      pose: { way: 'stand', spin: 'round', from: 0.42, pitch: 0.24 }, size: 2.5, on: 'ground',
    };
  },
  /** The roll of it, tied twice, and what has come out of the end and is not a tassel. */
  marshs_canvas: () => {
    const L = 0.23;
    const R = 0.0265;
    const linen: Rgb = [0.72, 0.62, 0.45];
    const turns = 3.4;
    const roll = (r0: number, r1: number, from: number, to: number, y0: number, y1: number, out: boolean, c: (u: number) => Rgb): THREE.BufferGeometry => { // a sheet rolled up, one side of it, the one that looks out or the one that looks in: its wound edge is seen at the ends
      const n = 90;
      const [pos, col, uv, idx]: number[][] = [[], [], [], []];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const a = from + (to - from) * u;
        const r = r0 + (r1 - r0) * u;
        for (const y of [y0, y1]) {
          pos.push(Math.cos(a) * r, y + 0.0012 * Math.sin(a * 9), Math.sin(a) * r);
          col.push(...c(u));
          uv.push(u * 4, y * 8);
        }
        if (i < n) for (const [a, b, d] of [[0, 1, 2], [1, 3, 2]] as const) idx.push(i * 2 + a, i * 2 + (out ? b : d), i * 2 + (out ? d : b)); // (a face is seen from one side only: wound the other way, the linen was looked through)
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const spin = Math.PI * 2;
    const back = roll(0.008, R, 0, spin * turns, -L / 2, L / 2, true, (u) => scaleRgb(linen, 0.62 + 0.4 * u + 0.05 * Math.sin(u * 60)));
    const front = roll(0.0064, R - 0.0016, 0, spin * turns, -L / 2 + 0.0008, L / 2 - 0.0008, false, (u) => mixRgb([0.1, 0.12, 0.1], [0.36, 0.13, 0.16], 0.5 + 0.5 * Math.sin(u * 23))); // the paint is inside
    const lip = roll(R, R + 0.006, spin * turns, spin * turns + 0.75, -L / 2 + 0.002, L / 2 - 0.004, true, () => scaleRgb(linen, 1.08));
    const tacks = Array.from({ length: 9 }, (_, i) => rivet(0.0019, [0.4, 0.24, 0.16]).translate(Math.cos(spin * turns + 0.55) * (R + 0.0062), -L / 2 + 0.018 + i * 0.0245, Math.sin(spin * turns + 0.55) * (R + 0.0062)));
    const ends = [-1, 1].map((s) => tint(new THREE.CircleGeometry(R - 0.002, 22).rotateX(s > 0 ? -Math.PI / 2 : Math.PI / 2), [0.07, 0.06, 0.07]).translate(0, s * (L / 2 - 0.012), 0));
    const cords = [-0.055, 0.06].flatMap((y, i) => [0, 1].map((k) => tint(new THREE.TorusGeometry(R + 0.0032, 0.0026, 5, 26).rotateX(Math.PI / 2).rotateZ(0.05 - k * 0.09), ROPE).translate(0, y + k * 0.0042, 0)).concat([
      tint(new THREE.TorusKnotGeometry(0.005, 0.0022, 26, 5), ROPE).translate(0, y + 0.002, R + 0.007), tube([V(0.002, y, R + 0.008), V(0.012, y - 0.016, R + 0.013), V(0.008, y - 0.036 - i * 0.006, R + 0.006)], 0.0021, ROPE, 5, 12), tube([V(-0.002, y, R + 0.008), V(-0.014, y - 0.012, R + 0.011), V(-0.018, y - 0.029, R + 0.004)], 0.0021, ROPE, 5, 12),
    ]));
    const hair = Array.from({ length: 19 }, (_, i) => { // black, and glossy, and there is more of it than there was
      const a = i * 2.4;
      const r = 0.012 * Math.sqrt(chance(i, 21));
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const l = 0.075 + 0.06 * chance(i, 22);
      const pts = Array.from({ length: 8 }, (_, k) => {
        const u = k / 7;
        const w = 0.01 + 0.019 * u;
        return V(x * (1 - u * 0.4) + Math.sin(u * 5.2 + i * 0.5) * w, -L / 2 + 0.022 - l * u * (1 - 0.2 * u), z * (1 - u * 0.4) + Math.cos(u * 4.4 + i * 0.7) * w - 0.012 * u);
      });
      return tube(pts, 0.0048 + 0.0018 * chance(i, 23), jitter([0.1, 0.095, 0.12], i, 0.3), 5, 34, 0.18);
    });
    return {
      parts: [p('cloth', [back, lip]), p('leather', [front, ...ends]), p('cloth', cords), p('metal', tacks), { geo: merge(hair), matter: 'metal' }],
      pose: { way: 'lie', spin: 'sway', from: 0.4, roll: 0.32 }, size: 3, on: 'ground', lies: [Math.PI / 2, 0, 0.5], lift: 0.03, alive: { parts: [4], way: 'stir', about: [0, -L / 2 + 0.02, 0] },
    };
  },
  /** The ledger open at the middle, ruled for a farm's accounts, and not one word on it. */
  wilburs_diary: () => {
    const [W, D] = [0.102, 0.142];
    const rise = (x: number): number => 0.0135 + 0.0105 * Math.sin(Math.min(1, x / 0.03) * 1.45) * (1 - 0.62 * (x / W) ** 1.6); // the pages' swell away from the gutter
    const leafs = (s: 1 | -1): THREE.BufferGeometry[] => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.005);
      for (let i = 0; i <= 14; i++) shape.lineTo((s * i * W) / 14, rise((i * W) / 14));
      shape.lineTo(s * W, 0.005);
      shape.lineTo(0, 0.005);
      const block = tint(new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false }).translate(0, 0, -D / 2), [0.85, 0.77, 0.6]);
      const old = stain(block, (x, y, z, was) => mixRgb(was, [0.5, 0.36, 0.22], Math.min(0.8, Math.max(0, Math.max(Math.abs(x) / W, Math.abs(z) / (D / 2)) - 0.8) * 2.6 + (y < rise(Math.abs(x)) - 0.0012 ? 0.3 : 0))));
      const edges = Array.from({ length: 4 }, (_, i) => box(0.0008, 0.0006, D - 0.002, s * (W + 0.0003), 0.0072 + i * 0.002, 0, [0.42, 0.31, 0.2]));
      const lines = Array.from({ length: 12 }, (_, r) => tube(Array.from({ length: 7 }, (_, i) => V(s * (0.012 + i * 0.0142), rise(0.012 + i * 0.0142) + 0.0003, -0.0585 + r * 0.0106)), 0.0003, [0.42, 0.5, 0.58], 3, 12));
      const margin = tube([V(s * 0.0235, rise(0.0235) + 0.0004, -D / 2 + 0.003), V(s * 0.0235, rise(0.0235) + 0.0004, D / 2 - 0.003)], 0.00042, [0.66, 0.24, 0.2], 3, 4);
      return [old, ...edges, ...lines, margin];
    };
    const write = (s: 1 | -1): THREE.BufferGeometry[] => cipher(12, 9, 0.07, 0.127, s > 0 ? 1 : 2, (g, x, y) => {
      const at = 0.061 + s * x;
      const tilt = Math.atan2(rise(at + 0.004) - rise(at - 0.004), 0.008);
      return g.rotateZ(s * tilt).translate(s * at, rise(at) + 0.0007, -y);
    });
    const hide: Rgb = [0.3, 0.18, 0.12];
    const boards = [-1, 1].flatMap((s) => [box(W + 0.006, 0.0052, D + 0.012, s * (W / 2 + 0.004), 0.0026, 0, [0.24, 0.27, 0.22]), box(0.021, 0.0062, D + 0.0135, s * 0.0125, 0.0027, 0, hide), ...[-1, 1].map((z) => slab(corner(), 0.0066, 0.0008, hide).rotateX(-Math.PI / 2).rotateY(s > 0 ? (z > 0 ? 0 : Math.PI / 2) : z > 0 ? -Math.PI / 2 : Math.PI).translate(s * (W + 0.0068), 0.003, z * (D / 2 + 0.006)))]);
    const spine = box(0.013, 0.006, D + 0.013, 0, 0.0015, 0, scaleRgb(hide, 0.8));
    const blot = [[0.071, 0.041, 0.0062], [0.0635, 0.047, 0.0024], [0.079, 0.0365, 0.0018], [0.0745, 0.049, 0.0013]].map(([x, z, r]) => cyl(r!, r!, 0.0007, INK, 12).translate(x!, rise(x!) + 0.0006, z!));
    const string = tube([V(0.001, 0.0165, -D / 2 - 0.001), V(0.002, 0.0145, -0.02), V(-0.002, 0.0145, 0.04), V(0.006, 0.012, D / 2 + 0.006), V(0.016, 0.004, D / 2 + 0.022), V(0.008, 0.002, D / 2 + 0.036)], 0.0014, [0.5, 0.15, 0.12], 5, 40);
    const quill = [tube([V(-0.02, 0.0285, 0.03), V(-0.05, 0.031, -0.005), V(-0.084, 0.0305, -0.052), V(-0.098, 0.029, -0.078)], 0.0015, [0.86, 0.82, 0.72], 5, 20, 0.5), ...Array.from({ length: 22 }, (_, i) => {
      const u = 0.34 + (i / 21) * 0.64;
      const at = V(-0.02 - 0.078 * u, 0.0294 + 0.0012 * Math.sin(u * 3), 0.03 - 0.108 * u);
      return box(0.0125 * Math.sin(Math.min(1, (u - 0.3) * 1.6) * 2.4) + 0.003, 0.0005, 0.0048, 0.005, 0, 0, jitter([0.2, 0.19, 0.22], i, 0.25)).rotateY(1.2 + (i % 2) * 2.1).translate(at.x, at.y, at.z);
    })];
    return {
      parts: [p('leather', [...boards, spine]), p('cloth', [...leafs(1), ...leafs(-1)]), p('cloth', [...write(1), ...write(-1), ...blot]), p('leather', string), p('bone', quill)],
      pose: { way: 'stand', spin: 'sway', from: 0.24, pitch: 0.82, fill: 1.06 }, size: 1.75, on: 'stone',
    };
  },
  marble_head: (fine) => ({
    parts: [p('bone', sleeper(fine ? 0.0021 : 0.004).translate(0, -0.0205, 0)), p('stone', lettering('ΥΠΝΟΣ', 0.0132, 0.0366, 0.0058, [0.34, 0.29, 0.25]))],
    pose: { way: 'stand', spin: 'sway', from: 0.36, pitch: 0.05, fill: 0.95 }, size: 1.5, on: 'stone',
  }),
  /** Zadok's: a quart of the town's own, in brown glass blown a little out of true, the cork not drawn and the liquor up to it, the label soaked half away. */
  zadok_bottle: () => {
    const lean = (g: THREE.BufferGeometry): THREE.BufferGeometry => warp(g, (v) => v.set(v.x * (1 + 0.03 * Math.sin(v.y * 40)) + 0.03 * v.y * v.y, v.y, v.z * 0.97));
    const amber: Rgb = [0.27, 0.14, 0.055]; // (clear, it takes the light of what is in it: a lighter one was an orange bottle)
    const glass = [
      lathe([[0, 0.006], [0.02, 0.004], [0.034, 0], [0.0395, 0.004], [0.0405, 0.012], [0.0402, 0.07], [0.0408, 0.118], [0.037, 0.137], [0.0245, 0.157], [0.0162, 0.17], [0.0142, 0.185], [0.0138, 0.216], [0.0145, 0.222]], amber, 28),
      lathe([[0.0145, 0.221], [0.0186, 0.2225], [0.0192, 0.229], [0.0176, 0.2345], [0.0148, 0.236], [0.0118, 0.2355]], scaleRgb(amber, 1.2), 28), // the lip, laid on by hand
    ];
    const liquor = lathe([[0, 0.0075], [0.032, 0.006], [0.0372, 0.013], [0.0375, 0.118], [0.0345, 0.134], [0.0222, 0.154], [0.0138, 0.169], [0.0118, 0.186], [0.0115, 0.212], [0, 0.212]], [0.36, 0.16, 0.045], 24);
    const cork = [cyl(0.0122, 0.0108, 0.024, [0.62, 0.46, 0.29], 14).translate(0, 0.236, 0), ...[0, 1, 2, 3, 4].map((i) => rivet(0.0012, [0.36, 0.24, 0.15]).translate(Math.cos(i * 2.1) * 0.0116, 0.24 + 0.005 * chance(i, 51), Math.sin(i * 2.1) * 0.0116))];
    const [r, tall] = [0.0412, 0.056];
    const label = new THREE.CylinderGeometry(r, r, tall, 30, 12, true, -0.86, 1.72);
    const torn = warp(tint(label, [0.76, 0.66, 0.46]), (v) => { // what the harbour has left of it: the foot gone, one corner lifting
      const a = Math.atan2(v.x, v.z);
      const low = Math.max(0, -v.y / (tall / 2));
      v.y += low * 0.016 * (0.6 + 0.4 * Math.sin(a * 9) + 0.3 * Math.sin(a * 23 + 1));
      const off = 1 + 0.12 * Math.max(0, a - 0.62) * (v.y > 0 ? 1.6 : 0.3);
      v.set(v.x * off, v.y, v.z * off);
    }).translate(0, 0.076, 0);
    const wet = stain(torn, (x, y, _z, was) => mixRgb(was, [0.34, 0.25, 0.15], Math.min(0.85, 0.25 + 0.4 * Math.max(0, Math.sin(x * 130 + y * 90)) + Math.max(0, 0.074 - y) * 16)));
    const print = [0, 1, 2].flatMap((row) => Array.from({ length: 26 - row * 6 }, (_, i) => box(0.0009 + 0.0011 * chance(i, 52 + row), (row ? 0.0026 : 0.0058) * (0.6 + 0.4 * chance(i, 57 + row)), 0.0006, 0, 0, r + 0.0007, mixRgb(INK, [0.6, 0.5, 0.35], 0.55 * chance(i, 61 + row))).rotateY((i - (25 - row * 6) / 2) * 0.05 + 0.012 * chance(i, 64)).translate(0, 0.0945 - row * 0.0078 + 0.0006 * chance(i, 67), 0))); // a line of capitals and two of small print, as much of them as the water has left
    const salt = Array.from({ length: 26 }, (_, i) => rivet(0.0011 + 0.0012 * chance(i, 55), [0.72, 0.72, 0.66]).scale(1, 0.7, 1).translate(Math.cos(i * 2.4) * 0.0404, 0.008 + 0.022 * chance(i, 56) ** 2, Math.sin(i * 2.4) * 0.0404)); // dried on it at the foot
    return {
      parts: [p('liquid', lean(liquor)), p('leather', cork.map(lean)), p('cloth', [wet, ...print, ...salt].map(lean)), { ...p('glass', glass.map(lean)), clear: 0.5 }],
      pose: { way: 'stand', spin: 'round', from: 0.15, pitch: 0.12 }, size: 1.5, on: 'ground',
    };
  },
  green_idol: (fine) => ({
    parts: [p('bone', lizard(fine ? 0.0017 : 0.0034)), p('glow', [-1, 1].map((s) => gem(0.0017, 1.6, mixRgb(ANOMALY.green, [0.8, 1, 0.7], 0.3)).rotateZ(0.4 * s).translate(s * 0.0232, 0.1108, 0.0455)), 0.85)],
    pose: { way: 'stand', spin: 'sway', from: 0.5, pitch: 0.22 }, size: 1.6, on: 'stone', alive: { parts: [0, 1], way: 'turn', about: [0, 0, 0] },
  }),
};

/** A run of sealing wax down a bottle's neck, at the angle `a`. */
const limbTube = (a: number, r: number, from: number, to: number): THREE.BufferGeometry => tube([V(Math.cos(a) * r, from, Math.sin(a) * r), V(Math.cos(a) * r * 0.98, (from + to) / 2, Math.sin(a) * r * 0.98), V(Math.cos(a) * r * 0.8, to, Math.sin(a) * r * 0.8)], 0.0026, [0.5, 0.12, 0.09], 5, 8);

/** The leather over a ledger's corner. */
function corner(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(-0.028, 0);
  s.lineTo(0, 0.028);
  s.lineTo(0, 0);
  return s;
}

export const ERRAND_IDS = Object.keys(FORMS);
/** All of them: those of the lit doors, and those of the people who wait at the places (placeCurios.ts). */
const ALL: typeof FORMS = { ...FORMS, ...PLACE_FORMS };
export const isErrandForm = (id: string): boolean => Object.hasOwn(ALL, id);

/** Each form as it was first made, by its name and how fine it is (2026-12-28: a sculpture is a second's work, and was carved anew each time it was met, taken up and looked at). */
const made = new Map<string, ErrandForm>();
/** What a form goes by: a sculpture is carved coarsely for the ground and finely for the hand, and the builders of the others do not ask which it is for. */
export const formName = (id: string, fine: boolean): string => `${id}:${fine && ALL[id]!.length > 0 ? 'fine' : 'plain'}`;

/** Whether a form is made already. */
export const isMade = (id: string, fine = true): boolean => made.has(formName(id, fine));

/** What has to be cut before a form can be made without waiting (render/errandCarveAhead.ts has it done off the frame); where that is nothing, the form is made by this. */
export function cuttingsOf(id: string, fine = true): Cutting[] {
  if (isMade(id, fine)) return [];
  const { made: form, cuttings } = noting(() => ALL[id]!(fine));
  if (!cuttings.length) made.set(formName(id, fine), form);
  return cuttings;
}

/** The parts of the thing `id`, whoever asks being given their own, to turn and to throw away; `fine`: as it is turned in the hand, else as it lies on the ground a few metres off. */
export function errandForm(id: string, fine = true): ErrandForm {
  const name = formName(id, fine);
  let form = made.get(name);
  if (!form) made.set(name, (form = ALL[id]!(fine)));
  return { ...form, parts: form.parts.map((part) => ({ ...part, geo: part.geo.clone() })) };
}

/** The parts of a form that move, and those that do not. */
export const stillParts = (f: ErrandForm): CurioPart[] => f.parts.filter((_, i) => !f.alive?.parts.includes(i));
export const livingParts = (f: ErrandForm): CurioPart[] => f.parts.filter((_, i) => f.alive?.parts.includes(i));

const FACES = 7.3; // seconds the idol keeps one face to the world

/** Moves what is not quite still about a thing at `t` seconds; `o` stands at the point it moves about. */
export function live(way: Alive, o: THREE.Object3D, t: number): void {
  if (way === 'stir') o.rotation.set(0.11 * Math.sin(t * 0.83) + 0.05 * Math.sin(t * 2.1 + 1), 0.5 * Math.sin(t * 0.37), 0.13 * Math.sin(t * 0.61 + 2) + 0.04 * Math.sin(t * 2.9));
  else if (way === 'turn') o.rotation.y = Math.floor(t / FACES) % 2 ? Math.PI * 0.94 : 0; // (all at once, and never while it is watched for: "it was facing the other way a moment ago")
  else if (way === 'lift') {
    const pull = Math.max(0, Math.sin(t * 0.7)) ** 2;
    o.rotation.x = 0.16 * pull + 0.05 * pull * Math.sin(t * 11) + 0.02 * Math.sin(t * 1.9);
  } else if (way === 'tug') { // (2027-01-02) it would go up, and is held down: it rides at the end of what it is held by, pulls, and is checked (about its own origin)
    const pull = Math.max(0, Math.sin(t * 1.7 + 0.6 * Math.sin(t * 0.43))) ** 3;
    o.position.y = 0.007 * Math.sin(t * 0.9) + 0.012 * pull + 0.0012 * pull * Math.sin(t * 31);
    o.rotation.set(0.05 * Math.sin(t * 0.67 + 1) - 0.05 * pull, 0.06 * Math.sin(t * 0.41), 0.065 * Math.sin(t * 0.83));
  } else o.scale.setScalar(0.72 + 0.28 * Math.sin(t * 1.1) + 0.12 * Math.sin(t * 5.3));
}
