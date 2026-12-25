/**
 * The map's art (playtest round 1): each region drawn once as an investigator's survey, north up —
 * its ground shaded by the lie of the land with contour lines and water, then its roads, houses,
 * walls, groves, graves, standing stones, dungeon plans and boss rings. The ground is sampled in
 * slices a frame at a time (workArt), so no frame stalls; the art is kept once drawn. 2026-12-22: a sheet is wider than its
 * realm by `MARGIN` metres a side, which hold the coast past its border (world/coast.ts), going out into the water and gone.
 */

import { HARBOUR } from '../data/coasts';
import type { GroundTexture, RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { worldLayout } from '../world/placements';
import type { Prop } from '../world/props';
import { regionPlan } from '../world/regionPlan';
import { coastPlan } from '../world/coastPlan';
import { coastOf } from '../world/coast';
import { HARBOURS, harbourPoint } from '../world/harbours';
import { strandAt, surface } from '../world/terrain';
import { chunkOf, nearestLand, rectDistance, regionAt, regionRect, type Rect } from '../world/worldMap';

export const ART_PX = 2; // metres a pixel
export const MARGIN = WORLD.chunk; // metres a sheet goes on past its realm's border, on every side
const STEP = 4; // metres between height samples
const CONTOUR = 6; // metres between contour lines

type Rgb = readonly [number, number, number];
const GROUND: Readonly<Record<GroundTexture, Rgb>> = {
  grass: [104, 100, 76], mud: [86, 76, 62], sand: [150, 134, 100], snow: [186, 186, 192], slab: [94, 94, 102],
  stone: [90, 96, 92], flesh: [112, 82, 78], water: [70, 72, 88], rot: [84, 80, 66], dirt: [112, 88, 64], gravel: [108, 102, 94], leaves: [120, 84, 48],
};
const WATER: Rgb = [38, 50, 58];
const SHORE: Rgb = [92, 104, 104];
const CLIFF: Rgb = [58, 54, 50];
const DEEP = 5; // metres of water a coast is seen going down through before the sheet is bare

/** The ground a region's sheet covers: its own, and the margin about it. */
export function sheetOf(r: RegionDef): Rect {
  const rc = regionRect(r);
  return { x0: rc.x0 - MARGIN, z0: rc.z0 - MARGIN, x1: rc.x1 + MARGIN, z1: rc.z1 + MARGIN };
}

export interface Art {
  canvas: HTMLCanvasElement;
  region: RegionDef;
  done: boolean;
  version: number; // grows as more of it is drawn
}

interface Job extends Art {
  ctx: CanvasRenderingContext2D;
  image: ImageData;
  heights: Float32Array; // (cols + 1) × (rows + 1), north row first
  cols: number;
  rows: number;
  row: number; // height rows sampled so far
  laid: boolean; // its ground and its own marks are on the sheet
  shores: (readonly [cx: number, cz: number])[]; // the chunks of its coast whose props are still to be drawn
}

const arts = new Map<string, Job>();
const queue: Job[] = [];

/** The region's art, begun (and queued) the first time it is asked for. */
export function artOf(r: RegionDef): Art {
  let a = arts.get(r.id);
  if (a) return a;
  const rc = sheetOf(r);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [(rc.x1 - rc.x0) / ART_PX, (rc.z1 - rc.z0) / ART_PX];
  const ctx = canvas.getContext('2d')!;
  const [cols, rows] = [(rc.x1 - rc.x0) / STEP, (rc.z1 - rc.z0) / STEP];
  a = { canvas, region: r, done: false, version: 0, ctx, image: ctx.createImageData(canvas.width, canvas.height), heights: new Float32Array((cols + 1) * (rows + 1)), cols, rows, row: 0, laid: false, shores: shoresOf(r) };
  arts.set(r.id, a);
  queue.push(a);
  return a;
}

/** The chunks past a region's border that its coast lies in. */
function shoresOf(r: RegionDef): Job['shores'] {
  const rc = sheetOf(r);
  const out: (readonly [number, number])[] = [];
  for (let cx = chunkOf(rc.x0); cx < chunkOf(rc.x1); cx++) {
    for (let cz = chunkOf(rc.z0); cz < chunkOf(rc.z1); cz++) {
      const at = [(cx + 0.5) * WORLD.chunk, (cz + 0.5) * WORLD.chunk] as const;
      if (!regionAt(...at) && nearestLand(...at)?.region.id === r.id) out.push([cx, cz]);
    }
  }
  return out;
}

/** Draws queued art for up to `budgetMs`. */
export function workArt(budgetMs: number): void {
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < budgetMs) {
    const a = queue[0];
    if (a.row <= a.rows) sampleRow(a);
    else if (!a.laid) {
      a.ctx.putImageData(a.image, 0, 0);
      overlay(a);
      a.laid = true;
      a.version++;
    } else if (a.shores.length) shore(a, ...a.shores.pop()!);
    else {
      a.done = true;
      a.version++;
      queue.shift();
    }
  }
}

const hash = (i: number, j: number): number => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Samples one row of heights and shades the row of cells above it. */
function sampleRow(a: Job): void {
  const rc = sheetOf(a.region);
  const own = regionRect(a.region);
  const sand = GROUND[coastOf(a.region.id).beach];
  const j = a.row++;
  const n = a.cols + 1;
  for (let i = 0; i <= a.cols; i++) a.heights[j * n + i] = surface(rc.x0 + i * STEP, rc.z1 - j * STEP);
  if (j === 0) return;
  const land = GROUND[a.region.biome.texture];
  const k = STEP / ART_PX;
  for (let i = 0; i < a.cols; i++) {
    const [nw, ne, sw, se] = [a.heights[(j - 1) * n + i], a.heights[(j - 1) * n + i + 1], a.heights[j * n + i], a.heights[j * n + i + 1]];
    const mean = (nw + ne + sw + se) / 4;
    const lo = Math.min(nw, ne, sw, se);
    const hi = Math.max(nw, ne, sw, se);
    let c: Rgb;
    let seen = 255;
    const [x, z] = [rc.x0 + (i + 0.5) * STEP, rc.z1 - (j - 0.5) * STEP];
    const past = rectDistance(own, x, z); // metres out on the sheet's margin: the realm's coast, or nothing
    const near = past ? nearestLand(x, z) : null;
    const strand = past ? strandAt(x, z) : null;
    if (past && (!near || past - near.off > STEP)) [c, seen] = [WATER, 0]; // (a cell of the next realm's is drawn under its own sheet, so no seam shows between the two)
    else if (hi < WORLD.seaLevel) [c, seen] = [WATER, past ? 255 * Math.max(0, 1 - (WORLD.seaLevel - mean) / DEEP) : 255];
    else if (strand?.face) c = CLIFF;
    else if (lo < WORLD.seaLevel) c = SHORE;
    else {
      const base = strand && strand.beach > 0.5 ? sand : land;
      const lit = 1 + 1.4 * ((ne + se - nw - sw) / 2 + (sw + se - nw - ne) / 2) / STEP; // light from the north-west
      const contour = Math.floor(lo / CONTOUR) !== Math.floor(hi / CONTOUR) ? 0.74 : 1;
      const f = Math.min(1.35, Math.max(0.55, lit)) * contour * (0.96 + 0.08 * hash(i, j)) * (1 + Math.max(-0.2, Math.min(0.25, mean / 60)));
      c = [base[0] * f, base[1] * f, base[2] * f];
    }
    for (let dy = 0; dy < k; dy++) {
      for (let dx = 0; dx < k; dx++) {
        const p = (((j - 1) * k + dy) * a.image.width + i * k + dx) * 4;
        [a.image.data[p], a.image.data[p + 1], a.image.data[p + 2], a.image.data[p + 3]] = [c[0], c[1], c[2], seen];
      }
    }
  }
  if (j % 16 === 0) {
    a.ctx.putImageData(a.image, 0, 0); // show it coming in
    a.version++;
  }
}

const PROP_INK: Partial<Record<Prop['kind'], string>> = {
  tree: '#3a4232', pine: '#2c3528', bush: '#46503a', stump: '#5a5446', rock: '#77736a', log: '#5a4a3a',
  grave: '#a39d8e', cross: '#a39d8e', obelisk: '#b0aa9c', monolith: '#6c5f7a', pillar: '#8c877c', altar: '#8a6d60',
  ruin: '#6e665a', wall: '#57524a', fence: '#6a5c48', lamp: '#d9c890', firepit: '#b0603a',
  spire: '#4c5a54', tower: '#2c2a30', cone: '#a8a6a0', pyramid: '#6a7088', block: '#4a4846', globe: '#6a3a8a',
};

/** The marks of what stands on a chunk of its coast. */
function shore(a: Job, cx: number, cz: number): void {
  const rc = sheetOf(a.region);
  for (const p of coastPlan(cx, cz)?.props ?? []) prop(a.ctx, p, (p.x - rc.x0) / ART_PX, (rc.z1 - p.z) / ART_PX);
}

function overlay(a: Job): void {
  const { ctx } = a;
  const rc = sheetOf(a.region);
  const X = (x: number): number => (x - rc.x0) / ART_PX;
  const Y = (z: number): number => (rc.z1 - z) / ART_PX;
  const plan = regionPlan(a.region);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const road of plan.roads) {
    ctx.strokeStyle = road.street ? '#b3a88e' : '#c2b699';
    ctx.lineWidth = Math.max(1.2, road.width / ART_PX);
    ctx.beginPath();
    road.pts.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.z)) : ctx.moveTo(X(p.x), Y(p.z))));
    ctx.stroke();
  }
  for (const h of HARBOURS) { // its harbours' piers, out over the water
    if (h.region !== a.region.id) continue;
    const [from, to] = [harbourPoint(h, -HARBOUR.root, 0), harbourPoint(h, HARBOUR.reach + HARBOUR.pier, 0)];
    ctx.strokeStyle = h.stone ? '#4b4b52' : '#6a5744';
    ctx.lineWidth = Math.max(1.5, (2 * HARBOUR.half) / ART_PX);
    ctx.beginPath();
    ctx.moveTo(X(from.x), Y(from.z));
    ctx.lineTo(X(to.x), Y(to.z));
    ctx.stroke();
  }
  const w = worldLayout();
  for (const d of w.dungeons) {
    if (d.layout.region !== a.region.id) continue;
    chambers(ctx, d.layout.rooms.map(({ rect: r }) => [X(r.x0), Y(r.z1), (r.x1 - r.x0) / ART_PX, (r.z1 - r.z0) / ART_PX]));
  }
  for (const ar of w.arenas) {
    if (ar.region !== a.region.id) continue;
    ctx.strokeStyle = '#9c927c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(X(ar.x), Y(ar.z), ar.radius / ART_PX, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const list of plan.props.values()) for (const p of list) prop(ctx, p, X(p.x), Y(p.z));
}

/** A dungeon's rooms (x, y, wide, high), as a plan is engraved: dark ground hatched, its walls a pale line in a dark one (2026-12-24: they were flat black squares). */
function chambers(ctx: CanvasRenderingContext2D, rooms: readonly (readonly [number, number, number, number])[]): void {
  ctx.save();
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = 'rgba(24,19,15,0.75)';
  ctx.lineWidth = 3.4;
  for (const r of rooms) ctx.strokeRect(...r);
  for (const r of rooms) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(...r);
    ctx.fillStyle = '#39312a';
    ctx.fill();
    ctx.clip();
    const [x, y, w, h] = r;
    ctx.strokeStyle = 'rgba(176,154,118,0.2)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = -Math.ceil(h / 4) * 4; i < w; i += 4) { // one hatching runs through all the rooms: from where the sheet's lines fall, not from the room's corner
      const from = x - ((x + y) % 4) + i;
      ctx.moveTo(from, y + h);
      ctx.lineTo(from + h, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = '#a08d6c';
  ctx.lineWidth = 1;
  for (const r of rooms) ctx.strokeRect(...r);
  ctx.restore();
}

/** A prop as the surveyor marks it: buildings and walls to scale, everything else as a dot. */
function prop(ctx: CanvasRenderingContext2D, p: Prop, x: number, y: number): void {
  if (p.kind === 'house' || p.kind === 'wall' || p.kind === 'fence' || p.kind === 'ruin' || p.kind === 'monolith' || p.kind === 'altar' || p.kind === 'pyramid' || p.kind === 'block') {
    const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    const [ax, az, bx, bz] = [p.w * c, -p.w * s, p.d * s, p.d * c]; // its own x and z axes, scaled (world metres)
    ctx.fillStyle = p.kind === 'house' ? '#3b2c26' : PROP_INK[p.kind]!;
    ctx.beginPath();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.lineTo(x + (u * ax + v * bx) / ART_PX, y - (u * az + v * bz) / ART_PX);
    ctx.fill();
    if (p.kind === 'house') {
      ctx.strokeStyle = '#6a5446';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    return;
  }
  const ink = PROP_INK[p.kind];
  if (!ink) return;
  const r = p.kind === 'tree' ? 1.6 : p.kind === 'pine' ? 1.3 : p.kind === 'rock' || p.kind === 'spire' || p.kind === 'tower' || p.kind === 'cone' || p.kind === 'globe' ? Math.max(0.6, p.w / ART_PX) : 0.6;
  ctx.fillStyle = ink;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
