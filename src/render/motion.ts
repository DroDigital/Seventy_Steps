/**
 * What moves of itself in a place (2026-12-12, asked: "animations" for the arenas and the dungeons): a geometry may be given a motion of
 * its own, a turn about an axis through a pivot at a steady rate (a ring of the Gate, a sail), a swing about it (a bottle on its string,
 * a censer, a hanged thing), and a bob up and down (what floats). The motion is four attributes on its points (`aPivot`, `aAxis`,
 * `aMove`, `aBob`) that the world shader's MOVE block reads (shaders/world.ts): the batchers (propMeshes.ts for a set's pieces,
 * siteMeshes.ts for a dungeon's dressing) put every moving geometry in a mesh of its own material. A moving piece has no collider of
 * its own shape: it is for what hangs, floats or turns overhead, or turns within the collider it has. Its shadow moves with it (2026-12-27;
 * it cast none: render/casterScene.ts).
 * A builder must not merge a moving geometry with one that stands still (their attributes differ): it returns it as a piece of its own.
 */

import * as THREE from 'three';

export interface Move {
  pivot: readonly [number, number, number]; // the point it turns or swings about, in the geometry's own frame
  axis?: readonly [number, number, number]; // the axis through it (up, when absent)
  spin?: number; // radians a second it turns, steadily
  swing?: number; // radians it swings to either side
  rate?: number; // radians a second of the swing's phase (1.2)
  phase?: number; // radians: its own place in the swing and the bob, so two side by side do not move as one
  bob?: number; // metres it rises and sinks
  bobRate?: number; // radians a second of the bob's phase (0.8)
}

/** Gives `geo` a motion: every point of it moves as one body. Returns it. */
export function moving<G extends THREE.BufferGeometry>(geo: G, m: Move): G {
  const n = geo.getAttribute('position').count;
  const [pivot, axis, move, bob] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 4), new Float32Array(n * 2)];
  const a = m.axis ?? [0, 1, 0];
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  for (let i = 0; i < n; i++) {
    pivot.set(m.pivot, i * 3);
    axis.set([a[0] / len, a[1] / len, a[2] / len], i * 3);
    move.set([m.spin ?? 0, m.swing ?? 0, m.rate ?? 1.2, m.phase ?? 0], i * 4);
    bob.set([m.bob ?? 0, m.bobRate ?? 0.8], i * 2);
  }
  geo.setAttribute('aPivot', new THREE.BufferAttribute(pivot, 3));
  geo.setAttribute('aAxis', new THREE.BufferAttribute(axis, 3));
  geo.setAttribute('aMove', new THREE.BufferAttribute(move, 4));
  geo.setAttribute('aBob', new THREE.BufferAttribute(bob, 2));
  return geo;
}

/** Whether a geometry moves. */
export const isMoving = (geo: THREE.BufferGeometry): boolean => !!geo.getAttribute('aMove');

/** A moving geometry that was turned by `yaw` about the upright and moved by (x, y, z), as `rotateY().translate()` does its points: its pivot and axis follow. */
export function carryMove(geo: THREE.BufferGeometry, yaw: number, x: number, y: number, z: number): void {
  const [pivot, axis] = [geo.getAttribute('aPivot'), geo.getAttribute('aAxis')];
  if (!pivot || !axis) return;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (let i = 0; i < pivot.count; i++) {
    const [px, pz] = [pivot.getX(i), pivot.getZ(i)];
    pivot.setXYZ(i, px * c + pz * s + x, pivot.getY(i) + y, -px * s + pz * c + z);
    const [ax, az] = [axis.getX(i), axis.getZ(i)];
    axis.setXYZ(i, ax * c + az * s, axis.getY(i), -ax * s + az * c);
  }
  pivot.needsUpdate = true;
  axis.needsUpdate = true;
}

/** A motion said in a piece's own frame, once the piece is turned by `yaw` and set down at (x, y, z): what `carryMove` does to a geometry's. */
export function carried(m: Move, yaw: number, x: number, y: number, z: number): Move {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [p, a] = [m.pivot, m.axis ?? [0, 1, 0]];
  return { ...m, pivot: [p[0] * c + p[2] * s + x, p[1] + y, -p[0] * s + p[2] * c + z], axis: [a[0] * c + a[2] * s, a[1], -a[0] * s + a[2] * c] };
}

/** Where a point of a moving geometry is at `time`, as the shader has it (for a test, or a light that follows). */
export function movedPoint(p: readonly [number, number, number], m: Move, time: number): [number, number, number] {
  const a = m.axis ?? [0, 1, 0];
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  const k = [a[0] / len, a[1] / len, a[2] / len] as const;
  const ang = (m.spin ?? 0) * time + (m.swing ?? 0) * Math.sin((m.rate ?? 1.2) * time + (m.phase ?? 0));
  const v = [p[0] - m.pivot[0], p[1] - m.pivot[1], p[2] - m.pivot[2]] as const;
  const [cs, sn] = [Math.cos(ang), Math.sin(ang)];
  const dot = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const cross = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]] as const;
  const r = [0, 1, 2].map((i) => v[i]! * cs + cross[i]! * sn + k[i]! * dot * (1 - cs));
  return [m.pivot[0] + r[0]!, m.pivot[1] + r[1]! + (m.bob ?? 0) * Math.sin((m.bobRate ?? 0.8) * time + (m.phase ?? 0) * 1.7), m.pivot[2] + r[2]!];
}

/** The MOVE block's attributes and its turn (shaders/world.ts). */
export const MOVE_GLSL = /* glsl */ `
attribute vec3 aPivot; // render/motion.ts: the point a moving piece turns or swings about, in the mesh's own frame
attribute vec3 aAxis; // the axis through it
attribute vec4 aMove; // (spin rad/s, swing rad, the swing's rate rad/s, phase)
attribute vec2 aBob; // (metres, rate rad/s)
vec3 turnAbout(vec3 v, vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
`;

/** The MOVE block's body: `pos` and `nrm` are the point and its normal in the mesh's frame. */
export const MOVE_APPLY_GLSL = /* glsl */ `
  float moveAngle = aMove.x * uTime + aMove.y * sin(aMove.z * uTime + aMove.w);
  pos = aPivot + turnAbout(pos - aPivot, aAxis, moveAngle);
  nrm = turnAbout(nrm, aAxis, moveAngle);
  pos.y += aBob.x * sin(aBob.y * uTime + aMove.w * 1.7);
`;
