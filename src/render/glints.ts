/**
 * Things worth finding catch the eye (playtest round 18: the tomes, notes, caches, vials and arms
 * lying about the world were small and dark, and found only underfoot): each one not yet taken wears
 * a faint warm glimmer that breathes, with now and then a brighter twinkle, seen through the fog
 * from some thirty metres. One batch of halos. A Silver Vial has a light of its own (vialViews.ts, 2026-12-28).
 */

import type * as THREE from 'three';
import type { Game } from '../systems/components';
import { isPaper, PAPER } from '../data/paperTuning';
import { isTome, TOME } from '../data/tomeTuning';
import { createHalos } from './halos';

const REACH = 32; // metres
const GLINT = [1, 0.88, 0.6] as const;

export interface Glints {
  update(eye: THREE.Vector3, time: number, hidden: boolean): void;
}

export function createGlints(scene: THREE.Scene, g: Game): Glints {
  const halos = createHalos(32, 0.35);
  scene.add(halos.mesh);
  return {
    update(eye, time, hidden) {
      halos.begin();
      for (const [e, t] of hidden ? [] : g.ecs.c.tome) {
        if (t.vial) continue;
        const p = g.ecs.c.dead.has(e) ? undefined : g.ecs.c.transform.get(e)?.pos;
        if (!p || Math.hypot(p.x - eye.x, p.z - eye.z) > REACH) continue;
        const phase = ((e * 0.618) % 1) * Math.PI * 2;
        const breath = 0.5 + 0.5 * Math.sin(time * 2 + phase);
        const twinkle = Math.max(0, Math.sin(time * 0.9 + phase * 3)) ** 24; // a brief bright glint now and then
        const lift = isPaper(t) ? PAPER.glint : isTome(t) ? TOME.glint : t.keep ? 0.7 : t.errand ? 0.62 : t.echoes ? 0.63 : t.rounds ? 0.32 : t.oil !== undefined ? 0.34 : t.weapon ? 0.72 : 1.15; // at the top of each ground pickup (2026-12-10: a weapon on its sawhorse), or over a tome on its lectern
        halos.put(p.x, p.y + lift, p.z, 0.3 + 0.35 * twinkle, GLINT, 0.35 + 0.3 * breath + 1.2 * twinkle);
      }
      halos.end();
    },
  };
}
