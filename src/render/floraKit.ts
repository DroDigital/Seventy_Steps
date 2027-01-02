/**
 * Round 125, a library plant (render/floraData.ts) laid as a prop: one of its form's variants by the prop's seed, stood as tall as the
 * prop, its trunk's foot as thick as the prop's collider (and all its wood by the same share, so no trunk swells or narrows at a fork), its
 * crown a little wider or narrower, a wind-bent pine turned to its realm's wind, coloured in its realm's look (render/floraColours.ts)
 * times its baked light, snow on what faces up where the realm is cold. Its bark is `bark` (render/textureBark.ts), its leaves `foliage` (the leaf atlas cut
 * out, drawn on both sides: render/propMeshes.ts); every point carries its lean (aSway, by height, as round 34's) and its own wind
 * (aWind: render/windKit.ts).
 */

import * as THREE from 'three';
import { createRng } from '../core/rng';
import { FLORA } from '../data/floraTuning';
import type { PropLook } from '../data/propLooks';
import type { Prop } from '../world/props';
import { FLORA_VARIANTS, floraModel, type FloraModel } from './floraData';
import { paletteOf, slotColour, SNOW, type Palette } from './floraColours';
import { mixRgb } from './palette';
import type { Piece } from './propShapes';
import { bareEnds } from './foliageCells';
import { cellUv, FOLIAGE_CELLS } from './textureFoliage';
import { bearingOf } from './windField';
import { windAttribute } from './windKit';

/** How a model is stood: its heights scaled by `sy`, its spread by `sx`, the thickness of its wood by `trunk` more (`girthOf`), turned `turn` radians. */
interface Fit {
  sy: number;
  sx: number;
  trunk: number;
  turn: number;
  height: number; // the plant's height as stood (for its lean)
}

/** The model a prop of `kind.form` draws (its seed picks the variant), or null if the library has none. */
export function floraFor(kind: string, form: string, seed: number): FloraModel | null {
  const n = FLORA_VARIANTS.get(`${kind}.${form}`) ?? 0;
  return n ? floraModel(`${kind}.${form}.${Math.abs(seed) % n}`) : null;
}

/** As high as a body meets a trunk, in metres: to here its girth is the collider's, and it leans no farther than a trunk so thin would. */
const BODY = 1.8;
/** The least a twig is thinned to, in shares of the plant's height (tools/flora/tubes.py `sprigMin`: what a low-resolution picture still shows). */
const LEAST = 0.0032;

/**
 * 2026-12-23, how much thicker or thinner than modelled a piece of wood is drawn, whose middle is `y` metres up and whose radius would be
 * `r`. A trunk is as thick as its prop's collider at its foot, which may be half what was modelled or half as much again. It was fitted
 * below its first fork alone: a stout model on a thin collider stood on a neck and doubled in the hand's breadth under the fork, and a
 * slender one on a stout collider narrowed there in a ledge. A thinned tree is thinned whole, its boughs with its trunk; a thickened one
 * is itself again only by its top.
 */
export function girthOf(fit: Fit, y: number, r: number): number {
  if (fit.trunk <= 1) return Math.max(fit.trunk, Math.min(1, (LEAST * fit.height) / Math.max(r, 1e-6)));
  const top = Math.max(fit.height * 0.9, BODY + 1);
  return 1 + (fit.trunk - 1) * (1 - Math.min(1, Math.max(0, (y - BODY) / (top - BODY))));
}

/** A fit, and how far each level of the plant is drawn back over its foot (`x` and `z` by height, as modelled; past the last, as at it). */
interface Stance extends Fit {
  back: { y: number; x: number; z: number }[];
}

/** 2026-12-23: a thinned trunk leans the less by as much up to a body's height, so it stands in its collider, and what is above goes over with it whole. */
function stanceOf(m: FloraModel, fit: Fit): Stance {
  const back: Stance['back'] = [];
  const less = 1 - fit.trunk;
  const rings = less > 0 ? m.limbs[0]?.rings ?? [] : [];
  for (const [i, r] of rings.entries()) {
    const over = r.y * fit.sy > BODY && i > 0 ? (r.y - BODY / fit.sy) / Math.max(r.y - rings[i - 1].y, 1e-6) : 0; // (the last: at a body's height, between two rings)
    const p = rings[Math.max(0, i - 1)];
    back.push({ y: r.y + (p.y - r.y) * over, x: (r.x + (p.x - r.x) * over) * less, z: (r.z + (p.z - r.z) * over) * less });
    if (over) break;
  }
  return { ...fit, back };
}

/** A point of the model stood by `fit`, into `out` at `i`. */
function stand(x: number, y: number, z: number, fit: Stance, out: Float32Array, i: number): void {
  const { back } = fit;
  if (back.length) {
    let k = back.length - 1;
    while (k > 0 && back[k - 1].y > y) k--;
    const [a, b] = [back[Math.max(0, k - 1)], back[k]];
    const t = b.y > a.y ? Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y))) : 1;
    x -= a.x + (b.x - a.x) * t;
    z -= a.z + (b.z - a.z) * t;
  }
  const [px, pz] = [x * fit.sx, z * fit.sx];
  const [s, c] = [Math.sin(fit.turn), Math.cos(fit.turn)];
  out[i] = px * c + pz * s;
  out[i + 1] = y * fit.sy;
  out[i + 2] = -px * s + pz * c;
}

/** The bark's points stood by `fit` into `pos`, and its UVs by the metre as it stands: each limb about its own middle line, which goes where its leaves do, as thick as `girthOf` has it. */
function standWood(m: FloraModel, fit: Stance, pos: Float32Array, uv: Float32Array): void {
  const w = m.wood!;
  const at = new Float32Array(3);
  const [s, c] = [Math.sin(fit.turn), Math.cos(fit.turn)];
  for (const [n, limb] of m.limbs.entries()) {
    const first = limb.rings[0];
    const wide = fit.sx * (n === 0 || limb.root || !first ? fit.trunk : girthOf(fit, first.y * fit.sy, first.r * fit.sx)); // (one share for the whole limb, so its bark runs straight)
    for (let i = limb.from; i < limb.to; i++) {
      uv[i * 2] = (w.uv[i * 2] * wide) / 2; // 2026-12-22: by the metre as it stands, two to a unit as every piece's are (meshKit.ts `tileUv`), so its bark is as coarse on every tree
      uv[i * 2 + 1] = (w.uv[i * 2 + 1] * fit.sy) / 2;
      if (limb.root) stand(w.pos[i * 3] * fit.trunk, w.pos[i * 3 + 1], w.pos[i * 3 + 2] * fit.trunk, fit, pos, i * 3); // (a root starts from the trunk's flank: it goes in and out with it)
      else stand(w.pos[i * 3], w.pos[i * 3 + 1], w.pos[i * 3 + 2], fit, pos, i * 3); // (its foot and its tip are on its middle line)
    }
    if (limb.root) continue;
    for (const r of limb.rings) {
      stand(r.x, r.y, r.z, fit, at, 0);
      const g = girthOf(fit, r.y * fit.sy, r.r * fit.sx);
      for (let i = r.from; i < r.to; i++) {
        const [dx, dy, dz] = [(w.pos[i * 3] - r.x) * fit.sx * g, (w.pos[i * 3 + 1] - r.y) * fit.sy * g, (w.pos[i * 3 + 2] - r.z) * fit.sx * g];
        pos[i * 3] = at[0] + dx * c + dz * s;
        pos[i * 3 + 1] = at[1] + dy;
        pos[i * 3 + 2] = at[2] - dx * s + dz * c;
      }
    }
  }
}

function turnNormal(nx: number, ny: number, nz: number, fit: Fit, out: Float32Array, i: number): void {
  const [s, c] = [Math.sin(fit.turn), Math.cos(fit.turn)];
  const len = Math.hypot(nx, ny, nz) || 1;
  out[i] = (nx * c + nz * s) / len;
  out[i + 1] = ny / len;
  out[i + 2] = (-nx * s + nz * c) / len;
}

/** The lean of a point `y` metres up a plant `h` tall at a gust's height (round 34's: nothing at its foot, the most at its top). */
const leanAt = (y: number, h: number): number => FLORA.bend * h * Math.min(1, Math.max(0, y / h)) ** 2;

/** One geometry from the model's points (`pts` stood), their normals, colours, UVs, lean and wind. */
function geometry(pos: Float32Array, nor: Float32Array, col: Float32Array, uv: Float32Array, wind: Uint8Array, index: ArrayLike<number>, fit: Fit): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const sway = new Float32Array(pos.length / 3);
  for (let i = 0; i < sway.length; i++) sway[i] = leanAt(pos[i * 3 + 1], fit.height);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
  g.setAttribute('aWind', windAttribute(wind));
  g.setIndex(Array.from(index));
  return g;
}

/** A light-and-colour for a point: its slot's colour times its baked light and the plant's own tone, snow laid on what faces up. */
function shade(slot: number, light: number, ny: number, pal: Palette, tone: number, snow: boolean, out: Float32Array, i: number): void {
  let c = slotColour(slot, pal);
  if (snow && ny > 0.3 && slot < 16) c = mixRgb(c, SNOW, Math.min(1, (ny - 0.3) / 0.45) * 0.85);
  const k = light * tone;
  out[i] = c[0] * k;
  out[i + 1] = c[1] * k;
  out[i + 2] = c[2] * k;
}

/** 2026-12-23: how far one card of a crown differs from the next: in light, in warmth, in how it is folded (of its half breadth) and in how round its light is. */
const CARD = { bright: 0.3, warm: 0.16, fold: 0.42, round: 0.5 };
/** The other spray of each cell a crown is made of, by its number in the atlas (render/foliageCells.ts). */
const OTHER: Readonly<Record<number, number>> = Object.fromEntries((['broad', 'maple', 'small', 'fir', 'spruce', 'pine', 'frond'] as const).map((n) => [FOLIAGE_CELLS.indexOf(n), FOLIAGE_CELLS.indexOf(`${n}2`)]));
const cardHash = (i: number, salt: number, of: number): number => {
  const v = Math.sin(i * 12.9898 + salt * 78.233 + of * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

const BARE = FOLIAGE_CELLS.indexOf('bare');
/** How the model's card `i` is turned about: whether its picture is mirrored, and how far its free corners are folded, along its own normal by its half breadth. */
function sprayOf(m: FloraModel, i: number): { mirror: boolean; off: readonly number[] } {
  const c = m.cards!;
  const fold = (cardHash(i, 5, m.info.h) - 0.5) * 2 * CARD.fold;
  const [ux, uy, uz, vx, vy, vz] = [c.u[i * 3], c.u[i * 3 + 1], c.u[i * 3 + 2], c.v[i * 3], c.v[i * 3 + 1], c.v[i * 3 + 2]];
  const lv = Math.hypot(vx, vy, vz) || 1;
  return { mirror: cardHash(i, 2, m.info.h) < 0.5, off: [(uy * vz - uz * vy) / lv, (uz * vx - ux * vz) / lv, (ux * vy - uy * vx) / lv].map((q) => q * fold) };
}

/** The model's bark and leaves stood by `fit`, in `pal`; `phase` the plant's own in the wind. */
export function floraGeometry(m: FloraModel, fit: Fit, pal: Palette, phase: number, tone: number, snow: boolean, leafGain = FLORA_LEAF_GAIN): { wood?: THREE.BufferGeometry; foliage?: THREE.BufferGeometry } {
  const stance = stanceOf(m, fit);
  const out: { wood?: THREE.BufferGeometry; foliage?: THREE.BufferGeometry } = {};
  const p8 = Math.round(phase * 255);
  if (m.wood) {
    const w = m.wood;
    const n = w.light.length;
    const [pos, nor, col, wind] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Uint8Array(n * 4)];
    const uv = new Float32Array(n * 2);
    standWood(m, stance, pos, uv);
    for (let i = 0; i < n; i++) {
      turnNormal(w.nor[i * 3], w.nor[i * 3 + 1], w.nor[i * 3 + 2], fit, nor, i * 3);
      shade(w.slot[i], w.light[i], nor[i * 3 + 1], pal, tone, snow, col, i * 3);
      wind.set([p8, Math.round(w.reach[i] * 255), 0, Math.round(w.phase[i] * 255)], i * 4);
    }
    out.wood = geometry(pos, nor, col, uv, wind, w.index, fit);
  }
  const leafPts = (m.leaf?.light.length ?? 0) + (m.cards?.n ?? 0) * 4;
  if (!leafPts) return out;
  const [pos, nor, col, uv, wind] = [new Float32Array(leafPts * 3), new Float32Array(leafPts * 3), new Float32Array(leafPts * 3), new Float32Array(leafPts * 2), new Uint8Array(leafPts * 4)];
  const index: number[] = [];
  let at = 0;
  if (m.leaf) {
    const l = m.leaf;
    for (let i = 0; i < l.light.length; i++, at++) {
      stand(l.pos[i * 3], l.pos[i * 3 + 1], l.pos[i * 3 + 2], stance, pos, at * 3);
      turnNormal(l.nor[i * 3], l.nor[i * 3 + 1], l.nor[i * 3 + 2], fit, nor, at * 3);
      shade(l.slot[i], l.light[i] * leafGain, nor[at * 3 + 1], pal, tone, snow, col, at * 3);
      uv.set([l.uv[i * 2], l.uv[i * 2 + 1]], at * 2);
      wind.set([p8, Math.round(l.reach[i] * 255), Math.round(l.flutter[i] * 255), Math.round(l.phase[i] * 255)], at * 4);
    }
    for (const k of l.index) index.push(k);
  }
  const c = m.cards;
  if (c) {
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    for (let i = 0; i < c.n; i++) {
      const first = at;
      // 2026-12-23: no two cards of a crown alike: this one or its cell's other spray, as often mirrored as not, a little paler or darker and to
      // the straw or the green; folded across a corner, so it is still seen from its edge; and lit as a tuft of leaves, its corners turned out from its heart
      const own = (salt: number): number => cardHash(i, salt, m.info.h);
      const { mirror, off } = sprayOf(m, i);
      const cell = own(1) < 0.5 ? OTHER[c.cell[i]] ?? c.cell[i] : c.cell[i];
      const [bright, warm] = [1 + (own(3) - 0.5) * CARD.bright, (own(4) - 0.5) * CARD.warm];
      const [ux, uy, uz, vx, vy, vz] = [c.u[i * 3], c.u[i * 3 + 1], c.u[i * 3 + 2], c.v[i * 3], c.v[i * 3 + 1], c.v[i * 3 + 2]];
      const [lu, lv] = [Math.hypot(ux, uy, uz) || 1, Math.hypot(vx, vy, vz) || 1];
      for (let k = 0; k < 4; k++, at++) {
        const [a, b] = corner[k];
        const free = c.hang[i] ? b < 0 : b > 0; // the corners away from where it is held flutter the most
        const [x, y, z] = [0, 1, 2].map((d) => c.centre[i * 3 + d] + a * c.u[i * 3 + d] + b * c.v[i * 3 + d] + (free ? a * off[d] : 0)); // (the held end stays on its twig)
        stand(x, y, z, stance, pos, at * 3);
        const [tu, tv] = [(a * CARD.round) / lu, (b * CARD.round) / lv];
        turnNormal(c.nor[i * 3] + ux * tu + vx * tv, c.nor[i * 3 + 1] + uy * tu + vy * tv, c.nor[i * 3 + 2] + uz * tu + vz * tv, fit, nor, at * 3);
        shade(c.slot[i], c.light[i * 4 + k] * leafGain * bright, nor[at * 3 + 1], pal, tone, snow, col, at * 3);
        col[at * 3] *= 1 + warm;
        col[at * 3 + 2] *= 1 - warm;
        uv.set(cellUv(cell, a < 0 === mirror ? 1 : 0, b < 0 ? c.v0[i] : c.v1[i]), at * 2);
        wind.set([p8, Math.round(c.reach[i] * 255), free ? 255 : 70, Math.round(c.phase[i] * 255)], at * 4);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  out.foliage = geometry(pos, nor, col, uv, wind, index, fit);
  return out;
}

/** The leaves' colours raised to show their own, as the ground's cover is (render/coverBuilder.ts GAIN): the old crowns were drawn without, and read as black. */
export const FLORA_LEAF_GAIN = 1.8;

/**
 * A prop of `kind` (tree, pine, bush) in `form` from the library, in its realm's look; null when the library has no such form (or is not
 * read), and the old forms draw it.
 */
export function floraProp(kind: 'tree' | 'pine' | 'bush', form: string, p: Prop, look: PropLook, region?: string): Piece[] | null {
  const stood = stoodAs(kind, form, p, look, region);
  if (!stood) return null;
  const { m, fit, pal, plant, tone } = stood;
  const g = floraGeometry(m, fit, pal, plant, tone, !!look.snow);
  const out: Piece[] = [];
  if (g.wood) out.push({ mat: 'bark', geo: g.wood });
  if (g.foliage) out.push({ mat: 'foliage', geo: g.foliage });
  return out;
}

/** The library's model of a prop, how it is stood, its colours, its phase in the wind and its tone: all its own seed's. */
function stoodAs(kind: 'tree' | 'pine' | 'bush', form: string, p: Prop, look: PropLook, region?: string): { m: FloraModel; fit: Fit; pal: Palette; plant: number; tone: number } | null {
  const m = floraFor(kind, form, p.seed);
  if (!m) return null;
  const rng = createRng(p.seed * 131 + 17);
  const widen = 1 + FLORA.widen * (rng() * 2 - 1);
  const pal = paletteOf(look, form, Math.floor(rng() * 4), p.tint);
  const fit: Fit = kind === 'bush'
    ? { sy: p.h / m.info.h, sx: p.w / Math.max(m.info.crown[3], m.info.crown[5], 0.2), trunk: 1, turn: 0, height: p.h }
    : { sy: p.h / m.info.h, sx: (p.h / m.info.h) * widen, trunk: 1, turn: 0, height: p.h };
  if (kind !== 'bush') {
    fit.sx = Math.min(fit.sx, (p.h * 0.5 + FLORA.reach) / Math.max(m.reach, 0.1)); // a crown spreads no farther than half its height and a little (it must not stand in the road or the house beside it)
    fit.trunk = p.w / Math.max(m.info.r * fit.sx, 1e-3);
  }
  if (form === 'windswept') { // bent by its realm's wind, whichever way the prop was turned: its lean is the model's +x
    const [dx, dz] = bearingOf(region) ?? [0.89, 0.45];
    fit.turn = Math.atan2(-dz, dx) - p.yaw + (rng() - 0.5) * 0.4;
  }
  return { m, fit, pal, plant: rng(), tone: 0.92 + 0.16 * rng() };
}

/** A place on one of a plant's twigs, in its prop's frame; the way it points there; how near its end it is (1: there); and how the wind has that point (`windKit.ts`, render/windField.ts `blown`): its lean, its plant's phase, its bough's reach and phase. */
export interface FloraTip {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  end: number;
  sway: number;
  plant: number;
  reach: number;
  bough: number;
  flutter: number; // how much of a leaf's shiver it has, about (nx, ny, nz)
  nx: number;
  ny: number;
  nz: number;
}

/**
 * 2026-12-31: the ends of a library plant's bare twigs as `floraProp` stands it, for what burns at a bough's tip (render/wonders/twigs.ts): of its sprays, where the twigs painted on each end, and of its
 * limbs, those that bear no spray: their last ring, and from `from` of their length on the rings before it. None when the library has no such form.
 */
export function floraTips(kind: 'tree' | 'pine' | 'bush', form: string, p: Prop, look: PropLook, region: string | undefined, from: number): FloraTip[] {
  const stood = stoodAs(kind, form, p, look, region);
  if (!stood) return [];
  const { m, fit, plant } = stood;
  const stance = stanceOf(m, fit);
  const [at, face] = [new Float32Array(6), new Float32Array(3)];
  const tip = (x: number, y: number, z: number, bx: number, by: number, bz: number, end: number, reach: number, bough: number, flutter = 0, n: readonly number[] = [0, 0, 0]): FloraTip => {
    stand(x, y, z, stance, at, 0);
    stand(bx, by, bz, stance, at, 3);
    const [dx, dy, dz] = [at[0]! - at[3]!, at[1]! - at[4]!, at[2]! - at[5]!];
    const l = Math.hypot(dx, dy, dz) || 1;
    turnNormal(n[0]!, n[1]!, n[2]!, fit, face, 0);
    return { x: at[0]!, y: at[1]!, z: at[2]!, dx: dx / l, dy: dy / l, dz: dz / l, end, sway: leanAt(at[1]!, fit.height), plant, reach, bough, flutter, nx: face[0]!, ny: face[1]!, nz: face[2]! };
  };
  const out: FloraTip[] = [];
  const sprays: number[] = [];
  const c = m.cards;
  for (let i = 0; c && i < c.n; i++) if (c.cell[i] === BARE && !c.hang[i]) {
    const spray = sprayOf(m, i);
    sprays.push(c.centre[i * 3]! - c.v[i * 3]!, c.centre[i * 3 + 1]! - c.v[i * 3 + 1]!, c.centre[i * 3 + 2]! - c.v[i * 3 + 2]!);
    for (const [u, v] of bareEnds()) {
      const a = spray.mirror ? 1 - 2 * u : 2 * u - 1;
      const b = (2 * (v - c.v0[i]!)) / Math.max(c.v1[i]! - c.v0[i]!, 1e-3) - 1;
      if (b < -1 || b > 1) continue;
      const fold = a >= b ? (b + 1) / 2 : a + (1 - b) / 2; // (the two faces of a card folded across its corner)
      const [x, y, z] = [0, 1, 2].map((d) => c.centre[i * 3 + d]! + a * c.u[i * 3 + d]! + b * c.v[i * 3 + d]! + fold * spray.off[d]!) as [number, number, number];
      const back = [0, 1, 2].map((d) => 0.2 * a * c.u[i * 3 + d]! + 0.4 * c.v[i * 3 + d]!) as [number, number, number];
      out.push(tip(x, y, z, x - back[0], y - back[1], z - back[2], 1, c.reach[i]!, c.phase[i]!, 0.27 + 0.365 * (b + 1), [c.nor[i * 3]!, c.nor[i * 3 + 1]!, c.nor[i * 3 + 2]!]));
    }
  }
  const borne = (x: number, y: number, z: number): boolean => {
    for (let i = 0; i < sprays.length; i += 3) if (Math.hypot(sprays[i]! - x, sprays[i + 1]! - y, sprays[i + 2]! - z) < 0.5) return true;
    return false;
  };
  const wood = m.wood;
  if (wood) for (const { root, rings } of m.limbs) {
    const last = rings[rings.length - 1];
    if (root || !last || borne(last.x, last.y, last.z)) continue;
    for (let k = 1; k < rings.length; k++) {
      const [ring, before, end] = [rings[k]!, rings[k - 1]!, k / (rings.length - 1)];
      if (end >= from) out.push(tip(ring.x, ring.y, ring.z, before.x, before.y, before.z, end, wood.reach[ring.from]!, wood.phase[ring.from]!));
    }
  }
  return out;
}

/** A stretch of a plant's wood between two rings of a limb, in its prop's frame: where it begins and ends, how thick it is there, and how the wind has its two ends. */
export interface FloraStretch {
  from: FloraEnd;
  to: FloraEnd;
}
export interface FloraEnd {
  x: number;
  y: number;
  z: number;
  r: number;
  sway: number;
  plant: number;
  reach: number;
  bough: number;
}

/** 2026-12-31: a library plant's wood as `floraProp` stands it, a stretch at a time, where it is thicker than `least` metres (its radius) and no higher than `top`: what shines on the bark of a tree is laid along it (render/wonders/woodShine.ts). None when the library has no such form. */
export function floraStretches(kind: 'tree' | 'pine' | 'bush', form: string, p: Prop, look: PropLook, region: string | undefined, least: number, top: number): FloraStretch[] {
  const stood = stoodAs(kind, form, p, look, region);
  const wood = stood?.m.wood;
  if (!stood || !wood) return [];
  const { m, fit, plant } = stood;
  const stance = stanceOf(m, fit);
  const at = new Float32Array(3);
  const out: FloraStretch[] = [];
  for (const limb of m.limbs) {
    const k = limb.root ? fit.trunk : 1; // (a root starts from the trunk's flank: `standWood`)
    const ends = limb.rings.map((ring): FloraEnd => {
      stand(ring.x * k, ring.y, ring.z * k, stance, at, 0);
      const r = ring.r * fit.sx * (limb.root ? fit.trunk : girthOf(fit, ring.y * fit.sy, ring.r * fit.sx));
      return { x: at[0]!, y: at[1]!, z: at[2]!, r, sway: leanAt(at[1]!, fit.height), plant, reach: wood.reach[ring.from]!, bough: wood.phase[ring.from]! };
    });
    for (let i = 1; i < ends.length; i++) {
      const [from, to] = [ends[i - 1]!, ends[i]!];
      if (Math.max(from.r, to.r) >= least && Math.min(from.y, to.y) <= top) out.push({ from, to });
    }
  }
  return out;
}

export type { Fit };
