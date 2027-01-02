/**
 * A blow seen to land (2026-12-24). The simulation counts one as soon as its sweep, as wide as a man, comes near a foe, and stops them both for a few frames (combat.ts). The picture stopped with it: his
 * axe hung in the air behind his shoulder with the foe struck already, and came down only afterwards. In that stop the picture goes on, no faster than ever, to the frame his weapon is at the one it struck,
 * and waits there till the simulation has come as far. Nothing of the game reads it.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { segSegDist2 } from '../core/geom';
import type { MoveDef } from '../data/moves';
import { COMBAT, SIM } from '../data/tuning';
import type { Actor, Game } from '../systems/components';
import { covered } from '../systems/travel';
import { clipOf, clipTime, newPose, sampleClip } from './playerClips';
import { bodyOf, newBody } from './playerRig';
import { lineOf } from './weaponGround';

/** What a figure's view keeps of the blow it draws: the simulation's frame of it the picture before, how many it has struck, the frame it was last drawn at since, the one it lands at, and whether this picture went on toward that. */
export interface Landing {
  move: string | null;
  frame: number;
  struck: number;
  at: number;
  lands: number;
  time: number;
  on: boolean;
}

export const newLanding = (): Landing => ({ move: null, frame: 0, struck: 0, at: 0, lands: 0, time: 0, on: false });

/** The frame of a move to draw, where `frame` is the simulation's: that, or in a blow that has landed the one it is seen to land at. */
export function landing(l: Landing, g: Game, id: Entity, weapon: string, a: Actor, def: MoveDef, frame: number, time: number): number {
  const gone = Math.max(0, time - l.time) * SIM.hz;
  if (a.move !== l.move || frame < l.frame || !a.hits.size) l.struck = l.at = 0; // (another blow, or none struck yet)
  [l.move, l.frame, l.time, l.on] = [a.move, frame, time, false];
  if (!def.hit || !a.hits.size) return frame;
  if (a.hits.size !== l.struck) {
    l.struck = a.hits.size;
    l.at = Math.max(l.at, frame);
    l.lands = a.hitstop > 0 ? landsAt(g, id, [...a.hits].at(-1)!, weapon, a.move!, def, l.at) : l.at; // (one who rolled through it stops nothing)
  } else {
    const was = l.at;
    l.at = Math.min(l.lands, l.at + gone);
    l.on = l.at > was && l.at > frame;
  }
  return Math.max(frame, l.at);
}

const [pose, body] = [newPose(), newBody()];
const [hilt, end] = [new THREE.Vector3(), new THREE.Vector3()];

/** The frame from `from` on, within the blow's window, at which the weapon comes to `foe`, or as near as it goes. */
export function landsAt(g: Game, id: Entity, foe: Entity, weapon: string, move: string, def: MoveDef, from: number): number {
  const { transform, body: bodies } = g.ecs.c;
  const [me, at, size, clip] = [transform.get(id), transform.get(foe), bodies.get(foe), clipOf(weapon, move)];
  if (!me || !at || !size || !clip) return from;
  const [dx, dz, s, c] = [at.pos.x - me.pos.x, at.pos.z - me.pos.z, Math.sin(me.yaw), Math.cos(me.yaw)];
  const [x, y, z] = [dx * c - dz * s, at.pos.y - me.pos.y, dx * s + dz * c]; // (from where he stands and faces)
  const [low, high] = [{ x, y: y + Math.min(size.radius, COMBAT.foot), z }, { x, y: y + Math.max(size.height - size.radius, COMBAT.foot), z }];
  let [best, near] = [from, Infinity];
  for (let t = from; t <= def.hit!.window[1] && near > 0; t++) {
    lineOf(bodyOf(sampleClip(clip, clipTime(clip, def, t), pose), body), weapon, hilt, end);
    const gap = Math.sqrt(segSegDist2(hilt, end, low, high)) - size.radius;
    if (gap < near) [best, near] = [t, gap];
  }
  return best;
}

/** Metres a step of his has yet to carry him at the frame `now` to be where the picture has him, at `shown`. */
export function stillToGo(def: MoveDef, now: number, shown: number): number {
  const m = def.motion;
  if (!m || m.dir !== 'facing' || shown <= now) return 0;
  const at = (f: number): number => covered((f - m.window[0]) / (m.window[1] - m.window[0]), m.ease);
  return m.distance * (at(shown) - at(now));
}
