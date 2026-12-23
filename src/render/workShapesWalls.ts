/**
 * The monuments' walls and what spans them (world/monumentKit.ts stands them; render/setShapes.ts holds them with the built pieces): a
 * length of wall in the stuff it is built of (stone, brick, boards), plain, buttressed, windowed, embattled or fallen; a roof over a
 * hall, gabled, hipped or broken to its rafters; a gable's triangle; a lintel; the span of an arch over two piers; and a flight of
 * steps up a mound, its treads laid along the very slope the land takes. In the piece's own frame, feet at the origin, its length
 * along x, its front toward +z. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../world/props';
import { surface } from '../world/terrain';
import { regionAt } from '../world/worldMap';
import { at, engrave, faceZ, glyph, run, scriptOf } from './inscribe';
import { mergeFlat } from './mergeFlat';
import { box } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import type { Piece, PropMat } from './propShapes';
import { block, body, DARK, gable, gather, glowOf, lightAt, rnd, stone, stuffOf, TIMBER, WARM } from './workKit';

type Groups = Partial<Record<PropMat, THREE.BufferGeometry[]>>;
const ss = (t: number): number => t * t * (3 - 2 * t);
const PROUD = 0.05; // metres a tread stands over the highest of the land under it

const COPING = 0.26;
const LAP = 0.03;

/** A wall: `v` 0 plain, 1 buttressed, 2 with arched windows (a few lit), 3 embattled, 4 fallen to broken lengths. */
export function workWall(p: Prop): Piece[] {
  const [L, T, H, v] = [p.w * 2, p.d * 2, p.h, p.set?.v ?? 0];
  const g: Groups = { stone: [] };
  const main = (g[stuffOf(p)] ??= []);
  const extra: Piece[] = [];
  const foot = Math.min(0.9, H * 0.14);
  // (2026-12-22: what is laid about the body runs a finger past its ends, and the body stops inside its coping: their tops lay in one plane, a whole wall's length of it, and flickered)
  g.stone!.push(block(L + LAP, foot, T * 1.12, 0, foot / 2, 0, stone(p, 0.74)));
  if (v === 4) {
    const n = Math.max(2, Math.round(L / 2.4));
    for (let i = 0; i < n; i++) {
      const h = H * (0.4 + 0.6 * rnd(p.seed, i));
      main.push(block(L / n, h - foot, T, -L / 2 + ((i + 0.5) * L) / n, foot + (h - foot) / 2, 0, body(p, 0.88 + 0.16 * rnd(p.seed, i + 20))));
    }
    return gather(g);
  }
  const under = H - COPING + 0.02;
  main.push(block(L, under - foot, T, 0, (foot + under) / 2, 0, body(p)));
  g.stone!.push(block(L + LAP, COPING, T * 1.1, 0, H - COPING / 2, 0, stone(p, 1.1)));
  if (v === 1) for (let x = -L / 2 + 0.5; x <= L / 2 - 0.3; x += Math.max(2.6, (L - 1) / Math.max(1, Math.round((L - 1) / 3.4)))) g.stone!.push(block(0.62, H * 0.97, T * 1.34, x, H * 0.485, 0, stone(p, 0.9)));
  if (v === 3) for (let x = -L / 2 + 0.6; x < L / 2 - 0.3; x += 1.7) main.push(block(0.95, 0.9, T * 0.8, x, H + 0.45, 0, body(p, 0.96)));
  if (v === 2 && L > 2.4) {
    const n = Math.max(1, Math.round(L / 3.4));
    const glows: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const [x, y, wh] = [-L / 2 + ((i + 0.5) * L) / n, H * 0.56, Math.min(3.4, H * 0.36)];
      g.stone!.push(box(0.95, wh, T + 0.08, x, y, 0, DARK), box(0.62, 0.5, T + 0.08, x, y + wh / 2 + 0.2, 0, DARK)); // the opening and its pointed head, dark on both faces
      if (rnd(p.seed, i + 40) < 0.34) {
        glows.push(box(0.78, wh * 0.9, T + 0.14, x, y, 0, WARM));
        extra.push({ mat: 'glow', light: 'window', at: [x, y, T / 2 + 0.5], glass: [x, y, T / 2 + 0.07] });
      }
    }
    if (glows.length) g.glow = glows;
  }
  return gather(g, extra);
}

/** A roof over a hall: its ridge along x, `p.d` its half span, `p.h` its rise. `v` 0 gabled, 1 hipped, 2 broken to its rafters. */
export function workRoof(p: Prop): Piece[] {
  const [L, S, H, v] = [p.w * 2 + 0.9, p.d + 0.5, p.h, p.set?.v ?? 0];
  const mat = stuffOf(p, 'shingle');
  const tone = body(p, 0.72, 'shingle');
  const g: Groups = { [mat]: [] };
  const cover = g[mat]!;
  if (v === 1) {
    cover.push(tintAll(new THREE.ConeGeometry(Math.SQRT2, 1, 4, 2).rotateY(Math.PI / 4).translate(0, 0.5, 0).scale(L / 2, H, S), tone));
    return gather(g);
  }
  const drop = (H * 0.5) / (S - 0.5); // the eave hangs this far under the wall's top
  const [slope, angle, mid] = [Math.hypot(S, H + drop), Math.atan2(H + drop, S), (H - drop) / 2];
  const slab = (x: number, len: number, side: number, c = tone): THREE.BufferGeometry => box(len, 0.16, slope, 0, 0, 0, c, 2.4).rotateX(side * angle).translate(x, mid, (side * S) / 2);
  if (v === 2) {
    const wood = (g.wood = [] as THREE.BufferGeometry[]);
    wood.push(box(L + 0.2, 0.22, 0.22, 0, H, 0, TIMBER));
    const n = Math.max(2, Math.round(L / 1.7));
    for (let i = 0; i <= n; i++) for (const side of [-1, 1]) wood.push(box(0.14, 0.2, slope, 0, 0, 0, TIMBER).rotateX(side * angle).translate(-L / 2 + (i * L) / n, mid - 0.1, (side * S) / 2));
    const m = Math.max(2, Math.round(L / 3));
    for (let i = 0; i < m; i++) for (const side of [-1, 1]) if (rnd(p.seed, i * 2 + side) < 0.45) cover.push(slab(-L / 2 + ((i + 0.5) * L) / m, L / m, side, body(p, 0.6 + 0.2 * rnd(p.seed, i + 7), 'shingle')));
    return gather(g);
  }
  cover.push(slab(0, L, 1), slab(0, L, -1), box(L + 0.06, 0.16, 0.34, 0, H + 0.04, 0, body(p, 0.6, 'shingle'))); // (the ridge, a finger past the slopes at either gable)
  return gather(g);
}

function tintAll(geo: THREE.BufferGeometry, c: readonly [number, number, number]): THREE.BufferGeometry {
  const n = geo.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** The lights of a rose window, `r` across its middle: a hub, a ring of eight and eight petals of old glass, seen from both sides of a wall `t` thick; `tone` the light behind them, or none: a church's ambers. */
function roseGlass(r: number, t: number, tone: Rgb | null): THREE.BufferGeometry {
  const GLASS: readonly Rgb[] = tone ? [tone, scaleRgb(tone, 0.72), scaleRgb(tone, 0.5)] : [[0.62, 0.5, 0.3], [0.62, 0.35, 0.11], [0.42, 0.1, 0.05]];
  const face = mergeFlat(([[0, 0.13], [0.13, 0.42], [0.42, 1]] as const).map(([from, to], ring) => { // the hub, the ring, the petals
    const g = new THREE.RingGeometry(r * from, r * to, 64, 1).toNonIndexed();
    const pos = g.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i += 3) {
      const [x, y] = [0, 1].map((k) => pos.array[i * 3 + k]! + pos.array[i * 3 + 3 + k]! + pos.array[i * 3 + 6 + k]!) as [number, number];
      const petal = Math.floor((Math.atan2(y, x) / (Math.PI * 2) + 1) * 8) % 8;
      for (let v = 0; v < 3; v++) col.set(GLASS[ring === 0 ? 0 : ring === 1 ? 1 + (petal % 2) : petal % 2]!, (i + v) * 3);
    }
    return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }));
  return mergeFlat([face.clone().translate(0, 0, t / 2), face.rotateY(Math.PI).translate(0, 0, -t / 2)]);
}

/** Its tracery, on both faces of the wall: two rings, eight mullions between them and a foil in the head of each petal. */
function roseTracery(r: number, t: number, c: Rgb): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const z = s * (t / 2);
    out.push(new THREE.TorusGeometry(r * 1.03, r * 0.085, 8, 48).translate(0, 0, z), new THREE.TorusGeometry(r * 0.42, r * 0.04, 6, 32).translate(0, 0, z), new THREE.TorusGeometry(r * 0.13, r * 0.035, 6, 20).translate(0, 0, z));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      out.push(new THREE.CylinderGeometry(r * 0.032, r * 0.032, r * 0.86, 7).translate(0, r * 0.57, 0).rotateZ(a - Math.PI / 2).translate(0, 0, z));
      out.push(new THREE.TorusGeometry(r * 0.15, r * 0.028, 5, 18).translate(0, r * 0.76, 0).rotateZ(a - Math.PI / 2 + Math.PI / 8).translate(0, 0, z));
    }
  }
  return out.map((g) => tintAll(g, c));
}

/** A gable's triangle over an end wall: `v` 1 with a rose window lit from within (2026-12-23: a flat disc of one white stood for it). */
export function workGable(p: Prop): Piece[] {
  const g: Groups = { [stuffOf(p)]: [gable(p.w, p.h, p.d * 2, 0, 0, body(p))] };
  const extra: Piece[] = [];
  if (p.set?.v === 1) {
    const r = Math.min(p.w * 0.22, p.h * 0.24);
    g.glow = [roseGlass(r, p.d * 2 + 0.1, p.set?.glow ? glowOf(p) : null).translate(0, p.h * 0.36, 0)];
    g[stuffOf(p)]!.push(...roseTracery(r, p.d * 2 + 0.1, body(p, 1.12)).map((x) => x.translate(0, p.h * 0.36, 0)));
    extra.push({ mat: 'glow', light: p.set?.glow ? 'sigil' : 'window', at: [0, p.h * 0.36, p.d + 0.5], glass: [0, p.h * 0.36, p.d + 0.07] });
  }
  return gather(g, extra);
}

/** A lintel or an entablature: a beam and its cornice, a line of the realm's script along its frieze where its place glows. */
export function workLintel(p: Prop): Piece[] {
  const [L, T, H] = [p.w * 2, p.d * 2, p.h];
  const g: Groups = { [stuffOf(p)]: [block(L, H * 0.68, T, 0, H * 0.34, 0, body(p, 0.95)), block(L * 1.02, H * 0.32, T * 1.16, 0, H * 0.84, 0, body(p, 1.1))] };
  if (p.set?.glow) { // a line of the realm's script cut along its frieze, on both faces, where its place glows (2026-12-14: kept, and cut by hand)
    const size = Math.min(0.4, H * 0.22);
    g.rune = [-1, 1].map((s) => engrave(run(scriptOf(regionAt(p.x, p.z)?.id), p.seed + s, -L / 2 + size, H * 0.38, L / 2 - size, H * 0.36, size), faceZ(s * (T / 2), s), glowOf(p)));
  }
  return gather(g);
}

/** The span of an arch, stood on two piers: `p.w` its half breadth, `p.h` its height from the springing; the opening is 0.72 of the breadth. */
export function workArchSpan(p: Prop): Piece[] {
  const [W, T, H] = [p.w, p.d * 2, p.h];
  const r = W * 0.72;
  const ring = Math.max(0.45, W * 0.12);
  const parts: THREE.BufferGeometry[] = [];
  const n = 13;
  for (let i = 0; i < n; i++) { // the voussoirs, every other a finger proud: they lap (2026-12-22: and their faces were one plane)
    const phi = ((i + 0.5) / n) * Math.PI;
    parts.push(box(((Math.PI * (r + ring / 2)) / n) * 1.1, ring, T + (i % 2) * 0.05, 0, 0, 0, body(p, i === (n - 1) / 2 ? 1.14 : 0.94 + 0.08 * (i % 2))).rotateZ(phi - Math.PI / 2).translate(Math.cos(phi) * (r + ring / 2), Math.sin(phi) * (r + ring / 2), 0));
  }
  const rows = 6;
  for (let k = 0; k < rows; k++) { // the spandrels, in courses, behind the ring
    const [y0, y1] = [(k * r) / rows, ((k + 1) * r) / rows];
    const cut = Math.sqrt(Math.max(0, r * r - y0 * y0)) + ring * 0.4;
    if (W - cut > 0.1) for (const s of [-1, 1]) parts.push(block(W - cut, y1 - y0, T * 0.9, (s * (W + cut)) / 2, (y0 + y1) / 2, 0, body(p, 0.9)));
  }
  const top = r + ring * 0.7;
  if (H > top + 0.34) parts.push(block(W * 2, H - top - 0.3, T * 0.9, 0, top + (H - top - 0.3) / 2, 0, body(p, 0.92))); // (2026-12-12: with less than its coping's height over the ring, this was a block of negative height)
  if (H > top) parts.push(block(W * 2.06, Math.min(0.3, H - top), T * 1.1, 0, H - Math.min(0.3, H - top) / 2, 0, body(p, 1.1)));
  const g: Groups = { [stuffOf(p)]: parts };
  if (p.set?.glow) g.rune = [-1, 1].map((s) => engrave(at(glyph(scriptOf(regionAt(p.x, p.z)?.id), p.seed), 0, r + ring / 2, ring * 0.8), faceZ(s * (T / 2), s), glowOf(p))); // its keystone's sign, cut in it (2026-12-14: kept)
  return gather(g);
}

/** Steps up a mound's slope: `2 p.w` wide, `2 p.d` the run (the land's own slope), `p.h` the rise, its foot toward +z; cheeks at its sides. */
export function workStair(p: Prop): Piece[] {
  const [W, D, H] = [p.w * 2, p.d * 2, p.h];
  const land = (x: number, z: number): number => surface(p.x + x * Math.cos(p.yaw) + z * Math.sin(p.yaw), p.z - x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) - p.y;
  const laid = Math.abs(land(0, D / 2)) < 0.5 && Math.abs(land(0, -D / 2) - H) < 0.5; // (on its bank, and not a stair on show)
  /** The height of the tread from `a` to `b` of the way down: over the land's highest under it, which rises within the tread itself and, about a round mound or pit, across it (2026-12-22: laid by the slope at its middle, half of every tread was in the turf, and at the pit of the Winged Lions the ends of all of them). */
  const tread = (a: number, b: number): number => {
    const planned = Math.max(H * (1 - ss(a)), H * (1 - ss(b)));
    if (!laid) return planned + PROUD;
    let h = -Infinity;
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) for (const t of [a, (a + b) / 2, b]) h = Math.max(h, land(x * W, -D / 2 + t * D));
    return Math.min(planned + 0.6, Math.max(planned - 0.3, h)) + PROUD;
  };
  const n = Math.max(3, Math.ceil(Math.abs(H) / 0.19)); // (2026-12-12: by the rise either way; a stair that goes down had three steps, each over a metre high)
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const h = tread(k / n, (k + 1) / n);
    const odd = k % 2; // (2026-12-22: every other a little narrower and shallower: they lap, and their sides and feet were one plane)
    const foot = Math.min(-0.5, h - 0.5) + odd * 0.03; // half a metre under the ground, or under the step where the stair goes down (2026-12-12: a step below -0.5 m was a box of negative height, drawn inside out)
    parts.push(block(W - odd * 0.03, h - foot, D / n + 0.02, 0, (h + foot) / 2, -D / 2 + ((k + 0.5) * D) / n, stone(p, 1.5 + 0.1 * odd)));
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { // the cheeks, stepped
    const h = tread(k / 3, (k + 1) / 3) + 0.4;
    const foot = Math.min(-0.5, h - 1.1);
    parts.push(block(0.5, h - foot, D / 3, s * (W / 2 + 0.25), (h + foot) / 2, -D / 2 + ((k + 0.5) * D) / 3, stone(p, 1.25)));
  }
  return gather({ stone: parts });
}

/** A paved floor laid on the level: a slab a hand proud of the ground, banded at its rim. */
export function workFloor(p: Prop): Piece[] {
  const g: Groups = { [stuffOf(p, 'slab')]: [block(p.w * 2, 0.24, p.d * 2, 0, 0.02, 0, body(p, 0.82, 'slab'))] };
  return gather(g, p.set?.lit ? [lightAt(p.set.lit, 0, 1.2, 0)] : []);
}
