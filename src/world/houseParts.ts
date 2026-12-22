/**
 * The pieces every enclosure of wall is made of (round 67; they were round 63's ring's own): a length of wall, a tower, the gate's
 * flanking towers and the hidden piece that shuts it. Each is a set piece of the kind `set` (their kits, render/setShapesHouse.ts and
 * setShapesTower.ts) whose collider is its box; a piece's `yaw` turns its inward face (+z) toward the court it stands about. Pure.
 */

import type { XZ } from '../core/geom';
import type { HiddenPieceDef } from '../data/arena';
import { HOUSE, type House } from '../data/arenaHouses';
import { GATE_STYLES } from '../data/gateStyles';
import type { Prop, SetLook, WallSpan } from './props';

/** The half breadth of a tower at its foot. */
export const towerHalf = (h: House): number => Math.max(2.2, h.thick * 0.6 + 0.8) + 0.2; // (and a little over, for the ring curves away from a tower's edge)

/** The yaw that turns a piece's inward face toward the way `n` (a unit vector). */
export const facing = (n: XZ): number => Math.atan2(n.x, n.z);

/** The wall's piece with its middle at (x, z) and collider `len` long. */
export function wall(h: House, y: number, x: number, z: number, yaw: number, len: number, seed: number, wallSpan: WallSpan): Prop {
  const look: SetLook = { id: `house_${h.wall}`, scale: 1, tint: h.tint, glow: h.glow, round: false, wallSpan, ...(h.wall === 'kerb' && h.river && { drop: h.river.depth }) }; // (a river's kerb goes down to its bed)
  return { kind: 'set', x, y, z, w: len / 2, d: h.thick / 2, h: h.height, yaw, seed, set: look };
}

/** The two radial joins of a curved wall, measured in the section's tangent frame. */
export function ringWallSpan(radius: number, step: number): WallSpan {
  const slope = Math.tan(step / 2);
  return { min: -radius * slope, max: radius * slope, minSlope: slope, maxSlope: -slope };
}

/** A tower with its middle at (x, z), `height` high: the kind the house's towers are. */
export function tower(h: House, y: number, x: number, z: number, yaw: number, height: number, seed: number, lit: boolean | undefined): Prop {
  const half = towerHalf(h);
  const round = h.tower.kind !== 'square';
  const look: SetLook = { id: `house_tower_${h.tower.kind}`, scale: 1, tint: h.tint, glow: h.glow, round, ...(lit && { lit: 'fire' as const }) };
  return { kind: 'set', x, y, z, w: half, d: half, h: height, yaw, seed, set: look };
}

/** The towers a wall carries at its intervals, less any that would stand in one placed by hand (`named`: a corner's, the gate's two) or within a pace of it (2026-12-22: the reservoir's corners and a balefire of the Black River's stood one tower inside another). */
export function apartTowers(props: readonly Prop[], named: readonly Prop[]): Prop[] {
  const near = (p: Prop): boolean => named.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.5 * (p.w + q.w));
  return props.filter((p) => !(p.set?.id.startsWith('house_tower') && near(p)));
}

/**
 * The gate: a hidden piece (data/arena.ts) whose seal stands until the investigator comes near, and then opens (round 69: it no longer waits on the horror being found; round 76: its leaves are its
 * horror's, data/gateStyles.ts). `front`: the way out of the gate, which says which way the wall runs (along x at a gate that faces north or
 * south) and which side of it the investigator comes from.
 */
export function gatePiece(h: House, boss: string, gate: XZ, y: number, front: XZ): HiddenPieceDef {
  const alongX = Math.abs(front.z) > 0.5;
  const out = (alongX ? front.z : front.x) >= 0 ? 1 : -1; // (the door's own v runs along the world's z, or its x)
  const open = h.gate.width / 2 + HOUSE.lap; // the seal reaches to the towers, which lap over it
  const [hw, hd] = alongX ? [open, h.thick / 2] : [h.thick / 2, open];
  return {
    name: `${boss}:house`,
    x: gate.x,
    z: gate.z,
    glow: h.glow ?? 'purple',
    boxes: [],
    seal: { boxes: [[0, 0, hw, hd, y - 0.3, y + h.gate.height]], look: h.gate.sealed ? 'sealed' : 'wall' },
    door: { alongX, width: h.gate.width, height: h.gate.height, thick: h.thick, y, ...(GATE_STYLES[boss] && { style: boss, out }) },
  };
}
