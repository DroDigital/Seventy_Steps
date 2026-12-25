/**
 * What the country people and the shore left standing in the secrets' scenes: hop poles with nothing on them, a tree full of birds, nets on
 * their rack, a slip, a kennel, a letter box, a painter's easel, a board of handbills, the bench a dead man lay on, and the thing the brook
 * brought down. (render/scenes/kit.ts; data/sceneKits.ts has their sizes.)
 */

import type { Rgb } from '../palette';
import { boards, BONE, build, bx, chain, cy, disc, IRON, k, lathe, lit, lump, mix, OAK, placed, PLANK, ring, rngOf, RUST, sheet, sp, stem, strand, swayed, toneOf, tube, twoSided, VOID, type G, type ShapeFn, type V3 } from './kit';

/** A row of hop poles, wired along their heads, strings down from the wires and what is left of the bines on them, dry as paper. */
const hopPoles: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.34, 0.3, 0.26], 0.3);
  const n = Math.max(2, Math.round(w / 1.3));
  const poles: G[] = [];
  const wires: G[] = [];
  const bines: G[] = [];
  const heads: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const x = -w + (i / n) * 2 * w;
    const top: V3 = [x + (rng() - 0.5) * 0.35, h * (0.82 + rng() * 0.18), (rng() - 0.5) * d];
    heads.push(top);
    poles.push(stem([x, -0.2, 0], top, 0.085, 0.05, 7, k(c, 0.8 + rng() * 0.4)));
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [heads[i]!, heads[i + 1]!];
    const sag = 0.12 + rng() * 0.3;
    wires.push(strand([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], 0.014, 0.014, [0.4, 0.36, 0.33], 4));
    for (let q = 1; q < 5; q++) {
      if (rng() < 0.22) continue;
      const u = q / 5;
      const top: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
      const foot = rng() < 0.3 ? h * 0.3 : 0.05;
      wires.push(stem([top[0] + (rng() - 0.5) * 0.3, foot, (rng() - 0.5) * d], top, 0.008, 0.008, 3, [0.5, 0.45, 0.36]));
      if (rng() < 0.55) { // a bine still wound on it, its leaves curled up
        const turns = 7;
        bines.push(strand(Array.from({ length: turns * 2 }, (_, j) => [top[0] + Math.sin(j * 1.7) * 0.07, foot + ((top[1] - foot) * (j + 0.5)) / (turns * 2) * (0.5 + rng() * 0.02) , top[2] + Math.cos(j * 1.7) * 0.07] as const), 0.016, 0.006, [0.3, 0.25, 0.18], 4));
        for (let j = 0; j < 9; j++) bines.push(placed(sp(0.05, 0, 0, 0, [0.33, 0.28, 0.19], 1.2, 0.35, 0.9, 5), top[0] + (rng() - 0.5) * 0.13, foot + rng() * (top[1] - foot) * 0.6, top[2] + (rng() - 0.5) * 0.13, rng() * 6, rng() * 2));
      }
    }
  }
  return build({ bark: [...poles, ...bines], metal: wires }, [], { low: 0.55 });
};

/** A bird at rest: a nightjar's flat head and long wings, its beak toward +z. */
const bird = (s: number, c: Rgb): G[] => [
  sp(0.1 * s, 0, 0.1 * s, 0, c, 0.85, 0.8, 1.5, 7), sp(0.062 * s, 0, 0.175 * s, 0.115 * s, k(c, 1.1), 1.05, 0.8, 1.1, 6), placed(cy(0.014 * s, 0.002, 0.05 * s, 0, 0, 0, [0.12, 0.1, 0.09], 4), 0, 0.17 * s, 0.17 * s, 0, 1.7),
  placed(bx(0.09 * s, 0.018 * s, 0.24 * s, 0, 0, 0, k(c, 0.75)), 0, 0.075 * s, -0.19 * s, 0, 0.16), ...[-1, 1].map((e) => placed(sp(0.075 * s, 0, 0, 0, k(c, 0.82), 0.42, 0.6, 2, 5), e * 0.075 * s, 0.1 * s, -0.06 * s)),
];

/** A dead tree, and on every bough of it a row of whippoorwills, all looking the way you come (+z). */
const birdTree: ShapeFn = (p) => {
  const h = p.h;
  const rng = rngOf(p);
  const bark = toneOf(p, [0.27, 0.24, 0.21], 0.25);
  const wood: G[] = [];
  const birds: G[] = [];
  const eyes: G[] = [];
  const perch = (a: V3, b: V3): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (let t = 0.12; t < 1; t += 0.2 / len + rng() * 0.12) {
      const s = 0.85 + rng() * 0.4;
      const tone = 0.7 + rng() * 0.6;
      const own: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.03, a[2] + (b[2] - a[2]) * t];
      const turn = (rng() - 0.5) * 0.5;
      birds.push(...bird(s, [0.42 * tone, 0.36 * tone, 0.29 * tone]).map((g) => placed(g, ...own, turn)));
      if (rng() < 0.7) eyes.push(...[-1, 1].map((e) => placed(sp(0.011, e * 0.032 * s, 0.185 * s, 0.165 * s, [1, 0.45, 0.2], 1, 1, 1, 5), ...own, turn))); // (their eyes shine, as a nightjar's do)
    }
  };
  const grow = (from: V3, dir: number, up: number, len: number, r: number, deep: number): void => {
    const to: V3 = [from[0] + Math.sin(dir) * Math.cos(up) * len, from[1] + Math.sin(up) * len, from[2] + Math.cos(dir) * Math.cos(up) * len];
    wood.push(stem(from, to, r, r * 0.62, 7, k(bark, 0.85 + rng() * 0.3)));
    if (deep < 2) perch(from, to);
    if (deep > 0) for (const s of [-1, 1]) grow(to, dir + s * (0.4 + rng() * 0.45), up * 0.85 + (rng() - 0.4) * 0.7, len * (0.62 + rng() * 0.16), r * 0.6, deep - 1);
  };
  let at: V3 = [0, -0.2, 0];
  let r = p.w * 0.62;
  for (let i = 0; i < 4; i++) {
    const to: V3 = [at[0] + (rng() - 0.5) * 0.35, at[1] + h * 0.12, at[2] + (rng() - 0.5) * 0.35];
    wood.push(stem(at, to, r, r * 0.88, 10, bark));
    [at, r] = [to, r * 0.88];
  }
  for (let i = 0; i < 5; i++) grow(at, i * 1.26 + rng() * 0.5, 0.45 + rng() * 0.65, h * 0.22, r * 0.6, 2);
  for (let i = 0; i < 6; i++) wood.push(stem([0, 0.3, 0], [Math.sin(i * 1.05) * p.w * 2, -0.1, Math.cos(i * 1.05) * p.w * 2], p.w * 0.32, 0.05, 6, bark));
  return build({ bark: wood, cloth: birds }, [{ mat: 'glow', geo: build({ glow: eyes })[0]!.geo! }], { low: 0.6, reach: 1.4 });
};

/** Birds on the ground or a rail, `w` of them to either side, close as beads. */
const birdRow: ShapeFn = (p) => {
  const rng = rngOf(p);
  const birds: G[] = [];
  for (let x = -p.w; x <= p.w; x += 0.2 + rng() * 0.1) {
    const tone = 0.7 + rng() * 0.6;
    birds.push(...bird(0.9 + rng() * 0.35, [0.34 * tone, 0.29 * tone, 0.24 * tone]).map((g) => placed(g, x, 0, (rng() - 0.5) * p.d, (rng() - 0.5) * 0.7)));
  }
  return build({ cloth: birds }, [], { low: 0.8, reach: 0.1 });
};

/** Nets hung to dry on their rack and never taken in: torn, weeded, corks along the head of them, and a lobster pot under. */
const netRack: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const wood: G[] = [];
  for (const s of [-1, 0, 1]) wood.push(stem([s * w * 0.94, -0.2, -d * 0.7], [s * w * 0.94, h, 0], 0.06, 0.05, 7, k(PLANK, 0.8)), stem([s * w * 0.94, -0.2, d * 0.7], [s * w * 0.94, h * 0.98, 0], 0.055, 0.045, 7, k(PLANK, 0.7)));
  wood.push(tube([-w, h * 0.97, 0], [w, h * 0.97, 0], 0.05, k(PLANK, 0.95), 7));
  const cord: Rgb = [0.4, 0.38, 0.3];
  const net: G[] = [];
  const at = (u: number, v: number): V3 => {
    const x = -w * 0.92 + u * w * 1.84;
    const fall = h * (0.86 - 0.26 * Math.abs(Math.sin(u * 7 + p.seed)));
    return [x + 0.05 * Math.sin(v * 7 + u * 5), h * 0.95 - v * fall, 0.08 + v * d * 0.5 + 0.1 * Math.sin(u * 9 + v * 2)];
  };
  const [nu, nv] = [22, 9];
  for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) { // its meshes, each cord drawn from knot to knot
    if (rng() < 0.1) continue;
    const [a, b, e] = [at(i / nu, j / nv), at(Math.min(1, (i + 0.5) / nu), (j + 1) / nv), at(Math.max(0, (i - 0.5) / nu), (j + 1) / nv)];
    net.push(tube(a, b, 0.0085, cord, 3), tube(a, e, 0.0085, cord, 3));
  }
  const corks = Array.from({ length: 12 }, (_, i) => sp(0.05, -w * 0.9 + (i / 11) * w * 1.8, h * 0.97, 0.1, [0.52, 0.4, 0.27], 1, 0.8, 1.2, 7));
  const weed = Array.from({ length: 14 }, () => {
    const a = at(rng(), 0.2 + rng() * 0.6);
    return strand([a, [a[0] + 0.04, a[1] - 0.24, a[2] + 0.05], [a[0] - 0.03, a[1] - 0.5, a[2] + 0.02]], 0.022, 0.006, [0.13, 0.19, 0.12], 4);
  });
  const pot: G[] = [];
  for (let i = 0; i < 6; i++) pot.push(placed(ring(0.27, 0.016, 0, 0, 0, k(PLANK, 0.9), 'x', 12, Math.PI), w * 0.44 - 0.4 + i * 0.16, 0.03, d * 0.72).rotateY(0));
  for (let i = 0; i < 7; i++) pot.push(tube([w * 0.44 - 0.42, 0.03 + Math.sin((i / 6) * Math.PI) * 0.27, d * 0.72 + Math.cos((i / 6) * Math.PI) * 0.27], [w * 0.44 + 0.42, 0.03 + Math.sin((i / 6) * Math.PI) * 0.27, d * 0.72 + Math.cos((i / 6) * Math.PI) * 0.27], 0.012, k(PLANK, 0.8), 4));
  return build({ wood: [...wood, ...pot, ...corks], cloth: net, leaf: weed }, [], { low: 0.55 });
};

/** A boat slip going down into the water at +z: greased ways, sleepers under them, weed to the tide's line. It is walked over. */
const slipway: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const wood: G[] = [];
  const weed: G[] = [];
  const fall = (z: number): number => h * 0.5 * (1 - (z + d) / (2 * d)) + 0.04; // its deck goes down as it goes out
  for (let z = -d; z < d; z += 0.26) {
    if (rng() < 0.09) continue;
    const wet = Math.min(1, Math.max(0, (z + d * 0.3) / d));
    wood.push(placed(bx(w * 2 - rng() * 0.3, 0.07, 0.21, 0, 0, 0, mix(k(PLANK, 0.75 + rng() * 0.35), [0.16, 0.2, 0.15], wet * 0.8)), (rng() - 0.5) * 0.1, fall(z), z + 0.13, (rng() - 0.5) * 0.04, h * 0.25 / d));
    if (wet > 0.1) for (let q = 0; q < 3; q++) weed.push(placed(sp(0.09 + rng() * 0.09, 0, 0, 0, [0.12, 0.19 + rng() * 0.05, 0.11], 1.4, 0.22, 1, 6), (rng() - 0.5) * 2 * w, fall(z) + 0.05, z + 0.13, rng() * 6));
  }
  for (const s of [-1, 1]) wood.push(tube([s * w * 0.55, fall(-d) + 0.11, -d - 0.2], [s * w * 0.55, fall(d) + 0.11, d], 0.075, [0.24, 0.2, 0.16], 6), stem([s * (w + 0.05), -0.5, d * 0.2], [s * (w + 0.05), h * 1.4, d * 0.2], 0.12, 0.1, 8, [0.24, 0.23, 0.19]), stem([s * (w + 0.05), -0.5, -d * 0.8], [s * (w + 0.05), h * 1.9, -d * 0.8], 0.12, 0.1, 8, [0.3, 0.26, 0.2]));
  return build({ wood, leaf: weed }, [], { low: 0.8, reach: 0.4 });
};

/** A dog's kennel, its chain run out to the end, and the collar on it empty. */
const kennel: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d * 0.62, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.45, 0.37, 0.28], 0.2);
  const eaves = h * 0.6;
  const z0 = -p.d * 0.36;
  const wood: G[] = [
    ...boards(w * 2, eaves, z0 - d, 0, c, rng), ...[-1, 1].flatMap((s) => boards(d * 2, eaves, 0, 0, c, rng).map((g) => g.rotateY(Math.PI / 2).translate(s * w, 0, z0))),
    ...[-1, 1].flatMap((s) => boards(w * 0.62, eaves, z0 + d, 0, c, rng, { x: s * w * 0.69 })),
  ];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) wood.push(placed(bx(w * 0.52, 0.04, d * 2.3, 0, 0, 0, k(c, 0.62 + rng() * 0.2)), s * w * (0.98 - i * 0.36), eaves + 0.02 + i * (h - eaves) * 0.35, z0, 0, 0, -s * 0.72));
  const gable = placed(sheet(2, 4, k(c, 0.9), (u, v) => [(u - 0.5) * 2 * w * (1 - v), eaves + v * (h - eaves), 0]), 0, 0, z0 + d);
  const straw = Array.from({ length: 26 }, () => placed(cy(0.008, 0.008, 0.26, 0, 0, 0, [0.6, 0.5, 0.28], 3), (rng() - 0.5) * w * 1.4, 0.05, z0 + d + (rng() - 0.3) * 0.5, rng() * 6, 1.45));
  const links: G[] = [];
  const run: V3[] = [[w * 0.5, 0.35, z0 + d], [w * 0.7, 0.03, z0 + d + 0.35], [w * 0.15, 0.03, z0 + d + 0.75], [-w * 0.5, 0.03, z0 + d + 0.95]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) {
    const [a, b, t] = [run[i]!, run[i + 1]!, j / 7];
    links.push(placed(ring(0.034, 0.01, 0, 0, 0, RUST, j % 2 ? 'z' : 'y', 8), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.01, a[2] + (b[2] - a[2]) * t));
  }
  links.push(ring(0.11, 0.022, -w * 0.62, 0.03, z0 + d + 1.02, [0.32, 0.2, 0.14], 'y', 14), lathe([[0.1, 0], [0.15, 0.07], [0.13, 0.07], [0.09, 0.02]], -w * 0.1, 0, z0 + d + 0.36, IRON, 12));
  return build({ wood: [...wood, gable, ...straw], metal: links, rock: [bx(w * 1.0, eaves * 0.92, 0.04, 0, eaves * 0.46, z0 + d * 0.72, VOID)] }, [], { low: 0.6, reach: 0.5 });
};

/** A rural letter box on its leaning post, its door hanging and more letters in it than it can hold. */
const letterBox: ShapeFn = (p) => {
  const h = p.h;
  const rng = rngOf(p);
  const tin: Rgb = [0.42, 0.42, 0.42];
  const y = h - 0.3;
  const post = [placed(bx(0.1, y + 0.2, 0.1, 0, y / 2 - 0.1, 0, k(PLANK, 0.8)), 0, 0, 0, 0, 0, 0.05), bx(0.3, 0.05, 0.5, 0, y, 0, k(PLANK, 0.7))];
  const box = placed(sheet(12, 1, (u) => k(tin, 0.8 + 0.4 * Math.sin(u * 3.1)), (u, v) => {
    const a = u * Math.PI;
    return [Math.cos(a) * 0.13, 0.12 + Math.sin(a) * 0.14, -0.26 + v * 0.52];
  }), 0, y + 0.02, 0);
  const metal = [twoSided(box), bx(0.26, 0.12, 0.52, 0, y + 0.08, 0, tin), placed(bx(0.24, 0.22, 0.012, 0, 0, 0, k(tin, 0.9)), 0, y - 0.07, 0.29, 0, 0.35), bx(0.012, 0.2, 0.05, 0.14, y + 0.22, -0.1, [0.5, 0.18, 0.14])];
  const paper: Rgb = [0.8, 0.76, 0.64];
  const letters = Array.from({ length: 8 }, (_, i) => placed(bx(0.19, 0.006, 0.13, 0, 0, 0, k(paper, 0.8 + rng() * 0.3)), (rng() - 0.5) * 0.05, y + 0.05 + i * 0.018, 0.24 + rng() * 0.07, (rng() - 0.5) * 0.5));
  for (let i = 0; i < 7; i++) letters.push(placed(bx(0.19, 0.006, 0.13, 0, 0, 0, k(paper, 0.7 + rng() * 0.3)), (rng() - 0.5) * 0.9, 0.02, 0.2 + rng() * 0.6, rng() * 6, (rng() - 0.5) * 0.12));
  return build({ wood: post, metal, cloth: letters }, [], { low: 0.6, reach: 0.4 });
};

/** A painter's easel, and on it the canvas: a churchyard, and a thing with a dog's face that has looked up from what it holds. */
const easel: ShapeFn = (p) => {
  const h = p.h;
  const rng = rngOf(p);
  const wood = [stem([-0.42, 0, 0.12], [-0.05, h, -0.12], 0.028, 0.022, 6, OAK), stem([0.42, 0, 0.12], [0.05, h, -0.12], 0.028, 0.022, 6, OAK), stem([0, 0, -0.55], [0, h * 0.94, -0.13], 0.026, 0.022, 6, k(OAK, 0.8)), tube([-0.44, h * 0.36, 0.08], [0.44, h * 0.36, 0.08], 0.03, k(OAK, 1.1), 6)];
  const [cw, ch] = [0.46, h * 0.52];
  const tilt = (g: G): G => g.rotateX(-0.16).translate(0, h * 0.38 + ch / 2, 0.06);
  const paint = sheet(20, 26, (u, v) => { // laid on thick: the dark, the ground, and a paler shape
    const [x, y] = [(u - 0.5) * 2, v];
    const grain = 0.85 + 0.3 * Math.abs(Math.sin(u * 61 + v * 37) * Math.sin(v * 83));
    let c: Rgb = y < 0.26 ? [0.13, 0.12, 0.08] : [0.1 + 0.1 * y, 0.09 + 0.07 * y, 0.1 + 0.12 * y];
    const body = Math.hypot((x - 0.05) / 0.5, (y - 0.26) / 0.34);
    const face = Math.hypot((x - 0.02) / 0.27, (y - 0.62) / 0.15);
    if (body < 1) c = mix([0.42, 0.44, 0.33], c, Math.max(0, body - 0.5) * 1.6);
    if (face < 1) c = mix([0.6, 0.58, 0.42], [0.3, 0.32, 0.24], face * face);
    if (Math.hypot((x - 0.05) / 0.1, (y - 0.56) / 0.035) < 1) c = [0.42, 0.06, 0.05]; // its mouth
    for (const e of [-0.09, 0.14]) if (Math.hypot((x - e) / 0.038, (y - 0.655) / 0.017) < 1) c = [1, 0.36, 0.16];
    if (Math.abs(x - 0.36) < 0.1 && y > 0.24 && y < 0.5) c = [0.62, 0.5, 0.42]; // and what it holds
    return k(c, grain);
  }, (u, v) => [(u - 0.5) * 2 * cw, (v - 0.5) * ch, 0.022]);
  const frame = [bx(cw * 2 + 0.03, ch + 0.03, 0.03, 0, 0, 0, [0.6, 0.55, 0.44])].map(tilt);
  const about = [placed(lathe([[0.06, 0], [0.06, 0.12], [0.045, 0.12], [0.045, 0.02]], 0, 0, 0, IRON, 10), 0.3, 0.02, 0.36), ...Array.from({ length: 3 }, () => placed(tube([0, 0, 0], [0.02, 0.26, 0.03], 0.008, [0.6, 0.42, 0.2], 4), 0.3 + (rng() - 0.5) * 0.05, 0.05, 0.36, rng() * 6)), placed(sp(0.17, 0, 0, 0, [0.5, 0.36, 0.22], 1, 0.06, 0.74, 10), -0.32, 0.03, 0.4, 0.5)];
  const dabs = [[0.6, 0.1, 0.08], [0.2, 0.3, 0.16], [0.7, 0.62, 0.4]].map((c, i) => sp(0.026, -0.4 + i * 0.06, 0.045, 0.4 + (i % 2) * 0.06, c as unknown as Rgb, 1, 0.4, 1, 5));
  return build({ wood: [...wood, ...frame, ...about], wax: [tilt(paint), ...dabs] }, [], { low: 0.7, reach: 0.4 });
};

/** A board for handbills: the same bill pasted up many times over itself, its corners lifting in the wind. */
const billBoard: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const wood = [...[-1, 1].map((s) => bx(0.12, h, 0.12, s * (w - 0.06), h / 2, -0.03, k(OAK, 0.8))), ...boards(h * 0.62, w * 2 - 0.2, 0, 0, k(PLANK, 0.8), rng).map((g) => placed(g.translate(0, -(w - 0.1), 0), 0, h * 0.64, 0, 0, 0, Math.PI / 2)), placed(bx(w * 2 + 0.3, 0.06, d * 1.8, 0, 0, 0, k(OAK, 0.7)), 0, h, 0, 0, 0.1)];
  const bills: G[] = [];
  const flaps: G[] = [];
  const bill = (x: number, y: number, s: number, dim: number): G[] => {
    const paper: Rgb = k([0.78, 0.72, 0.56], dim);
    const ink: Rgb = [0.1, 0.08, 0.08];
    const lay = (g: G): G => placed(g, x, y, 0.035, 0, 0, (rng() - 0.5) * 0.01);
    return [
      sheet(3, 5, paper, (u, v) => [(u - 0.5) * 0.44 * s, (v - 0.5) * 0.62 * s, 0.004 + 0.012 * Math.sin(u * 5 + v * 4) ** 2]), bx(0.34 * s, 0.075 * s, 0.004, 0, 0.2 * s, 0.02, ink), bx(0.26 * s, 0.03 * s, 0.004, 0, 0.12 * s, 0.02, ink),
      disc(0.075 * s, 0, 0, 0, ink, true, 14).rotateX(Math.PI / 2).translate(0, 0, 0.021), ring(0.11 * s, 0.006, 0, 0, 0.02, ink, 'z', 16), ...[-0.15, -0.19, -0.23].map((q) => bx((0.3 - Math.abs(q + 0.19) * 1.6) * s, 0.014 * s, 0.004, 0, q * s, 0.02, ink)),
    ].map(lay);
  };
  for (let i = 0; i < 5; i++) bills.push(...bill(-w + 0.42 + rng() * (2 * w - 0.84), h * 0.44 + rng() * h * 0.36, 0.95 + rng() * 0.15, 0.6 + i * 0.12));
  for (let i = 0; i < 3; i++) flaps.push(twoSided(sheet(2, 3, [0.72, 0.66, 0.5], (u, v) => [-w * 0.5 + i * w * 0.5 + u * 0.13, h * 0.42 + v * 0.17 + i * 0.13, 0.05 + (1 - v) * 0.05])));
  return [...build({ wood, cloth: bills }, [], { low: 0.6 }), swayed('cloth', flaps, { pivot: [0, h * 0.6, 0.05], axis: [1, 0, 0], swing: 0.1, rate: 7 })];
};

/** What the flood brought down and left in the shallows: a pinkish thing with a crab's back, many jointed legs in pairs, great limp membranous wings, and a head like a coil of pale fungus. Along x, on its side. */
const strangeBody: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const pink: Rgb = toneOf(p, [0.92, 0.66, 0.62], 0.12);
  const shell: G[] = [];
  const skin: G[] = [];
  for (let i = 0; i < 8; i++) { // its rings, one lapped on another
    const [x, r] = [-w * 0.42 + i * w * 0.13, h * (0.34 + 0.2 * Math.sin((i / 7) * Math.PI))];
    shell.push(placed(sp(r, 0, 0, 0, k(pink, 0.85 + rng() * 0.25), 0.55, 0.92, 1.1, 11), x, r * 0.78, (rng() - 0.5) * 0.04, 0, 0, 0.16), ring(r * 1.0, 0.018, x + w * 0.05, r * 0.78, 0, k(pink, 0.6), 'x', 16));
  }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { // legs, jointed twice, ending in nippers
    const x = -w * 0.34 + i * w * 0.18;
    const reach = d * (0.7 + rng() * 0.5);
    const knee: V3 = [x + (rng() - 0.5) * 0.3, h * (0.42 + rng() * 0.3), s * reach * 0.5];
    const foot: V3 = [x + (rng() - 0.5) * 0.6, 0.05, s * reach];
    shell.push(tube([x, h * 0.3, s * 0.14], knee, 0.045, k(pink, 0.9), 6, 0.036), sp(0.052, ...knee, k(pink, 0.7)), tube(knee, foot, 0.036, k(pink, 0.95), 6, 0.02));
    for (const q of [-1, 1]) shell.push(placed(cy(0.026, 0.004, 0.16, 0, 0, 0, k(pink, 0.8), 5), ...foot, s > 0 ? q * 0.35 : Math.PI + q * 0.35, 1.45));
  }
  const wing = (s: number): G => twoSided(sheet(12, 8, (u, v) => mix(k(pink, 0.72), [0.42, 0.36, 0.44], Math.abs(Math.sin(u * 14)) * 0.5 + v * 0.2), (u, v) => {
    const a = (u - 0.35) * 1.9;
    const r = v * d * 1.35 * (0.86 + 0.14 * Math.cos(u * 19));
    return [-w * 0.05 + Math.sin(a) * r * 1.1, 0.06 + h * 0.62 * (1 - v) + 0.05 * Math.sin(u * 14) * v, s * (0.12 + Math.cos(a) * r)];
  }));
  skin.push(wing(1), wing(-1));
  for (let i = 0; i < 26; i++) { // the head: an ellipsoid of pyramided fleshy coils, and its short feelers
    const [a, y] = [i * 2.4, 1 - (i / 25) * 2];
    const r = Math.sqrt(1 - y * y);
    const at: V3 = [-w * 0.66 + Math.cos(a) * r * 0.2, h * 0.36 + y * 0.17, Math.sin(a) * r * 0.2];
    skin.push(sp(0.065, ...at, k([0.74, 0.62, 0.58], 0.75 + rng() * 0.45), 1, 1, 1, 6));
    if (i % 2) skin.push(strand([at, [at[0] - 0.1, at[1] + 0.06, at[2] * 1.4], [at[0] - 0.2, at[1] - 0.04, at[2] * 1.7]], 0.014, 0.005, k(pink, 1.15), 4));
  }
  return build({ rock: shell, cloth: skin }, [], { low: 0.55, reach: 0.4, metres: 1 });
};

/** A trestle with a lantern hung over it, the counter of whoever takes things in: `v` 0 bare; 1 bars of pale strange gold and a tall tiara on it; 2 scales, and nuggets in stacks. */
const counter: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const v = p.set?.v ?? 0;
  const rng = rngOf(p);
  const top = 0.92;
  const c = toneOf(p, OAK, 0.25);
  const wood: G[] = [bx(w * 2, 0.08, d * 2, 0, top - 0.04, 0, c), bx(w * 2 - 0.2, 0.16, d * 2 - 0.16, 0, top - 0.16, 0, k(c, 0.75))];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wood.push(lathe([[0.07, 0], [0.05, 0.12], [0.065, 0.3], [0.045, 0.5], [0.07, top - 0.1]], sx * (w - 0.16), 0, sz * (d - 0.14), k(c, 0.85), 8));
  const metal: G[] = [];
  const gold: G[] = [];
  const pale: Rgb = [0.86, 0.76, 0.42];
  if (v === 1) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) for (let q = 0; q < 2; q++) gold.push(placed(bx(0.24, 0.075, 0.11, 0, 0, 0, k(pale, 0.8 + rng() * 0.35)), w * 0.28 + (i + r * 0.5) * 0.26 - 0.2, top + 0.038 + r * 0.077, (q - 0.5) * 0.26, (rng() - 0.5) * 0.07));
    const tiara: G[] = [ring(0.13, 0.02, 0, 0, 0, pale, 'y', 20)]; // tall in front, curiously irregular, made as for a head of almost freakishly elliptical outline
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2;
      const tall = 0.12 + 0.2 * Math.max(0, Math.cos(a)) + 0.04 * Math.sin(i * 2.6);
      tiara.push(placed(cy(0.024, 0.006, tall, 0, 0, 0, k(pale, 0.9 + (i % 3) * 0.12), 5), Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13, a, 0.18), sp(0.017, Math.sin(a) * 0.135, tall * 0.5, Math.cos(a) * 0.135, k(pale, 1.2)));
    }
    gold.push(...tiara.map((g) => g.scale(1.1, 1.1, 1.45).translate(-w * 0.4, top + 0.13, 0.02)));
    wood.push(placed(lathe([[0.11, 0], [0.07, 0.03], [0.05, 0.1], [0.14, 0.13]], 0, 0, 0, [0.2, 0.1, 0.12], 12), -w * 0.4, top, 0.02));
  }
  if (v === 2) {
    const sy = top + 0.62;
    metal.push(lathe([[0.13, 0], [0.12, 0.03], [0.025, 0.07], [0.02, 0.6], [0.04, 0.64]], 0, top, 0, [0.62, 0.5, 0.26], 12), placed(tube([-0.42, 0, 0], [0.42, 0, 0], 0.014, [0.66, 0.53, 0.28], 6), 0, sy, 0, 0, 0, 0.13));
    for (const s of [-1, 1]) {
      const [x, y] = [s * 0.41, sy + s * 0.055];
      for (let i = 0; i < 3; i++) metal.push(tube([x, y, 0], [x + Math.sin(i * 2.1) * 0.12, y - 0.34, Math.cos(i * 2.1) * 0.12], 0.004, [0.6, 0.5, 0.3], 3));
      metal.push(lathe([[0.02, 0], [0.12, 0.03], [0.14, 0.05]], x, y - 0.37, 0, [0.66, 0.53, 0.28], 14));
    }
    for (let i = 0; i < 46; i++) gold.push(placed(lump(0.035 + rng() * 0.03, 0.05, rng, k([0.9, 0.66, 0.22], 0.7 + rng() * 0.5), [1, 0.86, 0.45], 0.4, { seg: 6, rows: 4 }), (i % 2 ? 1 : -1) * w * (0.45 + rng() * 0.4), top + 0.02 + rng() * 0.05, (rng() - 0.5) * d * 1.4, rng() * 6));
  }
  const lights = h > 1.6 ? [lit('lamp', w * 0.86, top + 0.322, -d * 0.4, 0.6)] : [];
  if (h > 1.6) metal.push(lathe([[0.09, 0], [0.09, 0.04], [0.05, 0.08], [0.025, 0.2], [0.055, 0.22], [0.055, 0.255], [0.01, 0.262]], w * 0.86, top, -d * 0.4, k(IRON, 1.3), 10));
  return build({ wood, metal: [...metal, ...gold] }, lights, { low: 0.55, reach: 0.7 });
};

/** Nuggets of gold in a heap, as another place would tip gravel. */
const goldHeap: ShapeFn = (p) => {
  const rng = rngOf(p);
  const out: G[] = [];
  const n = Math.round(330 * p.w);
  for (let i = 0; i < n; i++) {
    const [a, r] = [rng() * 6.283, Math.sqrt(rng())];
    const s = 0.03 + rng() ** 3 * 0.11;
    out.push(placed(lump(s, s * 1.2, rng, k([1, 0.72, 0.27], 0.75 + rng() * 0.6), [1.2, 0.98, 0.5], 0.45, { seg: 6, rows: 4 }), Math.sin(a) * r * p.w, Math.max(0.01, p.h * (1 - r) ** 0.85 * (0.75 + rng() * 0.25)), Math.cos(a) * r * p.d, rng() * 6, rng()));
  }
  const core = placed(lump(p.w * 0.92, p.h * 0.82, rng, [0.5, 0.33, 0.12], [0.8, 0.56, 0.2], 0.6, { seg: 18, rows: 10, rough: 0.3 }), 0, 0, 0).scale(1, 1, p.d / p.w);
  return build({ metal: [core, ...out] }, [], { low: 0.6, reach: 0.4 });
};

/** Bones in a drift: long bones cracked across, ribs, a skull or two, laid as they were dropped. */
const boneDrift: ShapeFn = (p) => {
  const rng = rngOf(p);
  const out: G[] = [];
  const n = Math.round(26 * p.w * p.d);
  for (let i = 0; i < n; i++) {
    const [x, z] = [(rng() + rng() - 1) * p.w, (rng() + rng() - 1) * p.d];
    const y = p.h * 0.6 * Math.max(0, 1 - Math.hypot(x / p.w, z / p.d)) * rng() + 0.03;
    const c = k(BONE, 0.6 + rng() * 0.45);
    if (rng() < 0.12) out.push(placed(sp(0.1, 0, 0, 0, c, 0.85, 0.85, 1.1, 9), x, y + 0.06, z, rng() * 6), placed(bx(0.1, 0.05, 0.07, 0, 0, 0, k(c, 0.85)), x, y, z + 0.06));
    else if (rng() < 0.4) out.push(placed(strand([[-0.2, 0, 0], [-0.1, 0.1, 0], [0.08, 0.12, 0], [0.2, 0.02, 0]], 0.014, 0.009, c, 4), x, y, z, rng() * 6, rng()));
    else {
      const l = 0.12 + rng() * 0.16;
      out.push(...[tube([-l, 0, 0], [l, 0, 0], 0.02, c, 5), sp(0.035, -l, 0, 0, c, 1, 1, 1, 5), sp(0.03, l, 0, 0.01, c, 1, 1, 1, 5)].map((g) => g.rotateZ((x * 7) % 0.4).rotateY(z * 9 + i).translate(x, y, z)));
    }
  }
  const under = lump(p.w * 0.72, p.h * 0.5, rng, k(BONE, 0.34), k(BONE, 0.55), 0.6, { seg: 14, rows: 6, rough: 0.35 }).scale(1, 1, p.d / p.w); // what is trodden to splinters beneath, that the rest lies on
  return build({ bone: [under, ...out] }, [], { low: 0.6, reach: 0.25, metres: 0.8 });
};

/** A chain let down from nothing: hooks on it. */
const hooks: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const post = (s: number): G[] => [
    placed(bx(0.13, h, 0.13, 0, h / 2, 0, k(PLANK, 0.62)), s * w, 0, 0, s * 0.06),
    tube([s * w, h * 0.72, 0], [s * w * 0.55, h - 0.03, 0], 0.04, k(PLANK, 0.55), 5), // the brace under the beam
    bx(0.5, 0.1, 0.16, s * w, 0.05, 0, k(PLANK, 0.5)), bx(0.16, 0.1, 0.5, s * w, 0.05, 0, k(PLANK, 0.5)),
  ];
  return build({
    wood: [bx(w * 2 + 0.5, 0.14, 0.15, 0, h, 0, k(PLANK, 0.7)), ...post(-1), ...post(1)],
    metal: [-0.7, 0, 0.7].flatMap((x, i) => chain(x * w, h, 0, h * (0.4 + i * 0.13), RUST)),
  });
};

/** Reeds and bulrushes at a water's edge: narrow blades bent over at the tip, some broken, in two stands that the wind takes one after the other. */
const reeds: ShapeFn = (p) => {
  const rng = rngOf(p);
  const own = toneOf(p, [0.36, 0.38, 0.22], 0.35);
  const stands: G[][] = [[], []];
  const heads: G[][] = [[], []];
  for (let i = 0; i < 46; i++) {
    const [a, r] = [rng() * Math.PI * 2, Math.sqrt(rng())];
    const [x, z] = [Math.sin(a) * r * p.w, Math.cos(a) * r * p.d];
    const tall = p.h * (0.45 + rng() * 0.5) * (1.1 - r * 0.35);
    const [lean, way, half] = [0.08 + rng() * 0.3, rng() * Math.PI * 2, 0.012 + rng() * 0.013];
    const c = mix(own, rng() < 0.3 ? [0.52, 0.44, 0.26] : k(own, 1.3), rng());
    const broken = rng() < 0.14 ? 0.55 : 2;
    const blade = sheet(1, 7, (_, v) => k(c, 0.55 + v * 0.75), (u, v) => {
      const out = tall * lean * v * v * (1.4 + v) + Math.max(0, v - broken) * tall * 0.8;
      const y = tall * (v > broken ? broken - (v - broken) * 0.5 : v * (1 - 0.12 * v * lean * 4));
      const across = (u - 0.5) * 2 * half * (1 - v ** 3 * 0.92);
      return [x + Math.sin(way) * out + Math.cos(way) * across, y - 0.05, z + Math.cos(way) * out - Math.sin(way) * across];
    });
    stands[i % 2]!.push(twoSided(blade));
    if (i % 7 === 0) { // a bulrush among them, its head gone to down
      const top = tall * 1.12;
      const [hx, hz] = [x + Math.sin(way) * 0.12, z + Math.cos(way) * 0.12];
      heads[i % 2]!.push(tube([x, -0.05, z], [hx, top, hz], 0.011, k(own, 1.1), 5), cy(0.028, 0.028, 0.2, hx, top, hz, [0.3, 0.19, 0.11], 7), cy(0.006, 0.006, 0.12, hx, top + 0.14, hz, k(own, 1.2), 4));
    }
  }
  return stands.map((g, i) => swayed('cloth', [...g, ...heads[i]!], { pivot: [0, 0, 0], axis: [i ? 0.4 : 1, 0, i ? 1 : 0.2], swing: 0.035, rate: 0.9 + i * 0.25, phase: i * 1.9 }, { low: 0.45, reach: 0.7, metres: 0.7 }));
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  sc_hop_poles: hopPoles, sc_bird_tree: birdTree, sc_birds: birdRow, sc_net_rack: netRack, sc_slipway: slipway, sc_kennel: kennel, sc_letter_box: letterBox, sc_easel: easel,
  sc_bill_board: billBoard, sc_strange_body: strangeBody, sc_counter: counter, sc_gold_heap: goldHeap, sc_bone_drift: boneDrift, sc_hooks: hooks, sc_reeds: reeds,
};
