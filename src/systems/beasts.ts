/**
 * What beasts make of whoever has his shadow from outside (docs/OUTSIDENESS.md 7.2, II and IV): from the Shadow on a dog barks in its house as he goes by it, and his horse shies as he comes up
 * to it; and from the Secret Name on those that are beasts and nothing else do not begin a fight with him any more. They lift their heads, look at him, and let him go by; struck, they
 * fight as ever. Which of them are beasts: `beast` in data/entities. Nothing of it draws from the game's chance. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf } from '../core/geom';
import { hash2 } from '../core/rng';
import { BEASTS, DOGS } from '../data/roadsFelt';
import { SIM } from '../data/tuning';
import { inDungeon } from '../world/terrain';
import { keepsHere } from './company';
import { housesNear } from './companySigns';
import type { Brain, Game, Mover, Transform } from './components';
import { defOf } from './creatures';
import { taint } from './outsideness';
import { feel } from './roadsFelt';
import { hostId } from './seats';
import { inPlay } from './stirClock';

/** Whether `id` is a beast that does not begin a fight with him: it lifts its head as he comes near, looks, and lets him go by. Struck, it fights as ever. `looks`: that is all it does now; `lets`: it goes about its own affairs, and sees no quarry in him. */
export function letsHimBe(g: Game, id: Entity, br: Brain, m: Mover, tr: Transform): 'looks' | 'lets' | null {
  if (br.state === 'engage' || !taint(g, 'beasts') || !defOf(g, id)?.beast) return null;
  br.aware = 0;
  br.target = null;
  const me = g.ecs.c.transform.get(hostId(g))!.pos;
  if (distXZ(tr.pos, me) > BEASTS.looks) return 'lets';
  if (br.state !== 'hidden') {
    m.face = yawOf(me.x - tr.pos.x, me.z - tr.pos.z);
    feel(g, 'beasts');
  }
  return 'looks';
}

const barked = new WeakMap<Game, number>(); // the frame a dog last did

/** Each step: now and then, where there are houses, a dog has heard him. */
export function dogsBark(g: Game): void {
  if (g.frame % DOGS.look || taint(g, 'heard') <= 1 || !inPlay(g) || g.frame - (barked.get(g) ?? -Infinity) < DOGS.apart * SIM.hz) return;
  const me = g.ecs.c.transform.get(hostId(g))!.pos;
  const m = g.ecs.c.mover.get(hostId(g));
  if (Math.hypot(m?.vx ?? 0, m?.vz ?? 0) < 1 || hash2(g.frame, 7, 0xd09) > DOGS.chance || inDungeon(me.x, me.z) || !['cats', 'whippoorwills'].includes(keepsHere(me))) return; // (Ulthar is the cats', and in Innsmouth there is none)
  const [from, to] = DOGS.house;
  const houses = housesNear(me, to).filter((p) => distXZ(p, me) > from);
  const at = houses[Math.floor(hash2(g.frame, 8, 0xd09) * houses.length)];
  if (!at) return;
  barked.set(g, g.frame);
  g.events.emit('RoadSound', { what: 'dog', at: { x: at.x, y: at.y + 0.6, z: at.z } });
}

/** The horse as he takes the reins: whether it shies. */
export function shies(g: Game): boolean {
  if (taint(g, 'heard') <= 1) return false;
  g.events.emit('RoadSound', { what: 'horse', at: { ...g.ecs.c.transform.get(hostId(g))!.pos } });
  feel(g, 'horse');
  return true;
}
