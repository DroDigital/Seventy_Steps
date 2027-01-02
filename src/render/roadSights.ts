/**
 * What is seen of the gifts of the tall man's road (2027-01-02; docs/OUTSIDENESS.md 7.2, II and V; the rules: systems/bothRoads.ts). From the Shadow on, where it is dark, a cold breath of
 * light stands low over whatever lies hidden and whatever lies in wait: it goes in and out as slowly as somebody asleep breathes, lights nothing, and is gone where a lamp is. And from
 * the Transfiguration on he sees what is near without a lamp: where his lantern is out or under its hood the ground about him is there all the same, grey and without warmth, for the few
 * metres that a hand might reach into. It is no light: nothing else sees him by it. Render only.
 */

import * as THREE from 'three';
import { distXZ } from '../core/geom';
import { SIGHTS } from '../data/roadsFelt';
import { isAbsent, type Game } from '../systems/components';
import { hiddenNear } from '../systems/lowNote';
import { taint } from '../systems/outsideness';
import { hostId } from '../systems/seats';
import type { Particles } from './particles';
import { worldUniforms } from './worldMaterial';

export interface RoadSights {
  /** Once a drawn frame, after the lantern has thrown its light. */
  update(time: number): void;
}

/** All there is to be seen so about him now: how high over the ground, and how broad. */
export function sightsNear(g: Game): { x: number; y: number; z: number; wide: number }[] {
  const c = g.ecs.c;
  const me = c.transform.get(hostId(g))!.pos;
  const dark = (p: { x: number; y: number; z: number }): boolean => (g.lit?.(p) ?? 0) < SIGHTS.dark;
  const lies = hiddenNear(g, me, SIGHTS.reach).filter((h) => dark(h.at)).map((h) => ({ ...h.at, wide: 0.3 }));
  for (const [e, br] of c.brain) {
    if (br.state !== 'hidden' || isAbsent(g, e) || c.dead.has(e) || c.fight.has(e)) continue;
    const { pos } = c.transform.get(e)!;
    if (distXZ(pos, me) <= SIGHTS.reach && dark(pos)) lies.push({ ...pos, wide: 0.6 });
  }
  return lies;
}

const sense = new THREE.Vector3(...SIGHTS.sense);

export function createRoadSights(g: Game, particles: Particles): RoadSights {
  let next = 0;
  let turn = 0;
  return {
    update(time) {
      if (!g.overworld) return;
      if (taint(g, 'unlit')) worldUniforms.uLanternColor.value.max(sense);
      if (time < next && next - time < 1) return;
      next = time + SIGHTS.every;
      if (!taint(g, 'sights')) return;
      turn++;
      sightsNear(g).forEach(({ x, y, z, wide }, i) => {
        const a = turn * 2.4 + i * 1.9;
        const off = wide * (0.25 + 0.75 * Math.abs(Math.sin(turn * 1.7 + i)));
        particles.spawn({
          x: x + Math.cos(a) * off, y: y + 0.12 + 0.2 * Math.abs(Math.sin(a * 0.7)), z: z + Math.sin(a) * off, vy: 0.1,
          life: SIGHTS.lasts, size: 0.34 + wide * 0.4, grow: 1.5, color: [...SIGHTS.colour], alpha: SIGHTS.faint, glow: true, shape: 'wisp', rot: a, spin: 0.15, hold: 0.25,
        });
      });
    },
  };
}
