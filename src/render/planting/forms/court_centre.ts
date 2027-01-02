/**
 * What grows in the Court at the Centre (2027-01-02; docs/FLORA_OUTER.md): "the gigantic ultimate gods, whose blind, voiceless, tenebrous dance goes on for ever", about Azathoth, to "the muffled, maddening
 * beating of vile drums". One family, and one thing it all is: skin over something thin. Three strokes: the membrane (limp, between bones, torn at its hem), the hide drawn over a hollow and laced down, and
 * the thin leg that it stands on. Char and soot, a dull red where it is torn, and ash-white: on the side of it that looks to the middle, which is the +z of each (`bows`, `toward`). It dances in time, ring
 * by ring outward from him (data/plantWays.ts `danced`): the flutter of a point is how much of a stretched skin it is. Each is one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import type { Family, Form } from '../family';
import { cells, clouds, painted, ramp } from '../grain';
import { bearing, plus, unit, v, type Sprout } from '../sprout';
import { skinned, turned, type Ring } from '../turned';

const [SOOT, CHAR, CLAY, ASH]: RGB[] = [hex('#110c0d'), hex('#2f2323'), hex('#75604f'), hex('#d8cdbf')];
const [CLOT, RAW]: RGB[] = [hex('#3c1310'), hex('#7e2f22')];
const TURN = Math.PI * 2;
const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();
const UP: V3 = v(0, 1, 0);
/** How burnt the face of a round thing is that looks so far about: 1 to the middle, 0 behind. */
const facing = (u: number): number => 0.5 + 0.5 * Math.cos((u - 0.5) * TURN);
const white = (u: number, low = 0.34, high = 1.2): number => low + (high - low) * ramp(0.42, 0.9, facing(u)); // (the light is there alone: whoever looks that way sees them dark, and a thin burning edge)

const SIZES = {
  wing: [256, 256], hide: [256, 128], skin: [256, 256], limb: [32, 256], tassel: [64, 128], leaf: [64, 256], husk: [256, 256], cinder: [256, 256], lump: [64, 64],
  wings: [256, 256], whips: [256, 512], drums: [256, 128], treaders: [256, 256], rosette: [256, 256],
} as const;
const SHEET = layOut(SIZES);

/** Where the bones of a wing run, by how far out they are at its hem. */
const BONES = [0.03, 0.25, 0.46, 0.68, 0.95] as const;
const WRIST = 0.36;

/** A thin limb: jointed, ash at the joints. */
const limbOf = (seed: number, k = 1): Paint => (t, s) => {
  const joint = Math.exp(-((((t * 4 + seed) % 1) - 0.5) ** 2) * 60);
  return lit(mixed(mixed(CHAR, CLAY, 0.24 + 0.3 * t), ASH, 0.16 + joint * 0.6), k * (1.14 - 0.5 * Math.abs(s - 0.24)) * (0.92 + 0.12 * Math.sin(t * 60 + s * 5)));
};

/** A wing's picture on any pen: its hem scalloped and torn between bones that come from one wrist. */
function wingOn(p: Pen, r: Rng, at: Point, side: number, size: number, k: number): void {
  const bones = [[0.14, -0.94], [0.44, -0.86], [0.76, -0.62], [0.98, -0.2]] as const;
  const ends = bones.map(([x, y]): Point => [at[0] + side * x * size, at[1] + y * size]);
  for (let n = 0; n < 3; n++) {
    const [a, b] = [ends[n]!, ends[n + 1]!];
    const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    p.stroke([at, [at[0] + (mid[0] - at[0]) * 0.5, at[1] + (mid[1] - at[1]) * 0.5], [at[0] + (mid[0] - at[0]) * 0.86, at[1] + (mid[1] - at[1]) * 0.86]], (t) => size * (0.02 + 0.22 * t), (t, s) => lit(mixed(CHAR, CLOT, 0.3 + 0.4 * t), k * (0.8 + 0.36 * t - 0.16 * s * side)));
  }
  for (const q of ends) p.stroke(bow(at, q, 0.1 * side * between(r, 0.6, 1.2), 7), tapered(size * 0.032, size * 0.012), (t) => lit(mixed(CLAY, ASH, 0.35 + 0.4 * t), k * 1.05));
}
function whipOn(p: Pen, r: Rng, x: number, high: number, k: number, side: number): void {
  const top: Point = [x + side * 26, high];
  const end: Point = [x + side * 58, high - 26];
  p.stroke(bow([x, -3], top, -0.06 * side, 9), tapered(5.5, 3), limbOf(r(), k));
  p.stroke(bow(top, end, -0.34 * side, 6), () => 3, limbOf(r(), k));
  for (let n = 0; n < 9; n++) {
    const long = between(r, 46, 92);
    p.stroke(bow([end[0] + (n - 4) * 1.6, end[1]], [end[0] + (n - 4) * between(r, 3, 5), end[1] - long], between(r, -0.08, 0.08), 6), tapered(2.2, 1.4), (t) => lit(mixed(CHAR, t > 0.8 ? ASH : CLOT, 0.5), k * 1.05));
  }
  p.disc(end, 7, (out) => lit(mixed(ASH, CLAY, out), k));
}
function drumOn(p: Pen, x: number, foot: number, half: number, high: number, k: number): void {
  p.stroke([[x, foot], [x, foot + high * 0.5], [x, foot + high]], (t) => half * (0.74 + 0.3 * Math.sin(t * 2.4)), (t, s) => {
    const lace = Math.abs((((s + 1) * 4 + (t > 0.5 ? t : 1 - t) * 1.4) % 1) - 0.5) < 0.14;
    return lit(mixed(CHAR, lace ? ASH : CLAY, lace ? 0.5 : 0.2 + 0.2 * t), k * (1.05 - 0.42 * Math.abs(s - 0.2)));
  });
  p.disc([x, foot + high], half * 1.03, (out) => (out > 0.8 ? lit(mixed(CLOT, RAW, 0.4), k) : lit(mixed(ASH, CLAY, 0.24 + out * 0.5), k * 1.05)), 0.3);
}

function paint(b: Brush): void {
  const r = createRng(90217);
  b.wither = hex('#2b1a18');
  painted(b, 'wing', (x, y) => { // u out from the stalk, t up from the hem
    const [u, t] = [x / 256, y / 256];
    let [n, bone] = [0, 9];
    const at = BONES.map((e) => WRIST + (e - WRIST) * (1 - t) ** 0.72);
    for (let k = 0; k < 5; k++) {
      const d = Math.abs(u - at[k]!);
      if (d < bone) bone = d;
      if (u > at[k]!) n = k;
    }
    if (t > 0.95 && u < WRIST + 0.02) return [lit(mixed(CLAY, ASH, 0.6), 0.9), 1]; // the arm of it
    if (u < at[0]! - 0.012 || u > at[4]! + 0.012) return null;
    const q = n < 4 ? (u - at[n]!) / Math.max(0.01, at[n + 1]! - at[n]!) : 0;
    const hem = 0.02 + 0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, q))) ** 0.8 * (0.8 + 0.4 * ((n * 0.37) % 1)) + 0.05 * (clouds(x, y * 0.4, 9, 3) - 0.5);
    const thick = 0.016 * (0.6 + 0.5 * t);
    if (bone > thick && t < hem) return null;
    const tear = clouds(x * 1.1, y * 0.55, 17, 11);
    if (bone > 0.03 && t < 0.72 && tear > 0.8) return null;
    if (bone < thick) return [lit(mixed(CLAY, ASH, 0.5 + 0.5 * (1 - bone / thick)), 1.02), 1];
    const vein = Math.abs(clouds(x, y * 0.8, 21, 7) - 0.5) < 0.035;
    const thin = ramp(0, 0.09, bone) * (1 - t * 0.5); // (light comes through it where it is drawn thinnest)
    return [lit(mixed(mixed(CHAR, CLOT, 0.5), RAW, thin * 0.62), (vein ? 0.62 : 1) * (0.72 + 0.44 * thin) * (tear > 0.72 ? 1.3 : 1)), 1];
  });
  painted(b, 'hide', (x, y) => { // drawn down over the hollow of it, and laced: a zigzag of sinew
    const [u, t] = [x / 256, y / 128];
    const z = (u * 9) % 1;
    const lace = Math.abs(t - (0.16 + 0.66 * (z < 0.5 ? z * 2 : 2 - z * 2))) < 0.055;
    const fold = 0.5 + 0.5 * Math.sin(u * TURN * 9 + Math.sin(t * 5) * 0.7);
    const over = 0.74 + 0.1 * Math.sin(u * TURN * 9 + 1.2) + 0.05 * Math.sin(u * TURN * 23); // (the skin comes down over it so far, here more and there less)
    const c = t > over ? mixed(mixed(CHAR, CLOT, 0.55), CLAY, 0.3 * fold) : lace ? mixed(CLAY, ASH, 0.6) : mixed(CHAR, CLAY, 0.2 + 0.45 * fold * t);
    return [lit(c, (0.42 + 0.62 * t) * (t > over ? 0.95 : over - t < 0.05 ? 0.5 : 0.8 + 0.3 * fold)), 1];
  });
  painted(b, 'skin', (x, y) => { // from above: pale, a worn middle, stained rings, and the cuts it is pulled through at its rim
    const [d, a] = [Math.hypot(x, y) / 126, Math.atan2(x, y)];
    if (d > 0.98 + 0.02 * Math.sin(a * 18)) return null;
    const stain = clouds(x, y, 30, 23);
    const ray = 0.5 + 0.5 * Math.sin(a * 18);
    const c = d > 0.93 ? mixed(mixed(CHAR, CLOT, 0.5), CLAY, 0.5 * ray) : mixed(mixed(ASH, CLAY, ramp(0.25, 0.95, d * 0.7 + stain * 0.5)), CLOT, 0.5 * ramp(0.62, 0.74, stain));
    return [lit(c, (0.9 + 0.12 * ray * d) * (Math.abs(d - 0.34 - 0.04 * Math.sin(a * 3)) < 0.016 ? 0.76 : 1) * (d < 0.16 ? 0.84 : 1)), 1];
  }, [128, 128], 128);
  const limb = b.pen('limb');
  limb.stroke([[16, -20], [16, 276]], () => 17, (t, s) => limbOf(0.2)(t, Math.max(-1, Math.min(1, s * 1.1))));
  const tassel = b.pen('tassel'); // hung from its head: the cell stands on its foot, so its loose ends are at the bottom
  for (let k = 0; k < 15; k++) {
    const x = 32 + (k - 7) * 1.9;
    tassel.stroke(bow([x, 127], [32 + (k - 7) * between(r, 2.6, 4.2), between(r, 2, 44)], between(r, -0.05, 0.05), 7), tapered(2.6, 1.3), (t) => lit(mixed(mixed(CHAR, CLOT, r() * 0.8), ASH, ramp(0.72, 1, t) * 0.8), 0.8 + 0.3 * (k / 15)));
  }
  tassel.disc([32, 119], 9, (out) => lit(mixed(ASH, CLAY, out), 1));
  const leaf = b.pen('leaf'); // burnt: char to near its tip, and the tip ash, and cracked
  leaf.petal([32, 2], 0, 250, 27, (t, s) => {
    const crack = cells(s * 40, t * 190, 15, 61);
    return lit(mixed(mixed(CHAR, CLAY, 0.06 + 0.3 * t), mixed(ASH, CLAY, 0.42), ramp(0.52, 0.97, t + 0.1 * Math.abs(s))), (crack.next - crack.near < 0.12 ? 0.62 : 1) * (Math.abs(s) < 0.1 ? 1.25 : 1.02 - 0.2 * s));
  }, 0.03, 0.5, 0.44);
  painted(b, 'husk', (x, y) => {
    const [u, t] = [x / 256, y / 256];
    const edge = 0.86 + 0.16 * (clouds(x * 1.6, 7, 22, 31) - 0.5) + 0.09 * (clouds(x * 2, 90, 7, 33) - 0.5);
    if (t > edge || (t > 0.3 && clouds(x, y, 19, 37) > 0.83)) return null;
    const net = cells(x * 1.1, y * 0.7, 21, 39);
    const c = mixed(mixed(SOOT, mixed(CHAR, CLAY, 0.3 + 0.4 * t), ramp(0.1, 0.34, t)), ASH, ramp(edge - 0.11, edge, t) * 0.92);
    return [lit(c, (net.next - net.near < 0.11 ? 0.58 : 1) * (0.62 + 0.46 * t) * (0.9 + 0.16 * Math.sin(u * 40))), 1];
  });
  painted(b, 'cinder', (x, y) => { // a crust of it, cracked into plates broad and narrow, each curled up at the one edge: that one is white. Its middle holds together; toward its border plate after plate has come loose, and what is beneath is the slag itself
    const d = Math.hypot(x, y) / 126;
    const of = clouds(x + 500, y + 500, 62, 75);
    const size = of > 0.58 ? 72 : of > 0.4 ? 50 : 33; // (three sizes of them, each in its own part of the sheet; the least as broad as a hand: smaller, they were dust that glittered)
    const net = cells(x + 6 * clouds(x, y, 15, 69), y + 6 * clouds(x + 90, y, 15, 69), size, 71);
    const [gap, plate, way] = [(net.next - net.near) * size, net.own, net.way]; // (in texels: a crack is as thin in a broad plate as in a narrow one)
    const own = clouds(x * 3, y * 3, 30, 73);
    if (d > 0.62 + 0.34 * plate + 0.1 * (own - 0.5)) return null;
    if (gap < (d > 0.7 ? 5 : 2.4)) return d > 0.7 ? null : [lit(CHAR, 0.72), 1]; // (a crack is dark, but no hole: holes of a pixel were black dust on it)
    const curl = ramp(0.3, 0.95, Math.cos(way)) * ramp(15, 4, gap) * (plate > 0.35 ? 1 : 0.25);
    return [lit(mixed(mixed(CHAR, CLAY, 0.12 + 0.44 * own), mixed(CLAY, ASH, 0.6), curl * 0.8), (0.8 + 0.2 * own + 0.2 * plate) * (1 - 0.3 * ramp(10, 2, gap) * (1 - curl))), 1];
  }, [128, 128], 128);
  painted(b, 'lump', (x, y) => {
    const net = cells(x, y, 13, 81);
    return [lit(mixed(CHAR, mixed(CLAY, ASH, 0.3), ramp(0.5, 0.05, net.next - net.near) * 0.4 + 0.5 * ramp(0.4, 1, y / 64)), 0.7 + 0.4 * (y / 64)), 1];
  });
  far(b, r);
  b.mottle(0.12);
}

/** What is seen from afar: several of each from the side, in one picture. */
function far(b: Brush, r: Rng): void {
  const wings = b.pen('wings');
  for (let k = 0; k < 9; k++) {
    const [x, high, m] = [26 + ((k * 4) % 9) * 25, between(r, 150, 236) * (k < 4 ? 1 : 0.74), 0.62 + 0.46 * (k / 9)];
    wings.stroke(bow([x, -2], [x + 4, high], 0.04, 6), tapered(5, 3), limbOf(r(), m));
    for (const side of k % 2 ? [-1, 1] : [1, -1]) wingOn(wings, r, [x + 4 + side * 2, high], side, between(r, 62, 84), m);
  }
  const whips = b.pen('whips');
  for (let k = 0; k < 9; k++) whipOn(whips, r, 34 + ((k * 4) % 9) * 21, between(r, 330, 500) * (k < 4 ? 1 : 0.66), 0.62 + 0.44 * (k / 9), k % 3 === 2 ? -1 : 1);
  const drums = b.pen('drums');
  for (const [x, half, high, k] of [[44, 26, 70, 0.66], [206, 30, 84, 0.68], [126, 40, 92, 0.86], [70, 24, 44, 1], [184, 26, 48, 1.04], [232, 18, 30, 1.06], [24, 18, 28, 1.06]] as const) drumOn(drums, x, 2, half, high, k);
  const treaders = b.pen('treaders');
  for (let k = 0; k < 5; k++) {
    const [x, high, m] = [40 + ((k * 2) % 5) * 44, between(r, 150, 200) * (k < 2 ? 1.1 : 0.84), 0.64 + 0.42 * (k / 5)];
    for (const side of [-1, 1]) for (const [knee, foot] of [[24, 40], [13, 18]] as const) treaders.stroke([[x, high], [x + side * knee, high * 1.06], [x + side * (knee + 5), high * 0.72], [x + side * foot, 0]], tapered(3.4, 2.4), limbOf(r(), m));
    drumOn(treaders, x, high - 12, 21, 40, m);
  }
  const rosette = b.pen('rosette');
  for (let k = 0; k < 15; k++) rosette.petal([128, 6], (k % 2 ? 1 : -1) * between(r, 0.1, 1.45), between(r, 110, 220), 17, (t, s) => lit(mixed(mixed(SOOT, CHAR, 0.6), ASH, ramp(0.55, 0.95, t)), (0.55 + 0.5 * (k / 15)) * (1 - 0.2 * s)), between(r, -0.2, 0.2), 0.5);
}

/** A limp wing that hangs from `from`, out toward `yaw`: its arm goes up to a wrist, and its skin hangs from that in folds. */
function wingAt(b: Sprout, from: V3, yaw: number, reach: number, drop: number, level: number, light: number, phase: number): void {
  const [out, side] = [bearing(yaw), bearing(yaw + Math.PI / 2)];
  const arm = (u: number): V3 => {
    const h = u < WRIST ? 0.2 * Math.sin((u / WRIST) * Math.PI * 0.5) : 0.2 * Math.cos(((u - WRIST) / (1 - WRIST)) * Math.PI * 0.62);
    return plus(plus(from, out, u * reach), UP, h * reach);
  };
  skinned(b, SHEET, level === 0 ? 8 : 4, level === 0 ? 4 : 2, (u, t) => {
    const hang = (1 - t) * drop * (1 - 0.45 * Math.max(0, u - WRIST) ** 1.4);
    const fold = (1 - t) * reach * 0.13 * Math.sin(u * TURN * 2.1 + phase * 6);
    return plus(plus(plus(arm(u), UP, -hang), out, -(1 - t) * reach * 0.2 * u), side, fold + (1 - t) ** 2 * reach * 0.16);
  }, { cell: 'wing', light: (_, t) => light * (0.6 + 0.5 * t), up: 0.35, bough: [0.5, 0.1], phase, flutter: (_, t) => 0.6 * (1 - t), flex: 1 });
}

/** The wing-plant: a thin stalk, and two or three limp wings folded about it. */
const wing: Form = {
  variants: [6, 4, 2], bows: true, casts: true, uneven: 0.14,
  make(b, level, r, n) {
    if (level === 2) {
      for (const turn of [0.2, 1.75]) b.card(v(0, -0.03, 0), turn, 1, 0.02, 0.5, 'wings', 1, { light: [0.5, 1.1], flex: 1 });
      return;
    }
    const many = level === 0 ? 2 + (n % 2) : 2;
    for (let k = 0; k < many; k++) {
      const high = (k === 0 ? 0.86 : between(r, 0.52, 0.72)) * 0.98;
      const foot = v(k === 0 ? 0 : between(r, -0.12, 0.12), -0.03, k === 0 ? 0 : between(r, -0.14, 0.04));
      const lean = between(r, -0.08, 0.08);
      const top = v(foot.x + lean, high, foot.z + 0.07);
      const phase = r();
      b.tube([foot, v(foot.x + lean * 0.2, high * 0.5, foot.z - 0.04), top], tapered(0.019, 0.011), level === 0 ? 4 : 3, 'limb', { light: [0.55, 1.05], bough: [0, 0.1], phase, flex: 1 });
      const own = between(r, -0.3, 0.3);
      for (const s of [-1, 1]) wingAt(b, top, own + s * between(r, 1.05, 1.35), between(r, 0.3, 0.4) * (k ? 0.8 : 1), high * between(r, 0.46, 0.64), level, between(r, 0.9, 1.15), phase);
      b.face(plus(top, UP, 0.02), v(0, 0.5, 1), 0.035, 'lump', { light: [1.2, 1.2], flex: 1, bough: [0.1, 0.1], phase }, 0);
    }
  },
};

/** One drum: the hide drawn over a hollow root, and its skin, sagging. */
function drumAt(b: Sprout, at: V3, axis: V3, wide: number, high: number, level: number, light: number, phase: number, flex: number): void {
  const sides = level === 0 ? 10 : 6;
  const body: readonly Ring[] = level === 0 ? [[0.62, 0], [0.9, 0.3], [0.96, 0.62], [0.9, 0.88], [1, 0.96]] : [[0.66, 0], [0.96, 0.5], [0.98, 0.96]];
  turned(b, SHEET, at, body.map(([o, u]) => [o * wide, u * high]), sides, { cell: 'hide', axis, arc: [0.5, 1.5], light: (u, t) => light * white(u, 0.4) * (0.66 + 0.4 * t), up: 0.2, flex, phase });
  // Its skin: slack, and deep in its middle; its rim goes up and down where it is pulled, so that from the side it is no line. What of it is seen past the near rim is the far half, which looks to us and not to him, and is dark.
  const [own, pulls] = [phase * 6, 2 + Math.floor(phase * 2.99)];
  const wave = (a: number): number => 0.6 * Math.sin(a * pulls + own) + 0.4 * Math.sin(a * (pulls + 2) - own);
  const up = unit(axis);
  const across = unit(v(up.y, -up.x, 0));
  const ahead = v(up.y * across.z - up.z * across.y, up.z * across.x - up.x * across.z, up.x * across.y - up.y * across.x);
  skinned(b, SHEET, level === 0 ? 16 : 6, level === 0 ? 4 : 2, (u, t) => {
    const a = u * TURN;
    const out = wide * (1 - t) * (1 + 0.05 * wave(a) * (1 - t)) * 1.03;
    const h = high * (0.97 - 0.24 * (1 - (1 - t) ** 2.4) + 0.07 * wave(a) * (1 - t) ** 3);
    return plus(plus(plus(at, up, h), across, -Math.sin(a) * out), ahead, Math.cos(a) * out);
  }, {
    cell: 'skin', map: (u, t) => [0.5 + Math.sin(u * TURN) * 0.5 * (1 - t), 0.5 + Math.cos(u * TURN) * 0.5 * (1 - t)],
    light: (u, t) => light * (t === 0 ? 0.5 + 0.5 * facing(u + 0.5) ** 2 : 0.56 + 0.3 * (1 - t) * facing(u)), up: 0.35, flex, phase, flutter: (_, t) => Math.min(1, t * 1.3),
  });
}
const drum: Form = {
  variants: [5, 4, 2], stiff: true, bows: true, casts: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.2, 1.7]) b.card(v(0, -0.06, 0), turn, 1.1, 0, 1.1, 'drums', 1, { light: [0.5, 1.08], flex: 0.1 });
      return;
    }
    const n = level === 0 ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const q = k === 0 ? 1 : between(r, 0.36, 0.66);
      const at = k === 0 ? v(0, -0.06, -0.1) : plus(v(0, -0.06, 0), bearing(k * 2.1 + between(r, -0.4, 0.4)), 0.62 + 0.2 * r());
      drumAt(b, at, unit(v(between(r, -0.24, 0.24), 1, between(r, 0.16, 0.52))), q * between(r, 0.4, 0.54), q * between(r, 0.86, 1.04), level, between(r, 0.9, 1.1), r(), 0.12);
    }
  },
};

/** What stands on legs as thin as straws, and treads. */
const treader: Form = {
  variants: [5, 3, 2], stiff: true, bows: true, casts: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.57]) b.card(v(0, -0.02, 0), turn, 1, 0.02, 0.52, 'treaders', 1, { light: [0.55, 1.08], flex: 1.1 });
      return;
    }
    const phase = r();
    const body = v(between(r, -0.04, 0.04), 0.7, 0.02);
    const legs = level === 0 ? 6 : 4;
    for (let k = 0; k < legs; k++) {
      const a = ((k + 0.5) / legs) * TURN + between(r, -0.2, 0.2);
      const [out, knee, foot] = [bearing(a), between(r, 0.17, 0.25), between(r, 0.26, 0.4)];
      b.tube([v(out.x * foot, -0.03, out.z * foot), v(out.x * (knee + 0.05), between(r, 0.4, 0.5), out.z * (knee + 0.05)), v(out.x * knee, between(r, 0.74, 0.84), out.z * knee), plus(body, out, 0.08)], tapered(0.011, 0.013), 3, 'limb', { light: [0.6, 1.05], bough: [0, 0.05], phase, flex: 1.1 });
    }
    drumAt(b, plus(body, UP, -0.06), unit(v(between(r, -0.14, 0.14), 1, 0.26)), between(r, 0.15, 0.19), 0.34, level, 1.05, phase, 1.1);
    for (let k = 0; k < (level === 0 ? 3 : 1); k++) b.card(plus(body, UP, -0.03), k * 2.1, -0.34, 0.03, 0.07, 'tassel', 1, { light: [1, 0.9], bough: [0, 0.3], phase, flex: 1.1, v: [0.98, 0.02] });
  },
};

/** The whip: it bows over to the middle, and what hangs from its end swings. */
const whip: Form = {
  variants: [5, 4, 2], bows: true, casts: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.1, 1.6]) b.card(v(0, -0.02, 0), turn, 1, 0.05, 0.28, 'whips', 1, { light: [0.5, 1.08], flex: 1.1 });
      return;
    }
    const n = level === 0 ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const high = k === 0 ? 0.97 : between(r, 0.5, 0.86);
      const [x, z] = [k === 0 ? 0 : between(r, -0.13, 0.13), k === 0 ? 0 : between(r, -0.1, 0.08)];
      const [aside, over] = [between(r, -0.08, 0.08), between(r, 0.2, 0.32) * high];
      const line = [v(x, -0.02, z), v(x + aside * 0.4, high * 0.48, z - 0.05), v(x + aside * 0.8, high * 0.86, z - 0.01), v(x + aside, high, z + over * 0.45), v(x + aside, high * 0.93, z + over)];
      const phase = r();
      b.tube(line, tapered(0.014, 0.007), level === 0 ? 4 : 3, 'limb', { light: [0.55, 1.1], bough: [0, 0.16], phase, flex: 1.1, v: [0, 1] });
      for (let q = 0; q < (level === 0 ? 2 : 1); q++) b.card(line[4]!, q * 1.5 + 0.3, -between(r, 0.2, 0.3), 0.02, 0.05, 'tassel', level === 0 ? 2 : 1, { light: [1.1, 1], bough: [0.16, 0.7], phase, flex: 1.1, v: [0.98, 0.02] });
      if (level === 0) turned(b, SHEET, plus(line[2]!, UP, -0.02), [[0.01, 0], [0.026, 0.02], [0.01, 0.045]], 5, { cell: 'lump', light: (u) => white(u, 0.5, 1.2), bough: [0.12, 0.12], phase, flex: 1.1 });
    }
  },
};

/** A rosette burnt to ash, its leaves curled up at their tips. */
const ash: Form = {
  variants: [5, 3, 2], uneven: 0.16,
  make(b, level, r) {
    if (level === 2) {
      b.face(v(0, 0.3, 0), UP, 1.5, 'cinder', { flex: 0.1, light: [0.9, 0.9] }, r() * 6);
      b.card(v(0, -0.04, 0), r() * 3, 0.9, 0, 1, 'rosette', 1, { light: [0.55, 1.1], flex: 0.2 });
      return;
    }
    const n = level === 0 ? 11 : 6;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.399 + between(r, -0.2, 0.2);
      const [out, side] = [bearing(yaw), bearing(yaw + Math.PI / 2)];
      const t0 = k / n;
      const [long, up] = [between(r, 1.1, 1.45) * (1 - 0.4 * t0), 0.18 + 0.62 * t0];
      const line = [0, 0.34, 0.68, 1].map((t) => plus(plus(v(0, -0.02, 0), out, long * (t - 0.34 * t ** 3)), UP, up * Math.sin(t * 1.9) + 0.42 * t ** 3));
      b.strip(level === 0 ? line : [line[0]!, line[2]!, line[3]!], (t) => between(r, 0.13, 0.16) * (1 - 0.2 * t), side, 'leaf', { light: [0.5, 0.92], flex: 0.2, flutter: 0.1, phase: r() });
    }
  },
};

/** The crust on the ground. */
const cinder: Form = {
  variants: [6, 4, 2], bows: true, uneven: 0.2,
  make(b, level, r, n) {
    b.face(v(0, 0.16, 0), UP, [4.6, 5.8, 10][level]! * between(r, 0.8, 1.2), 'cinder', { flex: 0, light: [0.9, 0.9], u: n % 2 ? [1, 0] : [0, 1] }, Math.PI + between(r, -0.6, 0.6)); // (turned but little: its white edges look to the middle)
    if (level === 0) for (let k = n % 2; k < 2; k++) {
      const q = between(r, 0.8, 1.3);
      turned(b, SHEET, plus(v(0, -0.1, 0), bearing(k * 1.9 + r()), between(r, 0.6, 2.4)), [[0.5 * q, 0], [0.36 * q, 0.62 * q], [0, 0.85 * q]], 5, { cell: 'lump', arc: [0.5, 1.5], light: (u) => white(u, 0.75, 1.1), flex: 0 });
    }
  },
};

/** What something was shed in: a skin that has dried as it rolled up. */
const husk: Form = {
  variants: [9, 5, 2], stiff: true, bows: true, casts: true, uneven: 0.14,
  make(b, level, r, n) {
    const many = [2, 2, 1][level]!;
    for (let k = 0; k < many; k++) {
      const q = k === 0 ? between(r, 0.5, 1) : between(r, 0.3, 0.6);
      const at = k === 0 ? v(0, -0.15 * q, 0) : plus(v(0, -0.13 * q, 0), bearing(r() * 6), between(r, 0.4, 0.62));
      const [way, own] = [n % 2 ? 1 : -1, r() * 6];
      const [from, turns, lean, aside] = [between(r, -0.9, 0.9) + Math.PI, between(r, 0.95, 1.5), between(r, 0.02, 0.62), between(r, -0.2, 0.2)];
      const fallen = k === 0 ? n % 4 === 3 : n % 3 === 1; // (some have gone over, and come open along their back)
      const about = (u: number): number => from + u * turns * TURN * way;
      const spot = (u: number, t: number): V3 => {
        const a = about(u);
        const foot = (1 - t) ** 3;
        const out = q * (0.1 + 0.15 * u) * (1 + 0.4 * (t - 0.45) ** 2 + 0.36 * t * u + (0.85 + 0.35 * Math.sin(a * 5 + own)) * foot); // (it flares where it stands, and has crumpled under itself)
        const high = q * (t * (1.06 - 0.4 * u) + 0.05 * Math.sin(a * 4 + own) * foot + 0.07 * Math.sin(a * 3 + own) * t ** 3);
        return v(Math.sin(a) * out + aside * t * t * q, high, Math.cos(a) * out + lean * t * t * q);
      };
      const lying = (u: number, t: number): V3 => {
        const a = (u - 0.5) * TURN * 0.74 + Math.PI; // (a trough, its tear above)
        const out = q * (0.2 + 0.06 * Math.sin(t * 5 + own) + 0.05 * Math.sin(a * 3 + own));
        const turn = own + aside;
        const [x, z] = [Math.sin(a) * out * 1.25, (t - 0.45) * 1.15 * q];
        return v(x * Math.cos(turn) + z * Math.sin(turn), 0.15 * q + out * (0.86 + Math.cos(a)) * (0.7 + 0.5 * t), z * Math.cos(turn) - x * Math.sin(turn));
      };
      skinned(b, SHEET, [13, 7, 5][level]!, [5, 2, 1][level]!, (u, t) => {
        const p = fallen ? lying(u, t) : spot(u, t);
        return v(at.x + p.x, at.y + p.y, at.z + p.z);
      }, {
        cell: 'husk', up: 0.3, flex: 0.3, flutter: 0.2,
        light: fallen ? (u, t) => (0.34 + 0.5 * t) * (0.5 + 1.2 * Math.abs(u - 0.5)) : (u, t) => ramp(0.02, 0.34, t) * (0.34 + 0.66 * t) * (0.42 + 0.72 * facing((((about(u) / TURN + 0.5) % 1) + 1) % 1)) + 0.05,
      });
    }
  },
};

export const COURT_CENTRE_FORMS: Family = {
  region: 'court_centre',
  sheet: SHEET,
  paint,
  tones: [[0.9, 0.88, 0.9], [1.1, 1.06, 1.02]],
  forms: { wing, drum, treader, whip, ash, cinder, husk },
};
