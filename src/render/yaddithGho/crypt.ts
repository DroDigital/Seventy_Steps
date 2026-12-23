/**
 * Which room is the crypt, and what of its dungeon it is drawn in place of (2026-12-22; hall.ts): the parts of its own room, and of the
 * rooms about it whatever lies in the thickness of its walls (the wall one enters by is the antechamber's, to the dungeon). Its colliders
 * are the dungeon's own, all of them. Render only.
 */

import { CRYPT } from '../../data/yaddithGho';
import type { DungeonLayout, RoomLayout } from '../../world/dungeonKit';
import type { BoxPart, Part } from '../../world/dungeonParts';
import type { Prop } from '../../world/props';
import { WALL } from './walls';

/** The room of a dungeon that is drawn as the crypt, if it has one. */
export const cryptOf = (d: DungeonLayout): RoomLayout | undefined => d.rooms.find((r) => r.def.boss?.[0] === CRYPT.boss);

export const within = (r: RoomLayout, x: number, z: number): boolean => Math.abs(x - r.x) < r.half && Math.abs(z - r.z) < r.half;

type Drawn = { part: Part; index: number };
const INTO = 0.1; // metres a neighbour's wall still runs into the crypt's, so that no light shows between them

/** A neighbour's wall cut back to where it goes into the crypt's; null where it is the crypt's own wall. */
function cutAt(p: BoxPart, r: RoomLayout): BoxPart | null {
  const out = r.half + WALL.thick / 2;
  const span = (a: 'x' | 'z'): [number, number] => [p.min[a] - r[a], p.max[a] - r[a]];
  const [x, z] = [span('x'), span('z')];
  const inside = ([lo, hi]: [number, number]): boolean => lo > -out - 0.05 && hi < out + 0.05;
  const meets = ([lo, hi]: [number, number]): boolean => lo < out - INTO && hi > INTO - out;
  if (inside(x) && inside(z)) return null;
  if (!meets(x) || !meets(z)) return p;
  const a = inside(x) ? 'z' : 'x';
  const cut: BoxPart = { ...p, min: { ...p.min }, max: { ...p.max } };
  const [lo, hi] = span(a);
  if (hi > out) cut.min[a] = Math.max(cut.min[a], r[a] + out - INTO);
  else if (lo < -out) cut.max[a] = Math.min(cut.max[a], r[a] - out + INTO);
  return cut;
}

/** A dungeon's parts as they are drawn about its crypt. */
export function aboutCrypt(r: RoomLayout, seen: readonly Drawn[]): Drawn[] {
  return seen.flatMap(({ part, index }) => {
    if (part.room === r.index) return [];
    if (part.shape !== 'box' || part.look !== 'wall') return [{ part, index }];
    const cut = cutAt(part, r);
    return cut ? [{ part: cut, index }] : [];
  });
}

/** Those he has looked at, to the simulation (data/setKits.ts). */
const LOOKED_AT: ReadonlySet<string> = new Set(['petrified', 'tyog']);
export const isPetrified = (p: Prop): boolean => !!p.set && LOOKED_AT.has(p.set.id);

/** Whether a prop of the dungeon's is the crypt's to draw, in its own stone and by its own fire: its people, and the trap-door. */
export const isCrypts = (r: RoomLayout, p: Prop): boolean => within(r, p.x, p.z) && (isPetrified(p) || p.set?.id === 'trapdoor');
