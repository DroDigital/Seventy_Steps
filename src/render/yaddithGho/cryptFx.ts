/**
 * The fire under the crypt as it lives (2026-12-22; data/yaddithGho.ts): it breathes, it is roused as he is, flares as he brings the
 * mountain's fire up or shakes it, and sinks when he is no more (embers.ts lays it on every stone it lights; here, on the bodies about it);
 * embers rise from the joints that burn, and ash comes down over all of the hall. Render only.
 */

import * as THREE from 'three';
import { CRYPT } from '../../data/yaddithGho';
import type { Game } from '../../systems/components';
import type { RoomLayout } from '../../world/dungeonKit';
import { worldLayout } from '../../world/placements';
import { KINDS } from '../arenaAir';
import type { Particles } from '../particles';
import { worldUniforms } from '../worldMaterial';
import { cryptOf } from './crypt';
import { burnAt } from './embers';
import { fireUnder } from './floor';
import type { Seam } from './floorPlan';

const { air, ember, fury } = CRYPT;
const SEEN = 34; // metres from the hall's middle within which its air is drawn
const STEP = 0.1; // seconds: the most a slow frame is counted for

export interface CryptFx {
  update(camera: THREE.Vector3, time: number): void;
}

/** How the fire wants to burn now, by what he does (0 at rest). */
export function furyOf(g: Game): number {
  const c = g.ecs.c;
  for (const [e, f] of c.fight) {
    if (f.id !== CRYPT.boss) continue;
    if ((c.health.get(e)?.hp ?? 0) <= 0) return fury.fallen;
    const blow = f.engaged ? fury.blows[(c.actor.get(e)?.move ?? '').split('@')[0]] ?? 0 : 0;
    return Math.max(blow, f.phase > 0 ? fury.roused : 0);
  }
  return g.overworld?.slain.has(`boss:${CRYPT.boss}`) ? fury.fallen : 0;
}

/** Picks a joint that burns, the hotter and the longer the likelier: how far along them all each one ends. */
function reckoned(seams: readonly Seam[]): { seams: readonly Seam[]; ends: number[] } {
  const hot = seams.filter((s) => s.heat[0] + s.heat[1] > 0.9);
  let sum = 0;
  return { seams: hot, ends: hot.map((s) => (sum += Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) * (s.heat[0] + s.heat[1]) * s.wide)) };
}

export function createCryptFx(g: Game, particles: Particles): CryptFx {
  let [last, burns] = [-1, 0];
  const owed = { embers: 0, flakes: 0 };
  let room: RoomLayout | undefined;
  let joints: ReturnType<typeof reckoned> | null = null;

  function rise(r: RoomLayout): void {
    joints ??= reckoned(fireUnder(r).plan.seams);
    const { seams, ends } = joints;
    const at = Math.random() * (ends[ends.length - 1] ?? 0);
    const s = seams[ends.findIndex((e) => e >= at)];
    if (!s) return;
    const t = Math.random();
    const { lift, ...spec } = KINDS.ember(Math.random, { kind: 'ember', color: air.ember, rate: 1, size: 0.055 });
    particles.spawn({ ...spec, x: r.x + s.a[0] + (s.b[0] - s.a[0]) * t, y: r.level + lift * 0.1, z: r.z + s.a[1] + (s.b[1] - s.a[1]) * t, vy: (spec.vy ?? 0.5) * (1 + Math.max(0, burns)) });
  }

  function settle(r: RoomLayout): void {
    const { lift, ...spec } = KINDS.ash(Math.random, { kind: 'ash', color: air.ash, rate: 1, size: 0.05 });
    const put = (): number => (Math.random() * 2 - 1) * r.half;
    particles.spawn({ ...spec, x: r.x + put(), y: r.level + lift, z: r.z + put() });
  }

  return {
    update(camera, time) {
      const dt = last < 0 ? 0 : Math.min(STEP, Math.max(0, time - last));
      last = time;
      if (!g.overworld) {
        burnAt(time, 0);
        return;
      }
      room ??= worldLayout().dungeons.map((d) => cryptOf(d.layout)).find(Boolean);
      const want = furyOf(g);
      burns += Math.min(Math.abs(want - burns), dt * (want > burns ? fury.up : fury.down)) * Math.sign(want - burns);
      burnAt(time, burns);
      const near = !!room && Math.hypot(camera.x - room.x, camera.z - room.z) < SEEN;
      worldUniforms.uPit.value.set(room?.x ?? 0, (room?.level ?? 0) - 0.1, room?.z ?? 0, near ? ember.pit.near : 0);
      worldUniforms.uPitLight.value.set(ember.pit.out, ember.pit.body);
      if (!room || !near) return;
      owed.embers += air.embers * Math.max(0.2, 1 + burns * 1.6) * dt;
      owed.flakes += air.flakes * dt;
      for (; owed.embers >= 1; owed.embers--) rise(room);
      for (; owed.flakes >= 1; owed.flakes--) settle(room);
    },
  };
}
