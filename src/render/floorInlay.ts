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
import { SITE_SEED, siteUvScale } from './siteMaterials';
import { psxJoints, TEXTURE_SIZE, UV_PER_TEXTURE, type TextureKind } from './textures';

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

/**
 * 2026-12-20 (asked: the crypt's floor lines were "ghosting/doubled"): a stone inlay is the floor's own flags a shade darker or paler, but
 * its outline was the room plan's and the flags' joints the texture's, so an edge would run a hand's breadth from a joint along it, two
 * lines where the eye wants one. Now:
 *  - an edge within `SNAP` of a joint of the floor is laid on the joint, and at each joint only the edge nearest it moves;
 *  - a strip narrower than `FILLET` (a frame's pale line) is laid centred on the joint nearest its middle, a band about the joint and
 *    not a second line beside it;
 *  - an edge far from every joint stays where the plan put it; a disc and the Library's art are laid as planned.
 * The edges keep their order, so no strip closes to nothing and no two inlays come to overlap (tests/inlays.test.ts); where a strip's
 * centring would break it, the strip is laid as any other.
 */
export const SNAP = 0.4; // metres: a flag is one, so an edge left where the plan put it is near the middle of one
export const FILLET = 0.3; // metres

/** Where the floor's joints lie along one axis in the world: metres from `origin` (the site's UV origin), each 4 m of texture alike. */
export interface JointLines { origin: number; metres: number; at: readonly number[] } // metres: one texel; at: the joints, in texels (0..128)

/** The joints of `texture` as a site draws it, along x (world x) and z (world z) from `at`; none where its flags are not laid square. */
export function floorJoints(texture: TextureKind, at: { x: number; z: number }): { x: JointLines; z: JointLines } {
  const metres = (2 * UV_PER_TEXTURE) / TEXTURE_SIZE / siteUvScale(texture); // (worldUv: a UV unit to 2 m)
  const { x, y } = psxJoints(texture, SITE_SEED);
  return { x: { origin: at.x, metres, at: x }, z: { origin: at.z, metres, at: y } };
}

/** The joint nearest `c`, in the world, or null where none runs along this axis. */
export function nearestJoint(c: number, lines: JointLines): number | null {
  if (!lines.at.length) return null;
  const t = (c - lines.origin) / lines.metres;
  const base = Math.floor(t / TEXTURE_SIZE) * TEXTURE_SIZE;
  let best = Infinity;
  for (const repeat of [-TEXTURE_SIZE, 0, TEXTURE_SIZE]) for (const j of lines.at) if (Math.abs(base + repeat + j - t) < Math.abs(best - t)) best = base + repeat + j;
  return lines.origin + best * lines.metres;
}

/** Where each straight edge of a room's inlays is laid, along world x and z. */
export interface Lay { x: (c: number) => number; z: (c: number) => number }
export const UNLAID: Lay = { x: (c) => c, z: (c) => c };

const isArt = (tone: string | undefined): tone is FloorArt => tone === 'libraryCrest' || tone === 'libraryRunner';

/**
 * The lay of a room's inlays on its floor of `texture` (UVs from `at`): every box inlay's edges, the carpets' with the stone's (a carpet
 * may end on a stone frame's edge, and must keep to it).
 */
export function inlayLay(parts: readonly Part[], texture: TextureKind, at: { x: number; z: number }): Lay {
  const boxes = parts.flatMap((p) => (p.look === 'inlay' && p.shape === 'box' && !isArt(p.tone) ? [p] : []));
  if (!boxes.some((p) => p.tone !== 'rug' && p.tone !== 'gilt')) return UNLAID;
  const joints = floorJoints(texture, at);
  const axis = (spans: readonly (readonly [number, number])[], lines: JointLines): ((c: number) => number) => {
    const edges = [...new Set(spans.flat())].sort((a, b) => a - b);
    const lay = (centre: boolean): Map<number, number> => {
      const laid = new Map<number, number>();
      const held = new Set<number>(); // the joints a fillet is centred on: no edge is laid on them
      if (centre) {
        for (const [lo, hi] of spans) {
          if (hi - lo >= FILLET) continue;
          const j = nearestJoint((lo + hi) / 2, lines);
          if (j === null) continue;
          const [a, b] = [j - (hi - lo) / 2, j + (hi - lo) / 2];
          if ((laid.has(lo) && laid.get(lo) !== a) || (laid.has(hi) && laid.get(hi) !== b)) continue; // (two strips that would lay one edge in two places)
          laid.set(lo, a).set(hi, b);
          held.add(j);
        }
      }
      const nearest = new Map<number, number>(); // a joint, and the edge nearest it within SNAP
      for (const c of edges) {
        if (laid.has(c)) continue;
        const j = nearestJoint(c, lines);
        if (j === null || Math.abs(j - c) >= SNAP || held.has(j)) continue;
        const was = nearest.get(j);
        if (was === undefined || Math.abs(c - j) < Math.abs(was - j)) nearest.set(j, c);
      }
      for (const [j, c] of nearest) laid.set(c, j);
      return laid;
    };
    const kept = (laid: Map<number, number>): boolean => edges.every((c, i) => i === 0 || (laid.get(c) ?? c) > (laid.get(edges[i - 1]) ?? edges[i - 1]));
    const centred = lay(true);
    const laid = kept(centred) ? centred : lay(false);
    return (c) => laid.get(c) ?? c;
  };
  return {
    x: axis(boxes.map((p) => [p.min.x, p.max.x] as const), joints.x),
    z: axis(boxes.map((p) => [p.min.z, p.max.z] as const), joints.z),
  };
}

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
export function floorInlay(p: Part, c: Rgb, kit: DungeonKit, at: { x: number; z: number }, room: RoomLayout, lay: Lay = UNLAID): { kind: InlayKind; geo: THREE.BufferGeometry } {
  const tone = p.tone ?? 'dark';
  const art = isArt(tone);
  const laid = isArt(tone) ? UNLAID : lay; // (2026-12-20: its edges on the floor's joints, inlayLay)
  const [x0, x1] = p.shape === 'cyl' ? [0, 0] : [laid.x(p.min.x), laid.x(p.max.x)];
  const [z0, z1] = p.shape === 'cyl' ? [0, 0] : [laid.z(p.min.z), laid.z(p.max.z)];
  const [x, z] = p.shape === 'cyl' ? [p.x, p.z] : [(x0 + x1) / 2, (z0 + z1) / 2];
  const [w, d] = p.shape === 'cyl' ? [2 * p.radius, 2 * p.radius] : [x1 - x0, z1 - z0];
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
