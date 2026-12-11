/**
 * A floor's inlay drawn (playtest round 32; world/roomStyle.ts says where each lies): a flat piece laid
 * over the slabs, drawn nearer than them as a trim is on a wall (the `+` groups of siteMeshes.ts): the
 * floor's own slabs paler or darker (2026-11-27: the wall's had been), a carpet (each kit's own colour, round 30's choices), or a gilt
 * border. Its top only (it is four centimetres deep), cut into metre cells so that the lamps' light
 * crosses it as it does the floor. Render only.
 */

import * as THREE from 'three';
import { KITS, type DungeonKit } from '../data/kits';
import type { RoomLayout } from '../world/dungeonKit';
import type { Part } from '../world/dungeonParts';
import { DIRS } from '../world/worldMap';
import { tint, worldUv } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import { UV_PER_TEXTURE } from './textures';

export type FloorArt = 'libraryCrest' | 'libraryRunner';
export type InlayKind = 'inlay' | 'cloth' | FloorArt;

const RUG: Rgb = [0.5, 0.13, 0.15];
const GILT: Rgb = [0.72, 0.56, 0.24];
const CARPET: Partial<Record<string, Rgb>> = {
  library: [0.5, 0.17, 0.16], church: [0.34, 0.2, 0.44], marble: [0.2, 0.27, 0.5], townhouse: [0.3, 0.42, 0.32], timber: [0.5, 0.36, 0.2], dream: [0.95, 0.78, 0.4],
};

/**
 * A stone inlay's shade of the floor's own (the floor is drawn at 0.9 of the kit's stone). 2026-11-27: it was the wall's texture
 * at half the stone's colour, a smooth dark slab across the flagstones (the Elder Thing City's plaza); now it is the floor's own
 * slabs on the floor's own grid, a shade darker or paler, so it reads as stone laid in the floor.
 */
const STONE_TONE = { dark: 0.62, pale: 1.12 } as const;

/** Turns the herringbone onto the diagonal while keeping the walls of each floor slab square. */
export function parquetUv(g: THREE.BufferGeometry): void {
  const [uv, normal] = [g.getAttribute('uv'), g.getAttribute('normal')];
  for (let i = 0; i < uv.count; i++) {
    if (normal.getY(i) === 0) continue;
    const [u, v] = [uv.getX(i), uv.getY(i)];
    uv.setXY(i, (u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2);
  }
}

/** Fit a whole motif to its piece, facing the doorway even in east- or west-facing rooms. */
function artworkUv(g: THREE.BufferGeometry, r: RoomLayout, x: number, z: number, width: number, depth: number): void {
  const axis = DIRS[r.axis];
  const [uv, pos] = [g.getAttribute('uv'), g.getAttribute('position')];
  for (let i = 0; i < uv.count; i++) {
    const [dx, dz] = [pos.getX(i) - x, pos.getZ(i) - z];
    const [u, v] = [dx * axis.z - dz * axis.x, dx * axis.x + dz * axis.z];
    uv.setXY(i, (0.5 + u / width) * UV_PER_TEXTURE, (0.5 + v / depth) * UV_PER_TEXTURE);
  }
}

/** The inlay `p` in the colours of its kit, or in the Library's own patterned materials. */
export function floorInlay(p: Part, c: Rgb, kit: DungeonKit, at: { x: number; z: number }, room: RoomLayout): { kind: InlayKind; geo: THREE.BufferGeometry } {
  const tone = p.tone ?? 'dark';
  const art = tone === 'libraryCrest' || tone === 'libraryRunner';
  const [x, z] = p.shape === 'cyl' ? [p.x, p.z] : [(p.min.x + p.max.x) / 2, (p.min.z + p.max.z) / 2];
  const [w, d] = p.shape === 'cyl' ? [2 * p.radius, 2 * p.radius] : [p.max.x - p.min.x, p.max.z - p.min.z];
  const inner = p.shape === 'cyl' ? p.inner ?? (art ? 0 : 0.05) : 0;
  const flat = (p.shape === 'cyl'
    ? new THREE.RingGeometry(inner, p.radius, Math.max(16, Math.round(p.radius * (art ? 12 : 6))), Math.max(1, Math.ceil(p.radius - inner))).translate(x, -z, p.y1)
    : new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(d))).translate(x, -z, p.max.y)).rotateX(-Math.PI / 2);
  if (art) {
    const alongX = DIRS[room.axis].x !== 0;
    artworkUv(flat, room, x, z, alongX ? d : w, alongX ? w : d);
    return { kind: tone, geo: tint(flat, [1, 1, 1]) };
  }
  const carpet = CARPET[Object.entries(KITS).find(([, k]) => k === kit)?.[0] ?? ''] ?? RUG;
  const colour = tone === 'rug' ? carpet : tone === 'gilt' ? GILT : scaleRgb(c, tone === 'pale' ? STONE_TONE.pale : STONE_TONE.dark);
  return { kind: tone === 'rug' || tone === 'gilt' ? 'cloth' : 'inlay', geo: tint(worldUv(flat, at), colour) };
}
