/**
 * Ground cover (render only): what lies about on open ground, by its ground and (round 116) as thick as its realm's climate lets it grow, with the undergrowth above
 * it where anything grows (data/foliage.ts, render/understory.ts; round 32: it was a few dozen, and the fields looked bare) —
 * tufts of grass and October leaf litter on New England turf, reeds on the Innsmouth mud, dry grass
 * on sand, pebbles on stone and snow, nodules on Yuggoth's flesh — never on a road, a site or a
 * dungeon floor. Seeded by the chunk, so it is the same each visit. Blades are lit as the ground is
 * (their normals face up), so the cover sits in the ground's light. Nothing collides with it.
 * 2026-12-22: and on over the coast past the land's border, thinning into what its strand is strewn with (render/strandCover.ts).
 * 2026-12-23: every piece built anew out of render/plantForms.ts, in its realm's own green.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../core/rng';
import type { GroundTexture, RegionDef } from '../data/regions';
import { PUDDLE } from '../data/rainTuning';
import { WORLD } from '../data/tuning';
import { worldLayout } from '../world/placements';
import { roadShare, type RoadSeg } from '../world/regionPlan';
import { coastOf } from '../world/coast';
import { trodden } from '../world/shutInAt';
import { uprightAt } from '../world/puddles';
import { inDungeon, lieAt, surface } from '../world/terrain';
import { padDistance } from '../world/sitePads';
import { isPlanted } from '../data/plantings';
import { chunkKey, walkableChunk } from '../world/worldMap';
import { REGION_COVER } from '../data/coverKinds';
import { CLIMATES } from '../data/foliage';
import { lookOf, type PropLook } from '../data/propLooks';
import { contactsOf, edgeDistance } from '../world/groundContact';
import type { Prop } from '../world/props';
import { regionPiece } from './coverPieces';
import { strandPiece } from './strandCover';
import type { PropMat } from './propShapes';
import { underAt } from './understory';

type Rgb = readonly [number, number, number];
export type Kind = 'tuft' | 'reed' | 'dry' | 'litter' | 'pebble' | 'nodule' | 'fern' | 'tallgrass' | 'flower' | 'mushroom' | 'bramble';

/** What lies on the ground and was never planted there: it is strewn in a planted realm too (data/plantings.ts). */
export const LIES: ReadonlySet<Kind> = new Set<Kind>(['pebble', 'litter', 'nodule']);

/** What is low and soft enough for a puddle to stand over it (2026-12-31): a fern, a bramble and a reed stand out of one. */
const LOW: ReadonlySet<Kind> = new Set<Kind>(['tuft', 'tallgrass', 'dry']);

/** Pieces a chunk holds, by its ground, and what they are. */
export const COVER: Readonly<Record<GroundTexture, { count: number; mix: readonly [Kind, number][] }>> = {
  // Round 35 (more foliage, where it would grow): ferns, brambles and toadstools under the trees, tall seeding grass and a few wildflowers in the meadows, reeds along the mud.
  grass: { count: 190, mix: [['tuft', 0.34], ['tallgrass', 0.18], ['fern', 0.08], ['flower', 0.06], ['bramble', 0.06], ['litter', 0.12], ['mushroom', 0.04], ['pebble', 0.12]] },
  rot: { count: 110, mix: [['dry', 0.4], ['mushroom', 0.2], ['bramble', 0.15], ['pebble', 0.25]] },
  mud: { count: 130, mix: [['reed', 0.6], ['tallgrass', 0.12], ['mushroom', 0.06], ['pebble', 0.22]] },
  sand: { count: 60, mix: [['dry', 0.6], ['tallgrass', 0.15], ['pebble', 0.25]] },
  stone: { count: 26, mix: [['pebble', 0.6], ['dry', 0.25], ['bramble', 0.15]] },
  slab: { count: 24, mix: [['pebble', 0.75], ['dry', 0.15], ['bramble', 0.1]] },
  snow: { count: 12, mix: [['pebble', 1]] },
  flesh: { count: 36, mix: [['nodule', 0.8], ['mushroom', 0.2]] },
  dirt: { count: 90, mix: [['dry', 0.45], ['bramble', 0.15], ['tallgrass', 0.1], ['pebble', 0.3]] },
  gravel: { count: 56, mix: [['pebble', 0.7], ['dry', 0.2], ['bramble', 0.1]] },
  leaves: { count: 170, mix: [['fern', 0.22], ['tuft', 0.2], ['litter', 0.22], ['mushroom', 0.06], ['bramble', 0.1], ['tallgrass', 0.08], ['pebble', 0.12]] },
  water: { count: 0, mix: [] },
};

export const COLORS: Readonly<Record<Kind, readonly Rgb[]>> = {
  tuft: [[0.5, 0.52, 0.34], [0.58, 0.55, 0.36], [0.44, 0.47, 0.32]],
  reed: [[0.4, 0.44, 0.34], [0.5, 0.5, 0.36]],
  dry: [[0.7, 0.62, 0.44], [0.62, 0.56, 0.42]],
  litter: [[0.72, 0.4, 0.22], [0.78, 0.58, 0.28], [0.56, 0.3, 0.2]],
  pebble: [[0.72, 0.72, 0.7], [0.62, 0.62, 0.6]],
  nodule: [[0.6, 0.44, 0.44], [0.5, 0.36, 0.38]],
  fern: [[0.34, 0.5, 0.32], [0.4, 0.54, 0.34], [0.3, 0.44, 0.3]],
  tallgrass: [[0.62, 0.6, 0.38], [0.5, 0.56, 0.34], [0.68, 0.62, 0.42]],
  flower: [[0.8, 0.78, 0.7], [0.62, 0.52, 0.72], [0.82, 0.68, 0.36]],
  mushroom: [[0.78, 0.74, 0.66], [0.66, 0.52, 0.42]],
  bramble: [[0.34, 0.3, 0.24], [0.4, 0.34, 0.26]],
};

import { Builder, GAIN, shade } from './coverBuilder';
import { blades, boulder, brambleAt, clump, fallenLeaf, fernAt, flowers, GRASSES, toadstools, vary } from './plantForms';

export { Builder, GAIN, shade };

/** The realm's own green in its grass: leaned a third toward its trees', as the near field's is (render/nearGrass.ts), so the two are one meadow. */
export const GRASS_LEAN = 0.33;
const lean = (c: Rgb, look?: PropLook): Rgb => (look ? [0, 1, 2].map((d) => c[d] + (look.needles[d] - c[d]) * GRASS_LEAN) as unknown as Rgb : c);

/** Pebbles: a stone, and as often as not a few small ones about it. */
function pebble(b: Builder, rng: Rng, x: number, y: number, z: number, c: Rgb): void {
  const r = 0.07 + 0.13 * rng() ** 1.6;
  boulder(b, rng, x, y, z, r, r * (0.55 + 0.45 * rng()), vary(rng, c, 0.16), r > 0.13 ? 7 : 6);
  for (let i = 0, n = Math.floor(rng() * 4); i < n; i++) {
    const [a, d, q] = [rng() * Math.PI * 2, r * (1.6 + 2.2 * rng()), 0.02 + 0.035 * rng()];
    boulder(b, rng, x + Math.cos(a) * d, y, z + Math.sin(a) * d, q, q * 0.8, vary(rng, c, 0.2), 5);
  }
}

/** Fallen leaves, each its own (an oak's, an elm's, a maple's or a birch's, off the atlas), a drift of them: half in October's colours and half in the realm's. */
function litter(b: Builder, rng: Rng, x: number, y: number, z: number, look?: PropLook): void {
  for (let i = 0, n = 8 + Math.floor(rng() * 7); i < n; i++) {
    const own = look && rng() < 0.4 ? look.leaves : COLORS.litter;
    const c = vary(rng, shade(own[Math.floor(rng() * own.length)], GAIN * (0.75 + 0.35 * rng())), 0.12);
    const [a, d] = [rng() * Math.PI * 2, 0.75 * Math.sqrt(rng())];
    fallenLeaf(b, rng, x + Math.cos(a) * d, y + 0.012 + 0.02 * rng(), z + Math.sin(a) * d, 0.06 + 0.06 * rng(), c);
  }
}

/** One piece of cover of `kind` standing at (x, y, z), in its realm's `look`: what grows into `leaf`, stones and nodules into `stone`. */
export function plantAt(kind: Kind, leaf: Builder, stone: Builder, rng: Rng, x: number, y: number, z: number, look?: PropLook): void {
  const own = shade(COLORS[kind][Math.floor(rng() * COLORS[kind].length)], GAIN);
  const c = lean(own, look && { ...look, needles: shade(look.needles, GAIN) });
  if (kind === 'tuft') (clump(leaf, rng, x, y, z, 0.36 + 0.22 * rng(), 0.42 + 0.16 * rng(), c, GRASSES, 2), blades(leaf, rng, x, y, z, 5, 0.42, 0.028, 0.12, c));
  else if (kind === 'dry') (clump(leaf, rng, x, y, z, 0.3 + 0.16 * rng(), 0.38 + 0.1 * rng(), own, GRASSES, 2, 0.55), blades(leaf, rng, x, y, z, 3, 0.34, 0.02, 0.1, own));
  else if (kind === 'reed') (clump(leaf, rng, x, y, z, 1.0 + 0.45 * rng(), 0.5 + 0.1 * rng(), c, 'reeds', 3, 0.2), blades(leaf, rng, x, y, z, 5, 0.95, 0.034, 0.16, c));
  else if (kind === 'litter') litter(leaf, rng, x, y, z, look);
  else if (kind === 'fern') fernAt(leaf, rng, x, y, z, own);
  else if (kind === 'tallgrass') (clump(leaf, rng, x, y, z, 0.78 + 0.36 * rng(), 0.52 + 0.18 * rng(), c, ['grass2', 'grass', 'grass2'], 3, 0.35), blades(leaf, rng, x, y, z, 5, 0.72, 0.03, 0.14, c));
  else if (kind === 'flower') flowers(leaf, rng, x, y, z, own, lean(shade([0.36, 0.45, 0.28], GAIN), look && { ...look, needles: shade(look.needles, GAIN) }));
  else if (kind === 'mushroom') toadstools(leaf, rng, x, y, z, own, shade([0.72, 0.69, 0.6], GAIN * 0.8));
  else if (kind === 'bramble') brambleAt(leaf, rng, x, y, z, own);
  else pebble(stone, rng, x, y, z, own);
}

const SLICE = 48; // pieces laid between one yield and the next (the chunk's making is sliced to a couple of milliseconds a frame: core/slicer.ts)

/** The chunk's ground cover as a geometry per material (foliage: blades, leaves and the undergrowth; stone: pebbles and nodules), off the roads, the sites, the dungeons and the footprints of what stands in it, a slice at a time; `done` takes it. */
export function* groundCoverJob(cx: number, cz: number, region: RegionDef, roads: readonly RoadSeg[], props: readonly Prop[], done: (cover: Partial<Record<PropMat, THREE.BufferGeometry>>) => void): Generator<void, void> {
  const cover = COVER[region.biome.texture];
  const climate = CLIMATES[region.id];
  const look = lookOf(region.id);
  const rng = createRng(chunkKey(cx, cz) * 7919 + 17);
  const pads = worldLayout().chunk(cx, cz).pads.filter((p) => !p.grows); // (a monument's outer ground is levelled, and grown over again)
  const solid = contactsOf(props);
  yield;
  const clear = (x: number, z: number, margin: number): boolean => !solid.some((c) => edgeDistance(c, x, z) < margin);
  const [leaf, stone] = [new Builder(true), new Builder()];
  const own = region.id in REGION_COVER;
  const planted = isPlanted(region.id); // 2027-01-01: what grows there is planted (render/planting/): only stones and what lies about are strewn
  const count = Math.round(cover.count * (climate?.cover ?? 1));
  const [past, coast] = [!walkableChunk(cx, cz), coastOf(region.id)]; // past the land's border
  /** What was laid into `leaf` since `from`, at (x, z): on level land it goes under where a puddle stands, and says so by its sway's sign (shaders/puddle.ts `drowns`). */
  const mayDrown = (from: number, x: number, z: number): void => {
    if (leaf.sway.length === from || uprightAt(surface, x, z) < PUDDLE.steep[1]) return;
    for (let i = from; i < leaf.sway.length; i++) leaf.sway[i] = -leaf.sway[i];
  };
  for (let k = 0; k < count; k++) {
    if (k % SLICE === SLICE - 1) yield;
    const [x, z] = [(cx + rng()) * WORLD.chunk, (cz + rng()) * WORLD.chunk];
    let roll = rng();
    const kind = cover.mix.find(([, w]) => (roll -= w) < 0)?.[0] ?? 'pebble';
    if (roadShare(roads, x, z) > 0.05 || inDungeon(x, z)) continue;
    if (pads.some((p) => padDistance(p, x, z) < 1) || !clear(x, z, 0.05) || trodden(region, x, z)) continue; // (round 116: not inside a house, a wall or a stone; 2026-12-27: nor on the way up to a lit door)
    const lie = lieAt(x, z);
    if (!lie) continue;
    const y = lie.y;
    if (past && rng() < lie.strand * 1.4 - 0.2) {
      strandPiece(coast, lie.strand, stone, rng, x, y, z);
      continue;
    }
    if (own && regionPiece(region.id, rng(), leaf, stone, rng, x, y, z)) continue; // round 80: the region's own litter in place of a share of the ground's (data/coverKinds.ts)
    if (planted && !LIES.has(kind)) continue;
    const from = leaf.sway.length;
    plantAt(kind, leaf, stone, rng, x, y, z, look);
    if (LOW.has(kind)) mayDrown(from, x, z);
  }
  const under = createRng(chunkKey(cx, cz) * 6007 + 911); // round 116: the undergrowth on a stream of its own, so the cover's own draws are as they were
  for (let k = 0; k < (planted ? 0 : (climate?.under ?? 0)); k++) {
    const [x, z] = [(cx + under()) * WORLD.chunk, (cz + under()) * WORLD.chunk];
    let roll = under();
    const kind = climate.kinds.find(([, w]) => (roll -= w) < 0)?.[0] ?? climate.kinds[0][0];
    if (roadShare(roads, x, z) > 0.02 || inDungeon(x, z) || pads.some((p) => padDistance(p, x, z) < 2.5) || !clear(x, z, 0.6) || trodden(region, x, z, 1)) continue;
    const lie = lieAt(x, z);
    if (!lie || lie.y < WORLD.seaLevel + 0.1 || lie.strand > 0.25) continue;
    const y = lie.y;
    underAt(kind, region.id, leaf, under, x, y, z);
    if (k % 8 === 7) yield;
  }
  yield;
  const out: Partial<Record<PropMat, THREE.BufferGeometry>> = {};
  const lg = leaf.geometry();
  yield;
  const sg = stone.geometry();
  if (lg) out.foliage = lg; // round 125: what grows, cut out of the leaf atlas
  if (sg) out.stone = sg;
  done(out);
}

/** The chunk's ground cover made at once (the tests', and any caller outside the sliced streaming). */
export function groundCover(cx: number, cz: number, region: RegionDef, roads: readonly RoadSeg[], props: readonly Prop[] = []): Partial<Record<PropMat, THREE.BufferGeometry>> {
  let out: Partial<Record<PropMat, THREE.BufferGeometry>> = {};
  const job = groundCoverJob(cx, cz, region, roads, props, (c) => (out = c));
  while (!job.next().done);
  return out;
}
