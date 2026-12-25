/**
 * Doors and walls of the secrets' scenes that lead nowhere they should: a door standing in the open with no house to it, a wainscot with a
 * hole gnawed in it, the low doors of a people who crawled, a carved hall's wall, a trap in a floor, a stair up into the air, and a stone
 * hut's one window with a mask on its sill. (render/scenes/kit.ts; data/sceneKits.ts has their sizes.)
 */

import type { FlameHue } from '../flameRamp';
import { box } from '../meshKit';
import { ANOMALY, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { BRASS, build, bx, cy, disc, k, lathe, lump, mix, placed, PLANK, plate, ring, rngOf, shaken, sheet, sp, starOf, strand, swayed, toneOf, tube, twoSided, VOID, type G, type ShapeFn } from './kit';

const HUE = { magenta: 'magenta', purple: 'violet', green: 'sickly' } as const satisfies Record<string, FlameHue>;

/** A panelled leaf hung at the origin and swinging to +x: its height, its width. */
function leaf(w: number, h: number, c: Rgb): { wood: G[]; metal: G[] } {
  const t = 0.055;
  const wood = [bx(w - 0.04, h, t * 0.6, w / 2, h / 2, 0, k(c, 0.72))];
  for (const x of [0.055, w - 0.055]) wood.push(bx(0.11, h, t, x, h / 2, 0, c)); // its stiles
  for (const y of [0.09, h * 0.34, h * 0.66, h - 0.07]) wood.push(bx(w - 0.02, y === 0.09 ? 0.18 : 0.12, t * 0.8, w / 2, y, 0, k(c, 1.05))); // (its rails a hair behind them)
  wood.push(bx(0.1, h, t, w / 2, h / 2, 0, c));
  const metal = [placed(ring(0.06, 0.014, 0, 0, 0, BRASS, 'z', 14), w / 2, h * 0.62, t * 0.9), sp(0.03, w / 2, h * 0.62 + 0.06, t * 0.8, BRASS), sp(0.035, w - 0.1, h * 0.47, t * 1.1, BRASS), sp(0.035, w - 0.1, h * 0.47, -t * 1.1, BRASS)];
  return { wood, metal };
}

/** What is on the other side of a door, drawn in its plane: doors within doors going away to a small far light, and stars that are in no sky of ours. `side`: which way it is seen from. */
function elsewhere(ow: number, oh: number, hue: Rgb, rng: () => number, side: 1 | -1): G[] {
  const z = (n: number): number => side * (0.012 + n * 0.004);
  const [vx, vy] = [side * ow * 0.18, oh * 0.44]; // where they go away to
  const about = (x: number, y: number, s: number): [number, number] => [vx + (x - vx) * s, vy + (y - vy) * s];
  const back = sheet(10, 16, (u, t) => {
    const [x, y] = [(u - 0.5) * 2 * ow, t * oh];
    const near = Math.exp(-((x - vx) ** 2 + (y - vy) ** 2) / (ow * ow * 0.5));
    return mix(k(hue, 0.07 + 0.42 * near + 0.05 * Math.sin(t * 13 + u * 7)), [0.9, 0.86, 0.95], near ** 3 * 0.4);
  }, (u, t) => [side * (u - 0.5) * 2 * ow, t * oh, z(0)]);
  const out: G[] = [back];
  for (let i = 1; i < 8; i++) {
    const s = 0.76 ** i;
    const turned = (i % 2 ? 1 : -1) * 0.05 * i;
    const line = 0.055 * s + 0.004;
    const corners = ([[-ow, 0], [-ow, oh], [ow, oh], [ow, 0]] as const).map(([x, y]) => about(x, y, s)).map(([x, y]): [number, number] => [vx + (x - vx) * Math.cos(turned) - (y - vy) * Math.sin(turned), vy + (x - vx) * Math.sin(turned) + (y - vy) * Math.cos(turned)]);
    corners.forEach((q, j) => {
      const n = corners[(j + 1) % 4]!;
      out.push(placed(bx(Math.hypot(n[0] - q[0], n[1] - q[1]) + line, line, 0.004, 0, 0, 0, k(hue, 0.4 + i * 0.1)), (q[0] + n[0]) / 2, (q[1] + n[1]) / 2, z(i), 0, 0, Math.atan2(n[1] - q[1], n[0] - q[0])));
    });
  }
  for (let i = 0; i < 26; i++) out.push(placed(sp(0.006 + rng() * 0.012, 0, 0, 0, mix(hue, [1, 1, 1], 0.45 + rng() * 0.4), 1, 1, 0.3), (rng() - 0.5) * ow * 1.86, oh * (0.03 + rng() * 0.94), z(9)));
  return out;
}

/**
 * A door in its frame, on its step, and nothing on either side of it. `v` 0: a house's, ajar, its fanlight dark; 1: open, and what is
 * beyond it shows (`glow`); 2: the frame of dressed stone, open on the same.
 */
const door: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const v = p.set?.v ?? 0;
  const c = toneOf(p, v === 2 ? [0.34, 0.34, 0.37] : [0.33, 0.24, 0.17], 0.35);
  const pale: Rgb = v === 2 ? k(c, 1.35) : [0.66, 0.63, 0.55];
  const [ow, oh] = [w * 0.62, h * 0.74]; // the opening, half its width and its height over the step
  const step = 0.2;
  const frame: G[] = [];
  const mat = v === 2 ? 'rock' : 'trim';
  for (const s of [-1, 1]) { // pilasters, fluted, with their bases and caps
    frame.push(bx(0.2, oh, d * 0.62, s * (ow + 0.1), step + oh / 2, 0, pale), bx(0.27, 0.16, d * 0.78, s * (ow + 0.1), step + 0.08, 0, k(pale, 0.9)), bx(0.27, 0.12, d * 0.78, s * (ow + 0.1), step + oh - 0.06, 0, k(pale, 1.08)));
    for (const f of [-0.05, 0, 0.05]) for (const z of [-1, 1]) frame.push(bx(0.022, oh * 0.76, 0.016, s * (ow + 0.1) + f, step + oh * 0.5, z * (d * 0.31 + 0.006), k(pale, 0.55)));
  }
  frame.push(bx(ow * 2 + 0.5, 0.16, d * 0.74, 0, step + oh + 0.08, 0, pale), bx(ow * 2 + 0.64, 0.07, d * 0.92, 0, step + oh + 0.2, 0, k(pale, 1.12)));
  const top = step + oh + 0.235;
  frame.push(plate([[-ow - 0.32, 0], [ow + 0.32, 0], [0, h - top]], d * 0.5, k(pale, 0.95)).translate(0, top, 0)); // the pediment
  frame.push(plate([[-ow * 0.78, 0.07], [ow * 0.78, 0.07], [0, (h - top) * 0.68]], d * 0.56, k(pale, 0.6)).translate(0, top, 0));
  const stone = [bx(w * 2, step * 0.55, d * 2, 0, step * 0.275, 0, k([0.5, 0.5, 0.49], 0.9)), bx(w * 1.8, step * 0.5, d * 1.5, 0, step * 0.75, 0, [0.52, 0.52, 0.5])];
  const { wood, metal } = leaf(ow * 2, oh - 0.03, c);
  const swing = v === 0 ? 0.5 : 1.9;
  const hung = (g: G): G => g.rotateY(-swing).translate(-ow, step + 0.01, 0);
  const extra: Piece[] = [];
  const glow = p.set?.glow;
  if (glow) {
    const hue = ANOMALY[glow];
    extra.push({ mat: 'glow', geo: build({ glow: [...elsewhere(ow, oh, hue, rng, 1), ...elsewhere(ow, oh, hue, rng, -1)] })[0]!.geo!.translate(0, step, 0) });
    for (const z of [0.9, -0.9]) extra.push({ mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, 1.4, z], haloGain: 0.2, power: 1.2 });
  }
  return build({ [mat]: frame, stone, wood: [...wood].map(hung), metal: metal.map(hung) }, extra, { low: 0.62, reach: 0.7, metres: 1.4 });
};

/** A length of a garret's wainscot, sagging, the plaster gone over it: a hole gnawed through at its foot, and two small lights in there. */
const wainscot: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.36, 0.27, 0.2], 0.3);
  const rail = h * 0.46;
  const n = Math.max(3, Math.round(w / 0.42));
  const panels: G[] = [];
  const hole = Math.floor(n * 0.6);
  for (let i = 0; i < n; i++) {
    const [x, pw] = [-w + (i + 0.5) * ((2 * w) / n), (2 * w) / n];
    if (i === hole) {
      panels.push(bx(pw, rail * 0.36, 0.05, x, rail * 0.8, d * 0.4, k(c, 0.8)));
      for (let j = 0; j < 7; j++) panels.push(placed(cy(0.035, 0.004, 0.1 + rng() * 0.12, 0, 0, 0, k(c, 1.2), 4), x - pw / 2 + (j / 6) * pw, rail * 0.63, d * 0.4, 0, Math.PI)); // what teeth have left of it
      continue;
    }
    panels.push(bx(pw - 0.07, rail * 0.78, 0.035, x, rail * 0.5, d * 0.4, k(c, 0.7 + rng() * 0.2)), bx(0.09, rail, 0.07, x - pw / 2, rail / 2, d * 0.42, k(c, 1.05)));
  }
  panels.push(bx(w * 2, 0.09, 0.12, 0, rail, d * 0.45, k(c, 1.15)), bx(w * 2, 0.13, 0.08, 0, 0.065, d * 0.45, k(c, 0.95)));
  const hx = -w + (hole + 0.5) * ((2 * w) / n);
  const lath: G[] = [];
  for (let y = rail + 0.12; y < h - 0.1; y += 0.085) { // the laths where the plaster has come away
    const [a, b] = [-w + rng() * 0.5, w - rng() * rng() * 1.6];
    lath.push(bx(b - a, 0.035, 0.02, (a + b) / 2, y, d * 0.2 + rng() * 0.02, k(PLANK, 0.75 + rng() * 0.4)));
  }
  const studs = Array.from({ length: Math.round(w * 2) + 1 }, (_, i) => bx(0.1, h * (0.72 + rng() * 0.28), 0.1, -w + 0.05 + i * ((2 * w - 0.1) / Math.round(w * 2)), h * 0.42, 0, k(PLANK, 0.6)));
  const plaster = [0.2, 0.62, 0.86].map((u, i) => shaken(sheet(5, 5, [0.62, 0.59, 0.52], (a, b) => [-w + u * w * 1.8 - 0.4 + a * (0.7 + i * 0.16) * (1 - b * 0.4), rail + 0.1 + b * (h - rail) * (0.9 - i * 0.2), d * 0.26]), 0.05, i + p.seed));
  const eyes = [-0.045, 0.045].map((e) => sp(0.016, hx + e, rail * 0.24, d * 0.12, [1, 0.42, 0.3]));
  const dark = bx((2 * w) / n, rail * 0.66, 0.03, hx, rail * 0.33, d * 0.06, VOID);
  return [...build({ wood: [...panels, ...lath, ...studs], rock: [...plaster, dark] }, [], { low: 0.5, reach: 0.6 }), { mat: 'glow', geo: build({ glow: eyes })[0]!.geo! }];
};

/** Doorways cut for things that crawled, no higher than a man's waist, in one face of rock: a carved band of them runs over it. */
const lowDoors: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.52, 0.45, 0.35], 0.5);
  const n = Math.max(1, Math.round(w / 1.05));
  const step = (2 * w) / n;
  const [dw, dh] = [step * 0.27, Math.min(1.15, h * 0.4)];
  const face: G[] = [box(w * 2, h - dh - 0.1, d * 1.6, 0, dh + 0.1 + (h - dh - 0.1) / 2, -d * 0.2, c, 0.5)];
  const cut: G[] = [];
  for (let i = 0; i <= n; i++) face.push(box(step - dw * 2, dh + 0.12, d * 1.6, -w + i * step, (dh + 0.12) / 2, -d * 0.2, k(c, 0.95), 0.4)); // the piers between them
  for (let i = 0; i < n; i++) {
    const x = -w + (i + 0.5) * step;
    cut.push(bx(dw * 2 + 0.06, dh + 0.1, 0.1, x, dh / 2, -d * 0.72, VOID), bx(dw * 2 + 0.3, 0.12, d * 0.4, x, dh + 0.09, d * 0.6, k(c, 1.2)));
    for (const s of [-1, 1]) cut.push(bx(0.12, dh + 0.04, d * 0.34, x + s * (dw + 0.07), dh / 2, d * 0.6, k(c, 1.12)));
    cut.push(bx(dw * 2 + 0.2, 0.06, d * 0.6, x, 0.03, d * 0.66, k(c, 0.8)));
  }
  const band = dh + 0.34;
  cut.push(bx(w * 2 + 0.08, 0.07, d * 1.7, 0, band, -d * 0.2, k(c, 1.16)), bx(w * 2 + 0.08, 0.07, d * 1.7, 0, band + 0.62, -d * 0.2, k(c, 1.16)));
  for (let i = 0; i < Math.round(w * 2.4); i++) { // the crawling things, in low relief: a long body, a tail, four bent legs
    const [x, y, z] = [-w + 0.3 + i * ((2 * w - 0.6) / Math.max(1, Math.round(w * 2.4) - 1)), band + 0.32 + (rng() - 0.5) * 0.06, d * 0.62];
    const own = k(c, 1.34);
    cut.push(strand([[x - 0.24, y - 0.05, z], [x - 0.12, y + 0.07, z], [x + 0.04, y + 0.04, z], [x + 0.2, y + 0.1, z]], 0.03, 0.06, own, 5), placed(sp(0.065, 0, 0, 0, own, 1.5, 0.8, 0.6, 6), x + 0.24, y + 0.12, z));
    for (const [ax, s] of [[-0.1, -1], [0.1, 1]] as const) cut.push(strand([[x + ax, y, z], [x + ax + 0.05 * s, y - 0.09, z + 0.01], [x + ax - 0.02, y - 0.17, z]], 0.02, 0.014, own, 4));
  }
  const crown = Array.from({ length: Math.round(w * 2) }, (_, i) => placed(lump(0.35 + rng() * 0.3, 0.4 + rng() * 0.3, rng, c, k(c, 1.15), 0.4, { seg: 8, rows: 6 }), -w + 0.3 + i * 1.0, h - 0.1, -d * 0.2 + (rng() - 0.5) * d * 0.6, rng() * 6));
  return build({ rock: [...face.map((g, i) => shaken(g, 0.022, p.seed + i)), ...cut, ...crown] }, [], { low: 0.5, reach: 0.9 });
};

/** A wall of the Old Ones' carven hall: ashlar in bands, and between them panels in low relief: five-pointed things, their cities, grouped dots. */
const friezeWall: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.4, 0.41, 0.42], 0.45);
  const thick = d * 1.4 + (p.seed % 3) * 0.014; // (no two in a row of one thickness: they lap)
  const wall: G[] = [box(w * 2, h * 0.76, thick, 0, h * 0.38, -d * 0.2, c, 0.7)];
  let x = -w;
  while (x < w - 0.05) { // its broken head
    const s = Math.min(w - x, 0.5 + rng() * 0.8);
    const tall = h * (0.04 + 0.22 * rng());
    wall.push(box(s, tall + 0.05, thick - d * 0.04, x + s / 2, h * 0.75 + tall / 2, -d * 0.2, k(c, 0.95 + rng() * 0.1), 0.6));
    x += s;
  }
  const carve: G[] = [];
  const own = k(c, 1.42);
  const z = d * 0.52;
  for (const y of [0.2, h * 0.28, h * 0.5, h * 0.72]) carve.push(bx(w * 2 + 0.05, 0.08, d * 0.12, 0, y, z, k(c, 1.2)));
  const rows = [[h * 0.28, h * 0.5], [h * 0.5, h * 0.72]] as const;
  rows.forEach(([lo, hi], r) => {
    const n = Math.max(2, Math.round(w * 1.1));
    for (let i = 0; i < n; i++) {
      const [cx, cyy, s] = [-w + (i + 0.5) * ((2 * w) / n), (lo + hi) / 2, (hi - lo) * 0.42];
      if ((i + r + p.seed) % 3 === 0) { // one of them, its ribbed barrel and its five arms spread
        carve.push(placed(plate(starOf(5, s, 0.34), 0.06, own, 0.012), cx, cyy, z), placed(sp(s * 0.36, 0, 0, 0, k(c, 1.6), 1, 1.35, 0.3, 9), cx, cyy, z + 0.02));
        for (let q = -2; q <= 2; q++) carve.push(bx(0.02, s * 0.8, 0.03, cx + q * s * 0.12, cyy, z + 0.09, k(c, 0.85)));
      } else if ((i + r + p.seed) % 3 === 1) { // a city of cones and cubes
        for (let q = 0; q < 6; q++) {
          const [tx, th] = [cx + (q - 2.5) * s * 0.36, s * (0.7 + rng() * 1.1)];
          carve.push(q % 2 ? bx(s * 0.28, th, 0.06, tx, lo + 0.06 + th / 2, z + 0.01, own) : placed(plate([[-s * 0.17, 0], [s * 0.17, 0], [0, th]], 0.06, own), tx, lo + 0.06, z));
        }
      } else { // their writing: dots, grouped
        for (let q = 0; q < 26; q++) carve.push(placed(disc(0.032, 0, 0, 0, own, true, 7), 0, 0, 0, 0, Math.PI / 2).translate(cx + (Math.floor(q / 4) - 3) * s * 0.36, cyy + ((q % 4) - 1.5) * s * 0.34 * (rng() < 0.15 ? 0.2 : 1), z + 0.03));
        carve.push(placed(ring(s * 1.06, 0.022, 0, 0, 0, k(c, 1.25), 'z', 20), cx, cyy, z));
      }
    }
  });
  if ((p.set?.v ?? 0) === 1) carve.push(...Array.from({ length: 5 }, (_, i) => bx(0.02, 0.9 + rng() * 0.5, 0.02, -w * 0.5 + i * 0.14, h * 0.16 + 0.3, z + 0.02, k(c, 0.4)))); // the last drawing, in hurrying lines
  const fallen = Array.from({ length: 5 }, () => placed(shaken(box(0.3 + rng() * 0.4, 0.22 + rng() * 0.2, 0.3, 0, 0, 0, k(c, 0.95)), 0.03, rng() * 99), (rng() - 0.5) * 2 * w, 0.1, d * 0.75 + rng() * 0.3, rng() * 6, 0, rng() * 0.5));
  return build({ stone: wall, rock: [...carve, ...fallen] }, [], { low: 0.5, reach: 1.2, metres: 2 });
};

/** A trap of basalt in a raised floor, its great leaf lifted a little on one side, and what comes up past the edge of it. */
const trap: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const c = toneOf(p, [0.3, 0.31, 0.34], 0.4);
  const glow = p.set?.glow ?? 'purple';
  const hue = ANOMALY[glow];
  const kerb = 0.36;
  const t = w * 0.2;
  const stone: G[] = [
    ...[-1, 1].map((s) => box(t, kerb, d * 2, s * (w - t / 2), kerb / 2, 0, c, 0.5)), ...[-1, 1].map((s) => box((w - t) * 2, kerb, t, 0, kerb / 2, s * (d - t / 2), k(c, 0.94), 0.5)),
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) stone.push(box(t * 1.25, kerb * 1.35, t * 1.25, sx * (w - t / 2), kerb * 0.675, sz * (d - t / 2), k(c, 1.1), 0.4));
  const [lw, ld, lt] = [(w - t) * 2 + 0.24, (d - t) * 2 + 0.24, 0.24];
  const tilt = Math.asin(Math.min(0.6, (h - kerb - lt) / ld));
  const onLeaf = (g: G): G => g.translate(0, lt / 2, ld / 2).rotateX(-tilt).translate(0, kerb, -ld / 2); // hinged at its back, its front edge up
  const lid: G[] = [box(lw, lt, ld, 0, 0, 0, k(c, 1.15), 0.4)];
  lid.push(placed(ring(ld * 0.33, 0.045, 0, 0, 0, k(c, 1.5), 'y', 28), 0, lt / 2, 0), placed(ring(ld * 0.2, 0.035, 0, 0, 0, k(c, 1.5), 'y', 24), 0, lt / 2, 0));
  for (let i = 0; i < 12; i++) { // curved writing of no human hand, all round it
    const a = (i / 12) * Math.PI * 2;
    lid.push(placed(ring(0.09, 0.02, 0, 0, 0, k(c, 1.7), 'y', 8, 3.6), Math.sin(a) * ld * 0.265, lt / 2, Math.cos(a) * ld * 0.265, a));
  }
  const iron = [-1, 1].flatMap((s) => [placed(ring(0.17, 0.035, 0, 0, 0, [0.36, 0.34, 0.36], 'z', 14), s * lw * 0.28, 0, ld / 2 + 0.05)]);
  const pit = bx((w - t) * 2, 0.03, (d - t) * 2, 0, 0.05, 0, VOID);
  const seep = sheet(14, 5, (u, v) => k(hue, (1 - v) * (0.5 + 0.5 * Math.abs(Math.sin(u * 23)))), (u, v) => [(u - 0.5) * (w - t) * 1.9, 0.08 + v * Math.sin(tilt) * ld * 0.9, d - t - 0.12 - v * 0.02]);
  return build({ stone, rock: [...lid.map(onLeaf), pit], metal: iron.map(onLeaf) }, [
    { mat: 'glow', geo: seep }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, kerb + 0.3, d + 0.35], haloGain: 0.25, power: 1.3 }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, 0.3, 0], haloGain: 0, power: 0.8 },
  ], { low: 0.6, reach: 0.6 });
};

/**
 * The stair out of the Rue d'Auseil: black steps going up into the air, a viol left on the fourth of them, and at the head of it a gabled
 * window with its curtain blowing, of a room that is not there. Its foot is at +z.
 */
const zannStair: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.17, 0.16, 0.18], 0.25);
  const n = 13;
  const rise = (h * 0.62) / n;
  const run = (d * 2) / n;
  const stone: G[] = [];
  for (let i = 0; i < n; i++) { // each tread on its own cheek; below, the flight thins to nothing
    const under = Math.max(0.16, (i + 1) * rise - Math.max(0, i - 3) * rise * 1.05);
    const lap = (i % 2) * 0.05; // (every other a little narrower: their sides lay in one plane where they lap)
    stone.push(shaken(box(w * 2 - 0.3 - lap, under, run + 0.05, 0, (i + 1) * rise - under / 2, d - (i + 0.5) * run, k(c, 0.95 + rng() * 0.14), 0.5), 0.012, i + p.seed), bx(w * 2 - 0.16 - lap * 0.4, 0.06, run + 0.1, 0, (i + 1) * rise - 0.006, d - (i + 0.5) * run + 0.03, k(c, 1.5)));
  }
  for (const s of [-1, 1]) for (let i = 0; i < n; i += 2) stone.push(bx(0.05, 0.78, 0.05, s * (w - 0.1), (i + 1) * rise + 0.39, d - (i + 0.5) * run, k(c, 0.8)));
  const rails = [-1, 1].map((s) => strand([[s * (w - 0.1), rise + 0.8, d - run / 2], [s * (w - 0.1), h * 0.31 + 0.82, 0], [s * (w - 0.1), n * rise + 0.78, -d + run / 2]], 0.04, 0.04, [0.26, 0.2, 0.16], 6));
  const top = n * rise;
  const wood: G[] = [...rails];
  const [ww, wh] = [w * 0.62, h * 0.3];
  const zw = -d - 0.02;
  for (const s of [-1, 1]) wood.push(bx(0.12, wh, 0.16, s * ww, top + 0.3 + wh / 2, zw, [0.4, 0.34, 0.27]));
  wood.push(bx(ww * 2 + 0.3, 0.12, 0.26, 0, top + 0.3, zw + 0.04, [0.44, 0.37, 0.29]), bx(ww * 2 + 0.12, 0.1, 0.16, 0, top + 0.3 + wh, zw, [0.4, 0.34, 0.27]), bx(0.05, wh, 0.08, 0, top + 0.3 + wh / 2, zw, [0.4, 0.34, 0.27]), bx(ww * 2, 0.05, 0.08, 0, top + 0.3 + wh * 0.5, zw, [0.4, 0.34, 0.27]));
  for (const s of [-1, 1]) wood.push(placed(bx(ww * 1.5, 0.12, 0.34, 0, 0, 0, [0.3, 0.25, 0.22]), s * ww * 0.6, top + 0.3 + wh + 0.34, zw, 0, 0, -s * 0.62)); // its bit of gable, and no roof to it
  const night = sheet(6, 8, (u, v) => k([0.36, 0.42, 0.95], 0.1 + 0.5 * Math.abs(Math.sin(u * 5 + v * 7) * Math.sin(v * 13))), (u, v) => [-ww + u * ww * 2, top + 0.34 + v * (wh - 0.06), zw - 0.05]);
  const curtain = [-1, 1].map((s) => swayed('cloth', [twoSided(sheet(7, 9, (u) => k([0.5, 0.46, 0.4], 0.7 + 0.4 * Math.abs(Math.sin(u * 14))), (u, v) => [s * (ww * 1.02 - u * ww * 0.55), top + 0.3 + wh * (1 - v), zw + 0.14 + v * v * 0.75 + 0.07 * Math.sin(u * 14 + v * 3)]))], { pivot: [0, top + 0.3 + wh, zw], axis: [1, 0, 0], swing: 0.12, rate: 1.7, phase: s }));
  const y4 = 4 * rise; // the viol on the fourth step, leaning on the fifth
  const viol = (g: G): G => g.rotateX(-0.42).rotateY(0.35).translate(w * 0.2, y4 + 0.03, d - 3.7 * run);
  const amber: Rgb = [0.55, 0.3, 0.14];
  const body = plate([[0, 0], [0.19, 0.03], [0.24, 0.16], [0.17, 0.29], [0.2, 0.44], [0.14, 0.58], [0, 0.62], [-0.14, 0.58], [-0.2, 0.44], [-0.17, 0.29], [-0.24, 0.16], [-0.19, 0.03]], 0.13, amber, 0.014);
  const parts = [body, bx(0.05, 0.62, 0.04, 0, 0.88, 0.07, k(amber, 0.5)), bx(0.06, 0.28, 0.02, 0, 0.46, 0.085, [0.1, 0.08, 0.07]), sp(0.05, 0, 1.22, 0.06, k(amber, 0.7)), bx(0.11, 0.015, 0.05, 0, 0.27, 0.1, [0.8, 0.66, 0.42]), ...[-1, 1].map((s) => bx(0.012, 0.13, 0.005, s * 0.085, 0.29, 0.082, VOID))].map(viol);
  const strings = [-0.018, 0, 0.018].map((x) => viol(bx(0.004, 0.96, 0.004, x, 0.7, 0.105, [0.95, 0.9, 0.78])));
  const bow = viol(placed(tube([-0.36, 0, 0], [0.36, 0, 0], 0.01, [0.4, 0.24, 0.14], 5), 0.12, 0.34, 0.14, 0, 0, 0.5));
  return [
    ...build({ rock: stone, wood: [...wood, ...parts, bow] }, [], { low: 0.5, reach: 1.4 }),
    swayed('bone', strings, { pivot: [w * 0.2, y4 + 0.6, d - 3.7 * run], axis: [0, 1, 0], swing: 0.012, rate: 46 }), ...curtain,
    { mat: 'glow', geo: night }, { mat: 'glow', light: 'sigil', hue: 'cold', at: [0, top + 0.6 + wh / 2, -d + 0.7], haloGain: 0.3, power: 1.5 }, { mat: 'glow', light: 'moon', at: [0, y4 + 1.4, d], power: 0.8 },
  ];
};

/** A squat stone hut of Leng, its one window lit from within, and on the sill of it a mask of yellow silk. Its front is +z. */
const lengHut: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.42, 0.42, 0.43], 0.45);
  const eaves = h * 0.6;
  const courses: G[] = [];
  const masked = p.set?.v === 1;
  const rows = Math.ceil(eaves / 0.36);
  for (let y = 0, r = 0; r < rows; y += eaves / rows, r++) for (let i = 0; i < 18; i++) { // rough courses, each stone set by hand
    const a = ((i + (r % 2) * 0.5) / 18) * Math.PI * 2;
    if (Math.cos(a) > 0.9 && y > eaves * 0.36 && y < eaves * 0.82) continue; // the window
    if (!masked && Math.cos(a - 0.9) > 0.94 && y < eaves * 0.84) continue; // and a door hole
    courses.push(placed(lump(0.42, 0.42, rng, k(c, 0.85 + rng() * 0.3), k(c, 1.3), 0.35, { rough: 0.3, seg: 8, rows: 5 }), Math.sin(a) * w * 0.9, y + 0.12 + (r / rows) * 0.1, Math.cos(a) * d * 0.9, a, 0, 0)); // (the last of them up to the slabs)
  }
  const roof: G[] = [];
  for (let r = 0; r < 6; r++) for (let i = 0; i < 16 - r * 2; i++) { // slabs corbelled in to a hole at the top
    const [a, f] = [((i + (r % 2) * 0.5) / (16 - r * 2)) * Math.PI * 2, 1 - r * 0.16];
    const step = d * 0.95 * 0.16;
    roof.push(placed(shaken(bx(0.85 * f + 0.2, 0.13, step + 0.34, 0, 0, 0, k(c, 0.7 + rng() * 0.3)), 0.03, r * 20 + i), Math.sin(a) * w * 0.95 * f, eaves + (h - eaves) * (r / 6), Math.cos(a) * d * 0.95 * f, a, Math.atan2((h - eaves) / 6, step))); // (each lying on the one under it, its outer edge the lower)
  }
  const inside = cy(w * 0.72, w * 0.72, eaves, 0, 0, 0, VOID, 14);
  const [sy, sz] = [eaves * 0.38, d * 0.99];
  const sill = bx(w * 0.86, 0.13, 0.42, 0, sy, sz - 0.05, k(c, 1.2));
  const glow = p.set?.glow ?? 'purple';
  const pane = sheet(6, 6, (u, v) => k(ANOMALY[glow], 0.5 + 0.6 * Math.sin(u * 3.1) * Math.sin(v * 3.1)), (u, v) => [(u - 0.5) * w * 0.7, sy + 0.05 + v * eaves * 0.44, sz - 0.42]);
  const silk: Rgb = [0.86, 0.7, 0.22];
  const mask = masked ? [
    placed(sheet(10, 12, (u, v) => k(silk, 0.62 + 0.5 * Math.sin(u * Math.PI) * (0.75 + 0.25 * Math.cos(v * 9))), (u, v) => {
      const [a, t] = [(u - 0.5) * 2.4, v];
      const r = 0.17 * Math.sin(Math.min(1, t * 1.25 + 0.16) * Math.PI * 0.72 + 0.35);
      return [Math.sin(a) * r, t * 0.42, Math.cos(a) * r * 0.8 + 0.02 * Math.sin(u * 17)];
    }), 0.02, sy + 0.07, sz - 0.02, 0.12, -0.16), // the folds of it, with nothing behind
    twoSided(sheet(5, 6, k(silk, 0.72), (u, v) => [-0.16 + u * 0.32, sy + 0.08 - v * 0.42, sz + 0.12 + 0.03 * Math.sin(u * 9 + v * 4)])),
    ...[-1, 1].map((s) => placed(sp(0.026, 0, 0, 0, VOID, 1.7, 0.5, 0.5), s * 0.062, sy + 0.31, sz + 0.115)),
  ] : [];
  return build({ rock: [...courses, ...roof, inside, sill], cloth: mask }, masked ? [{ mat: 'glow', geo: pane }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, sy + 0.5, d + 0.4], haloGain: 0.3, power: 1.3 }] : [], { low: 0.5, reach: 1 });
};

/** A great clear prism, broad as a man is tall, and in it, small with distance, someone in a coat of the old cut in the act of a step. `v` 1: an hour's face in it instead. */
const facet: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const v = p.set?.v ?? 0;
  const sides = v === 1 ? 4 : 6;
  const pale: Rgb = toneOf(p, [0.8, 0.88, 0.95], 0.15);
  const body = lathe([[w * 0.72, 0], [w * 0.98, h * 0.08], [w * 0.98, h * 0.74], [w * 0.05, h]], 0, 0, 0, pale, sides);
  const edges: G[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const at = (r: number, y: number): [number, number, number] => [Math.sin(a) * r, y, Math.cos(a) * r];
    edges.push(tube(at(w * 0.98, h * 0.08), at(w * 0.98, h * 0.74), 0.022, [0.9, 0.95, 1], 4), tube(at(w * 0.98, h * 0.74), at(w * 0.05, h), 0.022, [0.9, 0.95, 1], 4), tube(at(w * 0.72, 0), at(w * 0.98, h * 0.08), 0.022, [0.8, 0.86, 0.92], 4));
  }
  const inside: G[] = [];
  const glow: G[] = [];
  if (v === 1) { // the hour, seen from this one of the twelve sides
    const [y, r] = [h * 0.52, w * 0.56];
    glow.push(placed(ring(r, 0.03, 0, 0, 0, [0.82, 0.86, 1], 'z', 28), 0, y, 0), ...Array.from({ length: 12 }, (_, i) => placed(bx(0.03, r * 0.16, 0.02, 0, r * 0.84, 0, [0.82, 0.86, 1]).rotateZ((i / 12) * Math.PI * 2), 0, y, 0)));
    glow.push(placed(bx(0.04, r * 0.55, 0.02, 0, r * 0.26, 0, [1, 0.95, 0.85]).rotateZ(-1.05), 0, y, 0), placed(bx(0.03, r * 0.8, 0.02, 0, r * 0.38, 0, [1, 0.95, 0.85]).rotateZ(0.2), 0, y, 0));
  } else {
    const s = h * 0.058; // (a man of near half its height)
    const coat: Rgb = [0.5, 0.44, 0.5];
    const y = h * 0.16;
    inside.push(
      strand([[0.3 * s, y, 1.5 * s], [0.4 * s, y + 1.6 * s, 0.9 * s], [0.3 * s, y + 3.2 * s, 0]], 0.36 * s, 0.5 * s, coat, 7), strand([[-0.4 * s, y + 0.3 * s, -1.9 * s], [-0.4 * s, y + 1.4 * s, -1 * s], [-0.3 * s, y + 3.2 * s, 0]], 0.34 * s, 0.5 * s, coat, 7), // a stride
      lathe([[1.5 * s, 0], [1.05 * s, 1.6 * s], [1.0 * s, 2.9 * s], [1.12 * s, 3.8 * s], [0.5 * s, 4.4 * s], [0.3 * s, 4.7 * s]], 0, y + 2.1 * s, 0, coat, 10), // the skirts of the coat
      sp(0.52 * s, 0, y + 7.3 * s, 0.1 * s, [0.78, 0.64, 0.54], 1, 1.2, 1), cy(1.05 * s, 1.05 * s, 0.1 * s, 0, y + 7.7 * s, 0.1 * s, k(coat, 0.7), 12), cy(0.6 * s, 0.66 * s, 0.9 * s, 0, y + 7.75 * s, 0.1 * s, k(coat, 0.7), 12), // and the hat
      strand([[1.1 * s, y + 5.7 * s, 0], [1.5 * s, y + 4.3 * s, 0.5 * s], [1.3 * s, y + 3.2 * s, 1.3 * s]], 0.3 * s, 0.22 * s, coat, 6), strand([[-1.1 * s, y + 5.7 * s, 0], [-1.5 * s, y + 4.4 * s, -0.6 * s], [-1.3 * s, y + 3.3 * s, -1.2 * s]], 0.3 * s, 0.22 * s, coat, 6),
      sp(0.16 * s, 1.3 * s, y + 3 * s, 1.45 * s, [0.86, 0.84, 0.78]), // something of silver held out in his hand
    );
    glow.push(disc(w * 0.7, 0, h * 0.13, 0, [0.42, 0.5, 0.62]));
  }
  const film: G[] = [body];
  const bed = Array.from({ length: 8 }, (_, i) => placed(cy(0.12, 0.01, 0.5 + (i % 3) * 0.3, 0, 0, 0, pale, 5), Math.sin(i * 0.8) * w * 0.94, 0, Math.cos(i * 0.8) * d * 0.94, i, 0.3));
  return [
    ...build({ cloth: inside, metal: edges, glassware: bed, glow }), { mat: 'glassware', geo: build({ glassware: film })[0]!.geo! },
    { mat: 'glow', light: 'moon', at: [0, h * 0.42, w * 0.6], power: 0.9 },
  ];
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  sc_door: door, sc_wainscot: wainscot, sc_low_doors: lowDoors, sc_frieze: friezeWall, sc_trap: trap, sc_zann_stair: zannStair, sc_leng_hut: lengHut, sc_facet: facet,
};
