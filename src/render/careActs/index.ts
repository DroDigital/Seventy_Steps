/**
 * How everybody in a care's scene moves (2026-12-29; docs/IN_YOUR_CARE.md 4.6): what the systems say is so (systems/careBeat.ts: a word for each body, and a hand that is held
 * out) made into bodies that do it. One file a person in this folder. An act here is not the one they stand at in their own place (render/personActs/): it is had only while there
 * is a beat for them, or a hand, and gives them back to their walk or their stand as it leaves off. render/actorViews.ts drives it, after everybody's own pose and before
 * the breeze on their cloth. Render only, read-only on the simulation.
 */

import * as THREE from 'three';
import type { Entity } from '../../core/ecs';
import { SIM } from '../../data/tuning';
import { beatOf } from '../../systems/careBeat';
import type { Game } from '../../systems/components';
import type { Figure } from '../figures';
import type { Ground } from '../gait';
import { civilMan } from './civilMan';
import { heldOut, newHandLife, type HandLife, type HandOut } from './hand';
import { Played } from './played';
import { surveyor } from './surveyor';
import type { CareAct, CareMoment, MakeCareAct } from './types';
import { zadok } from './zadok';

/** Whose acts are made. Whoever is not here stands and walks as everybody does, and still answers to a hand. */
export const CARE_ACTS: Readonly<Record<string, MakeCareAct>> = { zadok, civil_man: civilMan, surveyor };

/** ...and who has something of their act about them whatever they are at (a hat that is no part of the body): made as soon as they are drawn. */
const ALWAYS: ReadonlySet<string> = new Set(__DEMO__ ? [] : ['civil_man']);

interface Player {
  figure: Figure;
  act: CareAct;
}

export interface CareCast {
  /** Whoever of the people is drawn: posed on, if they have a part in the scene. How far they are at it, 0 to 1. */
  pose(id: Entity, who: string, f: Figure, m: { time: number; dt: number; speed: number; ground?: Ground }): number;
  /** The hand that `id`, an investigator, holds out, or is drawing back: what render/careHand.ts lays over the rest of him. */
  hand(id: Entity, f: Figure, time: number, dt: number): HandOut | undefined;
}

export function createCareCast(g: Game): CareCast {
  const players = new Map<Entity, Player>();
  const hands = new Map<Entity, HandLife>();
  const at = new THREE.Vector3();

  /** A point of the world in the figure's own frame. */
  const own = (f: Figure, p: THREE.Vector3): THREE.Vector3 => {
    const { position: o, scale, rotation } = f.root;
    const [s, c, x, z] = [Math.sin(rotation.y), Math.cos(rotation.y), p.x - o.x, p.z - o.z];
    return p.set((x * c - z * s) / scale.x, (p.y - o.y) / scale.y, (x * s + z * c) / scale.z);
  };

  return {
    pose(id, who, f, m) {
      const beat = beatOf(g, id);
      const theirs = g.care?.e === id;
      let p = players.get(id);
      if (p && p.figure !== f) players.delete(id), (p = undefined);
      if (!p) {
        if (!beat && !(theirs && g.care?.held) && !ALWAYS.has(who)) return 0;
        const make = CARE_ACTS[who];
        players.set(id, (p = { figure: f, act: make ? make(f) : new Played(f, {}) }));
      }
      const held = theirs ? g.care?.held : undefined;
      const life = theirs ? [...hands.values()].find((h) => h.to === id) : undefined;
      const other = (e: Entity | { x: number; z: number } | undefined): CareMoment['with'] => {
        if (typeof e === 'object') return { at: own(f, new THREE.Vector3(e.x, g.world.ground(e.x, e.z), e.z)), yaw: 0 };
        const tr = e !== undefined ? g.ecs.c.transform.get(e) : undefined;
        return tr ? { at: own(f, new THREE.Vector3(tr.pos.x, tr.pos.y, tr.pos.z)), yaw: tr.yaw - f.root.rotation.y } : null;
      };
      const me = g.ecs.c.transform.get(g.player.id);
      const moment: CareMoment = {
        time: m.time, dt: m.dt, speed: m.speed, ground: m.ground,
        is: beat?.is ?? null, since: beat ? (g.frame - beat.at) / SIM.hz : 0, began: beat?.at ?? 0,
        me: me ? own(f, new THREE.Vector3(me.pos.x, me.pos.y + 1.6, me.pos.z)) : null,
        with: other(beat?.with), and: other(beat?.and),
        hand: held ? { kind: held.kind, since: (g.frame - held.at) / SIM.hz, at: life ? own(f, at.copy(life.palm)).clone() : null } : null,
      };
      const k = p.act.pose(moment);
      if (k <= 0 && !beat && !held && !ALWAYS.has(who)) players.delete(id);
      return k;
    },
    hand(id, f, time, dt) {
      const care = g.care;
      const held = care?.held?.by === id ? care.held : undefined;
      let life = hands.get(id);
      if (!held && !life) return undefined;
      if (!life) hands.set(id, (life = newHandLife()));
      const other = care ? players.get(care.e)?.figure : undefined;
      const tr = care ? g.ecs.c.transform.get(care.e) : undefined;
      const out = heldOut(life, f, { kind: held?.kind, since: held ? (g.frame - held.at) / SIM.hz : 0, to: held ? care!.e : undefined, other, stands: tr?.pos ?? null, time, dt, own: (p) => own(f, p) });
      if (!out) hands.delete(id);
      return out;
    },
  };
}
