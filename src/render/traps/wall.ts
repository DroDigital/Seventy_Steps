/** Where a trap's hardware is set into a wall (2026-12-31): the wall its mouth looks out of, and the one it looks at. Render only. */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { raycast } from '../../world/colliders';
import type { LiveTrap } from '../../systems/dungeonTraps';
import { unitXZ } from '../../systems/trapHits';
import type { TrapStage } from './made';

export interface WallSeat {
  mount: THREE.Group; // its origin on the wall's face behind the mouth, +z out into the room, +x to the right of whoever looks at it from behind, +y up
  mouth: number; // metres from the wall's face to where what it throws begins to strike
  way: { x: number; z: number }; // out into the room
  far: V3; // where its line meets the wall across the room
}

export function wallSeat(l: LiveTrap, s: TrapStage): WallSeat {
  const [from, to] = [l.p.from!, l.p.to!];
  const way = unitXZ(from, to);
  const stops = (c: Parameters<Parameters<typeof raycast>[3] & object>[0]): boolean => c !== l.collider && !c.fall && !c.lightPass;
  const reach = 1.1;
  const back = Math.min(1, raycast(s.g.world, from, { x: from.x - way.x * reach, y: from.y, z: from.z - way.z * reach }, stops));
  const mouth = back < 1 ? back * reach : 0.4;
  const beyond = 30;
  const across = Math.min(1, raycast(s.g.world, from, { x: from.x + way.x * beyond, y: from.y, z: from.z + way.z * beyond }, stops)) * beyond;
  const mount = new THREE.Group();
  mount.position.set(from.x - way.x * mouth - l.p.at.x, from.y - l.p.at.y, from.z - way.z * mouth - l.p.at.z);
  mount.rotation.y = Math.atan2(way.x, way.z);
  return { mount, mouth, way: { x: way.x, z: way.z }, far: { x: from.x + way.x * across, y: from.y, z: from.z + way.z * across } };
}
