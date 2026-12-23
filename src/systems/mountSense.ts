/**
 * A mount's own sense (2026-12-23): what is narrow and stands in its way, a tree, a stone, a post, it goes round of itself, by as little as will do and
 * to the side its driver leans to, and back to the way asked. It is never turned from what is broad: a house, a wall or a gate ridden at is the
 * driver's to mind. Pure: it answers with the heading to steer for.
 */
import { wrapAngle, type V3 } from '../core/geom';
import { MOUNT_SENSE as S, noseOf } from '../data/mounts';
import { colliderBounds, colliderGap, type Collider } from '../world/colliders';
import type { Game } from './components';
import { shapeOf } from './mountGround';

const breadth = (c: Collider): number => (c.kind === 'cylinder' ? c.radius : c.kind === 'box' ? Math.max(c.max.x - c.min.x, c.max.z - c.min.z) / 2 : Math.max(c.hx, c.hz));

/** The solid things standing within `reach` of a point, at a rider's height, but what a mount goes over. */
function about(g: Game, x: number, z: number, y: number, reach: number): Collider[] {
  const out: Collider[] = [];
  const seen = new Set<Collider>();
  for (const list of [g.world.colliders, g.world.near?.(x - reach, z - reach, x + reach, z + reach) ?? []]) {
    for (const c of list) {
      const b = colliderBounds(c);
      if (c.low || b.x0 > x + reach || b.x1 < x - reach || b.z0 > z + reach || b.z1 < z - reach || seen.has(c) || g.world.off.has(c)) continue;
      const [lo, hi] = c.kind === 'box' ? [c.min.y, c.max.y] : [c.y0, c.y1];
      if (hi < y - 3 || lo > y + 4) continue;
      seen.add(c);
      out.push(c);
    }
  }
  return out;
}

/** The first of `things` a mount `half` wide meets going `far` metres along `yaw` from `from`. */
function meets(things: readonly Collider[], at: V3, yaw: number, from: number, far: number, half: number): { thing: Collider; when: number } | null {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (let d = from; d <= far; d += 0.4) {
    for (const thing of things) if (colliderGap(thing, at.x + s * d, at.z + c * d) < half) return { thing, when: d };
  }
  return null;
}

/** The heading to steer for: `face`, or a little to one side of it to go round something narrow. */
export function wayRound(g: Game, at: V3, yaw: number, face: number, speed: number): number {
  const id = g.player.mount.active;
  if (!id || speed < 0.4 || Math.abs(wrapAngle(face - yaw)) > 0.9) return face; // (coming about: no way is held yet)
  const nose = noseOf(id);
  const far = nose + S.ahead[0] + S.ahead[1] * speed;
  const things = about(g, at.x + Math.sin(face) * far * 0.5, at.z + Math.cos(face) * far * 0.5, at.y, far * 0.5 + 3);
  if (!things.length) return face;
  const half = Math.max(...shapeOf(g).map(([, r]) => r)) + S.room;
  const first = meets(things, at, face, 0.6, far, half);
  if (!first || breadth(first.thing) > S.narrow) return face;
  const lean = Math.sign(wrapAngle(yaw - face)) || 1; // the side it already goes to, so it does not waver between two
  let best: { yaw: number; when: number } = { yaw: face, when: first.when };
  for (let off = 0.07; off <= S.veer; off += 0.07) {
    for (const side of [lean, -lean]) {
      const way = face + off * side;
      const met = meets(things, at, way, 0.6, far, half);
      if (!met) return wrapAngle(way);
      if (met.when > best.when + 2) best = { yaw: way, when: met.when }; // no way is open all along: the one that is longest open
    }
  }
  return wrapAngle(best.yaw);
}
