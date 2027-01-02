/**
 * The plants and roots where a thing meets the ground (round 54, render only): about the foot of a house, a stone, a trunk, the ground's own
 * tufts, ferns, brambles and pebbles stand a little thicker than elsewhere, and a tree's roots flare out of its base into the earth, so the
 * edge between an asset and the land is a ragged one and not a clean line (the terrain's vertices are turned to earth there as well:
 * world/groundContact.ts). Seeded by the prop, so it is the same each visit. Nothing collides with it. A sliced job.
 * 2027-01-02: what was sculpted (data/stands.ts) has the plants and the pebbles and no roots: a petrified trunk, a drum and a sheaf of flutes are stumps to the plan alone, and the cedar has a foot of its own.
 */

import * as THREE from 'three';
import { createRng } from '../core/rng';
import { GROUND_CONTACT as G } from '../data/fxTuning';
import type { RegionDef } from '../data/regions';
import { contactsOf, type Contact } from '../world/groundContact';
import type { Prop } from '../world/props';
import { roadShare, type RoadSeg } from '../world/regionPlan';
import { trodden } from '../world/shutInAt';
import { inDungeon, lieAt } from '../world/terrain';
import { REGION_COVER } from '../data/coverKinds';
import { CLIMATES } from '../data/foliage';
import { isPlanted } from '../data/plantings';
import { isStand } from '../data/stands';
import { regionPiece } from './coverPieces';
import { lookOf } from '../data/propLooks';
import { Builder, COVER, GAIN, LIES, plantAt, shade, type Kind } from './groundCover';
import type { PropMat } from './propShapes';

const ROOTED: ReadonlySet<string> = new Set(['tree', 'pine', 'stump']);
const BARK = shade([0.3, 0.23, 0.17], GAIN * 0.5); // as dark as the trunk's foot is (the props' own light is baked darker toward the ground), so a root reads as the trunk's
const BATCH = 24; // props to a slice

/** A point `out` metres beyond the edge of the footprint, at bearing `a` from its centre (turned with the footprint when it is a box). */
function around(c: Contact, a: number, out: number): [number, number] {
  const [dx, dz] = [Math.cos(a), Math.sin(a)];
  if (c.round) return [c.x + dx * (c.hx + out), c.z + dz * (c.hx + out)];
  const edge = 1 / Math.max(Math.abs(dx) / c.hx, Math.abs(dz) / c.hz); // where the bearing leaves the box
  const [lx, lz] = [dx * (edge + out), dz * (edge + out)];
  const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  return [c.x + lx * k + lz * s, c.z - lx * s + lz * k];
}

/** A root: a wedge flaring from the trunk's side, high against it and gone into the earth at its tip, its bark running out along it. */
function root(b: Builder, x: number, y: number, z: number, a: number, r0: number, len: number, w: number): void {
  const [dx, dz] = [Math.cos(a), Math.sin(a)];
  const [nx, nz] = [-dz, dx];
  const foot = [x + dx * r0 * 0.8, z + dz * r0 * 0.8];
  const tip = [x + dx * (r0 + len), y - 0.04, z + dz * (r0 + len)];
  const [dark, light] = [shade(BARK, 0.7), BARK];
  const top = (s: number): number[] => [foot[0] + nx * w * s, y + 0.34, foot[1] + nz * w * s];
  const low = (s: number): number[] => [foot[0] + nx * w * 0.2 * s, y + 0.02, foot[1] + nz * w * 0.2 * s];
  const [u, end] = [w / 2, [0, (len + r0 * 0.2) / 2] as const]; // (two metres to a repeat)
  b.face(top(-1), top(1), tip, light, light, dark, [0, 0, 0], [[-u, 0], [u, 0], end]);
  b.face(top(-1), tip, low(-1), light, dark, dark, [0, 0, 0], [[-u, 0], end, [-u - 0.16, 0]]);
  b.face(top(1), low(1), tip, light, dark, dark, [0, 0, 0], [[u, 0], [u + 0.16, 0], end]);
}

/** The chunk's base cover as a geometry per material (foliage: plants; stone: pebbles; bark: roots), built a few props at a time. */
export function* baseCoverJob(props: readonly Prop[], region: RegionDef, roads: readonly RoadSeg[], done: (cover: Partial<Record<PropMat, THREE.BufferGeometry>>) => void, walls: readonly Contact[] = []): Generator<void, void> {
  const cover = COVER[region.biome.texture];
  const [leaf, stone, bark] = [new Builder(true), new Builder(), new Builder(true)];
  const own = region.id in REGION_COVER;
  const look = lookOf(region.id);
  const planted = isPlanted(region.id);
  const lush = Math.min(2, Math.sqrt(CLIMATES[region.id]?.cover ?? 1)); // round 116: thicker where the realm grows thicker (data/foliage.ts)
  if (cover.mix.length) {
    let spent = 0;
    for (const p of props) {
      const c = contactsOf([p])[0];
      if (!c) continue;
      const rng = createRng(p.seed * 31 + 7);
      const usable = (x: number, z: number): number | null => {
        if (roadShare(roads, x, z) > 0.05 || inDungeon(x, z) || trodden(region, x, z)) return null; // (2026-12-28: nor before a lit door, where feet have worn the ground bare)
        const lie = lieAt(x, z);
        return lie && lie.strand < 0.5 ? lie.y : null;
      };
      const n = Math.max(3, Math.min(Math.round(14 * lush), Math.round(G.cover.tufts * c.reach * (1 + Math.min(c.hx, c.hz)) * lush)));
      for (let k = 0; k < n; k++) {
        const [x, z] = around(c, rng() * Math.PI * 2, 0.08 + rng() * c.reach * 0.8);
        const y = usable(x, z);
        if (y === null) continue;
        let roll = rng();
        const kind: Kind = cover.mix.find(([, w]) => (roll -= w) < 0)?.[0] ?? 'pebble';
        if (own && regionPiece(region.id, rng(), leaf, stone, rng, x, y, z)) continue; // round 80: weed and bone lie against a wall as they do on open ground
        if (!planted || LIES.has(kind)) plantAt(kind, leaf, stone, rng, x, y, z, look);
      }
      if (ROOTED.has(p.kind) && c.round && !isStand(p.form)) {
        const roots = G.cover.roots + Math.floor(rng() * 3);
        for (let k = 0; k < roots; k++) {
          const a = ((k + 0.5 * rng()) / roots) * Math.PI * 2;
          const y = usable(p.x + Math.cos(a) * c.hx, p.z + Math.sin(a) * c.hx);
          if (y !== null) root(bark, p.x, y, p.z, a, c.hx, 0.5 + 0.6 * rng(), 0.07 + 0.08 * rng());
        }
      }
      if (++spent % BATCH === 0) yield;
    }
    // 2026-11-29: along a dungeon's walls and the feet of its banks (world/dungeonContacts.ts), weeds and stones the length of each, on the outside
    for (const [k, c] of walls.entries()) {
      const rng = createRng(Math.round(c.x * 13 + c.z * 7) + k);
      const n = Math.min(48, Math.round(2 * (c.hx + c.hz) * 0.9 * lush));
      for (let i = 0; i < n; i++) {
        const along = rng() * 2 * (c.hx + c.hz);
        const out = 0.06 + rng() * rng() * c.reach * 0.7;
        const [x, z] = along < 2 * c.hx ? [c.x - c.hx + along, c.z + (rng() < 0.5 ? -1 : 1) * (c.hz + out)] : [c.x + (rng() < 0.5 ? -1 : 1) * (c.hx + out), c.z - c.hz + (along - 2 * c.hx)]; // a side as long as it is: the long sides' 2hx, the ends' 2hz (Codex's review of PR #338: the ends ran twice past the footprint)
        if (roadShare(roads, x, z) > 0.05 || inDungeon(x, z)) continue;
        const y = lieAt(x, z)?.y;
        if (y === undefined) continue;
        let roll = rng();
        const kind: Kind = cover.mix.find(([, w]) => (roll -= w) < 0)?.[0] ?? 'pebble';
        if (own && regionPiece(region.id, rng(), leaf, stone, rng, x, y, z)) continue;
        if (!planted || LIES.has(kind)) plantAt(kind, leaf, stone, rng, x, y, z, look);
      }
      if (k % 8 === 7) yield;
    }
  }
  const out: Partial<Record<PropMat, THREE.BufferGeometry>> = {};
  const [lg, sg, bg] = [leaf.geometry(), stone.geometry(), bark.geometry()];
  if (lg) out.foliage = lg; // round 125: what grows, cut out of the leaf atlas
  if (sg) out.stone = sg;
  if (bg) out.bark = bg;
  done(out);
}

/** Two covers' geometries laid together, material by material. */
export function mergeCover(a: Partial<Record<PropMat, THREE.BufferGeometry>>, b: Partial<Record<PropMat, THREE.BufferGeometry>>, merge: (g: THREE.BufferGeometry[]) => THREE.BufferGeometry): Partial<Record<PropMat, THREE.BufferGeometry>> {
  const out: Partial<Record<PropMat, THREE.BufferGeometry>> = { ...a };
  for (const [m, g] of Object.entries(b) as [PropMat, THREE.BufferGeometry][]) out[m] = out[m] ? merge([out[m]!, g]) : g;
  return out;
}
