/**
 * The general's terms (2027-01-02; data/placePeople/general.ts): three feathers he has bitten through at one length, for "a large annual tribute
 * of grouse, quail, and pheasants" (The Dream-Quest of Unknown Kadath). Each is built as a feather is: a shaft that thins and bends, and from it
 * on either side the barbs of a vane, one by one, which hold to each other, and here and there have let go. Render only.
 */

import * as THREE from 'three';
import { chance, p, tube, V } from '../curioKit';
import type { ErrandForm } from '../errandCurios';
import { merge } from '../lootKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { skin } from './skin';

const LONG = 0.118; // metres from the bite to the tip, all three

interface Feather {
  wide: readonly [left: number, right: number]; // metres, at the broadest: no feather is the same on both sides
  form: (t: number) => number; // how broad the vane is at `t` from the bite (0) to the tip (1), of that
  rise: number; // how far up the shaft a barb's end lies from its root, metres
  curve: number; // how far the tip bends aside, metres
  bow: number; // and how far the whole is bowed out of its plane
  cup: number; // how far the vanes' edges stand back
  down: number; // the share of its length at the foot that is down, and holds to nothing
  splits: readonly (readonly [side: -1 | 1, t: number, wide: number])[];
  shaft: readonly [foot: Rgb, tip: Rgb];
  thick: number;
  barbs: number;
  /** Its colour: `t` along it, `w` out from the shaft (0 to 1), `side`. */
  paint: (t: number, w: number, side: number, barb: number) => Rgb;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 1 within a bar whose middle is at `at`, soft at its edges. */
const bar = (x: number, at: number, half: number, soft: number): number => 1 - smooth(half - soft, half + soft, Math.abs(x - at));

const FLUFF: Rgb = [0.62, 0.58, 0.53];
const HORN: Rgb = [0.84, 0.76, 0.62];

/** One feather, its bite at the origin and its tip up +y, its upper side toward +z. */
function feather(f: Feather, seed: number): { vane: THREE.BufferGeometry; shaft: THREE.BufferGeometry } {
  const spine = (t: number): THREE.Vector3 => V(f.curve * t * t, t * LONG, f.bow * Math.sin(Math.PI * Math.min(1, t * 0.92)));
  const geos: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1] as const) {
    let drift = 0; // what a split has turned the barbs above it aside by
    for (let i = 0; i < f.barbs; i++) {
      const t0 = 0.012 + (i / f.barbs) * 0.985;
      const split = f.splits.find(([s, at]) => s === side && Math.abs(at - t0) < 0.5 / f.barbs);
      if (split) drift = split[2];
      drift *= 0.93;
      const soft = 1 - smooth(f.down * 0.6, f.down * 1.25, t0 + 0.05 * (chance(i, 200 + seed) - 0.5)); // down, at its foot
      const bitten = t0 < 0.05 ? 0.25 + 0.75 * chance(i, 201 + seed) : 1;
      const end = Math.min(1, t0 + (f.rise / LONG) * (1 - t0 ** 5));
      const out = f.wide[side > 0 ? 1 : 0] * f.form(end) * bitten * (1 - 0.035 * chance(i, 202 + seed));
      const pace = LONG / f.barbs;
      const [curl, toss] = [(chance(i, 203 + seed) - 0.5) * soft, (chance(i, 204 + seed) - 0.3) * soft];
      const own = 0.93 + 0.14 * chance(i, 205 + seed + side);
      const place = (v: number): THREE.Vector3 => {
        const s = spine(t0 + (end - t0) * v ** 1.35 + (drift / LONG) * v * v);
        const w = v * out;
        return V(s.x + side * w, s.y + 0.012 * curl * v * v, s.z - f.cup * v * v * (w / 0.02) - 0.0006 * v + 0.011 * toss * v * v + 0.0007 * Math.sin(v * 5 + t0 * 31) * v);
      };
      const cells = 7;
      const half = (v: number): number => pace * (0.72 - 0.3 * v) * (1 - soft * (0.3 + 0.5 * v)); // each laps the next
      geos.push(skin(1, cells, (u, v) => {
        const [a, b] = [place(Math.max(0, v - 0.04)), place(Math.min(1, v + 0.04))];
        const on = b.sub(a).normalize();
        const q = place(v);
        const over = (u - 0.5) * 2 * side * half(v);
        return V(q.x - on.y * over, q.y + on.x * over, q.z + (u - 0.5) * 0.0005);
      }, (_u, v) => {
        const along = t0 + (end - t0) * v ** 1.35;
        const c = f.paint(along, v, side, i);
        return scaleRgb(mixRgb(c, FLUFF, soft * 0.85), own * (0.8 + 0.2 * smooth(0, 0.16, v)));
      }));
    }
  }
  // The shaft, and the end that teeth have been at: it is crushed flat and has gone into splinters.
  const shaft: THREE.BufferGeometry[] = [];
  const steps = 26;
  shaft.push(skin(8, steps, (u, v) => {
    const s = spine(v);
    const r = f.thick * (1 - 0.86 * v) + 0.00012;
    const q = u * Math.PI * 2;
    const crushed = 1 - smooth(0.0, 0.06, v);
    return V(s.x + Math.cos(q) * r * (1 + 0.28 * crushed) + 0.0003 * crushed * Math.sin(v * 900), s.y, s.z + 0.0004 + Math.sin(q) * r * (1 - 0.5 * crushed));
  }, (_u, v) => scaleRgb(mixRgb(f.shaft[0], f.shaft[1], smooth(0.1, 0.9, v)), v < 0.05 ? 0.62 : 1)));
  for (let i = 0; i < 6; i++) {
    const a = (i / 5 - 0.5) * 1.05;
    const l = 0.003 + 0.005 * chance(i, 207 + seed);
    const from = spine(0);
    shaft.push(tube([V(from.x + a * f.thick, 0.0022, from.z), V(from.x + a * (f.thick + l * 0.25), -l * 0.4, from.z + 0.0008 * (i % 2)), V(from.x + a * (f.thick + l * 0.62), -l, from.z + 0.0016 * (chance(i, 208 + seed) - 0.4))], 0.00042, scaleRgb(f.shaft[0], 0.75 + 0.3 * chance(i, 209 + seed)), 4, 6, 0.35));
  }
  return { vane: merge(geos), shaft: merge(shaft) };
}

const [UMBER, RUFOUS, SOOT, ASH]: readonly Rgb[] = [[0.43, 0.27, 0.16], [0.6, 0.36, 0.2], [0.13, 0.1, 0.09], [0.66, 0.62, 0.56]];
const [BUFF, CREAM, CHESTNUT]: readonly Rgb[] = [[0.84, 0.66, 0.42], [0.95, 0.87, 0.68], [0.42, 0.23, 0.13]];
const [OLIVE, MAUVE, SEPIA]: readonly Rgb[] = [[0.9, 0.75, 0.48], [0.66, 0.4, 0.34], [0.17, 0.11, 0.08]];

/** Out of a grouse's fan: broad, squared at the end, brown, with narrow black bars, and one broad one before a tip of ash. */
const GROUSE: Feather = {
  wide: [0.0205, 0.0265], form: (t) => Math.min(smooth(-0.12, 0.34, t), 1) * (0.72 + 0.28 * smooth(0.2, 0.85, t)) * (1 - 0.9 * smooth(0.965, 1.012, t)), rise: 0.019, curve: -0.006, bow: 0.007, cup: 0.0036, down: 0.2, barbs: 112, thick: 0.0015,
  splits: [[1, 0.52, 0.0045], [-1, 0.33, 0.003]], shaft: [HORN, [0.36, 0.24, 0.17]],
  paint: (t, w, side, i) => {
    const wave = t + 0.006 * Math.sin(w * 7 + side) - 0.012 * w;
    const speck = chance(i * 13 + Math.round(w * 7), 211);
    let c = mixRgb(UMBER!, RUFOUS!, 0.35 + 0.5 * speck);
    for (const at of [0.2, 0.31, 0.42, 0.53, 0.64]) {
      c = mixRgb(c, [0.8, 0.62, 0.42], 0.75 * bar(wave, at - 0.027, 0.012, 0.008)); // a pale line under each black one
      c = mixRgb(c, SOOT!, 0.95 * bar(wave, at, 0.0135, 0.006));
    }
    c = mixRgb(c, ASH!, smooth(0.725, 0.75, wave) * (0.7 + 0.3 * speck));
    c = mixRgb(c, SOOT!, bar(wave, 0.855, 0.056, 0.008));
    return c;
  },
};
/** A quail's: small and buff, a pale streak down the middle of it, and a few chestnut bars that do not meet across the shaft. */
const QUAIL: Feather = {
  wide: [0.0102, 0.0136], form: (t) => smooth(-0.06, 0.52, t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.7) / 0.315) ** 2.3)), rise: 0.0115, curve: 0.011, bow: 0.012, cup: 0.0046, down: 0.3, barbs: 104, thick: 0.00105,
  splits: [[-1, 0.57, 0.004]], shaft: [CREAM!, [0.78, 0.62, 0.42]],
  paint: (t, w, side, i) => {
    const wave = t + (side > 0 ? 0.03 : 0) + 0.014 * w;
    let c = mixRgb(BUFF!, scaleRgb(BUFF!, 0.82), chance(i, 212));
    const teeth = [0.3, 0.42, 0.54, 0.66, 0.78].reduce((most, at) => Math.max(most, bar(wave, at, 0.021, 0.008)), 0);
    c = mixRgb(c, CHESTNUT!, teeth * smooth(0.24, 0.42, w) * (side > 0 ? 0.95 : 0.8));
    return mixRgb(c, CREAM!, 1 - smooth(0.1, 0.3, w));
  },
};
/** Out of a cock pheasant's tail: narrow, drawn to a point, straw-coloured, barred all the way with narrow dark bars, its edges loose and the colour of wine. */
const PHEASANT: Feather = {
  wide: [0.0088, 0.0108], form: (t) => smooth(-0.3, 0.14, t) * (1 - 0.97 * Math.max(0, (t - 0.3) / 0.71) ** 1.7), rise: 0.021, curve: 0.004, bow: 0.005, cup: 0.0028, down: 0.06, barbs: 118, thick: 0.00175,
  splits: [[1, 0.3, 0.005], [-1, 0.6, 0.0035]], shaft: [[0.74, 0.58, 0.4], [0.3, 0.18, 0.12]],
  paint: (t, w, side, i) => {
    const wave = t - 0.016 * w + (side > 0 ? 0.012 : 0);
    const nth = wave / 0.082;
    const dark = bar(nth - Math.round(nth), 0, 0.17, 0.06) * (1 - 0.35 * smooth(0.6, 0.9, w));
    const c = mixRgb(OLIVE!, scaleRgb(OLIVE!, 0.84), chance(i, 213));
    return mixRgb(mixRgb(c, MAUVE!, smooth(0.62, 0.92, w) * 0.9), SEPIA!, dark * 0.95);
  },
};

export function threeFeathers(): ErrandForm {
  const laid: readonly (readonly [Feather, number, number, number, number])[] = [[GROUSE, -0.017, 0.0, 0.3, 1], [PHEASANT, 0.0, 0.0035, -0.05, 2], [QUAIL, 0.017, 0.007, -0.36, 3]]; // what it is, where its bite lies, how far it is turned: the three bites in one row, and nothing round them
  const made = laid.map(([f, x, z, turn, seed]) => {
    const { vane, shaft } = feather(f, seed * 10);
    const set = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(turn).translate(x, 0, z);
    return { vane: set(vane), shaft: set(shaft) };
  });
  return {
    parts: [p('cloth', made.map((m) => m.vane)), p('bone', made.map((m) => m.shaft))],
    pose: { way: 'stand', spin: 'sway', from: 0.12, pitch: 0.05, fill: 0.95 }, size: 1.6, on: 'stone', lies: [-1.5, 0, 0.1], lift: 0.008,
  };
}
