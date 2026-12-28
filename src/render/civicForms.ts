/**
 * What a town's named building carries beyond a house's walls (2026-11-28; world/civics.ts, world/props.ts `Civic`): the portico of a
 * hall (Innsmouth's "large pillared hall" of the Order of Dagon, a college's, a court house's): a paved floor, four columns that the
 * colliders hold too (world/houseAddons.ts `porticoColumns`), an entablature and a pediment over them; and a mill's stack. In the
 * house's own frame (front toward +z, feet at y = 0), by the material each part joins.
 */

import * as THREE from 'three';
import { PORTICO, porticoColumns } from '../world/houseAddons';
import type { Prop } from '../world/props';
import type { Extra } from './houseExtras';
import { roofAt, type Profile } from './houseRoof';
import { pedimentOf } from './houseShape';
import { box, tileUv, tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';

/** A triangular prism along z, `len` long, `half` wide each way and `rise` high from its foot at y = 0 (houseExtras' gablet). */
const gablet = (half: number, rise: number, len: number): THREE.BufferGeometry =>
  new THREE.CylinderGeometry(1, 1, len, 3).rotateX(-Math.PI / 2).translate(0, 0.5, 0).scale(half / Math.sin(Math.PI / 3), rise / 1.5, 1);

/** How far back from the front wall a portico's pediment runs into the roof: to where the slope stands over its peak (2026-11-29: it ended a quarter metre in, its back a triangle standing up out of the roof). */
export function pedimentBack(profile: Profile, wd: number, peak: number): number {
  let zb = wd - 0.25;
  while (zb > 0 && roofAt(profile, zb) < peak + 0.05) zb -= 0.1;
  return zb;
}

/** The portico before a hall's door: `top` its eaves, `profile` the roof's, `stone` the ground's stone; its floor is returned apart, for the footing's material. */
export function portico(p: Prop, wd: number, top: number, profile: Profile, trim: Rgb, stone: Rgb): Extra & { floor: THREE.BufferGeometry[] } {
  const cols = porticoColumns(p);
  const out: Extra & { floor: THREE.BufferGeometry[] } = { wall: [], roof: [], trim: [], floor: [] };
  if (!cols.length) return out;
  const span = Math.abs(cols[0]![0]) * 2 + 1;
  const z = wd + PORTICO.out;
  const hc = top - 0.55 - 0.2;
  out.floor.push(tileUv(box(span + 0.6, 0.2, PORTICO.out + 0.7, 0, 0.1, wd + (PORTICO.out + 0.7) / 2 - 0.05, scaleRgb(stone, 0.78)), span, 2));
  for (const [x] of cols) {
    out.trim.push(tint(new THREE.CylinderGeometry(PORTICO.r * 0.86, PORTICO.r, hc - 0.5, 16).translate(x, 0.2 + 0.3 + (hc - 0.5) / 2, z), trim));
    out.trim.push(box(0.84, 0.3, 0.84, x, 0.2 + 0.15, z, scaleRgb(trim, 0.85)), box(0.8, 0.22, 0.8, x, 0.2 + hc - 0.09, z, trim));
  }
  out.trim.push(box(span + 0.5, 0.5, 0.7, 0, top - 0.3, z, trim)); // the entablature over the columns
  for (const s of [-1, 1]) out.trim.push(box(0.5, 0.5, PORTICO.out - 0.3, s * (span / 2), top - 0.3, wd + (PORTICO.out - 0.3) / 2 + 0.02, trim)); // and back to the wall either side
  const gable = pedimentOf(p, top)!;
  const zb = pedimentBack(profile, wd, gable.foot + gable.rise);
  const len = wd + PORTICO.out + 0.55 - zb; // its front where it was, its back inside the roof
  out.roof.push(gablet(gable.half, gable.rise, len).translate(0, gable.foot, zb + len / 2));
  return out;
}

/** A mill's stack at the back of its shed: a square shaft of the town's brick standing `over` metres above the ridge, banded at its head; returns its top, for the smoke. */
export function stack(wx: number, wd: number, ridge: number, brick: Rgb, over = 7): { geo: THREE.BufferGeometry[]; top: [number, number, number] } {
  const [x, z, h] = [wx * 0.62, -wd * 0.45, ridge + over];
  return {
    geo: [tileUv(box(1.5, h, 1.5, x, h / 2, z, brick), 1.5, h), box(1.8, 0.3, 1.8, x, h - 0.6, z, scaleRgb(brick, 0.8)), box(1.74, 0.24, 1.74, x, h + 0.05, z, scaleRgb(brick, 0.7))],
    top: [x, h + 0.2, z],
  };
}
