/**
 * A chunk's terrain mesh (spec §2, §3D): a vertex-coloured grid over the world surface, one vertex
 * a metre so the lantern's vertex-lit pool stays round, textured and tinted by its region, with
 * holes where dungeon rooms lay their own floors, and its roads' texture blended in along them (a
 * per-vertex share, aSplat). Built a few rows at a time (a sliced job).
 * 2026-12-22: a chunk past the land's border is drawn in the ground of the land it goes on from (it took that of whichever realm near it was
 * named first, and the ground changed along the border's line), its beach laid over it as a road is, and the cells of its cliffs are cliffMesh.ts's;
 * and a chunk where four realms meet is drawn in three parts, that at the corner with the ground of all four.
 */

import * as THREE from 'three';
import { fbm } from '../core/noise';
import { LAID_SCANS, SCAN_KINDS } from '../data/groundScans';
import { REGION_LAYOUTS, type RoadTexture } from '../data/regionFeatures';
import type { RegionDef } from '../data/regions';
import { coastOf } from '../world/coast';
import { chunkContent } from '../world/chunks';
import { roadShare, roadWay } from '../world/regionPlan';
import { GROUND_CONTACT, MATERIAL } from '../data/fxTuning';
import { WORLD } from '../data/tuning';
import { bedShare, groundMark, type ArenaGround } from '../world/arenaGround';
import { courtBed } from '../world/courtPaving';
import { monumentGrounds } from '../world/monumentPlan';
import { sceneGrounds } from '../world/scenePlan';
import { contactsNearChunkJob, markAt, type Contact } from '../world/groundContact';
import { worldLayout } from '../world/placements';
import { inDungeon, strandAt, surface } from '../world/terrain';
import { besideOf, reaches, sharesAt } from '../world/regionBlend';
import { landChunk, regionOfChunk } from '../world/worldMap';
import { CLIFF_BANK, CLIFF_LIP, cliffJob } from './cliffMesh';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { LAND_CASTER } from './landCaster';
import { localStone } from './localStone';
import { CLIFF_FACE, landFaceOf, laidFace, patchFaceOf, roadFaceOf, strandFace, type PatchKind } from './groundFaces';
import type { TextureKind } from './textures';
import { createWorldMaterial } from './worldMaterial';

const TILE = 2; // metres per ground texture repeat: 32 px/m, the arena floor's and the pillars' density
export const GAIN = 2; // textures average about half brightness; tints are doubled (as figures do) so the lantern pool reads
const ROWS_PER_STEP = 8;

const materials = new Map<string, THREE.ShaderMaterial>();
const ORGANIC = new Set<TextureKind>(['rot', 'grass', 'mud', 'sand', 'snow', 'flesh', 'water', 'dirt', 'gravel', 'leaves', 'lava', 'fungus', 'sinew', 'mere', 'crag', ...SCAN_KINDS.filter((k) => !LAID_SCANS.has(k))]);

/**
 * One shared material per ground, road and patch texture: varied in world space, (organic ground)
 * bombed with a turned second sample so it never repeats, the road texture blended in along the roads,
 * and the biome's patch ground laid over it here and there, and the ground of the region beside it blended in toward their border (aEdge, round 55): its ground and its road
 * style cross-fade with this one's, and a patch of a different ground fades out.
 */
const NO_WEAR = [0, 0, 0, 0] as const;
/** Whether a realm's roads are of earth, and worn by carts (shaders/cartRoad.ts). */
const carted = (realm: string): boolean => MATERIAL.cart.realms.includes(realm);
export interface Beside { texture: TextureKind; road: RoadTexture | TextureKind; patch?: PatchKind }

export function groundMaterial(texture: TextureKind, road: RoadTexture | TextureKind = 'cobble', patch?: PatchKind, beside?: Beside, realm: string | null = null): THREE.ShaderMaterial {
  const roadBeside = beside && beside.road !== road ? beside.road : undefined; // a road meets another road's style at a border: the two cross-fade, as the ground does
  const fade = !!beside && beside.patch !== patch; // and a patch of another ground than the one beside fades out toward the border, so its edge is not cut there
  const worn = realm === null ? NO_WEAR : (MATERIAL.roads[realm] ?? MATERIAL.road); // 2026-12-12: the realm's roads worn as it wears them (shaders/material.ts); none on an arena's floor, which lies in the road's slot
  const wear = realm !== null && carted(realm) ? ([worn[0], worn[1], worn[2], 1 + worn[3]] as const) : worn; // (shaders/cartRoad.ts: over 1, its vertices tell how far the road's middle is)
  const key = `${texture}|${road}|${patch ?? ''}|${beside?.texture ?? ''}|${roadBeside ?? ''}|${fade ? 'fade' : ''}|${wear.join(',')}`;
  let m = materials.get(key);
  if (!m) materials.set(key, (m = createWorldMaterial({ texture, texture2: road, texture3: patch, texture4: beside?.texture, texture5: roadBeside, patchFade: fade, vertexColors: true, vary: 0.9, bomb: ORGANIC.has(texture), shore: true, snow: true, roadWear: wear })));
  return m;
}

/** Grounds laid over one another with no road among them (2026-12-22): a coast's, a cliff's, and those of four realms about a corner. */
export interface Laid {
  texture: TextureKind;
  patch?: PatchKind;
  over: TextureKind; // laid over it by aSplat: its beach, or the ground of the realm across a line of z
  beside?: { texture: TextureKind; over: TextureKind; patch?: PatchKind }; // the same two of the realm across a line of x, by aEdge
  patches: number; // how its patches give way to what is laid over it: -1 as to a beach; 0 or 1 as toward a border whose other side has the same patches, or others
  vary?: number;
}

export function laidMaterial(g: Laid): THREE.ShaderMaterial {
  const { texture, patch, over, beside } = g;
  const [texture4, texture5] = [beside && beside.texture !== texture ? beside.texture : undefined, beside && beside.over !== over ? beside.over : undefined];
  const fade = !!beside && beside.patch !== patch;
  const key = `laid|${texture}|${patch ?? ''}|${over}|${texture4 ?? ''}|${texture5 ?? ''}|${fade ? 'fade' : ''}|${g.patches}|${g.vary ?? ''}`;
  let m = materials.get(key);
  if (!m) materials.set(key, (m = createWorldMaterial({ texture, texture2: over, texture3: patch, texture4, texture5, patchFade: fade, laid: { bomb: ORGANIC.has(over), patches: g.patches }, vertexColors: true, vary: g.vary ?? 0.9, bomb: ORGANIC.has(texture), snow: true, shore: true })));
  return m;
}

/**
 * One face that lies as the land's do: every number a point of a chunk has, with nothing in them. What asks for a ground's program ahead of the land
 * wears this (render/worldScene.ts): three.js makes one program for points that have a normal and another for those that have none.
 */
export function landFace(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aSplat', 1], ['aEdge', 1]] as const) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * size), size));
  return geo.setIndex([0, 1, 2]);
}

const roadOf = (r: RegionDef): TextureKind => roadFaceOf(r.id, (REGION_LAYOUTS[r.id] ?? REGION_LAYOUTS.hub).road);
const NEITHER = [0, 0] as const;
const WHITE: Rgb = [1, 1, 1];

interface Marked { k: number; tint: Rgb } // the ground of an arena, over the land's
const bilinear = (c: readonly Rgb[], e: number, s: number): Rgb => mixRgb(mixRgb(c[0]!, c[1]!, e), mixRgb(c[2]!, c[3]!, e), s);

/** Builds the chunk's terrain; `done` receives each of its meshes, or null when it all lies under the sea. */
export function* terrainJob(cx: number, cz: number, done: (mesh: THREE.Mesh | null) => void): Generator<void, void> {
  const land = landChunk(cx, cz);
  if (!land) return done(null);
  const region = regionOfChunk(...land)!;
  const past = !regionOfChunk(cx, cz); // past the land's border: its coast
  const s = WORLD.meshCell;
  const n = WORLD.chunk / s;
  const w = n + 3; // a one-vertex border for the normals
  const [x0, z0] = [cx * WORLD.chunk, cz * WORLD.chunk];
  const h = new Float32Array(w * w);
  const kinds = new Uint8Array(past ? w * w : 0); // of a coast: 1 a cliff's face, 2 the bed of the sea before one
  const beach = new Float32Array(past ? w * w : 0);
  const rows = past ? 2 : ROWS_PER_STEP; // (a coast is dearer to ask for)
  let top = -Infinity;
  for (let j = 0; j < w; j++) {
    for (let i = 0; i < w; i++) {
      const [x, z] = [x0 + (i - 1) * s, z0 + (j - 1) * s];
      const st = past ? strandAt(x, z) : null;
      if (st) [kinds[j * w + i], beach[j * w + i]] = [st.face ? 1 : st.foot ? 2 : 0, st.beach];
      top = Math.max(top, (h[j * w + i] = st ? st.y : surface(x, z)));
    }
    if (j % rows === rows - 1) yield;
  }
  if (top < WORLD.seaLevel - 0.5) return done(null);
  const count = (n + 1) * (n + 1);
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const col = new Float32Array(count * 3);
  const splat = new Float32Array(count);
  const roads = chunkContent(cx, cz).roads;
  const way = !past && roads.length && carted(region.id) ? new Float32Array(count) : null; // (2027-01-01: of a road that carts have worn: how far its middle is)
  const edge = new Float32Array(count);
  const beside = besideOf(cx, cz);
  const [first, second] = [(beside.x ?? beside.z)?.region ?? region, (beside.x && beside.z)?.region ?? region];
  const across = beside.corner ?? first; // over the corner, where there is one
  const four = [region, first, second, across] as const;
  const [tints, sands] = [four.map((r) => r.biome.tint), four.map((r) => coastOf(r.id).sand)];
  const ownTint = region.biome.tint;
  const earths = way ? four.map((r) => MATERIAL.cart.tones[r.id] ?? WHITE) : null; // (2027-01-02: a cart road's earth is its own realm's, whatever picture of earth it wears)
  const whites = four.some((r) => r.biome.texture === 'snow') ? four.map((r) => Number(r.biome.texture === 'snow')) : null; // which of the four lie under snow (2026-12-23)
  const over = past ? null : new Float32Array(beside.corner ? count : 0); // at a corner, the share of the realm across the line of z
  let blended = false;
  const reachOf = (a: ArenaGround): number => a.radius + (a.spec.reach ?? 10);
  const arenas: ArenaGround[] = worldLayout().arenas.flatMap((a) => (a.ground && Math.hypot(a.x - (x0 + WORLD.chunk / 2), a.z - (z0 + WORLD.chunk / 2)) < reachOf({ ...a, front: a.front, spec: a.ground }) + WORLD.chunk * 0.71 ? [{ x: a.x, z: a.z, radius: a.radius, front: a.front, spec: a.ground }] : []));
  const floor = roads.length === 0 ? arenas[0]?.spec.texture : undefined; // a road crossing it keeps its own ground: the arena's colour only
  const beds = worldLayout().arenas.flatMap((a) => (Math.hypot(a.x - (x0 + WORLD.chunk / 2), a.z - (z0 + WORLD.chunk / 2)) < a.radius + 20 + WORLD.chunk * 0.71 ? [courtBed(a)] : [])).filter((b) => b !== null); // what the stones of a court's floor are laid in
  /** The monuments' paving (world/monumentPlan.ts) and the floors of the secrets' scenes (world/scenePlan.ts): each drawn in its own cells, in its own texture, whatever road or court shares the chunk (2026-12-25: the chunk's first floor was every floor's, and beside a road there was none). */
  const works = [monumentGrounds, sceneGrounds].flatMap((of) => of(x0 + WORLD.chunk / 2, z0 + WORLD.chunk / 2, WORLD.chunk * 0.71)).map((a) => ({ a, splat: new Float32Array(count), index: [] as number[] }));
  let contacts: Contact[] = []; // what stands on this ground: its foot is darkened and turned to earth (world/groundContact.ts)
  yield* contactsNearChunkJob(cx, cz, (c) => (contacts = c));
  const earth = GROUND_CONTACT.earth;
  const at = (i: number, j: number): number => h[(j + 1) * w + (i + 1)]!;
  const kindAt = (i: number, j: number): number => (past ? kinds[(j + 1) * w + (i + 1)]! : 0);
  /** How steep the ground is between two corners either side of one: across it, but on its own side alone where the other is over a cliff's brink or its foot. */
  const slope = (i: number, j: number, di: number, dj: number): number => {
    const [k, ka, kb] = [kindAt(i, j), kindAt(i - di, j - dj), kindAt(i + di, j + dj)];
    if (ka === kb || k === 1) return (at(i + di, j + dj) - at(i - di, j - dj)) / (2 * s);
    return ka === k ? (at(i, j) - at(i - di, j - dj)) / s : (at(i + di, j + dj) - at(i, j)) / s;
  };
  /** The colour of the ground at a point, `sand` of it beach: its realm's, those beside it by their shares, and the marks of what stands on it. */
  const ground = (x: number, z: number, sand: number, [e, across]: readonly [number, number], arena: Marked | null): Rgb => {
    let k = GAIN * (0.62 + 0.38 * fbm(x * 0.15, z * 0.15, 99, 2)) * (arena?.k ?? 1);
    let tint: Rgb = e > 0 || across > 0 ? bilinear(tints, e, across) : (arena?.tint ?? ownTint);
    if (sand > 0) tint = mixRgb(tint, bilinear(sands, e, across), sand);
    const mark = contacts.length ? markAt(contacts, x, z) : null;
    if (mark && (mark.dark > 0 || mark.soil > 0)) {
      const snow = whites && (1 - sand) * ((whites[0]! * (1 - e) + whites[1]! * e) * (1 - across) + (whites[2]! * (1 - e) + whites[3]! * e) * across);
      const [dark, soil] = snow ? [1 - snow * (1 - GROUND_CONTACT.snow.dark), 1 - snow * (1 - GROUND_CONTACT.snow.soil)] : [1, 1];
      k *= 1 - GROUND_CONTACT.dark * mark.dark * dark;
      tint = mixRgb(tint, earth, GROUND_CONTACT.soil * mark.soil * soil);
    }
    return [tint[0] * k, tint[1] * k, tint[2] * k];
  };
  for (let j = 0, v = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++, v++) {
      const [x, z] = [x0 + i * s, z0 + j * s];
      pos.set([x, at(i, j), z], v * 3);
      const [dx, dz] = [slope(i, j, 1, 0), slope(i, j, 0, 1)];
      const len = Math.hypot(dx, 1, dz);
      nor.set([-dx / len, 1 / len, -dz / len], v * 3);
      uv.set([x / TILE, z / TILE], v * 2);
      let arena = null as Marked | null;
      let share = 0;
      for (const a of arenas) { // an arena's ground: its colour and rings of dark and light over the land's, its texture in the road's place
        const m = groundMark(a, x, z);
        if (!m || m.share <= share) continue;
        share = m.share;
        arena = { k: (arena?.k ?? 1) * (1 + (m.k - 1) * m.share), tint: mixRgb(ownTint, m.tint ?? arena?.tint ?? ownTint, m.share) };
      }
      let most = share;
      for (const f of works) {
        const m = groundMark(f.a, x, z);
        if (!m) continue;
        f.splat[v] = m.share;
        if (m.share <= most) continue;
        most = m.share;
        arena = { k: (arena?.k ?? 1) * (1 + (m.k - 1) * m.share), tint: mixRgb(ownTint, m.tint ?? arena?.tint ?? ownTint, m.share) };
      }
      const shares = beside.x || beside.z ? sharesAt(beside, x, z) : NEITHER; // beside another region: its ground and its tint come in over the last of this one's, in a band the noise makes uneven
      edge[v] = shares[0];
      if (shares[0] > 0) blended = true;
      const sand = past ? beach[(j + 1) * w + (i + 1)]! : 0;
      let rgb = ground(x, z, sand, shares, arena);
      for (const b of beds) rgb = mixRgb(rgb, scaleRgb(b.tint, GAIN), bedShare(b, x, z));
      col.set(rgb, v * 3);
      splat[v] = past ? sand : floor ? Math.max(roadShare(roads, x, z), share) : roadShare(roads, x, z);
      if (way) {
        way[v] = roadWay(roads, x, z, MATERIAL.cart.half, MATERIAL.cart.reach);
        const [here, tone] = [Math.min(1, way[v]! * 1.6), bilinear(earths!, ...shares)];
        col.set([rgb[0] * (1 + (tone[0] - 1) * here), rgb[1] * (1 + (tone[1] - 1) * here), rgb[2] * (1 + (tone[2] - 1) * here)], v * 3);
      }
      if (over?.length) over[v] = shares[1];
    }
    if (j % ROWS_PER_STEP === ROWS_PER_STEP - 1) yield;
  }
  const sunk = WORLD.seaLevel - 1; // a cell whose corners are all under this is drowned, and not drawn
  const landward = [regionOfChunk(cx - 1, cz), regionOfChunk(cx + 1, cz), regionOfChunk(cx, cz - 1), regionOfChunk(cx, cz + 1)]; // (the land's own cells are the terrain's, however steep)
  /** Whether a cell of the coast is a cliff's: a corner of it on its face, its brink and its foot in the one cell, or steeper than turf or sand would lie. */
  const rock = (i: number, j: number): boolean => {
    if (!past || landward[i < 0 ? 0 : i >= n ? 1 : j < 0 ? 2 : j >= n ? 3 : -1]) return false;
    const [a, b, c, d] = [kindAt(i, j), kindAt(i + 1, j), kindAt(i, j + 1), kindAt(i + 1, j + 1)];
    const y = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
    if (Math.max(...y) < sunk) return false;
    if (a === 1 || b === 1 || c === 1 || d === 1) return true;
    const fall = Math.max(...y) - Math.min(...y);
    return fall > ((a || b || c || d) ? CLIFF_LIP : CLIFF_BANK);
  };
  /** The cells of the work whose floor lies thickest over a cell's four corners, if any does more than the road there. */
  const laidIn = (...corners: number[]): number[] | null => {
    const sum = (of: Float32Array): number => corners.reduce((t, v) => t + of[v]!, 0);
    let best: number[] | null = null;
    let most = works.length ? (floor ? 0 : sum(splat)) : 0;
    for (const f of works) {
      const t = sum(f.splat);
      if (t > most) [best, most] = [f.index, t];
    }
    return best;
  };
  const parts: number[][] = [[], [], []]; // the cells beside no realm or the first of them; beside the second; and at the corner of four
  const cliffs: [number, number][] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) < sunk) continue; // drowned: the sea covers it
      if (rock(i, j)) {
        cliffs.push([i, j]);
        continue;
      }
      const [mx, mz] = [x0 + (i + 0.5) * s, z0 + (j + 0.5) * s];
      if (inDungeon(mx, mz)) continue; // the room lays its own floor
      const a = j * (n + 1) + i;
      const [b, c, d] = [a + 1, a + n + 1, a + n + 2];
      const realm = beside.corner && reaches(beside.z, mx, mz) ? (reaches(beside.x, mx, mz) ? 2 : 1) : 0;
      ((realm === 0 && laidIn(a, b, c, d)) || parts[realm]!).push(a, c, b, b, c, d);
    }
    if (j % (ROWS_PER_STEP * 2) === ROWS_PER_STEP * 2 - 1) yield;
  }
  const [position, normal, uvs, color] = [new THREE.BufferAttribute(pos, 3), new THREE.BufferAttribute(nor, 3), new THREE.BufferAttribute(uv, 2), new THREE.BufferAttribute(col, 3)];
  const part = (index: number[], aSplat: Float32Array, aEdge: Float32Array, material: () => THREE.ShaderMaterial): void => {
    if (!index.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', position);
    geo.setAttribute('normal', normal);
    geo.setAttribute('uv', uvs);
    geo.setAttribute('color', color);
    geo.setAttribute('aSplat', new THREE.BufferAttribute(aSplat, 1));
    geo.setAttribute('aEdge', new THREE.BufferAttribute(aEdge, 1));
    geo.setIndex(index);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material());
    mesh.layers.enable(LAND_CASTER); // (2026-12-31: a hill stands before the moon)
    done(mesh);
  };
  // 2026-12-23: each drawn with the ground painted for it (render/groundFaces.ts)
  const [face, patchOf] = [landFaceOf, patchFaceOf];
  const [texture, patch] = [face(region), patchOf(region)];
  if (past) {
    const sandOf = (r: RegionDef): TextureKind => strandFace(r.id, coastOf(r.id).beach);
    part(parts[0]!, splat, edge, () => laidMaterial({ texture, patch, over: sandOf(region), beside: blended ? { texture: face(first), over: sandOf(first), patch: patchOf(first) } : undefined, patches: -1 }));
    for (const f of works) { // (2026-12-25: a floor on the brow of a cliff, laid over the coast's ground as the sand is)
      const lain = laidFace(f.a.spec.texture as TextureKind);
      part(f.index, f.splat, edge, () => laidMaterial({ texture, patch, over: lain, beside: blended ? { texture: face(first), over: lain, patch: patchOf(first) } : undefined, patches: -1 }));
    }
    if (cliffs.length) {
      yield;
      const corner = (i: number, j: number): readonly [number, number, number] => [nor[(j * (n + 1) + i) * 3]!, nor[(j * (n + 1) + i) * 3 + 1]!, nor[(j * (n + 1) + i) * 3 + 2]!];
      const stone = four.map((r) => coastOf(r.id).rock);
      yield* cliffJob({
        x0, z0, cells: cliffs, rock, normal: corner, beds: coastOf(region.id).beds,
        ground: (x, z, sand) => ground(x, z, sand, beside.x || beside.z ? sharesAt(beside, x, z) : NEITHER, null),
        stone: (x, z) => (beside.x || beside.z ? bilinear(stone, ...sharesAt(beside, x, z)) : stone[0]!),
        material: () => laidMaterial({ texture: CLIFF_FACE, over: texture, beside: { texture: sandOf(region), over: texture }, patches: 0, vary: 0.6 }),
      }, done);
    }
    return;
  }
  const besideAs = (r: RegionDef): Beside => ({ texture: face(r), road: roadOf(r), patch: patchOf(r) });
  const lay = floor ? (localStone(region.id, arenas[0]!.x, arenas[0]!.z).floor ?? laidFace(floor as TextureKind)) : roadOf(region);
  part(parts[0]!, way ?? splat, edge, () => groundMaterial(texture, lay, patch, blended ? besideAs(first) : undefined, floor ? null : region.id));
  for (const f of works) part(f.index, f.splat, edge, () => groundMaterial(texture, laidFace(f.a.spec.texture as TextureKind), patch, blended ? besideAs(first) : undefined, null));
  if (!over?.length) return;
  part(parts[1]!, way ?? splat, over, () => groundMaterial(texture, lay, patch, besideAs(second), floor ? null : region.id));
  part(parts[2]!, over, edge, () => laidMaterial({ texture, patch, over: face(second), beside: { texture: face(first), over: face(across), patch: patchOf(first) }, patches: patchOf(second) === patch ? 0 : 1 }));
}
