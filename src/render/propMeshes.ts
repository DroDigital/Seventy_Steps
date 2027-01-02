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
import { isWallModel, MODEL_INFO } from '../data/models/index';
import { layTrue } from './trueUv';
import { localStone, type LocalStone } from './localStone';
import { PATTERN_SHIFT, type TextureKind } from './textures';
import type { RegionDef } from '../data/regions';
import { propDrop } from '../world/propDrop';
import { inCollider, sameCollider } from '../world/colliders';
import { propCollider, propColliders, type Prop } from '../world/props';
import { housePieces } from './houseMesh';
import { groundShade } from './meshKit';
import { planeOf, type MirrorSpot } from './mirrorMath';
import { mixRgb, type Rgb } from './palette';
import { BURNS_THROUGH } from '../data/fxTuning';
import { ownNumber } from './casterScene';
import { footMesh, footOf, thinned } from './glassGround';
import { casting, shadowMesh } from './moonShadow';
import { propPieces, type Piece, type PropMat } from './propShapes';
import { settleOnLand } from './propSettle';
import { surface } from '../world/terrain';
import { mossOf } from '../data/coats';
import { ROCK } from '../data/propLooks';
import type { Top } from './chimneys';
import { burnsAt } from './fireSeat';
import type { LightSpot } from './worldLights';
import { CLEAR_GLASS, createWorldMaterial, type WorldMaterialOptions } from './worldMaterial';
import { BOUGHS } from '../data/boughTuning';
import { ensureWind, windAttribute, windBytes } from './windKit';
import { carried, carryMove, isMoving } from './motion';
import { pavingOf } from './floors/lay';
import { FOLIAGE_CASTER } from './foliageShadow';
import { courtPlaysFor } from './courtPlays';
import { lifeShown } from './models/lifeLoad';
import { seatsItself } from './models/modelSeated';
import { ALL_ALIVE } from '../world/sceneLives';
import { breakablesOf } from '../world/breakables';
import { markThings } from './breaks/drawnThings';

const STONE: Rgb = [0.86, 0.86, 0.84];
/** The stone of a region's props: the pale stone leaned toward the ground (the arenas' gates are stood in it too, render/gateViews.ts). */
export const regionStone = (region: RegionDef): Rgb => mixRgb(STONE, region.biome.tint, 0.5);
/** What a prop's piece is drawn with (2026-12-23): its own material, or, for stone, what the stone of its place is (render/localStone.ts): `hewn` where it is one stone and not a wall of them. */
export type Mat = PropMat | TextureKind;
const optionsOf = (m: Mat): WorldMaterialOptions => (m in OPTIONS ? OPTIONS[m as PropMat] : { texture: m as TextureKind, seed: 6, vertexColors: true, vary: 0.6, patternOffset: PATTERN_SHIFT[m as TextureKind] });
/** The props whose stone is a building's: laid in courses. */
const COURSED: ReadonlySet<Prop['kind']> = new Set(['house', 'steeple', 'spire', 'tower']);
/** The walls of the houses that are not laid in courses (render/setShapesHouse.ts). */
const HOUSE_STONE: Readonly<Record<string, TextureKind>> = { house_cliff: 'rock', house_slabs: 'cyclops', house_crystal: 'obsidian' };
const WALL_FACE = 2; // metres: a set piece of stone with a face larger than this each way is a wall
/** What stone a piece is of. A field wall's, a ruin's and a pillar's stones are each built (render/fieldForms.ts, ruinForms.ts, stoneForms.ts), and so is a statue: a course of blocks painted over one of them said it was a wall. */
function matOf(piece: Piece, p: Prop, local: LocalStone): Mat {
  const broad = piece.geo && BUILT.has(piece.mat) ? layTrue(piece.geo, WOODEN.has(piece.mat) ? WOOD_SEED : undefined) : 0; // (and its texture laid at its true size: render/trueUv.ts)
  if (piece.mat !== 'stone' || COURSED.has(p.kind)) return piece.mat;
  if (p.kind !== 'set') return local.block;
  const id = p.set?.id ?? '';
  if (p.set?.paves) return pavingOf(p.set.paves.boss);
  if (HOUSE_STONE[id]) return HOUSE_STONE[id];
  if (id.startsWith('house_') || isWallModel(id)) return local.wall;
  return !(id in MODEL_INFO) && broad > WALL_FACE ? local.wall : local.block;
}
/** What takes its texture at its true size. */
const BUILT: ReadonlySet<Mat> = new Set<Mat>(['stone', 'dressing', 'wood', 'trim', 'clapboard', 'brick', 'shingle', 'rock', 'slab', 'cobble', 'bone']);
const WOODEN: ReadonlySet<Mat> = new Set<Mat>(['wood', 'trim']);
const BUDGET = 8; // prop weight per slice (a house weighs 4)
const HEAD_UNDER = 1.5; // metres: how far under a fire the head of the thing it burns on may lie (a tower's, under its brazier)

const WOOD_SEED = 6;
const OPTIONS: Record<PropMat, WorldMaterialOptions> = {
  stone: { texture: 'stone', seed: 6, vertexColors: true, vary: 0.6, patternOffset: PATTERN_SHIFT.stone },
  wood: { texture: 'wood', seed: WOOD_SEED, vertexColors: true, vary: 0.4, patternOffset: PATTERN_SHIFT.wood },
  bark: { texture: 'bark', seed: 6, uvScale: [4 / 3, 4 / 3], vertexColors: true, vary: 0.4, sway: true }, // 2026-12-22: what grows, or did (render/textureBark.ts: a repeat of it is a metre and a half); the wood above is sawn, and bends in no wind
  trim: { texture: 'wood', seed: WOOD_SEED, vertexColors: true, vary: 0.4, proud: 0.009 }, // (a casing stands as little as a centimetre out of its wall)
  door: { texture: 'joinery', seed: 1, vertexColors: true, vary: 0.25 }, // 2026-12-31: a house's door, laid at its true size where it is made (render/houseDoor.ts)
  dressing: { texture: 'hewn', seed: 6, vertexColors: true, vary: 0.6, proud: 0.024 }, // 2026-12-12: dressed stone a few centimetres proud of a wall (a quoin 4.5, one course on another 2.5), drawn nearer than it is as the trim is
  leaf: { texture: 'grass', seed: 9, vertexColors: true, vary: 0.4, sway: true },
  foliage: { texture: 'grass', foliage: true, vertexColors: true, vary: 0.3, sway: true }, // round 125: what grows, cut out of the leaf atlas (render/textureFoliage.ts)
  clapboard: { texture: 'clapboard', seed: 3, vertexColors: true, vary: 0.5, patternOffset: PATTERN_SHIFT.clapboard },
  brick: { texture: 'brick', seed: 3, vertexColors: true, vary: 0.5, patternOffset: PATTERN_SHIFT.brick },
  shingle: { texture: 'shingle', seed: 3, vertexColors: true, vary: 0.5, patternOffset: PATTERN_SHIFT.shingle },
  glow: { texture: 'cloth', emissive: 1, vertexColors: true },
  rune: { texture: 'hewn', seed: 5, emissive: 0.55, vertexColors: true, wake: 1 }, // 2026-12-14: what is cut in a court's stone and wakes as the investigator nears (render/inscribe.ts, GLYPH_WAKE)
  glass: { texture: 'cloth', emissive: 0.12, vertexColors: true, opacity: 0.14 },
  pane: { texture: 'cloth', emissive: 1, vertexColors: true, panes: true }, // lit windows (round 18)
  rock: { texture: 'rock', seed: 4, vertexColors: true, vary: 0.6 }, // the boss places' models (round 71): what their class bytes are drawn as
  slab: { texture: 'slab', seed: 5, vertexColors: true, vary: 0.5, patternOffset: PATTERN_SHIFT.slab },
  cobble: { texture: 'cobble', seed: 5, vertexColors: true, vary: 0.5 },
  cloth: { texture: 'cloth', seed: 2, vertexColors: true, vary: 0.3, sway: true },
  metal: { texture: 'cloth', finish: 'metal', seed: 8, vertexColors: true, vary: 0.2, neutralCloth: true },
  bone: { texture: 'bone', seed: 11, vertexColors: true, vary: 0.35 },
  glassware: { ...CLEAR_GLASS, vertexColors: true }, // what is clear, wet, waxen or silvered (round 79; shaders/surfaces.ts)
  liquid: { texture: 'cloth', emissive: 0.4, vertexColors: true, opacity: 0.55, surface: 'liquid' },
  wax: { texture: 'cloth', seed: 12, emissive: 0.1, vertexColors: true, vary: 0.2, surface: 'wax' },
  mirror: { texture: 'cloth', seed: 3, vertexColors: true, surface: 'mirror' },
  film: { texture: 'cloth', seed: 7, vertexColors: true, vary: 0.1, surface: 'film' }, // 2027-01-02: a globe of black glass with an oil's film on it (render/outerForms.ts)
};
const materials = new Map<Mat, THREE.ShaderMaterial>();
const wallMaterials = new Map<Mat, THREE.ShaderMaterial>();
const laidMaterials = new Map<Mat, THREE.ShaderMaterial>(); // 2026-12-22: paving, four centimetres proud of the ground: still, and before the ground however far off
const movingMaterials = new Map<Mat, THREE.ShaderMaterial>(); // 2026-12-12: what turns, swings or bobs of itself (render/motion.ts)
/** What bends in the wind (round 34): the trees and bushes, from nothing at their feet to the most at the tops; the rest of a swaying material's vertices stand still. */
const BENDS: ReadonlySet<string> = new Set(['tree', 'pine', 'bush']);
/** What the wind moves (round 125: each given its own wind, render/windKit.ts). */
const SWAYS: ReadonlySet<Mat> = new Set<Mat>(['leaf', 'foliage', 'bark', 'cloth']);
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
    const [foot, h] = [p.y - propDrop(p), Math.max(p.h, 1)];
    for (let i = 0; i < at.count; i++) sway[i] = BEND * h * Math.pow(Math.min(1, Math.max(0, (at.getY(i) - foot) / h)), 2);
  }
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
}

/** What casts shadows (round 34: the moon's; 2026-12-27: the lantern's and the lamps' too): the bodies of things, not their lights, their windows or their glass (nor, till 2026-12-27, their cloth and trim: a tent threw no shadow, a sheeted body none). */
const CASTS: ReadonlySet<Mat> = new Set(['stone', 'dressing', 'wood', 'trim', 'door', 'bark', 'leaf', 'clapboard', 'brick', 'shingle', 'rock', 'slab', 'cobble', 'cloth', 'metal', 'bone', 'wax', 'mirror', 'film']);
/** What is clear: it stops some of a light, and has a dark of its own under its foot (render/glassGround.ts). */
const CLEAR: ReadonlySet<Mat> = new Set(['glassware', 'liquid']);
/** What is not darkened toward the ground (light is not baked into it): lamps, lit windows, and what is clear or silvered. */
const UNSHADED: ReadonlySet<Mat> = new Set(['glow', 'rune', 'pane', 'mirror', 'glassware', 'liquid']);
/** What takes the green of damp at its foot (2026-12-12: moss and grime where a wall meets the ground), and what its colour is multiplied by there. */
const MOSSY: ReadonlySet<Mat> = new Set(['stone', 'dressing', 'brick', 'clapboard', 'wood', 'bark', 'rock', 'slab', 'cobble']);
const footDamp = (region: string): Rgb => mixRgb([1, 1, 1], mossOf(region), 0.5); // (2027-01-02: half the way to what grows there on wet stone, data/coats.ts MOSS, and not one green for all)
/** Keep window frames, panes and a door in its case in front at depth ties. Snapped props also need a slope adjustment. */
const RELIEF: ReadonlySet<Mat> = new Set(['trim', 'pane', 'dressing', 'door']);
const LAID_PROUD = 0.03; // metres the joints of paving may be sunk: less than it stands out of the ground, which would show through them (render/displaceField.ts)
export const propMaterial = (m: Mat, wall = false, move = false, laid = false): THREE.ShaderMaterial => {
  const cache = move ? movingMaterials : laid ? laidMaterials : wall ? wallMaterials : materials;
  let mat = cache.get(m);
  if (!mat) {
    mat = createWorldMaterial({ ...optionsOf(m), nearFade: !wall && !laid, vertexSnap: !wall && !laid, ...(laid && { proud: LAID_PROUD, stones: true }), ...(move && { sway: false, move: true }) });
    cache.set(m, mat);
    if (RELIEF.has(m) || laid) Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: wall ? 0 : -1, polygonOffsetUnits: -4 });
  }
  return mat;
};

/** A piece's geometry darkened toward the ground, turned as its prop is and set down where it stands. */
function placed(geo: THREE.BufferGeometry, piece: Piece, p: Prop, region: string): THREE.BufferGeometry {
  const [low, reach] = p.kind === 'house' ? [0.62, 2.2] : p.kind === 'rock' ? [ROCK.foot.low, Math.min(1.6, ROCK.foot.reach * p.h)] : [0.55, 1.6];
  if (!UNSHADED.has(piece.mat) && !p.set?.paves) groundShade(geo, low, reach, MOSSY.has(piece.mat) ? footDamp(region) : undefined); // darker toward the ground, and green with damp where stone and timber stand in it (2026-12-12)
  return geo.rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z);
}

/** One prop's pieces on their own, about its foot, for what moves it (render/courtPlays.ts). */
export function standingPieces(p: Prop, region: RegionDef): { geo: THREE.BufferGeometry; material: THREE.ShaderMaterial; casts: boolean }[] {
  const pieces = propPieces(p, regionStone(region), region.id);
  const local = localStone(region.id, p.x, p.z);
  const mats = pieces.map((piece) => matOf(piece, p, local)); // (its textures laid at their true size and in the stone of its place, as `propJob` has them)
  const put = pieces.map((piece) => piece.geo && placed(piece.geo, piece, p, region.id));
  settleOnLand(put, p, surface);
  return pieces.flatMap((piece, k) => {
    const geo = put[k];
    if (!geo) return [];
    if (SWAYS.has(piece.mat)) addSway(geo, p);
    return [{ geo: geo.translate(-p.x, propDrop(p) - p.y, -p.z), material: propMaterial(mats[k]), casts: CASTS.has(piece.mat) }];
  });
}

/** Builds the chunk's props; `done` receives one mesh per material used, and the lights among them. */
export function* propJob(props: readonly Prop[], region: RegionDef, done: (meshes: THREE.Mesh[], lights: LightSpot[], chimneys: Top[]) => void, cover?: Partial<Record<Mat, THREE.BufferGeometry>>): Generator<void, void> {
  const c = regionStone(region);
  const groups = new Map<Mat, THREE.BufferGeometry[]>();
  const walls = new Map<Mat, THREE.BufferGeometry[]>();
  const laid = new Map<Mat, THREE.BufferGeometry[]>(); // the paving
  const movers = new Map<Mat, THREE.BufferGeometry[]>(); // what moves of itself, each material's in a mesh of its own (render/motion.ts)
  for (const [m, geo] of Object.entries(cover ?? {}) as [Mat, THREE.BufferGeometry][]) {
    if (SWAYS.has(m)) ensureWind(geo);
    groups.set(m, [geo]);
  }
  const lights: LightSpot[] = [];
  const mirrors: MirrorSpot[] = []; // where the glass of a mirror stands, for the one that is drawn (mirrorView.ts; round 79)
  const chimneys: Top[] = []; // where smoke goes up
  const casters: THREE.BufferGeometry[] = []; // the bodies of the props, for the shadows of the moon and of every flame
  const own = new Map<THREE.BufferGeometry, number>(); // and which of them, and of what moves, a flame burns within (render/casterScene.ts)
  const feet: THREE.BufferGeometry[] = []; // the dark under what is clear
  const breaks = new Map(breakablesOf(props, region.id).map((b) => [b.prop!, b.key])); // 2026-12-28: what can be broken (docs/IMPACT.md §5)...
  const thingOf = new Map<THREE.BufferGeometry, string>(); // ...and whose each piece of it is, that its faces are found again in what they are merged in
  let spent = 0;
  for (const p of props) {
    if (p.set?.standsFor && seatsItself(p.set.standsFor)) continue; // (the creature it stands for sits there itself: render/models/modelSeated.ts)
    if (!__DEMO__ && p.set?.plays && courtPlaysFor(p.set.plays.of)) continue; // (it is moved as it plays: render/courtPlays.ts)
    const [s, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const id = p.set?.id;
    if (id && id in ALL_ALIVE && lifeShown(ALL_ALIVE[id])) continue; // (the cat, or the row of birds, lives there itself: render/fauna.ts)
    const wall = p.kind === 'house' || p.kind === 'wall' || p.kind === 'ruin' || !!id && (id.startsWith('house_') || isWallModel(id));
    const batch = p.laid ? laid : wall ? walls : groups;
    const around = BURNS_THROUGH.has(id ?? p.kind) ? ownNumber() : undefined;
    const pieces = p.kind === 'house' ? housePieces(p, c, region.id) : propPieces(p, c, region.id); // in the realm's own forms (round 111)
    const local = localStone(region.id, p.x, p.z);
    const mats = pieces.map((piece) => matOf(piece, p, local));
    const put = pieces.map((piece) => piece.geo && placed(piece.geo, piece, p, region.id));
    settleOnLand(put, p, surface); // on a slope, its foot carried down to the land (round 116)
    const key = breaks.get(p);
    for (const [k, piece] of pieces.entries()) {
      const geo = put[k];
      if (geo && key) thingOf.set(geo, key);
      if (geo && isMoving(geo)) {
        carryMove(geo, p.yaw, p.x, p.y - propDrop(p), p.z); // its pivot and axis go where `placed` put its points
        movers.get(piece.mat)?.push(geo) ?? movers.set(piece.mat, [geo]);
        if (around) own.set(geo, around);
      } else if (geo) {
        if (SWAYS.has(piece.mat)) addSway(geo, p);
        if (piece.mat === 'mirror') {
          const spot = planeOf(geo);
          if (spot) mirrors.push(spot);
        }
        batch.get(mats[k])?.push(geo) ?? batch.set(mats[k], [geo]);
        const shade = CASTS.has(piece.mat) ? geo : CLEAR.has(piece.mat) ? thinned(geo) : null;
        if (shade) {
          casters.push(shade);
          if (around) own.set(shade, around);
          if (key) thingOf.set(shade, key);
        }
        const foot = piece.mat === 'glassware' ? footOf(geo, p.y - propDrop(p), p.built || p.laid ? null : surface) : null;
        if (foot) {
          feet.push(foot);
          if (key) thingOf.set(foot, key);
        }
      }
      for (const [x, y, z] of piece.smoke ?? []) chimneys.push({ x: p.x + x * cs + z * s, y: p.y - propDrop(p) + y, z: p.z - x * s + z * cs }); // turned as the piece was, then placed
      if (!piece.light) continue;
      if (piece.at) {
        const place = ([x, y, z]: readonly [number, number, number]): { x: number; y: number; z: number } => ({ x: p.x + x * cs + z * s, y: p.y - propDrop(p) + y, z: p.z - x * s + z * cs }); // turned as the piece was (rotateY), then placed
        lights.push({ ...place(piece.at), own: around, kind: piece.light, glass: piece.glass && place(piece.glass), pane: piece.pane, halo: piece.halo, haloGain: piece.haloGain, flame: piece.flame, power: piece.power, wide: piece.wide, seat: piece.seat, burns: piece.burns, bed: piece.bed, wicks: piece.wicks?.map(([x, y, z, k]) => { const q = place([x, y, z]); return [q.x, q.y, q.z, k] as const; }), leans: piece.leans && [piece.leans[0] * cs + piece.leans[2] * s, piece.leans[1], -piece.leans[0] * s + piece.leans[2] * cs], hue: piece.hue ?? p.set?.hue, swings: piece.swings && carried(piece.swings, p.yaw, p.x, p.y - propDrop(p), p.z) });
      } else if (geo) {
        geo.computeBoundingBox();
        const m = geo.boundingBox!.getCenter(new THREE.Vector3());
        lights.push({ x: m.x, y: m.y, z: m.z, own: around, kind: piece.light, flame: piece.flame, seat: piece.seat });
      }
    }
    spent += p.set?.paves ? BUDGET : p.kind === 'house' ? 4 : 1;
    if (spent >= BUDGET) {
      spent = 0;
      yield;
    }
  }
  for (const l of lights) if (burnsAt(l) || l.kind === 'fire' || l.kind === 'torch') { // a fire (a censer's coals too, that show no flame) within the one solid the world holds a thing as is not shut in by it
    for (const p of props) {
      if (Math.max(Math.abs(p.x - l.x), Math.abs(p.z - l.z)) > Math.hypot(p.w, p.d) * 1.5) continue;
      for (const solid of [propCollider(p), ...propColliders(p)]) { // (the open land holds a thing as its one solid, a court as its boxes)
        if (!solid) continue;
        const how = inCollider(solid, l) ? 'held' : inCollider(solid, { ...l, y: l.y - HEAD_UNDER }) ? 'on' : null; // (or on the head of one: a tower's fire)
        if (how && !l[how]?.some((h) => sameCollider(h, solid))) l[how] = [...(l[how] ?? []), solid];
      }
    }
  }
  const meshes: THREE.Mesh[] = [];
  const whose = (g: THREE.BufferGeometry): string | undefined => thingOf.get(g);
  for (const batch of [groups, walls, laid, movers]) {
    for (const [m, geos] of batch) {
      for (const g of geos) if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); // merging needs all indexed or none
      if (batch === movers && geos.some((g) => own.has(g))) for (const g of geos) g.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(own.get(g) ?? 0), 1)); // (a censer swings with its fire in it)
      const mesh = new THREE.Mesh(mergeGeometries(geos), propMaterial(m, batch === walls, batch === movers, batch === laid));
      if (batch === movers) {
        mesh.frustumCulled = false; // (its points are not where its box says)
        if (CASTS.has(m)) casting(mesh); // (and it casts as it moves: render/casterScene.ts)
      }
      if (m === 'foliage') mesh.layers.enable(FOLIAGE_CASTER); // round 125: its leaves cast, cut out and blown (render/foliageShadow.ts)
      if (m === 'mirror' && mirrors.length) mesh.userData.mirrors = mirrors;
      if (m === 'liquid' || m === 'glassware') mesh.renderOrder = m === 'liquid' ? 1 : 2; // the glass over what it holds
      markThings(mesh, m, geos, whose);
      meshes.push(mesh);
      yield;
    }
  }
  const under = footMesh(feet);
  if (under) {
    markThings(under, 'foot', feet, whose);
    meshes.push(under);
  }
  const shadow = shadowMesh(casters, own);
  if (shadow) {
    markThings(shadow, 'shadow', casters, whose);
    meshes.push(shadow);
  }
  done(meshes, lights, chimneys);
}
