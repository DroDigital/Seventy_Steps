/**
 * The dungeon kit's pieces (spec §3D): floors, walls, stairs, pillars, pits, bridge chasms and wells.
 * A pit or a gap stops a foe and drops the investigator; a well has a wall of its own (a curb knee-high above the floor), which stops everyone and is not fallen over (round 55). Hidden doors and bridges are pieces.
 * The walls, doorways, ledges and windows are dungeonWalls.ts's (round 127).
 * `roomSpots` places signs, gates, tomes, bosses and spawns. Pure: no Three.js.
 */

import type { V3 } from '../core/geom';
import type { HiddenPieceDef } from '../data/arena';
import type { Dir, Veil } from '../data/dungeons';
import { vaultNamed } from '../data/hallVaults';
import { DUNGEON } from '../data/tuning';
import type { Collider } from './colliders';
import { floorRange, kitOfRoom, roomPoint, type DungeonLayout, type RoomLayout } from './dungeonKit';
import { baysOf, cornersOf, inlaysOf, pillarsOf, roomStyle, type Tone } from './roomStyle';
import { ABYSS, abyssSides, gulfRails, isAbyss, stepTop, wayHalf, type LocalSide } from './abyssStair';
import { glowOf, wallParts } from './dungeonWalls';
import { DIRS, OPPOSITE } from './worldMap';
import { hillParts } from './hillParts';
import { DUNGEON_TRAPS } from '../data/dungeonTraps';
import { pitFloor, pitHoles } from './pitForms';

export { doorwayClear, windowClear } from './dungeonWalls';

/** How a part is drawn: 'none' is an invisible collider (a chasm's edge), 'chasm' a dark hole. */
export type Look = 'wall' | 'floor' | 'step' | 'pillar' | 'rim' | 'deck' | 'chasm' | 'ceiling' | 'inlay' | 'rail' | 'grate' | 'none'; // 'rail': a parapet (abyssStair.ts); 'grate': a window's bars (round 127)

export interface BoxPart {
  shape: 'box';
  look: Look;
  min: V3;
  max: V3;
  solid: boolean;
  fall?: boolean; // the investigator falls through; foes are still stopped
  room: number; // the room it belongs to (its kit decides its look; round 13)
  finish?: 'ruin' | 'flush'; // undressed faces, either broken at the top or flush with a corridor lane
  outer?: Dir; // a wall with nothing beyond it on this side: the dungeon's outside face
  vaulted?: true; // a ceiling that is not seen: a boss hall's raised roof is over it (data/hallVaults.ts), and its lights shine down past it
  gulf?: true; // what bounds a place in the gulf of sleep, and is not drawn: what shines beyond it is seen and heard past it (2027-01-02: the next landing's fires burned without their glow)
  stands?: true; // a buttress: it stands in its room and parts it from no other (colliders.ts)
  tone?: Tone; // an inlay's stone or cloth (roomStyle.ts; round 32)
}

export interface CylPart {
  shape: 'cyl';
  look: Look;
  x: number;
  z: number;
  radius: number;
  y0: number;
  y1: number;
  solid: boolean;
  fall?: boolean;
  room: number;
  inner?: number; // an inlay's ring: the radius it is hollow within (round 32)
  tone?: Tone;
}

export type Part = BoxPart | CylPart;

export interface DungeonParts {
  parts: Part[];
  pieces: HiddenPieceDef[];
}

const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
const dropped = (p: Part): { fall: true } | Record<string, never> => (p.fall ? { fall: true } : {});

export function partCollider(p: Part): Collider {
  const stands = p.look === 'pillar' || (p.shape === 'box' && p.stands) ? { stands: true } : p.look === 'grate' || (p.shape === 'box' && (p.vaulted || p.gulf)) ? { lightPass: true } : {}; // (2027-01-02: and what is not drawn hides no flame's glow: in the gulf the next landing's fires burned without one) (a light beyond it still shows, and falls between a window's bars: colliders.ts)
  if (p.shape === 'cyl') return { kind: 'cylinder', x: p.x, z: p.z, radius: p.radius, y0: p.y0, y1: p.y1, ...stands, ...dropped(p) };
  const { min, max } = p;
  // Extend the dressed faces only. The ends still stop exactly at the doorway.
  const [w, d] = [max.x - min.x, max.z - min.z];
  if (p.finish || p.look !== 'wall' || max.y - min.y < 2 || Math.max(w, d) < 2) return { kind: 'box', min, max, ...stands, ...dropped(p) };
  const dx = w < d ? DUNGEON.relief : 0;
  const dz = d <= w ? DUNGEON.relief : 0;
  return { kind: 'box', min: { ...min, x: min.x - dx, z: min.z - dz }, max: { ...max, x: max.x + dx, z: max.z + dz }, ...dropped(p) };
}

/** An axis-aligned box over a room-local rectangle (u across the axis, v along it). */
function local(r: RoomLayout, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, look: Look, solid: boolean): BoxPart {
  const a = roomPoint(r, u0, v0);
  const b = roomPoint(r, u1, v1);
  return { shape: 'box', look, solid, room: r.index, min: { x: Math.min(a.x, b.x), y: y0, z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), y: y1, z: Math.max(a.z, b.z) } };
}

/** The room-local side a compass side is on: v+ (far), v- (entry), u+ or u-. */
function localSide(r: RoomLayout, d: Dir): LocalSide {
  const a = DIRS[r.axis];
  const s = DIRS[d];
  if (s.x === a.x && s.z === a.z) return 'far';
  if (s.x === -a.x && s.z === -a.z) return 'entry';
  return s.x === a.z && s.z === -a.x ? 'u+' : 'u-';
}

/** The ways on from a terrace of the gulf, each by its side and half the breadth it is open. */
function waysOn(d: DungeonLayout, r: RoomLayout): Map<LocalSide, number> {
  const ways = new Map<LocalSide, number>();
  for (const o of d.doors) {
    if (o.a === r) ways.set(localSide(r, o.side), wayHalf(r, o.b));
    else if (o.b === r) ways.set(localSide(r, OPPOSITE[o.side]), wayHalf(o.a, r));
  }
  return ways;
}

function roomParts(d: DungeonLayout, r: RoomLayout, out: Part[], pieces: HiddenPieceDef[], name: string): void {
  const { half: h, level: L } = r;
  const { height: H, lane: W, stairLane: S, ledge, deck, chasm, rim, well } = DUNGEON;
  const [lo, hi] = floorRange(r);
  const floor = (u0: number, u1: number, v0: number, v1: number): number => out.push(local(r, u0, u1, v0, v1, L - 0.3, L, 'floor', false));
  const block = (u0: number, u1: number, v0: number, v1: number): number => out.push(local(r, u0, u1, v0, v1, lo - 0.2, hi + H, 'wall', true));
  const open = new Set([...r.doors, ...r.windows].map((d) => localSide(r, d))); // (round 127: a corridor's lane runs on to its window too)
  switch (r.def.kind) {
    case 'hall': {
      floor(-h, h, -h, h);
      const [plan, spots] = [roomStyle(d, r), standing(r)];
      for (const [u, v, radius] of pillarsOf(plan, r, spots)) { // round 32: not the same four or eight in every hall
        const p = roomPoint(r, u, v);
        out.push({ shape: 'cyl', look: 'pillar', x: p.x, z: p.z, radius, y0: L, y1: L + H - 0.6, solid: true, room: r.index });
      }
      for (const [u0, u1, v0, v1] of cornersOf(plan, r, spots)) block(u0, u1, v0, v1); // a cross-shaped hall's corners
      if (!r.def.gulf) for (const [u0, u1, v0, v1] of baysOf(plan, r)) out.push({ ...local(r, u0, u1, v0, v1, lo - 0.2, hi + H, 'wall', true), stands: true }); // a buttressed hall's bays
      if (r.def.gulf) gulfRails(r, waysOn(d, r), (...b) => void out.push(local(r, ...b)));
      break;
    }
    case 'corridor': {
      floor(-h, h, -h, h);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) block(Math.min(su * W / 2, su * h), Math.max(su * W / 2, su * h), Math.min(sv * W / 2, sv * h), Math.max(sv * W / 2, sv * h));
      if (!open.has('far')) block(-W / 2, W / 2, W / 2, h);
      if (!open.has('entry')) block(-W / 2, W / 2, -h, -W / 2);
      if (!open.has('u+')) block(W / 2, h, -W / 2, W / 2);
      if (!open.has('u-')) block(-h, -W / 2, -W / 2, W / 2);
      break;
    }
    case 'stair': {
      const n = stepsOf(r);
      const abyss = isAbyss(r); // round 104: a flight over the void, parapets for walls
      if (abyss) abyssSides(r, n, lo, (u0, u1, v0, v1, y0, y1, look, solid) => void out.push({ ...local(r, u0, u1, v0, v1, y0, y1, look, solid), ...(look === 'none' && r.def.gulf && { gulf: true as const }) }));
      else {
        block(S / 2, h, -h, h);
        block(-h, -S / 2, -h, h);
      }
      const foot = abyss ? ABYSS.foot : 0.3; // (over the void, the parapets are the stair's sides from the pit's lip up)
      for (let k = 0; k < n; k++) out.push(local(r, -S / 2, S / 2, -h + (2 * h * k) / n, -h + (2 * h * (k + 1)) / n, lo - foot, stepTop(r, k, n), 'step', false));
      break;
    }
    case 'pit': { // (2026-11-27: each dungeon's chasm cut in its own form, world/pitForms.ts; it was one square hole in all of them)
      const p = h - ledge;
      floor(-h, h, -h, -p);
      floor(-h, h, p, h);
      floor(-h, -p, -p, p);
      floor(p, h, -p, p);
      const form = DUNGEON_TRAPS[d.def.id]?.pit ?? 'square';
      for (const [u0, u1, v0, v1] of pitFloor(form, p)) floor(u0, u1, v0, v1);
      for (const [u0, u1, v0, v1] of pitHoles(form, p)) {
        out.push(local(r, u0, u1, v0, v1, L - chasm, L, 'chasm', false));
        out.push({ ...local(r, u0, u1, v0, v1, L - chasm, L + rim, 'none', true), fall: true });
      }
      break;
    }
    case 'bridge': {
      const p = h - ledge;
      floor(-h, h, -h, -p);
      floor(-h, h, p, h);
      if (!r.def.gulf) out.push(local(r, -h, h, -p, p, L - chasm, L, 'chasm', false));
      else for (const s of [-1, 1]) for (const e of [-1, 1]) out.push(local(r, ...sorted(s * (h - DUNGEON.wall / 2), s * h), ...sorted(e * p, e * h), L - 0.3, L + ABYSS.railHeight, 'rail', false)); // (the parapets of its two ledges)
      out.push({ ...local(r, -h, -deck / 2, -p, p, L - chasm, L + rim, 'none', true), fall: true });
      out.push({ ...local(r, deck / 2, h, -p, p, L - chasm, L + rim, 'none', true), fall: true });
      if (r.def.hidden) pieces.push(bridgePiece(r, name, p, r.def.hidden));
      else out.push(local(r, -deck / 2, deck / 2, -p - 0.3, p + 0.3, L - 0.4, L + 0.05, 'deck', false)); // its planks laid 5 cm proud of the stone they rest on (round 19: flush, the two fought)
      break;
    }
    case 'well': {
      // The floor has a hole where the shaft goes down (round 55: it had been whole under the well, a dark pan a hand's breadth deep): slabs in strips either side of a circle that lies
      // between the shaft's wall and the curb's outer face, so every edge of it is hidden behind one or under the other.
      const [inner, outer, strip] = [well, well + 0.35, 0.3];
      const reach = Math.floor(outer / strip) * strip;
      floor(-h, h, -h, -reach);
      floor(-h, h, reach, h);
      for (let v = -reach; v < reach - 1e-9; v += strip) {
        const [near, far] = [Math.min(Math.abs(v), Math.abs(v + strip)), Math.max(Math.abs(v), Math.abs(v + strip))];
        const hole = near >= inner ? 0 : (Math.sqrt(inner * inner - near * near) + Math.sqrt(outer * outer - far * far)) / 2;
        if (hole === 0) floor(-h, h, v, v + strip);
        else { floor(-h, -hole, v, v + strip); floor(hole, h, v, v + strip); }
      }
      out.push({ shape: 'cyl', look: 'rim', x: r.x, z: r.z, radius: well + 0.35, y0: L - chasm, y1: L + 0.9, solid: true, room: r.index }); // a wall for all, the investigator included: the curb is not a lip to fall over
      break;
    }
  }
  const boards = kitOfRoom(d, r).floor === 'wood';
  for (const { tone, box, disc, at } of inlaysOf(roomStyle(d, r), r, boards)) { // flat pieces laid on the floor: nothing to stop a foot
    if (box) out.push({ ...local(r, box[0], box[1], box[2], box[3], L, L + 0.04, 'inlay', false), tone });
    if (disc) {
      const c = roomPoint(r, ...(at ?? ([0, 0] as const)));
      out.push({ shape: 'cyl', look: 'inlay', tone, x: c.x, z: c.z, radius: disc[0], ...(disc[1] > 0 && { inner: disc[1] }), y0: L, y1: L + 0.04, solid: false, room: r.index });
    }
  }
}

/** How many steps a stair is cut into: its own count (the Stairs of Slumber's), else one for every 25 cm of rise. */
export const stepsOf = (r: RoomLayout): number => r.def.steps ?? Math.max(2, Math.ceil(Math.abs(r.rise) / 0.25));

/** How far a pillar keeps from a sign's middle beyond its own radius: the ring of runes (2.35 m) and a hand more (2026-11-27: at 1.6 the ring ran under a pillar's foot). */
export const SIGN_KEEP = 2.9;

/** Where things are put in a hall, in its own frame: a pillar keeps a pace from each (roomStyle.ts). */
export function standing(r: RoomLayout): readonly (readonly [number, number, number?])[] {
  const s = roomSpots(r);
  return [s.centre, [...s.sign, SIGN_KEEP], s.rest, s.gate, s.tome, [s.tome[0], -s.tome[1]], ...s.ring, ...(r.def.allyAt ? [r.def.allyAt] : []), ...s.lurk.slice(0, r.def.lurk?.length ?? 0), ...(r.def.bossAt ? [r.def.bossAt] : [])]; // (round 127: and where its foes lie in wait; 2026-12-14: and where its boss sits, off the middle)
}

/** A hidden bridge: its deck while shown, and an unseen edge across the gap while hidden. */
function bridgePiece(r: RoomLayout, name: string, p: number, veil: Veil): HiddenPieceDef {
  const { deck, chasm, rim } = DUNGEON;
  const alongX = DIRS[r.axis].x !== 0;
  const [hw, hd] = alongX ? [p, deck / 2] : [deck / 2, p]; // from brink to brink: laid over the floors' edges, flush, the two fought (round 19)
  const [sw, sd] = [hw, hd];
  return {
    name, x: r.x, z: r.z, ...veil, glow: glowOf(veil),
    boxes: [[0, 0, hw, hd, r.level - 0.4, r.level]],
    seal: { boxes: [[0, 0, sw, sd, r.level - chasm, r.level + rim]], look: 'none' },
    bridge: { alongX, half: alongX ? hw : hd, width: deck, y: r.level },
  };
}

/** A roofed room's ceiling, level with its walls and only to their middle (round 21: further, and it fought the wall beside it). */
function ceiling(d: DungeonLayout, r: RoomLayout, out: Part[]): void {
  if (kitOfRoom(d, r).roof === 'open') return;
  const top = floorRange(r)[1] + DUNGEON.height;
  const slab = local(r, -r.half, r.half, -r.half, r.half, top - 0.05, top + 0.45, r.def.gulf ? 'none' : 'ceiling', true); // solid: the lens stays under it (and in the gulf there is none to be seen)
  if (vaultNamed(r.def)) slab.vaulted = true;
  if (r.def.gulf) slab.gulf = true;
  out.push(slab);
}

/** Every piece of a dungeon. */
export function dungeonParts(d: DungeonLayout): DungeonParts {
  const parts: Part[] = [];
  const pieces: HiddenPieceDef[] = [];
  for (const r of d.rooms) roomParts(d, r, parts, pieces, `${d.def.name}: ${r.def.id}`);
  for (const r of d.rooms) ceiling(d, r, parts);
  // Keep the full lane beside moving obstacles: a corridor's internal blocks are
  // flush here, and its boundary walls and jambs are made flush by wallParts.
  for (const p of parts) {
    if (p.shape === 'box' && p.look === 'wall' && d.rooms[p.room].def.kind === 'corridor') p.finish = 'flush';
  }
  wallParts(d, parts, pieces);
  hillParts(d, parts);
  for (const p of parts) {
    if (p.shape === 'box' && p.look === 'wall' && p.max.y - p.min.y > 3 && kitOfRoom(d, d.rooms[p.room]).roof === 'open') p.finish = 'ruin';
  }
  return { parts, pieces };
}

type Spot = readonly [u: number, v: number];

export interface RoomSpots {
  centre: Spot; // bosses
  sign: Spot; // faces along the axis, near the entry
  rest: Spot; // where the investigator rises at that sign
  gate: Spot; // faces back toward the entry, at the far end
  tome: Spot;
  ring: readonly Spot[]; // allies and spawns, in turn
  lurk: readonly Spot[]; // round 127: where foes lie in wait, in turn: aside from the way in, where one coming through passes near
}

/** Where things stand in a room, clear of its pillars, blocks and chasms. */
export function roomSpots(r: RoomLayout): RoomSpots {
  const h = r.half;
  const e = h - DUNGEON.ledge / 2; // the middle of a ledge
  switch (r.def.kind) {
    case 'hall':
      return r.size === 3
        ? { centre: [0, 0], sign: [6, 4.5 - h], rest: [3, 7 - h], gate: [0, h - 4], tome: [-8, 8], ring: [[10, 8], [-10, 8], [10, -8], [-10, -8], [0, 12], [0, -12]], lurk: [[-6.5, 6 - h], [6.5, 6 - h], [0, 0]] }
        : { centre: [0, 0], sign: [3, 4.5 - h], rest: [1, 6.5 - h], gate: [0, h - 3], tome: [-3, 2], ring: [[2.5, 3], [-2.5, 3], [-2.5, -2.5], [2.5, -1.5]], lurk: [[-4.5, 3.2 - h], [4.5, 3.2 - h], [0, 3.5]] }; // the sign 3.5 m from the wall: its whole ring of stones stands (round 20: at 2.5 they sank into it)
    case 'corridor':
      return { centre: [0, 0], sign: [0.7, 3 - h], rest: [-0.6, 5 - h], gate: [0, 0], tome: [0, 0.5], ring: [[0, -3.5], [-1, -6.5], [1, -6.5], [0, 1]], lurk: [[0.9, 0.9], [-0.9, 0.3], [0, -0.9]] }; // its plinth 10 cm off the lane's wall (round 20: it stood 0.4 m in it); (round 127: those in wait, in the square every corridor's lanes cross, a great body's breadth from its corners)
    case 'stair':
      return { centre: [0, 0], sign: [1.7, -4], rest: [-0.5, -2.5], gate: [0, 4], tome: [-1.8, 2], ring: [[0, -4], [0, 3], [-1.5, 6], [1.5, -6]], lurk: [[1.6, 2], [-1.6, 4.5], [0, 6]] };
    case 'well': // (2026-11-27: the sign in the corner before the curb, its ring clear of both: beside the curb, the ring ran under it)
      return { centre: [0, e - 0.75], sign: [4.6, -4.6], rest: [0.5, 2 - e], gate: [0, e - 0.75], tome: [e - 0.75, 0], ring: [[0.75 - e, 0], [-5, 5], [5, 5], [-5, -5]], lurk: [[-5, -1.5], [5, -1.5], [0, e - 0.75]] };
    default: // pit and bridge: the ledges
      return { centre: [0, e], sign: [3, -e], rest: [0, -e], gate: [0, e], tome: [-4, e], ring: [[4, e], [-4, -e], [5.5, e], [-5.5, e]], lurk: [[-e, 0], [e, 0], [0, e]] };
  }
}
