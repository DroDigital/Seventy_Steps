/**
 * Round 116, the grass at the investigator's feet, as thick as their realm grows it (data/foliage.ts `near`). The chunks' cover
 * (render/groundCover.ts) lies over the whole of the loaded land and could not be made carpet-thick there at a cost any machine bears;
 * this field lays it thick only where the eye is: a square of cells about the investigator, each holding at most one clump of blades,
 * placed by a hash of the cell's own place in the world (so it stands still as they walk) and made again a row at a time as they cross
 * into new cells, in the colours of its ground (grass, the mud's reeds, dry stalks on dirt and sand) leaned toward the realm's own green,
 * off the roads, sites, dungeons, the sea and what stands. Toward the field's edge the clumps sink into the ground (shaders/world.ts
 * NEAR_FIELD), where the chunks' cover goes on; it sways, parts for bodies, lies down in their lanes and bends before a blast as the rest
 * of the grass does (the same SWAY block). 2026-12-23: three clumps for the grass and one for the reeds, a draw each, drawn many times
 * over (tussocks of bent cards: render/plantForms.ts), and within a few metres of the eye real blades among them, each a strip that
 * tapers and falls over, which rise out of the ground as one walks up to them. Render only.
 */

import * as THREE from 'three';
import { CLIMATES } from '../data/foliage';
import { isPlanted } from '../data/plantings';
import { lookOf } from '../data/propLooks';
import type { GroundTexture, RegionDef } from '../data/regions';
import type { Game } from '../systems/components';
import { chunkContent } from '../world/chunks';
import { contactsOf, edgeDistance, type Contact } from '../world/groundContact';
import { patchAt } from '../world/groundKind';
import { worldLayout } from '../world/placements';
import { roadShare, type RoadSeg } from '../world/regionPlan';
import type { Pad } from '../world/sitePads';
import { padDistance } from '../world/sitePads';
import { trodden } from '../world/shutInAt';
import { holdOf, uprightAt } from '../world/puddles';
import { inDungeon, lieAt, surface } from '../world/terrain';
import { chunkKey, chunkOf } from '../world/worldMap';
import { Builder, COLORS, GAIN, GRASS_LEAN, shade } from './groundCover';
import { blades, clump } from './plantForms';
import { createRng } from '../core/rng';
import { createWorldMaterial } from './worldMaterial';

export const NEAR_GRASS = {
  cell: 0.5, // metres a cell: at most one clump to it
  span: 72, // cells a side (36 m)
  perFrame: 360, // cells made again in a frame at the most (an arrival fills it over a few frames)
  blades: 9, // to a clump, where they are drawn
  close: 9, // metres from the investigator within which the blades stand (they sink into the ground over the last third)
  height: 0.5, // metres, a clump's tallest blade at a scale of one
};

/** How thick each ground lets it grow (a share of the realm's `near`), in what, and how tall. */
export const NEAR_GROUND: Partial<Record<GroundTexture, { share: number; kind: 'grass' | 'reed' | 'dry'; tall: number }>> = {
  grass: { share: 1, kind: 'grass', tall: 1 },
  leaves: { share: 0.75, kind: 'grass', tall: 0.85 },
  mud: { share: 0.85, kind: 'reed', tall: 2.1 },
  dirt: { share: 0.4, kind: 'dry', tall: 0.8 },
  rot: { share: 0.3, kind: 'dry', tall: 0.7 },
  sand: { share: 0.45, kind: 'dry', tall: 0.7 },
};

const fract = (v: number): number => v - Math.floor(v);
/** A fixed scatter in [0, 1) for a cell and a salt: the same every visit. */
export const cellHash = (i: number, j: number, salt: number): number => fract(Math.sin(i * 127.1 + j * 311.7 + salt * 74.7) * 43758.5453);

const WHITE = [1, 1, 1] as const;
/** The clumps, white (the instance's colour is laid over), dark at the foot, the tips blown: a fine tussock, broad meadow blades, one gone to seed, and the marsh's reeds (each lower than it stands: a reed's cell is drawn twice as tall). */
const KINDS: readonly ((b: Builder) => void)[] = [
  (b) => clump(b, createRng(11), 0, 0, 0, NEAR_GRASS.height, 0.62, WHITE, ['grass', 'grass3'], 3, 0.5),
  (b) => clump(b, createRng(23), 0, 0, 0, NEAR_GRASS.height * 0.92, 0.66, WHITE, 'grass3', 3, 0.6),
  (b) => clump(b, createRng(37), 0, 0, 0, NEAR_GRASS.height * 1.12, 0.6, WHITE, ['grass2', 'grass'], 3, 0.45),
  (b) => clump(b, createRng(53), 0, 0, 0, NEAR_GRASS.height, 0.55, WHITE, 'reeds', 3, 0.15),
];
const REEDS = KINDS.length - 1;

/** The blades that stand among the clumps close to. */
function closeBlades(b: Builder): void {
  const rng = createRng(71);
  blades(b, rng, 0, 0, 0, NEAR_GRASS.blades, NEAR_GRASS.height * 0.84, 0.024, 0.2, WHITE, 3);
}
const built = (make: (b: Builder) => void): THREE.BufferGeometry => {
  const b = new Builder(true);
  make(b);
  return b.geometry()!;
};

interface Ground {
  region: RegionDef | null;
  roads: readonly RoadSeg[];
  pads: readonly Pad[];
  solid: readonly Contact[];
}

export interface NearGrass {
  /** The clumps, a mesh to a kind: between them every cell that holds one, once. */
  readonly meshes: readonly THREE.InstancedMesh[];
  /** The blades close to, at the clumps' own places. */
  readonly close: THREE.InstancedMesh;
  /** Each drawn frame: `hidden`, so far under a roof that none of it is to be seen. */
  update(hidden: boolean): void;
}

/** How far the clumps go, and what a layer that ends `field` metres off wears: how far that is, is written into its shader. */
const REACH = (NEAR_GRASS.span * NEAR_GRASS.cell) / 2 - NEAR_GRASS.cell;
const worn = (field: number): THREE.ShaderMaterial => createWorldMaterial({ texture: 'grass', foliage: true, seed: 9, vertexColors: true, vary: 0.4, sway: true, field, nearFade: true });
/** What the clumps wear, and the blades close to: a program each, asked for before there is a game (render/kindsAhead.ts). */
export const grassMaterials = (): THREE.ShaderMaterial[] => [REACH, NEAR_GRASS.close].map(worn);

export function createNearGrass(scene: THREE.Scene, g: Game): NearGrass {
  const { cell, span: n, perFrame } = NEAR_GRASS;
  const layer = (geo: THREE.BufferGeometry, field: number, room: number): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(geo, worn(field), room);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
    geo.setAttribute('aLie', new THREE.InstancedBufferAttribute(new Float32Array(room * 2), 2).setUsage(THREE.DynamicDrawUsage)); // where a puddle may stand over it (shaders/puddle.ts drowns)
    mesh.frustumCulled = false; // (the clumps lie all about; the shader sinks those past the edge)
    mesh.visible = false;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  };
  const meshes = KINDS.map((make) => layer(built(make), REACH, n * n));
  const within = Math.ceil(NEAR_GRASS.close / cell) + 1; // cells each way that may hold blades
  const close = layer(built(closeBlades), NEAR_GRASS.close, (2 * within + 1) ** 2);
  const all = [...meshes, close];
  // Keep the wrapping grid on the CPU. Only submit occupied cells, in the same slot order
  // (depth ties between snapped blades must still resolve the same way).
  const matrices = new Float32Array(n * n * 16);
  const colours = new Float32Array(n * n * 3);
  const lies = new Float32Array(n * n * 2); // how level the ground under each lies, and how much standing water it holds
  const kinds = new Uint8Array(n * n); // which clump each slot holds
  const held = new Int32Array(n * n * 2).fill(0x3fffffff); // the world cell each slot holds
  const queued = new Uint8Array(n * n);
  const queue: number[] = [];
  const grounds = new Map<number, Ground>();
  let [ci, cj] = [NaN, NaN];
  const [m4, q, at, size, col, up] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color(), new THREE.Vector3(0, 1, 0)];

  const groundOf = (x: number, z: number): Ground => {
    const key = chunkKey(chunkOf(x), chunkOf(z));
    let gr = grounds.get(key);
    if (!gr) {
      if (grounds.size > 24) grounds.clear();
      const c = chunkContent(chunkOf(x), chunkOf(z));
      grounds.set(key, (gr = { region: c.region ?? c.coast ?? null, roads: c.roads, pads: worldLayout().chunk(chunkOf(x), chunkOf(z)).pads.filter((p) => !p.grows), solid: contactsOf(c.props) }));
    }
    return gr;
  };

  /** Makes slot `s` the clump of world cell (wi, wj), or empty. */
  function make(s: number, wi: number, wj: number): void {
    held[s * 2] = wi;
    held[s * 2 + 1] = wj;
    const [x, z] = [(wi + 0.15 + 0.7 * cellHash(wi, wj, 1)) * cell, (wj + 0.15 + 0.7 * cellHash(wi, wj, 2)) * cell];
    const gr = groundOf(x, z);
    const climate = gr.region && !isPlanted(gr.region.id) ? CLIMATES[gr.region.id] : undefined; // (2027-01-01: a planted realm has its own carpet: render/planting/)
    const texture = gr.region && (gr.region.biome.patch && patchAt(x, z) ? gr.region.biome.patch : gr.region.biome.texture);
    const ground = texture ? NEAR_GROUND[texture] : undefined;
    const lie = ground && climate?.near && cellHash(wi, wj, 3) < climate.near * ground.share ? lieAt(x, z) : null; // (2026-12-22: over the coast too, giving way to its strand)
    if (!ground || !gr.region || !lie || lie.strand > 0.15 + 0.4 * cellHash(wi, wj, 10) || roadShare(gr.roads, x, z) > 0.05 || inDungeon(x, z) || gr.pads.some((p) => padDistance(p, x, z) < 1) || gr.solid.some((c) => edgeDistance(c, x, z) < 0.1) || trodden(gr.region, x, z)) {
      matrices[s * 16 + 15] = 0;
      return;
    }
    const w = 0.8 + 0.5 * cellHash(wi, wj, 6);
    size.set(w, ground.tall * (0.7 + 0.6 * cellHash(wi, wj, 5)), w);
    m4.compose(at.set(x, lie.y - 0.02, z), q.setFromAxisAngle(up, cellHash(wi, wj, 4) * Math.PI * 2), size).toArray(matrices, s * 16);
    const own = ground.kind === 'reed' ? COLORS.reed : ground.kind === 'dry' ? COLORS.dry : cellHash(wi, wj, 7) < 0.6 ? COLORS.tuft : COLORS.tallgrass;
    const base = own[Math.floor(cellHash(wi, wj, 8) * own.length)];
    const green = lookOf(gr.region.id).needles; // (leaned a third toward the realm's own green, so its grass belongs to its trees)
    const k = GAIN * (0.88 + 0.24 * cellHash(wi, wj, 9));
    const c = shade([base[0] + (green[0] - base[0]) * GRASS_LEAN, base[1] + (green[1] - base[1]) * GRASS_LEAN, base[2] + (green[2] - base[2]) * GRASS_LEAN], k);
    col.setRGB(c[0], c[1], c[2]).toArray(colours, s * 3);
    lies[s * 2] = uprightAt(surface, x, z);
    lies[s * 2 + 1] = ground.kind === 'reed' ? 0 : holdOf(texture!); // (a reed stands out of any puddle)
    kinds[s] = ground.kind === 'reed' ? REEDS : Math.min(REEDS - 1, Math.floor((cellHash(wi, wj, 10) * 0.55 + 0.45 * fract(cellHash(Math.floor(wi / 7), Math.floor(wj / 7), 11))) * REEDS)); // (a kind keeps company with its own)
  }

  return {
    meshes,
    close,
    update(hidden) {
      const tr = g.ecs.c.transform.get(g.player.id);
      const shown = !!tr && !!g.overworld && !hidden;
      for (const mesh of all) mesh.visible = shown && mesh.count > 0;
      if (!shown || !tr) return;
      const [pi, pj] = [Math.floor(tr.pos.x / cell), Math.floor(tr.pos.z / cell)];
      const moved = pi !== ci || pj !== cj;
      if (moved) { // into a new cell: the slots whose cell has left the square are made again for the cells come into it
        [ci, cj] = [pi, pj];
        const [bi, bj] = [ci - n / 2, cj - n / 2];
        for (let sj = 0; sj < n; sj++) {
          for (let si = 0; si < n; si++) {
            const s = sj * n + si;
            const [wi, wj] = [bi + (((si - bi) % n) + n) % n, bj + (((sj - bj) % n) + n) % n];
            if ((held[s * 2] !== wi || held[s * 2 + 1] !== wj) && !queued[s]) (queued[s] = 1), queue.push(s);
          }
        }
      }
      if (!queue.length && !moved) return;
      const [bi, bj] = [ci - n / 2, cj - n / 2];
      for (const s of queue.splice(0, perFrame)) {
        queued[s] = 0;
        const [si, sj] = [s % n, Math.floor(s / n)];
        make(s, bi + (((si - bi) % n) + n) % n, bj + (((sj - bj) % n) + n) % n);
      }
      // Lay the occupied cells out by kind, in slot order. Empty cells used to run the full wind,
      // interaction and lighting shaders on a zero-scale clump.
      for (const mesh of all) mesh.count = 0;
      const lay = (mesh: THREE.InstancedMesh, s: number): void => {
        const [m, k] = [mesh.instanceMatrix.array as Float32Array, mesh.instanceColor!.array as Float32Array];
        for (let d = 0; d < 16; d++) m[mesh.count * 16 + d] = matrices[s * 16 + d];
        for (let d = 0; d < 3; d++) k[mesh.count * 3 + d] = colours[s * 3 + d];
        const lie = mesh.geometry.getAttribute('aLie').array as Float32Array;
        for (let d = 0; d < 2; d++) lie[mesh.count * 2 + d] = lies[s * 2 + d];
        mesh.count++;
      };
      for (let s = 0; s < n * n; s++) {
        if (!matrices[s * 16 + 15]) continue;
        lay(meshes[kinds[s]], s);
        if (Math.abs(held[s * 2] - ci) <= within && Math.abs(held[s * 2 + 1] - cj) <= within) lay(close, s);
      }
      for (const mesh of all) {
        mesh.visible = mesh.count > 0;
        if (!mesh.count) continue;
        for (const attr of [mesh.instanceMatrix, mesh.instanceColor!, mesh.geometry.getAttribute('aLie') as THREE.InstancedBufferAttribute]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, mesh.count * attr.itemSize);
          attr.needsUpdate = true;
        }
      }
    },
  };
}
