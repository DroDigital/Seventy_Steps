/**
 * What climbs and what hangs in a planted realm (2027-01-01; docs/FLORA.md, "Planting a realm"; data/plantings.ts `Climbs`): vines up its pillars, ruins, garden walls, houses and trunks, laid on the very face
 * of each (the thing's own shape is asked where its face is, so that nothing floats before it), a mass of them on one side, high in its middle and low at its ends; and from the boughs, where a twig truly
 * ends, garlands and grey moss. In the one family of its plants: the same leaves, the same light, the same wind. Each chunk's is a mesh or four, made once. Render only.
 * 2027-01-02: what was sculpted bears none. It is a pillar or a rock to whoever walks into it and is not drawn as one: its vines lay on a pillar that nobody saw, a foot out from a fungus, and it was sculpted
 * with what grows and freezes on it.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng, type Rng } from '../../core/rng';
import { PLANTINGS, type Climbs } from '../../data/plantings';
import { isStand } from '../../data/stands';
import { WORLD } from '../../data/tuning';
import { chunkContent } from '../../world/chunks';
import { houseAddons, houseHalf } from '../../world/houseAddons';
import { WINDOW_REACH, windowColumns } from '../../world/houseFront';
import { propDrop } from '../../world/propDrop';
import type { Prop } from '../../world/props';
import { surface } from '../../world/terrain';
import { floorsOf } from '../houseMesh';
import { isMoving } from '../motion';
import { propPieces } from '../propShapes';
import { twigsOf } from '../wonders/twigs';
import { FAMILIES } from './family';
import { geometryOf, thrownOf } from './field';
import { PLANT_CASTER, plantDepth, plantMaterial } from './material';
import { Plot, UNITS } from './stamp';

/** A mesh is as broad as this: its points are whole numbers that reach 32 m from its middle. */
const SIDE = 32;
/** What hangs over a head keeps this far above the ground it hangs over (metres). */
const HEADROOM = 2.05;

/** One stem's way up: points on the face of what it climbs, and the way each faces. */
interface Way { readonly line: readonly V3[]; readonly out: readonly V3[] }

/** The triangles of a prop's own shape, in its own frame, foot at nought. */
function shapeOf(p: Prop, region: string): Float32Array {
  const parts: number[] = [];
  for (const q of propPieces(p, [0.5, 0.5, 0.5], region)) {
    if (!q.geo) continue;
    if (!isMoving(q.geo) && q.mat !== 'foliage') {
      const [pos, index] = [q.geo.getAttribute('position'), q.geo.getIndex()];
      const n = index ? index.count : pos.count;
      if (p.kind !== 'tree' || q.mat === 'bark' || q.mat === 'wood') for (let i = 0; i < n; i++) {
        const k = index ? index.getX(i) : i;
        parts.push(pos.getX(k), pos.getY(k), pos.getZ(k));
      }
    }
    q.geo.dispose();
  }
  return Float32Array.from(parts);
}

/** Where a level ray from `from` along `dir` first meets the shape, and the way its face looks there; or none within `far`. */
function meets(shape: Float32Array, from: V3, dir: V3, far: number): { at: V3; out: V3 } | null {
  let best = far;
  let out: V3 | null = null;
  for (let i = 0; i < shape.length; i += 9) {
    const [ay, by, cy] = [shape[i + 1]!, shape[i + 4]!, shape[i + 7]!];
    if (from.y < Math.min(ay, by, cy) || from.y > Math.max(ay, by, cy)) continue;
    const [ax, az, bx, bz, cx, cz] = [shape[i]!, shape[i + 2]!, shape[i + 3]!, shape[i + 5]!, shape[i + 6]!, shape[i + 8]!];
    const [e1x, e1y, e1z, e2x, e2y, e2z] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
    const [hx, hy, hz] = [-dir.z * e2y, dir.z * e2x - dir.x * e2z, dir.x * e2y];
    const det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-9) continue;
    const [sx, sy, sz] = [from.x - ax, from.y - ay, from.z - az];
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < 0 || u > 1) continue;
    const [qx, qy, qz] = [sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x];
    const w = (dir.x * qx + dir.z * qz) / det;
    if (w < 0 || u + w > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (t <= 0 || t >= best) continue;
    best = t;
    const n = { x: e1y * e2z - e1z * e2y, y: e1z * e2x - e1x * e2z, z: e1x * e2y - e1y * e2x };
    const l = Math.hypot(n.x, n.y, n.z) || 1;
    const s = n.x * dir.x + n.z * dir.z > 0 ? -1 / l : 1 / l;
    out = { x: n.x * s, y: n.y * s, z: n.z * s };
  }
  return out && { at: { x: from.x + dir.x * best, y: from.y, z: from.z + dir.z * best }, out };
}

const STEP = 0.34; // metres from one of a stem's points to the next

/** The stems that climb a thing by its own shape: `across` them from `a`'s way, each as high as the mass is there. */
function* waysUp(shape: Float32Array, p: Prop, tall: number, many: number, r: Rng): Generator<void, Way[]> {
  const round = p.kind === 'pillar' || p.kind === 'tree' || p.kind === 'rock';
  const out: Way[] = [];
  const broad = Math.max(p.w, p.d, 0.2);
  const turn = r() * Math.PI * 2;
  const face = r() < 0.5 ? 1 : -1;
  const middle = (r() - 0.5) * broad;
  for (let k = 0; k < many; k++) {
    const t = many === 1 ? 0 : (k / (many - 1)) * 2 - 1; // (-1..1 across the mass)
    const high = tall * (1 - 0.62 * Math.abs(t) ** 1.5) * (0.82 + 0.36 * r());
    const line: V3[] = [];
    const ways: V3[] = [];
    const wander = (r() - 0.5) * 0.5;
    for (let y = 0.05; y <= high + STEP * 0.5; y += STEP) {
      const drift = wander * (y / Math.max(high, 1));
      let hit;
      if (round) {
        const a = turn + t * (p.kind === 'rock' ? 0.9 : 1.35) + drift;
        const reach = broad * 3 + 1;
        hit = meets(shape, { x: Math.sin(a) * reach, y, z: Math.cos(a) * reach }, { x: -Math.sin(a), y: 0, z: -Math.cos(a) }, reach);
      } else {
        const x = Math.max(-broad * 0.96, Math.min(broad * 0.96, middle + t * broad * 0.8 + drift));
        hit = meets(shape, { x, y, z: face * 3 }, { x: 0, y: 0, z: -face }, 3.2);
      }
      if (!hit) break;
      line.push(hit.at);
      ways.push(hit.out);
    }
    if (line.length > 1) out.push({ line, out: ways });
    yield;
  }
  return out;
}

/** Metres from one to the next of those that go round the whole of a thing. */
const ABOUT = 0.8;

/** Those that go round the whole of a pillar or a stone; and of what is flat, over both its faces and its two ends. */
function waysAbout(shape: Float32Array, p: Prop, tall: number, r: Rng): Way[] {
  const broad = Math.max(p.w, p.d, 0.2);
  const from: { at: V3; to: V3; reach: number }[] = [];
  if (p.kind === 'pillar' || p.kind === 'rock') {
    const [turn, many, reach] = [r() * Math.PI * 2, Math.max(4, Math.round((broad * Math.PI * 2) / ABOUT)), broad * 3 + 1];
    for (let k = 0; k < many; k++) {
      const a = turn + ((k + (r() - 0.5) * 0.3) / many) * Math.PI * 2;
      from.push({ at: { x: Math.sin(a) * reach, y: 0, z: Math.cos(a) * reach }, to: { x: -Math.sin(a), y: 0, z: -Math.cos(a) }, reach });
    }
  } else {
    const many = Math.max(1, Math.round((broad * 1.8) / ABOUT));
    for (const face of [-1, 1]) {
      for (let k = 0; k < many; k++) from.push({ at: { x: (((k + 0.5 + (r() - 0.5) * 0.3) / many) * 2 - 1) * broad * 0.9, y: 0, z: face * 3 }, to: { x: 0, y: 0, z: -face }, reach: 3.2 });
      from.push({ at: { x: face * (broad + 2), y: 0, z: 0 }, to: { x: -face, y: 0, z: 0 }, reach: broad + 2 });
    }
  }
  const out: Way[] = [];
  for (const { at, to, reach } of from) {
    const high = tall * (0.45 + 0.55 * r());
    const [line, ways]: [V3[], V3[]] = [[], []];
    for (let y = 0.05; y <= high + STEP * 0.5; y += STEP) {
      const hit = meets(shape, { ...at, y }, to, reach);
      if (!hit) break;
      line.push(hit.at);
      ways.push(hit.out);
    }
    if (line.length > 1) out.push({ line, out: ways });
  }
  return out;
}

/** Those that climb a house: its two sides and its back, from a corner on, never its front. */
function waysOfHouse(p: Prop, tall: number, r: Rng): Way[] {
  const [hw, hd] = houseHalf(p);
  const wing = houseAddons(p).wing;
  const free = ([-1, 1] as const).filter((s) => s !== wing?.side);
  const out: Way[] = [];
  const side = free[Math.floor(r() * free.length)];
  if (side === undefined) return out;
  const many = 3 + Math.floor(r() * 3);
  for (let k = 0; k < many; k++) {
    const t = k / Math.max(1, many - 1);
    const high = tall * (1 - 0.6 * t) * (0.85 + 0.3 * r());
    const along = -hd + 0.25 + k * 0.52;
    if (along > hd - 0.5) break;
    const [x, n] = [side * hw, { x: side, y: 0, z: 0 }];
    const line: V3[] = [];
    for (let y = 0; y <= Math.min(high, p.h * 0.86); y += STEP * 1.4) line.push({ x, y, z: along + 0.1 * Math.sin(y * 1.7 + k) });
    if (line.length > 1) out.push({ line, out: line.map(() => n) });
  }
  return out;
}

/** How near a stem's middle comes to a window's frame (metres): its own leaves reach on to it. */
const SILL = 0.2;
/** How far before a house's wall it hangs (metres): its quoins and its string course stand 4.5 and 6.5 cm out of it. */
const PROUD = 0.05;
/**
 * Those of a house that is wholly given over to it: a mass on its sides and its back, as high as the eaves at one end and low at the other, closing round the windows and not over them; and its front's
 * two corners.
 */
function waysOverHouse(p: Prop, tall: number, rich: number, r: Rng): Way[] {
  const [hw, hd] = houseHalf(p);
  const wing = houseAddons(p).wing;
  const top = p.style === 'brick' ? p.h + 1.5 : p.h; // (the walls' height, as houseAddons has it)
  const most = Math.min(tall, top * 0.94);
  const sills = floorsOf(top).map((f) => 0.4 + top * f);
  const out: Way[] = [];
  /** One stem, in as many lengths as the windows leave of it. */
  const stem = (at: (y: number) => V3, n: V3, high: number, barred: (y: number) => boolean): void => {
    let line: V3[] = [];
    const end = (): void => {
      if (line.length > 1) out.push({ line, out: line.map(() => n) });
      line = [];
    };
    const steps = Math.max(1, Math.round(high / STEP)); // (each ends at its own height: no steps along the mass's top)
    for (let k = 0; k <= steps; k++) {
      const y = (high * k) / steps;
      if (barred(y)) end();
      else line.push(at(y));
    }
    end();
  };
  const framed = (y: number): boolean => sills.some((s) => y > s - WINDOW_REACH.down - SILL && y < s + WINDOW_REACH.up + SILL);
  /** One face: `half` its half breadth, `columns` the middles of its windows. */
  const face = (half: number, columns: readonly number[], at: (u: number, y: number) => V3, n: V3): void => {
    const own = r() * 9;
    const from = r() < 0.5 ? -1 : 1; // the end it came up at, and is highest
    for (let u = -half + 0.14; u < half - 0.06; u += 0.36 + 0.12 * r()) {
      const near = 0.5 + 0.5 * from * (u / half);
      const high = most * Math.min(1, 0.26 + 0.98 * near ** 1.3 + 0.15 * Math.sin(u * 1.3 + own) + 0.07 * Math.sin(u * 3.1 + own * 2)) * (0.93 + 0.1 * r());
      const shut = columns.some((c) => Math.abs(c - u) < WINDOW_REACH.plain + SILL);
      const lean = (r() - 0.5) * 0.24;
      stem((y) => at(Math.max(-half + 0.1, Math.min(half - 0.1, u + lean * Math.sin(y * 0.9 + own + u))), y), n, high, (y) => shut && framed(y));
    }
  };
  for (const side of [-1, 1] as const) {
    if (wing?.side === side || r() >= rich) continue;
    face(hd, [0], (u, y) => ({ x: side * (hw + PROUD), y, z: u }), { x: side, y: 0, z: 0 });
    for (const d of [0.2, 0.52]) stem((y) => ({ x: side * (hw - d), y, z: hd + PROUD }), { x: 0, y: 0, z: 1 }, most * (0.9 - d) * (0.5 + 0.5 * r()), () => false);
  }
  if (r() < rich) face(hw, windowColumns(hw), (u, y) => ({ x: u, y, z: -hd - PROUD }), { x: 0, y: 0, z: -1 });
  return out;
}

/** Which of a realm's climbers a thing of this kind bears, by `t` (0..1) and their shares; or none. */
function bears(up: Climbs['up'], kind: Prop['kind'], t: number): Climbs['up'][number] | undefined {
  let left = t;
  return up.find((u) => u.on === kind && (left -= u.share) < 0);
}

/** Works out what climbs and hangs in a chunk, and gives its meshes to `done`, one thing of the land at a time. */
export function* climbersJob(cx: number, cz: number, done: (meshes: THREE.Mesh[]) => void): Generator<void, void> {
  const content = chunkContent(cx, cz);
  const region = content.region?.id;
  const climbs = region === undefined ? undefined : PLANTINGS[region]?.climbs;
  const family = region === undefined ? undefined : FAMILIES[region];
  if (!region || !climbs || !family) return;
  const plots = new Map<string, { plot: Plot; x: number; y: number; z: number }>();
  const [x0, z0] = [cx * WORLD.chunk, cz * WORLD.chunk];
  const plotAt = (x: number, z: number): { plot: Plot; x: number; y: number; z: number } => {
    const [i, j] = [Math.min(1, Math.max(0, Math.floor((x - x0) / SIDE))), Math.min(1, Math.max(0, Math.floor((z - z0) / SIDE)))];
    const key = `${i},${j}`;
    let q = plots.get(key);
    if (!q) {
      const [mx, mz] = [x0 + (i + 0.5) * SIDE, z0 + (j + 0.5) * SIDE];
      q = { plot: new Plot(), x: mx, y: surface(mx, mz) + 4, z: mz };
      q.plot.begin(family, 1, q.x, q.y, q.z);
      plots.set(key, q);
    }
    return q;
  };
  for (const p of content.props) {
    if (isStand(p.form)) continue; // (what was sculpted: stands.ts draws it)
    const r = createRng(p.seed * 97 + 31);
    const hung = climbs.up.some((u) => u.on === p.kind) && !p.form?.startsWith('dead');
    const up = hung ? bears(climbs.up, p.kind, r()) : undefined;
    const [sin, cos, foot] = [Math.sin(p.yaw), Math.cos(p.yaw), p.y - propDrop(p)];
    const world = (a: V3): V3 => ({ x: p.x + a.x * cos + a.z * sin, y: foot + a.y, z: p.z - a.x * sin + a.z * cos });
    const turned = (a: V3): V3 => ({ x: a.x * cos + a.z * sin, y: a.y, z: -a.x * sin + a.z * cos });
    if (up) {
      const tall = Math.min(p.h * 0.94, up.tall[0] + (up.tall[1] - up.tall[0]) * r());
      const form = family.forms[up.form];
      if (!form?.drape) throw new Error(`${region}: ${up.form} cannot climb`);
      const ways = p.kind === 'house' ? (up.rich ? waysOverHouse(p, tall, up.rich, r) : waysOfHouse(p, tall, r)) : up.about ? waysAbout(shapeOf(p, region), p, tall, r) : yield* waysUp(shapeOf(p, region), p, tall, p.kind === 'tree' ? 2 + Math.floor(r() * 2) : Math.min(7, 2 + Math.round(Math.max(p.w, p.d) * 2.2)), r);
      for (const w of ways) {
        const q = plotAt(p.x, p.z);
        q.plot.drape(form, w.line.map(world), w.out.map(turned), r);
        yield;
      }
    }
    if (p.kind !== 'tree') continue;
    const kind = climbs.down.find(((t) => (d: Climbs['down'][number]) => (t -= d.share) < 0)(r()));
    if (!kind) continue;
    const tips = twigsOf(p, region, kind.many + 3, 0.7);
    for (const tip of tips) {
      const over = tip.y - surface(tip.x, tip.z) - HEADROOM;
      const long = Math.min(over, kind.long[0] + (kind.long[1] - kind.long[0]) * r() ** 1.4);
      if (long < kind.long[0] * 0.7) continue;
      const q = plotAt(p.x, p.z);
      q.plot.set({ form: kind.form, x: tip.x, y: tip.y + 0.04, z: tip.z, tall: long, yaw: r() * Math.PI * 2, lean: 0, gx: 0, gz: 0, seed: r(), tone: 0.5 }, true);
    }
    yield;
  }
  const meshes: THREE.Mesh[] = [];
  for (const { plot, x, y, z } of plots.values()) {
    const cut = plot.cut();
    if (!cut) continue;
    const geo = geometryOf(cut, SIDE * 0.72 + 2);
    const mesh = new THREE.Mesh(geo, plantMaterial(region, 3));
    const shade = new THREE.Mesh(thrownOf(geo), plantDepth(region, 3));
    shade.layers.set(PLANT_CASTER);
    for (const m of [mesh, shade]) {
      m.position.set(x, y, z);
      m.scale.setScalar(1 / UNITS);
      m.updateMatrix();
      m.matrixAutoUpdate = false;
      m.matrixWorldNeedsUpdate = true;
      meshes.push(m);
    }
    yield;
  }
  done(meshes);
}
