/**
 * The footfalls of the great (round 83; render only, read-only on the simulation): a colossus, or any horror
 * that is fought, that walks leaves a ring of dust at each stride of its own length and the ground answers
 * with a small jolt in the camera, by how near the investigator is (render/presence.ts `felt`). They stand
 * still, and nothing is let go; one that is far, hidden, dead or in the air gives none (`traceless.ts`), nor does a room under a roof.
 * 2026-12-24, the weight pass: a body drawn as its model gives them where its clip sets a foot down and on that frame
 * (render/models/modelSteps.ts), a hand's lighter than a foot's; one whose clips set none down (a serpent, a slug, a mass that flows) raises
 * its dust as it goes and shakes nothing.
 */

import type * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { BOSS_PRESENCE } from '../data/fxTuning';
import { SIM } from '../data/tuning';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { MODEL_STEPS, stepReader } from './models/modelSteps';
import type { Particles } from './particles';
import { presenceOf } from './presence';
import { leavesNone } from './traceless';

const DUST = [0.42, 0.4, 0.36] as const;

export interface Footfalls {
  /** `time`: the render second, by which a model's contacts are read. */
  update(at: THREE.Vector3, alpha: number, enclosed: boolean, time?: number): void;
}

export function createBossFootfalls(g: Game, particles: Particles, felt: (p: V3, strength: number, reach: number) => void): Footfalls {
  const walked = new Map<Entity, { run: number; side: number; frame: number }>(); // (the sim tick each was last seen at: a stride is counted in the world's ticks, not in the frames drawn, which a display's rate sets)
  const contacts = stepReader();
  const footed = new Map<Entity, number>(); // the bodies whose clips set their feet down, and when each last shook the ground (one of many soles, once in a while)
  const c = g.ecs.c;
  const great = (id: Entity): boolean => {
    const body = c.body.get(id);
    return !!body && id !== g.player.id && c.transform.has(id) && c.actor.has(id) && (body.height >= BOSS_PRESENCE.height || c.fight.has(id)) && !leavesNone(g, id) && (c.health.get(id)?.hp ?? 0) > 0 && !!creatureOf(g, id); // (leavesNone: one that hovers, a spectre or a form drawn outside the world has no ground to stamp on)
  };
  /** A foot set down at `p`: its ring of dust, and the ground answering, `share` of a whole footfall's (0: it presses nothing). */
  const footfall = (id: Entity, p: V3, broad: number, at: THREE.Vector3, share: number): void => {
    const body = c.body.get(id)!;
    const tr = c.transform.get(id)!;
    const k = presenceOf(Math.hypot(tr.pos.x - at.x, tr.pos.z - at.z) - body.radius, body.height);
    if (k < BOSS_PRESENCE.least) return;
    const n = Math.round((3 + 7 * k) * (0.5 + 0.5 * share));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const out = 0.9 + body.radius * 0.25;
      particles.spawn({ x: p.x + Math.sin(a) * broad, y: p.y + 0.12, z: p.z + Math.cos(a) * broad, vx: Math.sin(a) * out, vy: 0.35 + Math.random() * 0.5, vz: Math.cos(a) * out, life: 1.1 + Math.random() * 0.7, size: 0.35 + 0.08 * body.height, grow: 2.6, color: DUST, alpha: 0.3, gravity: -0.05, drag: 1.3 });
    }
    if (share > 0) felt(p, BOSS_PRESENCE.shake * Math.min(1.6, body.height / 8) * k * share, 24 + body.height);
  };
  return {
    update(at, alpha, enclosed, time = 0) {
      const stepped = contacts(time); // (read every frame, so none waits for the next)
      if (enclosed) return;
      for (const s of stepped) {
        const tr = c.transform.get(s.id);
        if (!tr || !great(s.id)) continue;
        const last = footed.get(s.id) ?? -Infinity;
        if (time >= last && time - last < BOSS_PRESENCE.gap) continue;
        footed.set(s.id, time);
        if (Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz < BOSS_PRESENCE.minSpeed) continue;
        footfall(s.id, { x: s.x, y: g.world.ground(s.x, s.z, s.y), z: s.z }, 0.18 * c.body.get(s.id)!.radius, at, s.fore ? BOSS_PRESENCE.fore : 1);
      }
      for (const [id, body] of c.body) {
        if (!great(id) || footed.has(id)) continue;
        const tr = c.transform.get(id)!;
        const speed = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz;
        const walk = walked.get(id) ?? { run: 0, side: 1, frame: g.frame };
        walked.set(id, walk);
        const ticks = Math.min(4, g.frame - walk.frame); // (since it was last drawn; none while the world is held: a cutscene, the pause)
        walk.frame = g.frame;
        if (speed < BOSS_PRESENCE.minSpeed) {
          walk.run = 0;
          continue;
        }
        if (ticks <= 0) continue;
        walk.run += (speed / SIM.hz) * ticks;
        if (walk.run < BOSS_PRESENCE.stride * body.height) continue;
        walk.run = 0;
        walk.side = -walk.side;
        const [x, z] = [tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha];
        const own = MODEL_STEPS.own.has(id);
        const aside = own ? 0 : body.radius * 0.45 * walk.side;
        footfall(id, { x: x + Math.cos(tr.yaw) * aside, y: tr.pos.y, z: z - Math.sin(tr.yaw) * aside }, 0.4 * body.radius, at, own ? 0 : 1); // the foot to its right (yaw 0 faces +z) is (-cos, sin)
      }
      for (const m of [walked, footed]) for (const id of m.keys()) if (!c.body.has(id)) m.delete(id);
    },
  };
}
