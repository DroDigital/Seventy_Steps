/**
 * The materials of a site's meshes (render/siteMeshes.ts), one for each group of a dungeon's kit, made once: a kit's texture, the glow of a
 * flame's glass, the faint light of a room, and the same again brought forward for what is laid on a wall or a floor.
 */

import * as THREE from 'three';
import type { KitTexture } from '../data/kits';
import { DUNGEON_LIGHT } from '../data/tuning';
import type { FloorArt } from './floorInlay';
import { createSheetMaterial } from './waterSheet';
import { CLEAR_GLASS, createWorldMaterial } from './worldMaterial';

type SiteTexture = KitTexture | FloorArt | 'cloth';
/** A material group. The `+` suffix brings attached detail forward at depth ties. */
type Still = 'polishedWood+' | 'iron+' | 'glassware' | 'pool+' | KitTexture | 'glow' | 'faint' | `${SiteTexture | 'glow' | 'faint'}+`;
/** ...and the `~` suffix is what moves of itself (2026-12-12; render/motion.ts), a mesh of its own; the `^` suffix what a foot presses, a cushion of moss (2026-12-15; the world shader's TREAD block). */
export type Group = Still | `${Still}~` | `${Still}^` | 'hill'; // ('hill': the hill over a barrow, in its realm's ground: 2026-12-23, render/hillMesh.ts; siteMeshes.ts gives it the terrain's material)

/** Whether a geometry is moved by a foot (it carries `aTread`: the world shader's TREAD block). */
export const isTread = (geo: THREE.BufferGeometry): boolean => !!geo.getAttribute('aTread');
/** Organic surfaces blend rotated copies. A fixed pattern can blend shifted copies where its joints stay aligned. */
const UNPATTERNED: ReadonlySet<string> = new Set(['mud', 'rot', 'flesh', 'rock', 'grass', 'sand', 'snow', 'dirt', 'gravel', 'leaves']);
const PATTERN_OFFSETS: Partial<Record<SiteTexture, readonly [number, number]>> = {
  plaster: [3 / 8, 3 / 16], // three laths up
  brick: [3 / 8, 6 / 16], // whole bricks and an even number of courses to keep the running bond
  tile: [3 / 8, 3 / 8], // whole tiles with matching checker colours
};
/** The seed every site material draws its texture with, and the scale its UVs take (the planks drawn twice as large): where its joints fall (render/floorInlay.ts). */
export const SITE_SEED = 8;
export const siteUvScale = (texture: string): number => (texture === 'wood' ? 0.5 : 1);
/** Where a dungeon's UVs start (render/siteMeshes.ts): its origin on the texture's grid, so the bricks keep their places. */
export const siteOrigin = (o: { x: number; z: number }): { x: number; z: number } => ({ x: Math.round(o.x / 2) * 2, z: Math.round(o.z / 2) * 2 });
const materials = new Map<string, THREE.ShaderMaterial>();
export const material = (group: Group): THREE.ShaderMaterial => {
  let m = materials.get(group);
  if (!m) {
    if (group === 'pool+') { // 2026-12-23: water standing in a room (render/waterSheet.ts), no moon nor rain on it
      m = createSheetMaterial({ open: false });
      Object.assign(m, { polygonOffset: true, polygonOffsetUnits: -4 });
      materials.set(group, m);
      return m;
    }
    const move = group.endsWith('~');
    const tread = group.endsWith('^');
    const still = move || tread ? group.slice(0, -1) : group;
    const relief = still.endsWith('+');
    const polished = still === 'polishedWood+';
    const iron = still === 'iron+'; // forged: no pattern of its own, and it glints (2026-12-22)
    const texture = polished ? 'wood' : iron ? 'cloth' : (relief ? still.slice(0, -1) : still) as SiteTexture | 'glow' | 'faint';
    const o = still === 'glassware' ? CLEAR_GLASS
      : texture === 'glow' ? { texture: 'cloth' as const, emissive: 1 }
      : texture === 'faint' ? { texture: 'cloth' as const, emissive: DUNGEON_LIGHT.faint }
      : {
        texture, vary: 0.7, bomb: UNPATTERNED.has(texture), patternOffset: PATTERN_OFFSETS[texture],
        ...(siteUvScale(texture) !== 1 && { uvScale: [siteUvScale(texture), siteUvScale(texture)] as const }),
      };
    m = createWorldMaterial({ seed: SITE_SEED, vertexColors: true, vertexSnap: false, finish: polished ? 'polished' : iron ? 'metal' : undefined, neutralCloth: iron || undefined, grime: 'vary' in o ? [0.5, 0] : undefined, ...o, ...(move && { move: true }), ...(tread && { tread: true }) }); // (2026-12-12: a dungeon's walls are streaked with damp; no moss on a floor that never sees the sky)
    if (relief) Object.assign(m, { polygonOffset: true, polygonOffsetUnits: -4 }); // Resolve depth ties without pulling trim through a wall at a grazing angle.
    materials.set(group, m);
  }
  return m;
};
