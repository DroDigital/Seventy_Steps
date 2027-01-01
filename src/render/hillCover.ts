/**
 * What grows on a dungeon's hill and on the ground within its bounds (2026-12-23): the realm's own cover and undergrowth, by the same
 * tables and as thick as on the land about it (render/groundCover.ts, which keeps off a dungeon's whole rectangle), stood at the hill's
 * height, thinner where the rock comes through and thicker in the lee of its ledges and along its foot. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../core/rng';
import { REGION_COVER } from '../data/coverKinds';
import { isPlanted } from '../data/plantings';
import { CLIMATES } from '../data/foliage';
import type { RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { colliderReach } from '../world/props';

import { beforeMouth, cragAt, cutAt, hillAt, hillOf, MOUTH_CLEAR, smoothRise } from '../world/moundHill';
import type { Dungeon } from '../world/placements';
import { surface } from '../world/terrain';
import { rectDistance } from '../world/worldMap';
import { regionPiece } from './coverPieces';
import { Builder, COVER, LIES, plantAt } from './groundCover';
import { hillHeight } from './hillMesh';
import type { PropMat } from './propShapes';
import { underAt } from './understory';

const SLICE = 40;

export function* hillCover(d: Dungeon, region: RegionDef): Generator<void, Partial<Record<PropMat, THREE.BufferGeometry>>> {
  const { layout } = d;
  const h = hillOf(layout);
  const out: Partial<Record<PropMat, THREE.BufferGeometry>> = {};
  if (!h) return out;
  const cover = COVER[region.biome.texture];
  const climate = CLIMATES[region.id];
  const rng = createRng(h.seed * 7907 + 3);
  const r = layout.rect;
  const [x0, z0, w, l] = [r.x0 - 1, r.z0 - 1, r.x1 - r.x0 + 2, r.z1 - r.z0 + 2]; // (the land's own begins a metre off the bounds)
  const share = (w * l) / (WORLD.chunk * WORLD.chunk);
  const stood = d.outside.map((p) => ({ x: p.x, z: p.z, r: colliderReach(p) }));
  /** The height of the ground at (x, z), or null where nothing grows: within a room, on a way in, under a thing, on bare rock. */
  const ground = (x: number, z: number, margin: number): number | null => {
    const on = hillAt(h, x, z) && smoothRise(h, x, z) > 0.05;
    if (!on && layout.rooms.some((q) => rectDistance(q.rect, x, z) < 0.7 + margin)) return null;
    for (const o of layout.doors) {
      if (o.b) continue;
      const m = beforeMouth(o, x, z);
      if (m.o > -0.5 && m.o < 14 && Math.abs(m.a) < margin + (on ? cutAt(m.o) + 0.9 : MOUTH_CLEAR - 0.6)) return null;
    }
    if (stood.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + margin)) return null;
    if (!on) return surface(x, z);
    const e = 0.5;
    const steep = Math.hypot(smoothRise(h, x + e, z) - smoothRise(h, x - e, z), smoothRise(h, x, z + e) - smoothRise(h, x, z - e)) / (2 * e);
    if (steep > 0.8 && rng() < 0.3 + 0.6 * cragAt(h, x, z)) return null;
    return hillHeight(h, x, z, surface);
  };
  const [leaf, stone] = [new Builder(true), new Builder()];
  const own = region.id in REGION_COVER;
  const planted = isPlanted(region.id); // (what grows there is planted: render/planting/hillGrowth.ts)
  const count = Math.round(cover.count * (climate?.cover ?? 1) * share);
  for (let k = 0; k < count; k++) {
    if (k % SLICE === SLICE - 1) yield;
    const [x, z] = [x0 + rng() * w, z0 + rng() * l];
    let roll = rng();
    const kind = cover.mix.find(([, m]) => (roll -= m) < 0)?.[0] ?? 'pebble';
    const y = ground(x, z, 0.1);
    if (y === null || y < WORLD.seaLevel) continue;
    if (own && regionPiece(region.id, rng(), leaf, stone, rng, x, y - 0.03, z)) continue;
    if (planted && !LIES.has(kind)) continue;
    plantAt(kind, leaf, stone, rng, x, y - 0.03, z);
  }
  const under = createRng(h.seed * 6007 + 11);
  const shrubs = climate?.kinds.length && !planted ? Math.round(climate.under * share * 1.3) : 0;
  for (let k = 0; k < shrubs; k++) {
    if (k % 8 === 7) yield;
    const [x, z] = [x0 + under() * w, z0 + under() * l];
    let roll = under();
    const kind = climate!.kinds.find(([, m]) => (roll -= m) < 0)?.[0] ?? climate!.kinds[0]![0];
    const y = ground(x, z, 0.6);
    if (y === null || y < WORLD.seaLevel + 0.1) continue;
    underAt(kind, region.id, leaf, under, x, y - 0.06, z);
  }
  yield;
  const lg = leaf.geometry();
  yield;
  const sg = stone.geometry();
  if (lg) out.foliage = lg;
  if (sg) out.stone = sg;
  return out;
}
