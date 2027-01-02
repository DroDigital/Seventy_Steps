/**
 * The ground a drawn body stands in (round 113; render only): the water's surface when it wades (2026-12-23: a court's pool, river or flood as the sea; never in a dungeon's room, whose floors lie
 * below the sea's level in places and are dry: round 122, the Stairs of Slumber's foes and priests were drawn sunk in a sea that is not there), and how deep the snow, mud, sand, grass
 * or leaves under it take its feet (data/bodyLight.ts BODY_MATTER.sink), read now and then for each creature (the ground under a foot,
 * world/groundKind.ts, is the one the investigator's prints and steps read) and told to the sprite shader (shaders/bodyMatter.ts).
 */

import type { Entity } from '../core/ecs';
import { BODY_MATTER, SINKS } from '../data/bodyLight';
import type { Game } from '../systems/components';
import { groundAt } from '../world/groundKind';
import { waterOver } from '../systems/wet';

const EVERY = 12; // frames between readings of the ground under a body

export interface BodyGround {
  /** [the water's surface + 10000 (0: dry), metres sunk, the sink's index (SINKS, from 1), the feet's height] for a body at (x, y, z), `hover` metres off the ground. */
  of(id: Entity, x: number, y: number, z: number, hover: number): readonly [number, number, number, number];
  forget(live: ReadonlySet<Entity>): void;
}

export function createBodyGround(g: Game): BodyGround {
  const known = new Map<Entity, { at: number; sink: number; index: number }>();
  const out: [number, number, number, number] = [0, 0, 0, 0];
  let frame = 0;
  return {
    of(id, x, y, z, hover) {
      frame++;
      const ground = g.world.ground(x, z, y);
      const water = hover > 0 ? null : waterOver(g, x, z, y); // (null in a dungeon's room, which is dry, however deep: round 122)
      const wet = water !== null && ground < water - 0.05;
      let k = known.get(id);
      if (!k || frame - k.at > EVERY) {
        const kind = hover > 0 || wet ? undefined : groundAt(g, x, y, z);
        const index = kind ? SINKS.indexOf(kind as (typeof SINKS)[number]) + 1 : 0;
        known.set(id, (k = { at: frame + (id % EVERY), sink: index > 0 ? BODY_MATTER.sink[kind!] ?? 0 : 0, index }));
      }
      out[0] = wet ? water + 10000 : 0;
      out[1] = k.sink;
      out[2] = k.index;
      out[3] = y - hover;
      return out;
    },
    forget(live) {
      for (const id of known.keys()) if (!live.has(id)) known.delete(id);
    },
  };
}
