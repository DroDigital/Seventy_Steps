/**
 * Props (spec §3D): what stands on open ground. Scattered ones (dead trees, rocks, pillars,
 * monoliths, graves, ruined walls) and those region plans place in order (pines, crosses, obelisks,
 * houses, field walls, fences, street lamps, fallen logs, fire pits, bushes, stumps, altars, and the
 * realms' landmarks: spires, towers, cones, pyramids, blocks and hanging globes): their
 * sizes and colliders. `w` × `d` are half extents (round props use `w` as their radius), `h` the
 * height. Pure: no Three.js.
 */

import type { Rng } from '../core/rng';
import type { HouseStyle } from '../data/regionFeatures';
import type { Glow } from '../data/arenaSets';
import type { PropKind } from '../data/regions';
import type { LightKind } from '../data/tuning';
import { MODEL_INFO } from '../data/models/index';
import { SCENE_SOLIDS } from '../data/sceneKits';
import { SET_KITS } from '../data/setKits';
import { colliderBounds, type Collider } from './colliders';
import { houseHalf, houseSolids } from './houseAddons';
import { landmarkSolids } from './landmarkSolids';
import { LANTERN_MODELS } from './lanternModels';
import { surface } from './terrain';
import { isPaving, isStair } from './walkOver';
import { SOLIDS_FILL } from '../data/models/solidsFill';

export interface Prop {
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  yaw: number;
  seed: number;
  style?: HouseStyle; // houses: how they are built
  noWing?: boolean; // a house whose wing would shut a yard in: it has none (round 110: sealWings.ts)
  tread?: true; // the stone before its door has a lower one before it, for the land falls away there (houseAddons.ts `TREAD`; only a shut-in's)
  shutIn?: string; // who has shut themselves up in this house (2026-12-27; data/shutIns.ts): its front is theirs (shutInHouse.ts)
  civic?: Civic; // a town's named building (2026-11-28, world/civics.ts): what a house carries besides, or how a steeple stands
  form?: string; // flora: a specific form of the library (render/floraKit.ts), instead of the realm's weighted draw
  tint?: readonly [number, number, number]; // flora: optional bark/foliage colour lean (burned, blasted, wet)
  built?: boolean; // it stands on a floor that was built (a dungeon's): drawn where it is planned, not a hand's breadth in the ground (2026-12-22, world/propDrop.ts)
  laid?: boolean; // it is paving, its face a hand's breadth proud of what it is laid on (world/walkOver.ts): drawn where it is planned too, and over the ground however far off (render/propMeshes.ts)
  ground?: number; // metres off the final terrain surface under it: arenaPlace snaps y to the levelled/sloped ground after pads are laid
  set?: SetLook; // a piece of an arena's set: which, and how it is dressed (round 61)
}

/**
 * What marks a town's named building (2026-11-28): a house is a church's nave (plain, no wing), fronted by a portico of columns, crowned
 * with a cupola or a widow's walk, or a mill with its stack; a steeple stands whole, broken off, with holes for its lost clock dials, or
 * is a round tower of ivied stone.
 */
export type Civic = 'nave' | 'portico' | 'cupola' | 'walk' | 'stack' | 'spire' | 'broken' | 'holed' | 'round';

/** The colours a fire may burn in beside its own: blue, a sick green, violet. */
export type FireHue = 'cold' | 'sickly' | 'violet';

/** A piece of an arena's set (a baked model, data/models, or a built one) placed as a prop: its scale (1: as baked), a colour it leans toward, and how much of its own it keeps (0..1). */
export interface SetLook {
  id: string;
  scale?: number;
  tint?: readonly [number, number, number];
  keep?: number;
  round?: boolean; // its footprint a circle (a standing thing), else a box
  walk?: boolean; // low enough to be walked over: no collider
  hung?: boolean; // hangs on a wall: stands against it
  standsFor?: string; // a still figure in the stead of this creature: left out where that is drawn as its model (data/keepingTime.ts)
  plays?: { readonly of: string; readonly part: 'dancer' | 'light' | 'flute' | 'drum'; readonly n: number }; // it plays its part in this creature's fight, where that is drawn as its model (render/courtPlays.ts)
  wax?: boolean; // a figure of wax: its stone, bone, cloth and wood drawn as wax (round 79)
  glow?: Glow; // a built piece's glow
  lit?: LightKind; // a flame in its lantern housing, or at the top of other pieces
  whole?: true; // nothing breaks it, though its like would break (world/breakables.ts): a jar of lead, a thing its tale needs (2026-12-28)
  boxed?: boolean; // a secret's piece (2026-12-25): the world holds the model's own boxes, so an arch is walked through and a tree is its trunk (`worldColliders`)
  hue?: FireHue; // the colour its fire burns in, where that is not fire's own (render/flameRamp.ts)
  rod?: number; // a lightning rod's mast on its top, this many metres (a keep, a gatehouse: round 67)
  drop?: number; // metres it reaches below its foot (a river's kerb, down to the bed: round 68)
  wallSpan?: WallSpan; // render bounds for neighbouring enclosure sections that share an overlapping collider
  stretch?: readonly [number, number, number]; // times its scale along x, y, z in its own frame (a column made taller, a wall made longer): the boss places, round 71
  flame?: number; // the size of the flame it carries when `lit` (metres across, 0.3 the default; round 87: read as a multiple of the pixel flame's own size, between half and twice, `flameSize` in render/fireSpot.ts)
  dye?: Dye; // the colour of its cloth, metal, bone and glow, where it is not the region's
  paves?: { readonly boss: string; readonly ring: number; readonly square: readonly [number, number] }; // a square of a court's floor (world/courtPaving.ts)
  v?: number; // a built piece's variant (the monuments' pieces: render/workShapes*.ts)
  stuff?: Stuff; // what a monument's wall or roof is built of, where it is not stone
}

/** What a monument's piece may be built of (a prop material of render/propShapes.ts). */
export type Stuff = 'stone' | 'brick' | 'clapboard' | 'shingle' | 'wood' | 'rock' | 'slab' | 'cobble' | 'metal' | 'bone';

/** Bounds along the section's local x. Each end can follow an angled join as local z changes. */
export interface WallSpan {
  min: number;
  max: number;
  minSlope?: number;
  maxSlope?: number;
}

/** What a model's cloth, metal, bone and glowing faces are laid over, where the place has its own (`tint` is the stone's). */
export type Dye = Partial<Record<'cloth' | 'metal' | 'bone' | 'glow' | 'wood', readonly [number, number, number]>>;

const ROUND = new Set<PropKind>(['tree', 'pine', 'rock', 'pillar', 'lamp', 'obelisk', 'cross', 'stump', 'spire', 'tower', 'cone']);
/** Metres two street lamps stand apart at the least (2026-11-27: the trader's lamp was raised 1.8 m from a town's on Benefit Street). */
export const LAMP_APART = 9;

const OPEN = new Set<PropKind>(['bush', 'firepit', 'globe']); // no collider: walked through or over (or under: a globe hangs in the air)

type Size = readonly [w: number, d: number, h: number];

/** A prop of `kind` at (x, z) on the ground, sized from `rng` unless `size` is given. */
export const makeProp = (kind: PropKind, x: number, z: number, rng: Rng, yaw?: number, size?: Size, style?: HouseStyle): Prop => propAt(kind, x, surface(x, z), z, rng, yaw, size, style);

/** A prop of `kind` standing at height `y` (round 13: an arena's dressing is placed while the ground itself is still being laid out). */
export function propAt(kind: PropKind, x: number, y: number, z: number, rng: Rng, yaw?: number, size?: Size, style?: HouseStyle): Prop {
  const r = (lo: number, hi: number): number => lo + (hi - lo) * rng();
  const sizes: Record<PropKind, () => Size> = {
    tree: () => [r(0.25, 0.4), 0, r(5, 9)],
    pine: () => [r(0.22, 0.34), 0, r(7, 12)],
    rock: () => {
      const s = r(0.8, 2.2);
      return [s, 0, s * 0.8];
    },
    pillar: () => [r(0.5, 0.75), 0, r(3, 7)],
    monolith: () => [r(0.5, 0.9), r(0.35, 0.5), r(3, 6)],
    grave: () => [0.35, 0.12, r(0.8, 1.2)],
    cross: () => [0.1, 0, r(1.1, 1.6)],
    obelisk: () => [r(0.3, 0.45), 0, r(2.2, 3.4)],
    ruin: () => [r(1.5, 3.5), 0.35, r(1, 3)],
    house: () => [r(3.5, 5), r(3, 4.5), r(5, 7)],
    wall: () => [r(3, 6), 0.3, r(0.7, 1.1)],
    fence: () => [r(2, 4), 0.05, 1],
    lamp: () => [0.12, 0, 3.4],
    log: () => [r(1.2, 2.2), 0.25, 0.45],
    firepit: () => [0.7, 0.7, 0.3],
    bush: () => [r(0.6, 1.2), 0, r(0.6, 1.1)],
    stump: () => [r(0.3, 0.5), 0, r(0.4, 0.8)],
    altar: () => [1.2, 0.7, 1],
    spire: () => [r(2.2, 3.4), 0, r(16, 28)],
    tower: () => [r(3, 4.6), 0, r(22, 36)],
    cone: () => [r(3, 4.2), 0, r(12, 20)],
    pyramid: () => {
      const s = r(6, 9);
      return [s, s, r(8, 12)];
    },
    block: () => [r(3, 5), r(2.5, 4), r(4, 7)],
    globe: () => [r(1.4, 2.8), 0, r(6, 11)], // w its radius, h how high it hangs
    set: () => [1, 1, 1], // sized by what places it, from the piece's box (world/arenaSet.ts)
    steeple: () => {
      const s = r(2, 2.4);
      return [s, s, r(17, 23)];
    },
  };
  const [w, d, h] = size ?? sizes[kind]();
  const turn = yaw ?? (ROUND.has(kind) ? r(0, Math.PI * 2) : rng() < 0.5 ? 0 : Math.PI / 2);
  return { kind, x, y, z, w, d, h, yaw: turn, seed: Math.floor(rng() * 1e6), ...(style && { style }) };
}

/** A model's scale along its own x, y and z: its uniform scale times its stretch. */
export const scaleOf = (look: SetLook): readonly [number, number, number] => {
  const [k, st] = [look.scale ?? 1, look.stretch ?? [1, 1, 1]];
  return [k * st[0], k * st[1], k * st[2]];
};

/** The prop's colliders: one for most, a set of boxes for a model that has them (a doorway, an arch or a colonnade is boxes about its opening: a body is never walled into a whole building's box), none for what is walked through. */
export function propColliders(p: Prop): Collider[] {
  if (GHOST.has(p)) return []; // laid where its true breadth would close a way: walked through, as it was laid out (2026-12-14)
  if (p.kind === 'cone' || p.kind === 'block') return [...propWalls(p), ...landmarkSolids(p)]; // (2026-12-12: the cone's star fins, the block's fallen slab: landmarkSolids.ts)
  if (p.kind === 'house') return [...propWalls(p), ...houseSolids(p)]; // its walls, and (round 110: houseAddons.ts) the wing, bay and porch posts the renderer draws beyond them
  return propWalls(p);
}

/** The raised pieces of a set that were walked through when the sets were laid out and stand solid now (2026-12-14: walkOver.ts). */
const RAISED = new WeakSet<Prop>();
export const markRaised = (p: Prop): void => void RAISED.add(p);

/** The laid-through pieces whose true breadth the layout would have refused (a doorway, a sign's or gate's place, the fight's circle, the way in): walked through still, so nothing a set lays shuts a way. */
const GHOST = new WeakSet<Prop>();
export const markGhost = (p: Prop): void => void GHOST.add(p);
/** A copy of a piece (moved to a wall) keeps how it was laid out. */
export const carryMarks = (from: Prop, to: Prop): Prop => {
  if (RAISED.has(from)) RAISED.add(to);
  if (GHOST.has(from)) GHOST.add(to);
  return to;
};

/**
 * Whether a piece was walked through when the sets and halls were laid out and is solid now (2026-12-14, asked: every piece as solid as
 * it is drawn): a model baked with no boxes, its boxes read from its faces, or a raised piece in a body's way. Laid out as it was, so
 * that no set loses a piece it stood; the layouts' clearances read it as having no reach (arenaDecor.ts `reach`).
 */
export const laidThrough = (p: Prop): boolean => RAISED.has(p) || (p.kind === 'set' && !!p.set && !p.set.walk && MODEL_INFO[p.set.id]?.solids?.length === 0);

/** A prop's walls: its colliders as they were before round 110 (a house's walls alone, without its wing, bay and porch posts). */
export function propWalls(p: Prop): Collider[] {
  const baked = p.kind === 'set' && p.set && !p.set.walk ? (p.set.boxed && SCENE_SOLIDS[p.set.id]) || MODEL_INFO[p.set.id]?.solids : undefined;
  // (2026-12-14, asked: every piece as solid as it is drawn. A model baked with no boxes of its own was a ghost; its boxes are read from its faces, SOLIDS_FILL, so an arch's legs stop a body and its crown stands over one. A flight or a floor is walked on: none)
  const solids = baked && !baked.length && p.set ? (isStair(p.set.id) || isPaving(p.set.id) ? [] : SOLIDS_FILL[p.set.id] ?? baked) : baked;
  if (solids && !solids.length && baked && !baked.length) return [];
  if (!solids?.length || !p.set) {
    const c = propCollider(p);
    return c ? [c] : [];
  }
  const [sx, sy, sz] = scaleOf(p.set);
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const marks = marksOf(p);
  return solids.map(([cx, cz, hx, hz, y0, y1]) => ({
    kind: 'obox' as const,
    x: p.x + cx * sx * c + cz * sz * s,
    z: p.z - cx * sx * s + cz * sz * c,
    hx: hx * sx,
    hz: hz * sz,
    yaw: p.yaw,
    y0: p.y + (y0 <= 0.001 ? -0.5 : y0 * sy),
    y1: p.y + y1 * sy,
    ...marks,
  }));
}

/** The colliders the world holds for a prop (round 112): a house's walls and its wing, bay and porch posts; any other prop its one collider, as before round 110 (a model's boxes are the planner's: `propColliders`), but a secret's (`boxed`). */
export function worldColliders(p: Prop): Collider[] {
  if (p.kind === 'house' || p.kind === 'cone' || p.kind === 'block' || p.set?.boxed) return standing(p, propColliders(p));
  const c = propCollider(p);
  return c ? standing(p, [c]) : [];
}

/** How broad a thing may be for the light to fall past it, metres from its middle, and how deep for its breadth: what is flatter is a piece of a wall, however short. */
const PASSED = { reach: 3.6, depth: 0.4 } as const;

/** Solids of a prop as the world holds them: each that only stands in its place, as a column, a statue, a tree or a boulder does, and parts it from no other, as a wall or a house does, says so (colliders.ts `stands`). */
export function standing(p: Prop, solids: readonly Collider[]): Collider[] {
  if (p.kind === 'house') return [...solids];
  const passed = (c: Collider): boolean => (c.kind === 'cylinder' ? c.radius <= PASSED.reach : c.kind === 'obox' && Math.hypot(c.hx, c.hz) <= PASSED.reach && Math.min(c.hx, c.hz) >= PASSED.depth * Math.max(c.hx, c.hz));
  return solids.map((c) => (passed(c) ? { ...c, stands: true } : c));
}

/** How far a prop's colliders reach from its centre (0 when it has none): half the box that holds them. */
export function colliderReach(p: Prop): number {
  const cs = propColliders(p);
  if (!cs.length) return 0;
  const bs = cs.map(colliderBounds);
  if (bs.length === 1) return Math.max(bs[0]!.x1 - bs[0]!.x0, bs[0]!.z1 - bs[0]!.z0) / 2;
  return Math.max(...bs.flatMap((b) => [Math.abs(b.x0 - p.x), Math.abs(b.x1 - p.x), Math.abs(b.z0 - p.z), Math.abs(b.z1 - p.z)]));
}

/** `colliderReach`, worked out once for each prop: for a search that asks it of the same ones over and over, none of them being turned or moved meanwhile. */
export function reaches(): (p: Prop) => number {
  const known = new Map<Prop, number>();
  return (p) => {
    let r = known.get(p);
    if (r === undefined) known.set(p, (r = colliderReach(p)));
    return r;
  };
}

// The foot of a built wall can be wider than its shaft. The longitudinal
// overlap at each join is already in p.w and must not extend into a gate.
const WALL_FOOT: Readonly<Record<string, number>> = {
  house_ashlar: 1.1, house_dam: 1.3, house_spill: 1.36, house_cliff: 1.2,
  house_hedge: 1.1, house_slabs: 1.02, house_kerb: 1.22, work_wall: 1.12,
};

/** Knee-high things a mount rolls or steps over (2026-12-23): stumps, fallen logs, small stones, and an arena's or a monument's own small litter. */
const LOW = 0.82;
const isLow = (p: Prop): boolean => p.h <= LOW && (p.kind === 'stump' || p.kind === 'log' || p.kind === 'rock' || (p.kind === 'set' && p.h <= 0.6 && Math.max(p.w, p.d) <= 1.6));

/** What a prop's solids are besides, be they its one collider or its model's boxes (2026-12-25: the boxes went without, and a mount was stopped by a scene's bricks): an open lantern's cage, and what a mount goes over. */
const marksOf = (p: Prop): { lightPass?: true; low?: true } => ({ ...(p.kind === 'set' && p.set && LANTERN_MODELS[p.set.id] && { lightPass: true as const }), ...(isLow(p) && { low: true as const }) });

/** The prop's collider, or null for what is walked through (bushes, fire pits). */
export function propCollider(p: Prop): Collider | null {
  if (OPEN.has(p.kind) || (p.kind === 'set' && (!p.set || p.set.walk))) return null;
  const marks = marksOf(p);
  if (p.kind === 'set' && p.set?.round) {
    const foot = SET_KITS[p.set.id]?.foot; // (2026-12-12: a piece that stands on less than it spreads, a banner's pole, is solid where it stands)
    return { kind: 'cylinder', x: p.x, z: p.z, radius: foot ? foot * (p.set.scale ?? 1) : Math.max(p.w, p.d), y0: p.y - 0.5, y1: p.y + p.h, ...marks };
  }
  if (ROUND.has(p.kind)) {
    const radius = p.kind === 'rock' ? p.w * 0.8 : p.kind === 'lamp' || p.kind === 'cross' ? 0.18 : p.w + 0.05;
    return { kind: 'cylinder', x: p.x, z: p.z, radius, y0: p.y - 0.5, y1: p.y + p.h, ...marks };
  }
  const depth = p.set?.id === 'work_wall' && p.set.v === 1 ? 1.34 : WALL_FOOT[p.set?.id ?? ''] ?? 1;
  const below = Math.max(0.5, p.set?.drop ?? 0);
  const [hx, hz] = p.kind === 'house' ? houseHalf(p) : [p.w, p.d * depth];
  return { kind: 'obox', x: p.x, z: p.z, hx, hz, yaw: p.yaw, y0: p.y - below, y1: p.y + p.h + (p.kind === 'house' ? p.w : 0), ...marks };
}
