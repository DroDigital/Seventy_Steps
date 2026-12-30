/**
 * The weapon as it is drawn, for what a blow does to a body (docs/IMPACT.md §3). The simulation strikes with a wide sweep at one height and stops
 * both as soon as that comes near; the picture brings the weapon home in that stop (blowLands.ts). A wound belongs where the edge is then seen
 * to be, and its blood goes the way the edge goes: so the line of the weapon is taken from his clip at the frame it lands, with the stretch
 * of it that is at the foe and the way it moves there. Nothing of the game reads it.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { segSegDist2, type V3 } from '../core/geom';
import type { MoveDef } from '../data/moves';
import { COMBAT } from '../data/tuning';
import type { Actor, Game } from '../systems/components';
import { landsAt, stillToGo } from './blowLands';
import { clipOf, clipTime, newPose, sampleClip } from './playerClips';
import { bodyOf, newBody } from './playerRig';
import { lineOf } from './weaponGround';

/** The whole of a weapon as it lands: its line from his hand to its end, in the world, and the way it goes there (unit). The two make the plane it cuts in. */
export interface Edge { from: V3; to: V3; way: V3 }

export interface DrawnBlade {
  points: number[]; // x, y, z of each point of the stretch of it that is at the foe, in the world
  way: V3 | null; // the way that stretch goes, a unit vector; null: it stands still
  from: V3; // the line of the whole of it, from his hand...
  to: V3; // ...to its end
}

const FROM = 0.3; // the share of the line from his hand to its end that is haft or hilt
const STEPS = 12; // points looked at along the rest
const STRETCH = 0.1; // metres nearer or further than the nearest of them that still belong to the stretch that is there
const STILL = 0.02; // metres in two frames under which it has no way of its own

const [pose, body] = [newPose(), newBody()];
const [hilt, end, was, is] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** The line of the weapon `id` strikes with, from his hand to its end, in the world, as his move is drawn at the frame `shown`; false: he has no such move drawn. */
export function bladeLine(g: Game, id: Entity, weapon: string, a: Actor, def: MoveDef, shown: number, from: THREE.Vector3, to: THREE.Vector3): boolean {
  const tr = g.ecs.c.transform.get(id);
  const clip = a.move === null ? undefined : clipOf(weapon, a.move);
  if (!clip || !tr) return false;
  lineOf(bodyOf(sampleClip(clip, clipTime(clip, def, shown), pose), body), weapon, from, to);
  const on = stillToGo(def, a.frame, shown);
  const [s, c] = [Math.sin(tr.yaw), Math.cos(tr.yaw)];
  for (const p of [from, to]) {
    const { x, y } = p;
    const z = p.z + on;
    p.set(tr.pos.x + x * c + z * s, tr.pos.y + y, tr.pos.z - x * s + z * c);
  }
  return true;
}

/** Where the weapon of `id` is, and how it goes, as its blow is seen to land on `foe`; null: nothing of it is drawn. */
export function drawnBlade(g: Game, id: Entity, foe: Entity, weapon: string, a: Actor, def: MoveDef): DrawnBlade | null {
  const [at, size] = [g.ecs.c.transform.get(foe), g.ecs.c.body.get(foe)];
  if (!at || !size || !def.hit || a.move === null) return null;
  const lands = landsAt(g, id, foe, weapon, a.move, def, a.frame);
  if (!bladeLine(g, id, weapon, a, def, lands, hilt, end)) return null;
  const [from, to] = [{ x: hilt.x, y: hilt.y, z: hilt.z }, { x: end.x, y: end.y, z: end.z }];
  const foot = { x: at.pos.x, y: at.pos.y + Math.min(size.radius, COMBAT.foot), z: at.pos.z };
  const top = { x: at.pos.x, y: at.pos.y + Math.max(size.height - size.radius, COMBAT.foot), z: at.pos.z };
  const shares = Array.from({ length: STEPS }, (_, i) => FROM + ((1 - FROM) * i) / (STEPS - 1));
  const gaps = shares.map((k) => {
    was.lerpVectors(hilt, end, k);
    return Math.sqrt(segSegDist2(was, was, foot, top));
  });
  const least = Math.min(...gaps);
  const there = shares.filter((_, i) => gaps[i] < least + STRETCH);
  const points = there.flatMap((k) => is.lerpVectors(hilt, end, k).toArray());
  const middle = there[there.length >> 1];
  const [before, next] = [Math.max(0, lands - 1), Math.min(def.frames - 1, lands + 1)];
  bladeLine(g, id, weapon, a, def, before, hilt, end);
  was.lerpVectors(hilt, end, middle);
  bladeLine(g, id, weapon, a, def, next, hilt, end);
  is.lerpVectors(hilt, end, middle).sub(was);
  const gone = is.length();
  return { points, way: gone > STILL ? { x: is.x / gone, y: is.y / gone, z: is.z / gone } : null, from, to };
}
