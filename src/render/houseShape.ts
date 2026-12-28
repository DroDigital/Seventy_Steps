/**
 * A house's shape before it is built (2026-11-29, out of houseMesh.ts): its walls' size, its roof's profile, its chimneys' sides, its
 * parts (world/houseAddons.ts), a turret's side and its dormers, drawn from the house's two streams in the very order houseMesh.ts drew
 * them, so no house changes but where it was wrong. Pure numbers: what stands on the roof is planned against the roof here, and
 * tests/houseRoofs.test.ts audits every plan (the Witch House's street: a gambrel's dormers ran through its ridge and out of the back).
 */

import { createRng, type Rng } from '../core/rng';
import { houseLookOf, type HouseLook } from '../data/houseLooks';
import { houseAddons, porticoColumns, type HouseAddons } from '../world/houseAddons';
import type { Prop } from '../world/props';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { roofAt, type Profile } from './houseRoof';

const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)];

/** A dormer on the front slope: its middle at x, `half` wide each way, its window's front at z `zf`, its back at `zb` (where the roof stands over its gable), its floor at `foot`. */
export interface Dormer { x: number; half: number; tall: number; foot: number; zf: number; zb: number }

/** What stands up through a roof, in plan: a square `r` each way about (x, z) (a chimney's stack, a turret's round). */
export interface Upright { x: number; z: number; r: number }

export const DORMER = { tall: 1.15, gable: 0.7, cover: 0.05, eave: 0.4 }; // its walls' height, its gable's rise, how far the roof stands over that gable's peak at its back, and how far its front keeps back from the eaves
const TURRET_R = 1.2;

export interface HouseShape {
  rng: Rng; // the walls' stream, after the roof's and the chimneys' draws
  extra: Rng; // the realm's stream, after the dormers'
  look: HouseLook;
  style: NonNullable<Prop['style']>;
  h: number; // the walls' height
  wx: number; // half breadth, half depth
  wd: number;
  top: number; // the eaves
  wallTint: Rgb;
  flat: boolean;
  rh: number; // the roof's rise
  over: number; // its eaves' reach past the walls
  profile: [number, number][]; // across the depth, eave to eave
  ridge: [number, number]; // its highest point (the profile's own), after the sag
  roofTint: Rgb;
  stacks: (-1 | 1)[]; // the sides a chimney stands on
  stackC: Rgb;
  addons: HouseAddons;
  turretSide: 0 | 1 | -1;
  crown: 'walk' | 'cupola' | undefined; // what stands on the ridge
  dormers: Dormer[];
}

/** A turret's round in plan, in the back corner of the gable end `side` (render/houseExtras.ts `turret`). */
export function turretSpot(side: 1 | -1, wx: number, wd: number): Upright {
  const r = Math.min(TURRET_R, wd * 0.33); // a narrower house a narrower turret, so it keeps clear of the ridge
  return { x: side * (wx - r * 1.3 - 0.02), z: -wd + r * 1.3 + 0.02, r };
}

/** A chimney's stack in plan on side `s`: 0.8 m square, a fifth of the depth behind the middle. */
export const stackSpot = (s: number, wx: number, wd: number): Upright => ({ x: s * wx * 0.7, z: -wd * 0.2, r: 0.4 });

/** The front slope's highest point: the ridge, or the top of a flat roof's rise. */
const crestZ = (profile: Profile): number => profile.reduce((a, q) => (q[1] > a[1] ? q : a))[0];

/**
 * Dormers on the front slope, one to three, set evenly (round 117's draws). Each stands where the slope rises far enough before the
 * ridge to cover its gable: on a gambrel that is the steep lower slope (round 117 set them on the shallow upper one, which never rose
 * enough, so each ran back through the ridge and out of the far slope: three gabled boxes standing over the roof), and one that would
 * meet a chimney or a turret is left off. None where the roof is too low for any.
 */
export function planDormers(profile: Profile, wx: number, wd: number, rng: Rng, keep: readonly Upright[]): Dormer[] {
  const n = wx > 4.2 ? 2 + (rng() < 0.4 ? 1 : 0) : 1 + (rng() < 0.5 ? 1 : 0);
  const half = 0.62 + 0.1 * rng();
  const { tall, gable, cover, eave } = DORMER;
  const crest = crestZ(profile);
  const peak = roofAt(profile, crest);
  const need = tall + gable + cover + 0.05; // from its floor to the roof over its gable's peak (its floor is 5 cm into the slope)
  let zf = wd * (0.42 + 0.1 * rng());
  while (roofAt(profile, zf) > peak - need) { // down the slope until the roof behind can cover it
    if (zf + 0.1 > wd - eave) return [];
    zf += 0.1;
  }
  if (zf <= crest) return [];
  const foot = roofAt(profile, zf) - 0.05;
  let zb = zf;
  while (zb > crest && roofAt(profile, zb) < foot + need - 0.05) zb -= 0.1; // back to where the roof stands over its gable
  const out: Dormer[] = [];
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * ((wx * 1.3) / Math.max(n, 1.5));
    const reach = half + 0.16; // its gable's eaves
    if (keep.some((u) => Math.abs(u.x - x) < u.r + reach + 0.1 && u.z + u.r + 0.1 > zb - 0.1 && u.z - u.r - 0.1 < zf + 0.1)) continue;
    out.push({ x, half, tall, foot, zf, zb });
  }
  return out;
}

/** The gable over a hall's portico: half its breadth at the foot, its foot's height and its rise to the apex; null for a house with none. */
export interface Pediment { half: number; foot: number; rise: number }
export function pedimentOf(p: Prop, top: number): Pediment | null {
  const outer = porticoColumns(p)[0];
  if (!outer) return null;
  const span = Math.abs(outer[0]) * 2 + 1;
  return { half: span / 2 + 0.45, foot: top - 0.06, rise: span * 0.2 };
}

/** A house's shape, in its realm's look (round 111: data/houseLooks.ts; with no region, round 35's). */
export function houseShape(p: Prop, c: Rgb, region?: string): HouseShape & { tone: Rgb } {
  const rng = createRng(p.seed);
  const look = houseLookOf(region);
  const extra = createRng(p.seed * 13 + 5); // what a realm adds draws from its own stream, so a house without it is as it was
  const style = p.style ?? 'clapboard';
  const { w, d } = p;
  const h = style === 'hovel' ? Math.min(p.h, 3.4) : style === 'brick' ? p.h + 1.5 : p.h;
  const [wx, wd] = style === 'hovel' ? [w * 0.75, d * 0.75] : [w, d];
  const top = 0.4 + h; // the eaves
  const tone0 = scaleRgb(mixRgb(BASE.bone, BASE.seaGrey, 0.25 + 0.35 * rng()), 1.25);
  const tone = style === 'clapboard' || style === 'hovel' ? scaleRgb(mixRgb(pick(rng, look.paints), tone0, 0.35), 1.2) : tone0; // each house its own paint (round 35)
  const wallTint = style === 'brick' ? scaleRgb(pick(rng, look.bricks), 1.25) : style === 'stone' ? scaleRgb(c, 0.95 + 0.12 * (rng() - 0.5)) : tone;

  const flat = style === 'stone' && !look.steep; // round 111: Ulthar's stone houses have steep slate roofs
  const pitch = (style === 'stone' ? 1.25 : 0.78) + 0.45 * rng(); // steep and shallow roofs
  const rh = (style === 'brick' ? wd * 1.15 : style === 'hovel' ? wd * 0.6 : wd * 0.95) * pitch;
  const over = style === 'stone' ? 0.2 : 0.25 + 0.2 * rng();
  const form = rng();
  const profile: [number, number][] =
    flat
      ? [[-wd - 0.05, top], [-wd + 0.01, top + 0.6], [wd - 0.01, top + 0.6], [wd + 0.05, top]]
      : style === 'clapboard' && form < look.gambrel
        ? [[-wd - over, top - 0.2], [-wd * 0.62, top + rh * 0.78], [0, top + rh], [wd * 0.62, top + rh * 0.78], [wd + over, top - 0.2]] // a gambrel
        : style !== 'hovel' && style !== 'stone' && form > 1 - look.saltbox
          ? [[-wd - over, top - 0.2], [-wd * 0.25, top + rh], [wd + over, top - 0.2]] // a saltbox: the ridge off the middle, one slope long and shallow
          : [[-wd - over, top - 0.2], [0, top + rh], [wd + over, top - 0.2]];
  const ridge = profile.reduce((a, q) => (q[1] > a[1] ? q : a));
  const sag = flat ? 0 : (style === 'hovel' ? 0.25 : 0) + look.sag;
  if (sag) ridge[1] -= sag;
  const roofTint = flat ? scaleRgb(c, 0.8) : scaleRgb(pick(rng, look.roofs), 1.15);

  const drawn: (-1 | 1)[] = style === 'brick' ? [-1, 1] : flat ? [] : rng() < 0.2 ? [] : [rng() < 0.5 ? -1 : 1];
  const stackC = scaleRgb(pick(extra, look.bricks), 1.05); // round 117: a chimney is the town's brick, not all one pale stone

  // Round 111: what the realm adds, from its own draws: a turret at a gable end, a widow's walk or a cupola on the ridge. A turret stands on the
  // side its house's wing is not on (round 110's wing is walled, so the two must not meet); the side is drawn either way, as it was.
  const addons = houseAddons(p); // its wing, bay and porch, from their own stream: the very parts the colliders hold (round 110)
  const turreted = style !== 'hovel' && !flat && extra() < look.turret;
  const sideDraw: 1 | -1 | 0 = turreted ? (extra() < 0.5 ? -1 : 1) : 0;
  const turretSide: 0 | 1 | -1 = turreted ? (addons.wing ? (-addons.wing.side as 1 | -1) : sideDraw) : 0;
  // A chimney on the turret's side stood in its round on a shallow house (2026-11-29): it goes to the other gable, or a brick house keeps the other one only.
  const sided = turretSide ? (style === 'brick' ? drawn.filter((s) => s !== turretSide) : drawn.map(() => -turretSide as -1 | 1)) : drawn;
  const stacks = p.civic === 'nave' || p.civic === 'stack' ? [] : sided; // (a church's nave and a mill's shed have no hearth's chimney: 2026-11-28)
  const onRidge = style === 'hovel' || flat ? 0 : extra();
  const civic = flat ? undefined : p.civic === 'walk' || p.civic === 'cupola' ? p.civic : undefined; // a town's named building wears what its tale says (2026-11-28)
  const crown = civic ?? (onRidge && onRidge < look.walk ? 'walk' : onRidge && onRidge < look.walk + look.cupola ? 'cupola' : undefined);
  const keep: Upright[] = stacks.map((s) => stackSpot(s, wx, wd));
  if (crown) keep.push({ x: 0, z: ridge[0], r: 0.8 });
  if (turretSide) keep.push(turretSpot(turretSide, wx, wd));
  if (p.civic === 'stack') keep.push({ x: wx * 0.62, z: -wd * 0.45, r: 0.9 }); // a mill's stack (civicForms.ts)
  const before = pedimentOf(p, top);
  const planned = !flat && style !== 'hovel' && extra() < look.dormer ? planDormers(profile, wx, wd, extra, keep) : []; // round 117
  const dormers = planned.filter((q) => !before || Math.abs(q.x) - q.half - 0.16 > before.half); // (2026-12-28: a hall's stood behind its pediment, their windows cut by its slopes and its apex)
  return { rng, extra, look, style, h, wx, wd, top, tone, wallTint, flat, rh, over, profile, ridge, roofTint, stacks, stackC, addons, turretSide, crown, dormers };
}

/** A wing's roof across its depth, about its own middle (`z0` in the house's frame): eave, ridge, eave. */
export function wingProfile(w: NonNullable<HouseAddons['wing']>): [number, number][] {
  const topw = 0.4 + w.hw;
  return [[-w.wwd - 0.3, topw - 0.2], [0, topw + w.wwd * 0.9], [w.wwd + 0.3, topw - 0.2]];
}

/** Whether a house's wing or its roof stands before a window of the side wall `side` that reaches `reach` either way of the wall's middle, its sill `foot` high (2026-12-28). */
export function wingCovers(s: Pick<HouseShape, 'addons'>, side: -1 | 1, reach: number, foot: number): boolean {
  const w = s.addons.wing;
  if (!w || w.side !== side) return false;
  const roof = wingProfile(w);
  const [a, b] = [Math.max(-reach, w.z0 + roof[0]![0]), Math.min(reach, w.z0 + roof[2]![0])]; // the breadth of the window it stands before
  if (a >= b) return false;
  return Math.max(roofAt(roof, a - w.z0), roofAt(roof, b - w.z0), a <= w.z0 && w.z0 <= b ? roof[1]![1] : -Infinity) > foot - 0.1;
}

/** How far a roof falls below its ridge within `half` metres of it, before and behind: what a thing on the ridge must reach down to meet it. */
export const ridgeDrop = (profile: Profile, half: number): number => {
  const [z, y] = profile.reduce((a, q) => (q[1] > a[1] ? q : a));
  return y - Math.min(roofAt(profile, z - half), roofAt(profile, z + half));
};

/** A gable window's frame reaches this far from its middle each way, and keeps this far inside the roof over it and above a wing's. */
export const GABLE_WINDOW = { reach: 0.38, clear: 0.1 };

/**
 * The height of the small window in the gable end `side`, up under the ridge (round 35: at three tenths of the roof's rise), or null where
 * there is no room for it: under a hovel's sagging ridge, or between the roof and a wing's roof built against that end (2026-11-29: one
 * stood through its roof, another half under a wing's). It keeps above the end wall's top windows.
 */
export function gableWindowY(s: HouseShape, side: -1 | 1): number | null {
  const { reach, clear } = GABLE_WINDOW;
  const hi = Math.min(roofAt(s.profile, -reach), roofAt(s.profile, reach)) - reach - clear;
  let lo = s.top + 0.1;
  const w = s.addons.wing;
  if (w && w.side === side) {
    const wp = wingProfile(w);
    lo = Math.max(lo, Math.max(roofAt(wp, -reach - w.z0), roofAt(wp, reach - w.z0), roofAt(wp, Math.min(Math.max(0, -reach - w.z0), reach - w.z0))) + reach + clear);
  }
  return lo <= hi ? Math.min(Math.max(s.top + s.rh * 0.3, lo), hi) : null;
}
