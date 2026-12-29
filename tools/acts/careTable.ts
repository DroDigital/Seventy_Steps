/**
 * The light table for what goes on between two or three bodies (tools/care_sheet.mjs): the scenes of the people in the investigator's care (tools/acts/careScenes.ts), played by the
 * game's own code: systems/careBeat.ts tells the bodies what is so, render/actorViews.ts and render/careActs/ pose them, sixty steps a second; only the ground is a floor, and whoever
 * decides what happens is the scene's script. Draws a row of frames for each view, a film, and measures each body as tools/acts/measure.ts does. Development only.
 */

import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import * as THREE from 'three';
import type { Entity } from '../../src/core/ecs';
import { CAMERA_MODES } from '../../src/data/cameraModes';
import { SIM } from '../../src/data/tuning';
import { createActorViews } from '../../src/render/actorViews';
import { loadFigureModels } from '../../src/render/figureModels';
import type { Figure } from '../../src/render/figures';
import { bodyOf } from '../../src/render/npcFigures';
import { worldUniforms } from '../../src/render/worldMaterial';
import { boomDir, createCameraRig, stepCamera } from '../../src/systems/camera';
import { createGame } from '../../src/systems/game';
import { createOverworld } from '../../src/systems/overworld';
import { SCENES, type CareStage, type Solid } from './careScenes';
import { Beasts } from './careBeasts';
import { Measures } from './measure';
import { draw, eyeAt, Picture, project, type Eye, type Lights, type Rgb } from './raster';
import { lay, savePng, write } from './sheet';
import type { Stage } from './stage';
import { PART_COLOURS, Surface, type Piece } from './surface';

interface Asked {
  scene: string;
  base: string;
  from: number;
  to: number;
  frames: number;
  views: string[];
  w: number;
  h: number;
  across: number; // frames in one row of the sheet
  zoom: number;
  out: string | null;
  film: string | null;
  measure: string[]; // whose
  parts: boolean;
  dark: boolean; // lit as the lantern lights it, and not to be read
  pose: string | null;
  low: boolean;
  weapon: string;
}
const asked: Asked = JSON.parse(process.argv[2]!);

globalThis.fetch = (async (url: string) => {
  const bytes = readFileSync(asked.base + url);
  return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}) as unknown as typeof fetch;

const DT = 1 / SIM.hz;

function solid(points: number[], index: number[], colour: Rgb): Piece {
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
  return { name: 'solid', mesh: null as unknown as THREE.Mesh, body: false, n, index, uv: new Float32Array(n * 2), color, picture: null, parts: null, at, normal, double: true, glow: 0 };
}

/** A geometry of the scene's (a bollard, a wall, planks), as a piece. */
function pieceOf(s: Solid): Piece {
  const g = s.geometry.index ? s.geometry.toNonIndexed() : s.geometry;
  const p = g.getAttribute('position');
  return solid([...(p.array as Float32Array)], Array.from({ length: p.count }, (_, i) => i), s.colour);
}

async function main(): Promise<void> {
  const make = SCENES[asked.scene];
  if (!make) throw new Error(`no scene ${asked.scene}: ${Object.keys(SCENES).join(', ')}`);
  const scene = make();
  const g = createGame({ bare: true });
  const c = g.ecs.c;
  for (const [e] of [...c.transform]) if (e !== g.player.id) g.ecs.despawn(e);
  const ground = scene.ground ?? (() => 0);
  g.world = { ...g.world, colliders: [], near: () => [], off: new Set(), ground } as unknown as typeof g.world;
  g.overworld = createOverworld('hub_quad');
  g.player.weapon = asked.weapon as typeof g.player.weapon;
  const ids: Record<string, Entity> = { me: g.player.id };
  const place = (e: Entity, [x, z, yaw]: readonly [number, number, number], first = false): void => {
    const tr = c.transform.get(e)!;
    const pos = { x, y: ground(x, z), z };
    [tr.prev, tr.prevYaw] = first ? [{ ...pos }, yaw] : [{ ...tr.pos }, tr.yaw];
    [tr.pos, tr.yaw] = [pos, yaw];
  };
  const beasts = new Beasts();
  for (const [name, who] of Object.entries(scene.cast)) {
    if (name === 'me') {
      place(g.player.id, who.at, true);
      continue;
    }
    const e = g.ecs.spawn();
    ids[name] = e;
    c.transform.set(e, { pos: { x: 0, y: 0, z: 0 }, prev: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0 });
    place(e, who.at, true);
    if (who.beast) await beasts.add(name, who.beast, asked.base);
    else {
      c.body.set(e, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
      c.model.set(e, `npc:${who.is}`);
    }
  }
  if (!scene.cast.me) c.model.delete(g.player.id);
  const theirs = ids[scene.care];
  g.care = { id: scene.care, e: theirs, halt: 0, doing: 'sits', asleep: false, trouble: 0, minute: null, spent: 0, hand: 0, falls: 0, how: 'near', turned: 0, said: new Set() } as unknown as typeof g.care;
  const bodies = new Set([...c.model.values()].filter((m) => m.startsWith('npc:')).map((m) => bodyOf(m.slice(4))));
  if (scene.cast.me) bodies.add('investigator');
  await loadFigureModels([...bodies].filter((id) => __FIGURE_ASSETS__.includes(id)));
  const views = createActorViews(new THREE.Scene(), g);
  const rig = createCameraRig(c.transform.get(g.player.id)!.yaw);
  const stage: CareStage = { g, ids, t: 0, dt: DT, place: (name, at) => place(ids[name]!, at), of: (name) => c.transform.get(ids[name]!)!, play: (name, clip, at) => beasts.play(name, clip, at) };
  const step = (i: number): void => {
    stage.t = i * DT;
    g.frame++;
    for (const id of Object.values(ids)) { // (whoever is not moved by the script stands)
      const tr = c.transform.get(id)!;
      [tr.prev, tr.prevYaw] = [{ ...tr.pos }, tr.yaw];
    }
    scene.script(stage);
    const me = c.transform.get(g.player.id)!;
    stepCamera(rig, { lookX: 0, lookY: scene.pitch ?? 0, pivot: { x: me.pos.x, y: me.pos.y + CAMERA_MODES[rig.mode].pivotHeight, z: me.pos.z }, focus: null, behind: me.yaw }, g.world, DT);
    worldUniforms.uTime.value = stage.t;
    views.update(1, stage.t);
    for (const name of beasts.names) beasts.pose(name, c.transform.get(ids[name]!)!, stage.t);
  };
  views.update(1, 0);
  const figures = new Map<string, Figure>();
  const find = (): void => {
    for (const [id, f] of views.figures()) for (const [name, e] of Object.entries(ids)) if (e === id) figures.set(name, f);
  };
  find();
  const surfaces = new Map<string, Surface>();
  const surfaceOf = (name: string): Surface => surfaces.get(name) ?? surfaces.set(name, new Surface(figures.get(name)!)).get(name)!;
  if (asked.pose) {
    const f = figures.get(asked.pose)!;
    console.log(asked.pose, { scale: f.root.scale.toArray(), hip: f.hip, thigh: f.thigh, shin: f.shin, ankle: f.ankle, torso: f.torso.position.toArray(), head: f.head.position.toArray(), arm: f.armL.position.toArray(), elbow: f.elbowL.position.y, hand: f.handL.position.y, leg: f.legL.position.toArray(), hands: Object.keys(f.skin?.hands ?? {}) });
  }

  const origin = scene.origin ?? { x: 0, y: 0, z: 0 };
  const zero = new THREE.Vector3(origin.x, origin.y, origin.z);
  const floor: Piece[] = [];
  {
    const [half, n] = [5, 40];
    const pts: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const [x, z] = [origin.x + (i / n - 0.5) * 2 * half, origin.z + (j / n - 0.5) * 2 * half];
      pts.push(x - origin.x, ground(x, z) - origin.y, z - origin.z);
      if (i < n && j < n) idx.push(j * (n + 1) + i, (j + 1) * (n + 1) + i, j * (n + 1) + i + 1, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1);
    }
    floor.push(solid(pts, idx, [62, 60, 56]));
  }
  for (const s of scene.solids ?? []) {
    const p = pieceOf(s);
    for (let i = 0; i < p.n; i++) [p.at[i * 3], p.at[i * 3 + 1], p.at[i * 3 + 2]] = [p.at[i * 3]! - origin.x, p.at[i * 3 + 1]! - origin.y, p.at[i * 3 + 2]! - origin.z];
    floor.push(p);
  }

  /** A view: `player`, the game's own camera; or degrees:up:off[:x:y:z], round a point (the scene's own if none is said). */
  const eyeOf = (view: string, w: number, h: number): Eye => {
    if (view === 'player') {
      const d = boomDir(rig.yaw, rig.pitch);
      return eyeAt(new THREE.Vector3(rig.pos.x, rig.pos.y, rig.pos.z).sub(zero), new THREE.Vector3(-d.x, -d.y, -d.z), (h / 2 / Math.tan((rig.fov * Math.PI) / 360)) * asked.zoom, w / 2, h / 2);
    }
    const [deg, up, off, x, y, z] = view.split(':').map(Number) as number[];
    const who = scene.middle ?? scene.care;
    const tr = c.transform.get(ids[who]!)!.pos;
    const to = x === undefined || Number.isNaN(x) ? (scene.follows ? new THREE.Vector3(tr.x, tr.y + (scene.look?.[1] ?? 0.6), tr.z).sub(zero) : new THREE.Vector3(...(scene.look ?? [0, 0.6, 0]))) : new THREE.Vector3(x, y, z);
    const a = (deg! * Math.PI) / 180;
    const far = off ?? 4;
    const at = new THREE.Vector3(Math.sin(a) * far, up ?? 1.5, Math.cos(a) * far).add(to).setY(up ?? 1.5);
    return eyeAt(at, to.clone().sub(at), (h / 2 / Math.tan((44 * Math.PI) / 360)) * asked.zoom, w / 2, h / 2);
  };
  const photograph = (view: string, w: number, h: number): Picture => {
    const pic = new Picture(w, h).fill(asked.dark ? [9, 10, 14] : [26, 28, 33]);
    const eye = eyeOf(view, w, h);
    const from = Math.atan2(eye.at.x, eye.at.z);
    const flame = views.flame?.clone().sub(zero);
    const lights: Lights = asked.dark
      ? { lamps: flame ? [{ at: flame, color: [1.9, 1.35, 0.8] }] : [], moon: { from: new THREE.Vector3(0.5, 0.7, -0.5).normalize(), color: [0.16, 0.2, 0.3] }, sky: [0.12, 0.14, 0.2] }
      : { lamps: [{ at: new THREE.Vector3(Math.sin(from - 0.7) * 2.6, 1.5, Math.cos(from - 0.7) * 2.6), color: [1.3, 1.05, 0.8] }], moon: { from: new THREE.Vector3(Math.sin(from + 2.5), 0.9, Math.cos(from + 2.5)).normalize(), color: [0.32, 0.4, 0.55] }, sky: [0.6, 0.63, 0.7] };
    for (const p of floor) draw(pic, eye, p, lights);
    for (let i = -8; i <= 8; i++)
      for (const [ax, az, bx, bz] of [[i * 0.5, -4, i * 0.5, 4], [-4, i * 0.5, 4, i * 0.5]] as const) {
        if (asked.dark) break;
        for (let k = 0; k < 16; k++) { // (laid on the ground a piece at a time, and hidden by what stands on it)
          const at = (u: number): [number, number, number] => {
            const [x, z] = [ax + (bx - ax) * u, az + (bz - az) * u];
            return [x, ground(x + origin.x, z + origin.z) - origin.y + 0.004, z];
          };
          const [p, q2] = [project(eye, ...at(k / 16)), project(eye, ...at((k + 1) / 16))];
          if (p[2] > 0.3 && q2[2] > 0.3) pic.line(p[0], p[1], q2[0], q2[1], [74, 72, 67]);
        }
      }
    for (const name of figures.keys()) {
      for (const p of surfaceOf(name).place(zero)) {
        if (asked.parts && p.body) PART_COLOURS.forEach((col, k) => draw(pic, eye, p, null, col, (i) => p.parts![i] === k));
        else draw(pic, eye, p, lights);
      }
    }
    for (const p of beasts.pieces(zero)) draw(pic, eye, p, lights);
    for (const p of beasts.caps((name) => c.transform.get(ids[name]!)!, zero)) draw(pic, eye, p, lights);
    return pic;
  };

  const measures = new Map<string, Measures>();
  for (const name of asked.measure) {
    const f = figures.get(name)!;
    const at = c.transform.get(ids[name]!)!.pos;
    measures.set(name, new Measures({ figure: f, at: { ...at, y: ground(at.x, at.z) }, ground, struck: [], home: 0, time: 0 } as unknown as Stage, surfaceOf(name), Math.max(asked.from, 0.2)));
  }
  const times = Array.from({ length: asked.frames }, (_, i) => (asked.frames === 1 ? asked.from : asked.from + ((asked.to - asked.from) * i) / (asked.frames - 1)));
  const tiles = new Map<string, Picture[]>(asked.views.map((v) => [v, []]));
  const even = (x: number): number => x - (x % 2);
  const [fw, fh] = [even(asked.w), even(asked.h)];
  let pipe: ReturnType<typeof spawn> | null = null;
  if (asked.film) {
    mkdirSync(dirname(asked.film), { recursive: true });
    const code = asked.film.endsWith('.webm') ? ['-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-cpu-used', '5'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18'];
    pipe = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${fw * asked.views.length}x${fh}`, '-r', '30', '-i', '-', ...code, '-pix_fmt', 'yuv420p', asked.film], { stdio: ['pipe', 'inherit', 'inherit'] });
  }
  const lows: string[] = [];
  let k = 0;
  const last = Math.round(asked.to / DT);
  for (let i = 1; i <= last; i++) {
    step(i);
    const t = i * DT;
    if (i === 1) find();
    for (const m of measures.values()) m.see(t, i % 6 === 0);
    const due = k < times.length && t >= times[k]! - DT / 2;
    if (due) {
      for (const v of asked.views) {
        const pic = photograph(v, asked.w, asked.h);
        write(pic, 4, 4, t.toFixed(2), [200, 204, 210]);
        tiles.get(v)!.push(pic);
      }
      if (asked.low) for (const name of figures.keys()) lows.push(lowest(t, name, surfaceOf(name), zero));
      k++;
    }
    if (pipe && t >= asked.from && i % 2 === 0) {
      const row = new Picture(fw * asked.views.length, fh);
      asked.views.forEach((v, j) => lay(row, j * fw, 0, photograph(v, fw, fh)));
      if (!pipe.stdin!.write(Buffer.from(row.rgb))) await new Promise((r) => pipe!.stdin!.once('drain', r));
    }
  }
  if (pipe) {
    pipe.stdin!.end();
    await new Promise((r) => pipe!.on('close', r));
    console.log(`film: ${asked.film}`);
  }
  if (asked.out && times.length) {
    const rows = Math.ceil(times.length / asked.across);
    const wide = Math.min(asked.across, times.length);
    const pic = new Picture(wide * (asked.w + 2), rows * asked.views.length * (asked.h + 2)).fill([0, 0, 0]);
    asked.views.forEach((v, j) => tiles.get(v)!.forEach((p, i) => lay(pic, (i % asked.across) * (asked.w + 2), (Math.floor(i / asked.across) * asked.views.length + j) * (asked.h + 2), p)));
    mkdirSync(dirname(asked.out), { recursive: true });
    savePng(asked.out, pic);
    console.log(`sheet: ${asked.out} ${pic.w}x${pic.h}`);
  }
  for (const l of lows) console.log(l);
  for (const [name, m] of measures) {
    console.log(`\n${name}, ${asked.scene}, ${asked.from} to ${asked.to} s`);
    for (const r of m.table(undefined)) console.log(`${r.over ? 'OVER ' : '     '}${r.what.padEnd(46)} ${r.value.padStart(14)}  ${r.limit.padEnd(14)} ${r.where ?? ''}`.trimEnd());
  }
}

/** How low each part of a body lies: what is through the floor, and what floats over it. */
function lowest(t: number, name: string, s: Surface, zero: THREE.Vector3): string {
  const names = ['trunk', 'head', 'legs', 'foreR', 'foreL', 'handR', 'handL', 'cloth', 'upper'];
  const low = names.map(() => Infinity);
  for (const p of s.place(zero)) if (p.body) for (let i = 0; i < p.n; i++) low[p.parts![i]!] = Math.min(low[p.parts![i]!]!, p.at[i * 3 + 1]!);
  return `${t.toFixed(2)} ${name} ${names.map((n, i) => `${n} ${(low[i]! * 100).toFixed(1)}`).join('  ')}`;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
