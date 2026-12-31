/**
 * A body in the water rings it (2026-12-23; docs/WATER.md): the investigator's, and the nearest creatures' and people's, in the sea's
 * shallows, a court's pool or river, or a horror's flood. A ring by every stride through it, and a slow faint one while they stand. The
 * rings are the splash's (render/seaRipples.ts), read by every water's shader; before, a creature in the sea laid a decal on it and
 * the investigator's own legs left nothing. A body drawn as its model rings it where a hand or a foot of its own comes down, on the frame
 * its clip says (render/models/modelSteps.ts), no oftener than any other. Render only.
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { REALITY, WORLD } from '../data/tuning';
import { WADING } from '../data/waterTuning';
import type { Game } from '../systems/components';
import { inlandWater } from '../world/inlandWater';
import { inDungeon } from '../world/terrain';
import { MODEL_STEPS, stepReader, type ModelStep } from './models/modelSteps';
import { addRipple } from './seaRipples';

/** The height of the water a body at (x, z), its feet at `y`, stands in, or null: a horror's flood first, then a court's water, then the sea's. */
export function waterOver(g: Game, x: number, z: number, y?: number): number | null {
  const f = g.reality.floodAt;
  if (f && g.reality.flood > 0.01 && Math.hypot(x - f.x, z - f.z) < f.radius + 2) return f.y - 0.1 + REALITY.floodDepth * g.reality.flood;
  if (!g.overworld || inDungeon(x, z, y)) return null; // (a dungeon's floor is dry to them, however deep it lies)
  return inlandWater(x, z) ?? WORLD.seaLevel;
}

export interface Wading {
  update(eye: V3, time: number, clock: number): void;
}

export function createWading(g: Game): Wading {
  const c = g.ecs.c;
  const last = new Map<Entity, { x: number; z: number; at: number }>();
  const near: { id: Entity; d: number }[] = [];
  const contacts = stepReader();
  const down = new Map<Entity, ModelStep>(); // where a body drawn as its model has just set a hand or a foot down
  return {
    /** `time`: the frame's; `clock`: the water shaders' (`uTime`), which a ring's age is told by. */
    update(eye, time, clock) {
      near.length = 0;
      down.clear();
      for (const s of contacts(time)) down.set(s.id, s);
      for (const [id] of c.model) {
        const tr = c.transform.get(id);
        if (!tr || c.dead.has(id)) continue;
        const d = Math.hypot(tr.pos.x - eye.x, tr.pos.z - eye.z);
        if (d < WADING.reach) near.push({ id, d: id === g.player.id ? -1 : d });
      }
      near.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const { id } of near) {
        if (n >= WADING.bodies) break;
        const { pos } = c.transform.get(id)!;
        const y = waterOver(g, pos.x, pos.z, pos.y);
        const deep = y === null ? 0 : y - pos.y; // metres of water over its feet: none if it is over the water, or on what stands out of it
        if (deep < 0.05 || deep > WADING.deepest) {
          last.delete(id);
          continue;
        }
        n++;
        const l = last.get(id);
        const went = l ? Math.hypot(pos.x - l.x, pos.z - l.z) : Infinity;
        const since = l ? time - l.at : Infinity;
        const foot = MODEL_STEPS.own.has(id) ? down.get(id) ?? null : undefined; // (undefined: a figure or a picture, by the ground it covers)
        const strides = (foot === undefined ? went > WADING.every : !!foot) && since > WADING.apart;
        if (!strides && since < WADING.still) continue;
        const pace = l && strides ? Math.min(1, went / since / 5) : 0.25; // (a run throws up more than a walk, and one who stands only stirs)
        addRipple(foot?.x ?? pos.x, foot?.z ?? pos.z, clock, WADING.strength * (0.45 + 0.75 * pace) * Math.min(1, 0.4 + deep));
        last.set(id, { x: pos.x, z: pos.z, at: time });
      }
      for (const id of last.keys()) if (!c.model.has(id)) last.delete(id);
    },
  };
}
