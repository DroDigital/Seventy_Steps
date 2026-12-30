/**
 * The weather on the creatures (round 113; render only): rain breaks on a body's head and shoulders in small bursts of
 * spray, as it breaks on the investigator's lantern and hat. Drawn with the world's particles; read-only on the simulation. 2026-12-02: a
 * body drawn as its model takes the rain on its own head (its anchor, render/models/modelWeather.ts), not at a billboard's top. (The rings
 * of a body that wades are render/wading.ts's.)
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { BODY_MATTER } from '../data/bodyLight';
import type { Game } from '../systems/components';
import { MODEL_PREFIX } from '../systems/creatures';
import { coveredAt } from '../world/openings';
import type { Particles } from './particles';

const NEAR = 30; // metres from the camera within which any of it is drawn

export interface BodyWeather {
  update(time: number, camera: { x: number; z: number }, hidden: boolean): void;
}

/** `head`: where a body drawn as its model has its head this frame (render/models/modelViews.ts), undefined for any other. */
export function createBodyWeather(g: Game, fx: Particles, figure: (id: Entity) => { bottom: number; top: number } | undefined, painted: ReadonlyMap<Entity, number>, head: (id: Entity) => Readonly<V3> | undefined = () => undefined): BodyWeather {
  const c = g.ecs.c;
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
        if (rain > 0.05 && Math.random() < BODY_MATTER.splash * rain * dt * Math.max(1, broad) && !coveredAt(tr.pos.x, tr.pos.y, tr.pos.z)) { // a drop breaks on its head or shoulder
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
      }
    },
  };
}
