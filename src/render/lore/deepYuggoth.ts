/**
 * The Mi-Go's cities on Yuggoth ("The Whisperer in Darkness", "Fungi from Yuggoth"; for the hall, "The Horror in the Museum"; 2026-12-12).
 * The tale's own things, room by room: "great tiers of terraced towers built of black stone", windowless ("the fungi ... need no light"),
 * "black rivers of pitch that flow under mysterious cyclopean bridges, things built by some elder race extinct and forgotten before the
 * things came to Yuggoth"; and in their workings the "metal cylinders about a foot high", each with "three curious sockets" for the
 * machines that let a brain see, hear and speak. So the open rooms are walled by black tiers and spanned by those elder bridges; the
 * surgery has its apparatus hung over it, lenses and probing arms; the brain rack's room and the conduit carry the cylinders; and the
 * cylinders' hall is shut by a black ziggurat of racks, row on row of the cylinders with their sockets glimmering, an empty ivory throne
 * at its head for Rhan-Tegoth, the god the museum's Rogers brought back, and gantries over it from which cylinders hang and turn. Render only.
 */

import type { RoomOwnFn, RoomCtx } from '../roomOwn';
import type { Rgb } from '../palette';
import { scaleRgb } from '../palette';
import { ball, cube, cyl, frame, lathe, limb, rnd, stand, type Frame, type G } from './deepKit';
import { throne } from './deepFigures';
import { beyond, crown, freeOf, nearStand, pier, plinth, wallSpots, type Sky } from './deepSkyline';
import { TOP } from '../ruinTops';
import { onTop } from '../ruinWay';

const BLACK: Rgb = [0.2, 0.18, 0.23];
const METAL: Rgb = [0.66, 0.68, 0.72];
const SOCKET: Rgb = [0.95, 0.82, 0.6]; // a faint warm glimmer in each socket: not an anomaly hue
const IVORY: Rgb = [0.92, 0.86, 0.72];
const FUNGUS: Rgb = [0.78, 0.66, 0.7];
const TIERS: Sky = { form: 'terrace', stone: BLACK, cap: scaleRgb(BLACK, 0.7), tall: [3, 10], every: 5.5 };
const FAR: Sky = { ...TIERS, tall: [22, 46], wide: 3.4 };

/** One of the cylinders, a foot high but drawn half a metre so it reads at a distance: its three sockets toward +z. */
function cylinder(x: number, y: number, z: number, k: number, out: { wall: G[]; glow: G[] }, s = 1): void {
  out.wall.push(cyl(0.17 * s, 0.17 * s, 0.5 * s, x, y, z, scaleRgb(METAL, 0.9 + rnd(k, 1) * 0.2), 8), cyl(0.18 * s, 0.18 * s, 0.05 * s, x, y + 0.5 * s, z, scaleRgb(METAL, 0.7), 8));
  for (let i = 0; i < 3; i++) if (rnd(k, 2 + i) < 0.7) out.glow.push(ball(0.035 * s, x + (i - 1) * 0.08 * s, y + 0.3 * s, z + 0.165 * s, SOCKET, 1));
}

/** A cyclopean bridge of the elder race across the sky over the room at `z`: its piers beyond both side walls, its arch over the room. */
function bridge(x: RoomCtx, f: Frame, z: number, k: number): void {
  const h = f.half;
  const out = h + 5 + rnd(k, 1) * 4;
  if (!freeOf(x, -out, z, 3) || !freeOf(x, out, z, 3)) return;
  const deck = 15 + rnd(k, 2) * 7;
  const c = scaleRgb([0.36, 0.32, 0.34], 0.9 + rnd(k, 3) * 0.2);
  const parts: G[] = [];
  for (const s of [-1, 1]) parts.push(cube(4.4, deck + 16, 4.4, s * out, deck / 2 - 8, z, c), cube(5.6, 1.4, 5.6, s * out, deck - 1.2, z, scaleRgb(c, 0.8))); // the piers, their feet far under the ground
  const n = 16;
  for (let i = 0; i < n; i++) { // the arch under the deck, in blocks
    const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
    parts.push(limb([-Math.cos(a) * out, deck - 6 + Math.sin(a) * 4.6, z], [-Math.cos(b) * out, deck - 6 + Math.sin(b) * 4.6, z], 1.25, 1.25, i % 2 ? c : scaleRgb(c, 0.88), 6));
  }
  parts.push(cube(2 * out + 4.4, 1.8, 3.6, 0, deck + 0.9, z, scaleRgb(c, 1.05))); // the deck
  for (let i = -3; i <= 3; i++) parts.push(cube(0.7, 1.4, 0.7, i * out / 3.4, deck + 2.4, z + 1.4, scaleRgb(c, 0.8)), cube(0.7, 1.4, 0.7, i * out / 3.4, deck + 2.4, z - 1.4, scaleRgb(c, 0.8))); // its parapet's posts
  f.put('wall', parts);
}

/** A tall stalk of the grey fungus beyond the walls: `n` of them. */
function stalks(x: RoomCtx, f: Frame, n: number, seed: number): void {
  for (let i = 0, left = n; i < n * 5 && left > 0; i++) {
    const k = seed * 37 + i;
    const side = rnd(k, 1) < 0.5 ? -1 : 1;
    const [u, v] = [side * (f.half + 3 + rnd(k, 2) * 9), (rnd(k, 3) * 2 - 1) * f.half];
    if (!freeOf(x, u, v, 4)) continue;
    const tall = 12 + rnd(k, 4) * 14;
    const r = 0.5 + rnd(k, 5) * 0.6;
    const c = scaleRgb(FUNGUS, 0.75 + rnd(k, 6) * 0.3);
    f.put('wall', [lathe([[r * 1.5, 0], [r, 2], [r * 0.8, tall * 0.6], [r * 0.9, tall]], u, -3, v, c, 9), lathe([[r * 0.8, 0], [r * 4.2, 0.7], [r * 3.6, 1.6], [r * 1.4, 2.6], [0.1, 3.1]], u, tall - 3.4, v, scaleRgb(c, 0.85), 12)]);
    left--;
  }
}

/** Pipes along the tops of the walls, level on their piers, a glowing seam in each: the Outer Ones' conduits. */
function conduits(x: RoomCtx, f: Frame): void {
  const seed = x.r.index + 11;
  const spots = wallSpots(x, f, 'lr', 4, seed).filter(({ u, v }) => !nearStand(x, u, v, 1.8)); // (2026-12-22: clear of the towers' heads that stand on the same walls)
  for (const { u, v } of spots) f.put('wall', [...pier(x, u, v, BLACK, 0.86), cube(1.1, 0.5, 1.1, u, TOP + 0.25, v, scaleRgb(BLACK, 0.8))].map(onTop));
  for (const s of [-1, 1]) {
    const u = s * f.half;
    const row = spots.filter((p) => Math.abs(p.u - u) < 0.01);
    if (row.length < 2) continue;
    const [a, b] = [Math.min(...row.map((p) => p.v)), Math.max(...row.map((p) => p.v))];
    f.put('wall', [limb([u - 0.22, TOP + 0.7, a], [u - 0.22, TOP + 0.7, b], 0.22, 0.22, METAL, 8), limb([u + 0.26, TOP + 0.64, a], [u + 0.26, TOP + 0.64, b], 0.16, 0.16, scaleRgb(METAL, 0.7), 8)]);
    f.put('glow', limb([u - 0.22, TOP + 0.93, a + 0.3], [u - 0.22, TOP + 0.93, b - 0.3], 0.04, 0.04, SOCKET, 4));
  }
}

/** The surgery's apparatus: a gantry across the room on piers of its walls, and from it lenses and probing arms hung over the floor, turning slowly. */
function apparatus(x: RoomCtx, f: Frame): void {
  const h = f.half;
  for (const z of [-2.6, 2.6]) {
    f.put('wall', [...pier(x, -h, z, BLACK, 0.7), ...pier(x, h, z, BLACK, 0.7)]);
    f.put('wall', cube(2 * h + 0.5, 0.6, 0.6, 0, TOP + 0.25, z, scaleRgb(METAL, 0.55)));
  }
  f.put('wall', [cube(0.7, 0.5, 6, 0, 6.2, 0, scaleRgb(METAL, 0.6)), cube(5.6, 0.34, 0.44, 0, 6.22, 0, scaleRgb(METAL, 0.52))]); // the carriage between them, and the beam across it that its arms ride on
  for (const [ux, k] of [[-2.4, 1], [0, 2], [2.4, 3]] as const) {
    const top: [number, number, number] = [ux, 6.0, 0];
    const parts: G[] = [limb(top, [ux, 4.4, 0], 0.07, 0.06, METAL, 6), ball(0.16, ux, 4.4, 0, scaleRgb(METAL, 0.8), 1), limb([ux, 4.4, 0], [ux + 0.7, 3.7, 0.4], 0.06, 0.04, METAL, 6), limb([ux, 4.4, 0], [ux - 0.5, 3.6, -0.5], 0.06, 0.04, METAL, 6), cyl(0.22, 0.16, 0.36, ux, 3.9, 0, scaleRgb(METAL, 0.7), 10)];
    f.put('wall', cube(0.5, 0.2, 0.5, ux, 6.02, 0, scaleRgb(METAL, 0.5)));
    f.put('wall', parts, { pivot: top, spin: 0.12 * (k % 2 ? 1 : -1), phase: k });
    f.put('glow', ball(0.12, ux, 3.84, 0, [0.9, 0.95, 1], 1, [1, 0.4, 1]), { pivot: top, spin: 0.12 * (k % 2 ? 1 : -1), phase: k }); // the lens, lit from within
  }
}

/** A rack of the cylinders, `rows` high and `w` long, its foot at the origin, facing +z. */
function rack(w: number, rows: number, k0: number): { wall: G[]; glow: G[] } {
  const out = { wall: [] as G[], glow: [] as G[] };
  for (let r = 0; r < rows; r++) {
    out.wall.push(cube(w, 0.12, 0.7, 0, r * 0.9 + 0.06, 0, scaleRgb(METAL, 0.45)));
    for (let i = 0; i < Math.floor(w / 0.5); i++) if (rnd(k0 + r, i) < 0.86) cylinder(-w / 2 + 0.25 + i * 0.5, r * 0.9 + 0.12, 0, k0 * 100 + r * 50 + i, out);
  }
  for (const s of [-1, 1]) out.wall.push(cube(0.14, rows * 0.9 + 0.1, 0.8, s * (w / 2 + 0.07), rows * 0.45, 0, scaleRgb(METAL, 0.4)));
  return out;
}

/** The cylinders' hall: a black ziggurat of racks over the far wall, the ivory throne at its head, gantries with cylinders hanging. */
function cylinders(x: RoomCtx): void {
  const f = frame(x);
  const h = f.half;
  plinth(f, 40, 30, scaleRgb(BLACK, 0.9));
  for (let t = 0; t < 5; t++) { // five tiers, each a block of black stone with racks along its face
    const [w, z] = [36 - t * 6.4, h + 3 + t * 4.2];
    const y = 6.6 + t * 3.9;
    f.put('wall', cube(w, 3.9, 30 - t * 4.2, 0, y + 1.95, z + (30 - t * 4.2) / 2, scaleRgb(BLACK, 0.9 + t * 0.04)));
    const r = rack(w - 1.2, 4, t * 7 + 1);
    const put = (g: G): G => g.translate(0, y + 0.02, z - 0.38);
    f.put('wall', r.wall.map(put));
    f.put('glow', r.glow.map(put));
  }
  const top = 6.6 + 5 * 3.9;
  f.put('wall', throne(IVORY, 11).map((g) => stand(g, 0, top, h + 3 + 5 * 4.2 + 4, Math.PI)));
  for (const s of [-1, 1]) { // the gantries out over the hall, from tall black masts beyond the corners of the far wall
    const [mx, mz] = [s * 20, h + 4];
    f.put('wall', [cube(2.2, 40, 2.2, mx, 12, mz, BLACK), cube(1.2, 1.2, 22, mx, 31, mz - 9, scaleRgb(METAL, 0.5)), cube(1.8, 2, 1.8, mx, 32, mz, scaleRgb(BLACK, 0.8))]);
    for (const [dz, k] of [[-6, 1], [-14, 2]] as const) { // a cylinder on its cable from the boom, turning and swaying slowly
      const pivot: [number, number, number] = [mx, 30.4, mz + dz];
      const hang = { wall: [cube(0.5, 0.3, 0.5, mx, 30.25, mz + dz, scaleRgb(METAL, 0.5)), limb(pivot, [mx, 22.6, mz + dz], 0.04, 0.04, scaleRgb(METAL, 0.4), 4)] as G[], glow: [] as G[] };
      cylinder(mx, 20.4, mz + dz, k * 13 + s, hang, 4.4);
      f.put('wall', hang.wall, { pivot, axis: [0, 1, 0], spin: 0.08 * s, swing: 0, phase: k });
      f.put('glow', hang.glow, { pivot, axis: [0, 1, 0], spin: 0.08 * s, phase: k });
    }
  }
  crown(x, f, { ...TIERS, walls: 'lrn', tall: [4, 12] }, 31);
  beyond(x, f, { ...FAR, walls: 'lrn' }, 6, 5, 30, 33);
}

const city = (o: Partial<Sky> = {}, far = 3, extra?: (x: RoomCtx, f: Frame) => void): RoomOwnFn => (x) => {
  const f = frame(x);
  extra?.(x, f);
  crown(x, f, { ...TIERS, ...o }, x.r.index * 7 + 5);
  beyond(x, f, { ...FAR, ...o, tall: FAR.tall, wide: FAR.wide }, far, 5, 30, x.r.index * 5 + 2);
};

/** The rack room's far wall: racks stacked high beyond it, row on row. */
function brainRack(x: RoomCtx, f: Frame): void {
  if (!freeOf(x, 0, f.half + 8, 5)) return;
  plinth(f, 15, 8, scaleRgb(BLACK, 0.85));
  for (let t = 0; t < 3; t++) {
    const r = rack(13 - t * 2, 4, 40 + t);
    const put = (g: G): G => g.translate(0, 6.62 + t * 3.7, f.half + 1.2 + t * 2);
    f.put('wall', [cube(13.4 - t * 2, 3.7, 2.6, 0, 6.6 + t * 3.7 + 1.85, f.half + 2.9 + t * 2, scaleRgb(BLACK, 0.9))]);
    f.put('wall', r.wall.map(put));
    f.put('glow', r.glow.map(put));
  }
}

export const YUGGOTH_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'migo_cities/landing': city({}, 3, (x, f) => bridge(x, f, 2, 1)),
  'migo_cities/docks': city({ tall: [2, 7] }, 2, (x, f) => bridge(x, f, -1, 2)),
  'migo_cities/fungus': city({ tall: [3, 9] }, 2, (x, f) => stalks(x, f, 6, 3)),
  'migo_cities/hive': city({ tall: [2, 6], every: 4 }, 2),
  'migo_cities/surgery': city({ tall: [3, 8] }, 2, apparatus),
  'migo_cities/brain_rack': city({ tall: [2, 6], walls: 'lrn' }, 1, brainRack),
  'migo_cities/pits': city({ tall: [2, 7] }, 2, (x, f) => stalks(x, f, 4, 4)),
  'migo_cities/spore_field': city({ tall: [2, 7] }, 2, (x, f) => stalks(x, f, 7, 5)),
  'migo_cities/pitch_bridge': city({ tall: [3, 9] }, 2, (x, f) => { bridge(x, f, -3, 6); bridge(x, f, 4, 7); }),
  'migo_cities/black_tower': city({ tall: [5, 16], every: 4.5 }, 4, (x, f) => bridge(x, f, 0, 8)),
  'migo_cities/spire': city({ tall: [4, 13] }, 3, conduits),
  'migo_cities/chute': city({ tall: [2, 8] }, 2, conduits),
  'migo_cities/conduit': city({ tall: [3, 8], walls: 'fn' }, 2, conduits),
  'migo_cities/antechamber': city({ tall: [2, 7] }, 2),
  'migo_cities/cylinders': cylinders,
  'migo_cities/passage': city({ tall: [2, 6] }, 2),
};

