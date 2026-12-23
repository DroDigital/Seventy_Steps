/**
 * A dungeon as it is seen from outside (playtest round 13: every dungeon was a maze of bare walls
 * standing open in a field). Its kit (data/kits.ts) chooses: a mound heaps rock and earth over its
 * roofs and against its outer walls (steep, so feet stop at the band dungeonParts.ts sets), leaving
 * only its mouth; a building raises a pitched roof over each of its rooms at ground level or above;
 * ruins stand bare. Inside, a roof of beams hangs dark timbers under the boards. Pure geometry.
 * 2026-11-29: a mound is a barrow grown over with its realm's ground (shellBarrow.ts), a building a house of its town
 * (shellHouse.ts, shellFacade.ts, data/dungeonShells.ts).
 */

import * as THREE from 'three';
import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { BARROW_CROWNS, houseShell } from '../data/dungeonShells';
import { roomKitId, type DungeonKit } from '../data/kits';
import { getRegion } from '../data/regions';
import { DUNGEON } from '../data/tuning';
import { floorRange, kitOfRoom, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';
import { MOUND_BAND, MOUND_FOOT, type BoxPart, type Part } from '../world/dungeonParts';
import { bankEnds, grounded, heaped, outerFace, sweeps, type BankEnd } from '../world/moundBanks';
import { DIRS } from '../world/worldMap';
import { box, tileUv, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { crownStones, portal, turfOf } from './shellBarrow';
import { dressDoor, dressWall } from './shellFacade';
import { houseRoom } from './shellHouse';
import { weather } from './shellRoofs';
import type { Group } from './siteMeshes';

export interface ShellPiece {
  texture: Group;
  geo: THREE.BufferGeometry;
}

const DARK_WOOD: Rgb = [0.42, 0.36, 0.3];
const top = (r: RoomLayout): number => floorRange(r)[1] + DUNGEON.height;

/** Rough earth: a small offset that is the same wherever two pieces meet. */
const lumpAt = (x: number, z: number, seed: number): number => fbm(x * 0.21, z * 0.21, seed, 2) - 0.5;

/** A room's barrow's own swell: how high its crown rises (some low, some heaped high) and where its hump leans (2026-11-29: every heap was one dome). */
function swellOf(r: RoomLayout, seed: number): { up: number; lean: [number, number] } {
  const h = (k: number): number => hash2(seed + r.i * 13, r.j * 7 + k, 83);
  return { up: (1.5 + r.half * 0.1) * (0.55 + 1.1 * h(0)), lean: [(h(1) - 0.5) * 0.5, (h(2) - 0.5) * 0.5] };
}

/** The height of a room's barrow over its walls' top at (x, z) of its own frame (0 at its middle); `rim` its brim's level. */
export function capHeight(r: RoomLayout, x: number, z: number, seed: number): number {
  const w = 2 * r.half + DUNGEON.wall;
  const { up, lean } = swellOf(r, seed);
  const edge = Math.max(Math.abs(x), Math.abs(z)) / (w / 2); // 0 in the middle, 1 at the rim
  const hump = Math.max(0, 1 - Math.hypot(x / (w / 2) - lean[0], z / (w / 2) - lean[1]) * 0.9);
  const lump = fbm((r.x + x) * 0.07, (r.z + z) * 0.07, seed, 3);
  return RIM + (1 - edge * edge) * (up * (0.55 + 0.6 * hump) + lump * 2.2) + lumpAt(r.x + x, r.z + z, seed) * (1 - edge ** 4); // level with the banks' brim at its rim (round 19: it stood up to half a metre off it)
}

/** A lumpy cap of earth over a room's roof, higher in the middle, meeting the heaped sides at the walls. */
function cap(r: RoomLayout, c: Rgb, seed: number): THREE.BufferGeometry {
  const w = 2 * r.half + DUNGEON.wall;
  const n = Math.max(4, Math.round(w / 2.5));
  const g = new THREE.PlaneGeometry(w, w, n, n).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, capHeight(r, p.getX(i), p.getZ(i), seed));
  g.computeVertexNormals();
  return weather(tint(tileUv(g.translate(r.x, top(r), r.z), w, w, TURF_M), c), 0.3, 41);
}

const RIM = 0.9; // the heap's brim above the roof
const TURF_M = 2; // metres to a unit of the turf's UVs, as the land's (terrainMesh.ts TILE; 2026-12-23: it was twice as coarse as the ground it grows out of)
const ROCK_M = 4; // and of the bare stone's

/** A bank's cross-section, out from the wall's face and up: from the middle of the wall's thickness, where the heap over the room ends, across the brim to the face (round 45: it began at the face, and a slit half a wall wide ran along every ridge, the wall's top showing in dashes), then down to the ground beyond the band. */
function profileOf(base: number, height: number): [number, number][] {
  const rise = height - base;
  return [[-DUNGEON.wall / 2, height + RIM], [0, height + RIM], [MOUND_BAND * 0.5, base + rise * 0.72], [MOUND_BAND, base + rise * 0.42], [MOUND_FOOT, base + 0.2], [MOUND_FOOT + 1, base - 0.4]];
}

/** A bank's point `o` metres out from (x, z) along the unit (dx, dz), at height y, roughened by the earth's lumps (its brim and its foot stay put). */
function bankPoint(x: number, z: number, [dx, dz]: readonly [number, number], o: number, y: number, seed: number): number[] {
  const [px, pz] = [x + dx * o, z + dz * o];
  const j = o > 0.1 && o < MOUND_BAND + 2 ? lumpAt(px, pz, seed) : 0;
  return [px + dx * j * 0.8, y + j * 1.2, pz + dz * j * 0.8];
}

/** A quad's two faces: seen from outside whichever way it runs. */
const quad = (pos: number[], q: readonly number[][]): void => {
  for (const i of [0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 2, 3]) pos.push(...q[i]);
};

/** What a bank's bands are laid into: its corners, and where on the texture each lies, in metres. */
interface Sheet { pos: number[]; uv: number[] }
const lay = (s: Sheet, q: readonly number[][], uv: readonly number[][]): void => {
  quad(s.pos, q);
  quad(s.uv, uv);
};
const SWEEP = 2.5; // the radius a corner's sweep is measured round at, for its texture

const CORNER_STEPS = 4; // a corner's sweep, in quarter-right-angle steps
const GRASSED: readonly number[] = [0, 3, 4]; // the bands of a bank's section that are turf: its brim (level with the crown's), its lower slope and its foot

/**
 * Earth and rock heaped against an outer wall: straight along it, swept round a corner the dungeon
 * ends at (the other wall's bank sweeps none there), and closed where it stops at a doorway or meets
 * the next wall's bank at the cells' edge (round 19: it ran two metres straight on past every end, so
 * at a corner two banks crossed in the air like a tent's flaps, and along a row of rooms each lay
 * over the next).
 */
function skirt(p: BoxPart, ends: readonly [BankEnd, BankEnd], base: number, height: number, c: Rgb, turf: Rgb, seed: number): { rock: THREE.BufferGeometry; turf: THREE.BufferGeometry } {
  const n = DIRS[p.outer!];
  const alongX = n.z !== 0;
  const face = outerFace(p);
  const out: [number, number] = [n.x, n.z];
  const profile = profileOf(base, height);
  // a joined end meets the next wall's bank at the cell's edge, exactly (the earth is the same wherever two pieces meet): cut by half a wall
  // each side would leave one wall's width open at the seam, through which the wall's outside showed (round 46)
  const cut = (e: BankEnd): number => (e === 'neighbour' ? DUNGEON.wall / 2 : 0);
  const [a0, a1] = alongX ? [p.min.x + cut(ends[0]), p.max.x - cut(ends[1])] : [p.min.z + cut(ends[0]), p.max.z - cut(ends[1])];
  const onFace = (a: number): [number, number] => (alongX ? [a, face] : [face, a]);
  const rockSheet: Sheet = { pos: [], uv: [] };
  const turfSheet: Sheet = { pos: [], uv: [] };
  const into = (k: number): Sheet => (GRASSED.includes(k) ? turfSheet : rockSheet); // (2026-11-29: grown over at its brim and its foot, its stone bare where it is steep)
  // 2026-12-23: the texture runs down the bank by the ground it covers (it ran by height alone, so the brim and the foot, near level, were drawn out into stripes)
  const down = [0];
  for (let k = 1; k < profile.length; k++) down.push(down[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]));
  /** One stretch of the bank, from (x0, z0) facing `u` to (x1, z1) facing `v`; `s0` and `s1`: how far along it each lies. */
  const band = (x0: number, z0: number, u: readonly [number, number], s0: number, x1: number, z1: number, v: readonly [number, number], s1: number): void => {
    for (let k = 0; k < profile.length - 1; k++) {
      const [[o0, y0], [o1, y1]] = [profile[k], profile[k + 1]];
      lay(into(k), [bankPoint(x0, z0, u, o0, y0, seed), bankPoint(x1, z1, v, o0, y0, seed), bankPoint(x1, z1, v, o1, y1, seed), bankPoint(x0, z0, u, o1, y1, seed)], [[s0, down[k]], [s1, down[k]], [s1, down[k + 1]], [s0, down[k + 1]]]);
    }
  };
  const steps = Math.max(1, Math.round((a1 - a0) / 2));
  const alongAt = (s: number): number => a0 + ((a1 - a0) * s) / steps;
  for (let s = 0; s < steps; s++) band(...onFace(alongAt(s)), out, alongAt(s), ...onFace(alongAt(s + 1)), out, alongAt(s + 1));
  for (const [e, a, sign, end] of [[ends[0], a0, -1, 0], [ends[1], a1, 1, 1]] as const) {
    const [cx, cz] = onFace(a);
    const [tx, tz] = alongX ? [sign, 0] : [0, sign]; // on, past the end
    if (e === 'corner') {
      if (!sweeps(p, end)) continue; // the corner's other wall sweeps it
      const turn = (i: number): [number, number] => {
        const t = (i / CORNER_STEPS) * (Math.PI / 2);
        return [n.x * Math.cos(t) + tx * Math.sin(t), n.z * Math.cos(t) + tz * Math.sin(t)];
      };
      const round = (i: number): number => a + sign * (i / CORNER_STEPS) * (Math.PI / 2) * SWEEP;
      for (let i = 0; i < CORNER_STEPS; i++) band(cx, cz, turn(i), round(i), cx, cz, turn(i + 1), round(i + 1));
      continue;
    }
    for (let k = 0; k < profile.length - 1; k++) {
      const [[o0, y0], [o1, y1]] = [profile[k], profile[k + 1]];
      // The half-wall-wide brim sits on top of the stone. Its end used to extend
      // down through the doorway's jamb, in the same plane as the jamb itself.
      const low = k === 0 ? Math.min(p.max.y, height + RIM) : base - 0.4;
      lay(into(k), [bankPoint(cx, cz, out, o0, y0, seed), bankPoint(cx, cz, out, o1, y1, seed), [cx + n.x * o1, low, cz + n.z * o1], [cx + n.x * o0, low, cz + n.z * o0]], [[o0, y0], [o1, y1], [o1, low], [o0, low]]);
    }
  }
  const geo = ({ pos, uv }: Sheet, metres: number, colour: Rgb): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map((m) => m / metres), 2));
    g.computeVertexNormals();
    return weather(tint(g, colour), 0.3, 41);
  };
  return { rock: geo(rockSheet, ROCK_M, c), turf: geo(turfSheet, TURF_M, turf) };
}

/** Over a doorway, where no bank stands: the wall's top closed up to the brim, a riser on its outer face and a lip across its thickness (round 45: a notch of sky showed over every gate, under the heap's edge). */
function brow(p: BoxPart, top: number, c: Rgb, turf: Rgb): THREE.BufferGeometry[] {
  const n = DIRS[p.outer!];
  const alongX = n.z !== 0;
  const face = outerFace(p);
  const [a0, a1] = alongX ? [p.min.x, p.max.x] : [p.min.z, p.max.z];
  const [y0, y1] = [Math.min(p.max.y, top), top + RIM];
  const sign = alongX ? n.z : n.x;
  const at = (a: number, o: number, y: number): number[] => (alongX ? [a, y, face + sign * o] : [face + sign * o, y, a]);
  const riser: number[] = [];
  const lip: number[] = []; // (turf, as the crown's brim it lies against)
  quad(riser, [at(a0, 0, y0), at(a1, 0, y0), at(a1, 0, y1), at(a0, 0, y1)]);
  quad(lip, [at(a0, 0, y1), at(a1, 0, y1), at(a1, -DUNGEON.wall / 2, y1), at(a0, -DUNGEON.wall / 2, y1)]);
  return [geoOf(riser, alongX, c), geoOf(lip, alongX, turf, true)];
}

/** A geometry of quads, its texture upright along it, or (`level`) laid flat as the land's. */
function geoOf(pos: number[], alongX: boolean, c: Rgb, level = false): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv: number[] = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(...(level ? [pos[i] / TURF_M, pos[i + 2] / TURF_M] : [(alongX ? pos[i] : pos[i + 2]) / ROCK_M, pos[i + 1] / ROCK_M]));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return tint(g, c);
}

/** Dark beams across a roof of boards, under it. */
function beams(r: RoomLayout): THREE.BufferGeometry[] {
  const y = top(r) - 0.3;
  const alongX = DIRS[r.axis].x !== 0; // beams run across the axis
  const span = 2 * r.half;
  const out: THREE.BufferGeometry[] = [];
  for (let t = -r.half + 2; t <= r.half - 2; t += 3) {
    out.push(alongX ? box(0.35, 0.5, span, r.x + t, y, r.z, DARK_WOOD) : box(span, 0.5, 0.35, r.x, y, r.z + t, DARK_WOOD));
  }
  return out;
}

/** What a dungeon wears outside, and its beams within. */
export function dungeonShell(d: DungeonLayout, parts: readonly Part[], tone: (kit: DungeonKit) => Rgb): ShellPiece[] {
  const out: ShellPiece[] = [];
  const seed = Math.abs(Math.round(d.origin.x * 3 + d.origin.z * 7));
  const region = getRegion(d.region);
  const turf = turfOf(region);
  const earth = (kit: DungeonKit): Rgb => mixRgb(scaleRgb(tone(kit), 0.85), turf.tint, 0.35); // (2026-11-29: the bare banks take a share of the land's own colour)
  const lookOf = (r: RoomLayout) => houseShell(d.def.id, roomKitId(d.def.id, { kit: r.def.kit, sunk: floorRange(r)[0] < d.base - 1.5 }));
  const above = (r: RoomLayout): boolean => floorRange(r)[0] >= d.base - 1.5;
  const crowns = BARROW_CROWNS[d.def.id] ?? 'stones';
  let entrance = true; // the first house room above the ground (the entrance's, as the rooms are listed) bears the tower
  for (const r of d.rooms) {
    const kit = kitOfRoom(d, r);
    if (kit.roof === 'beams') out.push(...beams(r).map((geo) => ({ texture: 'wood' as const, geo })));
    if (kit.shell === 'mound' && kit.roof !== 'open') {
      out.push({ texture: turf.texture, geo: cap(r, turf.tint, seed) });
      if (top(r) + RIM > d.base) out.push(...crownStones(r, top(r), (x, z) => capHeight(r, x, z, seed), earth(kit), crowns, seed));
    }
    const look = kit.shell === 'building' && kit.roof !== 'open' && above(r) ? lookOf(r) : null;
    if (look) {
      out.push(...houseRoom(d, r, look, seed, entrance));
      entrance = false;
    }
  }
  for (const p of parts) {
    if (p.shape !== 'box' || !p.outer) continue;
    const r = d.rooms[p.room];
    const kit = kitOfRoom(d, r);
    if (kit.roof === 'open') continue;
    if (kit.shell === 'building' && above(r) && p.look === 'wall') {
      const look = lookOf(r);
      if (look) out.push(...(grounded(d, p) ? dressWall(p, bankEnds(d, parts, p), look, seed) : dressDoor(p, look, r.level)));
      continue;
    }
    if (kit.shell !== 'mound') continue;
    if (grounded(d, p) && !heaped(d, r)) continue; // 2026-12-23: its roof lies under the land, with nothing of its walls to heap earth on
    if (!grounded(d, p)) { // a lintel over the way in: no bank, but its top is closed, and a dolmen's stones frame it
      const [riser, lip] = brow(p, top(r), earth(kit), turf.tint);
      out.push({ texture: 'rock', geo: riser }, { texture: turf.texture, geo: lip }, ...portal(p, r.level, earth(kit), seed));
      continue;
    }
    const bank = skirt(p, bankEnds(d, parts, p), d.base, top(r), earth(kit), turf.tint, seed);
    out.push({ texture: 'rock', geo: bank.rock }, { texture: turf.texture, geo: bank.turf });
  }
  return out;
}
