/**
 * What rises out of the lantern (2026-12-28; docs/LANTERN.md "The flame"): the thread of smoke from a wick just put out, the soot of a flame that burns too high for its air, the
 * smoke and the sparks of the special oils, and the steam of rain that falls on a hot hood. All of it is its own fire's (render/lanternFire.ts), which says when and how much;
 * here it only leaves the hood, is left behind as he walks, and goes with the wind. The numbers are data/lanternSmoke.ts's.
 */
import * as THREE from 'three';
import { OIL_FIRES } from '../data/lanternFire';
import { LANTERN_SMOKE as S, OIL_SMOKES } from '../data/lanternSmoke';
import type { LanternState } from './lanternView';
import type { Particles } from './particles';
import { gustAt, windDir } from './windField';
import { worldUniforms } from './worldMaterial';

export interface LanternSmoke {
  /** `lamps`: the lanterns drawn this frame; `enclosed`: under a roof, where no wind blows. */
  update(eye: THREE.Vector3, time: number, lamps: readonly LanternState[], enclosed: boolean): void;
}

const between = ([a, b]: readonly [number, number]): number => a + (b - a) * Math.random();
const [vent, flame, side] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

export function createLanternSmoke(particles: Particles): LanternSmoke {
  let last = -1;
  const owed = new WeakMap<LanternState, { smoke: number; sparks: number; steam: number }>();
  /** How many of what comes `rate` a second leave now. */
  const due = (o: { smoke: number; sparks: number; steam: number }, what: 'smoke' | 'sparks' | 'steam', rate: number, dt: number): number => {
    o[what] = Math.min(o[what] + rate * dt * (0.6 + 0.8 * Math.random()), 3);
    const n = Math.floor(o[what]);
    o[what] -= n;
    return n;
  };
  return {
    update(eye, time, lamps, enclosed) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      if (dt <= 0) return;
      for (const s of lamps) {
        if (s.at.distanceTo(eye) > S.seen) continue;
        const { fire } = s;
        const kind = OIL_SMOKES[s.oil ?? 'plain'];
        let o = owed.get(s);
        if (!o) owed.set(s, (o = { smoke: 0, sparks: 0, steam: 0 }));
        vent.set(0, S.vent, 0).applyQuaternion(s.way).add(s.at);
        flame.copy(s.flame);
        const blow = enclosed ? 0 : (S.wind[0] + S.wind[1] * Math.max(0, worldUniforms.uWind.value - 1)) * (0.4 + 0.6 * gustAt(time, vent.x, vent.z));
        const [wx, wz] = [windDir.x * blow, windDir.z * blow];
        const gone = fire.heat < 0.08;
        const thick = fire.smoke * (gone ? 1 : 1 - 0.7 * s.hood);
        for (let n = due(o, 'smoke', thick * (gone ? S.wisp : S.rate), dt); n > 0; n--) {
          side.set(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(S.mouth);
          particles.spawn({
            x: vent.x + side.x, y: vent.y, z: vent.z + side.z,
            vx: wx + s.speed.x * S.carried + side.x * 2, vy: between(kind.rises), vz: wz + s.speed.z * S.carried + side.z * 2,
            life: between(S.life), size: S.size, grow: kind.spreads, color: kind.color, alpha: kind.alpha * (0.5 + 0.5 * thick), drag: S.drag, gravity: kind.sinks, shape: 'puff', thick: Math.random(), rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.8,
          });
        }
        const flying = OIL_FIRES[s.oil ?? 'plain'].sparks * Math.min(1.2, fire.heat) + (s.oil === null ? S.jolted * Math.max(0, fire.stir - 0.55) : 0);
        for (let n = due(o, 'sparks', flying * (1 - s.hood), dt); n > 0; n--) {
          const round = Math.random() * 6.283, out = between(S.spark.out);
          particles.spawn({
            x: vent.x, y: vent.y, z: vent.z, vx: Math.cos(round) * out + wx + s.speed.x * 0.5, vy: between(S.spark.up), vz: Math.sin(round) * out + wz + s.speed.z * 0.5,
            life: between(S.spark.life), size: S.spark.size, grow: 0.3, color: kind.spark, colorEnd: kind.cools, alpha: 1, glow: true, gravity: S.spark.falls, drag: 0.9, wander: 3, rot: round, shape: 'disc', hold: 0.4,
          });
        }
        if (s.rain > 0.05 && !gone) for (let n = due(o, 'steam', S.steam.rate * s.rain * Math.min(1, fire.heat), dt); n > 0; n--) {
          side.set(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(S.steam.wide);
          particles.spawn({
            x: vent.x + side.x, y: vent.y + S.steam.above, z: vent.z + side.z, vx: wx * 0.7 + s.speed.x * S.carried, vy: between(S.steam.up), vz: wz * 0.7 + s.speed.z * S.carried,
            life: between(S.steam.life), size: S.size, grow: S.steam.spreads, color: S.steam.color, alpha: S.steam.alpha, drag: S.drag, shape: 'puff', thick: Math.random(), rot: Math.random() * 6.28,
          });
        }
      }
    },
  };
}
