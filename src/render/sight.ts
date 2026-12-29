/**
 * What the veil must know of the world it is drawn over (2026-12-28; ui/veil.ts, docs/VEIL.md): where the lantern hangs, and a gate stands, in the
 * picture; whether there is a roof over it; how much a failing mind sees; and what stands of it all (render/passage.ts), which the veil says. Read as
 * a journey begins and as it ends, from the camera the last picture was drawn with. Render only.
 */

import * as THREE from 'three';
import { GATE_FRAME } from '../data/gateFrames';
import { gatePlace } from '../systems/checkpoints';
import { roofedAt } from '../world/terrain';
import { yawOfDir } from '../world/worldMap';
import { GATE_MIDDLE } from './deep/figures';
import type { Opening } from './deep/picture';
import { GATE_OPENING } from './gateOpenings';
import type { Body, Passage } from './passage';
import { openingOf } from './portalOutline';
import { portalWindow } from './portalWindow';

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A gate as it is seen now. */
export interface Mouth {
  /** Its middle: shares of the picture from its top left. */
  readonly at: readonly [x: number, y: number];
  /** How large a metre of it is (a share of the picture's height), and how wide it is seen against its own width: from aside it is narrow. */
  readonly metre: number;
  readonly wide: number;
}

/** A gate that is walked into. */
export interface GateSeen {
  /** Its middle, in the world, and which way it looks (over the ground, of length 1). */
  readonly heart: Spot;
  readonly faces: { readonly x: number; readonly z: number };
  /** Null where it is behind the eye. */
  mouth(): Mouth | null;
  readonly opening: Opening;
  /** The picture of the land beyond it; null where there is none (the demo), or none yet. */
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

/** `flame`: where the lantern hangs now; `stands`: where the investigator does, and whether something carries them; `stress`: 0..1. */
export function createSight(passage: Pick<Passage, 'stand'>, camera: THREE.PerspectiveCamera, flame: () => Spot, stands: () => { readonly at: Spot; readonly rides: boolean }, stress: () => number): Sight {
  const v = new THREE.Vector4();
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
      const picture = portalWindow(id)?.image as ImageBitmapSource | undefined;
      const heart = { x: at.x, y: at.y + GATE_MIDDLE, z: at.z };
      const yaw = yawOfDir(at.face);
      const faces = { x: Math.sin(yaw), z: Math.cos(yaw) };
      const beside = (m: number): Spot => ({ x: heart.x + faces.z * m, y: heart.y, z: heart.z - faces.x * m });
      return {
        heart,
        faces,
        mouth() {
          const [middle, a, b] = [seen(heart), seen(beside(-0.5)), seen(beside(0.5))];
          return middle && a && b && { at: [middle.x, middle.y], metre: middle.metre, wide: (Math.abs(b.x - a.x) * camera.aspect) / middle.metre };
        },
        opening: { ...openingOf(frame), corners: GATE_OPENING[frame] },
        land: picture ? createImageBitmap(picture, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : Promise.resolve(null),
      };
    },
  };
}
