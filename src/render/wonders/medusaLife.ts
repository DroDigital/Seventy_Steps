/**
 * How the medusae of the Dreamlands go about (2026-12-31; data/wonders.ts MEDUSAE; docs/SKIES.md). The land is laid out in squares, and some are a company's: always the same ones, for a
 * company is made from its square's own number. It goes round its square on a way of its own, each of it to its place in it; and none is carried there: it pulls its hem in, is thrown the
 * way its crown points, glides, slows and sinks, and turns its crown between two pulls to where it would go. So it is never still and never stiff, and never on a rail. It keeps clear
 * of trunks and roofs, of its fellows, and of whoever walks among them; if they stand still a while, one or two come to look. Touched it rings, and the light of that goes on from it to
 * the others. A blow or a shot near by makes it start away; a fight sends them up out of it. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { createRng, type Rng } from '../../core/rng';
import { WORLD } from '../../data/tuning';
import { GREAT_MEDUSA, MEDUSAE } from '../../data/wonders';
import { chunkContent } from '../../world/chunks';
import { worldLayout } from '../../world/placements';
import { inDungeon, surface } from '../../world/terrain';
import { chunkOf, regionAt } from '../../world/worldMap';

export interface Medusa extends V3 {
  vx: number; // m/s
  vy: number;
  vz: number;
  ux: number; // the way its crown points
  uy: number;
  uz: number;
  tx: number; // where what hangs from it has got to: this comes after it
  ty: number;
  tz: number;
  beat: number; // how far into a beat (0..1)
  period: number; // seconds of one
  size: number;
  tint: number;
  chance: number;
  over: number; // metres over the ground it likes to be
  floor: number; // the height of the ground (or the water, or a roof) under it
  place: { a: number; r: number }; // its place in the company
  flare: number; // 0..1: how it has lit up
  lights: number; // seconds until the light of another's ring comes to it (below 0: none is on its way)
  rests: number; // seconds before it can ring again
  starts: number; // seconds it goes on starting away
  looks: boolean; // it has come to look at him
}

interface Trunk { x: number; z: number; r: number; top: number }

export interface Company {
  key: string;
  x: number;
  z: number;
  great: boolean;
  phase: number;
  way: 1 | -1;
  roam: number;
  lap: number;
  near: number;
  rise: number;
  members: Medusa[];
  trunks: Trunk[];
}

/** Who is about, as they see it. */
export interface Seen {
  me: V3; // his feet
  still: number; // seconds he has stood still
  peace: number; // 1: nobody fights here; 0: they do
  other?: V3; // in local co-op, the companion's feet, while they stand
}

/** How far (x, z) is from whoever of the two is the nearer, and where that one stands: what lets nobody come near asks for both. */
export function nearer(seen: Seen, x: number, z: number): { at: V3; off: number } {
  const mine = Math.hypot(x - seen.me.x, z - seen.me.z);
  const theirs = seen.other ? Math.hypot(x - seen.other.x, z - seen.other.z) : Infinity;
  return theirs < mine ? { at: seen.other!, off: theirs } : { at: seen.me, off: mine };
}

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const TAU = Math.PI * 2;
/** How far its hem is drawn in, `x` of the way into a beat (render/deep/score.ts `squeeze`; the shader's `drawn`). */
const ease = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const drawnIn = (x: number): number => ease(0, 0.13, x) * (1 - ease(0.17, 0.72, x)) - 0.16 * ease(0.78, 0.95, x) * (1 - ease(0.95, 1, x));

const floorAt = (x: number, z: number): number => Math.max(surface(x, z), WORLD.seaLevel);

/** What stands about a place that a medusa could drift into: trees, houses, towers, stones. */
function trunksAbout(x: number, z: number, reach: number): Trunk[] {
  const out: Trunk[] = [];
  for (let cx = chunkOf(x - reach); cx <= chunkOf(x + reach); cx++) for (let cz = chunkOf(z - reach); cz <= chunkOf(z + reach); cz++) {
    for (const p of chunkContent(cx, cz).props) {
      if (p.h < 1.8 || p.laid || Math.hypot(p.x - x, p.z - z) > reach) continue;
      out.push({ x: p.x, z: p.z, r: p.kind === 'tree' || p.kind === 'pine' ? Math.max(0.9, p.h * 0.16) : Math.hypot(p.w, p.d) * 0.72, top: p.y + p.h });
    }
  }
  return out;
}

/** The company that keeps to square (i, j), or none. */
export function companyAt(i: number, j: number, great = false): Company | null {
  const def = great ? GREAT_MEDUSA : MEDUSAE;
  const rng = createRng((i + 4096) * 8192 + (j + 4096) + (great ? 0x6d656475 : 0x6a656c6c));
  rng();
  if (rng() >= def.share) return null;
  const [x, z] = [(i + 0.25 + 0.5 * rng()) * def.cell, (j + 0.25 + 0.5 * rng()) * def.cell];
  if (regionAt(x, z)?.id !== MEDUSAE.region) return null;
  if (!great) {
    if (inDungeon(x, z)) return null;
    for (const a of worldLayout().arenas) if (Math.hypot(a.x - x, a.z - z) < a.radius + MEDUSAE.roam + 8) return null; // a horror's court is its own
  }
  const phase = rng() * TAU;
  const count = great ? 1 : Math.round(between(rng, MEDUSAE.count));
  const ruling = Math.floor(rng() * MEDUSAE.tints.length); // most of a company are of one colour
  const members = Array.from({ length: count }, (_, k): Medusa => {
    const t = k === 0 ? 1 : rng();
    const size = great ? between(rng, GREAT_MEDUSA.size) : between(rng, MEDUSAE.size) * (k === 0 ? 1.12 : 1);
    const share = great ? 0.5 : (size - MEDUSAE.size[0]) / (MEDUSAE.size[1] - MEDUSAE.size[0]);
    const place = { a: k * 2.39996 + rng() * 0.8, r: great ? 0 : 1.6 + 2.5 * Math.sqrt(k) + rng() };
    const [px, pz] = [x + Math.sin(phase) * def.roam + Math.sin(place.a) * place.r, z + Math.cos(phase) * def.roam + Math.cos(place.a) * place.r];
    const over = between(rng, def.height) * (great ? 1 : 0.55 + 0.45 * t);
    const floor = floorAt(px, pz);
    const y = floor + Math.max(over, size * 1.6 + 0.6);
    return {
      x: px, y, z: pz, vx: 0, vy: 0, vz: 0, ux: 0, uy: 1, uz: 0, tx: px, ty: y, tz: pz, beat: rng(), period: great ? GREAT_MEDUSA.beat : MEDUSAE.beat[0] + (MEDUSAE.beat[1] - MEDUSAE.beat[0]) * share,
      size, tint: rng() < 0.7 ? ruling : Math.floor(rng() * MEDUSAE.tints.length), chance: rng(), over: Math.max(over, size * 1.6 + 0.6), floor, place, flare: 0, lights: -1, rests: 0, starts: 0, looks: false,
    };
  });
  return { key: `${great ? 'g' : ''}${i},${j}`, x, z, great, phase, way: rng() < 0.5 ? 1 : -1, roam: def.roam, lap: def.lap, near: def.near, rise: def.rise, members, trunks: great ? [] : trunksAbout(x, z, MEDUSAE.roam + 16) };
}

/** The companies whose squares lie within sight of (x, z). */
export function squaresAbout(x: number, z: number, great = false): readonly (readonly [number, number])[] {
  const { cell, near } = great ? GREAT_MEDUSA : MEDUSAE;
  const out: (readonly [number, number])[] = [];
  const reach = near + cell * 0.5;
  for (let i = Math.floor((x - reach) / cell); i <= Math.floor((x + reach) / cell); i++) for (let j = Math.floor((z - reach) / cell); j <= Math.floor((z + reach) / cell); j++) {
    if (Math.hypot((i + 0.5) * cell - x, (j + 0.5) * cell - z) < reach) out.push([i, j]);
  }
  return out;
}

/** What is told of a medusa: it has been touched; the light has come to it from one that was; a great one draws its hem in. */
export type Told = (m: Medusa, what: 'touched' | 'answers' | 'pulls') => void;

/** One moment of a company's life. */
export function drift(c: Company, dt: number, time: number, seen: Seen, told: Told): void {
  const a = c.phase + (c.way * time * TAU) / c.lap;
  const cx = c.x + Math.sin(a) * c.roam * (0.8 + 0.2 * Math.sin(a * 3 + c.phase));
  const cz = c.z + Math.cos(a) * c.roam * (0.8 + 0.2 * Math.cos(a * 2 + c.phase));
  const { me } = seen;
  const waits = seen.still > MEDUSAE.still && seen.peace > 0.9 && !c.great;
  if (waits) { // the two nearest come to look at him
    const near = c.members.filter((m) => Math.hypot(m.x - me.x, m.z - me.z) < 22).sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z));
    for (const m of c.members) m.looks = near.indexOf(m) >= 0 && near.indexOf(m) < 2;
  } else for (const m of c.members) m.looks = false;

  for (const m of c.members) {
    const turn = c.great ? 0 : time * 0.03 * c.way;
    let [gx, gz] = [cx + Math.sin(m.place.a + turn) * m.place.r, cz + Math.cos(m.place.a + turn) * m.place.r];
    let over = m.over + 0.35 * m.size * Math.sin(time * 0.17 + m.chance * 40);
    const by = m.looks ? me : nearer(seen, m.x, m.z).at;
    const [hx, hz] = [m.x - by.x, m.z - by.z];
    const off = Math.hypot(hx, hz) || 1e-3;
    if (m.looks) { // round him, at the height of his face
      const at = Math.atan2(hx, hz) + 0.35 * c.way;
      [gx, gz, over] = [me.x + Math.sin(at) * (MEDUSAE.look + m.size), me.z + Math.cos(at) * (MEDUSAE.look + m.size), 1.7 + 0.6 * m.size];
    }
    if (seen.peace < 1 && !c.great) over += (1 - seen.peace) * 6; // up out of a fight
    let [wx, wz] = [gx - m.x, gz - m.z];
    const far = Math.hypot(wx, wz);
    if (far > 4) [wx, wz] = [(wx / far) * 4, (wz / far) * 4];
    if (!m.looks && off < MEDUSAE.shy + m.size && m.y - m.floor < 5) {
      const k = 6 * (1 - off / (MEDUSAE.shy + m.size));
      [wx, wz] = [wx + (hx / off) * k, wz + (hz / off) * k];
    }
    let push = 0; // what holds it off a trunk or a wall: felt, not only wished
    let [px, pz] = [0, 0];
    for (const t of c.trunks) {
      const [dx, dz] = [m.x - t.x, m.z - t.z];
      const d = Math.hypot(dx, dz) || 1e-3;
      const room = t.r + m.size + 0.9;
      if (d > room || m.y - m.size > t.top + 0.4) continue;
      const k = 1 - d / room;
      [wx, wz, px, pz, push] = [wx + (dx / d) * k * 8, wz + (dz / d) * k * 8, px + (dx / d) * k, pz + (dz / d) * k, push + k];
      if (t.top - m.y < 3) over += 1.2 * k;
    }
    for (const n of c.members) {
      if (n === m) continue;
      const [dx, dy, dz] = [m.x - n.x, m.y - n.y, m.z - n.z];
      const d = Math.hypot(dx, dy, dz) || 1e-3;
      const room = (m.size + n.size) * 1.5;
      if (d < room) [wx, wz] = [wx + (dx / d) * 4 * (1 - d / room), wz + (dz / d) * 4 * (1 - d / room)];
    }
    // where its crown would point: up, and over toward where it would go
    const wish = Math.hypot(wx, wz);
    const lean = Math.min(1.15, wish * 0.42);
    const [ax, az] = wish > 1e-3 ? [(wx / wish) * lean, (wz / wish) * lean] : [0, 0];
    const want = 1 / Math.hypot(ax, 1, az);
    const k = 1 - Math.exp(-dt * MEDUSAE.turn * (m.starts > 0 ? 3 : 1) * (1 + 1.5 * Math.max(0, drawnIn(m.beat))));
    [m.ux, m.uy, m.uz] = [m.ux + (ax * want - m.ux) * k, m.uy + (want - m.uy) * k, m.uz + (az * want - m.uz) * k];
    const l = Math.hypot(m.ux, m.uy, m.uz) || 1;
    [m.ux, m.uy, m.uz] = [m.ux / l, m.uy / l, m.uz / l];
    // the beat, and the throw of it while the hem comes in
    const was = m.beat;
    m.beat = (m.beat + (dt / m.period) * (m.starts > 0 ? 2.6 : 1)) % 1;
    if (c.great && m.beat < was) told(m, 'pulls');
    const thrown = Math.max(0, drawnIn(m.beat) - (m.beat < was ? 0 : drawnIn(was)));
    const higher = Math.min(1, Math.max(-0.75, (m.floor + over - m.y) * 0.55));
    const force = thrown * MEDUSAE.push * (0.5 + m.size) * (1 + higher) * (m.starts > 0 ? 1.5 : 1);
    const slow = Math.exp(-dt * MEDUSAE.drag);
    m.vx = (m.vx + m.ux * force) * slow + px * dt * 1.6;
    m.vy = (m.vy + m.uy * force) * slow - MEDUSAE.sink * dt * (1 - 0.8 * Math.max(0, higher));
    m.vz = (m.vz + m.uz * force) * slow + pz * dt * 1.6;
    [m.x, m.y, m.z] = [m.x + m.vx * dt, m.y + m.vy * dt, m.z + m.vz * dt];
    const floor = floorAt(m.x, m.z);
    m.floor += (floor - m.floor) * (1 - Math.exp(-dt * 1.5));
    if (m.y < floor + m.size * 0.9) m.y += (floor + m.size * 0.9 - m.y) * (1 - Math.exp(-dt * 3));
    // what hangs from it comes after
    const lag = 1 - Math.exp(-dt / (0.9 + 0.5 * m.size));
    [m.tx, m.ty, m.tz] = [m.tx + (m.x - m.tx) * lag, m.ty + (m.y - m.ty) * lag, m.tz + (m.z - m.tz) * lag];
    // its light
    m.flare = Math.max(0, m.flare - dt * (0.35 + 0.5 * m.flare));
    m.rests = Math.max(0, m.rests - dt);
    m.starts = Math.max(0, m.starts - dt);
    if (m.lights >= 0 && (m.lights -= dt) < 0) {
      m.flare = Math.max(m.flare, 0.6);
      told(m, 'answers');
    }
    const reach = Math.hypot(off, m.y - (me.y + 1.3));
    if (m.rests <= 0 && reach < m.size + MEDUSAE.touch) {
      [m.flare, m.rests] = [1, MEDUSAE.rest];
      for (const n of c.members) if (n !== m && n.lights < 0) n.lights = Math.hypot(n.x - m.x, n.y - m.y, n.z - m.z) / MEDUSAE.answer;
      told(m, 'touched');
    }
  }
}

/** A blow, a shot or a thing broken at `at`: those near start away from it. */
export function startMedusae(c: Company, at: V3, reach: number = MEDUSAE.start): void {
  for (const m of c.members) {
    const [dx, dy, dz] = [m.x - at.x, m.y - at.y, m.z - at.z];
    const d = Math.hypot(dx, dy, dz) || 1e-3;
    if (d > reach || c.great) continue;
    const k = 1 - d / reach;
    [m.vx, m.vy, m.vz] = [m.vx + (dx / d) * k * 1.4, m.vy + 0.7 * k, m.vz + (dz / d) * k * 1.4];
    [m.flare, m.starts, m.beat] = [Math.max(m.flare, 0.35 + 0.5 * k), 2.5 + k, m.beat > 0.2 && m.beat < 0.75 ? 0 : m.beat];
  }
}
