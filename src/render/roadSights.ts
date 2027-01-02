/**
 * What is seen of the gifts of the tall man's road (2027-01-02; docs/OUTSIDENESS.md 7.2, II and V; the rules: systems/bothRoads.ts). From the Shadow on, where it is dark, a cold breath of
 * light stands low over whatever lies hidden and whatever lies in wait: it goes in and out as slowly as somebody asleep breathes, lights nothing, and is gone where a lamp is. And from
 * the Transfiguration on he sees what is near without a lamp: where his lantern is out or under its hood the ground about him is there all the same, grey and without warmth, for the few
 * metres that a hand might reach into. It is no light: nothing else sees him by it.
 *
 * And of the price of the other road (8.2, IV): the dark lantern of whoever waits by a road, opened by a finger's breadth as he comes near, so that he sees them before they have him. Render only.
 */

import * as THREE from 'three';
import { distXZ } from '../core/geom';
import { SIGHTS } from '../data/roadsFelt';
import { isAbsent, type Game } from '../systems/components';
import { hiddenNear } from '../systems/lowNote';
import { taint } from '../systems/outsideness';
import { hostId } from '../systems/seats';
import { waitingNow } from '../systems/waitsForHim';
import { kindle, standFire } from './looseFires';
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

const LANTERN = { side: 0.28, up: 0.82, before: 0.14, flame: 0.07, power: 0.62, opens: 1.1 } as const; // metres from whoever holds it, and seconds its slide takes

export function createRoadSights(g: Game, particles: Particles): RoadSights {
  let next = 0;
  let turn = 0;
  let burns = false;
  /** The slide of a dark lantern, a finger open, in the hand of one of those who wait. */
  const darkLantern = (): void => {
    const w = waitingNow(g);
    const tr = w && w.shown >= 0 && !g.ecs.c.dead.has(w.light) ? g.ecs.c.transform.get(w.light) : undefined;
    if (!tr) {
      if (burns) kindle('road:waits', null);
      burns = false;
      return;
    }
    burns = true;
    const open = Math.min(1, w!.shown / LANTERN.opens);
    const [s, c] = [Math.sin(tr.yaw), Math.cos(tr.yaw)];
    const x = tr.pos.x + c * LANTERN.side + s * LANTERN.before;
    const z = tr.pos.z - s * LANTERN.side + c * LANTERN.before;
    const y = tr.pos.y + LANTERN.up;
    standFire(x, y, z, LANTERN.flame * open, { form: 'wick', full: LANTERN.flame, own: 0.3 });
    kindle('road:waits', { x, y: y + 0.05, z, kind: 'lamp', flame: 0, haloGain: 0.8 * open, power: LANTERN.power * open, slight: true });
  };
  return {
    update(time) {
      if (!g.overworld) return;
      darkLantern();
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
