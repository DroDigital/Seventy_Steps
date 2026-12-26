/**
 * The map's art (playtest round 1; drawn anew on 2026-12-25): each region once, as an investigator's survey on vellum, north up. Its ground
 * is mapGround.ts's, what is drawn on it mapSurvey.ts's; this is the order they are done in and the time they may take. The work is cut into
 * pieces of a millisecond or so and done a few to a frame (workArt), so no frame stalls; the art is kept once drawn. A sheet is wider than
 * its realm by `MARGIN` metres a side, which hold the coast past its border (world/coast.ts), going out into the water and gone.
 */

import type { RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { coastPlan } from '../world/coastPlan';
import { worldLayout } from '../world/placements';
import { regionPlan } from '../world/regionPlan';
import { chunkOf, keyChunk, nearestLand, regionAt } from '../world/worldMap';
import { ART_PX, createGround, sheetOf, type Ground } from './mapGround';
import { court, dungeonPlan, hachures, piers, props, roads, sheetFor, woods } from './mapSurvey';

export interface Art {
  /** What of it is drawn, coarser by twice at each step: the sheet itself, then a half and a quarter of its size, for a view from further off. */
  level(metresPerPixel: number): HTMLCanvasElement;
  readonly region: RegionDef;
  readonly width: number; // the sheet's own size, pixels
  readonly height: number;
  done: boolean;
  version: number; // grows as more of it is drawn
}

interface Job extends Art {
  ctx: CanvasRenderingContext2D;
  ground: Ground | null; // until it is laid
  shown: number; // rows of it that are on the sheet
  todo: (() => void)[] | null; // what is still to be drawn over the ground, the next last
}

const SHOW_ROWS = 96; // rows of ground laid on the sheet at once, as it comes in
const BAND = 96; // rows of the sheet a piece of the strokes covers
const HALVES = 2; // how many coarser copies are kept

const arts = new Map<string, Job>();
const queue: Job[] = [];

const canvasOf = (w: number, h: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** The region's art, begun (and queued) the first time it is asked for. */
export function artOf(r: RegionDef): Art {
  let a = arts.get(r.id);
  if (a) return a;
  const rc = sheetOf(r);
  const canvas = canvasOf((rc.x1 - rc.x0) / ART_PX, (rc.z1 - rc.z0) / ART_PX);
  const ctx = canvas.getContext('2d')!;
  const halves: { canvas: HTMLCanvasElement; version: number }[] = [];
  const job: Job = {
    region: r,
    width: canvas.width,
    height: canvas.height,
    done: false,
    version: 0,
    ctx,
    ground: createGround(r, (w, h) => ctx.createImageData(w, h)),
    shown: 0,
    todo: null,
    level(metres) {
      const n = Math.min(HALVES, Math.max(0, Math.floor(Math.log2((metres * 1.25) / ART_PX))));
      let from = canvas;
      for (let i = 0; i < n; i++) {
        const half = (halves[i] ??= { canvas: canvasOf(from.width / 2, from.height / 2), version: -1 });
        if (half.version !== job.version) {
          half.version = job.version;
          const g = half.canvas.getContext('2d')!;
          g.globalCompositeOperation = 'copy';
          g.imageSmoothingEnabled = true;
          g.drawImage(from, 0, 0, half.canvas.width, half.canvas.height);
        }
        from = half.canvas;
      }
      return from;
    },
  };
  a = job;
  arts.set(r.id, a);
  queue.push(a);
  return a;
}

/** Puts the sheets now looked at at the head of the queue, in this order: one asked for earlier and out of sight since waits, and goes on from where it was. */
export function artFirst(wanted: readonly Art[]): void {
  if (queue.length < 2) return;
  const rank = (a: Job): number => (wanted.includes(a) ? wanted.indexOf(a) : wanted.length);
  queue.sort((a, b) => rank(a) - rank(b));
}

/** The regions whose art is still to be drawn, the next first. */
export const artWaiting = (): string[] => queue.map((a) => a.region.id);

/** What is drawn over a region's ground, piece by piece, in the order it is drawn. */
function pieces(a: Job, ground: Ground): (() => void)[] {
  const { region: r } = a;
  const s = sheetFor(a.ctx, r);
  const plan = regionPlan(r);
  const w = worldLayout();
  const out: (() => void)[] = [];
  const chunks = [...plan.props.keys()].sort((p, q) => keyChunk(q)[1] - keyChunk(p)[1]); // from the head of the sheet down
  for (const key of chunks) out.push(() => woods(s, plan.props.get(key)!));
  for (let y = 0; y < ground.height; y += BAND) out.push(() => hachures(s, ground, y, Math.min(ground.height, y + BAND)));
  out.push(() => roads(s, plan.roads), () => piers(s));
  for (const ar of w.arenas) if (ar.region === r.id) out.push(() => court(s, ar));
  for (const d of w.dungeons) if (d.layout.region === r.id) out.push(() => dungeonPlan(s, d.layout));
  for (const key of chunks) out.push(() => props(s, plan.props.get(key)!));
  const rc = sheetOf(r);
  for (let cz = chunkOf(rc.z1) - 1; cz >= chunkOf(rc.z0); cz--) { // and the coast past its border
    for (let cx = chunkOf(rc.x0); cx < chunkOf(rc.x1); cx++) {
      const at = [(cx + 0.5) * WORLD.chunk, (cz + 0.5) * WORLD.chunk] as const;
      if (regionAt(...at) || nearestLand(...at)?.region.id !== r.id) continue;
      out.push(() => props(s, coastPlan(cx, cz)?.props ?? []));
    }
  }
  return out;
}

/** Lays what is finished of the ground on the sheet. */
function lay(a: Job, ground: Ground): void {
  a.ctx.putImageData(ground.image, 0, 0, 0, a.shown, ground.width, ground.drawn - a.shown);
  a.shown = ground.drawn;
  a.version++;
}

/** Draws queued art for up to `budgetMs`. */
export function workArt(budgetMs: number): void {
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < budgetMs) {
    const a = queue[0];
    if (a.ground && !a.todo) {
      const more = a.ground.step();
      if (a.ground.drawn - a.shown >= SHOW_ROWS || !more) lay(a, a.ground);
      if (!more) a.todo = pieces(a, a.ground).reverse();
    } else if (a.todo?.length) {
      a.todo.pop()!();
      if (a.todo.length % 24 === 0) a.version++;
    } else {
      a.ground = null; // (its heights and its pixels are let go)
      a.done = true;
      a.version++;
      queue.shift();
    }
  }
}
