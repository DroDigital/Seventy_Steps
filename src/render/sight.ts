/**
 * What the veil must know of the world it is drawn over (2026-12-28; ui/veil.ts, docs/VEIL.md): where the lantern hangs in the picture; how a gate is
 * seen, and its window; whether there is a roof over it; how much a failing mind sees; and what stands of it all (render/passage.ts), which the veil
 * says. Read as a journey begins and as it ends, from the camera the last picture was drawn with. Render only.
 */

import * as THREE from 'three';
import { GATE_FRAME } from '../data/gateFrames';
import { gatePlace } from '../systems/checkpoints';
import type { GatePlace } from '../world/placements';
import { roofedAt } from '../world/terrain';
import { yawOfDir } from '../world/worldMap';
import { GATE_MIDDLE } from './deep/figures';
import type { Eye, Pane, PaneLight } from './deep/gate';
import type { Opening } from './deep/picture';
import { GATE_OPENING } from './gateOpenings';
import type { Body, Passage } from './passage';
import { openingOf } from './portalOutline';
import { seenBeyond } from './portalViews';
import { portalWindowComes } from './portalWindow';

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A gate that is walked into. */
export interface GateSeen {
  /** Its middle, in the world, and which way it looks (over the ground, of length 1). */
  readonly heart: Spot;
  readonly faces: { readonly x: number; readonly z: number };
  /** The eye that it is seen by now, in its own room (deep/gate.ts); and, once one is through it, in that of its twin. */
  eye(): Eye;
  beyond(): Eye;
  /** How its window is by now (null: it has none yet), and what lights it. */
  pane(): Pane | null;
  readonly lit: PaneLight;
  readonly opening: Opening;
  /** The picture of the land beyond it, its lowest row first, as the world's own window reads it; null where there is none (the demo). */
  readonly land: Promise<ImageBitmap | null>;
}

export interface Sight {
  readonly passage: Pick<Passage, 'stand'>;
  /** Where a place is seen: shares of the picture from its top left, and how large a metre is there (a share of the picture's height). Null where it is behind the eye. */
  seen(p: Spot): { readonly x: number; readonly y: number; readonly metre: number } | null;
  /** Where the lantern's flame is. */
  flame(): Spot;
  /** Where the investigator stands, with what carries them. */
  who(): Body;
  /** Whether the camera is under a roof. */
  roofed(): boolean;
  /** How much a failing mind sees (0..1). */
  stress(): number;
  gate(id: string): GateSeen | null;
}

/** The investigator's share of the picture on foot, and in a saddle (m). */
const ON_FOOT = { around: 0.8, tall: 2.05 } as const;
const MOUNTED = { around: 1.7, tall: 3.1 } as const;

/** `flame`: where the lantern hangs now; `stands`: where the investigator does, and whether something carries them; `stress`: 0..1; `pane`: how a gate's window is (render/portalViews.ts). */
export function createSight(passage: Pick<Passage, 'stand'>, camera: THREE.PerspectiveCamera, flame: () => Spot, stands: () => { readonly at: Spot; readonly rides: boolean }, stress: () => number, pane: (gate: string) => Pane | null): Sight {
  const v = new THREE.Vector4();
  const [room, turn] = [new THREE.Matrix4(), new THREE.Euler()];
  /** The eye in the room of a gate. */
  const before = (gate: GatePlace): Eye => {
    camera.updateMatrixWorld();
    room.makeRotationY(yawOfDir(gate.face)).setPosition(gate.x, gate.y, gate.z).invert().multiply(camera.matrixWorld);
    turn.setFromRotationMatrix(room, 'YXZ');
    const [, , , , , , , , , , , , x, y, z] = room.elements;
    return { at: [x!, y!, z!], turn: turn.y, tilt: turn.x, roll: turn.z, focal: camera.projectionMatrix.elements[5]! / 2 };
  };
  const seen: Sight['seen'] = (p) => {
    camera.updateMatrixWorld();
    v.set(p.x, p.y, p.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    if (v.w <= camera.near) return null;
    return { x: v.x / v.w / 2 + 0.5, y: 0.5 - v.y / v.w / 2, metre: camera.projectionMatrix.elements[5]! / v.w / 2 };
  };
  return {
    passage,
    seen,
    flame() {
      const { x, y, z } = flame();
      return { x, y, z }; // (as it is now: it goes on moving)
    },
    who() {
      const { at, rides } = stands();
      return { x: at.x, y: at.y, z: at.z, ...(rides ? MOUNTED : ON_FOOT) };
    },
    roofed: () => roofedAt(camera.position.x, camera.position.z),
    stress,
    gate(id) {
      const [at, frame] = [gatePlace(id), GATE_FRAME[id]];
      if (!at || !frame) return null;
      const heart = { x: at.x, y: at.y + GATE_MIDDLE, z: at.z };
      const yaw = yawOfDir(at.face);
      const twin = gatePlace(at.to);
      return {
        heart,
        faces: { x: Math.sin(yaw), z: Math.cos(yaw) },
        eye: () => before(at),
        beyond: () => before(twin ?? at),
        pane: () => pane(id),
        lit: seenBeyond(id),
        opening: { ...openingOf(frame), corners: GATE_OPENING[frame] },
        land: portalWindowComes(id).then((picture) => (picture ? createImageBitmap(picture.image as ImageBitmapSource, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : null)),
      };
    },
  };
}
