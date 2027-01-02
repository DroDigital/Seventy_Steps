/**
 * What is under a foot (round 80): the ground the investigator walks on, named as the picture draws it, so the prints it keeps
 * (render/footprints.ts) and the sound of the step (render/audio/footing.ts) say the same thing. The sea's shallows; a dungeon
 * room's floor by its kit; the floor an open arena lays; a road; else the region's ground, with the biome's patches laid over it
 * where the ground shader lays them (shaders/world.ts: the same noise, ported). `render/audio/foley.ts surfaceAt` is left as it
 * was (four surfaces, pinned by tests/samples.test.ts); this is the finer reading. Pure.
 */

import type { GroundTexture } from '../data/regions';
import { REGION_LAYOUTS } from '../data/regionFeatures';
import { WORLD } from '../data/tuning';
import { PATCHES, UNDERFOOT } from '../data/underfoot';
import type { Game } from '../systems/components';
import { chunkContent } from './chunks';
import { coastOf } from './coast';
import { groundMark } from './arenaGround';
import { monumentGrounds } from './monumentPlan';
import { sceneGrounds } from './scenePlan';
import { kitOfRoom } from './dungeonKit';
import { pierAt } from './harbours';
import { standingWater } from './marsh';
import { worldLayout } from './placements';
import { segmentDistance } from './roads';
import { vnoise } from './shaderNoise';
import { dungeonRoomAt, strandAt, surface } from './terrain';
import { chunkOf, realmAt } from './worldMap';

/** Every ground a step may land on: the region textures (a region's 'water' texture is a solid ground drawn as water, and reads as slab; 'water' here is the sea's shallows), a road, and the boards and cobbles of the dungeons. */
export type GroundKind = GroundTexture | 'road' | 'boards' | 'cobble';

const OF_KIT: Record<string, GroundKind> = { wood: 'boards', panel: 'boards', parquet: 'boards', mud: 'mud', cobble: 'cobble', flesh: 'flesh', rot: 'rot', brick: 'cobble', shingle: 'gravel', rock: 'stone', slab: 'slab', stone: 'stone', tile: 'slab', fungus: 'flesh' };
const OF_TEXTURE: Record<string, GroundKind> = { grass: 'grass', mud: 'mud', sand: 'sand', snow: 'snow', dirt: 'dirt', gravel: 'gravel', leaves: 'leaves', flesh: 'flesh', rot: 'rot', slab: 'slab', stone: 'stone', water: 'slab' };

const patchNoise = (x: number, z: number): number => 0.5 * vnoise(x * 0.045 + 17, z * 0.045 + 17) + 0.3 * vnoise(x * 0.13 + 3, z * 0.13 + 3) + 0.2 * vnoise(x * 0.5, z * 0.5);

/** Where the patch ground (the biome's `patch`) lies over the land: the shader's `pn` is past the middle of its smoothstep. */
export const patchAt = (x: number, z: number): boolean => patchNoise(x, z) > PATCHES.one[0] + PATCHES.one[1] / 2;

/** Which of a realm's two patches lies at (x, z), on a slope of so much: 0 is the land's own ground (shaders/patches.ts `patchShare`, but for its ragged edge). */
export function pairAt(x: number, z: number, slope: number): 0 | 1 | 2 {
  const [from, soft, under, steep] = PATCHES.two;
  const pn = patchNoise(x, z);
  const second = smoothstep((under + steep * Math.max(slope - 0.1, 0) - pn) / (2 * soft));
  if (second > 0.5) return 2 * second - 1 > 0.5 ? 2 : 0;
  return smoothstep((pn - from) / soft) * (1 - 2 * second) > 0.5 ? 1 : 0;
}
const smoothstep = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** The ground at (x, y, z); a game with no open world (the arena's) is stone. */
export function groundAt(g: Game, x: number, y: number, z: number): GroundKind {
  if (!g.overworld) return 'stone';
  const room = dungeonRoomAt(x, z); // (first: a dungeon's room is dry however far below the sea's level its floor lies; round 122, the Stairs of Slumber splashed)
  if (room) return OF_KIT[kitOfRoom(room.layout, room.room).floor] ?? 'slab';
  if (y < (standingWater(x, z) ?? WORLD.seaLevel) - 0.05) return 'water'; // (2026-12-23: a court's pool and river too; 2027-01-01: a marsh's)
  const pier = pierAt(x, z); // a harbour's deck: boards, or basalt (2026-12-23)
  if (pier) return pier.stone ? 'stone' : 'boards';
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  if (worldLayout().chunk(cx, cz).dungeons.some(({ rect: r }) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) return 'slab'; // (the dungeon's footprint beyond its rooms: stone, as surfaceAt)
  if (chunkContent(cx, cz).roads.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2)) return REGION_LAYOUTS[realmAt(x, z)?.id ?? '']?.road === 'snow' ? 'snow' : 'road'; // (2026-12-23: a road of snow is snow, underfoot and to hear)
  for (const a of worldLayout().arenas) { // an open arena's floor lies over the land's in the road's slot (arenaGround.ts)
    if (!a.ground || Math.abs(x - a.x) > a.radius + 12 || Math.abs(z - a.z) > a.radius + 12) continue;
    const m = groundMark({ x: a.x, z: a.z, radius: a.radius, front: a.front, spec: a.ground }, x, z);
    if (m && m.share >= 0.5) return OF_TEXTURE[a.ground.texture] ?? 'slab';
  }
  for (const a of [...monumentGrounds(x, z, 2), ...sceneGrounds(x, z, 2)]) { // and a monument's paving, laid the same way (world/monumentPlan.ts), and a scene's (scenePlan.ts)
    const m = groundMark(a, x, z);
    if (m && m.share >= 0.5) return OF_TEXTURE[a.spec.texture] ?? 'slab';
  }
  const realm = realmAt(x, z);
  if (!realm) return 'water';
  const { texture, patch } = realm.biome;
  const strand = strandAt(x, z); // past the land's border: its cliffs, and its beach (2026-12-22)
  if (strand?.face) return 'stone';
  if (strand && strand.beach > 0.5) return OF_TEXTURE[coastOf(realm.id).beach] ?? 'dirt';
  const own = UNDERFOOT[realm.id];
  if (own) return own[pairAt(x, z, Math.hypot(surface(x + 0.5, z) - surface(x - 0.5, z), surface(x, z + 0.5) - surface(x, z - 0.5)))];
  return OF_TEXTURE[patch && patchAt(x, z) ? patch : texture] ?? 'dirt';
}
