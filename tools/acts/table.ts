/**
 * The light table itself: plays an act on its stage, draws the row of frames, the curves and the film, and prints what was measured. Run by tools/act_sheet.mjs, which
 * says how it is asked; it hands the questions over as one JSON. Development only.
 */

import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import * as THREE from 'three';
import { SIM } from '../../src/data/tuning';
import { Measures, type Row } from './measure';
import type { Places } from './places';
import { draw, eyeAt, Picture, project, type Eye, type Lights, type Rgb } from './raster';
import { curves, lay, savePng, widthOf, write, type Curve } from './sheet';
import { setStage, watch, type Stage } from './stage';
import { PART_COLOURS, Surface, type Piece } from './surface';

export interface Asked {
  id: string;
  places: string;
  base: string; // the tree's public folder
  standing: number;
  from: number;
  to: number;
  frames: number;
  views: string[];
  size: number; // lines a man of 1.8 m is high
  shape: boolean;
  paths: boolean;
  points: boolean;
  parts: boolean;
  whole: boolean;
  measure: boolean;
  out: string | null;
  film: string | null;
  talk?: number;
  voice?: string; // a file of bare samples (tools/act_sheet.mjs `heard`)
  talkFor: number;
  then?: [number, number];
  lines: number;
  me?: [number, number];
  foe?: number;
  told: string[];
  company: boolean;
  far: boolean;
  pose: number | null;
}

const COLOURS = { R: [255, 150, 60], L: [90, 165, 255], head: [235, 235, 235], hips: [120, 215, 120] } as const;
const PAPER: Rgb = [26, 28, 33];
const GREY: Rgb = [150, 150, 150];
const AWAY = 6; // metres: how far off a view is taken from, but the player's

/** Where a view looks from: degrees from before them towards their own left, and metres up. */
const VIEWS: Record<string, [number, number]> = {
  front: [0, 1.45], quarter: [38, 1.6], left: [90, 1.45], 'quarter-back': [142, 1.6], back: [180, 1.45], right: [-90, 1.45], 'quarter-right': [-38, 1.6], 'quarter-back-right': [-142, 1.6], side: [-90, 1.45], top: [0, 9],
};

const asked: Asked = JSON.parse(process.argv[2]!);

/** The bodies' files come from the disk. */
globalThis.fetch = (async (url: string) => {
  const bytes = readFileSync(asked.base + url);
  return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}) as unknown as typeof fetch;

/** Blocks and ground as pieces of one colour. */
function solid(name: string, points: number[], index: number[], colour: Rgb): Piece {
  const n = points.length / 3;
  const at = Float32Array.from(points);
  const normal = new Float32Array(n * 3);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromArray(at, index[t + k]! * 3)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const m = b.sub(a).cross(c.sub(a)).normalize();
    for (let k = 0; k < 3; k++) m.toArray(normal, index[t + k]! * 3);
  }
  const color = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) color.set(colour.map((c) => c / 255), i * 3);
  return { name, mesh: null as unknown as THREE.Mesh, body: false, n, index, uv: new Float32Array(n * 2), color, picture: null, parts: null, at, normal, double: true, glow: 0 };
}

interface Boxed {
  piece: Piece;
  edges: [number, number][];
  middle: THREE.Vector3;
}

function surroundings(stage: Stage): { ground: Piece; blocks: Boxed[] } {
  const [n, half] = [25, 1.8];
  const points: number[] = [];
  const index: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, z] = [(i / (n - 1) - 0.5) * 2 * half, (j / (n - 1) - 0.5) * 2 * half];
      points.push(x, stage.ground(stage.at.x + x, stage.at.z + z) - stage.at.y, z);
      if (i < n - 1 && j < n - 1 && Math.hypot(x + 0.07, z + 0.07) < half) index.push(j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1);
    }
  const blocks = stage.blocks.filter((b) => b.kind !== 'sc_new_wall').map((b): Boxed => { // (his wall: the act has it here by itself, personActs/bareStage.ts)
    const corners: number[] = [];
    const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
    const faces: number[] = [];
    const own: THREE.Vector3[] = [];
    for (let k = 0; k < 8; k++) {
      const [x, y, z] = [((k & 1) - 0.5) * b.w, (k >> 2) * b.h, (((k >> 1) & 1) - 0.5) * b.d];
      own.push(new THREE.Vector3(b.x - stage.at.x + x * c + z * s, b.y - stage.at.y + y, b.z - stage.at.z - x * s + z * c));
    }
    for (const [p, q, r, t] of [[0, 1, 5, 4], [3, 2, 6, 7], [1, 3, 7, 5], [2, 0, 4, 6], [6, 7, 5, 4]] as const) {
      const from = corners.length / 3;
      for (const k of [p, q, r, t]) corners.push(...own[k]!.toArray());
      faces.push(from, from + 1, from + 2, from, from + 2, from + 3);
    }
    const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4]];
    return { piece: solid(b.kind, corners, faces, [70, 64, 58]), edges, middle: own.reduce((m, p) => m.add(p), new THREE.Vector3()).divideScalar(8) };
  });
  return { ground: solid('ground', points, index, [62, 60, 56]), blocks };
}

/** How large a tile a view wants: the game's own picture for those it is taken as the game does. */
const asGame = (name: string): boolean => name === 'player' || name.split(':').length === 6;
const tileOf = (name: string, size: number): [number, number] => (asGame(name) ? [Math.round((640 * size) / 185), Math.round((360 * size) / 185)] : [Math.round(size * 2.4), Math.round(size * 1.42)]);

/** The lens of a view, for a picture of `w` by `h`. `middle`: with them in its middle, whatever the view. */
function viewOf(name: string, stage: Stage, size: number, w: number, h: number, middle = false): Eye {
  const set = (eye: Eye): Eye => {
    if (!middle) return { ...eye, cx: w / 2, cy: h / 2 };
    const [x, y] = project(eye, 0, 0.95, 0);
    return { ...eye, cx: w / 2 - x, cy: h * 0.52 - y };
  };
  if (name === 'player') {
    const e = stage.eye();
    const at = e.at.clone().sub(stage.at as THREE.Vector3);
    return set(eyeAt(at, e.way, (180 / Math.tan((e.fov * Math.PI) / 360)) * (size / 185), 0, 0)); // (at 185 the game's own picture of 360 lines, dot for dot)
  }
  const put = name.split(':').map(Number);
  if (put.length === 6 && put.every(Number.isFinite)) { // (as tools/poi_studio.mjs has it, and its lens)
    const [a, c, up, ta, tc, th] = put as [number, number, number, number, number, number];
    const { x, y, z, yaw } = stage.place;
    const [s, k] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (out: number, left: number): [number, number] => [x + s * out - k * left, z + k * out + s * left];
    const [e, l] = [at(a, c), at(ta, tc)];
    const from = new THREE.Vector3(e[0], stage.ground(e[0], e[1]) + up, e[1]).sub(stage.at as THREE.Vector3);
    const to = new THREE.Vector3(l[0], y + th, l[1]).sub(stage.at as THREE.Vector3);
    return set(eyeAt(from, to.sub(from), (180 / Math.tan((31 * Math.PI) / 180)) * (size / 185), 0, 0));
  }
  const own = name.match(/^(-?\d+(?:\.\d+)?)(?::(-?\d+(?:\.\d+)?))?$/);
  const found = own ? [Number(own[1]), Number(own[2] ?? 1.45)] : VIEWS[name];
  if (!found) throw new Error(`no view ${name}: ${Object.keys(VIEWS).join(', ')}, player, degrees[:metres up], or out:left:up:out:left:up as in poi_studio`);
  const [deg, up] = found as [number, number];
  const yaw = stage.home + (deg * Math.PI) / 180;
  const far = name === 'top' ? 0.01 : AWAY;
  const at = new THREE.Vector3(Math.sin(yaw) * far, up, Math.cos(yaw) * far);
  const to = new THREE.Vector3(0, 0.95, 0);
  const way = to.clone().sub(at);
  return eyeAt(at, way, (size / 1.8) * way.length(), w / 2, h * 0.52);
}

/** What does not move, as a view has it: drawn once for as long as the lens stays where it is. */
interface Behind {
  of: string;
  pic: Picture;
  near: Boxed[]; // what stands between them and the lens
}
const behind = new Map<string, Behind>();

function backdrop(stage: Stage, around: ReturnType<typeof surroundings>, eye: Eye, lights: Lights, w: number, h: number, view: string): Behind {
  const of = [...eye.at.toArray(), ...eye.way.toArray(), eye.focal, eye.cx, eye.cy, w, h].map((x) => x.toFixed(4)).join();
  const before = behind.get(view);
  if (before?.of === of) return before;
  const pic = new Picture(w, h).fill(PAPER);
  draw(pic, eye, around.ground, lights);
  for (let i = -3; i <= 3; i++) // half metres on the ground, to see a foot slide by
    for (const [ax, az, bx, bz] of [[i * 0.5, -1.5, i * 0.5, 1.5], [-1.5, i * 0.5, 1.5, i * 0.5]] as const) {
      const y = (x: number, z: number): number => stage.ground(stage.at.x + x, stage.at.z + z) - stage.at.y;
      const [p, q] = [project(eye, ax, y(ax, az), az), project(eye, bx, y(bx, bz), bz)];
      if (p[2] > 0.3 && q[2] > 0.3) pic.line(p[0], p[1], q[0], q[1], i === 0 ? [88, 86, 80] : [68, 66, 62]);
    }
  const mine = -eye.at.dot(eye.way); // how far off they stand
  const near: Boxed[] = [];
  for (const b of around.blocks) {
    if (project(eye, b.middle.x, b.middle.y, b.middle.z)[2] < mine - 0.15) near.push(b);
    else draw(pic, eye, b.piece, lights);
  }
  const made = { of, pic, near };
  behind.set(view, made);
  return made;
}

/** One picture of the figure as it stands now. */
function photograph(pic: Picture, view: string, stage: Stage, around: ReturnType<typeof surroundings>, pieces: readonly Piece[], company: readonly Piece[], eye: Eye, shape: boolean): void {
  if (shape) {
    pic.fill(GREY);
    for (const p of pieces) draw(pic, eye, p, null, [0, 0, 0]);
    return;
  }
  const from = Math.atan2(eye.at.x, eye.at.z);
  const lamp = (turn: number, far: number, up: number): THREE.Vector3 => new THREE.Vector3(Math.sin(from + turn) * far, up, Math.cos(from + turn) * far);
  const lights: Lights = { // he who looks holds the lantern, a little to one side
    lamps: [{ at: lamp(-0.7, 2.6, 1.3), color: [1.35, 1.1, 0.82] }],
    moon: { from: lamp(2.5, 1, 0.9).normalize(), color: [0.32, 0.4, 0.55] },
    sky: [0.6, 0.63, 0.7],
  };
  const { pic: before, near } = backdrop(stage, around, eye, lights, pic.w, pic.h, view);
  pic.copy(before);
  pic.depth.fill(0); // (what stands behind never hides them)
  for (const p of company) draw(pic, eye, p, lights);
  if (asked.parts) { // the body alone, each part of it in its own colour: where a hand is cut off by a belly, it is in it
    for (const p of pieces) if (p.body) PART_COLOURS.forEach((c, k) => draw(pic, eye, p, null, c, (i) => p.parts![i] === k));
  } else for (const p of pieces) draw(pic, eye, p, lights);
  for (const b of near) // what stands between is drawn as its edges
    for (const [i, j] of b.edges) {
      const at = (k: number): [number, number, number] => project(eye, b.piece.at[k * 3]!, b.piece.at[k * 3 + 1]!, b.piece.at[k * 3 + 2]!);
      const [p, q] = [at(i), at(j)];
      if (p[2] > 0.3 && q[2] > 0.3) pic.line(p[0], p[1], q[0], q[1], [96, 82, 64]);
    }
}

function say(rows: readonly Row[], title: string): void {
  console.log(`\n${title}`);
  const wide = Math.max(...rows.map((r) => r.what.length));
  const mid = Math.max(...rows.map((r) => r.value.length));
  for (const r of rows) console.log(`${r.over ? 'OVER ' : '     '}${r.what.padEnd(wide)}  ${r.value.padStart(mid)}  ${r.limit.padEnd(14)} ${r.where ?? ''}`.trimEnd());
  const over = rows.filter((r) => r.over).length;
  console.log(over ? `${over} over.` : 'nothing over.');
}

async function main(): Promise<void> {
  const kept: Places = JSON.parse(readFileSync(asked.places, 'utf8'));
  const seesPlayer = asked.views.includes('player');
  const stage = await setStage(kept, {
    id: asked.id, standing: asked.standing, talk: asked.talk, talkFor: asked.talkFor, then: asked.then, lines: asked.lines, voice: asked.voice ? new Float32Array(new Uint8Array(readFileSync(asked.voice)).buffer) : undefined, from: asked.me, foe: asked.foe, told: asked.told, company: asked.company, body: seesPlayer,
    off: asked.talk === undefined && seesPlayer ? 1.2 : 14,
  });
  const surface = new Surface(stage.figure, asked.far);
  const others = stage.others.map((f) => new Surface(f));
  const visitor = stage.visitor ? new Surface(stage.visitor) : null;
  const around = surroundings(stage);
  const size = asked.size;
  const h = tileOf('front', size)[1];
  const DT = 1 / SIM.hz;
  const measures = new Measures(stage, surface, Math.max(asked.from, 1.5));
  const times = Array.from({ length: asked.frames }, (_, i) => (asked.frames === 1 ? asked.from : asked.from + ((asked.to - asked.from) * i) / (asked.frames - 1)));
  const tiles = new Map<string, Picture[]>(asked.views.map((v) => [v, []]));

  const all = (): { pieces: Piece[]; company: Piece[]; me: Piece[] } => ({ pieces: surface.place(stage.at), company: others.flatMap((s) => s.place(stage.at)), me: visitor ? visitor.place(stage.at) : [] });
  const mark = (pic: Picture, eye: Eye): void => {
    if (!asked.points) return;
    for (const p of watch.points) {
      const q = stage.figure.root.localToWorld(p.clone()).sub(stage.at as THREE.Vector3);
      const [x, y] = project(eye, q.x, q.y, q.z);
      pic.line(x - 3, y, x + 3, y, [255, 60, 200]);
      pic.line(x, y - 3, x, y + 3, [255, 60, 200]);
    }
  };

  // The film: thirty pictures a second, each dot four.
  const filmViews = asked.views.slice(0, 2);
  const filmW = Math.round(size * 1.7);
  const film = asked.film ? new Picture(filmW * filmViews.length, h) : null;
  const tile = new Picture(film ? filmW : 1, h);
  let pipe: ReturnType<typeof spawn> | null = null;
  if (asked.film) {
    mkdirSync(dirname(asked.film), { recursive: true });
    const by = size <= 200 ? 2 : 1;
    const even = (x: number): number => x * by - ((x * by) % 2);
    pipe = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${film!.w}x${h}`, '-r', '30', '-i', '-', '-vf', `scale=${film!.w * by}:${h * by}:flags=neighbor,crop=${even(film!.w)}:${even(h)}:0:0`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', asked.film], { stdio: ['pipe', 'inherit', 'inherit'] });
  }

  let k = 0; // the next frame of the row
  const last = Math.round(asked.to / DT);
  for (let i = 1; i <= last && (k < times.length || asked.measure || film); i++) {
    stage.step();
    const t = i * DT;
    const filming = film && t >= asked.from && i % 2 === 0;
    const due = k < times.length && t >= times[k]! - DT / 2;
    if (asked.measure || asked.paths) measures.see(t, asked.measure && i % 6 === 0);
    if (!filming && !due) continue;
    const { pieces, company, me } = all();
    if (due) {
      for (const v of asked.views) {
        const pic = new Picture(...tileOf(v, size));
        const eye = viewOf(v, stage, size, pic.w, pic.h);
        photograph(pic, v, stage, around, pieces, v === 'player' ? [...company, ...me] : company, eye, asked.shape);
        mark(pic, eye);
        tiles.get(v)!.push(pic);
      }
      if (asked.pose !== null) sayPose(stage, t);
      k++;
    }
    if (filming) {
      filmViews.forEach((v, j) => {
        const eye = viewOf(v, stage, size, filmW, h, true);
        photograph(tile, v, stage, around, pieces, v === 'player' ? [...company, ...me] : company, eye, asked.shape);
        mark(tile, eye);
        lay(film, j * filmW, 0, tile);
      });
      write(film, 6, 6, `${asked.id} ${t.toFixed(1)}${asked.talk !== undefined && t >= asked.talk && t < asked.talk + asked.talkFor ? ' spoken with' : ''}`, asked.shape ? [40, 40, 40] : [200, 204, 210]);
      if (!pipe!.stdin!.write(Buffer.from(film.rgb))) await new Promise((r) => pipe!.stdin!.once('drain', r));
    }
  }
  if (pipe) {
    pipe.stdin!.end();
    await new Promise((r) => pipe!.on('close', r));
    console.log(`film: ${asked.film}`);
  }

  if (asked.out) {
    sheet(stage, times, tiles, measures);
    console.log(`sheet: ${asked.out}`);
  }
  if (stage.struck.length) console.log(`struck: ${stage.struck.map((s) => `${s.what} ${s.t.toFixed(2)}`).join(', ')}`);
  if (asked.measure) say(measures.table(asked.talk === undefined ? undefined : [asked.talk, asked.talk + asked.talkFor]), `${asked.id}, standing ${asked.standing}, ${Math.max(asked.from, 1.5)} to ${asked.to} s`);
}

/** The angles of every joint, for one who works at them. */
function sayPose(stage: Stage, t: number): void {
  const f = stage.figure;
  const deg = (x: number): string => ((x * 180) / Math.PI).toFixed(0);
  const all = (['body', 'torso', 'head', 'armR', 'elbowR', 'handR', 'armL', 'elbowL', 'handL', 'legR', 'kneeR', 'legL', 'kneeL', 'footR', 'footL'] as const).map((j) => {
    const e = new THREE.Euler().setFromQuaternion(f[j].quaternion, 'YXZ');
    return `${j} ${deg(e.x)}/${deg(e.y)}/${deg(e.z)}`;
  });
  console.log(`${t.toFixed(2)} s  hips ${f.body.position.toArray().map((x) => x.toFixed(3)).join('/')}  ${all.join('  ')}`);
}

/** The row of frames for each view, the paths of the hands drawn over the last picture, and the curves below. */
function sheet(stage: Stage, times: readonly number[], tiles: ReadonlyMap<string, Picture[]>, measures: Measures): void {
  const rows: { name: string; pics: Picture[]; from: number; wide: number; top: number; tall: number }[] = [];
  for (const [name, pics] of tiles) {
    // As narrow as what was drawn allows: the same piece out of every picture.
    const { w, h } = pics[0]!;
    let [a, b, top, end] = [w, 0, h, 0];
    for (const p of pics)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!(p.depth[y * w + x]! > 0)) continue;
          [a, b] = [Math.min(a, x), Math.max(b, x)];
          [top, end] = [Math.min(top, y), Math.max(end, y)];
        }
    if (!asGame(name)) [a, b] = [Math.min(a, w / 2 - asked.size * 0.3), Math.max(b, w / 2 + asked.size * 0.3)];
    a = Math.max(0, Math.floor(a) - 6);
    b = Math.min(w, Math.ceil(b) + 6);
    top = Math.max(0, top - 24);
    if (asked.whole) [a, b, top, end] = [0, w, 0, h];
    rows.push({ name, pics: [...pics], from: a, wide: Math.max(1, b - a), top, tall: Math.max(1, Math.min(h, end + 10) - top) });
  }
  const high = rows.reduce((s, r) => s + r.tall + 2, 0);
  const steps = measures.steps.filter((s) => s.t >= asked.from - 1e-6);
  if (asked.paths)
    for (const r of rows) {
      const last = r.pics[r.pics.length - 1]!;
      const { w, h } = last;
      const pic = new Picture(w, h).copy(last);
      const eye = viewOf(r.name, stage, asked.size, w, h);
      for (const [key, c] of [['handR', COLOURS.R], ['handL', COLOURS.L], ['head', COLOURS.head], ['hips', COLOURS.hips]] as const)
        for (let i = 1; i < steps.length; i++) {
          const [p, q] = [steps[i - 1]!.world[key], steps[i]!.world[key]];
          const [m, n] = [project(eye, p.x, p.y, p.z), project(eye, q.x, q.y, q.z)];
          pic.line(m[0], m[1], n[0], n[1], c);
        }
      r.pics.push(pic);
    }
  const col = Math.max(...rows.map((r) => r.wide), 44);
  const n = asked.frames + (asked.paths ? 1 : 0);
  const lines = asked.paths ? 1 : Math.ceil(n / Math.max(1, Math.floor(2200 / col))); // (what does not fit goes on in a second line; the curves want one)
  const cols = Math.ceil(n / lines);
  const [left, head, foot] = [asked.paths ? 30 : 0, 20, asked.paths ? 300 : 0];
  const all = new Picture(Math.max(left + cols * col, 420), head + lines * high + foot).fill([16, 17, 20]);
  write(all, 6, 5, `${asked.id} ${asked.standing}  ${asked.from}-${asked.to} s  ${asked.views.join(' ')}`, [200, 204, 210]);
  for (let line = 0; line < lines; line++)
    rows.forEach((r, j) => {
      const y = head + line * high + rows.slice(0, j).reduce((s, q) => s + q.tall + 2, 0);
      for (let c = 0; c < cols; c++) {
        const i = line * cols + c;
        const p = r.pics[i];
        if (!p) continue;
        const x = left + c * col + ((col - r.wide) >> 1);
        lay(all, x, y, p, r.from, r.wide, r.top, r.tall);
        const text = i < asked.frames ? times[i]!.toFixed(asked.to - asked.from < 3 ? 2 : 1) : 'paths';
        const ink: Rgb = asked.shape ? [40, 40, 40] : [170, 174, 180];
        write(all, x + 4, y + 4, text, ink, 1 + (widthOf(text) < r.wide - 8 ? 1 : 0));
        if (c === 0) write(all, x + 4, y + 18, r.name, ink, 1);
      }
    });
  if (asked.paths && steps.length > 2) {
    const t0 = steps[0]!.t;
    const span = Math.max(1e-6, asked.to - asked.from);
    const x = (t: number): number => left + col / 2 + ((t - asked.from) / span) * (asked.frames - 1) * col;
    const at = steps.map((s) => Math.max(t0, s.t));
    const y = head + high + 6;
    const smooth = (a: number[]): Float32Array => Float32Array.from(a, (_, i) => {
      const some = a.slice(Math.max(0, i - 2), i + 3);
      return some.reduce((s, v) => s + v, 0) / some.length;
    });
    const height = (key: 'handR' | 'handL' | 'head' | 'hips', c: Rgb): Curve => ({ c, of: Float32Array.from(steps, (s) => s.world[key].y) });
    const pace = (key: 'handR' | 'handL' | 'head' | 'hips', c: Rgb): Curve => ({ c, of: smooth(steps.map((s, i) => (i ? s.world[key].distanceTo(steps[i - 1]!.world[key]) * SIM.hz : 0))) });
    curves(all, y, 130, at, x, [height('hips', COLOURS.hips), height('head', COLOURS.head), height('handL', COLOURS.L), height('handR', COLOURS.R)], 'height: right hand orange, left blue, head white, hips green', times, '');
    curves(all, y + 146, 130, at, x, [pace('hips', COLOURS.hips), pace('head', COLOURS.head), pace('handL', COLOURS.L), pace('handR', COLOURS.R)], 'pace, metres a second', times, '');
  }
  mkdirSync(dirname(asked.out!), { recursive: true });
  savePng(asked.out!, all);
}

main().catch((e: Error) => {
  if (e.message === 'STALE') process.exit(75); // (somebody has been set to stand elsewhere since the land was measured: the caller measures it anew)
  console.error(e.stack ?? e.message);
  process.exit(1);
});
