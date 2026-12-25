/**
 * The match the investigator lights a lamp with (the clip `kindle`, tools/player/clips/items.py: struck up the front of his coat, held off till it burns clean, bowed to the
 * lamp with, shaken out as he straightens). Struck, it takes fire and flares, burns down to a small flame that stands on its head wherever his hand has it, lights the hand and the coat about it,
 * and is out before it leaves his fingers (2026-12-23: its head glowed from the moment he had it, and nothing burned). Render only: render/actorViews.ts asks for it.
 */

import * as THREE from 'three';
import { kindle, standFire } from './looseFires';

const HEAD = new THREE.Vector3(0, -0.139, 0.02); // the end of it, in the hand's frame (tools/player/model_gear.py `match`)
const AT = { struck: 5.5, flares: 9.5, settles: 13.5, shaken: 26, out: 29 } as const; // frames of the move (its head is in the lamp from the twentieth to the twenty-fifth)
const TALL = { flare: 0.1, burn: 0.045 } as const; // metres
const { smoothstep } = THREE.MathUtils;

/** How tall its flame is at `frame` of the move that strikes it. */
export function matchAt(frame: number): number {
  const up = smoothstep(frame, AT.struck, AT.flares) * TALL.flare - smoothstep(frame, AT.flares, AT.settles) * (TALL.flare - TALL.burn);
  return up * (1 - smoothstep(frame, AT.shaken, AT.out)) * (frame > AT.settles ? 1 + 0.08 * Math.sin(frame * 1.7) : 1);
}

const head = new THREE.Vector3();

/** The match of whoever `key` is, at `frame` of the move that strikes one (null: that is not what he does). */
export function burnMatch(key: object, match: THREE.Object3D, frame: number | null): void {
  const tall = frame === null || !match.visible ? 0 : matchAt(frame);
  if (match.visible) ((match as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uEmissive.value = tall > 0 ? 0.35 : 0;
  if (tall <= 0) return kindle(key, null);
  match.localToWorld(head.copy(HEAD));
  standFire(head.x, head.y, head.z, tall, { form: 'wick', full: TALL.burn, own: 0.37 });
  kindle(key, { x: head.x, y: head.y + 0.6 * tall, z: head.z, kind: 'lamp', flame: 0, halo: 0.24, haloGain: 0.35, power: 2.4 * tall, slight: true });
}
