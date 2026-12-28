/**
 * The shapes of the dungeons' doors (round 27; data/doors.ts): each kind's leaves, built in the
 * frame of their hinge (a leaf runs from its pivot along +x toward the doorway's middle; the
 * doorway's local +z runs through it), with a frame that stays still. A look's parts are made once
 * and shared by every door of it. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materialOf, type DoorMaterial } from '../data/doorSounds';
import type { DoorLook } from '../data/doors';
import type { Vec3 } from '../data/tuning';
import { at, engrave, faceZ, glyph, run } from './inscribe';
import { box } from './meshKit';
import { casting } from './moonShadow';
import { trueUv } from './trueUv';
import type { Rgb } from './palette';
import { createWorldMaterial, type WorldMaterialOptions } from './worldMaterial';
import type { TextureKind } from './textures';

export interface LeafPart {
  geo?: THREE.BufferGeometry; // none beside a slab, which is one leaf, nor in a curtained doorway, whose cloth is made for each (render/doorViews.ts)
  glow?: THREE.BufferGeometry; // what shines on it
}

export interface DoorParts {
  left: LeafPart; // pivot at the doorway's -x jamb, extends +x
  right: LeafPart; // pivot at its +x jamb, extends -x
  frame: THREE.BufferGeometry | null; // what stays still
  solid: THREE.ShaderMaterial;
  shine: THREE.ShaderMaterial;
}

const cache = new Map<string, DoorParts>();
/**
 * Doors are seen by a lantern against lit walls, and the wood and iron of the kits' tones went black beside them: a dark colour is lifted
 * by up to this much, but no further than its brightest channel reaching `LIFT_TO` (2026-12-14: a white-lacquered door lifted by the same
 * 1.9 was pure white under the lantern; a pale colour is left as it is).
 */
const LIFT = 1.9;
const LIFT_TO = 0.68;
const vary = (c: Vec3, k: number): Rgb => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
const lift = (c: Vec3): Rgb => vary(c, Math.min(LIFT, Math.max(1, LIFT_TO / Math.max(c[0], c[1], c[2], 1e-3))));
const lifted = (look: DoorLook): DoorLook => ({ ...look, tone: lift(look.tone), trim: lift(look.trim) });
const SEED = 8;
const wrap = (list: THREE.BufferGeometry[], look: DoorLook): THREE.BufferGeometry => trueUv(mergeGeometries(list), look.kind === 'plank' ? SEED : undefined);
const merged = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(list);

/** A box from x0..x1 (in the leaf's frame), y0..y1, and z ±d/2. */
const slab = (x0: number, x1: number, y0: number, y1: number, d: number, c: Rgb, z = 0): THREE.BufferGeometry => box(x1 - x0, y1 - y0, d, (x0 + x1) / 2, (y0 + y1) / 2, z, c);

function plank(look: DoorLook, lw: number, h: number, s: 1 | -1): LeafPart {
  const at = (a: number, b: number): [number, number] => (s === 1 ? [a, b] : [-b, -a]);
  const planks = Array.from({ length: 4 }, (_, i) => slab(...at((i * lw) / 4 + 0.012, ((i + 1) * lw) / 4 - 0.012), 0, h, 0.14, vary(look.tone, 0.88 + 0.06 * ((i * 7) % 3))));
  const bands = [0.5, h / 2, h - 0.55].map((y) => slab(...at(0.02, lw - 0.02), y - 0.07, y + 0.07, 0.2, look.trim));
  const pull = slab(...at(lw - 0.3, lw - 0.22), 1.2, 1.5, 0.3, look.trim);
  const u = s * lw * 0.46; // a column of its script down the leaf, cut by hand on both faces (2026-12-14: not a cross of bars)
  const [g, m] = [0.17, 0.07 + 0.17 / 2 + 0.03]; // a glyph's size, and how far its middle keeps from a band's middle edge: the bands stand proud of the planks and would hide it
  const spans: [number, number][] = [[h - 0.55 - m - 0.07, h / 2 + m], [h / 2 - m, 0.5 + m]]; // between the top band and the middle, and the middle and the foot
  const glow = look.glow ? [-1, 1].map((f) => engrave(spans.flatMap(([hi, lo], k) => (hi - lo > g ? run(look.script ?? 'aklo', 7 + s * 3 + f + k * 5, u, hi, u + s * 0.02, lo, g) : [])), faceZ(f * 0.07, f), look.glow!)) : [];
  return { geo: wrap([...planks, ...bands, pull], look), ...(glow.length && { glow: merged(glow) }) };
}

/** Thickness of the grille's rails and stiles, where a shortcut bolt sits. */
export const GRILLE_DEPTH = 0.14;

function grille(look: DoorLook, lw: number, h: number, s: 1 | -1): LeafPart {
  const at = (a: number, b: number): [number, number] => (s === 1 ? [a, b] : [-b, -a]);
  const bars = Array.from({ length: Math.floor(lw / 0.3) }, (_, i) => slab(...at(0.15 + i * 0.3 - 0.035, 0.15 + i * 0.3 + 0.035), 0.05, h - 0.05, 0.08, look.tone));
  const rails = [0.3, h / 2, h - 0.3].map((y) => slab(...at(0.02, lw - 0.02), y - 0.06, y + 0.06, GRILLE_DEPTH, look.trim));
  const stiles = [slab(...at(0.02, 0.12), 0, h, GRILLE_DEPTH, look.trim), slab(...at(lw - 0.12, lw - 0.02), 0, h, GRILLE_DEPTH, look.trim)];
  return { geo: wrap([...bars, ...rails, ...stiles], look) };
}

/** A slab: one piece across the whole doorway (the left holds it, the right is nothing), wider and taller than the opening so its edges lie in the wall. */
function stone(look: DoorLook, w: number, h: number): LeafPart {
  const [sw, sh] = [w + 0.6, h + 0.2];
  const body = slab(-sw / 2, sw / 2, 0, sh, 0.5, look.tone);
  const bands = [0.18, 0.5, 0.82].map((k) => slab(-w / 2 + 0.1, w / 2 - 0.1, sh * k - 0.05, sh * k + 0.05, 0.56, look.trim));
  // Its faces cut as a stele's (2026-12-14: not three bars of light): two lines of its script between the lower bands, and between the
  // upper its sign cut large with a line of words either side, each by hand, on both faces.
  const script = look.script ?? 'aklo';
  const glow = look.glow ? [-1, 1].map((f) => {
    const [x, lo, mid, hi] = [w / 2 - 0.3, sh * 0.18, sh * 0.5, sh * 0.82];
    const size = Math.min(0.22, (mid - lo) * 0.3);
    const words = [...run(script, 11 + f, -x, lo + (mid - lo) * 0.68, x, lo + (mid - lo) * 0.7, size), ...run(script, 12 + f, -x, lo + (mid - lo) * 0.32, x, lo + (mid - lo) * 0.3, size),
      ...at(glyph(script, 5), 0, (mid + hi) / 2, Math.min(0.5, (hi - mid) * 0.7)), ...run(script, 13 + f, -x, (mid + hi) / 2, -0.38, (mid + hi) / 2 + 0.02, size), ...run(script, 14 + f, 0.38, (mid + hi) / 2 - 0.01, x, (mid + hi) / 2, size)];
    return engrave(words, faceZ(f * 0.25, f), look.glow!);
  }) : [];
  return { geo: wrap([body, ...bands], look), ...(glow.length && { glow: merged(glow) }) };
}

/** A valve: slices that swell toward the middle of its height, their edge drawn thin. */
function valve(look: DoorLook, lw: number, h: number, s: 1 | -1): LeafPart {
  const n = 12;
  const at = (a: number, b: number): [number, number] => (s === 1 ? [a, b] : [-b, -a]);
  const slices = Array.from({ length: n }, (_, i) => {
    const y = (i / n) * h;
    const bulge = Math.sin(((i + 0.5) / n) * Math.PI);
    return slab(...at(0.02, lw - 0.02 * (1 - bulge)), y, y + h / n + 0.02, 0.22 + 0.34 * bulge, vary(i % 2 ? look.tone : look.trim, 0.9 + 0.1 * bulge));
  });
  const vein = look.glow ? [slab(...at(lw - 0.14, lw - 0.06), 0.2, h - 0.2, 0.7, look.glow)] : [];
  return { geo: wrap(slices, look), ...(vein.length && { glow: merged(vein) }) };
}

/** A drape's colours, lifted as every door's are: its cloth and its hem (2026-12-15: the drape itself is cloth, render/curtainCloth.ts, hung by render/doorViews.ts). */
export const drapeColours = (look: DoorLook): { tone: Rgb; trim: Rgb } => {
  const l = lifted(look);
  return { tone: [...l.tone] as Rgb, trim: [...l.trim] as Rgb };
};

/** The frame that stays: posts and a lintel beam (timber or iron), a rod (drapes), none (slabs, valves). */
function frameOf(look: DoorLook, w: number, h: number): THREE.BufferGeometry | null {
  const c = vary(look.kind === 'grille' ? look.trim : look.tone, 0.72);
  if (look.kind === 'plank' || look.kind === 'grille') return wrap([slab(-w / 2 - 0.16, -w / 2 + 0.02, 0, h, 0.34, c), slab(w / 2 - 0.02, w / 2 + 0.16, 0, h, 0.34, c), slab(-w / 2 - 0.16, w / 2 + 0.16, h - 0.22, h, 0.38, c)], look);
  if (look.kind === 'curtain') return wrap([slab(-w / 2 - 0.1, w / 2 + 0.1, h - 0.16, h - 0.04, 0.16, look.trim)], look);
  return null;
}

const TEXTURE: Record<DoorLook['kind'], TextureKind> = { plank: 'wood', grille: 'hewn', slab: 'hewn', membrane: 'flesh', curtain: 'cloth' };

// Keep the painted pattern. Grilles can be timber or iron, planks bronze or lacquered.
const FINISH: Partial<Record<DoorMaterial, WorldMaterialOptions['finish']>> = {
  lacquer: 'polished', timber: 'wood', bronze: 'metal', iron: 'metal',
};

/** The parts of a door of `look`, for a doorway `w` wide and `h` high; made once. */
export function doorParts(given: DoorLook, w: number, h: number): DoorParts {
  const look = lifted(given);
  const key = `${given.kind}${given.tone}${given.trim}${given.glow ?? ''}${w}${h}`;
  let p = cache.get(key);
  if (p) return p;
  const lw = w / 2 - 0.02;
  const build = { plank, grille, slab: null, membrane: valve, curtain: null }[look.kind];
  const [left, right]: [LeafPart, LeafPart] = build ? [build(look, lw, h - 0.03, 1), build(look, lw, h - 0.03, -1)]
    : look.kind === 'curtain' ? [{}, {}]
    : [stone(look, w, h), {}];
  const finish = FINISH[materialOf(given)];
  p = {
    left, right, frame: frameOf(look, w, h),
    solid: createWorldMaterial({ texture: TEXTURE[look.kind], finish, seed: SEED, vertexColors: true, vary: 0.4, vertexSnap: false }), // (2026-12-22: as the wall it hangs in: its posts stand two centimetres off the wall's cut ends, and a snapped face so near an unsnapped one flickers through it)
    shine: createWorldMaterial({ texture: 'cloth', seed: 8, vertexColors: true, emissive: 0.5, wake: 1, vertexSnap: false }), // (2026-12-14: faint from afar, waking and pulsing as the investigator nears: GLYPH_WAKE)
  };
  cache.set(key, p);
  return p;
}

/** A leaf on its hinge, `x` metres along its doorway. (2026-12-28: one that is not there hangs nothing: a mesh of no points still asked for a program of its own, and the first such door stopped the frame.) */
export function hingedLeaf({ solid, shine }: DoorParts, { geo, glow }: LeafPart, x: number): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.x = x;
  if (geo) pivot.add(casting(new THREE.Mesh(geo, solid)));
  if (glow) pivot.add(new THREE.Mesh(glow, shine));
  return pivot;
}
