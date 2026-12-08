/**
 * The weather and the water on the creatures (round 113; render only): rain breaks on a body's head and shoulders in small bursts of
 * spray, as it breaks on the investigator's lantern and hat, and a body wading in the sea leaves rings on the water as it moves. Drawn
 * with the world's particles; read-only on the simulation. 2026-12-02: a body drawn as its model takes the rain on its own head (its
 * anchor, render/models/modelWeather.ts) and rings the water where each hand or foot comes down in it (its clips' contacts,
 * render/models/modelSteps.ts), not at a billboard's top and middle.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { BODY_MATTER } from '../data/bodyLight';
import { WORLD } from '../data/tuning';
import type { Game } from '../systems/components';
import { MODEL_PREFIX } from '../systems/creatures';
import type { BloodPools } from './bloodPools';
import { MODEL_STEPS, stepReader } from './models/modelSteps';
import type { Particles } from './particles';
import { inDungeon } from '../world/terrain';

const NEAR = 30; // metres from the camera within which any of it is drawn
const RING = [0.5, 0.56, 0.6] as const;

export interface BodyWeather {
  update(time: number, camera: { x: number; z: number }, hidden: boolean): void;
}

/** `head`: where a body drawn as its model has its head this frame (render/models/modelViews.ts), undefined for any other. */
export function createBodyWeather(g: Game, fx: Particles, marks: BloodPools, figure: (id: Entity) => { bottom: number; top: number } | undefined, painted: ReadonlyMap<Entity, number>, head: (id: Entity) => Readonly<V3> | undefined = () => undefined): BodyWeather {
  const c = g.ecs.c;
  const rings = new Map<Entity, number>(); // when each last left a ring
  const contacts = stepReader(); // where a body drawn as its model sets a hand or a foot down
  /** Whether a ring may spread on the sea at (x, z): it is the sea there, and not a dungeon's room (dry however deep: round 122). */
  const wading = (x: number, z: number): boolean => WORLD.seaLevel - g.world.ground(x, z) > 0.05 && !inDungeon(x, z);
  let last = -1;
  return {
    update(time, camera, hidden) {
      const dt = last < 0 ? 0 : Math.min(0.1, time - last);
      last = time;
      const w = g.overworld?.weather;
      const rain = !hidden && w && (w.kind === 'rain' || w.kind === 'storm') ? w.amount : 0;
      for (const [id, model] of c.model) {
        if (!model.startsWith(MODEL_PREFIX) || id === g.player.id) continue;
        const tr = c.transform.get(id);
        const f = figure(id);
        if (!tr || !f || Math.hypot(tr.pos.x - camera.x, tr.pos.z - camera.z) > NEAR) continue;
        const broad = painted.get(id) ?? 0.8;
        const top = head(id); // (a model's own head: rain breaks there)
        if (rain > 0.05 && Math.random() < BODY_MATTER.splash * rain * dt * Math.max(1, broad)) { // a drop breaks on its head or shoulder
          const a = Math.random() * Math.PI * 2;
          const r = top ? Math.random() * 0.12 : broad * 0.3;
          const x = (top?.x ?? tr.pos.x) + Math.cos(a) * r;
          const z = (top?.z ?? tr.pos.z) + Math.sin(a) * r;
          const y = top ? top.y + 0.05 : tr.pos.y + f.top - Math.random() * 0.15 * (f.top - f.bottom);
          for (let i = 0; i < 3; i++) {
            const b = Math.random() * Math.PI * 2;
            fx.spawn({ x, y, z, vx: Math.cos(b) * 0.9, vy: 0.8 + Math.random(), vz: Math.sin(b) * 0.9, life: 0.22, size: 0.035, color: [0.62, 0.68, 0.74], alpha: 0.7, gravity: 9, drag: 1 });
          }
        }
        if (MODEL_STEPS.own.has(id)) continue; // (a model's rings are its contacts', below)
        const moving = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) > 0.004;
        if (wading(tr.pos.x, tr.pos.z) && moving && time - (rings.get(id) ?? -Infinity) > BODY_MATTER.rings) { // it wades: a ring spreads from it on the water
          rings.set(id, time);
          marks.lay({ x: tr.pos.x, z: tr.pos.z, y: WORLD.seaLevel + 0.01, size: broad * 2.4 + 0.8, color: RING, wet: true, kind: 2, yaw: 0, grow: 1.1, life: 1.2 }, time);
        }
      }
      for (const s of contacts(time)) { // a body drawn as its model: a ring where each hand or foot comes down in the sea
        if (Math.hypot(s.x - camera.x, s.z - camera.z) > NEAR || !wading(s.x, s.z)) continue;
        marks.lay({ x: s.x, z: s.z, y: WORLD.seaLevel + 0.01, size: BODY_MATTER.stepRing.across + BODY_MATTER.stepRing.by * s.radius, color: RING, wet: true, kind: 2, yaw: 0, grow: 1.1, life: 1.2 }, time);
      }
      for (const id of rings.keys()) if (!c.model.has(id)) rings.delete(id);
    },
  };
}
