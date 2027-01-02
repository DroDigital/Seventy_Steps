/**
 * The one who is held, tied to what has hold of them in the picture (2026-12-29, docs/AFFLICTIONS.md §5): once they are posed, where a grip lies on them is left for the grabber's hands
 * (heldMeeting.ts, models/modelGrip.ts), and their free hand is laid on what has them: on the one of its wrists that is easiest for it to come at, and on that one for as long as it is there.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { HeldPose, HoldPoint } from '../data/holdStyles';
import type { Figure } from './figures';
import { windAbout } from './heldCoil';
import { meeting, part } from './heldMeeting';
import { holdPoints, holdWays, reachFor, type HoldPlaces } from './playerHeld';

const ARM = 0.72; // metres from his shoulder: what is farther than an arm is long he does not reach for

interface Tie {
  places?: HoldPlaces;
  ways?: HoldPlaces;
  on: HoldPoint | null; // the wrist his hand is on, by the place it holds him at
}

const ties = new WeakMap<Figure, Tie>();
const [shoulder, palm, wrist] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** The wrist that is nearest to where his hand is already, of those an arm can come at. */
function nearest(f: Figure, wrists: ReturnType<typeof meeting>['wrists']): HoldPoint | null {
  f.armL.getWorldPosition(shoulder);
  f.handL.getWorldPosition(palm);
  let [best, far]: [HoldPoint | null, number] = [null, Infinity];
  for (const [k, w] of Object.entries(wrists)) {
    wrist.set(w.x, w.y, w.z);
    const d = wrist.distanceTo(palm);
    if (d < far && wrist.distanceTo(shoulder) < ARM) [best, far] = [k as HoldPoint, d];
  }
  return best;
}

/** His body looked for as high as he has been lifted: its bones carry him up, and it stays where he stood (Cthulhu's claw had raised him out of the picture). */
function raised(f: Figure, lift: number): void {
  for (const o of f.skin?.mesh.parent?.children ?? []) {
    const mesh = o as THREE.Mesh & { boundingSphere?: THREE.Sphere };
    const own = mesh.geometry?.boundingSphere;
    if (!own) continue;
    const ball = (mesh.boundingSphere ??= own.clone());
    if (own.radius + lift / 2 <= ball.radius) continue;
    ball.radius = own.radius + lift / 2;
    ball.center.y = own.center.y + lift / 2;
  }
}

/** `f`, which is `id` and posed for this frame, tied to what holds it by its blow `move` (`held`: how), or let go of. */
export function tieHold(f: Figure, id: Entity, held: HeldPose | null, move: string | null, dt: number): void {
  const t = ties.get(f);
  if (!held) {
    windAbout(f, null, null, null, null, dt);
    if (t) {
      part(id);
      ties.delete(f);
    }
    reachFor(f, null, 0, dt); // (his hand comes away over some frames)
    return;
  }
  const tie = t ?? { on: null };
  if (!t) ties.set(f, tie);
  raised(f, held.lift);
  const m = meeting(id);
  m.on = tie.places = holdPoints(f, tie.places);
  m.out = tie.ways = holdWays(f, tie.ways);
  windAbout(f, move, held, tie.places, tie.ways, dt);
  if (!tie.on || !m.wrists[tie.on]) tie.on = nearest(f, m.wrists);
  const at = tie.on && m.wrists[tie.on];
  reachFor(f, at ? wrist.set(at.x, at.y, at.z) : null, 1, dt);
  m.wrists = {}; // (the grabber leaves them anew as it is drawn: one that is not drawn has none)
}
