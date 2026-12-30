/**
 * Where at a place of interest the thing somebody sends one there for is laid (2026-12-28; data/errands.ts, world/poiPlan.ts): even, bare
 * ground, off a built floor's boards, a few steps from the hoard and from every guard, and of all such ground the piece that is seen from the
 * most sides, for whoever is sent for a thing has to find it and not to hunt for it. What stands between is reckoned as it is drawn: walls and
 * monuments by their solids, the land by its height, and a tree by its crown, which has no solid. The light over the thing
 * (render/errandFigures.ts) hangs at the height that is looked at here. No draw is made and nothing is moved for it. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { colliderBounds, hasLineOfSight, type Collider, type CollisionWorld } from './colliders';
import type { HeightFn } from './heightfield';
import { propColliders, type Prop } from './props';
import { ground } from './terrain';
import { isSoft } from './walkOver';

export const ERRAND_SPOT = {
  tries: 400, // places looked at, on a spiral out from the middle...
  looked: 24, // ...and the most open of them, looked at well
  even: { ring: 0.55, rise: 0.15 }, // metres: about a thing the ground differs by no more than this
  boards: 0.8, // metres it keeps from a built floor's edge
  guard: 2, // and from where a foe is posted
  near: 2, // and from the hoard, the oils and the keepsake
  heart: 9, // metres of a place's middle a thing may lie at as well as at the middle itself: it is in the place, and among what is posted there...
  stray: 0.045, // ...and what each metre further out counts against it: at the rim everything is seen, and is only something dropped on the way
  sides: 24, // from how many sides it is looked at...
  from: [10, 18] as const, // ...and from how many metres off
  eye: 1.7, // metres over the ground: the investigator's own eyes
  light: 2.4, // how high over a thing the sign of light over it stands (its middle)
  flame: 0.75, // and the flame, which is as much as is seen of the thing itself from there
} as const;
const S = ERRAND_SPOT;

/** What a place gives to look among. */
export interface ErrandGround {
  props: readonly Prop[];
  posts: readonly XZ[]; // where foes stand
  others: readonly (XZ | null)[]; // the hoard, the oils, the keepsake
  free(p: XZ): boolean; // whether a thing may be set down there at all
}

const apart = (p: XZ, q: XZ, m: number): boolean => Math.hypot(p.x - q.x, p.z - q.z) > m;

/** Whether a point is on a built floor, or within `m` metres of its edge: a floor has no solid, and what is laid on the ground under it is sunk in its boards. */
export const onBoards = (floors: readonly Prop[], p: XZ, m: number = S.boards): boolean =>
  floors.some((f) => {
    const [dx, dz, cos, sin] = [p.x - f.x, p.z - f.z, Math.cos(f.yaw), Math.sin(f.yaw)];
    return Math.abs(dx * cos - dz * sin) < f.w + m && Math.abs(dx * sin + dz * cos) < f.d + m;
  });

export const isFloor = (p: Prop): boolean => p.set?.id === 'work_floor';

/** How much the ground differs about a point, metres. */
export function riseAbout(p: XZ): number {
  const about = Array.from({ length: 8 }, (_, k) => ground(p.x + Math.sin((k * Math.PI) / 4) * S.even.ring, p.z + Math.cos((k * Math.PI) / 4) * S.even.ring));
  return Math.max(...about) - Math.min(...about);
}

/** A tree's crown, a bush, reeds and what spreads from a narrow foot, as the solids they have not: about as broad and as high as they are drawn (render/floraKit.ts, data/setKits.ts). */
function leaves(p: Prop, solids: readonly Collider[]): Collider[] {
  const round = (radius: number, from: number, to: number): Collider => ({ kind: 'cylinder', x: p.x, z: p.z, radius, y0: p.y + p.h * from, y1: p.y + p.h * to });
  if (p.kind === 'tree') return [round(p.h * 0.32, 0.32, 1)];
  if (p.kind === 'pine') return [round(p.h * 0.2, 0.12, 0.6)];
  if (p.kind === 'bush') return [round(p.w, 0, 1.15)];
  if (p.kind !== 'set' || !p.set || p.h < 1) return [];
  const wide = Math.min(p.w, p.d);
  if (isSoft(p.set.id)) return [round(wide * 0.8, 0, 0.85)];
  const [stem] = solids;
  if (solids.length === 1 && stem!.kind === 'cylinder' && wide > 1.5 && wide > stem!.radius * 2.5) return [round(wide * 0.35, 0, 0.5), round(wide * 0.75, 0.5, 1)]; // (a great oak: its roots and its boughs)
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

/** The share of all sides from which the light over a point is seen, and the flame under it, 0 to 1 each; `quick`: from every second side and one distance only. */
export const seenFrom = (p: XZ, about: readonly Collider[], land: HeightFn = ground, quick = false): { light: number; flame: number } => seen(p, boxed(about), land, quick);

function seen(p: XZ, about: Boxed, land: HeightFn, quick: boolean): { light: number; flame: number } {
  const far = Math.max(...S.from);
  const world: CollisionWorld = {
    colliders: about.filter(({ b }) => b.x1 > p.x - far && b.x0 < p.x + far && b.z1 > p.z - far && b.z0 < p.z + far).map(({ c }) => c),
    off: new Set(),
    ground: land,
    contain() {},
  };
  const y = land(p.x, p.z);
  const share = { light: 0, flame: 0 };
  const [sides, from] = quick ? [S.sides / 2, [far]] : [S.sides, S.from];
  for (let k = 0; k < sides; k++) for (const d of from) {
    const a = (k / sides) * Math.PI * 2;
    const eye = { x: p.x + Math.sin(a) * d, y: 0, z: p.z + Math.cos(a) * d };
    eye.y = land(eye.x, eye.z) + S.eye;
    for (const what of ['light', 'flame'] as const) if (hasLineOfSight(world, eye, { x: p.x, y: y + S[what], z: p.z })) share[what] += 1 / (sides * from.length);
  }
  return share;
}

/** Where at a place, `r` metres about (x, z), the thing sent for lies; null where there is no ground for it. The questions are put in the order of what they cost: whether the ground is free (`g.free`) is by far the dearest, and is asked last, of the best alone. */
export function errandSpot({ x, z, r }: XZ & { r: number }, g: ErrandGround): XZ | null {
  const floors = g.props.filter((p) => isFloor(p) && Math.hypot(p.x - x, p.z - z) < r + 12);
  const all = Array.from({ length: S.tries }, (_, k) => {
    const far = 2 + (k % 20) * r * 0.04;
    return { x: x + Math.cos(k * 2.3 + 5.2) * far, z: z + Math.sin(k * 2.3 + 5.2) * far };
  }).filter((p) => !onBoards(floors, p) && g.others.every((q) => !q || apart(p, q, S.near))).map((p) => ({ p, rise: riseAbout(p) }));
  const lone = all.filter((s) => g.posts.every((q) => apart(s.p, q, S.guard)));
  const reach = r * 0.8 + Math.max(...S.from) + 2;
  const about = boxed(standingAbout(g.props, { x, z }, reach));
  const land = landAbout({ x, z }, reach);
  const ranked = (from: readonly XZ[], quick: boolean): XZ[] => from.map((p) => {
    const { light, flame } = seen(p, about, land, quick);
    return { p, w: light + 0.5 * flame - S.stray * Math.max(0, Math.hypot(p.x - x, p.z - z) - S.heart) };
  }).sort((a, b) => b.w - a.w).map((s) => s.p);
  const among = (some: typeof all): XZ | null => {
    const open: XZ[] = [];
    for (const p of ranked(some.filter((s) => s.rise < S.even.rise).map((s) => s.p), true)) if (open.length < S.looked && g.free(p)) open.push(p); // (all of them at a glance...
    if (open.length) return ranked(open, false)[0]!; // ...and the best of those looked at well)
    return [...some].sort((a, b) => a.rise - b.rise).find((s) => g.free(s.p))?.p ?? null; // (the most even there is)
  };
  return among(lone) ?? among(all);
}
