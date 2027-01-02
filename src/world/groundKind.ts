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
import { HOLDS, PATCHES, UNDERFOOT, type Holds } from '../data/underfoot';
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

/** A ground: what a foot knows it as, and (2027-01-02: the two are not one; world/puddles.ts) what is drawn there, which is one of its realm's own grounds, or the texture of a floor that was laid over them, or else as it is named. */
export interface Ground {
  kind: GroundKind;
  of?: { realm: string; face: keyof Holds | 'cliff' };
  laid?: string;
}

const OF_PAIR = ['land', 'first', 'second'] as const;

/** The land's own ground at (x, z), with nothing laid on it. */
function landAt(x: number, z: number): Ground {
  const realm = realmAt(x, z);
  if (!realm) return { kind: 'water' };
  const { id, biome: { texture, patch } } = realm;
  const strand = strandAt(x, z); // past the land's border: its cliffs, and its beach (2026-12-22)
  if (strand?.face) return { kind: 'stone', of: { realm: id, face: 'cliff' } };
  if (strand && strand.beach > 0.5) return { kind: OF_TEXTURE[coastOf(id).beach] ?? 'dirt', of: { realm: id, face: 'strand' } };
  const own = UNDERFOOT[id];
  const which = own
    ? pairAt(x, z, Math.hypot(surface(x + 0.5, z) - surface(x - 0.5, z), surface(x, z + 0.5) - surface(x, z - 0.5)))
    : (patch || HOLDS[id]?.first !== undefined) && patchAt(x, z) ? 1 : 0;
  return { kind: own ? own[which] : OF_TEXTURE[(which && patch) || texture] ?? 'dirt', of: { realm: id, face: OF_PAIR[which] } };
}

/** The ground at (x, y, z), and what is drawn there. */
export function drawnAt(g: Game, x: number, y: number, z: number): Ground {
  if (!g.overworld) return { kind: 'stone' };
  const room = dungeonRoomAt(x, z); // (first: a dungeon's room is dry however far below the sea's level its floor lies; round 122, the Stairs of Slumber splashed)
  if (room) return { kind: OF_KIT[kitOfRoom(room.layout, room.room).floor] ?? 'slab' };
  if (y < (standingWater(x, z) ?? WORLD.seaLevel) - 0.05) return { kind: 'water' }; // (2026-12-23: a court's pool and river too; 2027-01-01: a marsh's)
  const pier = pierAt(x, z); // a harbour's deck: boards, or basalt (2026-12-23)
  if (pier) return { kind: pier.stone ? 'stone' : 'boards' };
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  if (worldLayout().chunk(cx, cz).dungeons.some(({ rect: r }) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) return { ...landAt(x, z), kind: 'slab' }; // (the dungeon's footprint beyond its rooms: stone, as surfaceAt, and the land's own ground to see)
  const { roads } = chunkContent(cx, cz);
  if (roads.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2)) {
    const realm = realmAt(x, z)?.id ?? '';
    return { kind: REGION_LAYOUTS[realm]?.road === 'snow' ? 'snow' : 'road', of: { realm, face: 'road' } }; // (2026-12-23: a road of snow is snow, underfoot and to hear)
  }
  for (const a of worldLayout().arenas) { // an open arena's floor lies over the land's in the road's slot (arenaGround.ts)
    if (!a.ground || Math.abs(x - a.x) > a.radius + 12 || Math.abs(z - a.z) > a.radius + 12) continue;
    const m = groundMark({ x: a.x, z: a.z, radius: a.radius, front: a.front, spec: a.ground }, x, z);
    const kind = OF_TEXTURE[a.ground.texture] ?? 'slab';
    if (m && m.share >= 0.5) return roads.length ? { ...landAt(x, z), kind } : { kind, laid: a.ground.texture }; // (where a road crosses the chunk it colours the land's own and no more: render/terrainMesh.ts)
  }
  for (const a of [...monumentGrounds(x, z, 2), ...sceneGrounds(x, z, 2)]) { // and a monument's paving, laid the same way (world/monumentPlan.ts), and a scene's (scenePlan.ts)
    const m = groundMark(a, x, z);
    if (m && m.share >= 0.5) return { kind: OF_TEXTURE[a.spec.texture] ?? 'slab', laid: a.spec.texture };
  }
  return landAt(x, z);
}

/** The ground at (x, y, z); a game with no open world (the arena's) is stone. */
export const groundAt = (g: Game, x: number, y: number, z: number): GroundKind => drawnAt(g, x, y, z).kind;
