/**
 * What a body gives the air (round 83; render only, read-only on the simulation): in the cold (snow underfoot) every body near the
 * investigator breathes out a small pale cloud, now and then, at its mouth, and the people and creatures keep to their own beat; and
 * a body running hard over dry ground (sand, dirt, gravel) kicks up a puff of dust at its heels at each stride, unless the ground
 * is soaked. A spectre, a flyer and a form drawn outside the world have no breath or dust; nothing hidden or unseen gives any (render/traceless.ts).
 * 2026-12-02: a body drawn as its model raises its dust where its clips set a hand or a foot down (render/models/modelSteps.ts), not by the clock.
 */

import type * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { BODY_AIR } from '../data/fxTuning';
import { getRegion } from '../data/regions';
import { SIM } from '../data/tuning';
import type { Game } from '../systems/components';
import { BODY_MATTER } from '../data/bodyLight';
import { MODEL_STEPS, stepReader } from './models/modelSteps';
import type { Particles } from './particles';
import { leavesNone } from './traceless';
import { wetness } from './wetness';

const DUSTY = new Set(['sand', 'dirt', 'gravel']);
const DUST = [0.42, 0.4, 0.36] as const;

export interface CreatureAir {
  update(at: THREE.Vector3, time: number, alpha: number, enclosed: boolean): void;
}

/** Seconds between one breath and the next, of the body `id`: each has its own. */
export const breathGap = (id: Entity): number => BODY_AIR.breathSeconds[0] + (BODY_AIR.breathSeconds[1] - BODY_AIR.breathSeconds[0]) * ((id * 0.6180339887) % 1);

/** Whether the ground of a region is cold (snow) and whether dry and dusty. */
export const groundOf = (region: string | null): { cold: boolean; dusty: boolean } => {
  const texture = getRegion(region ?? '')?.biome.texture;
  return { cold: texture === 'snow', dusty: !!texture && DUSTY.has(texture) };
};

export function createCreatureAir(g: Game, particles: Particles): CreatureAir {
  const [breathAt, dustAt] = [new Map<Entity, number>(), new Map<Entity, number>()];
  const contacts = stepReader(); // where a body drawn as its model sets a foot down
  const puff = (x: number, y: number, z: number, yaw: number, size: number): void => particles.spawn({ x, y, z, vx: -Math.sin(yaw) * 0.6, vy: 0.4, vz: -Math.cos(yaw) * 0.6, life: 0.8, size, grow: 2.4, color: DUST, alpha: 0.3, drag: 1.4 });
  const bigOf = (height: number): number => Math.min(3, Math.max(0.5, height / 1.8));
  return {
    update(at, time, alpha, enclosed) {
      const stepped = contacts(time); // (read every frame, so none waits for the next)
      if (enclosed || !g.overworld) return;
      const { cold, dusty } = groundOf(g.overworld.region);
      const dry = dusty && wetness.value < 0.35;
      if (!cold && !dry) return;
      const c = g.ecs.c;
      for (const [id, body] of c.body) {
        const tr = c.transform.get(id);
        if (!tr) continue;
        if (id === g.player.id) continue; // (the investigator's own breath and puffs are round 80's: render/atm/steps.ts, render/breath.ts)
        if (leavesNone(g, id)) continue;
        const [x, z] = [tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha];
        const d = Math.hypot(x - at.x, z - at.z);
        const big = bigOf(body.height);
        const yaw = tr.yaw;
        if (cold && d <= BODY_AIR.reach && time >= (breathAt.get(id) ?? time + breathGap(id) * ((id * 0.7548776662) % 1))) {
          breathAt.set(id, time + breathGap(id));
          const b = BODY_AIR.breath;
          particles.spawn({
            x: x + Math.sin(yaw) * body.radius * 0.9, y: tr.pos.y + body.height * 0.82, z: z + Math.cos(yaw) * body.radius * 0.9,
            vx: Math.sin(yaw) * 0.45, vy: 0.22, vz: Math.cos(yaw) * 0.45, life: b.seconds, size: b.size * big, grow: b.grow, color: b.color, alpha: b.alpha, drag: 0.9,
          });
        } else if (cold && !breathAt.has(id)) breathAt.set(id, time + breathGap(id) * ((id * 0.7548776662) % 1));
        const speed = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz;
        if (dry && !MODEL_STEPS.own.has(id) && d <= BODY_AIR.dustReach && speed >= BODY_AIR.dustSpeed && time >= (dustAt.get(id) ?? 0)) {
          dustAt.set(id, time + BODY_AIR.dustSeconds);
          puff(x, tr.pos.y + 0.08, z, yaw, 0.3 * big);
        }
      }
      if (dry) for (const s of stepped) { // a body drawn as its model: at each hand or foot it sets down running hard
        const [tr, body] = [c.transform.get(s.id), c.body.get(s.id)];
        if (!tr || !body || leavesNone(g, s.id) || Math.hypot(s.x - at.x, s.z - at.z) > BODY_AIR.dustReach || Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz < BODY_AIR.dustSpeed) continue;
        puff(s.x, g.world.ground(s.x, s.z, s.y) + 0.06, s.z, s.yaw, 0.3 * bigOf(body.height) * BODY_MATTER.stepDust);
      }
      for (const m of [breathAt, dustAt]) for (const id of m.keys()) if (!c.body.has(id)) m.delete(id);
    },
  };
}
