/**
 * The lamps a room is lit by (2026-12-23): a storm lantern, a square lantern with a candle in it, a ship's lantern, an oil lamp under its shade, a glass globe on its
 * chain, gas jets in their globes, a lighthouse's lens, a candle's stub. Each is its metal, its clear glass and the wick a flame stands on (render/fireSeat.ts), built about the point it hangs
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
  for (const g of [...l.metal, ...l.glass, ...l.wax]) g.scale(s, s, s);
  return { ...l, wicks: l.wicks.map(([x, y, z]) => [x * s, y * s, z * s] as const), flame: l.flame * s };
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
    all.wicks.push(...l.wicks.map(([a, b, c]) => [a + x, b + y, c + z] as const));
    all.flame = Math.max(all.flame, l.flame);
    all.power += l.power;
  }
  return { ...all, power: Math.min(1.3, all.power) };
}

/** A lamp gone out: no flame on it, no light of it. */
export const unlit = (l: Lamp): Lamp => ({ ...l, wicks: [] });

/** Every form as it comes, by name (tests/roomLamps.test.ts). */
export const LAMP_FORMS: Readonly<Record<string, () => Lamp>> = {
  lens: () => lensLamp(), storm: () => stormLantern(), candle: () => candleLantern(), ship: () => shipLantern(), shaded: () => shadedLamp(), globe: () => globeLamp(), gas: () => gasGlobe(), stub: () => candleStub(), censer: () => censerPot(),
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
