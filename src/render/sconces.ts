/**
 * The torches on a dungeon's walls (round 30: they stood where a per-pilaster dice roll put them,
 * crowded in one place and bare in another, on both faces of every wall, outside faces too, and at a
 * fixed height above a wall's lowest point, which on stairs buried some and hung some in the air):
 * now they stand evenly along each stretch of wall, a spacing of the kit's own (`flames`, the share
 * of a four-metre pilaster that bears one), on the faces that look into a room, at a height above the
 * floor of that room, each an iron bracket and cup, and every one a light (round 87: its flame is the
 * pixel flame's, flames.ts, and no cone of one is built). Pure but for the geometry it makes.
 */

import type * as THREE from 'three';
import { TORCH_OUT, torchBody } from './fireBodies';
import type { LightSpot } from './worldLights';

const HEIGHT = 1.95; // metres above the floor: the flame stands a little over a man's head
const FLAME = 0.22; // metres over that its light stands (the flame's foot 0.2 under it: LIGHTS.flames.torch)
const SPAN = [4, 14] as const; // the nearest and the farthest apart two torches stand along a wall
export const EDGE = 1.2; // metres from the end of a stretch of wall (a doorway's jamb, a corner) that a torch keeps

/** Where along a stretch of wall `len` metres long (from its middle, −len/2 … len/2) the torches stand: evenly, none where `flames` is nothing or the stretch is short. */
export function torchStops(len: number, flames: number): number[] {
  if (flames <= 0 || len < 4.5) return [];
  const spacing = Math.min(SPAN[1], Math.max(SPAN[0], 4 / flames));
  const n = Math.max(1, Math.round(len / spacing));
  return Array.from({ length: n }, (_, j) => {
    const t = -len / 2 + ((j + 0.5) * len) / n;
    const edge = Math.max(0, len / 2 - EDGE);
    return Math.min(edge, Math.max(-edge, t));
  });
}

/** Which faces of a wall a torch may stand on: `+1`, `−1` (the sides of its across axis), or both for a wall with a room on each side; `inner` is the one side an outer wall has a room on (0: both). */
export const facesOf = (inner: number, index: number): number => (inner !== 0 ? inner : index % 2 ? 1 : -1);

export interface SconceSite {
  x: number;
  z: number;
  across: number; // +1 or −1: which way the wall's face looks, along its across axis
  alongX: boolean;
  floor: number; // the floor of the room it lights
}

/** What a torch hangs by, kept beside its light for what may have to move it (torchWay.ts): its bracket's geometry, the point of its wall's face behind it, which way that looks, and the other places along its wall it could hang at, the nearest first, each as a move from where it is. */
export interface Bracket { parts: readonly THREE.BufferGeometry[]; face: [x: number, z: number]; out: [x: number, z: number]; others: () => [dx: number, dy: number, dz: number][] }
const BRACKETS = new WeakMap<LightSpot, Bracket>();
export const bracketOf = (light: LightSpot): Bracket | undefined => BRACKETS.get(light);
export const keepBracket = (light: LightSpot, b: Bracket): void => void BRACKETS.set(light, b);

/** The light of a torch hung there: all that is asked of a place before one is hung (a torch is a thousand points of iron, and most places asked are refused). */
export function sconceLight(s: SconceSite, thick: number): LightSpot {
  const [ox, oz] = s.alongX ? [0, s.across] : [s.across, 0]; // out of the wall
  const out = thick / 2 + TORCH_OUT;
  return { x: s.x + ox * out, y: s.floor + HEIGHT + FLAME, z: s.z + oz * out, kind: 'torch' };
}

/** One torch: its bracket, the brand that stands in it (render/fireBodies.ts), and its light (its flame is flames.ts's, on the brand's head). */
export function sconce(s: SconceSite, thick: number): { iron: THREE.BufferGeometry; brand: THREE.BufferGeometry; light: LightSpot } {
  const [ox, oz] = s.alongX ? [0, s.across] : [s.across, 0];
  const body = torchBody(Math.abs(Math.sin(s.x * 12.9898 + s.z * 78.233) * 43.7) % 1, Math.atan2(ox, oz), s.x + (ox * thick) / 2, s.floor + HEIGHT + FLAME - 0.2, s.z + (oz * thick) / 2);
  return { ...body, light: sconceLight(s, thick) };
}
