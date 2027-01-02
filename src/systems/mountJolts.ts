/**
 * Knee-high things gone over (2026-12-23): a stump, a fallen log, a small stone does not stop a mount (mountGround.ts). Its wheels are lifted over it,
 * which the picture reads (`lowAbout`, `riseOver`), and each that strikes one takes a little of the pace and says so (`MountJolt`). Pure.
 */
import type { V3 } from '../core/geom';
import { MOUNT_AXLES, MOUNT_SENSE, MOUNT_TRAVERSAL } from '../data/mounts';
import { colliderBounds, colliderGap, type Collider } from '../world/colliders';
import type { Game } from './components';

const LIFT = 0.3; // metres a wheel is lifted at the most: a tall stump is shouldered down, a stone sinks a little
const LEAD = 0.36; // metres before and after it that a wheel's round is already on it

export function lowAbout(g: Game, x: number, z: number, reach = 5.5): Collider[] {
  const out: Collider[] = [];
  for (const list of [g.world.colliders, g.world.near?.(x - reach, z - reach, x + reach, z + reach) ?? []]) {
    for (const c of list) {
      if (!c.low || g.world.off.has(c)) continue;
      const b = colliderBounds(c);
      if (b.x0 < x + reach && b.x1 > x - reach && b.z0 < z + reach && b.z1 > z - reach) out.push(c);
    }
  }
  return out;
}

/** Metres a wheel or a hoof at (x, z) is lifted by the low thing under it; `y`, the ground there. */
export function riseOver(low: readonly Collider[], x: number, z: number, y: number): number {
  let most = 0;
  for (const c of low) {
    const gap = colliderGap(c, x, z);
    if (gap >= LEAD) continue;
    const on = 1 - gap / LEAD;
    most = Math.max(most, Math.min(LIFT, Math.max(0, (c.kind === 'box' ? c.max.y : c.y1) - y) * 0.8) * on * on * (3 - 2 * on));
  }
  return most;
}

/** The wheels struck this step, after the mount has moved. */
export function joltSystem(g: Game, at: V3, yaw: number): void {
  const mount = g.player.mount;
  if (!mount.active) return;
  const low = lowAbout(g, at.x, at.z);
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  let wheel = 0;
  for (const [ahead, half] of MOUNT_AXLES[mount.active]) {
    for (const side of [1, -1]) {
      const [x, z] = [at.x + s * ahead + c * half * side, at.z + c * ahead - s * half * side];
      const y = low.length ? g.world.ground(x, z, at.y) : 0;
      const rise = low.length ? riseOver(low, x, z, y) : 0;
      if (rise > 0.1 && !mount.risen[wheel] && mount.speed > 1) {
        const force = Math.min(1, mount.speed / MOUNT_TRAVERSAL.gallop) * Math.min(1, rise / 0.25);
        g.events.emit('MountJolt', { at: { x, y, z }, force, ahead, side });
        mount.speed *= 1 - MOUNT_SENSE.over * force;
      }
      mount.risen[wheel] = rise > (mount.risen[wheel] ? 0.04 : 0.1);
      wheel++;
    }
  }
}
