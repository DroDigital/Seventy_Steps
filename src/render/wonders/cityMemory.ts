/**
 * The city's memory (2026-12-31; data/wondersFar.ts CITY_MEMORY, memoryLife.ts, ghosts.ts, ghostGarden.ts). Pnakotus, as the dreams of The Shadow Out of Time showed it: for a dozen breaths the
 * great iridescent cones glide between their ruins again, thin as breath on glass, and the sand of the desert blows through them. They make no sound: the living ones do, and it is to be
 * listened for. Render only.
 */

import type * as THREE from 'three';
import { createRng } from '../../core/rng';
import { CITY_MEMORY } from '../../data/wondersFar';
import type { Game } from '../../systems/components';
import type { GameAudio } from '../audio/gameAudio';
import { windDir } from '../windField';
import type { GlowLights } from './glowLights';
import { createGhostGarden } from './ghostGarden';
import { createGhosts, type Ghost } from './ghosts';
import { remember, type Vision, visionAt } from './memoryLife';
import type { Wonder } from './wonder';

const LOOK_AGAIN = 0.3; // seconds between two looks for room

export function createCityMemory(scene: THREE.Object3D, g: Game, lights: GlowLights, audio: Pick<GameAudio, 'sampleAt'>): Wonder {
  const C = CITY_MEMORY;
  const rng = createRng(0x706e616b);
  const ghosts = createGhosts(scene, C.asset, C.most, C.look, [...C.without]);
  const garden = createGhostGarden(scene);
  const drawn: Ghost[] = Array.from({ length: C.most }, () => ({ x: 0, y: 0, z: 0, yaw: 0, size: 1, shown: 0, fray: 0, way: 1, seed: 0, bright: 1 }));
  const out: (Ghost | null)[] = drawn.map(() => null);
  let vision: Vision | null = null;
  let next: number = C.first;
  return {
    names: ['memory'],
    regions: [C.region],
    places: () => (vision && vision.over < 0 ? [{ x: vision.x, y: vision.walkers.reduce((s, o) => s + o.y, 0) / vision.walkers.length + 1.6, z: vision.z }] : []),
    update(f, here) {
      if (!here) {
        [vision, next] = [null, C.first];
        ghosts.rest();
        garden.draw([]);
        return;
      }
      ghosts.wake();
      if (!vision && ghosts.ready() && (next -= f.dt) < 0) {
        next = LOOK_AGAIN;
        vision = f.seen.peace > 0.98 ? visionAt(rng, g.world, f.seen.me, f.ahead) : null;
        if (vision) {
          vision.walkers.forEach((_, k) => ghosts.begin(k));
          audio.sampleAt('gust', { x: vision.x, y: vision.walkers[0]!.y + 2, z: vision.z }, { gain: C.gust, pitch: 0.62, range: 40 });
        }
      }
      if (vision && !remember(vision, f.dt, f.seen)) [vision, next] = [null, C.rest[0] + (C.rest[1] - C.rest[0]) * rng()];
      for (let k = 0; k < C.most; k++) {
        const o = vision?.walkers[k];
        if (!o || o.shown <= 0) {
          out[k] = null;
          continue;
        }
        const it = drawn[k]!;
        [it.x, it.y, it.z, it.yaw, it.size, it.shown, it.seed] = [o.x, o.y, o.z, o.yaw, o.size, o.shown, o.seed];
        out[k] = it;
        lights.put(o.x, o.y + 0.9, o.z, C.light.reach, C.light.tint, C.light.gain * o.shown);
      }
      ghosts.draw(out, f.eye, windDir, f.dt, f.time);
      garden.draw(vision?.garden ?? []);
    },
  };
}
