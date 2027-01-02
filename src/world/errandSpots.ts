/**
 * Where at a place of interest the thing somebody sends one there for is laid (2026-12-28; data/errands.ts, world/poiPlan.ts): even, bare
 * ground, off a built floor and its stairs, a step from whatever lies about and a few steps from the hoard and from every guard; and of all
 * such ground the piece that is seen from the most sides, and above all from the side one comes from, for whoever is sent for a thing has to
 * find it and not to hunt for it. What stands between is reckoned as it is drawn: walls and monuments by their solids, the land by its height,
 * a tree by its crown, which has no solid, a lamp by its glare, and a guard at his post by his body. The light over the thing
 * (render/errandFigures.ts) hangs at the height that is looked at here. No draw is made and nothing is moved for it. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { colliderBounds, hasLineOfSight, type Collider, type CollisionWorld } from './colliders';
import type { HeightFn } from './heightfield';
import { propColliders, type Prop } from './props';
import { ground } from './terrain';
import { isSoft } from './walkOver';

export const ERRAND_SPOT = {
  tries: 900, // places looked at, spread evenly over the ground from two metres off the middle...
  out: { most: 0.8, least: 11 }, // ...to so much of how far the place reaches, or to these metres at a small one, whose own ground its guards fill...
  looked: 36, // ...and the most open of them, looked at well
  even: { ring: 0.55, rise: 0.15 }, // metres: about a thing the ground differs by no more than this
  boards: 0.65, // metres it keeps from the edge of a built floor and of its steps
  clutter: 1, // and from the edge of what lies about and is stepped over (ribs, bricks, a grave): a small thing beside them is one more of them
  guard: 3, // metres it keeps from where a foe is posted...
  shy: 5, // ...and better so many: a guard is drawn as broad as a door, and goes about his post...
  crowd: 0.14, // ...so that each metre nearer to him counts against a place
  near: 2, // metres it keeps from the hoard, the oils and the keepsake
  heart: 9, // metres of a place's middle a thing may lie at as well as at the middle itself (at a small one, as far as it reaches): it is in the place...
  stray: 0.06, // ...and what each metre further out counts against it: at the rim everything is seen, and is only something dropped on the way...
  sunk: { from: 0.3, each: 0.9 }, // ...and each metre lower than the middle, past so much of one: what is said to lie on a hill lies on it, if at the edge of its top, and not at its foot
  sides: 24, // from how many sides it is looked at...
  way: { half: 0.5, looks: 7, counts: 1 }, // ...and how often again from the way one comes, so many radians to either side of it, and what that counts beside the whole round...
  from: [10, 18] as const, // ...and all of that from so many metres off
  eye: 1.7, // metres over the ground: the investigator's own eyes
  light: 2.4, // how high over a thing the sign of light over it stands (its middle)
  broad: 0.35, // metres to either side of that, which are looked at too: it is broader than the trunk or the post that would hide its middle
  flame: 0.75, // and the flame, which is as much as is seen of the thing itself from there
} as const;
const S = ERRAND_SPOT;

/** A foe at its post, by its body (data/bodies.ts). */
export interface Guard extends XZ {
  radius: number;
  height: number;
}

/** What a place gives to look among. */
export interface ErrandGround {
  props: readonly Prop[];
  posts: readonly Guard[]; // where foes stand
  come: number; // the way the place looks (a yaw), which is to the nearest road: whoever is sent comes up from there
  others: readonly (XZ | null)[]; // the hoard, the oils, the keepsake
  free(p: XZ): boolean; // whether a thing may be set down there at all
}

const apart = (p: XZ, q: XZ, m: number): boolean => Math.hypot(p.x - q.x, p.z - q.z) > m;

/** Whether a point is on a built floor or a flight of steps, or within `m` metres of its edge: neither has a solid, and what is laid on the ground under it is sunk in its boards. */
export const onBoards = (floors: readonly Prop[], p: XZ, m: number = S.boards): boolean =>
  floors.some((f) => {
    const [dx, dz, cos, sin] = [p.x - f.x, p.z - f.z, Math.cos(f.yaw), Math.sin(f.yaw)];
    return Math.abs(dx * cos - dz * sin) < f.w + m && Math.abs(dx * sin + dz * cos) < f.d + m;
  });

export const isFloor = (p: Prop): boolean => p.set?.id === 'work_floor' || p.set?.id === 'work_stair';

/** What lies about on the ground and is stepped over: it has no solid, and is no floor. */
export const isClutter = (p: Prop): boolean => p.kind === 'set' && !isFloor(p) && p.h > 0.1 && Math.abs(p.y - ground(p.x, p.z)) < 0.5 && !propColliders(p).length;

/** How much the ground differs about a point, metres. */
export function riseAbout(p: XZ): number {
  const about = Array.from({ length: 8 }, (_, k) => ground(p.x + Math.sin((k * Math.PI) / 4) * S.even.ring, p.z + Math.cos((k * Math.PI) / 4) * S.even.ring));
  return Math.max(...about) - Math.min(...about);
}

/** A tree's crown, a bush, reeds, a lamp's glare and what spreads from a narrow foot, as the solids they have not: about as broad and as high as they are drawn (render/floraKit.ts, data/setKits.ts). */
function leaves(p: Prop, solids: readonly Collider[]): Collider[] {
  const round = (radius: number, from: number, to: number): Collider => ({ kind: 'cylinder', x: p.x, z: p.z, radius, y0: p.y + p.h * from, y1: p.y + p.h * to });
  if (p.kind === 'tree') return [round(p.h * 0.32, 0.32, 1)];
  if (p.kind === 'pine') return [round(p.h * 0.2, 0.12, 0.6)];
  if (p.kind === 'bush') return [round(p.w, 0, 1.15)];
  if (p.kind === 'lamp') return [round(0.8, 0, 1)]; // (its own light puts out what is behind it)
  if (p.kind !== 'set' || !p.set || p.h < 1) return [];
  const wide = Math.min(p.w, p.d);
  if (isSoft(p.set.id)) return [round(wide * 0.8, 0, 0.85)];
  const [stem] = solids;
  if (solids.length === 1 && stem!.kind === 'cylinder' && wide > 1.5 && wide > stem!.radius * 2.5) return [round(wide * 0.35, 0, 0.15), round(wide * 0.62, 0.15, 1)]; // (a great oak: its roots, and its boughs, which hang to a man's knee)
  return [];
}

const standingAs = (p: Prop): Collider[] => {
  const solids = propColliders(p);
  return [...solids, ...leaves(p, solids)];
};

/** What stands within `reach` metres of a place, to be looked past. */
export function standingAbout(props: readonly Prop[], at: XZ, reach: number): Collider[] {
  return props.flatMap((p) => (Math.hypot(p.x - at.x, p.z - at.z) > reach + Math.hypot(p.w, p.d) ? [] : standingAs(p)));
}

/** A guard as he is drawn: his arms and what he carries stand out as far again as the body that is walked into. */
export const standingGuard = (g: Guard): Collider => {
  const y = ground(g.x, g.z);
  return { kind: 'cylinder', x: g.x, z: g.z, radius: g.radius * 2, y0: y, y1: y + g.height * 1.05 };
};

/** The land within `reach` metres of a place, read once every metre: a line of sight asks its height a dozen times over, and it is asked of thousands. */
function landAbout(at: XZ, reach: number): HeightFn {
  const n = Math.ceil(reach) * 2 + 2;
  const [x0, z0] = [at.x - n / 2, at.z - n / 2];
  const y = new Float64Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) y[i + j * (n + 1)] = ground(x0 + i, z0 + j);
  return (x, z) => {
    const [i, j] = [Math.floor(x - x0), Math.floor(z - z0)];
    if (i < 0 || j < 0 || i >= n || j >= n) return ground(x, z);
    const [u, v] = [x - x0 - i, z - z0 - j];
    const k = i + j * (n + 1);
    return (y[k]! * (1 - u) + y[k + 1]! * u) * (1 - v) + (y[k + n + 1]! * (1 - u) + y[k + n + 2]! * u) * v;
  };
}

/** What may stand in a line of sight at a place: each solid with the box that holds it. */
type Boxed = readonly { c: Collider; b: ReturnType<typeof colliderBounds> }[];
const boxed = (about: readonly Collider[]): Boxed => about.map((c) => ({ c, b: colliderBounds(c) }));

/** All the sides a thing can be looked at from, as bearings; and those of whoever comes up from the bearing `come`. */
const ROUND: readonly number[] = Array.from({ length: S.sides }, (_, k) => (k / S.sides) * Math.PI * 2);
export const comingUp = (come: number): readonly number[] => Array.from({ length: S.way.looks }, (_, k) => come + ((k / (S.way.looks - 1)) * 2 - 1) * S.way.half);

/** The share of `sides` (bearings; all of them, unless they are named) from which the light over a point is seen, and the flame under it, 0 to 1 each. */
export const seenFrom = (p: XZ, about: readonly Collider[], sides: readonly number[] = ROUND): { light: number; flame: number } => seen(p, within(boxed(about), p), ground, sides, S.from);

/** What of it stands near enough to a point to hide it. */
function within(about: Boxed, p: XZ): Collider[] {
  const far = Math.max(...S.from);
  return about.filter(({ b }) => b.x1 > p.x - far && b.x0 < p.x + far && b.z1 > p.z - far && b.z0 < p.z + far).map(({ c }) => c);
}

/** The same among what is already picked out. `glance`: the middle of the light alone is looked for, and the flame is taken to be seen as it is; else the light counts as seen where its whole breadth is. */
function seen(p: XZ, colliders: Collider[], land: HeightFn, sides: readonly number[], from: readonly number[], glance = false): { light: number; flame: number } {
  const world: CollisionWorld = { colliders, off: new Set(), ground: land, contain() {} };
  const y = land(p.x, p.z);
  const share = { light: 0, flame: 0 };
  for (const a of sides) for (const d of from) {
    const eye = { x: p.x + Math.sin(a) * d, y: 0, z: p.z + Math.cos(a) * d };
    eye.y = land(eye.x, eye.z) + S.eye;
    const sees = (h: number, aside = 0): boolean => hasLineOfSight(world, eye, { x: p.x + Math.cos(a) * aside, y: y + h, z: p.z - Math.sin(a) * aside });
    const each = 1 / (sides.length * from.length);
    if (glance ? sees(S.light) : sees(S.light, -S.broad) && sees(S.light, S.broad)) share.light += each;
    if (!glance && sees(S.flame)) share.flame += each;
  }
  return glance ? { ...share, flame: share.light } : share;
}

/** Where at a place, `r` metres about (x, z), the thing sent for lies; null where there is no ground for it. The questions are put in the order of what they cost: whether the ground is free (`g.free`) is by far the dearest, and is asked last, of the best alone. */
export function errandSpot({ x, z, r }: XZ & { r: number }, g: ErrandGround): XZ | null {
  const floors = g.props.filter((p) => isFloor(p) && Math.hypot(p.x - x, p.z - z) < r + 12);
  const clutter = g.props.filter((p) => Math.hypot(p.x - x, p.z - z) < r + 12 && isClutter(p));
  const most = Math.max(S.out.most * r, S.out.least);
  const all = Array.from({ length: S.tries }, (_, k) => {
    const far = Math.sqrt(4 + ((most * most - 4) * (k + 0.5)) / S.tries);
    const a = k * 2.39996 + 5.2; // (the golden angle, by which a sunflower lays its seeds: no two of them in a line)
    return { x: x + Math.cos(a) * far, z: z + Math.sin(a) * far };
  }).filter((p) => !onBoards(floors, p) && !onBoards(clutter, p, S.clutter) && g.others.every((q) => !q || apart(p, q, S.near))).map((p) => ({ p, rise: riseAbout(p) }));
  const lone = all.filter((s) => g.posts.every((q) => apart(s.p, q, S.guard)));
  const reach = most + Math.max(...S.from) + 2;
  const about = boxed([...standingAbout(g.props, { x, z }, reach), ...g.posts.filter((q) => Math.hypot(q.x - x, q.z - z) < reach).map(standingGuard)]);
  const land = landAbout({ x, z }, reach);
  const way = comingUp(g.come);
  const look = (p: XZ, near: Collider[], sides: readonly number[], glance: boolean): { light: number; flame: number } => // (at a glance: from every second side, and one distance only)
    glance ? seen(p, near, land, sides.filter((_, k) => k % 2 === 0), [Math.max(...S.from)], true) : seen(p, near, land, sides, S.from);
  const ranked = (some: readonly XZ[], glance: boolean): XZ[] => some.map((p) => {
    const near = within(about, p);
    const round = look(p, near, ROUND, glance);
    const ahead = look(p, near, way, glance);
    const out = Math.max(0, Math.hypot(p.x - x, p.z - z) - Math.min(S.heart, r));
    const under = Math.max(0, land(x, z) - land(p.x, p.z) - S.sunk.from);
    const close = Math.max(0, S.shy - Math.min(Infinity, ...g.posts.map((q) => Math.hypot(p.x - q.x, p.z - q.z))));
    return { p, w: round.light + 0.5 * round.flame + S.way.counts * (ahead.light + 0.5 * ahead.flame) - S.stray * out - S.sunk.each * under - S.crowd * close };
  }).sort((a, b) => b.w - a.w).map((s) => s.p);
  const among = (some: typeof all): XZ | null => {
    const open: XZ[] = [];
    for (const p of ranked(some.filter((s) => s.rise < S.even.rise).map((s) => s.p), true)) if (open.length < S.looked && g.free(p)) open.push(p); // (all of them at a glance...
    if (open.length) return ranked(open, false)[0]!; // ...and the best of those looked at well)
    return [...some].sort((a, b) => a.rise - b.rise).find((s) => g.free(s.p))?.p ?? null; // (the most even there is)
  };
  return among(lone) ?? among(all);
}
