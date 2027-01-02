/**
 * What the blossoming plants of a planted realm let go of (2027-01-01; docs/FLORA.md, "Planting a realm"; data/plantings.ts `sheds`): a gust that comes over the land takes a few petals from each crown it
 * goes through, and they come down along the wind and lie where they fall. The realm's own air (data/airFields.ts) has petals in it everywhere; these have a tree they come from. In the shared pool of
 * particles, a few dozen at most. Render only.
 */

import { PLANTINGS } from '../../data/plantings';
import type { Game } from '../../systems/components';
import { gustAt, KINDS } from '../airKinds';
import type { Particles } from '../particles';
import { worldUniforms } from '../worldMaterial';

/** A crown that sheds: where it stands, and how high. */
export interface Crown { readonly x: number; readonly y: number; readonly z: number; readonly tall: number }
/** Those of each chunk whose ground is worked out (field.ts). */
export const CROWNS = new Map<number, readonly Crown[]>();

const WITHIN = 24; // metres from the investigator
const GUST = 0.5; // from this much of a gust they let go

export function createPetals(g: Game, particles: Particles): { update(time: number): void } {
  let last = -1;
  const owed = new WeakMap<Crown, number>();

  /** Where what is let go goes up (2027-01-02): with no gust, slowly at first and then faster, turning as it goes, till it is lost to sight. */
  function rise(c: Crown, pace: number, due: number, colours: readonly (readonly [number, number, number])[]): void {
    let n = (owed.get(c) ?? Math.random()) + due;
    for (; n >= 1; n--) {
      const b = KINDS.petal(Math.random, { x: 0, z: 0, gust: 0 }, 0.1);
      const [a, r] = [Math.random() * Math.PI * 2, c.tall * 0.3 * Math.sqrt(Math.random())];
      const up = pace * (0.5 + 0.5 * Math.random());
      const life = 5 + 4 * Math.random();
      particles.spawn({
        ...b.spec, x: c.x + Math.sin(a) * r, y: c.y + c.tall * (0.5 + 0.5 * Math.random()), z: c.z + Math.cos(a) * r, color: colours[Math.floor(Math.random() * colours.length)]!,
        vx: 0.12 * Math.sin(a), vy: up * 0.35, vz: 0.12 * Math.cos(a), gravity: (-up * 0.9) / life, drag: 0, life, drift: 0.3, own: true,
      });
    }
    owed.set(c, n);
  }
  return {
    update(time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const sheds = PLANTINGS[g.overworld?.region ?? '']?.sheds;
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      if (!sheds || !me || dt === 0) return;
      const wind = worldUniforms.uWindDir.value;
      const blow = worldUniforms.uWind.value;
      for (const crowns of CROWNS.values()) for (const c of crowns) {
        if (Math.hypot(c.x - me.x, c.z - me.z) > WITHIN) continue;
        if (sheds.up) {
          rise(c, sheds.up, sheds.rate * dt, sheds.colours);
          continue;
        }
        const gust = gustAt(worldUniforms.uTime.value, c.x, c.z);
        if (gust < GUST) continue;
        let due = (owed.get(c) ?? Math.random()) + sheds.rate * dt * ((gust - GUST) / (1 - GUST)) ** 2 * Math.min(2, blow);
        for (; due >= 1; due--) {
          const b = KINDS.petal(Math.random, { x: wind.x * (0.7 + gust) * blow, z: wind.y * (0.7 + gust) * blow, gust }, 0.1);
          const [a, r] = [Math.random() * Math.PI * 2, c.tall * (0.2 + 0.34 * Math.random())];
          particles.spawn({
            ...b.spec, x: c.x + Math.sin(a) * r, y: c.y + c.tall * (0.55 + 0.4 * Math.random()), z: c.z + Math.cos(a) * r, color: sheds.colours[Math.floor(Math.random() * sheds.colours.length)]!,
            floor: particles.ground?.(c.x, c.z) ?? c.y, drift: 1, own: true,
          });
        }
        owed.set(c, due);
      }
    },
  };
}
