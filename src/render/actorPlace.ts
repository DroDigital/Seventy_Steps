/**
 * Where a figure stands, for actorViews.ts: the lie of the land under its feet (render/gait.ts and poses.ts bend the legs to it), and a
 * person with a chair or a post of their own (data/npcActs.ts) stepping clear of it as they stand, the chair and table kept where they
 * were set. Read-only on the simulation. (Taken out of actorViews.ts in round 116.)
 */

import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import type { Post } from '../data/npcActs';
import type { Game } from '../systems/components';
import { poiSite } from '../world/poiSites';
import type { Figure } from './figures';
import type { Ground } from './gait';

/** The lie of the land about a figure standing on it (none on a floor, deck or step: those are level). `ground`: how high it is, where that is not the world's own to say (one who walks into a gate). */
export function groundAbout(g: Game, root: THREE.Object3D, ground: (x: number, z: number) => number = g.world.ground): Ground | undefined {
  const [rx, ry, rz, yaw] = [root.position.x, root.position.y, root.position.z, root.rotation.y];
  if (Math.abs(ground(rx, rz) - ry) > 0.05) return undefined;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return (x, z) => Math.min(0.3, Math.max(-0.3, ground(rx + x * c + z * s, rz - x * s + z * c) - ry));
}

/** One with a chair or a post of their own, `actK` into their act: they step clear of it as they stand, and the chair and table stay where they were set, whichever way the figure turns. */
export function placeAt(g: Game, f: Figure, actK: number, post: Post): void {
  const up = 1 - Math.min(1, Math.max(0, actK));
  const away = post.rise * up * up * (3 - 2 * up);
  const yaw = f.root.rotation.y;
  f.root.position.x += Math.sin(yaw) * away;
  f.root.position.z += Math.cos(yaw) * away;
  // One who sits for a while somewhere else (data/sitsAway.ts) has a chair there; their own is left standing where it always does, and is empty.
  if (f.away) f.away.visible = post.fixture === 'folding';
  if (f.fixture) set(g, f, f.fixture, post.home ?? post);
  if (f.away?.visible) set(g, f, f.away, post);
}

/** Sets a thing that hangs on a figure down where `post` is, whichever way the figure stands. */
function set(g: Game, f: Figure, fx: THREE.Group, post: Post): void {
  const yaw = f.root.rotation.y;
  const [dx, dz] = [post.x - f.root.position.x, post.z - f.root.position.z];
  const [s, c] = [f.root.scale, Math.cos(yaw)];
  const sn = Math.sin(yaw);
  fx.position.set((dx * c - dz * sn) / s.x, (g.world.ground(post.x, post.z) - f.root.position.y) / s.y, (dx * sn + dz * c) / s.z);
  fx.rotation.y = wrapAngle(post.yaw - yaw);
  fx.scale.set(1 / s.x, 1 / s.y, 1 / s.z);
}

/** Points of the world, and of the place of interest `poi` (metres out of its front, to its left, over the ground there), in the frame of a figure at `root` before its own scale: what an act made for one person alone is laid out by (render/personActs/). */
export function pointOfPlace(g: Game, root: THREE.Object3D, poi?: string): { world(x: number, y: number, z: number): THREE.Vector3; place(out: number, left: number, up: number): THREE.Vector3 } {
  const [s, c] = [Math.sin(root.rotation.y), Math.cos(root.rotation.y)];
  const [p, k] = [root.position, root.scale];
  const world = (x: number, y: number, z: number): THREE.Vector3 => {
    const [dx, dz] = [x - p.x, z - p.z];
    return new THREE.Vector3((dx * c - dz * s) / k.x, (y - p.y) / k.y, (dx * s + dz * c) / k.z);
  };
  const site = (poi && poiSite(poi)) || { x: p.x, z: p.z, yaw: root.rotation.y };
  const [sin, cos] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  const floor = g.world.ground(site.x, site.z);
  return { world, place: (out, left, up) => world(site.x + sin * out - cos * left, floor + up, site.z + cos * out + sin * left) };
}
