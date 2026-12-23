/**
 * The lamps a room is lit by (2026-12-23): a storm lantern, a square lantern with a candle in it, a ship's lantern, an oil lamp under its shade (of tin, or a
 * library's of green glass), a glass globe on its chain, a hall's great lantern of amber glass, gas jets in their globes, a lighthouse's lens, a candle's stub. Each is its metal, its clear glass and the wick a flame stands on (render/fireSeat.ts), built about the point it hangs
 * from (a globe on its arm and a stub: that they stand on), so that a room hangs lamp, flame and light in one call (`RoomCtx.hang`, render/roomOwn.ts). They were solid
 * lumps of light, with no flame in them, that lit nothing. Geometry alone.
 */

import * as THREE from 'three';
import { box, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { LightSpot } from './worldLights';

type P3 = readonly [number, number, number];
type G = THREE.BufferGeometry;

export interface Lamp {
  metal: G[]; // its iron and its brass
  glass: G[]; // clear: the flame is seen through it
  wax: G[]; // a candle's
  lit?: G[]; // coloured glass that no flame is seen through: it shines of the flames behind it
  wicks: P3[]; // where a flame stands
  flame: number; // how tall, as a share of a lamp's (LIGHTS.flames.lamp)
  power: number; // how much of a lamp's light it gives
  below?: number; // its light stands this far under its wicks (a gasolier's: from among its arms it would light all of it but what is seen from below)
  coals?: number; // no flame but coals, this far about its wick's place (a share of a hearth's: LightSpot.bed)
}

const IRON: Rgb = scaleRgb(BASE.charcoal, 1.8);
const BRASS: Rgb = mixRgb(BASE.rust, [0.85, 0.62, 0.3], 0.55);
const TIN: Rgb = [0.34, 0.35, 0.33];
const CLEAR: Rgb = [0.88, 0.86, 0.78];
const WAX: Rgb = [0.86, 0.82, 0.68];
const RISE = 0.1; // metres a lamp's light stands over its wick's foot

const k = (c: Rgb, by: number): Rgb => scaleRgb(c, by);
/** A form turned about the upright from [radius, height] points, foot to head. */
const turned = (points: readonly (readonly [number, number])[], c: Rgb, sides = 12): G => tint(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), sides), c);
/** A round bar from `a` to `b`. */
function bar(a: P3, b: P3, r: number, c: Rgb, sides = 5): G {
  const [from, way] = [new THREE.Vector3(...a), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])];
  const g = new THREE.CylinderGeometry(r, r, way.length(), sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  return tint(g.translate(from.x + way.x / 2, from.y + way.y / 2, from.z + way.z / 2), c);
}
const hoop = (r: number, thick: number, y: number, c: Rgb, sides = 14): G => tint(new THREE.TorusGeometry(r, thick, 5, sides).rotateX(Math.PI / 2).translate(0, y, 0), c);
/** A square block that narrows upward, its foot at `y`: half `foot` wide there and half `head` at its top. */
const block = (foot: number, head: number, h: number, y: number, c: Rgb): G => tint(new THREE.CylinderGeometry(head * Math.SQRT2, foot * Math.SQRT2, h, 4).rotateY(Math.PI / 4).translate(0, y + h / 2, 0), c);
/** The ring a lamp hangs by, at the point it hangs from. */
const ring = (c: Rgb): G => tint(new THREE.TorusGeometry(0.026, 0.006, 5, 10).translate(0, -0.026, 0), c);
const sized = (l: Lamp, s: number): Lamp => {
  if (s === 1) return l;
  for (const g of [...l.metal, ...l.glass, ...l.wax, ...(l.lit ?? [])]) g.scale(s, s, s);
  return { ...l, wicks: l.wicks.map(([x, y, z]) => [x * s, y * s, z * s] as const), flame: l.flame * s, ...(l.below && { below: l.below * s }) };
};

/** A storm lantern hung by its bail: a tank, the two tubes up its sides, a cap, a flame on a wick in a globe of glass with a wire about it. */
export function stormLantern(s = 1, c: Rgb = BRASS): Lamp {
  return sized({
    metal: [
      turned([[0, -0.505], [0.09, -0.499], [0.095, -0.445], [0.045, -0.42], [0.032, -0.396], [0.012, -0.391], [0, -0.39]], c),
      turned([[0.05, -0.175], [0.078, -0.163], [0.045, -0.125], [0.04, -0.09], [0, -0.08]], k(c, 0.85)),
      hoop(0.074, 0.005, -0.285, k(c, 0.8)),
      ...[-1, 1].flatMap((e) => [bar([e * 0.09, -0.465, 0], [e * 0.098, -0.155, 0], 0.009, k(c, 0.8)), bar([e * 0.098, -0.155, 0], [e * 0.04, -0.125, 0], 0.009, k(c, 0.8)), bar([e * 0.098, -0.185, 0], [0, 0, 0], 0.005, IRON, 4)]),
    ],
    glass: [turned([[0.042, -0.395], [0.068, -0.345], [0.07, -0.285], [0.05, -0.205], [0.045, -0.175]], CLEAR)],
    wax: [], wicks: [[0, -0.39, 0]], flame: 0.75, power: 0.75,
  }, s);
}

/** A square lantern of iron: four panes between its corner bars, a hipped cap, and a candle's stub alight on its floor. */
export function candleLantern(s = 1, c: Rgb = IRON): Lamp {
  const [low, high, half] = [-0.44, -0.19, 0.098];
  return sized({
    metal: [
      ring(c), block(0.135, 0.03, 0.11, high + 0.02, c), block(0.034, 0.02, 0.035, high + 0.13, k(c, 0.9)), block(0.112, 0.112, 0.02, high, k(c, 1.1)),
      block(0.112, 0.112, 0.03, low - 0.03, k(c, 1.1)),
      ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => bar([x! * 0.104, low, z! * 0.104], [x! * 0.104, high, z! * 0.104], 0.009, c, 4)),
      ...[-1, 1].flatMap((e) => [box(0.008, 0.01, 2 * half, e * 0.106, (low + high) / 2, 0, c), box(2 * half, 0.01, 0.008, 0, (low + high) / 2, e * 0.106, c)]),
    ],
    glass: [tint(new THREE.CylinderGeometry(half * Math.SQRT2, half * Math.SQRT2, high - low, 4, 1, true).rotateY(Math.PI / 4).translate(0, (low + high) / 2, 0), CLEAR)],
    wax: [turned([[0, low], [0.03, low], [0.024, low + 0.012], [0.021, low + 0.065], [0, low + 0.07]], WAX, 8)],
    wicks: [[0, low + 0.07, 0]], flame: 0.7, power: 0.75,
  }, s);
}

/** A carriage's lamp, small: four panes in a frame of brass under a hipped cap and its chimney, the oil's font below its floor, and a wick between them. */
export function coachLantern(s = 1, c: Rgb = BRASS): Lamp {
  const [low, high, half] = [-0.376, -0.2, 0.09];
  return sized({
    metal: [
      ring(c), turned([[0.026, -0.12], [0.044, -0.11], [0.03, -0.095], [0.037, -0.076], [0.014, -0.058], [0, -0.05]], c), block(0.116, 0.034, 0.066, high + 0.014, c), block(0.124, 0.124, 0.016, high, k(c, 1.15)),
      block(0.12, 0.12, 0.016, low - 0.016, k(c, 1.15)), turned([[0, -0.44], [0.034, -0.438], [0.064, -0.42], [0.046, -0.39]], k(c, 0.9)),
      turned([[0.034, low], [0.03, low + 0.012], [0.012, low + 0.026], [0.009, low + 0.04], [0, low + 0.041]], k(c, 0.85)),
      ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => bar([x! * 0.098, low - 0.004, z! * 0.098], [x! * 0.098, high + 0.004, z! * 0.098], 0.0085, c, 4)),
    ],
    glass: [tint(new THREE.CylinderGeometry(half * Math.SQRT2, half * Math.SQRT2, high - low, 4, 1, true).rotateY(Math.PI / 4).translate(0, (low + high) / 2, 0), CLEAR)],
    wax: [], wicks: [[0, low + 0.041, 0]], flame: 0.43, power: 0.4,
  }, s);
}

/** A ship's lantern: a round cage of brass, its domed cap and its foot, and a stout flame in a cylinder of glass. */
export function shipLantern(s = 1, c: Rgb = BRASS): Lamp {
  return sized({
    metal: [
      ring(c), turned([[0.13, -0.1], [0.165, -0.095], [0.15, -0.07], [0.085, -0.035], [0.045, -0.03], [0.04, -0.005], [0, 0]], c), hoop(0.137, 0.008, -0.2, k(c, 0.85), 18),
      turned([[0, -0.53], [0.13, -0.525], [0.165, -0.49], [0.15, -0.46], [0, -0.455]], c),
      turned([[0.06, -0.456], [0.064, -0.42], [0.03, -0.4], [0.013, -0.39], [0.012, -0.375], [0, -0.374]], k(c, 0.9)),
      ...[0, 1, 2, 3].map((j) => bar([Math.sin(j * 1.571 + 0.785) * 0.138, -0.47, Math.cos(j * 1.571 + 0.785) * 0.138], [Math.sin(j * 1.571 + 0.785) * 0.138, -0.09, Math.cos(j * 1.571 + 0.785) * 0.138], 0.011, c)),
    ],
    glass: [turned([[0.105, -0.457], [0.118, -0.38], [0.12, -0.27], [0.116, -0.17], [0.1, -0.098]], CLEAR, 16)],
    wax: [], wicks: [[0, -0.374, 0]], flame: 1, power: 0.9,
  }, s);
}

/** An oil lamp hung in its harp under a shade of enamelled tin. */
export function shadedLamp(s = 1, shade: Rgb = TIN, c: Rgb = BRASS): Lamp {
  return sized({
    metal: [
      ring(c), turned([[0.262, -0.245], [0.275, -0.24], [0.055, -0.1], [0.03, -0.09], [0.03, -0.1], [0.05, -0.112], [0.262, -0.245]], shade, 16),
      ...[-1, 1].flatMap((e) => [bar([0, -0.02, 0], [e * 0.15, -0.13, 0], 0.007, c, 4), bar([e * 0.15, -0.13, 0], [e * 0.155, -0.44, 0], 0.007, c, 4), bar([e * 0.155, -0.44, 0], [e * 0.09, -0.5, 0], 0.007, c, 4)]),
      turned([[0, -0.575], [0.03, -0.572], [0.095, -0.55], [0.11, -0.505], [0.075, -0.47], [0.035, -0.455], [0.04, -0.44], [0.014, -0.434], [0.012, -0.42], [0, -0.419]], c),
    ],
    glass: [turned([[0.032, -0.44], [0.054, -0.385], [0.05, -0.32], [0.03, -0.235], [0.028, -0.15]], CLEAR)],
    wax: [], wicks: [[0, -0.419, 0]], flame: 0.8, power: 0.95,
  }, s);
}

/** Coloured glass with a flame behind it: each corner of `g` coloured by its height, from `hot` at `y0`, nearest the flame, to `deep` at `y1`. */
function glowing(g: G, y0: number, y1: number, hot: Rgb, deep: Rgb, curve = 1.4): G {
  const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < p.count; i++) c.setXYZ(i, ...mixRgb(deep, hot, Math.min(1, Math.max(0, (y1 - p.getY(i)) / (y1 - y0))) ** curve));
  return g;
}

/** A library's lamp, on its chain: a harp of brass, and in it a flame in its chimney under a shade of green glass, white within. */
export function readingLamp(s = 1, shade: Rgb = [0.3, 0.5, 0.16], c: Rgb = BRASS): Lamp { // (its green kept yellow of the anomaly's: render/palette.ts)
  const dome: [number, number][] = [[0.298, -0.34], [0.304, -0.325], [0.288, -0.272], [0.242, -0.208], [0.17, -0.158], [0.1, -0.138], [0.07, -0.134]];
  const within = dome.slice(1).map(([r, y]) => [r - 0.006, y - 0.004] as const).reverse();
  return sized({
    metal: [
      ring(c), turned([[0.02, -0.03], [0.045, -0.034], [0.03, -0.055], [0.012, -0.06], [0.012, -0.1], [0.07, -0.112], [0.078, -0.13], [0.066, -0.142]].reverse() as [number, number][], c), hoop(0.301, 0.006, -0.338, c, 20),
      ...[-1, 1].flatMap((e) => ([[0, -0.04], [0.19, -0.075], [0.31, -0.17], [0.342, -0.3], [0.32, -0.44], [0.22, -0.56], [0.09, -0.61]] as const).slice(1).map((to, i, all) => { const from = i ? all[i - 1]! : [0, -0.04] as const; return bar([e * from[0], from[1], 0], [e * to[0], to[1], 0], 0.009, c); })),
      turned([[0, -0.7], [0.022, -0.695], [0.03, -0.675], [0.018, -0.66], [0.085, -0.64], [0.105, -0.6], [0.08, -0.56], [0.036, -0.535], [0.04, -0.515], [0.014, -0.505], [0.012, -0.49], [0, -0.489]], c, 14),
    ],
    glass: [turned([[0.034, -0.515], [0.052, -0.455], [0.046, -0.38], [0.03, -0.29], [0.028, -0.15]], CLEAR)],
    lit: [glowing(turned(dome, shade, 20), -0.34, -0.134, shade, k(shade, 0.16)), glowing(turned(within, shade, 20), -0.34, -0.134, [1.3, 1.06, 0.7], [0.86, 0.62, 0.34], 1)],
    wax: [], wicks: [[0, -0.489, 0]], flame: 0.8, power: 0.75,
  }, s);
}

/** A great glass globe under a brass cap, on a hall's chain: its oil burning in it, in the hall's own colour. */
export function globeLamp(s = 1, tone: Rgb = CLEAR, c: Rgb = BRASS): Lamp {
  return sized({
    metal: [
      ring(c), turned([[0.13, -0.19], [0.2, -0.185], [0.21, -0.165], [0.12, -0.08], [0.05, -0.05], [0.04, -0.01], [0, 0]], c, 16), hoop(0.178, 0.008, -0.33, k(c, 0.8), 18),
      ...[0, 1, 2].map((j) => bar([Math.sin(j * 2.094) * 0.18, -0.19, Math.cos(j * 2.094) * 0.18], [Math.sin(j * 2.094) * 0.18, -0.335, Math.cos(j * 2.094) * 0.18], 0.007, k(c, 0.9), 4)),
      turned([[0, -0.56], [0.02, -0.555], [0.03, -0.53], [0.09, -0.505], [0.085, -0.485], [0.05, -0.465], [0.016, -0.455], [0.013, -0.44], [0, -0.439]], c),
    ],
    glass: [turned([[0.075, -0.5], [0.14, -0.45], [0.175, -0.37], [0.172, -0.29], [0.135, -0.19]], mixRgb(CLEAR, tone, 0.35), 16)],
    wax: [], wicks: [[0, -0.439, 0]], flame: 1, power: 1,
  }, s);
}

/** An eight-sided shell from [radius, height] points, a corner at each eighth of the round, every face flat; `inside`: seen from within. */
function eight(points: readonly (readonly [number, number])[], c: Rgb, inside = false): G {
  const g = turned(points, c, 8).toNonIndexed();
  const p = g.getAttribute('position').array as Float32Array;
  if (inside) for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) [p[i + 3 + j], p[i + 6 + j]] = [p[i + 6 + j]!, p[i + 3 + j]!];
  g.computeVertexNormals();
  g.setIndex([...Array(p.length / 3).keys()]); // (the rest of a lamp is indexed, and they are made one)
  return g;
}

/**
 * A band of coloured glass about a flame, as eight panes from (`r0`, `y0`) up to (`r1`, `y1`): brightest at its foot, by the flames, and at the middle of each pane, deep in
 * colour at its head and by the bars. Both its sides, the inner seen across the lamp from below.
 */
function litBand(r0: number, y0: number, r1: number, y1: number): G[] {
  const [hot, deep]: [Rgb, Rgb] = [[1.42, 0.94, 0.42], [0.5, 0.2, 0.05]];
  const [across, up] = [6, 5];
  return [false, true].map((inside) => {
    const [pos, nor, uv, col, index]: number[][] = [[], [], [], [], []];
    for (let k = 0; k < 8; k++) {
      const [a0, a1] = [(k / 8) * Math.PI * 2, ((k + 1) / 8) * Math.PI * 2];
      const base = pos!.length / 3;
      const mid = (a0 + a1) / 2;
      const face = inside ? -1 : 1;
      for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
        const [t, h] = [i / across, j / up];
        const r = r0 + (r1 - r0) * h - (inside ? 0.008 : 0);
        pos!.push((Math.sin(a0) * (1 - t) + Math.sin(a1) * t) * r, y0 + (y1 - y0) * h, (Math.cos(a0) * (1 - t) + Math.cos(a1) * t) * r);
        nor!.push(Math.sin(mid) * face, 0, Math.cos(mid) * face);
        uv!.push(t, h);
        const near = (1 - h) ** 1.5 * (0.45 + 0.55 * (1 - (2 * t - 1) ** 2)) + (inside ? 0.12 : 0); // how much of the flames' light comes to it there
        col!.push(...mixRgb(deep, hot, Math.min(1, near)));
      }
      for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
        const [a, b, c, d] = [base + j * (across + 1) + i, base + j * (across + 1) + i + 1, base + (j + 1) * (across + 1) + i, base + (j + 1) * (across + 1) + i + 1];
        index!.push(...(inside ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list!, n));
    g.setIndex(index!);
    return g;
  });
}

/**
 * The great lantern of a hall (2026-12-23; the University Library's were one flat lump of glow, with no flame): eight sides of bronze and brass, a band of amber glass alight
 * over clear panes, a foot of glass between its ribs, and four gas flames on a cross of burners within. Built about the head of its cap.
 */
export function hallLantern(s = 1, bronze: Rgb = [0.6, 0.42, 0.24], brass: Rgb = [0.86, 0.65, 0.34]): Lamp {
  const [head, bar1, foot] = [-0.36, -0.54, -0.8]; // the heights of the panes' head, the bar between amber and clear, and their foot
  const at = (y: number): number => 0.37 + ((y - foot) / (head - foot)) * 0.083; // how far out the glass stands there
  const amber = mixRgb(CLEAR, [1, 0.66, 0.3], 0.55);
  const corners = [...Array(8).keys()].map((j) => (j / 8) * Math.PI * 2);
  const on = (a: number, r: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r];
  return sized({
    metal: [
      eight([[0.47, -0.3], [0.2, -0.17], [0.13, -0.1], [0.12, -0.05], [0.05, -0.035], [0.045, 0], [0, 0]], bronze), eight([[0.2, -0.165], [0.47, -0.3]], k(bronze, 0.7), true), // its cap, and the underside of it
      eight([[0.46, -0.37], [0.49, -0.355], [0.505, -0.325], [0.495, -0.3], [0.44, -0.29]], brass), eight([[0.44, -0.29], [0.44, -0.37], [0.46, -0.37]], k(brass, 0.6), true), // the rims the panes stand between
      eight([[0.33, -0.875], [0.375, -0.865], [0.405, -0.835], [0.4, -0.8], [0.36, -0.79]], brass), eight([[0.36, -0.79], [0.33, -0.875]], k(brass, 0.6), true),
      ...corners.map((a) => bar(on(a, at(foot) + 0.006, foot), on(a, at(head) + 0.006, head), 0.017, bronze, 4)),
      ...corners.map((a, j) => bar(on(a, at(bar1) + 0.004, bar1), on(corners[(j + 1) % 8]!, at(bar1) + 0.004, bar1), 0.012, bronze, 4)),
      ...corners.map((a) => bar(on(a, 0.345, -0.86), on(a, 0.07, -1.045), 0.012, bronze, 4)), // the ribs of its foot
      turned([[0, -1.17], [0.016, -1.165], [0.035, -1.14], [0.02, -1.11], [0.06, -1.085], [0.082, -1.05], [0.07, -1.03], [0, -1.025]], brass, 10),
      bar([0, -0.004, 0], [0, -0.72, 0], 0.014, brass, 6), turned([[0, -0.76], [0.03, -0.745], [0.04, -0.72], [0.02, -0.69], [0, -0.685]], brass, 8), // the pipe, and the cross of its burners
      ...[0, 1, 2, 3].flatMap((j) => { const a = (j + 0.5) * (Math.PI / 2); return [bar(on(a, 0.02, -0.72), on(a, 0.17, -0.735), 0.009, brass, 4), bar(on(a, 0.165, -0.74), on(a, 0.165, -0.7), 0.017, brass, 6)]; }),
    ],
    glass: [eight([[at(foot), foot], [at(bar1), bar1]], amber), eight([[0.075, -1.04], [0.335, -0.865]], amber)],
    lit: litBand(at(bar1), bar1, at(head), head),
    wax: [], wicks: [0, 1, 2, 3].map((j) => on((j + 0.5) * (Math.PI / 2), 0.165, -0.7)), flame: 1, power: 1, below: 0.48, // (from among its burners nothing of its own bronze would be lit but what faces them)
  }, s);
}

/** A gas jet on the end of its arm, in a globe of glass open at its head. */
export function gasGlobe(s = 1, c: Rgb = BRASS): Lamp {
  return sized({
    metal: [turned([[0, 0], [0.02, 0], [0.055, 0.016], [0.062, 0.036], [0.055, 0.036], [0.02, 0.022], [0.009, 0.026], [0.008, 0.055], [0, 0.056]], c)],
    glass: [turned([[0.054, 0.034], [0.105, 0.085], [0.122, 0.15], [0.104, 0.22], [0.07, 0.265], [0.082, 0.285]], CLEAR, 14)],
    wax: [], wicks: [[0, 0.056, 0]], flame: 0.8, power: 0.45,
  }, s);
}

/** A censer on its three chains: a bowl of brass with its coals heaped in it, under a lid of ribs that they are seen between. */
export function censerPot(s = 1, c: Rgb = BRASS): Lamp {
  const at = (j: number, n: number, r: number, y: number): P3 => [Math.sin((j / n) * Math.PI * 2) * r, y, Math.cos((j / n) * Math.PI * 2) * r];
  return sized({
    metal: [
      ring(IRON), ...[0, 1, 2].map((j) => bar([0, -0.05, 0], at(j, 3, 0.2, -0.62), 0.008, IRON, 4)),
      turned([[0, -0.87], [0.05, -0.865], [0.06, -0.84], [0.035, -0.82], [0.12, -0.79], [0.19, -0.71], [0.21, -0.62], [0.195, -0.62], [0.17, -0.7], [0.1, -0.76], [0, -0.775]], c, 16), hoop(0.205, 0.011, -0.62, k(c, 1.15), 18),
      ...Array.from({ length: 8 }, (_, j) => bar(at(j + 0.5, 8, 0.2, -0.62), at(j + 0.5, 8, 0.085, -0.42), 0.009, k(c, 0.9), 4)), hoop(0.15, 0.007, -0.532, k(c, 0.85), 16),
      turned([[0.095, -0.425], [0.1, -0.41], [0.05, -0.35], [0.02, -0.335], [0.028, -0.31], [0, -0.29]], c, 12),
    ],
    glass: [], wax: [], wicks: [[0, -0.622, 0]], flame: 0, power: 0, coals: 0.48, // (heaped to the rim: it hangs overhead, and in the bowl no one would see them; they glow, and take no lamp from a hall's torches)
  }, s);
}

/** A lighthouse's lamp, standing on its pedestal: a burner of three wicks within a lens, a hive of glass rings held in its frame of brass (1.88 m tall). */
export function lensLamp(s = 1, c: Rgb = BRASS): Lamp {
  const rings = (from: readonly [number, number], to: readonly [number, number], n: number): [number, number][] => // (each ring stands out at its middle and is cut back at its joint)
    Array.from({ length: n }, (_, i) => [i / n, (i + 0.5) / n] as const).flatMap(([a, b]) => [[from[0] + (to[0] - from[0]) * a, from[1] + (to[1] - from[1]) * a], [from[0] + (to[0] - from[0]) * b + 0.035, from[1] + (to[1] - from[1]) * b]] as [number, number][]);
  const frame: [number, number][] = [[0.4, 0.42], [0.46, 0.76], [0.46, 1.14], [0.22, 1.62]];
  return sized({
    metal: [
      turned([[0, 0], [0.36, 0], [0.36, 0.05], [0.17, 0.1], [0.13, 0.3], [0.22, 0.36], [0.44, 0.38], [0.44, 0.42], [0, 0.42]], IRON, 18),
      turned([[0, 0.42], [0.11, 0.42], [0.1, 0.56], [0.12, 0.58], [0.09, 0.64], [0, 0.64]], c, 14),
      ...frame.map(([r, y]) => hoop(r, 0.014, y, c, 22)), turned([[0.24, 1.61], [0.26, 1.65], [0.1, 1.76], [0.04, 1.78], [0.03, 1.86], [0, 1.88]], c, 16),
      ...Array.from({ length: 6 }, (_, j) => j * (Math.PI / 3)).flatMap((a) => frame.slice(1).map(([r, y], i) => bar([Math.sin(a) * frame[i]![0], frame[i]![1], Math.cos(a) * frame[i]![0]], [Math.sin(a) * r, y, Math.cos(a) * r], 0.011, c, 4))),
    ],
    glass: [turned([...rings([0.36, 0.43], [0.42, 0.76], 4), [0.42, 0.76], [0.45, 0.95], [0.42, 1.14], ...rings([0.42, 1.15], [0.18, 1.61], 6), [0.18, 1.61]], CLEAR, 22)],
    wax: [], wicks: [0, 1, 2].map((j) => [Math.sin(j * 2.094) * 0.05, 0.64, Math.cos(j * 2.094) * 0.05] as const), flame: 2, power: 1,
  }, s);
}

/** A candle's stub, `h` tall, where it was set down. */
export function candleStub(h = 0.1, r = 0.026): Lamp {
  return { metal: [], glass: [], wax: [turned([[0, 0], [r * 1.5, 0], [r * 1.1, 0.012], [r, h * 0.94], [r * 0.6, h], [0, h]], WAX, 8)], wicks: [[0, h, 0]], flame: 0.55, power: 0.6 };
}

/** Several as one: the gasolier's arms, a niche's candles: one light among them all, each `[lamp, x, y, z]` set where it stands. */
export function together(parts: readonly (readonly [Lamp, number, number, number])[]): Lamp {
  const all: Lamp = { metal: [], glass: [], wax: [], wicks: [], flame: 0, power: 0 };
  for (const [l, x, y, z] of parts) {
    for (const part of ['metal', 'glass', 'wax'] as const) all[part].push(...l[part].map((g) => g.translate(x, y, z)));
    if (l.lit) (all.lit ??= []).push(...l.lit.map((g) => g.translate(x, y, z)));
    all.wicks.push(...l.wicks.map(([a, b, c]) => [a + x, b + y, c + z] as const));
    all.flame = Math.max(all.flame, l.flame);
    all.power += l.power;
  }
  return { ...all, power: Math.min(1.3, all.power) };
}

/** A lamp gone out: no flame on it, no light of it, its coloured glass only what the room's light makes of it. */
export function unlit(l: Lamp): Lamp {
  const { lit = [], ...rest } = l;
  for (const g of lit) { const c = g.getAttribute('color'); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.45, c.getY(i) * 0.45, c.getZ(i) * 0.45); }
  return { ...rest, metal: [...l.metal, ...lit], wicks: [] };
}

/** Every form as it comes, by name (tests/roomLamps.test.ts). */
export const LAMP_FORMS: Readonly<Record<string, () => Lamp>> = {
  lens: () => lensLamp(), storm: () => stormLantern(), candle: () => candleLantern(), coach: () => coachLantern(), ship: () => shipLantern(), shaded: () => shadedLamp(), reading: () => readingLamp(), globe: () => globeLamp(), hall: () => hallLantern(), gas: () => gasGlobe(), stub: () => candleStub(), censer: () => censerPot(),
};

/** What a lamp's light says of itself, its wicks where `place` puts them in the world: one light among them, a flame on each. It mends no mind: these lamps lit nothing before, and what mends in a dungeon is as it was. */
export function lampLight(l: Lamp, place: (p: P3) => { x: number; y: number; z: number }): LightSpot {
  const mean = [0, 1, 2].map((i) => l.wicks.reduce((sum, w) => sum + w[i as 0 | 1 | 2], 0) / l.wicks.length) as unknown as P3;
  const at = place(mean);
  return {
    x: at.x, y: at.y + (l.below ? -l.below : RISE), z: at.z, kind: 'lamp', ...(l.coals ? { bed: l.coals } : { burns: 'wick' as const }), flame: l.flame, power: l.power, halo: 0.5 + 0.1 * Math.min(4, l.wicks.length), haloGain: 0.5, mendsSanity: false,
    ...(l.wicks.length > 1 ? { wicks: l.wicks.map((w) => { const p = place(w); return [p.x, p.y, p.z] as const; }) } : { seat: -RISE }),
  };
}
