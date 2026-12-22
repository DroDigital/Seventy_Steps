/**
 * Risen R'lyeh, inside ("The Call of Cthulhu"; and for its hall, "Out of the Aeons"; 2026-12-12). The tale's own things, room by room:
 * the "great stone blocks" of the nightmare corpse-city, green and slimy, whose "geometry ... was abnormal, non-Euclidean", angles that
 * seemed "convex" and were "concave"; the weed and the ooze the sea left on them; the "immense carven door with the now familiar
 * squid-dragon bas-relief" that the sailors took for a barn door, which "moved anomalously" as it fell open on its diagonal, and the
 * "tenebrousness" within that was "a positive quality". So the tomb of Mu's antechamber closes on that door, tipped open over the dark;
 * the leaning halls are crossed by lintels that lie crooked from wall to wall; the crypts carry the squid-dragon in low relief; and the
 * Johansen's narrative room is shut by the "monolith-crowned citadel" itself. The hall of Mu ("Out of the Aeons") is the temple atop
 * Yaddith-Gho: its far wall shuts on the trap-door down which Ghatanothoa lurks, heaved up out of the stone with a pale light under it and
 * something stirring in the gap, and the walls are lined with those its glance turned to stone and leather, every one of them flinching
 * from the door with an arm across its eyes. Render only.
 */

import * as THREE from 'three';
import { soft } from '../roomLedger';
import type { RoomOwnFn, RoomCtx } from '../roomOwn';
import type { Rgb } from '../palette';
import { scaleRgb } from '../palette';
import { cube, frame, limb, rnd, stand, type Frame, type G } from './deepKit';
import { petrified, tulu } from './deepFigures';
import { FACE, beyond, clearOfWays, crown, freeOf, plinth, post, takeSpot, wallSpots, type Sky } from './deepSkyline';
import { wallFoot } from '../ruinTops';
import { onTop } from '../ruinWay';

const GREEN: Rgb = [0.4, 0.52, 0.44];
const SLIME: Rgb = [0.16, 0.26, 0.17];
const WEED: Rgb = [0.18, 0.3, 0.16];
const PALE: Rgb = [0.66, 0.92, 0.46]; // the green phosphor of the sea's slime: no anomaly hue, a sickly sea-light
const STONE: Sky = { form: 'monolith', stone: GREEN, cap: SLIME, tall: [2.5, 8], every: 5.5, lamp: PALE, lamps: 0.12 };
const FAR: Sky = { ...STONE, tall: [16, 34], wide: 2.4, lamps: 0.2 };

/** Weed hung over a wall's top by the sea that has gone: limp strands that stir in the air. */
function weed(x: RoomCtx, f: Frame, n: number, seed: number): void {
  for (const { u, v, side, k } of wallSpots(x, f, 'lrf', 2.6, seed).slice(0, n)) {
    const inward = side === 'l' ? 1 : side === 'r' ? -1 : 0;
    const fwd = side === 'f' ? -1 : 0;
    const top = 2.7; // (under the lowest a fallen wall stands: it clings to the face wherever the wall is)
    const len = 1 + rnd(k, 3) * 1.5;
    const [ox, oz] = [u + inward * (FACE + 0.02), v + fwd * (FACE + 0.02)]; // rooted in the wall's inner face, its foot hanging clear of it
    const m = { pivot: [ox, top, oz] as const, axis: (side === 'f' ? [1, 0, 0] : [0, 0, 1]) as readonly [number, number, number], swing: 0.03, rate: 0.5 + rnd(k, 4) * 0.3, phase: k * 1.3 };
    const strands: G[] = [];
    for (let j = 0; j < 3; j++) {
      const sx = ox + (side === 'f' ? (j - 1) * 0.22 : 0);
      const sz = oz + (side === 'f' ? 0 : (j - 1) * 0.22);
      strands.push(limb([sx, top + 0.1, sz], [sx + inward * 0.26, top - len * (0.7 + j * 0.15), sz + fwd * 0.26], 0.07, 0.025, j % 2 ? WEED : SLIME, 5));
    }
    f.put('cloth', strands.map(soft), m);
  }
}

/** A lintel lying crooked from wall to wall across the room at `z`: its ends on piers of the walls, its line tipped as no plumb allows. */
function crooked(x: RoomCtx, f: Frame, z0: number, k: number): void {
  const h = f.half;
  const [y0, y1] = [6.3 + rnd(k, 1) * 0.6, 8.6 + rnd(k, 2) * 2.4];
  const sx = rnd(k, 3) > 0.5 ? 1 : -1;
  const skew = (rnd(k, 4) - 0.5) * 3;
  // its feet on the walls clear of every doorway (a jamb's faces stand there): the nearest place along the room that is
  const z = [0, 2, -2, 4, -4, 6, -6].map((d) => z0 + d).find((t) => Math.abs(t) < h - 2 && Math.abs(t + skew) < h - 2
    && clearOfWays(x, -h * sx, t) && clearOfWays(x, h * sx, t + skew));
  if (z === undefined) return;
  const len = Math.hypot(2 * h, y1 - y0, skew);
  for (const [e, y] of [[-1, y0], [1, y1]] as const) { // a broken pier under each end, from the wall as it stands (2026-12-22: it lay across the air over the walls)
    const [u, v] = [e * h * sx, e < 0 ? z : z + skew];
    const foot = wallFoot(x, u, v, 0.45) - 0.16;
    takeSpot(x, u, v);
    f.put('wall', onTop(post(0.86, foot, y + 0.05, u, v, scaleRgb(GREEN, 0.82))));
  }
  const place = (g: G): G => g.rotateZ(Math.atan2(y1 - y0, 2 * h) * sx).rotateY(-Math.atan2(skew, 2 * h) * sx).rotateX((rnd(k, 5) - 0.5) * 0.4).translate(0, (y0 + y1) / 2 + 0.3, z + skew / 2);
  f.put('wall', place(cube(len + 1.2, 1.3, 1.5, 0, 0, 0, scaleRgb(GREEN, 0.9))));
  f.put('trim', place(cube(0.9, 1.6, 0.08, sx * (rnd(k, 6) - 0.5) * h, -0.9, -0.77, SLIME))); // the ooze hung from its underside, tipped as it is
}

/** The squid-dragon in low relief on the far wall, below where a ruin's wall may have fallen: about `s` of its idol's height. */
function relief(x: RoomCtx, f: Frame, u: number, s: number): void {
  if (!u && !clearOfWays(x, 0, f.half)) { relief(x, f, -4.4, s * 0.94); relief(x, f, 4.4, s * 0.94); return; } // (2026-12-22: carved across a doorway, and lost to it all but its wings)
  const fig = tulu(scaleRgb(GREEN, 0.82), PALE, 7);
  const sz = 0.05;
  const z = f.half - FACE + 0.01 - 2.6 * sz * s; // its back in the wall, its front proud of it (its wings too, thin as they are)
  const at = (g: G): G => g.scale(s, s, s * sz).rotateY(Math.PI).translate(u, 0.25, z);
  f.put('trim', fig.stone.map(at));
  f.put('glow', fig.glow.map(at));
}

const ruin = (o: Partial<Sky> = {}, far = 3, extra?: (x: RoomCtx, f: Frame) => void): RoomOwnFn => (x) => {
  const f = frame(x);
  extra?.(x, f);
  crown(x, f, { ...STONE, ...o }, x.r.index * 7 + 3);
  beyond(x, f, { ...FAR, ...o, tall: FAR.tall }, far, 4, 24, x.r.index * 5 + 1);
};

/** The great door of the tomb, tipped open on its diagonal over the black within, beyond the antechamber's far wall. */
function greatDoor(x: RoomCtx, f: Frame): void {
  const h = f.half;
  if (!freeOf(x, 0, h + 12, 6)) return;
  plinth(f, 22, 10, scaleRgb(GREEN, 0.8));
  const [w, tall] = [11, 17];
  const frameC = scaleRgb(GREEN, 0.75);
  const z0 = h + 6.5;
  f.put('wall', [
    cube(2.6, tall + 2.5, 2.4, -w / 2 - 1.3, 6.6 + (tall + 2.5) / 2 - 0.6, z0, frameC), // the jambs
    cube(2.6, tall + 1.4, 2.4, w / 2 + 1.3, 6.6 + (tall + 1.4) / 2 - 0.6, z0 + 0.4, frameC),
    cube(w + 7, 2.6, 2.8, 0, 6.6 + tall + 1.2, z0 + 0.2, frameC).rotateZ(0.06), // the lintel, its line not level
  ]);
  f.put('wall', cube(w, tall, 0.4, 0, 6.6 + tall / 2, z0 + 1.1, [0.02, 0.025, 0.03])); // the dark within: "a positive quality"
  // the door itself, pivoted on its diagonal: its upper left corner swung in, its lower right out toward the hall
  const door: G[] = [cube(w - 0.3, tall - 0.3, 0.9, 0, 0, 0, scaleRgb(GREEN, 0.95))];
  const fig = tulu(scaleRgb(GREEN, 1.15), PALE, 11);
  const s = 1.25;
  for (const g of fig.stone) door.push(g.scale(s, s, s * 0.07).translate(0, -tall / 2 + 1.6, -0.62)); // the squid-dragon on its face
  for (let i = 0; i < 6; i++) door.push(cube(w - 0.6, 0.18, 0.12, 0, -tall / 2 + 1 + i * 3, -0.5, SLIME)); // the courses of its carving, slimed
  const turn = new THREE.Matrix4().makeRotationAxis(diag(w, tall), 0.42);
  const tip = (g: G): G => g.applyMatrix4(turn).translate(0, 6.6 + tall / 2, z0 + 0.2);
  f.put('wall', door.map(tip));
  f.put('glow', fig.glow.map((g) => tip(g.scale(s, s, s * 0.07).translate(0, -tall / 2 + 1.6, -0.62))));
  for (let i = 0; i < 4; i++) f.put('trim', cube(0.5 + rnd(i, 1) * 0.6, 4 + rnd(i, 2) * 6, 0.1, -w / 2 - 1.3 + (i % 2 ? 0.4 : -0.3), 6.6 + 6, z0 - 1.25 - i * 0.002, SLIME)); // ooze down the jambs
  for (const sx of [-1, 1]) f.put('wall', stand(cube(5, 22 + sx * 4, 5, 0, 0, 0, scaleRgb(GREEN, 0.85)).rotateZ(sx * 0.12), sx * (w / 2 + 7), -2 + (22 + sx * 4) / 2, z0 + 3)); // the citadel's leaning blocks about it
}
/** The axis of a slab's diagonal, from its lower left to its upper right corner. */
const diag = (w: number, h: number): THREE.Vector3 => new THREE.Vector3(w, h, 0).normalize();

/** The temple atop Yaddith-Gho: the trap-door heaved up over the far wall, and the petrified along the walls. */
function mu(x: RoomCtx): void {
  const f = frame(x);
  const h = f.half;
  plinth(f, 42, 22, scaleRgb(GREEN, 0.7));
  // the trap-door: a slab of the grey Yuggothian stone, iron-banded, hinged on its far edge and heaved up toward the hall
  const [w, d] = [20, 11];
  const z1 = h + 12.5; // its hinge (the pit it shut opens a metre and a half past the hall's wall)
  const lift = 1.22; // radians off the floor of the temple: heaved nearly upright, leaning over the pit toward the hall
  const slab: G[] = [cube(w, 1.1, d, 0, 0.55, -d / 2, [0.44, 0.47, 0.46])];
  for (let i = 0; i < 4; i++) slab.push(cube(w + 0.3, 1.24, 0.5, 0, 0.55, -1 - i * 3, [0.22, 0.2, 0.18])); // its iron bands
  slab.push(cube(1.6, 1.4, 1.6, 0, 0.6, -d + 1.3, [0.24, 0.22, 0.2])); // the ring-boss at its edge
  f.put('wall', slab.map((g) => g.rotateX(lift).translate(0, 6.6, z1)));
  f.put('wall', cube(w + 4, 1.4, 2.2, 0, 7.1, z1 + 0.6, [0.3, 0.3, 0.3])); // the hinge's beam
  f.put('wall', [cube(w + 3, 0.9, 1.6, 0, 6.95, z1 - d - 0.6, scaleRgb(GREEN, 0.6)), ...[-1, 1].map((s) => cube(1.6, 0.9, d + 1, s * (w / 2 + 0.9), 6.95, z1 - d / 2, scaleRgb(GREEN, 0.6)))]); // the kerb of the pit
  f.put('glow', cube(w - 0.5, 0.2, d - 0.6, 0, 6.72, z1 - d / 2, [0.66, 0.8, 0.46])); // the pale light of the pit under it
  // what stirs in the gap: three great limbs reared out of the pit, leaning and swaying, slow
  for (const [px, k] of [[-6, 1], [0.8, 2], [6.4, 3]] as const) {
    const base: [number, number, number] = [px, 6.7, z1 - d / 2 - 1];
    const parts: G[] = [];
    let prev = base;
    for (let i = 1; i <= 7; i++) {
      const t = i / 7;
      const p: [number, number, number] = [px + Math.sin(t * 2.4 + k) * 2 * t, 6.7 + t * (13 + k * 2.2), z1 - d / 2 - 1 - t * t * 4];
      parts.push(limb(prev, p, 1.5 * (1 - (t - 1 / 7) * 0.85), 1.5 * (1 - t * 0.85), i % 2 ? [0.2, 0.26, 0.22] : [0.16, 0.2, 0.18], 8));
      prev = p;
    }
    f.put('wall', parts, { pivot: base, axis: [1, 0, 0.3], swing: 0.07, rate: 0.28 + k * 0.05, phase: k * 2.2 });
  }
  // the fortress of the old masonry either side of the pit: stepped blocks, windowless
  for (const s of [-1, 1]) for (let t = 0; t < 4; t++) f.put('wall', cube(9 - t * 1.6, 5 + (t === 3 ? 3 : 0), 9 - t * 1.6, s * 16, 6.6 + t * 5 + (t === 3 ? 1.5 : 0) + 2.5 - 0.3, h + 9 + t * 0.4, scaleRgb(GREEN, 0.62 + t * 0.06)));
  // the petrified, along both side walls and either side of the way in, each on the wall as it stands, flinching from the door
  for (const { u, v, side, k } of wallSpots(x, f, 'lrn', 4.2, 17)) {
    const yaw = side === 'n' ? 0 : Math.atan2(-u, h - v); // facing the door: they look toward it and turn from it
    const man = petrified([0.5, 0.48, 0.44], rnd(k, 9));
    const y = wallFoot(x, u, v, 0.5);
    takeSpot(x, u, v);
    f.put('wall', [post(0.86, y, y + 0.3, u, v, scaleRgb(GREEN, 0.7)), ...man.map((g) => stand(g, u, y + 0.3, v, yaw + Math.PI, 1.05))].map(onTop));
  }
  crown(x, f, { ...STONE, tall: [6, 14], walls: 'f', every: 7 }, 21);
  beyond(x, f, { ...FAR, walls: 'lr' }, 6, 4, 18, 23);
}

const shore = (x: RoomCtx, f: Frame): void => weed(x, f, 9, x.r.index + 2);

export const RLYEH_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'risen_rlyeh/shore': ruin({ tall: [1.5, 6] }, 4, shore),
  'risen_rlyeh/tide_pools': ruin({ tall: [1.5, 5] }, 3, shore),
  'risen_rlyeh/drowned_stair': ruin({ tall: [2, 6] }, 2, shore),
  'risen_rlyeh/sunken_court': ruin({ tall: [3, 9] }, 4, (x, f) => { weed(x, f, 10, 5); relief(x, f, 0, 0.26); }),
  'risen_rlyeh/angles': ruin({ tall: [3, 9] }, 3, (x, f) => { crooked(x, f, -3, 1); crooked(x, f, 4, 2); }),
  'risen_rlyeh/crypts': ruin({ tall: [2, 6] }, 2, (x, f) => relief(x, f, 0, 0.27)),
  'risen_rlyeh/star_tomb': ruin({ tall: [2, 7] }, 2, (x, f) => { relief(x, f, -3.5, 0.24); relief(x, f, 3.5, 0.24); }),
  'risen_rlyeh/monolith': ruin({ tall: [3, 8] }, 2, (x, f) => {
      if (!freeOf(x, 0, f.half + 14, 8)) return;
      plinth(f, 16, 12, scaleRgb(GREEN, 0.75));
      const lean = (g: G): G => g.rotateZ(0.09).rotateX(-0.07).translate(1.2, 6.2 + 16.6, f.half + 7);
      const m = lean(cube(7, 34, 4.5, 0, 0, 0, scaleRgb(GREEN, 0.9)));
      f.put('wall', [m, cube(5.2, 7, 3.6, 0, 0, 0, scaleRgb(GREEN, 0.8)).rotateZ(-0.2).rotateY(0.4).translate(-1.4, 6.6 + 34 + 2.2, f.half + 8.4)]); // the monolith, a lesser block askew on its crown
      for (let i = 0; i < 5; i++) f.put('trim', lean(cube(0.6 + rnd(i, 7), 9 + rnd(i, 8) * 12, 0.1, -2.6 + i * 1.3, -7 + rnd(i, 9) * 9, -2.28 - i * 0.003, SLIME))); // the slime down its face, leaning as it leans
    }),
  'risen_rlyeh/wrong': ruin({ tall: [4, 12], wide: 1.4 }, 6, (x, f) => crooked(x, f, 0, 9)),
  'risen_rlyeh/reliquary': ruin({ tall: [2, 7] }, 2, (x, f) => relief(x, f, 0, 0.25)),
  'risen_rlyeh/climb': ruin({ tall: [2, 6] }, 2),
  'risen_rlyeh/vestibule': ruin({ tall: [3, 10], every: 4.5 }, 2, (x, f) => crooked(x, f, 1, 4)),
  'risen_rlyeh/angled_gallery': ruin({ tall: [2, 7] }, 2, (x, f) => crooked(x, f, 0, 5)),
  'risen_rlyeh/leaning_hall': ruin({ tall: [4, 11] }, 3, (x, f) => { crooked(x, f, -4, 6); crooked(x, f, 1, 7); crooked(x, f, 5, 8); }),
  'risen_rlyeh/tilted_stair': ruin({ tall: [2, 7] }, 2),
  'risen_rlyeh/angle_top': ruin({ tall: [3, 9] }, 3, (x, f) => crooked(x, f, 0, 10)),
  'risen_rlyeh/descent': ruin({ tall: [2, 7] }, 2),
  'risen_rlyeh/antechamber': ruin({ tall: [2, 6], walls: 'lrn' }, 1, greatDoor),
  'risen_rlyeh/mu': mu,
  'risen_rlyeh/passage': ruin({ tall: [2, 6] }, 2),
};
