/**
 * Where the lens can stand for the scene of the thing in the night sky (docs/OUTSIDENESS.md 4.2; data/claimLens.ts): behind the investigator, over one shoulder or the other, with
 * nothing between it and him, and nothing before the part of the sky that it is about: no wall, no roof, no hill, and no tree's crown, which has no solid of its own and is reckoned as
 * broad and as high as it is drawn. Streets are narrow: it is tried from as far off as it likes to stand, and then from nearer. And it comes nowhere near what is a sight of its own: a horror's
 * court, a gate to another land, a place with a light over it (`standsApart`). The best of places (`wide`) has the whole of it in sight, down to where its lower limbs come down behind low roofs
 * or a wood's edge, and nothing close before the lens: between tall houses one sees half of it, and it is half as large (photographed 2027-01-02). Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { CLAIM_LENS } from '../data/claimLens';
import { CLAIM } from '../data/claimScene';
import type { Collider, CollisionWorld } from './colliders';
import { raycast } from './colliders';
import { chunkContent } from './chunks';
import { standingAbout } from './errandSpots';
import { houseHalf } from './houseAddons';
import { inlandWater } from './inlandWater';
import { worldLayout } from './placements';
import { poiSitesOf } from './poiSites';
import type { Prop } from './props';
import { chunkOf, realmAt } from './worldMap';

/** Over which shoulder, and how many metres behind him. `free`: the share of the sky about the point that is open to it. */
export interface ClaimPlace {
  readonly side: 1 | -1;
  readonly back: number;
  readonly free: number;
  /** The whole of it is in sight, down to the land's edge, and nothing stands close before the lens. */
  readonly wide: boolean;
}

const DEG = Math.PI / 180;
const BACKS = [7.2, 6.4, 5.6, 4.9] as const; // metres
const FAR = 100; // metres as far as a wall or a hill is looked for: what stands beyond would have to be higher than any steeple to come before the point
const CROWNS = 55; // ...and a tree
const HEAD = 1.55;
/** What is looked at, in degrees beside the point and up from the ground: the point itself and what would stand just under it; then the sky about it. */
const POINT: readonly (readonly [number, number])[] = [[0, 32], [0, 25], [-5, 29], [5, 29]];
const ABOUT: readonly (readonly [number, number])[] = [[-14, 30], [14, 30], [-9, 41], [9, 41], [0, 52], [-26, 40], [26, 40], [-20, 22], [20, 22]];
/** What is open besides, where the whole of it is to be seen: the sky low over the land, as broad as its lower limbs come down. A tall house to the left or the right of that is a frame. */
const LOW: readonly (readonly [number, number])[] = [[0, 17], [7, 17], [-7, 17], [-14, 17]];
/** And where nothing may stand before the lens, by degrees aside from the middle of its picture and up: a lamp post an arm's length off is a beam across the sky. Metres, and how much broader all is taken for it. */
const CLOSE: readonly (readonly [number, number])[] = [-45, -36, -27, -18, -9, 0, 9, 18, 27, 36, 45].flatMap((aside) => [[aside, 5], [aside, 32]] as const);
const CLEAR = { far: 4.2, pad: 0.25 } as const;
/** How much of the sky about it has to be open; and how far the ground under the lens may lie above or below his. */
const OPEN = 0.66;
const STEP = { over: 0.55, under: 1.1 } as const;
/** How many metres he has to be from a court's wall, a gate, and a place with a light of its own (data/pois.ts `fx`); and the lens from the fog that stands in a court's gate. */
const APART = { court: 24, gate: 26, light: 48, fog: 6 } as const;

/** Whether nothing stands about him that is a sight of its own, and whose light would be in the picture. */
export function standsApart(him: XZ): boolean {
  const { arenas, gates } = worldLayout();
  const near = (p: XZ, metres: number): boolean => Math.abs(p.x - him.x) < metres && Math.abs(p.z - him.z) < metres && Math.hypot(p.x - him.x, p.z - him.z) < metres;
  if (gates.some((p) => near(p, APART.gate))) return false;
  if (arenas.some((a) => near(a, 200) && (a.house?.gap(him) ?? Math.hypot(a.x - him.x, a.z - him.z) - a.radius) < APART.court)) return false;
  return !poiSitesOf(realmAt(him.x, him.z)?.id ?? '').some((p) => p.def.fx && near(p, APART.light));
}

/** The lens' own place for him at `him`: `back` metres behind him as he faces the point, turned past it by `turn`, `side` metres aside and `up` metres over the ground, which is not let sink far under his own. */
export function claimEye(ground: (x: number, z: number) => number, him: XZ, back: number, side: number, up: number, turn: number): V3 {
  const yaw = CLAIM.bearing + turn;
  const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
  const [x, z] = [him.x - dx * back - dz * side, him.z - dz * back + dx * side];
  return { x, y: Math.max(ground(x, z), ground(him.x, him.z) - 0.5) + up, z };
}

const along = (from: V3, aside: number, up: number, far: number): V3 => {
  const [yaw, flat] = [CLAIM.bearing + aside * DEG, Math.cos(up * DEG) * far];
  return { x: from.x + Math.sin(yaw) * flat, y: from.y + Math.sin(up * DEG) * far, z: from.z + Math.cos(yaw) * flat };
};

/**
 * What is drawn over a house's solid, which ends under its ridge (render/houseShape.ts): the roof, as steep as its kind is ever built, and the chimneys at its gables, each reckoned far
 * broader than it is. A light that hangs a hand's breadth over a chimney comes out of that chimney, and what is in the sky over a town is in nobody's house (seen so on the campus, 2027-01-02).
 */
function roofOf(p: Prop): Collider[] {
  if (p.kind !== 'house' || p.style === 'stone') return []; // (a stone one is flat, and its solid is as high as it is)
  const [wide, deep] = houseHalf(p);
  const eaves = p.y + 0.4 + (p.style === 'hovel' ? Math.min(p.h, 3.4) : p.style === 'brick' ? p.h + 1.5 : p.h);
  const ridge = eaves + deep * (p.style === 'brick' ? 1.15 : p.style === 'hovel' ? 0.6 : 0.95) * 1.23;
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const stack = (along: number): Collider => ({ kind: 'cylinder', x: p.x + along * c - deep * 0.2 * s, z: p.z - along * s - deep * 0.2 * c, radius: 1.6, y0: p.y, y1: ridge + 1.9 });
  return [{ kind: 'obox', x: p.x, z: p.z, hx: wide, hz: deep * 0.3, yaw: p.yaw, y0: p.y, y1: ridge - 0.3 }, stack(wide * 0.7), stack(-wide * 0.7)];
}

/** The crowns of the trees within sight of a place, the roofs, and what else is drawn and has no solid. */
function crownsAbout(him: XZ): readonly Collider[] {
  const mid = { x: him.x + Math.sin(CLAIM.bearing) * CROWNS * 0.5, z: him.z + Math.cos(CLAIM.bearing) * CROWNS * 0.5 };
  const reach = CROWNS * 0.5 + 9;
  const props: Prop[] = [];
  for (let cx = chunkOf(mid.x - reach); cx <= chunkOf(mid.x + reach); cx++) for (let cz = chunkOf(mid.z - reach); cz <= chunkOf(mid.z + reach); cz++) props.push(...chunkContent(cx, cz).props);
  return [...standingAbout(props, mid, reach), ...props.filter((p) => Math.hypot(p.x - mid.x, p.z - mid.z) < reach + Math.hypot(p.w, p.d)).flatMap(roofOf)];
}

/** The crowns about him as solids of their own, made when they are first asked for: most places fail on a wall before that. */
const crownsOf = (w: CollisionWorld, him: XZ): (() => CollisionWorld) => {
  let made: CollisionWorld | null = null;
  return () => (made ??= { ...w, colliders: [...crownsAbout(him)], near: undefined, ground: () => -Infinity });
};

/** The places that are tried: from as far off as it likes to stand, over the right shoulder, then the left, and then from nearer. */
const TRIED: readonly (readonly [back: number, side: 1 | -1])[] = BACKS.flatMap((back) => ([1, -1] as const).map((side) => [back, side] as const));

/** One of them, for him: null where the lens cannot stand or does not see the point. */
function tryPlace(w: CollisionWorld, him: XZ, [back, side]: readonly [number, 1 | -1], crowns: () => CollisionWorld): ClaimPlace | null {
  const y = w.ground(him.x, him.z);
  const eye = claimEye(w.ground, him, back, CLAIM_LENS.side * side, CLAIM_LENS.up, CLAIM_LENS.turn * side * DEG);
  const land = w.ground(eye.x, eye.z);
  if (worldLayout().arenas.some((a) => a.house && Math.hypot(a.house.gate.x - eye.x, a.house.gate.z - eye.z) < APART.fog)) return null;
  if (land - y > STEP.over || y - land > STEP.under || (inlandWater(eye.x, eye.z) ?? -Infinity) > land) return null;
  if (raycast(w, { x: him.x, y: y + HEAD, z: him.z }, eye, undefined, 0.35) < 1 || raycast(w, { x: him.x, y: y + 0.6, z: him.z }, eye) < 1) return null; // (a wall behind him, a fence, a cart)
  const sees = ([aside, up]: readonly [number, number]): boolean => raycast(w, eye, along(eye, aside, up, FAR)) >= 1 && raycast(crowns(), eye, along(eye, aside, up, CROWNS)) >= 1;
  if (!sees(POINT[0]!)) return null;
  const [point, about] = [POINT.filter(sees).length / POINT.length, ABOUT.filter(sees).length / ABOUT.length];
  const free = point < 1 ? 0.5 * about * point : about;
  const clear = ([aside, up]: readonly [number, number]): boolean => {
    const to = along(eye, aside + CLAIM_LENS.turn * side, up, CLEAR.far);
    return raycast(w, eye, to, undefined, CLEAR.pad) >= 1 && raycast(crowns(), eye, to) >= 1;
  };
  return { side, back, free, wide: free >= OPEN && LOW.every(sees) && CLOSE.every(clear) };
}

/**
 * Whether he stands apart, and there is most of that sky from one of the places for him at `him`, the `n`th of them: a look at a time, for it is asked while he walks, and all at once would be
 * felt. `wide`: nothing but the best will do.
 */
export function claimOpens(w: CollisionWorld, him: XZ, n: number, wide = false): boolean {
  const at = standsApart(him) ? tryPlace(w, him, TRIED[n % TRIED.length]!, crownsOf(w, him)) : null;
  return at !== null && opens(at) && (!wide || at.wide);
}

/**
 * The place to play it from for him at `him`: one with the whole of it in sight; else the one that has most of that sky; where none has enough, one over roofs and behind boughs, as long as the point itself is seen from it; and
 * where not even that is, straight behind him. `free` says which it is.
 */
export function claimPlace(w: CollisionWorld, him: XZ): ClaimPlace {
  const crowns = crownsOf(w, him);
  const found = TRIED.map((at) => tryPlace(w, him, at, crowns)).filter((p) => p !== null);
  return found.sort((a, b) => Number(b.wide) - Number(a.wide) || Math.min(b.free, OPEN) - Math.min(a.free, OPEN) || b.back - a.back || b.free - a.free || b.side - a.side)[0]
    ?? { side: 1, back: 2.6, free: 0, wide: false };
}

/** Whether a place has enough of the sky to be chosen of itself. */
export const opens = (p: ClaimPlace): boolean => p.free >= OPEN;
