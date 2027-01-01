/**
 * The shining growths of two realms (2026-12-31; data/wonders.ts GROWTHS): the fungi at the feet of the enchanted wood's oaks, and the gardens of Yuggoth. Where they stand is worked out from
 * the land (beds.ts); how brightly each burns, moment by moment, is their way of telling something (growthWays.ts): a wave that goes over the wood, a light that is handed on. They are sculpts
 * (growthBatch.ts); the nearest lay a little light about them; the gardens' let go their spores where somebody goes by (spores.ts). Render only.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { GROWTHS, SPORES } from '../../data/wonders';
import { chunksWithin, spotsOf, type Spot } from './beds';
import type { Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import { createGrowthBatch } from './growthBatch';
import { shineOf } from './growthWays';
import type { Seen } from './medusaLife';
import { createSpores } from './spores';

const CAPACITY = 420; // of each form

export interface GlowGrowths {
  update(eye: V3, dt: number, time: number, seen: Seen, hidden: boolean): void;
  readonly places: () => readonly V3[];
}

/** What tells one kind's places from another's (beds.ts); a planted realm keeps low about them (render/planting/openings.ts). */
export const growthSalt = (kind: keyof typeof GROWTHS): number => 0x67726f77 ^ kind.length * 7919;

/** The growths of one kind. `flecks`: where their spores are drawn, for a kind that has any. */
export function createGlowGrowths(scene: THREE.Object3D, lights: GlowLights, kind: keyof typeof GROWTHS, flecks?: Flecks): GlowGrowths {
  const def = GROWTHS[kind];
  const salt = growthSalt(kind);
  const batch = createGrowthBatch(scene, def, def.sculpt, { capacity: CAPACITY });
  const spores = flecks ? createSpores() : null;
  const about = new Map<string, readonly Spot[]>();
  const met = new Map<Spot, number>(); // (and how long until it has more to let go of)
  const near = (s: Spot, off: number, dt: number): void => {
    const rests = met.get(s);
    if (rests !== undefined) {
      if (rests > 0) met.set(s, rests - dt);
      else if (off > SPORES.near + 4) met.delete(s);
    } else if (off < SPORES.near + s.size) {
      met.set(s, SPORES.again);
      spores!.puff(s, s.size);
    }
  };
  let looked = 0;
  return {
    places: () => [...about.values()].flat().map((s) => ({ x: s.x, y: s.y + 0.6 * s.size, z: s.z })),
    update(eye, dt, time, seen, hidden) {
      batch.begin();
      if (hidden) {
        about.clear();
        met.clear();
        looked = 0;
        spores?.clear();
        batch.end();
        return;
      }
      if ((looked -= dt) <= 0) {
        looked = 0.8;
        const keep = new Set<string>();
        for (const [cx, cz] of chunksWithin(eye.x, eye.z, def.near)) {
          const key = `${cx},${cz}`;
          keep.add(key);
          if (!about.has(key)) about.set(key, spotsOf(def, cx, cz, salt));
        }
        for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
      }
      const near_: { s: Spot; d: number }[] = [];
      for (const all of about.values()) for (const s of all) {
        const d = Math.hypot(s.x - eye.x, s.z - eye.z);
        if (d < def.near) near_.push({ s, d });
      }
      near_.sort((p, q) => p.d - q.d);
      let lit = 0;
      for (const { s, d } of near_) {
        const off = Math.hypot(s.x - seen.me.x, s.z - seen.me.z);
        if (spores) near(s, off, dt);
        const shine = Math.max(0, def.dim + (def.bright - def.dim) * shineOf(def.way, s.x, s.z, s.seed, time, off)) * Math.min(1, (def.near - d) / 12);
        batch.put({ x: s.x, y: s.y, z: s.z, size: s.size * Math.min(1, (def.near - d) / 6), yaw: s.yaw, shine, seed: s.seed, off: d });
        if (lit < def.light.most && shine > 0.12 && lights.put(s.x, s.y + 0.9 * s.size, s.z, def.light.reach * (0.6 + 0.4 * s.size), def.tone, def.light.gain * shine)) lit++;
      }
      if (flecks) spores?.update(dt, flecks, def.tone);
      batch.end();
    },
  };
}
