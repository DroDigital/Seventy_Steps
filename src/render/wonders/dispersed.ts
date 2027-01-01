/**
 * The dispersed (2026-12-31; data/wondersFar.ts DISPERSED, dispersedLife.ts, ghosts.ts). The people of K'n-yan, in The Mound, could let themselves go into nothing and be there again: on the old paved
 * ways somebody is gathered up out of motes of the blue light, goes some steps, frays into flakes that drift off down the wind, and is gone; and is gathered elsewhere. Render only.
 */

import type * as THREE from 'three';
import { createRng } from '../../core/rng';
import { DISPERSED } from '../../data/wondersFar';
import type { Game } from '../../systems/components';
import { windDir } from '../windField';
import { pass, type Shade, shadesAt } from './dispersedLife';
import { FLECK, type Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import { createGhosts, type Ghost } from './ghosts';
import type { Wonder } from './wonder';

const LOOK_AGAIN = 0.25; // seconds between two looks for a way that is clear
const fract = (x: number): number => x - Math.floor(x);

export function createDispersed(scene: THREE.Object3D, g: Game, lights: GlowLights, flecks: Flecks): Wonder {
  const D = DISPERSED;
  const rng = createRng(0x6b6e796e);
  const ghosts = createGhosts(scene, D.asset, D.most, D.look, D.without, 0, D.gait);
  const about: (Shade | null)[] = Array.from({ length: D.most }, () => null);
  const drawn: Ghost[] = about.map(() => ({ x: 0, y: 0, z: 0, yaw: 0, size: 1, shown: 0, fray: 0, way: 1, seed: 0, bright: 1 }));
  const out: (Ghost | null)[] = about.map(() => null);
  const was = { x: 0, z: 0 };
  let next: number = D.first;

  /** The motes one is gathered from and frays into: each leaves the body when the fraying comes to where it was, and drifts off down the wind, up a little, and goes out. */
  const motes = (o: Shade, time: number): void => {
    if (o.fray <= 0 || o.fray >= 1) return;
    for (let k = 0; k < D.motes.of; k++) {
      const [a, b, c] = [fract(k * 0.618 + o.seed), fract(k * 0.7548 + o.seed * 3), fract(k * 0.5698 + o.seed * 7)];
      const age = (o.fray - 0.62 * (0.5 * a + 0.5 * b)) / 0.38; // (from the ground up, as the flakes)
      if (age <= 0 || age >= 1) continue;
      const [turn, r] = [c * 6.283 + time * 0.25, 0.1 + 0.22 * fract(c * 9)];
      const go = o.way * (0.3 * age + (1.6 + 2 * c) * age * age);
      const x = o.x + Math.cos(turn) * r + windDir.x * go + 0.25 * age * Math.sin(time * 0.8 + k);
      const z = o.z + Math.sin(turn) * r + windDir.z * go + 0.25 * age * Math.cos(time * 0.7 + k * 2);
      const y = o.y + 0.1 + 1.65 * b + age * (0.25 + 0.9 * a * age) + 0.08 * Math.sin(time * 1.1 + k);
      const lit = Math.sin(Math.PI * age) ** 0.7 * (0.6 + 0.4 * Math.sin(time * (1.5 + 2 * a) + k));
      flecks.put(FLECK.pip, x, y, z, D.motes.size * (0.6 + 0.8 * c), D.motes.tint, D.motes.strong * lit * o.shown, a);
    }
  };

  return {
    names: ['dispersed'],
    regions: [D.region],
    places: () => about.flatMap((o) => (o && o.frays < 0 && o.age > D.gathers * 0.5 ? [{ x: o.x, y: o.y + 1, z: o.z }] : [])),
    update(f, here) {
      const { me } = f.seen;
      if (!here) {
        about.fill(null);
        next = D.first;
        ghosts.rest();
        return;
      }
      ghosts.wake();
      const room = about.filter((o) => !o).length;
      if (room && ghosts.ready() && (next -= f.dt) < 0) {
        next = LOOK_AGAIN;
        if (f.seen.peace > 0.98) {
          for (const o of shadesAt(rng, g.world, me, f.ahead, about.filter((s) => s !== null), room)) {
            const k = about.indexOf(null);
            about[k] = o;
            ghosts.begin(k);
            next = D.every[0] + (D.every[1] - D.every[0]) * rng();
          }
        }
      }
      const leap = f.dt <= 0 || Math.hypot(me.x - was.x, me.z - was.z) / f.dt > 20; // (he has been put there: nobody runs so)
      const [vx, vz] = leap ? [0, 0] : [(me.x - was.x) / f.dt, (me.z - was.z) / f.dt];
      [was.x, was.z] = [me.x, me.z];
      about.forEach((o, k) => {
        out[k] = null;
        if (!o) return;
        const off = Math.hypot(o.x - me.x, o.z - me.z) || 1;
        const closing = Math.min(12, (vx * (o.x - me.x) + vz * (o.z - me.z)) / off);
        if (!pass(o, f.dt, f.seen, closing) || off > D.to * 1.8) {
          about[k] = null;
          return;
        }
        const it = drawn[k]!;
        [it.x, it.y, it.z, it.yaw, it.size, it.shown, it.fray, it.way, it.seed] = [o.x, o.y, o.z, o.yaw, o.size, o.shown, o.fray, o.way, o.seed];
        out[k] = it;
        motes(o, f.time);
        const whole = o.shown * (0.35 + 0.65 * (1 - o.fray) + 0.9 * o.fray * (1 - o.fray));
        lights.put(o.x, o.y + 0.9, o.z, D.light.reach, D.light.tint, D.light.gain * whole * (1 - o.fray ** 6));
      });
      ghosts.draw(out, f.eye, windDir, f.dt, f.time);
    },
  };
}
