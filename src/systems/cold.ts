/**
 * How cold it is where a body stands, and how warm (2027-01-02, asked: "the freeze gauge should fill gradually and continuously while traversing snowy regions; the freeze condition should dissipate when standing near a fire";
 * docs/AFFLICTIONS.md §2 "One logic"). The snow of the Mountains of Madness, of the Cloud Summit and wherever else it lies creeps into whoever walks on it, the faster in driven snow and in water, the slower for one who runs or has
 * petrol in the lantern; the room that Dr. Muñoz keeps at the cold of winter does as well, for as long as he lives to keep it. And a fire warms: burning oil on the ground, a hearth, a torch, a lamp, the more the nearer.
 * What comes of it is systems/afflictions.ts's. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { COLD } from '../data/placeAfflictions';
import { skinOf } from '../data/weatherSkins';
import { groundAt } from '../world/groundKind';
import { dungeonRoomAt, roofedAt } from '../world/terrain';
import type { Game } from './components';
import { burning } from './lanternLight';
import { pilotOf } from './seats';
import { inWater } from './wet';

/** Under so much of a lamp's or a fire's light (0..1, `Game.lit`) it begins to be warm, and is as warm as it gets: within a step or two of it. */
const HEARTH = [0.35, 0.8] as const;
const BESIDE = 3.2; // metres from the edge of burning oil within which it is felt: one warms oneself beside a fire and not in it, where his own would take him

/** What the place where `id` stands fills of their gauge of cold a second: 0 where it is not cold. */
export function coldOn(g: Game, id: Entity): number {
  const p = g.ecs.c.transform.get(id)?.pos;
  if (!p || !g.overworld) return 0;
  const inside = dungeonRoomAt(p.x, p.z, p.y);
  if (inside) {
    const key = `${inside.layout.def.id}/${inside.room.def.id}`;
    if (key in COLD.rooms) return inside.room.def.boss?.every((b) => g.overworld!.slain.has(`boss:${b}`)) ? 0 : COLD.rooms[key]!;
  }
  const region = g.overworld.region;
  let cold = COLD.realms[region ?? ''] ?? (groundAt(g, p.x, p.y, p.z) === 'snow' ? COLD.snow : 0);
  if (cold <= 0 || roofedAt(p.x, p.z, p.y)) return 0;
  const w = g.overworld.weather;
  const driven = skinOf(region).precip === 'snow' ? COLD.driven[w.kind] : undefined;
  if (driven) cold *= 1 + (driven - 1) * w.amount;
  if (inWater(g, id)) cold *= COLD.water;
  if (pilotOf(g, id)?.sprinting) cold *= COLD.runs;
  if (burning(g)?.sear) cold *= COLD.petrol;
  return cold;
}

/** How near `id` is to a flame that warms, 0..1. */
export function warmthAt(g: Game, id: Entity): number {
  const { hazard, transform } = g.ecs.c;
  const p = transform.get(id)?.pos;
  if (!p) return 0;
  let most = 0;
  for (const [e, h] of hazard) {
    if (!h.fire) continue;
    const at = transform.get(e)!.pos;
    most = Math.max(most, 1 - (Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z) - h.radius) / BESIDE); // (as far as it is, up or down a slope too)
  }
  const k = ((g.lit?.(p) ?? 0) - HEARTH[0]) / (HEARTH[1] - HEARTH[0]);
  return Math.min(1, Math.max(0, most, k));
}
