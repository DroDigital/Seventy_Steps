/**
 * Chunk props as low-poly primitives (spec §2): every prop's pieces (propShapes.ts, houseMesh.ts)
 * turned and placed, then merged per chunk into one mesh per material (stone, wood, needles and
 * leaves, clapboard, brick, shingles, and the self-lit glow of lamps, fires and lit windows), tinted
 * toward the region's ground and darkened toward it (light baked into the vertices, playtest round
 * 7); the lamps, fires and windows are reported as lights (worldLights.ts; round 87: a fire is a light and its
 * pixel flame, flames.ts, with no cone of embers built for it). Built a few props at a time (a sliced job).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RegionDef } from '../data/regions';
import type { Prop } from '../world/props';
import { housePieces } from './houseMesh';
import { groundShade } from './meshKit';
import { planeOf, type MirrorSpot } from './mirrorMath';
import { mixRgb, type Rgb } from './palette';
import { shadowMesh } from './moonShadow';
import { propPieces, type Piece, type PropMat } from './propShapes';
import { settleOnLand } from './propSettle';
import { surface } from '../world/terrain';
import type { Top } from './chimneys';
import type { LightSpot } from './worldLights';
import { createWorldMaterial, type WorldMaterialOptions } from './worldMaterial';
import { BOUGHS } from '../data/boughTuning';
import { ensureWind, windAttribute, windBytes } from './windKit';
import { FOLIAGE_CASTER } from './foliageShadow';
import { courtPlaysFor } from './courtPlays';
import { seatsItself } from './models/modelSeated';

const STONE: Rgb = [0.86, 0.86, 0.84];
/** The stone of a region's props: the pale stone leaned toward the ground (the arenas' gates are stood in it too, render/gateViews.ts). */
export const regionStone = (region: RegionDef): Rgb => mixRgb(STONE, region.biome.tint, 0.5);
const BUDGET = 8; // prop weight per slice (a house weighs 4)

const OPTIONS: Record<PropMat, WorldMaterialOptions> = {
  stone: { texture: 'stone', seed: 6, vertexColors: true, vary: 0.6 },
  wood: { texture: 'wood', seed: 6, uvScale: [0.5, 0.5], vertexColors: true, vary: 0.4, sway: true },
  trim: { texture: 'wood', seed: 6, uvScale: [0.5, 0.5], vertexColors: true, vary: 0.4 },
  leaf: { texture: 'grass', seed: 9, vertexColors: true, vary: 0.4, sway: true },
  foliage: { texture: 'grass', foliage: true, vertexColors: true, vary: 0.3, sway: true }, // round 125: what grows, cut out of the leaf atlas (render/textureFoliage.ts)
  clapboard: { texture: 'clapboard', seed: 3, vertexColors: true, vary: 0.5 },
  brick: { texture: 'brick', seed: 3, vertexColors: true, vary: 0.5 },
  shingle: { texture: 'shingle', seed: 3, vertexColors: true, vary: 0.5 },
  glow: { texture: 'cloth', emissive: 1, vertexColors: true },
  glass: { texture: 'cloth', emissive: 0.12, vertexColors: true, opacity: 0.14 },
  pane: { texture: 'cloth', emissive: 1, vertexColors: true, panes: true }, // lit windows (round 18)
  rock: { texture: 'rock', seed: 4, vertexColors: true, vary: 0.6 }, // the boss places' models (round 71): what their class bytes are drawn as
  slab: { texture: 'slab', seed: 5, vertexColors: true, vary: 0.5 },
  cobble: { texture: 'cobble', seed: 5, vertexColors: true, vary: 0.5 },
  cloth: { texture: 'cloth', seed: 2, vertexColors: true, vary: 0.3, sway: true },
  metal: { texture: 'cloth', seed: 8, vertexColors: true, vary: 0.2, neutralCloth: true },
  bone: { texture: 'slab', seed: 11, vertexColors: true, vary: 0.35 },
  glassware: { texture: 'cloth', emissive: 0.1, vertexColors: true, opacity: 0.28, surface: 'glass' }, // what is clear, wet, waxen or silvered (round 79; shaders/surfaces.ts)
  liquid: { texture: 'cloth', emissive: 0.4, vertexColors: true, opacity: 0.55, surface: 'liquid' },
  wax: { texture: 'cloth', seed: 12, emissive: 0.1, vertexColors: true, vary: 0.2, surface: 'wax' },
  mirror: { texture: 'cloth', seed: 3, vertexColors: true, surface: 'mirror' },
};
const materials = new Map<PropMat, THREE.ShaderMaterial>();
/** What bends in the wind (round 34): the trees and bushes, from nothing at their feet to the most at the tops; the rest of a swaying material's vertices stand still. */
const BENDS: ReadonlySet<string> = new Set(['tree', 'pine', 'bush']);
/** What the wind moves (round 125: each given its own wind, render/windKit.ts). */
const SWAYS: ReadonlySet<PropMat> = new Set(['leaf', 'foliage', 'wood', 'cloth']);
const BEND = 0.03; // metres of lean at the top of a prop at a gust's height, per metre it stands

/** A dead tree whose boughs can move with no wind (data/boughTuning.ts): each point's height up it in `aWind.w`, the tree's own time in `aWind.x`; the wind's own terms stay nought. */
function markBoughs(geo: THREE.BufferGeometry, seed: number): void {
  const at = geo.getAttribute('position');
  let [low, high] = [Infinity, -Infinity];
  for (let i = 0; i < at.count; i++) [low, high] = [Math.min(low, at.getY(i)), Math.max(high, at.getY(i))];
  const bytes = new Uint8Array(at.count * 4);
  for (let i = 0; i < at.count; i++) {
    const up = Math.max(0, ((at.getY(i) - low) / Math.max(high - low, 0.5) - BOUGHS.from) / (1 - BOUGHS.from));
    bytes.set(windBytes(seed * 0.618034, 0, 0, up), i * 4);
  }
  geo.setAttribute('aWind', windAttribute(bytes));
}

function addSway(geo: THREE.BufferGeometry, p: Prop): void {
  ensureWind(geo);
  if (p.set && BOUGHS.models.includes(p.set.id)) markBoughs(geo, p.seed);
  if (geo.getAttribute('aSway')) return; // a model's own (a cloth blown from where it hangs), or a library plant's (render/floraKit.ts)
  const at = geo.getAttribute('position');
  const sway = new Float32Array(at.count);
  if (BENDS.has(p.kind)) {
    const [foot, h] = [p.y - 0.15, Math.max(p.h, 1)];
    for (let i = 0; i < at.count; i++) sway[i] = BEND * h * Math.pow(Math.min(1, Math.max(0, (at.getY(i) - foot) / h)), 2);
  }
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
}

/** What casts the moon's shadow (round 34): the bodies of things, not their lights, windows and trim. */
const CASTS: ReadonlySet<PropMat> = new Set(['stone', 'wood', 'leaf', 'clapboard', 'brick', 'shingle', 'rock', 'slab', 'cobble', 'metal', 'bone', 'wax']);
/** What is not darkened toward the ground (light is not baked into it): lamps, lit windows, and what is clear or silvered. */
const UNSHADED: ReadonlySet<PropMat> = new Set(['glow', 'pane', 'mirror', 'glassware', 'liquid']);
/** What stands 4 to 10 cm off a wall (frames, glass, doors) is drawn nearer than it is by a pixel's slope of depth: the PS1's snapping moves a face's depth by up to that on a wall seen aslant, and the wall showed through it (round 21). */
const RELIEF: ReadonlySet<PropMat> = new Set(['trim', 'pane']);
export const propMaterial = (m: PropMat): THREE.ShaderMaterial => {
  let mat = materials.get(m);
  if (!mat) {
    materials.set(m, (mat = createWorldMaterial({ ...OPTIONS[m], nearFade: true }))); // (glass, liquid, mirrors and lights are left whole by createWorldMaterial)
    if (RELIEF.has(m)) Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  }
  return mat;
};

/** A piece's geometry darkened toward the ground, turned as its prop is and set down where it stands. */
function placed(geo: THREE.BufferGeometry, piece: Piece, p: Prop): THREE.BufferGeometry {
  if (!UNSHADED.has(piece.mat)) groundShade(geo, p.kind === 'house' ? 0.62 : 0.55, p.kind === 'house' ? 2.2 : 1.6); // darker toward the ground
  return geo.rotateY(p.yaw).translate(p.x, p.y - 0.15, p.z);
}

/** One prop's pieces on their own, about its foot, for what moves it (render/courtPlays.ts). */
export function standingPieces(p: Prop, region: RegionDef): { geo: THREE.BufferGeometry; material: THREE.ShaderMaterial }[] {
  const pieces = propPieces(p, regionStone(region), region.id);
  const put = pieces.map((piece) => piece.geo && placed(piece.geo, piece, p));
  settleOnLand(put, p, surface);
  return pieces.flatMap((piece, k) => {
    const geo = put[k];
    if (!geo) return [];
    if (SWAYS.has(piece.mat)) addSway(geo, p);
    return [{ geo: geo.translate(-p.x, 0.15 - p.y, -p.z), material: propMaterial(piece.mat) }];
  });
}

/** Builds the chunk's props; `done` receives one mesh per material used, and the lights among them. */
export function* propJob(props: readonly Prop[], region: RegionDef, done: (meshes: THREE.Mesh[], lights: LightSpot[], chimneys: Top[]) => void, cover?: Partial<Record<PropMat, THREE.BufferGeometry>>): Generator<void, void> {
  const c = regionStone(region);
  const groups = new Map<PropMat, THREE.BufferGeometry[]>();
  for (const [m, geo] of Object.entries(cover ?? {}) as [PropMat, THREE.BufferGeometry][]) {
    if (SWAYS.has(m)) ensureWind(geo);
    groups.set(m, [geo]);
  }
  const lights: LightSpot[] = [];
  const mirrors: MirrorSpot[] = []; // where the glass of a mirror stands, for the one that is drawn (mirrorView.ts; round 79)
  const chimneys: Top[] = []; // where smoke goes up
  const casters: THREE.BufferGeometry[] = []; // the bodies of the props, for the moon's shadow
  let spent = 0;
  for (const p of props) {
    if (p.set?.standsFor && seatsItself(p.set.standsFor)) continue; // (the creature it stands for sits there itself: render/models/modelSeated.ts)
    if (!__DEMO__ && p.set?.plays && courtPlaysFor(p.set.plays.of)) continue; // (it is moved as it plays: render/courtPlays.ts)
    const [s, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const pieces = p.kind === 'house' ? housePieces(p, c, region.id) : propPieces(p, c, region.id); // in the realm's own forms (round 111)
    const put = pieces.map((piece) => piece.geo && placed(piece.geo, piece, p));
    settleOnLand(put, p, surface); // on a slope, its foot carried down to the land (round 116)
    for (const [k, piece] of pieces.entries()) {
      const geo = put[k];
      if (geo) {
        if (SWAYS.has(piece.mat)) addSway(geo, p);
        if (piece.mat === 'mirror') {
          const spot = planeOf(geo);
          if (spot) mirrors.push(spot);
        }
        groups.get(piece.mat)?.push(geo) ?? groups.set(piece.mat, [geo]);
        if (CASTS.has(piece.mat)) casters.push(geo);
      }
      for (const [x, y, z] of piece.smoke ?? []) chimneys.push({ x: p.x + x * cs + z * s, y: p.y - 0.15 + y, z: p.z - x * s + z * cs }); // turned as the piece was, then placed
      if (!piece.light) continue;
      if (piece.at) {
        const place = ([x, y, z]: readonly [number, number, number]): { x: number; y: number; z: number } => ({ x: p.x + x * cs + z * s, y: p.y - 0.15 + y, z: p.z - x * s + z * cs }); // turned as the piece was (rotateY), then placed
        lights.push({ ...place(piece.at), kind: piece.light, glass: piece.glass && place(piece.glass), pane: piece.pane, halo: piece.halo, haloGain: piece.haloGain, flame: piece.flame, seat: piece.seat });
      } else if (geo) {
        geo.computeBoundingBox();
        const m = geo.boundingBox!.getCenter(new THREE.Vector3());
        lights.push({ x: m.x, y: m.y, z: m.z, kind: piece.light, flame: piece.flame, seat: piece.seat });
      }
    }
    spent += p.kind === 'house' ? 4 : 1;
    if (spent >= BUDGET) {
      spent = 0;
      yield;
    }
  }
  const meshes: THREE.Mesh[] = [];
  for (const [m, geos] of groups) {
    for (const g of geos) if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); // merging needs all indexed or none
    const mesh = new THREE.Mesh(mergeGeometries(geos), propMaterial(m));
    if (m === 'foliage') mesh.layers.enable(FOLIAGE_CASTER); // round 125: its leaves cast, cut out and blown (render/foliageShadow.ts)
    if (m === 'mirror' && mirrors.length) mesh.userData.mirrors = mirrors;
    if (m === 'liquid' || m === 'glassware') mesh.renderOrder = m === 'liquid' ? 1 : 2; // the glass over what it holds
    meshes.push(mesh);
    yield;
  }
  const shadow = shadowMesh(casters);
  if (shadow) meshes.push(shadow);
  done(meshes, lights, chimneys);
}
