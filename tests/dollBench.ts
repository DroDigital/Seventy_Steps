/** Lets a creature's body fall headless, for the tests of the physics of the slain (docs/IMPACT.md §1): its model posed by a clip, struck, and stepped. */

import { createRng, type Rng } from '../src/core/rng';
import { bodyOf } from '../src/data/bodies';
import { matterOf } from '../src/data/impact';
import { getEntity } from '../src/data/registry';
import { createPose, createScratch, boneMatrices, sampleClip } from '../src/render/models/modelPose';
import { createDoll, type Doll } from '../src/render/physics/doll';
import { dollPlan } from '../src/render/physics/dollPlan';
import { createFallen, type Fallen } from '../src/render/physics/fallen';
import type { Game } from '../src/systems/components';
import type { Collider } from '../src/world/colliders';
import { modelOf } from './modelRig';

/** A world of a field and what stands in it, and nobody there. */
export function field(ground: (x: number, z: number) => number = () => 0, colliders: Collider[] = []): Game {
  const none = new Map();
  return { overworld: null, reality: { flood: 0, floodAt: null }, world: { ground, colliders, off: new Set(), contain: () => undefined }, ecs: { c: { transform: none, body: none, actor: new Map(), dead: new Map(), phantom: new Map(), layer: new Map() } } } as unknown as Game;
}

export interface Fall { doll: Doll; f: Fallen; /** `rate`: pictures a second. */ step(seconds: number, each?: (t: number) => void, rate?: number): void; scale: number; height: number; clock: { now: number } }

/**
 * Tells at each call, once a picture, how fast the quickest of `bodies` has truly gone since the last, m/s. Not `linvel()`: in one cut of some hundreds
 * the solver's own number for a hand that meets the floor is 13 to 25 for one step, in which it goes 2 cm, and the rein (doll.ts) has it before the
 * next (2026-12-30, when `npm run check` failed by it). What truly goes too fast is rare, and only many falls show it: one of some hundreds, or of fifty for a
 * winged hybrid, until 2027-01-01 (docs/IMPACT.md, "A step is never cut in two").
 */
export function pace(bodies: readonly { worldCom(): { x: number; y: number; z: number } }[], rate = 60): () => number {
  let last = bodies.map((b) => b.worldCom());
  return () => {
    const now = bodies.map((b) => b.worldCom());
    const most = Math.max(...now.map((p, i) => Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z) * rate));
    last = now;
    return most;
  };
}

/** Lets `id` fall. `over`: it dies where that one lies. `rng`: its chance; the same seed is the same fall. */
export function fell(id: string, clip = 'idle', frame = 0, g: Game = field(), over?: Fall, rng: Rng = createRng(1)): Fall | null {
  const def = getEntity(id)!;
  const model = modelOf(def.model!.asset);
  const plan = dollPlan(model);
  if (!plan) return null;
  const f = over?.f ?? createFallen(g);
  const n = model.bones.length;
  const [pose, s, own] = [createPose(n), createScratch(n), createPose(n)];
  sampleClip(model.clips.get(clip) ?? model.clips.get('stand') ?? [...model.clips.values()][0], frame, pose);
  const scale = bodyOf(def).height / model.height;
  boneMatrices(model, pose, { x: 0, y: g.world.ground(0, 0), z: 0, yaw: 0, scale }, s, new Float32Array(n * 12), 0);
  const death = model.clips.get('death');
  const doll = createDoll(f, {
    plan, bones: n, rest: (b) => model.bones[b].at, now: { wq: s.wq.slice(), wp: s.wp.slice() }, dt: 0, scale, matter: matterOf(id), ground: (x, z) => g.world.ground(x, z), parent: (b) => model.bones[b].parent,
    dying: (t) => (death ? (sampleClip(death, t * 60, own), own.rot) : null), rng,
  });
  const clock = over?.clock ?? { now: 0 };
  if (!over) f.update(0);
  return {
    doll, f, clock, scale, height: bodyOf(def).height,
    step(seconds, each, rate = 60) {
      for (const end = clock.now + seconds; clock.now < end - 1e-6;) {
        clock.now += 1 / rate;
        f.update(clock.now);
        each?.(clock.now);
      }
    },
  };
}
