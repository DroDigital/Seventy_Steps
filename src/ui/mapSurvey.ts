/**
 * What is drawn on a map's sheet over its ground (2026-12-25; mapArt.ts lays it down a piece at a time): the strokes of what is steep, the
 * roads between their two inked edges, a town's houses with their roofs lit from the upper left, walls and fences, the harbours' piers, the
 * plans of the dungeons as they are engraved (pale floors, black walls, the living rock hatched about them), the courts of the horrors, and
 * the signs of what grows and stands (mapStamps.ts). A sheet is laid out as the map shows it: north up, +x to the left.
 */

import { HARBOUR } from '../data/coasts';
import type { GroundTexture, RegionDef } from '../data/regions';
import { DUNGEON } from '../data/tuning';
import type { DungeonLayout, RoomLayout } from '../world/dungeonKit';
import { HARBOURS, harbourPoint } from '../world/harbours';
import type { ArenaPlace } from '../world/placements';
import type { Prop } from '../world/props';
import type { Road } from '../world/roads';
import { DIRS } from '../world/worldMap';
import { ART_PX, sheetOf, type Ground } from './mapGround';
import { css, INK, isStamp, mix, press, pressShade, rng, type Rgb } from './mapStamps';

type Ink = CanvasRenderingContext2D;
export interface Sheet {
  g: Ink;
  region: RegionDef;
  /** Where a place of the world falls on the sheet, pixels. */
  X(x: number): number;
  Y(z: number): number;
}

const px = (metres: number): number => metres / ART_PX;

export function sheetFor(g: Ink, region: RegionDef): Sheet {
  const rc = sheetOf(region);
  return { g, region, X: (x) => px(rc.x1 - x), Y: (z) => px(rc.z1 - z) };
}

/** The strokes that run down what is steep, for the rows of the sheet from `y0` to `y1` (pixels). */
export function hachures(s: Sheet, ground: Ground, y0: number, y1: number): void {
  const { g } = s;
  const EVERY = 7;
  g.strokeStyle = css(INK, 0.4);
  g.lineCap = 'round';
  for (const [from, to, wide] of [[0.42, 0.8, 0.7], [0.8, 99, 1.15]] as const) {
    g.lineWidth = wide;
    g.beginPath();
    for (let y = y0; y < y1; y += EVERY) {
      for (let x = EVERY; x < ground.width - EVERY; x += EVERY) {
        const r = rng(x * 7919 + y * 104729);
        const [ax, ay] = [x + (r() - 0.5) * EVERY, y + (r() - 0.5) * EVERY];
        const [down, across, h] = ground.slopeAt(ax, ay);
        const steep = Math.hypot(down, across);
        if (steep < from || steep >= to || h < -2) continue;
        const long = Math.min(9, 3 + steep * 4) * (0.7 + r() * 0.5);
        g.moveTo(ax, ay);
        g.lineTo(ax - (across / steep) * long, ay - (down / steep) * long);
      }
    }
    g.stroke();
  }
}

/** A road's line, its corners taken as a cart takes them. */
function along(s: Sheet, road: Road): Path2D {
  const path = new Path2D();
  const pts = road.pts.map((p) => [s.X(p.x), s.Y(p.z)] as const);
  if (road.street || pts.length < 3) {
    pts.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p)));
    return path;
  }
  path.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const last = i === pts.length - 2;
    path.quadraticCurveTo(...a, last ? b[0] : (a[0] + b[0]) / 2, last ? b[1] : (a[1] + b[1]) / 2);
  }
  return path;
}

export function roads(s: Sheet, list: readonly Road[]): void {
  const { g } = s;
  const lines = list.map((road) => ({ road, path: along(s, road), wide: Math.max(3, px(road.width) * (road.street ? 1 : 0.85)) }));
  g.save();
  g.lineCap = g.lineJoin = 'round';
  const lay = (colour: string, more: number): void => {
    g.strokeStyle = colour;
    for (const { path, wide } of lines) {
      g.lineWidth = wide + more;
      g.stroke(path);
    }
  };
  lay(css(INK, 0.16), 6); // (the ground trodden beside it)
  lay(css(INK, 0.82), 2);
  lay('#cdb78c', 0);
  g.strokeStyle = css(INK, 0.2); // the ruts down the middle of a country road
  g.lineWidth = 0.7;
  g.setLineDash([7, 5]);
  for (const { road, path } of lines) if (!road.street) g.stroke(path);
  g.restore();
}

export function piers(s: Sheet): void {
  const { g } = s;
  for (const h of HARBOURS) {
    if (h.region !== s.region.id) continue;
    const [a, b] = [harbourPoint(h, -HARBOUR.root, 0), harbourPoint(h, HARBOUR.reach + HARBOUR.pier, 0)];
    const [x0, y0, x1, y1] = [s.X(a.x), s.Y(a.z), s.X(b.x), s.Y(b.z)];
    const wide = Math.max(4, px(2 * HARBOUR.half));
    g.lineCap = 'butt';
    for (const [colour, w] of [[css(INK, 0.9), wide + 1.8], [h.stone ? '#8f8a80' : '#a5865c', wide]] as const) {
      g.strokeStyle = colour;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    g.strokeStyle = css(INK, 0.5); // its planks
    g.lineWidth = wide;
    g.setLineDash([0.7, 2.6]);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    g.setLineDash([]);
  }
}

/** The rock hatched about a plan: short strokes in threes, each three turned from the next. */
let rock: HTMLCanvasElement | null = null;
function hatching(): HTMLCanvasElement {
  if (rock) return rock;
  const n = 48;
  rock = document.createElement('canvas');
  rock.width = rock.height = n;
  const g = rock.getContext('2d')!;
  const r = rng(616);
  g.strokeStyle = css(INK, 0.8);
  g.lineWidth = 0.75;
  g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      const [cx, cy, a] = [(i + 0.2 + r() * 0.6) * 8, (j + 0.2 + r() * 0.6) * 8, r() * Math.PI];
      for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]] as const) { // (it repeats without a seam)
        for (let k = -1; k <= 1; k++) {
          const [px0, py0] = [cx + ox - Math.sin(a) * k * 2, cy + oy + Math.cos(a) * k * 2];
          g.beginPath();
          g.moveTo(px0 - Math.cos(a) * 3.6, py0 - Math.sin(a) * 3.6);
          g.lineTo(px0 + Math.cos(a) * 3.6, py0 + Math.sin(a) * 3.6);
          g.stroke();
        }
      }
    }
  }
  return rock;
}

type Shape = readonly [x: number, y: number, w: number, h: number];

/** The floor of a room, as boxes: a corridor is the lanes that run to its doors, and anything else is the whole of it. */
function floorOf(s: Sheet, r: RoomLayout): Shape[] {
  const box = (x0: number, z0: number, x1: number, z1: number): Shape => [s.X(Math.max(x0, x1)), s.Y(Math.max(z0, z1)), px(Math.abs(x1 - x0)), px(Math.abs(z1 - z0))];
  if (r.def.kind !== 'corridor' && r.def.kind !== 'bridge') return [box(r.rect.x0, r.rect.z0, r.rect.x1, r.rect.z1)];
  const lane = DUNGEON.lane / 2;
  return [
    box(r.x - lane, r.z - lane, r.x + lane, r.z + lane),
    ...r.doors.map((d) => {
      const { x, z } = DIRS[d];
      return box(r.x - Math.abs(z) * lane, r.z - Math.abs(x) * lane, r.x + x * r.half + Math.abs(z) * lane, r.z + z * r.half + Math.abs(x) * lane);
    }),
  ];
}

const FLOOR = '#b7a37c';

/** A dungeon as its plan is engraved. */
export function dungeonPlan(s: Sheet, d: DungeonLayout): void {
  const { g } = s;
  const floors = d.rooms.map((r) => floorOf(s, r));
  const all = floors.flat();
  g.save();
  g.lineJoin = 'round';
  g.strokeStyle = css(mix(INK, [120, 104, 80], 0.5), 0.5); // the rock it is cut in
  g.lineWidth = 17;
  for (const f of all) g.strokeRect(...f);
  g.strokeStyle = g.createPattern(hatching(), 'repeat')!;
  g.lineWidth = 15;
  for (const f of all) g.strokeRect(...f);
  g.lineJoin = 'miter';
  g.strokeStyle = css(INK);
  g.lineWidth = 4;
  for (const f of all) g.strokeRect(...f);
  for (const f of all) {
    g.fillStyle = FLOOR;
    g.fillRect(...f);
  }
  g.lineWidth = 0.5; // its flags, a square to two metres
  g.strokeStyle = css(INK, 0.16);
  g.beginPath();
  for (const [x, y, w, h] of all) {
    for (let i = Math.ceil(x / 5) * 5; i < x + w; i += 5) [g.moveTo(i, y), g.lineTo(i, y + h)];
    for (let i = Math.ceil(y / 5) * 5; i < y + h; i += 5) [g.moveTo(x, i), g.lineTo(x + w, i)];
  }
  g.stroke();
  d.rooms.forEach((r, i) => inside(s, r, floors[i]));
  g.strokeStyle = css(INK); // the walls between two rooms that stand side by side
  g.lineWidth = 2;
  d.rooms.forEach((r, i) => {
    if (r.def.kind !== 'corridor' && r.def.kind !== 'bridge') for (const f of floors[i]) g.strokeRect(...f);
  });
  for (const door of d.doors) { // and the ways through them: not the hidden ones
    if (door.hidden) continue;
    const { x, z } = DIRS[door.side];
    const [cx, cy, half] = [s.X(door.x), s.Y(door.z), px(1.3)];
    g.fillStyle = FLOOR;
    g.fillRect(cx - (x ? 2.4 : half), cy - (z ? 2.4 : half), x ? 4.8 : half * 2, z ? 4.8 : half * 2);
    g.strokeStyle = css(INK, 0.9);
    g.lineWidth = 1;
    g.strokeRect(cx - (x ? 0.9 : half), cy - (z ? 0.9 : half), x ? 1.8 : half * 2, z ? 1.8 : half * 2);
  }
  g.restore();
}

/** What a room's plan shows in it: a stair's treads, a pit's dark, a well. */
function inside(s: Sheet, r: RoomLayout, floors: readonly Shape[]): void {
  const { g } = s;
  const [x, y, w, h] = floors[0];
  const [cx, cy] = [x + w / 2, y + h / 2];
  const kind = r.def.kind;
  const gloom = g.createRadialGradient(cx, cy, Math.min(w, h) * 0.18, cx, cy, Math.hypot(w, h) * 0.56); // it darkens toward its walls
  gloom.addColorStop(0, css(INK, 0));
  gloom.addColorStop(1, css(INK, 0.5));
  g.fillStyle = gloom;
  for (const f of floors) g.fillRect(...f);
  if (kind === 'hall' && r.size === 3) { // a great hall: its two rows of columns, and the round set in the middle of its floor
    g.strokeStyle = css(INK, 0.5);
    g.lineWidth = 0.9;
    for (const k of [0.17, 0.2, 0.06]) {
      g.beginPath();
      g.arc(cx, cy, w * k, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.moveTo(cx + Math.cos(a) * w * 0.06, cy + Math.sin(a) * w * 0.06);
      g.lineTo(cx + Math.cos(a) * w * 0.17, cy + Math.sin(a) * w * 0.17);
    }
    g.stroke();
    g.fillStyle = css(INK, 0.82);
    for (const side of [0.14, 0.86]) {
      for (let i = 0.14; i < 0.9; i += 0.18) {
        g.beginPath();
        g.arc(x + w * side, y + h * i, 1.9, 0, Math.PI * 2);
        g.arc(x + w * i, y + h * side, 1.9, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  if (kind === 'stair') {
    const up = DIRS[r.axis];
    g.strokeStyle = css(INK, 0.6);
    g.lineWidth = 0.8;
    g.beginPath();
    for (let i = 0.14; i < 0.9; i += 0.09) {
      const wide = 0.22 + i * 0.2; // (they widen as they go down, as a plan's do)
      if (up.z) [g.moveTo(cx - w * wide, y + h * i), g.lineTo(cx + w * wide, y + h * i)];
      else [g.moveTo(x + w * i, cy - h * wide), g.lineTo(x + w * i, cy + h * wide)];
    }
    g.stroke();
  } else if (kind === 'pit' || kind === 'well') {
    const deep = g.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.36);
    deep.addColorStop(0, css(INK, 0.95));
    deep.addColorStop(0.75, css(INK, 0.8));
    deep.addColorStop(1, css(INK, 0.3));
    g.fillStyle = deep;
    g.beginPath();
    if (kind === 'well') g.arc(cx, cy, Math.min(w, h) * 0.24, 0, Math.PI * 2);
    else g.rect(cx - w * 0.3, cy - h * 0.3, w * 0.6, h * 0.6);
    g.fill();
  }
}

/** A horror's court: a ring in a ring, ticked about like a dial. */
export function court(s: Sheet, a: ArenaPlace): void {
  const { g } = s;
  const [x, y, r] = [s.X(a.x), s.Y(a.z), px(a.radius)];
  const dark = g.createRadialGradient(x, y, r * 0.2, x, y, r);
  dark.addColorStop(0, 'rgba(60,24,24,0.34)');
  dark.addColorStop(1, 'rgba(60,24,24,0.06)');
  g.fillStyle = dark;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css(INK, 0.8);
  for (const [k, wide] of [[1, 1.6], [0.93, 0.6], [0.4, 0.6]] as const) {
    g.lineWidth = wide;
    g.beginPath();
    g.arc(x, y, r * k, 0, Math.PI * 2);
    g.stroke();
  }
  g.lineWidth = 0.7;
  g.beginPath();
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const k = i % 6 ? 0.965 : 0.86;
    g.moveTo(x + Math.cos(t) * r * k, y + Math.sin(t) * r * k);
    g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r);
  }
  g.stroke();
}

const ROOF: Readonly<Partial<Record<GroundTexture, Rgb>>> = { snow: [150, 146, 150], sand: [168, 116, 74], stone: [104, 112, 108], leaves: [104, 72, 54] };
const TILE: Rgb = [132, 78, 58]; // the carmine wash a town's houses have on an old map, gone brown

/** The four corners of a thing's own box on the sheet, `u` along its width and `v` along its depth. */
function framed(s: Sheet, p: Prop): (u: number, v: number) => [number, number] {
  const [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  const [x, y] = [s.X(p.x), s.Y(p.z)];
  return (u, v) => [x - px(u * p.w * c + v * p.d * n), y - px(-u * p.w * n + v * p.d * c)];
}

function polygon(g: Ink, pts: readonly (readonly [number, number])[]): void {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
}

/** A house from above: its shadow, and a hipped roof whose four slopes are lit each its own way. */
function house(s: Sheet, p: Prop, colour: Rgb, hip = 0.45): void {
  const { g } = s;
  const at = framed(s, p);
  const corners = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
  const fall = Math.min(5, 1.4 + p.h * 0.36);
  polygon(g, corners.map(([x, y]) => [x + fall, y + fall] as const));
  g.fillStyle = css(INK, 0.34);
  g.fill();
  const long = p.w >= p.d;
  const ridge = long ? [at(-1 + hip * (p.d / p.w), 0), at(1 - hip * (p.d / p.w), 0)] : [at(0, -1 + hip * (p.w / p.d)), at(0, 1 - hip * (p.w / p.d))];
  const slopes = long
    ? [[corners[0], corners[1], ridge[1], ridge[0]], [corners[1], corners[2], ridge[1]], [corners[2], corners[3], ridge[0], ridge[1]], [corners[3], corners[0], ridge[0]]]
    : [[corners[0], corners[1], ridge[0]], [corners[1], corners[2], ridge[1], ridge[0]], [corners[2], corners[3], ridge[1]], [corners[3], corners[0], ridge[0], ridge[1]]];
  const [mx, my] = [s.X(p.x), s.Y(p.z)];
  for (const f of slopes) {
    const [ex, ey] = [(f[0][0] + f[1][0]) / 2 - mx, (f[0][1] + f[1][1]) / 2 - my];
    const lit = (-ex - ey) / (Math.hypot(ex, ey) || 1) / Math.SQRT2; // toward the upper left
    polygon(g, f);
    g.fillStyle = css(lit > 0 ? mix(colour, [232, 206, 160], lit * 0.42) : mix(colour, INK, -lit * 0.55));
    g.fill();
  }
  g.strokeStyle = css(INK, 0.6);
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(...ridge[0]);
  g.lineTo(...ridge[1]);
  corners.forEach((c, i) => {
    const near = Math.hypot(c[0] - ridge[0][0], c[1] - ridge[0][1]) < Math.hypot(c[0] - ridge[1][0], c[1] - ridge[1][1]) ? ridge[0] : ridge[1];
    if (i < 4) [g.moveTo(...c), g.lineTo(...near)];
  });
  g.stroke();
  polygon(g, corners);
  g.strokeStyle = css(INK, 0.9);
  g.lineWidth = 1;
  g.stroke();
}

/** A block of worked stone: a shadow as long as it is high, and its top. */
function standing(s: Sheet, p: Prop, colour: Rgb): void {
  const { g } = s;
  const deep = p.d || p.w;
  const at = framed(s, { ...p, w: Math.max(0.45, p.w), d: Math.max(0.45, deep) });
  const corners = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
  const fall = Math.min(8, 1 + p.h * 0.6);
  g.fillStyle = css(INK, 0.3);
  polygon(g, [corners[0], corners[1], corners[2], corners[3]].map(([x, y]) => [x + fall * 0.8, y + fall * 0.8] as const));
  g.fill();
  polygon(g, corners);
  g.fillStyle = css(colour);
  g.fill();
  g.strokeStyle = css(INK, 0.85);
  g.lineWidth = 0.8;
  g.stroke();
}

/** A wall as two lines with its courses between, a fence as one with its posts. */
function barrier(s: Sheet, p: Prop, fence: boolean): void {
  const { g } = s;
  const at = framed(s, p);
  const [a, b] = p.w >= p.d ? [at(-1, 0), at(1, 0)] : [at(0, -1), at(0, 1)];
  const line = (colour: string, wide: number, dash: number[] = []): void => {
    g.setLineDash(dash);
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
  };
  g.lineCap = 'butt';
  if (fence) {
    line(css(INK, 0.6), 0.6);
    line(css(INK, 0.7), 2, [0.8, 3.4]);
  } else {
    line(css(INK, 0.28), 4.4);
    line(css(INK, 0.9), 2.8);
    line('#a59a84', 1.5, [2.2, 0.7]);
  }
  g.setLineDash([]);
}

/** What is left of a building: its wall in pieces, the rest fallen beside it. */
function ruin(s: Sheet, p: Prop): void {
  const { g } = s;
  const at = framed(s, p);
  const r = rng(p.seed);
  g.lineCap = 'butt';
  for (const [colour, wide] of [[css(INK, 0.9), 3], ['#9d9381', 1.6]] as const) {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(...at(-1, 0));
    g.lineTo(...at(-0.2, 0));
    g.moveTo(...at(0.12, 0));
    g.lineTo(...at(1, 0));
    g.stroke();
  }
  g.fillStyle = css(INK, 0.6);
  const [x, y] = [s.X(p.x), s.Y(p.z)];
  for (let i = 0; i < 5; i++) g.fillRect(x + (r() - 0.5) * px(p.w * 2), y + (r() - 0.5) * 7, 1.3, 1.1);
}

function pyramid(s: Sheet, p: Prop, colour: Rgb): void {
  const { g } = s;
  house(s, p, colour, 1);
  const at = framed(s, p);
  g.strokeStyle = css(INK, 0.4);
  g.lineWidth = 0.6;
  for (const k of [0.75, 0.5, 0.25]) {
    polygon(g, [at(-k, -k), at(k, -k), at(k, k), at(-k, k)]);
    g.stroke();
  }
}

function globe(s: Sheet, p: Prop): void {
  const { g } = s;
  const [x, y, r] = [s.X(p.x), s.Y(p.z), px(p.w)];
  const ball = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  ball.addColorStop(0, '#cfa6dc');
  ball.addColorStop(0.5, '#7d4c93');
  ball.addColorStop(1, '#331f42');
  g.fillStyle = ball;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css(INK, 0.8);
  g.lineWidth = 0.8;
  g.stroke();
}

/** A church's tower: square, its spire's four ribs meeting, and a cross over it. */
function steeple(s: Sheet, p: Prop): void {
  const { g } = s;
  house(s, p, [96, 92, 100], 1);
  const [x, y] = [s.X(p.x), s.Y(p.z)];
  for (const [colour, wide] of [[css(INK), 3], ['#e6d7ac', 1.3]] as const) {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(x, y - 15);
    g.lineTo(x, y - 3);
    g.moveTo(x - 3.4, y - 11);
    g.lineTo(x + 3.4, y - 11);
    g.stroke();
  }
}

const ORDER: Readonly<Partial<Record<Prop['kind'], number>>> = { stump: 0, log: 0, bush: 1, grave: 1, cross: 1, fence: 2, wall: 2, ruin: 2, rock: 3, house: 4, steeple: 7, tree: 5, pine: 6, lamp: 8, firepit: 8 };

/** The dark its woods lay on one chunk of the land. */
export function woods(s: Sheet, list: readonly Prop[]): void {
  for (const p of list) if (p.kind === 'tree' || p.kind === 'pine') pressShade(s.g, s.region.biome.texture, s.X(p.x), s.Y(p.z), 0.8 + p.h * 0.03);
}

/** The signs of what stands about one chunk of the land: the low things first, and what is nearer the foot of the sheet over what is behind it. */
export function props(s: Sheet, list: readonly Prop[]): void {
  const { g, region } = s;
  const ground = region.biome.texture;
  const inOrder = [...list].sort((a, b) => (ORDER[a.kind] ?? 3) - (ORDER[b.kind] ?? 3) || b.z - a.z);
  for (const p of inOrder) {
    const [x, y] = [s.X(p.x), s.Y(p.z)];
    if (isStamp(p.kind)) {
      const size = p.kind === 'tree' ? 0.7 + p.h * 0.055 : p.kind === 'pine' ? 0.66 + p.h * 0.034 : p.kind === 'rock' || p.kind === 'spire' || p.kind === 'cone' || p.kind === 'tower' ? px(p.w) / 6 : 1;
      press(g, p.kind, ground, x, y, p.seed, size);
      continue;
    }
    switch (p.kind) {
      case 'house': house(s, p, ROOF[ground] ?? mix(TILE, [112, 92, 78], (p.seed % 5) / 5)); break;
      case 'steeple': steeple(s, p); break;
      case 'wall': barrier(s, p, false); break;
      case 'fence': barrier(s, p, true); break;
      case 'ruin': ruin(s, p); break;
      case 'pyramid': pyramid(s, p, [128, 134, 156]); break;
      case 'globe': globe(s, p); break;
      case 'monolith': standing(s, p, [98, 88, 112]); break;
      case 'block': standing(s, p, [104, 102, 100]); break;
      case 'altar': standing(s, p, [150, 104, 84]); break;
      case 'obelisk': standing(s, p, [190, 180, 156]); break;
      case 'pillar': standing(s, p, [172, 164, 146]); break;
      default: break; // (an arena's set has its court's ring for a sign)
    }
  }
}
