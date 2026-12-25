/**
 * Ghatanothoa's hall as it is drawn (2026-12-22, asked: "make the whole boss room look better as well"; data/yaddithGho.ts): the crypt on
 * Yaddith-Gho, in place of the kit's walls, floor and pillars (crypt.ts). Render only: what stands, blocks and is walked on is the
 * dungeon's own, and its set's (data/hallSetsFar.ts).
 */

import type * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { V3 } from '../../core/geom';
import { CRYPT } from '../../data/yaddithGho';
import { DUNGEON } from '../../data/tuning';
import type { Part } from '../../world/dungeonParts';
import type { RoomLayout } from '../../world/dungeonKit';
import type { Prop } from '../../world/props';
import { cutCarvings, hangPanels, raiseSlab, type Sheet } from './carvings';
import { isPetrified, within } from './crypt';
import { layDoorway } from './doorway';
import { kindle, layFlags, seamsOf } from './floor';
import { bakeGlow, prism, stonework, times, toneOf, v, type Stonework } from './mason';
import { cutPosture, postureOf, setPetrified } from './petrified';
import { layColumns, layPier, layWall, WALL_SIDES } from './walls';

export interface HallPieces {
  stone: THREE.BufferGeometry;
  carved: THREE.BufferGeometry;
  fire: THREE.BufferGeometry;
  sheet: Sheet;
}

/** The hall's geometry, a wall or a picture at a time; `parts` and `decor` are the dungeon's. */
export function* hallPieces(room: RoomLayout, parts: readonly Part[], decor: readonly Prop[]): Generator<void, HallPieces> {
  const { seed } = CRYPT;
  const rng = createRng(seed);
  const mid: V3 = { x: room.x, y: room.level, z: room.z };
  const at = { x: Math.round(room.x / 2) * 2, z: Math.round(room.z / 2) * 2 };
  const [stone, carved] = [stonework(at), stonework(at)];
  const sheet = yield* cutCarvings();
  const under = yield* kindle(room);
  yield;
  yield* layFlags(stone, under.plan, room.half - DUNGEON.wall / 2, mid, createRng(seed + 1));
  yield;
  for (const side of WALL_SIDES) {
    yield* layWall(stone, side, room.half, mid, side === 'door' ? [{ u0: -DUNGEON.door / 2 - 0.25, u1: DUNGEON.door / 2 + 0.25, top: DUNGEON.lintel + 0.35 }] : [], rng);
    yield;
  }
  layDoorway(stone, room.half, mid, createRng(seed + 2));
  hangPanels(carved, stone, sheet, room.half, mid, seed);
  yield;
  for (const p of parts) {
    if (p.shape === 'cyl') {
      if (p.look === 'pillar' && within(room, p.x, p.z)) layColumns(stone, p.x, mid.y, p.z, p.radius, p.y1 - mid.y, rng);
      continue;
    }
    const [x, z, wide] = [(p.min.x + p.max.x) / 2, (p.min.z + p.max.z) / 2, Math.max(p.max.x - p.min.x, p.max.z - p.min.z)];
    if (p.look === 'wall' && wide <= 2 && within(room, x, z)) layPier(stone, x, mid.y, z, wide, 5.4 + rng() * 2.6, rng);
  }
  yield;
  for (const p of decor) {
    if (!within(room, p.x, p.z)) continue;
    if (p.set?.id === 'trapdoor') throwDoor(carved, stone, sheet, p, createRng(seed + 3));
    if (!isPetrified(p)) continue;
    yield* cutPosture(postureOf(p));
    setPetrified(stone, postureOf(p), v(p.x, p.y, p.z), p.yaw, p.set?.scale ?? 1, times(CRYPT.stone.flesh, 0.9 + rng() * 0.2));
    yield;
  }
  const [whole, cut] = [stone.done(), carved.done()];
  yield;
  return { stone: yield* bakeGlow(whole, under.burners), carved: yield* bakeGlow(cut, under.burners), fire: seamsOf(under.plan, mid), sheet };
}

/** The trap-door where it fell, and what holds it up: broken prisms under its back, all within the ground its piece takes up. */
function throwDoor(carved: Stonework, stone: Stonework, sheet: Sheet, p: Prop, rng: () => number): void {
  const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const at = (across: number, out: number, up: number): V3 => v(p.x + cos * across + sin * out, p.y + up, p.z - sin * across + cos * out); // in the piece's own frame, `out` toward the hall's middle
  raiseSlab(carved, stone, sheet, at(0, p.d, 0), v(-sin, 0, -cos));
  const lay = (across: number, deep: number, up: number, long: number, turn: number, lift: number): void => // a broken prism by its middle
    prism(stone, at(across - (Math.cos(turn) * long) / 2, deep - (Math.sin(turn) * long) / 2, up - lift), at(across + (Math.cos(turn) * long) / 2, deep + (Math.sin(turn) * long) / 2, up + lift), 0.27 + rng() * 0.04, rng, toneOf(rng));
  for (const [deep, up] of [[-0.98, 0.24], [-0.46, 0.27], [-0.84, 0.74], [-0.42, 0.79], [-0.72, 1.22]]) {
    for (const side of [-1, 1]) lay(side * (1.1 + rng() * 0.15), deep + (rng() - 0.5) * 0.08, up + (rng() - 0.5) * 0.06, 2.1 + rng() * 0.5, (rng() - 0.5) * 0.16, (rng() - 0.5) * 0.1);
  }
  for (let k = 0; k < 5; k++) lay((rng() - 0.5) * 3.2, -0.5 + (rng() - 0.5) * 0.5, 1.45 + rng() * 0.75, 0.9 + rng() * 0.8, (rng() - 0.5) * 1.3, (rng() - 0.5) * 0.7); // and more flung on them
}
