/**
 * The forms of the far silhouettes, kept (render/skyline.ts draws them): each its layers, its veils, its glow and its lamp (rounds 80 and 117). None of
 * them ever changes, and a game begun wants every one of them at once: they are made ahead, off the page's own thread (2026-12-28; render/madeAhead.ts),
 * and one that is wanted before it has come is made where it is wanted.
 */

import type * as THREE from 'three';
import { farLookOf } from '../data/farLooks';
import type { LampDef } from '../data/horizonLife';
import { SKYLINES, type Silhouette } from '../data/skylines';
import { glowGeometry, glows, lampFor, lampPlace } from './horizonGlow';
import { geometryOf, sculptedOf, type Sculpted } from './sculpted';
import { layersOf, stripGeometry, veilsOf } from './skylineMesh';

export interface FarShape {
  geometry: THREE.BufferGeometry;
  /** Where its lamp stands on it, if it has one. */
  lampAt: { x: number; y: number } | null;
}
export type FarNumbers = Sculpted & { key: string; lampAt: FarShape['lampAt'] };

/** What a failing mind sees on the horizon where nothing is: a city of towers. */
export const FALSE_CITY: { readonly region: string; readonly def: Silhouette } = { region: 'beyond', def: { kind: 'towers', at: [0, 0], width: 700, height: 240, seed: 97 } };

const keyOf = (region: string, def: Silhouette, lamp?: LampDef): string => `${region}:${def.kind}:${def.seed}:${def.width}:${def.height}:${lamp ? 1 : 0}`;

function make(region: string, def: Silhouette, lamp?: LampDef): FarShape {
  const look = farLookOf(region, def.kind);
  const { main, layers } = layersOf(def, look);
  const lampAt = lamp ? lampPlace(main, lamp) : null;
  return { geometry: glowGeometry(stripGeometry(layers), glows(def), lampAt, veilsOf(def.width, def.height, look)), lampAt };
}

const kept = new Map<string, FarShape>();

export function farShape(region: string, def: Silhouette, lamp?: LampDef): FarShape {
  const key = keyOf(region, def, lamp);
  let shape = kept.get(key);
  if (!shape) kept.set(key, (shape = make(region, def, lamp)));
  return shape;
}

/** Every one there is, as numbers. */
export function farNumbers(): FarNumbers[] {
  const all = Object.entries(SKYLINES).flatMap(([region, list]) => list.map((def, index) => ({ region, def, lamp: lampFor(region, index) })));
  return [...all, { ...FALSE_CITY, lamp: undefined }].map(({ region, def, lamp }) => {
    const { geometry, lampAt } = make(region, def, lamp);
    return { key: keyOf(region, def, lamp), lampAt, ...sculptedOf(geometry) };
  });
}

/** One made off the page's thread, kept unless it was wanted before it came. */
export function keepFar({ key, lampAt, ...numbers }: FarNumbers): void {
  if (!kept.has(key)) kept.set(key, { geometry: geometryOf(numbers), lampAt });
}
