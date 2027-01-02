/**
 * The line of a limb of the investigator's as it strikes (docs/OUTSIDENESS.md 7.3, docs/IMPACT.md §3), for what its blow does to a body: where it lies on the
 * one it met, and which way it goes there. The simulation says who was struck and by which (systems/limbs.ts); the picture leads the limb
 * through that place on that frame (growthBlows.ts), so the line is told from the place. Its weight goes the way the limb goes: across, with the
 * hand that is not a hand; down, out of the dark and to the beat. Nothing of the game reads it. Pure but for what it reads.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { LimbKind } from '../data/limbBlows';
import type { Game } from '../systems/components';

export interface LimbLine { points: number[]; way: V3; from: V3; to: V3 }

/** Which way each goes as it lands: ahead (away from him), to his right, and up. */
const GOES: Readonly<Record<LimbKind, readonly [ahead: number, right: number, up: number]>> = {
  own: [0.55, 0.55, -0.45], hand: [0.25, 0.95, -0.05], beckon: [-1, 0, 0], shadows: [-0.25, 0.1, -0.95], rhythm: [0.5, 0, -0.85],
};
/** Metres of it that lie on what it meets. */
const LIES = 0.5;

export function limbLine(g: Game, by: Entity, target: Entity, kind: LimbKind): LimbLine | null {
  const { transform, body } = g.ecs.c;
  const [me, tt, size] = [transform.get(by), transform.get(target), body.get(target)];
  if (!me || !tt || !size) return null;
  const [dx, dz] = [tt.pos.x - me.pos.x, tt.pos.z - me.pos.z];
  const far = Math.hypot(dx, dz) || 1;
  const [fx, fz] = [dx / far, dz / far];
  const [ahead, right, up] = GOES[kind];
  const way = { x: fx * ahead - fz * right, y: up, z: fz * ahead + fx * right }; // (right of a way that faces +z is -x)
  const long = Math.hypot(way.x, way.y, way.z);
  for (const k of ['x', 'y', 'z'] as const) way[k] /= long;
  const high = kind === 'shadows' || kind === 'rhythm' ? size.height * 0.88 : Math.min(size.aimHeight * 1.05, me.pos.y + 1.7 - tt.pos.y);
  const near = size.radius * 0.8;
  const at = { x: tt.pos.x - fx * near, y: tt.pos.y + Math.max(0.15, high), z: tt.pos.z - fz * near };
  const points: number[] = [];
  for (let i = 0; i < 4; i++) {
    const k = (i / 3 - 0.5) * LIES;
    points.push(at.x + way.x * k, at.y + way.y * k, at.z + way.z * k);
  }
  const reach = size.radius * 2.2;
  return { points, way, from: { x: me.pos.x, y: me.pos.y + 1.1, z: me.pos.z }, to: { x: at.x + fx * reach, y: at.y, z: at.z + fz * reach } };
}
