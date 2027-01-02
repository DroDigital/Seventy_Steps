/**
 * What lies and stands on risen R'lyeh (2027-01-02; docs/FLORA.md, "R'lyeh's planting plan"): one family, all of it grown in deep water and now in the air. Three strokes: the strap (weed, fallen the way the
 * water ran off it), the bowed stalk with a hand hung from it (sea-lilies, sea-pens, the hoops of the bladder-weed), and what shuts (mussel, barnacle, anemone, the mouths of the tubes). Olive-black and wet
 * brown, bone, and a little dull orange: the colours of what was sculpted for it (data/stands.ts). Each one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import type { Family, Form } from '../family';
import { cloud, clouds, painted, ramp } from '../grain';
import { bearing, cross, plus, unit, v, type Make, type Sprout } from '../sprout';
import { skinned, turned, type Ring } from '../turned';
import { between, by, dome, shunned, UP, type Tones } from './handful';

const PITCH = hex('#14130c');
const OLIVE: Tones = [hex('#211f14'), hex('#454227'), hex('#77703f')];
const LIVER: Tones = [hex('#1f1711'), hex('#40301f'), hex('#6d5537')]; // (2027-01-02: wet, and so darker and less red than it was, when a heap of it lay there like the husks of maize)
const DEAD: Tones = [hex('#4d4733'), hex('#7c7254'), hex('#a99d78')]; // (bleached, where it has lain longest)
const [MURK, HORN, BONE, CHALK] = [hex('#4b4232'), hex('#8f836b'), hex('#c6b99c'), hex('#eee5cd')];
const [BLOOD, DULL, ORANGE, AMBER] = [hex('#4c2217'), hex('#a0562a'), hex('#cf7e3e'), hex('#eab47a')];
const [JET, SLATE, PEARL] = [hex('#101417'), hex('#303a42'), hex('#a3afac')];
const WET = hex('#a9bdb6');
const [FLESH, PLEAT] = [hex('#b0795a'), hex('#5c2e22')]; // (a sea-pen's: its stalk, and the leaves of it)

const TURN = Math.PI * 2;
const along = (of: Tones, t: number): RGB => (t < 0.5 ? mixed(of[0], of[1], t * 2) : mixed(of[1], of[2], t * 2 - 1));

const SIZES = {
  mat: [512, 512], gorgon: [512, 512],
  layA: [256, 512], layB: [256, 512], hang: [256, 512], lattice: [256, 512],
  strapA: [128, 512], strapB: [128, 512], pen: [128, 512], beads: [64, 512], tube: [64, 512], arm: [64, 512], stipe: [64, 512],
  lilies: [512, 256], ranks: [512, 256], heaps: [512, 256], tubes: [256, 256],
  shell: [256, 256], barn: [256, 256], anem: [256, 256], bones: [256, 256], crust: [256, 256], crown: [256, 256],
  cone: [128, 128], plume: [128, 128], valve: [64, 128], finger: [64, 128], pleat: [64, 256], flesh: [64, 256],
} as const;
const SHEET = layOut(SIZES);

/** The breadth of a strap: it widens from its stalk, is ruffled all along, and ends torn. */
const ribbon = (wide: number, ruff: number, own: number) => (t: number): number =>
  wide * Math.min(1, 0.12 + t * 7) * (t > 0.92 ? 1 - 0.66 * ((t - 0.92) / 0.08) ** 1.6 : 1) * (0.88 + 0.13 * Math.sin(t * ruff + own) + 0.07 * Math.sin(t * ruff * 2.7 + own * 2));

/** One strap of weed: furrowed along, its edges frilled, the wet on it in long cold lights, holes gone in it; its own shade under it. */
function strap(p: Pen, r: Rng, line: readonly Point[], wide: number, of: Tones, k: number, shade = true): void {
  const [own, ruff, salt] = [r() * 90, between(r, 13, 24), Math.floor(r() * 900)];
  const half = ribbon(wide, ruff, own);
  if (shade) p.stroke(line.map(([x, y]): Point => [x + 2.4, y - 2.8]), (t) => half(t) * 1.1, () => lit(PITCH, 0.5 * k));
  const bites: [number, number, number][] = [];
  for (let n = r() < 0.5 ? Math.floor(r() * 3.9) : 0; n > 0; n--) {
    const at = line[Math.floor(line.length * between(r, 0.25, 0.97))]!;
    bites.push([at[0] + (r() * 2 - 1) * wide, at[1] + (r() - 0.5) * 9, wide * between(r, 0.12, 0.42)]);
  }
  const runs = r() < 0.5 ? 1 : -1; // (which side of it the light lies on)
  p.stroke(line, half, (t, s) => {
    const rim = ramp(0.62, 0.94, Math.abs(s));
    const frill = Math.sin(t * ruff * 4.6 + own + s * 2.3 + 2.4 * cloud(t * 30, 3, 2, salt + 9)) * rim * (0.4 + 0.9 * cloud(t * 12 + 9, s * 2 + 7, 1, salt + 5));
    const furrow = Math.abs(Math.sin(s * 5.2 + 1.6 * cloud(t * 24 + 30, s * 2 + 9, 3, salt)));
    const lies = Math.abs(s + runs * (0.3 + 0.16 * Math.sin(t * 15 + own)));
    const wet = ramp(0.3, 0.6, cloud(t * 9 + 20, s * 2 + 20, 1, salt + 3));
    const sheen = Math.min(1, ramp(0.44, 0.06, lies) * (0.34 + 0.66 * wet) + 0.34 * ramp(0.3, 0.9, frill)); // the water on it: one long cold light down a side of it, and a point on each fold of its frill
    return lit(mixed(along(of, t), WET, 0.74 * sheen), k * (0.6 + 0.16 * furrow + 0.3 * frill + 0.62 * sheen));
  }, 1, { bites });
}

/** A line that lies as a thing let go in running water does: one way, and never straight. */
function drawnOut(r: Rng, from: Point, to: Point, sway: number, n = 16): Point[] {
  const [own, turns] = [r() * 9, between(r, 1.2, 2.4)];
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy) || 1;
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const off = sway * long * Math.sin(t * turns * Math.PI + own) * Math.min(1, t * 2.4);
    return [from[0] + dx * t - (dy / long) * off, from[1] + dy * t + (dx / long) * off];
  });
}

const weed = (r: Rng): Tones => (r() < 0.62 ? OLIVE : r() < 0.93 ? LIVER : DEAD);

/** A barnacle from above: a little hill of plates with a dark door in it. */
function cone(p: Pen, r: Rng, at: Point, big: number, k: number): void {
  const [own, plates, flat] = [r() * 9, 5 + Math.floor(r() * 2.99), between(r, 0.8, 1)];
  p.disc([at[0] + 1.5, at[1] - 2], big * 1.1, () => lit(PITCH, 0.6 * k), flat);
  p.disc(at, big, (out, turn) => {
    const plate = Math.abs(Math.sin((turn * plates) / 2 + own));
    if (out < 0.3) return lit(JET, 0.9 * k);
    return lit(mixed(mixed(HORN, BONE, ramp(0.95, 0.3, out)), CHALK, 0.6 * ramp(0.5, 0.34, out)), k * (0.56 + 0.44 * plate ** 0.5) * (1.06 - 0.2 * Math.cos(turn - 2.3)) * (0.9 + 0.2 * Math.abs(Math.sin(turn * 11 + own))));
  }, flat);
}

/** A mussel from above: blue-black, ringed as it grew, its one edge worn to the pearl. */
function mussel(p: Pen, r: Rng, at: Point, turn: number, long: number, k: number): void {
  const [worn, gape] = [r(), r() < 0.1];
  p.petal([at[0] + 1.6, at[1] - 2], turn, long * 1.04, long * 0.33, () => lit(PITCH, 0.4 * k), 0.1, 0.62, 0.42);
  p.petal(at, turn, long, long * 0.3, (t, s) => {
    const ring = 0.84 + 0.2 * Math.abs(Math.sin(t * 15 + s * 1.2));
    const light = ramp(0.55, 0.05, Math.abs(s + 0.36)) * ramp(0.1, 0.5, t);
    if (gape && Math.abs(s) < 0.22 && t > 0.3) return lit(mixed(DULL, AMBER, t), 0.8 * k);
    return lit(mixed(mixed(JET, SLATE, 0.3 + 0.7 * t), PEARL, 0.55 * light + 0.6 * ramp(0.7, 1, worn) * ramp(0.35, 0.05, t) + 0.5 * ramp(0.8, 1, s)), ring * k * (1 + 0.3 * light));
  }, 0.1, 0.62, 0.42);
}

/** A limb of a sea-fan, parted again and again in the one plane, black at its root and furred with pale mouths where it is thin. */
function gorgon(p: Pen, r: Rng, from: Point, way: number, long: number, half: number, left: number, open: number, edge: number): void {
  const to: Point = [from[0] + Math.sin(way) * long, from[1] + Math.cos(way) * long];
  const old = half > 2.3;
  const [deep, pale] = [hex('#21130f'), hex('#523628')];
  const line = bow(from, to, between(r, -0.16, 0.16), 6);
  const furred = ramp(3.4, 1.2, half);
  p.stroke(line, tapered(half, half * 0.84), (t, s) => lit(mixed(deep, pale, furred * (0.5 + 0.5 * Math.abs(Math.sin(t * 21)))), 1.12 - 0.34 * s));
  if (!old) for (let q = 0; q < 2; q++) {
    const at = line[1 + Math.floor(r() * (line.length - 1))]!;
    p.disc([at[0] + (r() - 0.5) * 4.4, at[1] + (r() - 0.5) * 4.4], between(r, 0.9, 1.7), () => lit(mixed(mixed(MURK, DULL, 0.25), HORN, r() * 0.8), 0.9));
  }
  if (left <= 0 || Math.hypot((to[0] - p.w / 2) / (p.w * 0.47), (to[1] - p.h * 0.5) / (p.h * 0.48)) > edge + 0.1 * Math.sin(Math.atan2(to[0] - p.w / 2, to[1] - p.h / 2) * 5)) return;
  for (const s of r() < 0.24 ? [-1, 0.1, 1] : [-1, 1]) gorgon(p, r, to, way * 0.94 + s * open * between(r, 0.7, 1.3), long * between(r, 0.78, 0.96), Math.max(1.7, half * between(r, 0.68, 0.78)), left - (r() < 0.16 ? 2 : 1), open * 0.97, edge);
}

/** A sea-lily's stalk in a cell: bead on bead, and weed in the joints. */
const beadOf = (t: number, s: number, many: number, salt: number): RGB => {
  const f = (t * many + 0.16 * Math.cos(s * 1.4)) % 1;
  const joint = ramp(0.24, 0.02, Math.min(f, 1 - f));
  return lit(mixed(mixed(HORN, mixed(BONE, CHALK, 0.4), ramp(0.1, 0.6, f)), hex('#575230'), 0.72 * joint), (1.08 - 0.46 * Math.abs(s + 0.24)) * (0.86 + 0.28 * cloud(t * many * 1.7 + 9, s * 4 + 9, 1, salt)) * (1 - 0.34 * joint));
};

/** The hand of a lily that hangs shut: its arms side by side, each furred, curled in at the ends. */
function hand(p: Pen, r: Rng, at: Point, long: number, many: number, k: number, open: number): void {
  for (let n = 0; n < many; n++) {
    const s = ((n * 5) % many) / (many - 1) * 2 - 1;
    const end: Point = [at[0] + s * long * open, at[1] - long * between(r, 0.84, 1.04) * (1 - 0.18 * s * s)];
    const line = bow(at, [end[0] - s * long * 0.1, end[1]], s * 0.32 * open * 1.6, 10);
    p.stroke(line.map(([x, y]): Point => [x + 1.4, y - 1.8]), () => long * 0.06, () => lit(MURK, 0.6 * k));
    p.stroke(line, (t) => long * 0.058 * (0.7 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.1))), (t, q) => lit(mixed(mixed(HORN, BONE, t), CHALK, 0.6 * ramp(0.5, 1, t)), k * (Math.abs(q) < 0.24 ? 0.66 : 0.9 + 0.2 * Math.sin(t * long * 0.9)) * (1.05 - 0.14 * q)));
  }
  p.disc([at[0], at[1] - long * 0.03], long * 0.12, (out) => lit(mixed(hex('#6c6840'), MURK, out), k));
}

function paint(b: Brush): void {
  const r = createRng(51907);
  b.wither = hex('#3a2e1c');
  const mat = b.pen('mat');
  for (let n = 0; n < 104; n++) { // a heap of it from above: all drawn one way, the last let fall on top
    const [far, x] = [n / 104, 18 + 476 * ((n * 0.618) % 1)];
    const y = -130 + 380 * r() ** 1.5;
    const long = between(r, 400, 610) * (1 - 0.2 * far);
    strap(mat, r, drawnOut(r, [x, Math.max(10, y)], [x + between(r, -58, 58), Math.min(502, y + long)], between(r, 0.03, 0.075)), between(r, 7, 12) + 10 * r() ** 3, weed(r), 0.42 + 0.6 * far);
  }
  for (const [name, n] of [['layA', 19], ['layB', 15]] as const) {
    const p = b.pen(name);
    for (let k = 0; k < n; k++) {
      const s = (((k * 5) % n) / (n - 1)) * 2 - 1;
      strap(p, r, drawnOut(r, [128 + s * 62, 4], [128 + s * 84 + between(r, -18, 18), between(r, 280, 502) * (1 - 0.12 * Math.abs(s))], 0.07), between(r, 8, 17), weed(r), 0.48 + (0.58 * k) / n);
    }
  }
  const hang = b.pen('hang'); // (from its top, where it is held, down)
  for (let k = 0; k < 23; k++) {
    const s = (((k * 7) % 23) / 22) * 2 - 1;
    strap(hang, r, drawnOut(r, [128 + s * 78, 514], [128 + s * 92 + between(r, -14, 14), between(r, 10, 260) + 60 * Math.abs(s)], 0.022), between(r, 7, 14), weed(r), 0.54 + (0.5 * k) / 23);
  }
  strap(b.pen('strapA'), r, drawnOut(r, [64, -4], [66, 508], 0.018, 24), 50, OLIVE, 1, false);
  strap(b.pen('strapB'), r, drawnOut(r, [64, -4], [62, 506], 0.022, 24), 42, LIVER, 1.04, false);

  const fan = b.pen('gorgon');
  for (const s of [-1, 1, 0.1]) gorgon(fan, r, [256 + s * 8, -3], s * 0.6, between(r, 84, 98), 11, 7, 0.34, 0.9);

  painted(b, 'beads', (x, y) => {
    const s = x / 32 - 1;
    return [beadOf(y / 512, s, 30, 7), 1];
  });
  b.pen('stipe').stroke([[32, -4], [32, 516]], () => 40, (t, s) => lit(mixed(mixed(LIVER[0], mixed(LIVER[1], OLIVE[1], 0.4), 0.2 + 0.6 * t), WET, 0.5 * ramp(0.3, 0.02, Math.abs(s + 0.28)) * (0.4 + 0.6 * cloud(t * 22, 4, 1, 5))), (1 - 0.3 * Math.abs(s)) * (0.8 + 0.34 * cloud(s * 4 + 9, t * 50, 2, 9))));
  painted(b, 'tube', (x, y) => { // it was built a ring at a time, and each ring flares a little
    const [t, s] = [y / 512, x / 32 - 1];
    const age = t * 23 + 0.6 * cloud(x, y, 30, 3) + 0.2 * Math.cos(s * 1.5);
    const f = age % 1;
    return [lit(mixed(mixed(MURK, HORN, 0.35 + 0.5 * cloud(9, age, 1, 4)), BONE, 0.85 * ramp(0.68, 0.94, f) * (0.4 + 0.6 * t)), (1.05 - 0.4 * Math.abs(s + 0.2)) * (0.84 + 0.3 * clouds(x, y, 14, 5)) * (1 - 0.42 * ramp(0.18, 0, f))), 1];
  });
  const arm = b.pen('arm'); // a feather of a hundred fingers, its rib jointed
  for (let k = 0; k < 230; k++) {
    const [t, s] = [k / 230, k % 2 ? 1 : -1];
    const y = 6 + t * 480;
    const long = 29 * Math.sin(Math.PI * Math.min(1, 0.26 + t * 0.8)) ** 0.5;
    arm.petal([32, y], s * between(r, 0.5, 0.62), long * between(r, 1.05, 1.25), 2.5, (q) => lit(mixed(mixed(HORN, BONE, 0.2 + 0.7 * q), CHALK, 0.24 * t), (s > 0 ? 0.88 : 1.04) * between(r, 0.78, 1.1)), s * 0.14);
  }
  arm.stroke([[32, -2], [32, 500]], tapered(8, 2.6), (t, s) => lit(mixed(HORN, BONE, 0.3 + 0.4 * t), (1.05 - 0.3 * Math.abs(s)) * (0.78 + 0.3 * Math.abs(Math.sin(t * 130)))));
  hand(b.pen('crown'), r, [128, 250], 236, 11, 1.02, 0.44);

  const pen = b.pen('pen'); // a sea-pen from the side: leaves of pleated flesh, set off a round stalk and turned up, less and less of them to a point; the little mouths along the rim of each
  for (let k = 0; k < 44; k++) {
    const [t, s] = [Math.floor(k / 2) / 21, k % 2 ? 1 : -1];
    pleat(pen, r, [64 + s * 3, 116 + t * 350], s * (0.98 - 0.52 * t), 66 * quill(t) * between(r, 0.84, 1.1), s, s > 0 ? 0.78 : 1);
  }
  pen.stroke([[64, -4], [64, 496]], (t) => (t < 0.24 ? 13 - 24 * Math.abs(t - 0.09) : 10.5 * (1 - t) ** 0.8 + 1), (t, s) => flesh(t, s));

  painted(b, 'lattice', (x, y) => { // the glass-sponge's basket: a square net, and cords over it aslant
    const t = y / 512;
    const [u, w] = [x / 256, t * (20 - 3 * t)];
    const gu = Math.abs(((u * 11 + 0.03 * Math.sin(y * 0.06)) % 1) - 0.5);
    const gw = Math.abs((w % 1) - 0.5);
    const cord = Math.min(Math.abs(((u * 5.5 + w * 0.22) % 1) - 0.5), Math.abs(((u * 5.5 - w * 0.22 + 40) % 1) - 0.5));
    const solid = Math.max(ramp(0.36, 0.41, gu), ramp(0.33, 0.39, gw), ramp(0.1, 0.06, cord), ramp(0.1, 0.05, t), ramp(0.965, 0.98, t));
    if (solid < 0.02) return null;
    return [lit(mixed(mixed(HORN, BONE, 0.3 + 0.6 * t), CHALK, 0.5 * ramp(0.42, 0.5, Math.max(gu, gw)) + 0.3 * ramp(0.08, 0.02, cord)), (0.72 + 0.34 * ramp(0.34, 0.5, Math.max(gu, gw))) * (0.84 + 0.3 * clouds(x, y, 34, 3)) * (1 - 0.34 * ramp(0.2, 0, t))), solid];
  });

  const shell = b.pen('shell');
  for (let k = 0; k < 300; k++) { // a bed of them, the live ones standing over the dead
    const [a, d] = [r() * TURN, Math.sqrt(r()) * 108];
    const at: Point = [128 + Math.sin(a) * d, 128 + Math.cos(a) * d];
    if (k % 11 === 0) cone(shell, r, at, between(r, 5, 9), 0.8);
    else mussel(shell, r, at, r() * TURN, between(r, 21, 36), 0.6 + 0.52 * (k / 300));
  }
  const barn = b.pen('barn');
  for (let k = 0; k < 150; k++) {
    const [a, d] = [k * 2.399 + r(), Math.sqrt(r()) * 110];
    cone(barn, r, [128 + Math.sin(a) * d, 128 + Math.cos(a) * d], between(r, 7, 12) + 15 * r() ** 3, 0.5 + 0.4 * (k / 150));
  }
  const crust = b.pen('crust'); // what the tide's height has set on the stone: mussels below, barnacles over them, its upper edge uneven
  for (let k = 0; k < 330; k++) {
    const [x, t] = [4 + r() * 248, r() ** 0.86];
    const top = 206 + 30 * Math.sin(x * 0.05) + 16 * Math.sin(x * 0.17 + 2);
    const y = t * top;
    if (r() < 0.16 + 0.78 * ramp(0.34, 0.8, t)) cone(crust, r, [x, y], between(r, 4, 9) + 6 * r() ** 3, 0.68 + 0.34 * (k / 330));
    else mussel(crust, r, [x, y], between(r, -0.9, 0.9), between(r, 22, 36), 0.66 + 0.46 * (k / 330));
  }
  painted(b, 'anem', (x, y) => { // shut for want of water: a drop of wet flesh, smooth, drawn in to one mouth
    const [u, t] = [x / 256, y / 256];
    const fold = Math.abs(Math.sin(u * Math.PI * 23 + 1.6 * cloud(x, y, 30, 3)));
    const drawn = ramp(0.66, 0.9, t);
    const wet = ramp(0.5, 0.86, cloud(x, y * 0.7, 30, 8)) * ramp(0.3, 0.5, t) * ramp(0.86, 0.66, t);
    const c = mixed(mixed(MURK, mixed(BLOOD, MURK, 0.25), ramp(0.05, 0.3, t)), mixed(BLOOD, DULL, 0.24), ramp(0.3, 0.75, t) * (0.3 + 0.6 * clouds(x, y, 46, 5)));
    return [lit(mixed(mixed(c, BLOOD, 0.8 * ramp(0.9, 1, t)), WET, 0.6 * wet), (0.9 - 0.34 * drawn * (1 - fold)) * (0.84 + 0.3 * clouds(x, y, 18, 5)) * (1 + 0.3 * wet)), 1];
  });
  const finger = b.pen('finger');
  finger.petal([32, -3], 0, 128, 15, (t, s) => lit(mixed(mixed(DULL, ORANGE, t), AMBER, 0.6 * ramp(0.5, 1, t)), 1.06 - 0.34 * Math.abs(s + 0.2)), 0.06, 0.3, 0.8);
  painted(b, 'cone', (x, y) => {
    const t = y / 128;
    const plate = Math.abs(Math.sin((x / 128) * Math.PI * 6));
    return [lit(mixed(mixed(HORN, BONE, t), CHALK, 0.6 * ramp(0.8, 1, t)), (0.56 + 0.44 * plate ** 0.5) * (0.86 + 0.2 * Math.abs(Math.sin(x * 0.7)))), 1];
  });
  const plume = b.pen('plume');
  for (let k = 0; k < 26; k++) {
    const s = (((k * 7) % 26) / 25) * 2 - 1;
    plume.petal([64, 2], s * 0.86, between(r, 92, 122) * (1 - 0.14 * Math.abs(s)), 6, (t, q) => lit(mixed(hex('#3c1712'), mixed(hex('#8e3a22'), ORANGE, 0.5 * t), ramp(0, 0.7, t)), (0.72 + 0.34 * (k / 26)) * (1.05 - 0.3 * q)), s * 0.1);
  }
  const valve = b.pen('valve');
  mussel(valve, r, [32, 2], 0, 122, 1.06);
  painted(b, 'pleat', (x, y) => { // the body of a sea-pen that has shut, from its foot to its point and once about it (its back in the middle): pleat on pleat of wet flesh slanted up from its back, and along the rim of each its mouths
    const [t, u] = [y / 256, x / 64];
    const back = Math.abs(u * 2 - 1);
    const rows = t * (15 + 5 * t) - back * 1.5;
    const f = rows - Math.floor(rows);
    const rim = ramp(0.5, 0.74, f) * ramp(1, 0.9, f);
    const mouth = rim * ramp(-0.1, 0.5, Math.cos(back * 17 + Math.floor(rows) * 2.1)) * ramp(0.06, 0.16, back);
    const wet = ramp(0.16, 0.02, Math.abs(u - 0.36)) * (0.35 + 0.65 * ramp(0.35, 0.6, cloud(t * 20, u * 3, 1, 21)));
    const c = mixed(mixed(PLEAT, FLESH, 0.14 + 0.8 * f * (0.5 + 0.5 * t)), mixed(FLESH, AMBER, 0.4), 0.5 * ramp(0.1, 0.02, back));
    return [lit(mixed(mixed(c, CHALK, 0.9 * mouth), WET, 0.55 * wet * (1 - mouth)), 0.5 + 0.5 * f + 0.2 * mouth + 0.42 * wet), 1];
  });
  painted(b, 'flesh', (x, y) => [flesh(y / 256, x / 32 - 1), 1]);
  strewn(b, r);
  far(b, r);
  b.mottle(0.12);
}

/** What the last of the water left: "the carcasses of decaying fish" (Dagon), a star, a few valves. */
function strewn(b: Brush, r: Rng): void {
  const p = b.pen('bones');
  for (const [x, y, way, long] of [[72, 40, 0.5, 190], [196, 228, 3.5, 150]] as const) {
    const at = (t: number, off = 0): Point => [x + Math.sin(way) * long * t + Math.cos(way) * off, y + Math.cos(way) * long * t - Math.sin(way) * off];
    const spine = Array.from({ length: 9 }, (_, k) => at(k / 8, 7 * Math.sin(k * 0.6)));
    for (const [dx, k] of [[2, 0], [0, 1]] as const) {
      const ink = (c: RGB): RGB => (k ? c : lit(PITCH, 0.7));
      p.stroke(spine.map(([a, e]): Point => [a + dx, e - dx]), tapered(3.6, 1.7), (t) => ink(lit(mixed(HORN, CHALK, 0.6), 0.8 + 0.3 * Math.abs(Math.sin(t * 50)))));
      for (let n = 0; n < 24; n++) {
        const [t, s] = [0.2 + 0.58 * (Math.floor(n / 2) / 11), n % 2 ? 1 : -1];
        const from = at(t, 7 * Math.sin(t * 4.8));
        const reach = long * 0.15 * Math.sin(Math.PI * Math.min(1, 0.25 + (t - 0.2) * 1.3)) * between(r, 0.6, 1.1);
        p.petal([from[0] + dx, from[1] - dx], way + s * 1.2, reach, 1.9, () => ink(lit(mixed(HORN, BONE, 0.7), 1.02)), s * 0.3);
      }
      p.petal(at(0.17).map((q, i) => q + (i ? -dx : dx)) as unknown as Point, way + Math.PI, long * 0.2, long * 0.066, (t) => ink(lit(mixed(HORN, BONE, t), 1)), 0.05);
      for (const s of [-1, 1]) p.petal(at(0.95), way + s * 0.5, long * 0.17, 5, () => ink(lit(mixed(HORN, BONE, 0.4), 0.9)));
    }
    p.disc(at(0.075), long * 0.017, () => lit(JET, 1));
  }
  for (const [x, y, big] of [[196, 64, 42], [44, 186, 30]] as const) for (let k = 0; k < 5; k++) p.petal([x, y], (k / 5) * TURN + 0.3, big * between(r, 0.84, 1.05), big * 0.19, (t, s) => lit(mixed(mixed(ORANGE, AMBER, 0.3), DULL, ramp(0.2, 0.9, Math.abs(s))), 1.02 - 0.12 * t), between(r, -0.2, 0.2), 0.16, 0.9);
  for (let k = 0; k < 13; k++) mussel(p, r, [between(r, 24, 232), between(r, 24, 232)], r() * TURN, between(r, 15, 25), 0.95);
}

/** How long a sea-pen's leaves are along it: the longest low down, and then ever shorter to its point. */
const quill = (t: number): number => Math.min(1, 0.42 + 2.6 * Math.max(0, t)) * (1 - 0.86 * Math.max(0, t) ** 1.25);

/** One leaf of a sea-pen: dark wet flesh in pleats, turned up at its end, and its rim set with pale mouths. */
function pleat(p: Pen, r: Rng, at: Point, way: number, long: number, side: number, k: number, broad = 0.27): void {
  const own = r() * 9;
  p.petal([at[0] + 1.6, at[1] - 3], way, long * 1.03, long * broad * 1.1, () => lit(PITCH, 0.8 * k), -side * 0.3, 0.7, 0.5);
  p.petal(at, way, long, long * broad, (t, e) => {
    const fold = Math.abs(Math.sin(e * 5.4 + t * 2 + own));
    const mouths = ramp(0.62, 0.9, Math.max(Math.abs(e) * ramp(0.1, 0.4, t), t * 0.94)) * ramp(-0.5, 0.5, Math.sin(t * long * 0.62 + own + e * 3));
    const wet = ramp(0.34, 0.04, Math.abs(e + side * 0.34)) * ramp(0.1, 0.4, t);
    return lit(mixed(mixed(mixed(PLEAT, FLESH, 0.14 + 0.5 * t * fold), WET, 0.34 * wet), BONE, 0.9 * mouths), k * (0.62 + 0.34 * fold + 0.3 * wet + 0.34 * mouths));
  }, -side * 0.3, 0.7, 0.5);
}

/** ...and its stalk, round and smooth and wet, paler at the foot it held by. */
const flesh = (t: number, s: number): RGB => {
  const wet = ramp(0.22, 0.03, Math.abs(s + 0.34)) * (0.5 + 0.5 * cloud(t * 26 + 4, 7, 1, 12));
  return lit(mixed(mixed(mixed(FLESH, AMBER, 0.34 * ramp(0.4, 0.02, t)), PLEAT, 0.4 * ramp(0.3, 1, t)), WET, 0.7 * wet), (1.12 - 0.62 * Math.abs(s + 0.3) ** 1.4) * (0.9 + 0.16 * Math.sin(t * 90)) + 0.4 * wet);
};

/** What is seen from afar: a rank of each from the side. */
function far(b: Brush, r: Rng): void {
  const lilies = b.pen('lilies');
  for (let k = 0; k < 17; k++) {
    const [x, high, m] = [30 + ((k * 7) % 17) * 27 + between(r, -8, 8), between(r, 128, 238) * (k < 9 ? 1 : 0.8), 0.6 + 0.44 * (k / 17)];
    const lean = between(r, 14, 46);
    const line: Point[] = [...bow([x, -2], [x + lean * 0.4, high], 0.05, 9), [x + lean * 0.66, high + 7], [x + lean, high + 2], [x + lean * 1.16, high - 9]];
    lilies.stroke(line, tapered(3.6, 2.5), (t, s) => lit(beadOf(t, s, high / 6, 9), m));
    hand(lilies, r, line[line.length - 1]!, between(r, 40, 60), 7, m, 0.42);
  }
  const ranks = b.pen('ranks');
  for (let k = 0; k < 19; k++) {
    const [x, high, m] = [26 + ((k * 8) % 19) * 25.5 + between(r, -7, 7), between(r, 130, 246) * (k < 9 ? 1 : 0.78), 0.62 + 0.42 * (k / 19)];
    const line = bow([x, -2], [x + between(r, 26, 84), high * between(r, 0.72, 0.96)], -0.24, 14);
    ranks.stroke(line, (t) => (t < 0.24 ? 3.4 : 1.4 + 10.5 * quill((t - 0.24) / 0.76)), (t, s) => {
      if (t < 0.25 || Math.abs(s) < 0.14) return lit(mixed(FLESH, HORN, 0.3), m * 1.1);
      const leaf = Math.abs(Math.sin(t * 34 - Math.abs(s) * 2.4));
      return lit(mixed(mixed(PLEAT, FLESH, 0.3 + 0.4 * leaf), BONE, 0.6 * leaf * ramp(0.5, 0.95, Math.abs(s))), m * (s > 0 ? 0.78 : 1.1) * (0.74 + 0.34 * leaf));
    });
  }
  const heaps = b.pen('heaps');
  for (let k = 0; k < 74; k++) { // stalks fallen over each other, their straps hung down before them
    const [x, m] = [24 + ((k * 29) % 74) * 6.3, 0.54 + 0.5 * (k / 74)];
    const top = (96 + 120 * Math.abs(Math.sin(x * 0.0165 + 0.4)) + 26 * Math.sin(x * 0.06)) * between(r, 0.7, 1) * (1 - 0.4 * (k / 74));
    const to = Math.min(500, x + between(r, 16, 64));
    strap(heaps, r, [[x, Math.max(8, top - 26)], [x + (to - x) * 0.3, top], [x + (to - x) * 0.72, top - 8], [to, top * 0.5], [to + between(r, -5, 9), between(r, 0, 12)]], between(r, 6, 11), weed(r), m);
  }
  const tubes = b.pen('tubes');
  for (let k = 0; k < 21; k++) {
    const [x, high, m] = [20 + ((k * 8) % 21) * 10.8, between(r, 104, 232) * (k < 11 ? 1 : 0.72), 0.6 + 0.44 * (k / 21)];
    const line = bow([x + (128 - x) * 0.3, -2], [x + between(r, -8, 8), high], between(r, -0.12, 0.12), 10);
    tubes.stroke(line, tapered(5.5, 8), (t, s) => {
      const f = (t * high) / 9 % 1;
      return lit(mixed(mixed(MURK, HORN, 0.6), BONE, 0.8 * ramp(0.6, 0.95, f) * (0.3 + 0.7 * t)), m * (1.06 - 0.4 * Math.abs(s + 0.2)) * (1 - 0.3 * ramp(0.2, 0, f)));
    });
    const tip = line[line.length - 1]!;
    tubes.disc(tip, 8, (out) => (out > 0.66 ? lit(BONE, m) : lit(JET, m)), 0.42);
    if (k % 3 === 0) for (let q = 0; q < 9; q++) tubes.petal([tip[0], tip[1] - 2], (q / 8 - 0.5) * 1.9, between(r, 15, 23), 2.3, (t) => lit(mixed(hex('#5c2117'), ORANGE, 0.55 * t), m));
  }
}

const AIR: Make = { flex: 0.5, flutter: 0.02 };

/** A round thing along a bent line: `half` units through at each part of it. */
function bent(b: Sprout, line: readonly V3[], half: (t: number) => number, sides: number, cell: string, o: { light?: readonly [number, number]; flex?: number; tint?: RGB; bough?: readonly [number, number]; phase?: number } = {}): void {
  const last = line.length - 1;
  const shun = shunned(line);
  const at = (t: number): V3 => {
    const k = Math.min(last - 1, Math.floor(t * last));
    return plus(line[k]!, plus(line[k + 1]!, line[k]!, -1), t * last - k);
  };
  const [from, to] = o.light ?? [0.7, 1.05];
  skinned(b, SHEET, sides, last, (u, t) => {
    const ahead = unit(plus(at(Math.min(1, t + 0.5 / last)), at(Math.max(0, t - 0.5 / last)), -1));
    const side = unit(cross(ahead, shun));
    const a = u * TURN;
    return plus(plus(at(t), side, Math.sin(a) * half(t)), cross(ahead, side), Math.cos(a) * half(t));
  }, { cell, flex: o.flex ?? 0.5, up: 0.3, light: (_, t) => from + (to - from) * t, ...(o.tint ? { tint: o.tint } : {}), ...(o.bough ? { bough: o.bough } : {}), phase: o.phase ?? 0 });
}

/** Weed on the ground, drawn out the way the water went. */
const kelp: Form = {
  variants: [6, 4, 2], bows: true, uneven: 0.16,
  make(b, level, r) {
    if (level === 2) {
      dome(b, r, 'mat', 13, 0.85, { light: [0.98, 0.98] }, false);
      return;
    }
    const wide = by(level, 3.3, 5, 0);
    const line = [-1, -0.35, 0.3, 1].map((t) => plus(v(0, 0.52 * (1 - 0.8 * t * t), 0), bearing(0), t * wide * 1.7));
    b.strip(line, () => wide, bearing(1.57 + (r() - 0.5) * 0.4), 'mat', { light: [0.92, 0.96], normal: unit(v(0, 1, 0.16)), flex: 0 });
    for (let k = 0; k < by(level, 3, 1, 0); k++) {
      const yaw = (r() - 0.5) * 1.1;
      const from = plus(plus(v(0, 0.1, 0), bearing(yaw + 1.57), (r() * 2 - 1) * 2), bearing(yaw), -between(r, 3, 6));
      const [long, high, wave] = [between(r, 8, 12), between(r, 0.72, 1.1), r() * 3];
      const steps = by(level, 5, 3, 1);
      const pts = Array.from({ length: steps + 1 }, (_, q) => {
        const t = q / steps;
        return plus(plus(from, bearing(yaw + 0.3 * Math.sin(t * 4 + wave)), t * long), UP, (high * (0.3 + 0.7 * Math.abs(Math.sin(t * 4.2 + wave))) + 0.06) * (1 - t ** 3) - 0.06); // (and the end of it lies on the ground: none of it sticks out over the stones)
      });
      b.strip(pts, (t) => between(r, 0.98, 1.02) * by(level, 1.5, 2.3, 1) * (0.75 + 0.35 * Math.sin(Math.PI * t)), unit(plus(bearing(yaw + 1.57), UP, (r() - 0.5) * 0.36)), k % 2 ? 'layA' : 'layB', { light: [0.84, 1.1], normal: unit(v(0, 1, 0.3)), flex: 0.1 });
    }
  },
};

/** Blue-black valves, closed hard on each other, a few standing. */
const mussels: Form = {
  variants: [5, 3, 2], uneven: 0.12,
  make(b, level, r) {
    const wide = by(level, 4.9, 7, 15);
    const turn = r() * 6;
    b.face(v(0, 0.5 + 0.3 * r(), 0), unit(v((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12)), wide, 'shell', { flex: 0, light: [1, 1] }, turn);
    for (let k = 0; k < by(level, 7, 0, 0); k++) {
      const yaw = k * 2.399 + r();
      const at = plus(v(0, 0.16, 0), bearing(yaw), wide * 0.64 * Math.sqrt((k + 0.4) / 7));
      const tip = plus(plus(at, UP, between(r, 0.55, 0.84)), bearing(r() * 6), between(r, 0.1, 0.9));
      b.strip([at, tip], () => between(r, 0.34, 0.46), bearing(yaw + r()), 'valve', { flex: 0, light: [0.62, 1.14] });
    }
  },
};

const barnacles: Form = {
  variants: [5, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const wide = by(level, 5.4, 8, 20);
    b.face(v(0, 0.34 + 0.3 * r(), 0), unit(v((r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1)), wide, 'barn', { flex: 0, light: [0.94, 0.94] }, r() * 6);
    for (let k = 0; k < by(level, 4, 0, 0); k++) {
      const [out, big] = [between(r, 0.3, 0.66), between(r, 0.55, 1)];
      const at = plus(v(0, 0.14, 0), bearing(k * 2.4 + r()), wide * out);
      turned(b, SHEET, at, [[0.72 * big, 0], [0.3 * big, 0.86 * big], [0.05, 0.5 * big]], 6, { cell: 'cone', flex: 0, map: (u, t) => [u, Math.min(1, t * 1.9) * (t > 0.6 ? 0.2 : 1)], light: (_, t) => (t > 0.9 ? 0.3 : 0.72 + 0.4 * t) });
    }
  },
};

/** The line the last of the water left. */
const bones: Form = {
  variants: [6, 3, 2], uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      b.face(v(0, 0.5, 0), UP, 11, 'mat', { flex: 0, light: [1, 1] }, r() * 6);
      return;
    }
    const wide = by(level, 3.4, 5, 0);
    b.face(v(0, 0.3, 0), UP, wide * 1.25, 'layB', { flex: 0, light: [0.94, 0.94] }, r() * 6);
    b.face(v(0, 0.66 + 0.2 * r(), 0), unit(v((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3)), wide, 'bones', { flex: 0, light: [1.02, 1.02] }, r() * 6);
  },
};

/** An anemone, shut for want of water; one in some still held open. */
function anemone(b: Sprout, r: Rng, level: 0 | 1 | 2, at: V3, big: number, open: boolean): void {
  const wide = big * between(r, 0.56, 0.68);
  const [turn, sag] = [r() * 6, r() * 9];
  const rings: readonly Ring[] = level === 0 ? [[wide * 1.3, -0.04], [wide * 1.16, big * 0.26], [wide * 0.96, big * 0.56], [wide * 0.56, big * 0.84], [wide * 0.2, big * 0.9], [wide * 0.05, big * 0.72]] : [[wide * 1.25, -0.04], [wide * 1.02, big * 0.5], [wide * 0.14, big * 0.9]];
  turned(b, SHEET, at, rings, by(level, 9, 6, 5), { cell: 'anem', flex: 0, wave: (a) => 1 + 0.06 * Math.sin(a * TURN * 2 + sag), axis: unit(plus(UP, bearing(turn), 0.24 * r())), light: (_, t) => 0.56 + 0.5 * t, bough: [0, 0.02], phase: r() });
  if (open && level === 0) for (let k = 0; k < 11; k++) {
    const way = turn + (k / 11) * TURN;
    const from = plus(plus(at, UP, big * 0.86), bearing(way), wide * 0.36);
    const reach = wide * between(r, 0.7, 1.05);
    b.strip([from, plus(plus(from, bearing(way), reach * 0.5), UP, big * 0.16), plus(plus(from, bearing(way), reach), UP, -big * between(r, 0, 0.3))], () => wide * 0.13, bearing(way + 1.57), 'finger', { flex: 0, light: [0.8, 1.1], bough: [0, 0.16], phase: r() });
  }
}

const anemones: Form = {
  variants: [6, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const n = by(level, 3, 3, 3);
    for (let k = 0; k < n; k++) {
      const at = k === 0 ? v(0, 0, 0) : plus(v(0, 0, 0), bearing(k * 2.3 + r()), by(level, 1, 1.4, 4) * between(r, 0.8, 1.15));
      anemone(b, r, level, at, (k === 0 ? 1 : between(r, 0.34, 0.74)) * by(level, 1, 1.3, 1), k === 0 && r() < 0.22);
    }
    if (level < 2) b.face(v(0, 0.12, 0), UP, by(level, 2.1, 3, 1), 'shell', { flex: 0, light: [0.8, 0.8] }, r() * 6);
  },
};

/** Oarweed: its stalk still half up, and the hand of straps at the end of it hung over to the ground. */
const oarweed: Form = {
  variants: [5, 3, 2], bows: true, casts: true, uneven: 0.14,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.3]) b.card(v(0, -0.06, 0), turn + 1.57, 0.96, 0.1, 1.7, 'heaps', 1, { ...AIR, light: [0.7, 1.05] }, 0);
      return;
    }
    const n = by(level, 3, 2, 0);
    for (let k = 0; k < n; k++) {
      const yaw = (k - 1) * 0.66 + (r() - 0.5) * 0.5;
      const [high, lean, phase] = [(k === 0 ? 0.94 : between(r, 0.4, 0.8)), between(r, 0.5, 1.05), r()];
      const foot = plus(v(0, -0.04, 0), bearing(k * 2.4), k === 0 ? 0 : 0.24);
      const stalk = [0, 0.4, 0.75, 1].map((t) => plus(plus(foot, UP, high * Math.sin(t * 1.5)), bearing(yaw), lean * t ** 1.8));
      b.tube(level === 0 ? stalk : [stalk[0]!, stalk[3]!], tapered(0.034, 0.022), 3, 'stipe', { ...AIR, light: [0.5, 1], phase });
      const tip = stalk[3]!;
      for (let q = 0; q < by(level, 7, 3, 0); q++) {
        const way = yaw + (((q * 5) % 7) / 6 - 0.5) * 2.1 + (r() - 0.5) * 0.5;
        const [out, drag] = [between(r, 0.1, 0.42), between(r, 0.2, 0.9)];
        const top = q < 2 ? tip : plus(tip, plus(stalk[2]!, tip, -1), r() * 0.8); // (they leave it one after another, and not all from its end: or it is a lampshade)
        const down = plus(top, bearing(way), out);
        const line = level === 0
          ? [top, plus(plus(top, bearing(way), out * 0.5), UP, 0.05), plus(down, UP, -high * 0.3), v(down.x, 0.1, down.z), plus(v(down.x, 0.03, down.z), bearing(yaw + (r() - 0.5)), drag)]
          : [top, plus(down, UP, -high * 0.2), plus(v(down.x, 0.03, down.z), bearing(yaw), drag * 0.5)];
        b.strip(line, (t) => by(level, 0.118, 0.19, 0) * (0.6 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.2))), bearing(way + 1.57), q % 3 === 1 ? 'strapB' : 'strapA', { ...AIR, light: [0.94, 0.72], normal: unit(plus(bearing(way), UP, 0.9)), bough: [0, 0.05], phase: (phase + q * 0.13) % 1 });
      }
    }
  },
};

/** The arms of a lily about `axis`: they leave its cup at a slant, run on beside each other (`open`: 0 shut, 1 a bowl) and roll in at their ends. */
function arms(b: Sprout, r: Rng, at: V3, axis: V3, n: number, long: number, half: number, open: number, steps: number, o: Make): void {
  const a = unit(axis);
  const s0 = unit(Math.abs(a.y) > 0.95 ? { x: 1, y: 0, z: 0 } : cross({ x: 0, y: 1, z: 0 }, a));
  const u0 = cross(a, s0);
  const turn = r() * 6;
  for (let k = 0; k < n; k++) {
    const w = turn + ((k + (r() - 0.5) * 0.3) / n) * TURN;
    const out = plus({ x: s0.x * Math.cos(w), y: s0.y * Math.cos(w), z: s0.z * Math.cos(w) }, u0, Math.sin(w));
    const [own, curl] = [long * between(r, 0.84, 1.08), between(r, 1.2, 2.6)];
    const line: V3[] = [at];
    let p = at;
    for (let i = 1; i <= steps; i++) {
      const t = (i - 0.5) / steps;
      const way = 1.15 * (1 - ramp(0, 0.4, t)) + open * 0.95 * ramp(0, 0.5, t) - curl * ramp(0.72, 1, t);
      p = plus(plus(p, a, (Math.cos(way) * own) / steps), out, (Math.sin(way) * own) / steps);
      line.push(p);
    }
    b.strip(line, (t) => half * (1 - 0.35 * t), cross(a, out), 'arm', { normal: unit(plus(plus(out, a, 0.5), UP, 0.6)), ...o });
  }
}

/** A sea-lily: bead on bead to a neck that bows, and from it a hand of feathered arms, shut; few still held open, as they were in the water. */
function lily(b: Sprout, r: Rng, level: 0 | 1, foot: V3, tall: number, yaw: number): void {
  const [mood, phase] = [r(), r()];
  const open = mood > 0.95;
  const reach = tall * (open ? 0.12 : between(r, 0.2, 0.34));
  const steps = by(level, 7, 4, 1);
  const line = Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    const over = open ? 0 : Math.max(0, (t - 0.7) / 0.3);
    return plus(plus(foot, UP, tall * (0.98 * Math.sin(Math.min(1, t * 1.16) * 1.57) - 0.17 * over * over)), bearing(yaw), reach * (0.4 * t * t + 0.6 * t ** 4));
  });
  b.tube(line, tapered(0.015 * tall + 0.006, 0.01 * tall + 0.004), level === 0 ? 3 : 2, 'beads', { flex: 0.7, light: [0.58, 1.04], phase });
  const [tip, before] = [line[steps]!, line[steps - 1]!];
  const axis = open ? plus(UP, bearing(yaw), 0.3) : unit(plus(unit(plus(tip, before, -1)), UP, -0.5));
  const long = tall * between(r, 0.3, 0.4);
  if (level === 1) {
    if (open) arms(b, r, tip, axis, 7, long * 0.95, long * 0.17, 0.6, 3, { flex: 0.7, light: [0.86, 1.06], phase });
    else for (const turn of [0.3, 1.87]) b.strip([plus(tip, UP, -long * 1.02), plus(tip, UP, 0.02)], () => long * 0.52, bearing(yaw + turn), 'crown', { flex: 0.7, light: [0.98, 0.9], phase });
    return;
  }
  arms(b, r, tip, axis, open ? 13 : 11, long, long * 0.115, open ? between(r, 0.5, 0.8) : between(r, 0, 0.16), 5, { flex: 0.7, light: [0.8, 1.1], bough: [0, 0.09], phase });
  turned(b, SHEET, plus(tip, axis, -long * 0.06), [[0.012, 0], [long * 0.11, long * 0.07], [long * 0.1, long * 0.17]], 5, { cell: 'beads', axis, flex: 0.7, tint: [0.62, 0.64, 0.42], phase });
}

const lilies: Form = {
  variants: [7, 4, 2], bows: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.3]) b.card(v(0, -0.04, 0), turn + 1.57, 1.02, 0.08, 1.95, 'lilies', 1, { ...AIR, light: [0.66, 1.04] }, 0);
      return;
    }
    const n = by(level, 2 + Math.floor(r() * 1.99), 2, 0);
    for (let k = 0; k < n; k++) lily(b, r, level, k === 0 ? v(0, -0.03, 0) : plus(v(0, -0.03, 0), bearing(k * 2.2 + r()), between(r, 0.16, 0.34)), k === 0 ? 1 : between(r, 0.5, 0.84), (r() - 0.5) * 1.1);
  },
};

/**
 * Sea-pens, which stood across the stream to catch what it brought: a round stalk of flesh, and off both sides of it pleated leaves with their mouths along the rim. In the air they cannot hold themselves:
 * each has gone over from a third of its height on, its point hung toward the ground. (2027-01-02: they were flat and brown and stood straight, and were the tail feathers of a turkey.)
 */
const pens: Form = {
  variants: [6, 4, 2], bows: true, casts: true, uneven: 0.16,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.2]) b.card(v(0, -0.04, 0), turn + 1.57, 1, 0.16, 1.9, 'ranks', 1, { ...AIR, light: [0.68, 1.04] }, 0);
      return;
    }
    const gone = (r() - 0.5) * 0.6; // (all of one foot went over the one way, more or less)
    for (let k = 0; k < by(level, 2 + Math.floor(r() * 2.6), 2, 0); k++) {
      const yaw = gone + (r() - 0.5) * 0.9;
      const [tall, over, phase] = [k === 0 ? 1 : between(r, 0.36, 0.84), between(r, 1.05, 2.15), r()];
      const steps = by(level, 12, 5, 1);
      let at = plus(v(0, -0.05, 0), bearing(k * 2.4 + r()), k === 0 ? 0 : between(r, 0.2, 0.4));
      const line = [at];
      const own = tall * 1.16;
      for (let q = 1; q <= steps; q++) {
        const t = (q - 0.5) / steps;
        const way = 0.1 + over * ramp(0.26, 1, t) ** 1.25;
        at = plus(plus(at, UP, (Math.cos(way) * own) / steps), bearing(yaw), (Math.sin(way) * own) / steps);
        line.push(at);
      }
      const side = bearing(yaw + 1.57);
      const o: Make = { ...AIR, light: [0.7, 1.16], phase };
      const from = Math.round(steps * 0.28);
      const [stalk, body] = [line.slice(0, from + 1), line.slice(from)];
      const fat = tall * between(r, 0.062, 0.084);
      const round = (t: number): number => fat * Math.min(1, 0.4 + t * 5) * (1 - t ** 1.7) ** 0.8 + tall * 0.004;
      bent(b, stalk, (t) => tall * (0.036 - 0.05 * Math.abs(t - 0.35)), by(level, 5, 3, 3), 'flesh', { light: [0.7, 1.1], flex: 0.5, phase });
      bent(b, body, round, by(level, 7, 4, 3), 'pleat', { light: [0.94, 1.14], flex: 0.5, phase });
      b.vee(body, (t) => round(t) * 1.75, side, 'pen', -0.3, { ...o, v: [0.24, 0.99], bough: [0, 0.03], normal: unit(plus(UP, bearing(yaw + Math.PI), 0.7)) }); // (the ends of the leaves, along both its sides)
    }
  },
};

/** A thicket of tubes, crooked and all of their own heights; out of a few of them the dark red plume still hangs. */
const worms: Form = {
  variants: [5, 3, 2], stiff: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.2, 1.7]) b.card(v(0, -0.04, 0), turn, 1, 0.05, 0.95, 'tubes', 1, { flex: 0.1, flutter: 0, light: [0.62, 1.05] });
      return;
    }
    const n = by(level, 17, 9, 0);
    for (let k = 0; k < n; k++) {
      const [turn, tall] = [k * 2.399 + r() * 0.5, k === 0 ? 1 : (0.24 + 0.7 * r() ** 1.5) * (1 - 0.2 * (k / n))];
      const out = 0.05 + 0.34 * Math.sqrt(k / n);
      const foot = plus(v(0, -0.04, 0), bearing(turn), k === 0 ? 0 : out * 0.62);
      const crook = bearing(r() * 6);
      const line = by(level, [0, 0.3, 0.65, 1], [0, 0.5, 1], [0, 1]).map((t) => plus(plus(plus(foot, UP, tall * t), bearing(turn), out * 0.55 * t), crook, tall * 0.15 * Math.sin(t * Math.PI * 1.3)));
      const wide = between(r, 0.017, 0.03) * by(level, 1, 1.35, 1);
      bent(b, line, (t) => wide * (0.8 + 0.34 * t * t), by(level, 4, 3, 3), 'tube', { light: [0.34, 1.04], flex: 0.12 });
      const top = line[line.length - 1]!;
      if (level === 0 && k % 5 === 1) for (const q of [0, 1.57]) b.strip([plus(top, UP, -0.03), plus(plus(top, UP, 0.07), crook, 0.05), plus(plus(top, UP, 0.02), crook, 0.17)], () => 0.066, unit(plus(bearing(turn + q), UP, 0.1)), 'plume', { flex: 0.2, light: [0.8, 1.08], bough: [0, 0.14], phase: r() });
    }
  },
};

/** A sea-fan: a black net that grew square across the stream, high as a man or higher, and still stands so. */
const fans: Form = {
  variants: [5, 3, 2], bows: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    const n = by(level, 2, 2, 1);
    for (let k = 0; k < n; k++) {
      const [tall, yaw] = [k === 0 ? 1 : between(r, 0.5, 0.72), (r() - 0.5) * (k === 0 ? 0.3 : 0.9)];
      const [half, deep, lean, phase] = [tall * between(r, 0.46, 0.56), between(r, 0.1, 0.26), between(r, 0.06, 0.2), r()];
      const foot = plus(v(0, -0.05, 0), bearing(yaw + 1.57), k === 0 ? 0 : between(r, 0.26, 0.4) * (r() < 0.5 ? 1 : -1));
      const flip = r() < 0.5;
      skinned(b, SHEET, by(level, 5, 3, 2), by(level, 4, 2, 1), (u, t) => {
        const s = (flip ? 1 - u : u) * 2 - 1;
        return plus(plus(plus(foot, bearing(yaw + 1.57), (flip ? -s : s) * half), UP, tall * t * (1 - 0.06 * s * s)), bearing(yaw), tall * (lean * t * t + deep * s * s * (0.3 + 0.7 * t)));
      }, { cell: 'gorgon', flex: 0.3, phase, up: 0.4, bough: [0, 0.015], light: (_, t) => 0.72 + 0.4 * t });
    }
  },
};

/** The glass-sponge: a basket of bone lace, bowed from its root and open at its lip, a lesser beside it. */
const vases: Form = {
  variants: [5, 3, 2], stiff: true, casts: true, uneven: 0.06,
  make(b, level, r) {
    const n = by(level, 3, 2, 2);
    for (let k = 0; k < n; k++) {
      const [turn, tall] = [k * 2.2 + r(), k === 0 ? 1 : between(r, 0.42, 0.72)];
      const foot = plus(v(0, -0.04, 0), bearing(turn), k === 0 ? 0 : between(r, 0.14, 0.22));
      const [lean, wide] = [between(r, 0.16, 0.36), tall * between(r, 0.13, 0.17)];
      const line = by(level, [0, 0.16, 0.36, 0.58, 0.78, 0.92, 1], [0, 0.3, 0.68, 1], [0, 0.55, 1]).map((t) => plus(plus(foot, UP, tall * (t - 0.06 * t ** 3)), bearing(turn + 0.5), tall * lean * t ** 1.9));
      const swell = (t: number): number => wide * (0.3 + 0.76 * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.8)) ** 1.1 + (t > 0.86 ? 0.5 * ((t - 0.86) / 0.14) ** 2 : 0));
      bent(b, line, swell, by(level, 10, 7, 5), 'lattice', { light: [0.56, 1.06], flex: 0.14 });
    }
    if (level === 0) for (let k = 0; k < 4; k++) b.card(v(0, -0.02, 0), k * 1.6 + r(), 0.16, 0.12, 0.07, 'arm', 1, { flex: 0, light: [0.5, 0.8], v: [0.5, 1] });
  },
};

/** Bladder-weed: in the water it went up like a mast; in the air its stalks have gone over in hoops, and the float lies at the end of each with its hair about it. */
const hoops: Form = {
  variants: [5, 3, 2], stiff: true, bows: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    const n = by(level, 3, 3, 2);
    for (let k = 0; k < n; k++) {
      const yaw = k === 0 ? (r() - 0.5) * 0.5 : (r() - 0.5) * 2.6;
      const [high, reach, phase] = [k === 0 ? 0.97 : between(r, 0.5, 0.82), between(r, 0.62, 1) * (k === 0 ? 1 : 0.8), r()];
      const foot = plus(v(0, -0.04, 0), bearing(k * 2.1 + r()), k === 0 ? 0 : 0.1);
      const end = between(r, 0.2, 0.42) * high;
      const steps = by(level, 9, 5, 4);
      const line = Array.from({ length: steps + 1 }, (_, q) => {
        const t = q / steps;
        const y = t < 0.56 ? high * Math.sin((t / 0.56) * 1.571) : high - (high - end) * (1 - Math.cos(((t - 0.56) / 0.44) * 1.571));
        return plus(plus(foot, UP, y), bearing(yaw), reach * (t - 0.14 * Math.sin(t * TURN)));
      });
      const thin = by(level, 0.019, 0.026, 0.034);
      bent(b, line, (t) => thin * (0.72 + 0.8 * t * t), by(level, 5, 3, 3), 'stipe', { light: [0.7, 1.16], flex: 0.5, phase });
      const tip = line[steps]!;
      const ball = 0.062;
      turned(b, SHEET, plus(tip, UP, -ball * 1.2), [[0.012, 0], [ball, ball * 0.7], [ball * 0.95, ball * 1.5], [0.015, ball * 2.3]], by(level, 7, 5, 4), { cell: 'stipe', map: (u, t) => [u, 0.5 + 0.3 * t], flex: 0.5, phase, light: () => 1.25 });
      for (let q = 0; q < by(level, 7, 4, 2); q++) {
        const way = yaw + (((q * 3) % 7) / 6 - 0.5) * 3;
        const [out, drag] = [between(r, 0.03, 0.12), between(r, 0.1, 0.42)];
        const from = plus(tip, UP, -ball * 0.5);
        const low = plus(from, bearing(way), out);
        b.strip(level === 0 ? [from, plus(low, UP, -tip.y * 0.34), v(low.x, 0.09, low.z), plus(v(low.x, 0.03, low.z), bearing(way), drag)] : [from, v(low.x, 0.04, low.z)], (t) => by(level, 0.078, 0.12, 0.18) * (0.55 + 0.5 * Math.sin(Math.PI * t)), bearing(way + 1.57 + (r() - 0.5) * 0.7), q % 3 ? 'strapA' : 'strapB', { flex: 0.5, light: [1.04, 0.74], normal: unit(plus(bearing(way), UP, 0.8)), bough: [0, 0.06], phase: (phase + q * 0.11) % 1 });
      }
    }
  },
};

/**
 * The great kelp: cords as thick as an arm, gone up as masts when there was water to hold them, and over now in one long bow from a holdfast like a claw; and all along them hang their blades, close as a
 * curtain, to the ground or not quite. High as a house's door and higher: it is what stands over a man here, where there never were trees.
 */
const palls: Form = {
  variants: [5, 3, 2], bows: true, casts: true, uneven: 0.12,
  make(b, level, r) {
    const n = by(level, 3, 3, 2);
    for (let k = 0; k < n; k++) {
      const yaw = k === 0 ? (r() - 0.5) * 0.4 : (k === 1 ? 1 : -1) * between(r, 0.5, 1.25);
      const [high, reach, phase] = [k === 0 ? 0.98 : between(r, 0.56, 0.84), between(r, 0.72, 1.12) * (k === 0 ? 1 : 0.84), r()];
      const [end, crook, own] = [between(r, 0.24, 0.5) * high, between(r, -0.13, 0.13), r() * 6];
      const foot = plus(v(0, -0.04, 0), bearing(k * 2.1 + 1), k === 0 ? 0 : 0.045);
      const steps = by(level, 9, 6, 4);
      const line = Array.from({ length: steps + 1 }, (_, q) => {
        const t = q / steps;
        const y = t < 0.5 ? high * Math.sin((t / 0.5) * 1.571) ** 0.9 : high - (high - end) * (1 - Math.cos(((t - 0.5) / 0.5) * 1.571));
        return plus(plus(plus(foot, UP, y), bearing(yaw), reach * (0.16 * t + 0.84 * t ** 1.7)), bearing(yaw + 1.571), crook * Math.sin(t * 4 + own) * Math.min(1, t * 3));
      });
      const thin = by(level, 0.017, 0.022, 0.028);
      bent(b, line, (t) => thin * (1.35 - 0.8 * t), by(level, 5, 3, 3), 'stipe', { light: [0.62, 1.16], flex: 0.3, phase });
      for (let q = 1; q < steps; q++) { // its blades: a curtain from one joint to the next, each hung a little aslant of the last, so that none is a flat sheet
        const [from, to] = [line[q]!, line[q + 1]!];
        const top = plus(plus(from, plus(to, from, -1), 0.5), UP, 0.012);
        const long = Math.min(top.y - 0.03, between(r, 0.26, 0.66) * (q === 1 ? 0.6 : 1));
        const along = { x: to.x - from.x, y: (to.y - from.y) * 0.7, z: to.z - from.z };
        const aslant = unit(plus(along, bearing(yaw + 1.571), (q % 2 ? 1 : -1) * between(r, 0.3, 0.9) * Math.hypot(along.x, along.z) + 0.02));
        const half = Math.max(0.1, 0.62 * Math.hypot(along.x, along.y, along.z)) * by(level, 1, 1.06, 1.1);
        const [drift, face] = [plus(bearing(yaw), bearing(yaw + 1.571), (r() - 0.5) * 1.2), bearing(yaw + 1.571 + (q % 2 ? 0.5 : -0.5))];
        const falls = by(level, [1, 0.62, 0.2, 0], [1, 0.3, 0], [1, 0]);
        b.strip(falls.map((t) => plus(plus(top, UP, -long * t), drift, 0.05 * t * (1 - 0.4 * t))), (t) => half * (0.8 + 0.2 * t), aslant, 'hang', { v: [0.02, 1], u: r() < 0.5 ? [0, 1] : [1, 0], light: [0.66, 1.06], flex: 0.3, bough: [0.1, 0], flutter: 0.02, phase, normal: unit(plus(face, UP, 0.7)) });
        if (level === 0 && q % 2 === 0) turned(b, SHEET, plus(from, UP, -0.035), [[0.006, 0], [0.024, 0.02], [0.022, 0.046], [0.006, 0.066]], 5, { cell: 'stipe', map: (u, t) => [u, 0.5 + 0.3 * t], flex: 0.3, phase, light: () => 1.3 });
      }
    }
    if (level === 0) for (let k = 0; k < 6; k++) { // the claw it held the stone with
      const way = k * 1.05 + r() * 0.5;
      const out = between(r, 0.1, 0.2);
      b.tube([plus(v(0, 0.09, 0), bearing(way), 0.01), plus(v(0, 0.05, 0), bearing(way), out * 0.55), plus(v(0, -0.03, 0), bearing(way + 0.2), out)], tapered(0.02, 0.009), 3, 'stipe', { flex: 0, light: [0.9, 0.6] });
    }
  },
};

/** On every stone to one height what the water set there, and over it, from wherever it could hold, weed that hangs and drips. */
const tidehang: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape(b, line, out, r) {
    const last = line.length - 1;
    const across = (k: number): V3 => unit(cross(UP, { x: out[k]!.x, y: 0, z: out[k]!.z }));
    const facing = (k: number): V3 => unit({ x: out[k]!.x, y: Math.max(0, out[k]!.y) + 0.5, z: out[k]!.z });
    // the crust: a strip as broad as it is high, so that a shell is a shell
    const top = Math.min(last, 3);
    const half = 0.5;
    const from = r() * 0.4;
    for (let k = 0; k < top; k++) b.strip([plus(line[k]!, out[k]!, 0.02), plus(line[k + 1]!, out[k + 1]!, 0.02)], () => half, across(k), 'crust', { v: [k / top, (k + 1) / top], u: r() < 0.5 ? [from, from + 0.6] : [from + 0.6, from], normal: facing(k), light: [0.9, 1], flex: 0 });
    for (let k = last; k >= 1; k--) for (let q = 0; q < (k > 3 ? 2 : 1); q++) { // (the highest first: each hangs over the one below)
      if (k <= 3 && last > 3 && r() < 0.4) continue;
      const long = Math.min(line[k]!.y - line[0]!.y + 0.1, between(r, 0.55, 1.7));
      const at = plus(plus(line[k]!, across(k), (r() * 2 - 1) * 0.34), UP, -r() * 0.3);
      const wide = between(r, 0.16, 0.27);
      const phase = r();
      b.strip([plus(plus(at, UP, -long), out[k]!, 0.1), plus(plus(at, UP, -long * 0.5), out[k]!, 0.13), plus(plus(at, UP, -long * 0.1), out[k]!, 0.08), plus(at, out[k]!, 0.01)], (t) => wide * (1 - 0.3 * t * t), across(k), 'hang', { v: [0.02, 1], u: r() < 0.5 ? [0, 1] : [1, 0], light: [1.06, 0.8], flex: 0, bough: [0.1, 0], flutter: 0.03, phase, normal: facing(k) });
    }
  },
};

export const RLYEH_FORMS: Family = {
  region: 'rlyeh',
  sheet: SHEET,
  paint,
  tones: [[0.9, 0.95, 0.96], [1.08, 1.02, 0.94]],
  forms: { kelp, mussels, barnacles, bones, anemones, oarweed, lilies, pens, worms, fans, vases, hoops, palls, tidehang },
};

