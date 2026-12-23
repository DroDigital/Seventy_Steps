/**
 * A lamp hung in a room or a hall (2026-12-23): its metal, its glass and its wax laid in the dressing's groups, and the light it gives with a flame on its wick, all of
 * them going by one motion where it swings (render/motion.ts); and the same as the pieces of a thing of the land (`lampPieces`: a lighthouse's lamp room, a galley's
 * stern). The forms: render/lampForms.ts. Render only.
 */

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type * as THREE from 'three';
import type { HallOut } from './hallWalls';
import { lampLight, type Lamp } from './lampForms';
import { carried, carryMove, moving, type Move } from './motion';
import type { Piece, PropMat } from './propShapes';
import type { LightSpot } from './worldLights';

type P3 = readonly [number, number, number];
/** A frame of the world: where it stands and how it is turned (a room's: its middle, on its floor). */
export interface LampFrame { x: number; y: number; z: number; yaw: number }
const WORLD: LampFrame = { x: 0, y: 0, z: 0, yaw: 0 };

/** Hangs `l` from (or stands it on) `at` in `frame`, into `out`, its light into `lights`; `m`: what it swings by, in that frame; `o`: what else its light says. */
export function hangLamp(out: HallOut, lights: LightSpot[], l: Lamp, at: P3, m?: Move, frame: LampFrame = WORLD, o: Partial<LightSpot> = {}): void {
  const { x, y, z, yaw } = frame;
  const lay = (group: 'iron' | 'glassware' | 'faint' | 'glow', geos: readonly THREE.BufferGeometry[]): void => {
    if (!geos.length) return;
    const g = mergeGeometries([...geos])!.translate(at[0], at[1], at[2]);
    if (m) moving(g, m);
    g.rotateY(yaw).translate(x, y, z);
    if (m) carryMove(g, yaw, x, y, z);
    out[group].push(g);
  };
  lay('iron', l.metal);
  lay('glassware', l.glass);
  lay('faint', l.wax);
  lay('glow', l.lit ?? []);
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const place = ([a, b, d]: P3): { x: number; y: number; z: number } => ({ x: (a + at[0]) * c + (d + at[2]) * s + x, y: b + at[1] + y, z: -(a + at[0]) * s + (d + at[2]) * c + z });
  if (l.wicks.length) lights.push({ ...lampLight(l, place), ...(m && { swings: carried(m, yaw, x, y, z) }), ...o });
}

/** `l` as pieces of a thing of the land, hung from (or stood on) `at` in the thing's own frame; `m`: what it rides by, in that frame; `o`: what else its light says. */
export function lampPieces(l: Lamp, at: P3, m?: Move, o: Partial<Piece> = {}): Piece[] {
  const lay = (mat: PropMat, geos: readonly THREE.BufferGeometry[]): Piece[] => {
    if (!geos.length) return [];
    const geo = mergeGeometries([...geos])!.translate(at[0], at[1], at[2]);
    return [{ mat, geo: m ? moving(geo, m) : geo }];
  };
  const { x, y, z, kind, burns, flame, power, seat, halo, haloGain, wicks } = lampLight(l, ([a, b, c]) => ({ x: a + at[0], y: b + at[1], z: c + at[2] }));
  return [...lay('metal', l.metal), ...lay('glassware', l.glass), ...lay('wax', l.wax), ...lay('glow', l.lit ?? []), { mat: 'glow', light: kind, at: [x, y, z], burns, flame, power, seat, halo, haloGain, wicks, ...(m && { swings: m }), ...o }];
}
