/**
 * Who stands on the parapets of the Stairs of Slumber (round 104; 2027-01-02, docs/SLUMBER.md: they were squat piers of stone with a cap, and tall ones with a bowl). Every ten steps one kneels on either side
 * and holds a lamp out over the steps, as the tale's priests might have set them there. On the seventy steps they are awake. On the seven hundred the first of them nod, and the farther down one goes the more of
 * them are asleep over an empty bowl, until all are, and then some are gone. At the head of each flight two stand with a fire over their heads.
 *
 * Round 120 (asked: fewer torches, and the way down darker the deeper it goes): few of the fires burn. On the seventy steps both of a flight's bearers do and one lamp at its middle; down the first half of the
 * seven hundred, one bearer of each flight, the side alternating; below it, one on every other flight (SLUMBER.newels). Here are their places and their fires; they themselves are sculptures
 * (render/gulf/statuesPlan.ts). Render only.
 */

import { hash2 } from '../core/rng';
import type { DungeonKit } from '../data/kits';
import { DUNGEON, SLUMBER } from '../data/tuning';
import { ABYSS, stepTop } from '../world/abyssStair';
import { descentSpan } from '../world/descent';
import { roomPoint, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';
import { stepsOf } from '../world/dungeonParts';
import type { Dressed } from './dungeonDressing';
import { bowlFire, fireLight } from './fireSpot';

const EVERY = 10; // steps between two of them

/** One who holds a lamp: where (the world's frame), which way it looks, how tall it is, whether it is awake or stands at a flight's head, and whether its fire burns. */
export interface Newel { x: number; y: number; z: number; yaw: number; tall: number; kind: 'awake' | 'asleep' | 'bearer'; lit: boolean; seed: number }

/** Where each of them has its fire: over its own feet, ahead of them, and how broad, all of its height. */
export const BOWLS = { awake: { up: 0.66, on: 0.16, wide: 0.15 }, bearer: { up: 0.985, on: 0.008, wide: 0.1 } } as const;

/** Which of a flight's newel fires burn (round 120): its middle row's newel on `side` and both pylons on the seventy steps; one pylon, on `side`, down the first half; one on every other flight below. */
export function newelFires(share: number, index: number): { side: 1 | -1; middle: boolean; pylons: 0 | 1 | 2 } {
  const { light, half } = SLUMBER.newels;
  const side = index % 2 ? 1 : -1;
  if (share < light) return { side, middle: true, pylons: 2 };
  return { side, middle: false, pylons: share < half || index % 2 === 0 ? 1 : 0 };
}

/** How likely one of them is to be asleep at a share of the descent, and to be gone. */
export const asleepAt = (share: number): number => Math.min(1, Math.max(0, (share - 0.1) / 0.36));
export const goneAt = (share: number): number => Math.min(0.55, Math.max(0, (share - 0.5) * 1.3));

/** Those of a flight. */
export function newelsOf(d: DungeonLayout, r: RoomLayout): Newel[] {
  const n = stepsOf(r);
  const h = r.half;
  const u = DUNGEON.stairLane / 2 + ABYSS.rail / 2;
  const vOf = (k: number): number => -h + (2 * h * k) / n;
  const railTop = (k: number): number => {
    const g = Math.floor(k / ABYSS.run) * ABYSS.run;
    const e = Math.min(n, g + ABYSS.run);
    return Math.max(stepTop(r, g, n), stepTop(r, e - 1, n)) + ABYSS.railHeight;
  };
  const { top, bottom } = descentSpan(d);
  const shareOf = (y: number): number => Math.min(1, Math.max(0, (top - y) / Math.max(1e-6, top - bottom)));
  const fires = newelFires(shareOf(r.level), r.index);
  const all: Newel[] = [];
  const stand = (s: number, v: number, y: number, kind: Newel['kind'], tall: number, lit: boolean, seed: number): void => {
    const [p, to] = [roomPoint(r, s * (u - 0.03), v), roomPoint(r, 0, v + (kind === 'bearer' ? -1.1 : -0.55))]; // (they look a little up the stair, to whoever comes)
    all.push({ x: p.x, y, z: p.z, yaw: Math.atan2(to.x - p.x, to.z - p.z), kind, tall, lit, seed });
  };
  const rows: number[] = [];
  for (let k = EVERY / 2; k < n - 2; k += EVERY) rows.push(k + ABYSS.run / 2 - (k % ABYSS.run)); // in the middle of a run, clear of the arches at the flight's ends
  rows.forEach((mid, i) => {
    for (const s of [-1, 1]) {
      const own = (k: number): number => hash2(r.index * 16 + i * 2 + (s + 1) / 2, k, 641);
      const share = shareOf(railTop(mid));
      const lit = fires.middle && i === Math.floor(rows.length / 2) && s === fires.side;
      if (!lit && own(1) < goneAt(share)) continue;
      const asleep = !lit && own(2) < asleepAt(share);
      stand(s, vOf(mid), railTop(mid), asleep ? 'asleep' : 'awake', asleep ? 0.8 : 1.4, lit, own(3));
    }
  });
  for (const s of [-1, 1]) {
    const lit = fires.pylons === 2 || (fires.pylons === 1 && s === fires.side);
    if (lit || hash2(r.index, s + 2, 643) >= goneAt(shareOf(r.level)) * 0.8) stand(s, -h + 1.4, railTop(0), 'bearer', 2.6, lit, hash2(r.index, s + 5, 643));
  }
  return all;
}

/** A flight's fires. */
export function stairNewels(d: DungeonLayout, r: RoomLayout, kit: DungeonKit): Dressed[] {
  return newelsOf(d, r).filter((o) => o.lit).map((o) => {
    const b = BOWLS[o.kind === 'bearer' ? 'bearer' : 'awake'];
    const at = [o.x + Math.sin(o.yaw) * b.on * o.tall, o.y + b.up * o.tall, o.z + Math.cos(o.yaw) * b.on * o.tall] as const;
    const fire = bowlFire('fire', at, b.wide * o.tall, o.kind === 'bearer' ? undefined : 0.8);
    return { kind: 'glow', kit, light: { x: at[0], y: fire.at[1], z: at[2], kind: 'fire', ...fireLight(fire) } };
  });
}
