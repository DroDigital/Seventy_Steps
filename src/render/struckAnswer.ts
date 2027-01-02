/**
 * The investigator's answer to a blow, for one figure (docs/IMPACT.md §4): what has come to him is laid into his body's springs (struckBody.ts), they are stepped by what he is doing, and laid on
 * his pose. Whose hands are free for it, and how much of it a roll, a swing or a saddle lets be seen, is said here. Called by actorViews.ts for him and for a companion alike.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { AIL_CARRY } from '../data/ailLook';
import type { MoveDef } from '../data/moves';
import type { AilShares } from './ailShown';
import { carriageOf, newCarriage, type Carriage } from './ails/carriage';
import type { Figure } from './figures';
import type { Ground } from './gait';
import type { Footing } from './playerFooting';
import { calm, layStruck, newStruckBody, stepStruck, takeBlow, type Doing, type StruckBody, type Taken } from './struckBody';
import type { StruckHim } from './struckHim';
import type { Felt } from './struckRead';

export interface Answer { body: StruckBody; carriage?: Carriage }
export const newAnswer = (): Answer => ({ body: newStruckBody() });

export interface Manner {
  dt: number;
  time: number;
  halted: boolean; // he and the one who struck him are stopped for the blow
  still: boolean; // stone, a fall, a scene: he is as he is posed
  move: string | null;
  def?: MoveDef;
  guard: boolean;
  kneel: number;
  seated: boolean;
  speed: number;
  phase: number;
  footing?: Footing;
  weapon: string;
  ground?: Ground;
  snow: number;
  ails?: Readonly<AilShares>; // what of each affliction is to be seen on him (ailShown.ts)
  seed?: number; // 0..1: whose body it is, for no two to shiver in step
}

/** In a blow's stop he has begun to go with it already, slowly. */
const STOPPED = 0.4;

export function doingOf(m: Pick<Manner, 'move' | 'def' | 'guard' | 'kneel' | 'seated'>): Doing {
  const { move, def } = m;
  if (move === 'death' || def?.hold) return 'fallen';
  if (m.seated) return 'seated';
  if (move && def) {
    if (move === 'stagger' || move === 'guardBreak' || move === 'parried') return 'reeling';
    if (def.walk) return 'walkOn';
    return def.motion && !def.hit ? 'tumbling' : 'busy';
  }
  if (m.kneel > 0.05) return 'kneeling';
  return m.guard ? 'guard' : 'carried';
}

/** His legs give or are thrown as fast as in a lunge: his coat is kept out by them as it is then (playerCloth.ts). */
export const legsThrown = (a?: Answer): boolean => !!a?.body.awake && (a.body.buckle[0].k > 0.02 || a.body.buckle[1].k > 0.02 || a.body.fold.k > 0.02 || a.body.coming.length > 0);

const [back, at, dir] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];

/** A blow of the feed, in his own frame. */
function own(f: Figure, s: { zone: Taken['zone']; at: V3; dir: V3; weight: number; guarded: boolean; jolt?: boolean }): Taken {
  back.copy(f.root.quaternion).invert();
  at.set(s.at.x, s.at.y, s.at.z).sub(f.root.position).applyQuaternion(back);
  dir.set(s.dir.x, s.dir.y, s.dir.z).applyQuaternion(back);
  return { zone: s.zone, at, dir, weight: s.weight, guarded: s.guarded, jolt: s.jolt };
}

/** Which of his hands may leave what it is at: his left, unless it is working something; a stick's sheath he keeps in it, and holds his arm to him with it. */
function handsOf(f: Figure, weapon: string): { hands: [number, number]; full: [boolean, boolean] } {
  const props = f.held?.props ?? [];
  const sheath = props.includes('sheath');
  const works = props.some((p) => p !== 'sheath');
  return { hands: [1, works ? 0 : weapon === 'axe' ? 0.85 : 1], full: [!f.held?.bare, sheath] };
}

export function answerStruck(a: Answer, f: Figure, felt: readonly Felt[], landed: readonly StruckHim[], m: Manner): void {
  const { body } = a;
  if (m.still) {
    if (body.awake) calm(body);
    return;
  }
  for (const s of felt) if (s.jolt) takeBlow(body, f, own(f, s));
  for (const s of landed) takeBlow(body, f, own(f, s));
  const ill = m.ails && Math.max(m.ails.bleed, m.ails.poison, m.ails.burn, m.ails.frost, m.ails.delirium) >= AIL_CARRY.least ? m.ails : null;
  body.ails = ill && carriageOf(ill, body.clock, m.seed ?? 0, a.carriage ??= newCarriage());
  if (ill) body.awake = true;
  if (!body.awake) return;
  stepStruck(body, m.halted ? m.dt * STOPPED : m.dt, doingOf(m), m.speed, m.phase);
  layStruck(f, body, { footing: m.footing, weapon: m.weapon, ground: m.ground, snow: m.snow, seated: m.seated, ...handsOf(f, m.weapon) });
}
