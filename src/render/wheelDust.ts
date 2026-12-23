/**
 * What a mount's wheels raise behind them (data/trackTuning.ts RAISED): a cloud off dry ground that hangs and drifts out, snow in powder, sand, clods of
 * mud, leaves, gravel, and the spray of the shallows or of a soaked road. By the metre rolled, more at a pace, more again when the wheels are
 * dragged round or held. Pure: hoofFx.ts hands what it makes to the shared particles.
 */
import { DUST, RAISED, RAISED_WET, TRACKS } from '../data/trackTuning';
import type { GroundKind } from '../world/groundKind';
import type { ParticleSpec } from './particles';
import type { Contact } from './rolling';

export interface Roll { yaw: number; speed: number; /** m/s² across it, to the left. */ lateral: number; /** 0..1: how hard it is held. */ brake: number; /** 0..1: how soaked the ground is. */ wet: number }

export function raisedBy(w: Contact, ground: GroundKind, r: Roll, metres: number, rand: () => number): ParticleSpec[] {
  const soaked = r.wet > TRACKS.soaked;
  const what = (soaked ? RAISED_WET[ground] : undefined) ?? RAISED[ground];
  const pace = Math.min(1, Math.max(0, (r.speed - 1.2) / 7));
  if (!what || pace <= 0) return [];
  const slip = Math.min(1.4, Math.abs(r.lateral) / 7 + r.brake * 1.2);
  const out: ParticleSpec[] = [];
  const between = (a: number, b: number): number => a + (b - a) * rand();
  const some = (n: number): number => Math.floor(n + rand());
  const [s, c] = [Math.sin(r.yaw), Math.cos(r.yaw)];
  const [bx, by, bz] = [w.x - s * 0.18, w.y + 0.08, w.z - c * 0.18]; // where the tyre leaves the ground
  const breadth = w.rubber ? 1 : 0.8;
  const share = metres * breadth * (w.hind ? 1 : 0.45); // the hind wheels go last over it, and it rises behind them
  for (let i = some(DUST.cloud * what.cloud * share * (0.25 + 0.75 * pace + slip) * (soaked ? 1 : 1 - 0.8 * r.wet)); i > 0; i--) {
    const side = between(-0.45, 0.45);
    out.push({
      x: bx, y: by + 0.05, z: bz, vx: s * r.speed * 0.22 + c * side - Math.sign(r.lateral) * c * slip * 0.9, vy: between(0.25, 0.7) + 0.3 * pace, vz: c * r.speed * 0.22 - s * side + Math.sign(r.lateral) * s * slip * 0.9, // (drawn along a little in its wake)
      life: between(...DUST.life) * (soaked ? 0.45 : 1), size: between(...DUST.size) * (0.7 + 0.5 * pace), grow: soaked ? 2 : 3.6, color: [...what.color], alpha: DUST.alpha * (soaked ? 0.7 : 1) * (0.55 + 0.45 * pace), drag: 1.7, shape: 'wisp', spin: between(-0.8, 0.8),
    });
  }
  for (let i = some(DUST.bits * what.bits * share * (0.2 + 0.9 * pace + slip)); i > 0; i--) {
    const side = between(-0.8, 0.8);
    out.push({
      x: bx, y: by, z: bz, vx: -s * between(0.2, 1.4) * pace + c * side, vy: between(0.9, 1.9 + 1.5 * pace), vz: -c * between(0.2, 1.4) * pace - s * side,
      life: between(0.4, 0.85), size: what.shape === 'shard' ? between(0.07, 0.13) : between(0.04, 0.09), grow: 0.9, color: [...what.bit], alpha: 0.9, drag: 0.9, gravity: what.shape === 'shard' && ground !== 'gravel' ? 4.5 : 9.5, shape: what.shape, spin: what.shape === 'shard' ? between(-6, 6) : undefined, floor: ground === 'water' ? undefined : w.y,
    });
  }
  return out;
}
