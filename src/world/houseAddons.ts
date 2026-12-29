/**
 * The parts a town house has beyond its walls (round 110): a lower wing built onto one side, a bay window standing out of the front and,
 * on some clapboard houses, the two posts of the porch. They are drawn (render/houseMesh.ts) and walled (`houseSolids`, read by
 * props.ts's colliders) from the one plan made here, on a stream of the house's own seed: a foe is never placed in one (planSpawns) nor
 * walks through one. Before round 110 they were drawn without colliders and placed without a check. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import type { Collider } from './colliders';
import { baySpot } from './houseFront';
import type { Prop } from './props';

/** A hovel is built three quarters the size of its plot. */
const HOVEL = 0.75;

/** A house's half breadth and half depth as its walls are built (2026-12-27: a hovel's colliders were its whole plot, and stopped a body a metre short of its door). */
export const houseHalf = (p: Pick<Prop, 'w' | 'd' | 'style'>): [w: number, d: number] => (p.style === 'hovel' ? [p.w * HOVEL, p.d * HOVEL] : [p.w, p.d]);

/** The salt of a house's addon stream, apart from the stream its walls and roof are drawn on. */
const SALT = 0x3c6ef372;
/** Metres the wing's back face sits inside the house's back wall. Its gables overhang 0.3 m behind the back face, so the back face is set in by half a metre: the gables then stand inside the wall, not fighting it (round 110: the ray audit, tests/objectView.test.ts). */
const WING_BACK = 0.5;

export interface HouseAddons {
  /** A wing in the house's frame (front toward +z): its middle at x `at`, z `z0`; half breadths `ww` (along x) and `wwd` (along z); walls `hw` high. */
  wing: { side: -1 | 1; ww: number; wwd: number; hw: number; at: number; z0: number } | null;
  /** A bay window: its middle at x `x`, its sill `by` above the ground. */
  bay: { x: number; by: number } | null;
  /** Two porch posts a metre and a half out from the front, at x ±1.15. */
  porch: boolean;
  /** The stream after the parts' draws: the renderer draws the wing's windows and the bay's glass from it. */
  rng: Rng;
}

/** A house's parts, the same for the renderer and the colliders. A hovel and a stone house take no wing, bay or porch; a house whose wing would shut a yard in has none (`noWing`, sealWings.ts), and one somebody is shut up in no bay before their window (`shutIn`). */
export function houseAddons(p: Prop): HouseAddons {
  const style = p.style ?? 'clapboard';
  const solid = style !== 'hovel' && style !== 'stone' && !p.civic; // (2026-11-28: a town's named building is plain: its own parts are civics.ts's)
  const h = style === 'brick' ? p.h + 1.5 : p.h; // (the walls' height, as the renderer has it)
  const rng = createRng((p.seed ^ SALT) >>> 0);
  // The draws come in this order whatever is taken, so each part's size is the same for every reader.
  const wingOn = rng() < 0.5;
  const side: -1 | 1 = rng() < 0.5 ? -1 : 1;
  const ww = p.w * (0.45 + 0.2 * rng());
  const wwd = p.d * (0.6 + 0.15 * rng());
  const bayOn = rng() < 0.35;
  const baySide = rng() < 0.5 ? -1 : 1;
  const porchOn = rng() < 0.45;
  const porch = style === 'clapboard' && porchOn && !p.civic;
  const bx = solid && bayOn ? baySpot(p.w, baySide, { porch, masonry: style === 'brick' }) : null; // (2026-12-28: clear of the door and in its windows' place: houseFront.ts. It stood at half the wall's breadth, over whatever window or door was there)
  return {
    wing: solid && wingOn && !p.noWing ? { side, ww, wwd, hw: Math.max(2.6, h * 0.72), at: side * (p.w + ww - 0.35), z0: -(p.d - wwd) + WING_BACK } : null,
    bay: bx === null || p.shutIn ? null : { x: bx, by: 0.4 + h * 0.3 },
    porch,
    rng,
  };
}

/** A house's frame (round 110): its model's point (lx, lz), front toward +z, in the world, turned as the model is (rotateY). Its colliders and the wing walk (sealWings.ts) both read it. */
export function houseFrame(p: Pick<Prop, 'x' | 'z' | 'yaw'>): (lx: number, lz: number) => XZ {
  const [s, k] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return (lx, lz) => ({ x: p.x + lx * k + lz * s, z: p.z - lx * s + lz * k });
}

/** The stone before a house's door (render/houseMesh.ts lays it): its breadth, depth and height, and its middle out from the front wall. */
export const STEP = { w: 1.8, d: 1.1, h: 0.25, z: 0.35 } as const;

/** The lower stone laid before it and to either side where the land falls away from a lit door (`Prop.tread`; 2026-12-28): its height, and how far it stands out from the upper. */
export const TREAD = { h: 0.06, out: 0.34 } as const;

/** A hall's portico (2026-11-28): how far its columns stand out from the front wall, and their radius. */
export const PORTICO = { out: 2.3, r: 0.32, bay: 0.5, lit: 1.16 }; // (`bay`: how far the middle two stand from the door's middle, in bays; `lit`: before a lit door)

/**
 * The columns of a hall's portico in the house's frame, (x, z) each: four, the door between the middle two. None for a house that has no portico.
 * 2026-12-29: before a lit door they stand in pairs at its ends, as many a hall's do. One of the middle two stood squarely before the lit window of the
 * priest of Ilarnek, and between the lens and whoever came to ask at Goody Manton's.
 */
export function porticoColumns(p: Prop): [number, number][] {
  if (p.civic !== 'portico' || p.style === 'hovel') return [];
  const step = Math.min(p.w * 0.52, 3.4);
  const middle = p.shutIn ? PORTICO.lit : PORTICO.bay;
  return [-1.5, -middle, middle, 1.5].map((k) => [k * step, p.d + PORTICO.out]);
}

/** A house's solid parts beyond its walls, as colliders in the world: a wing's walls, a bay's box, a porch's posts, a portico's columns. (The stone before a lit door is ground: stoops.ts.) */
export function houseSolids(p: Prop): Collider[] {
  const a = houseAddons(p);
  const at = houseFrame(p);
  const out: Collider[] = [];
  if (a.wing) {
    const c = at(a.wing.at, a.wing.z0);
    out.push({ kind: 'obox', x: c.x, z: c.z, hx: a.wing.ww, hz: a.wing.wwd, yaw: p.yaw, y0: p.y - 0.5, y1: p.y + 0.4 + a.wing.hw });
  }
  if (a.bay) {
    const c = at(a.bay.x, p.d + 0.3);
    out.push({ kind: 'obox', x: c.x, z: c.z, hx: 0.95, hz: 0.35, yaw: p.yaw, y0: p.y + a.bay.by - 0.7, y1: p.y + a.bay.by + 1 });
  }
  if (a.porch) {
    for (const sx of [-1, 1]) {
      const c = at(sx * 1.15, p.d + 1.5);
      out.push({ kind: 'cylinder', x: c.x, z: c.z, radius: 0.1, y0: p.y - 0.5, y1: p.y + 3.1, slim: true });
    }
  }
  for (const [lx, lz] of porticoColumns(p)) {
    const c = at(lx, lz);
    out.push({ kind: 'cylinder', x: c.x, z: c.z, radius: PORTICO.r + 0.04, y0: p.y - 0.5, y1: p.y + p.h, slim: true });
  }
  return out;
}
