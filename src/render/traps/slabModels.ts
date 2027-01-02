/**
 * What hangs overhead and falls (2026-12-31; slabs.ts lets it go and hauls it up). An old book press in the vaults, oak and brass on a screw as thick as a leg, the last
 * books it was given still stuck under it; a slab of the Elder Things' soapstone, their star cut proud beneath it and their dots by fives, on a five-sided shaft that is
 * let down through a star laid across the walls; a block of R'lyeh's, no two of its faces square, that hangs from nothing; a harrow of oak shod with iron, on a rope a
 * century old that comes down the wall to its windlass; and in the sculptor's tower a plinth, foot uppermost, with what was being made on it reaching down. Each fills the
 * box that falls (systems/trapHits.ts: 1.15 m either way, 0.3 under its underside to 0.55 over it), corners and all. Render only.
 */

import * as THREE from 'three';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { limbOf, rope, egg, block as brick, rough as chipped, type Field, type V3 as S3 } from '../sculpt';
import { tint } from '../meshKit';
import { bar, bent, BRASS, CLOTH, cord, faceted, flat, grained, hewn, IRON, join, laid, mesh, METAL, OAK, own, plate, ring, rod, rough, RUST, shade, STONE, stud, stuff, tube, turned, WOOD, type Geo, type P3 } from './kit';
import { carved, lump } from './carved';
import { hanging, spring, strand } from './sway';

export const HALF = 1.15;
export interface SlabFrame {
  still: THREE.Group; // on the floor under it, x from wall to wall: what does not fall
  body: THREE.Group; // what falls: its underside at its y 0
  high: number; // metres from the floor to the ceiling, or to the walls' tops where there is none
  hang: number; // how high its underside waits
  walls: readonly [number, number]; // how far it is to the walls along -x and +x
  seed: number;
}
export interface SlabMoment {
  y: number; // where its underside is
  state: 'idle' | 'warn' | 'on' | 'rest';
  warn: number; // 0..1 through its warning
  fallen: number; // 0..1 through its fall; 1 while it lies and as it is hauled up
  since: number; // seconds since it struck, if it has not hung quiet since
  haul: number; // 0..1 of its way up again; 1 where it waits
  tug: number; // 0..1: a notch it has just been hauled
  time: number;
  dt: number;
}
export interface SlabMade { pose(m: SlabMoment): void; spots?: readonly P3[] }
type Build = (f: SlabFrame) => SlabMade;

const TAU = Math.PI * 2;
const O = new THREE.Vector3();
const at = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Two beams across the ceiling, before and behind what hangs between them, and what ties them. */
function gantry(f: SlabFrame, c: Rgb, z = 1.4, h = 0.28): Geo[] {
  const [a, b] = [f.walls[0] + 0.06, f.walls[1] + 0.06];
  return [-z, z].map((k) => grained(bar(a + b, h, 0.24, (b - a) / 2, f.high - h / 2 + 0.02, k, scaleRgb(c, 0.9 + 0.15 * own(k * 3, 8)), 0.03), 4 + Math.round(k)));
}

// ---- the book press ----------------------------------------------------------------------------------------------------------------------

const LEATHERS: readonly Rgb[] = [[0.42, 0.2, 0.13], [0.24, 0.27, 0.2], [0.36, 0.27, 0.17], [0.2, 0.2, 0.27], [0.46, 0.34, 0.2], [0.33, 0.13, 0.12]];
const PAGES: Rgb = [0.74, 0.67, 0.52];
/** A book that lay in the press: its boards, its leaves and its bands, `w` × `d`, `h` thick, top at y 0. */
function book(w: number, d: number, h: number, k: number): { hide: Geo[]; leaf: Geo[] } {
  const c = scaleRgb(LEATHERS[Math.floor(own(k, 20) * LEATHERS.length)]!, 0.85 + 0.35 * own(k, 21));
  const lid = 0.022;
  return {
    hide: [bar(w, lid, d, 0, -lid / 2, 0, c, 0.007), bar(w, lid, d, 0.01, -h + lid / 2, 0.012, scaleRgb(c, 0.86), 0.007), bar(0.03, h, d, -w / 2 + 0.01, -h / 2, 0, scaleRgb(c, 0.95), 0.012), ...[-0.32, 0, 0.32].map((t) => bar(0.02, h + 0.006, 0.03, -w / 2 - 0.004, -h / 2, d * t, scaleRgb(c, 1.25), 0.008))],
    leaf: [shade(bar(w - 0.05, h - lid * 2, d - 0.05, 0.008, -h / 2, 0, PAGES, 0.01), (_x, y) => 0.72 + 0.4 * own(Math.floor(y * 160), k))],
  };
}

const press: Build = (f) => {
  const oak = (k: number): Rgb => scaleRgb([0.47, 0.32, 0.2], 0.8 + 0.34 * own(k, 1));
  const wood: Geo[] = [], iron: Geo[] = [], brass: Geo[] = [], hide: Geo[] = [], leaf: Geo[] = [];
  // the platen: five baulks, a second course across them, and the follower the screw bears on
  for (let i = 0; i < 5; i++) wood.push(grained(bar(0.452, 0.24, 2.27, (i - 2) * 0.458, 0.13, 0, oak(i), 0.02), 3 + i));
  for (let i = 0; i < 4; i++) wood.push(grained(bar(2.27, 0.13, 0.42, 0, 0.31, (i - 1.5) * 0.6, oak(i + 9), 0.02), 12 + i));
  wood.push(grained(bar(0.98, 0.13, 0.98, 0, 0.43, 0, oak(17), 0.03), 5));
  for (const z of [-0.78, 0.78]) {
    iron.push(bar(2.33, 0.03, 0.15, 0, 0.385, z, scaleRgb(IRON, 1.1), 0.008), ...[-1, 1].map((k) => bar(0.03, 0.4, 0.15, k * 1.148, 0.2, z, scaleRgb(IRON, 1.1), 0.008)));
    for (const x of [-0.95, -0.5, 0.5, 0.95]) iron.push(stud([x, 0.4, z], [0, 1, 0], 0.03, scaleRgb(IRON, 1.5)));
    for (const k of [-1, 1]) for (const y of [0.09, 0.3]) iron.push(stud([k * 1.163, y, z], [k, 0, 0], 0.03, scaleRgb(IRON, 1.5)));
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { // its corners, bound in brass as a book's are
    brass.push(bar(0.3, 0.3, 0.022, a * 1.01, 0.15, b * 1.142, BRASS, 0.006), bar(0.022, 0.3, 0.3, a * 1.142, 0.15, b * 1.01, BRASS, 0.006), bar(0.3, 0.022, 0.3, a * 1.01, -0.004, b * 1.01, BRASS, 0.006));
    for (const [u, y] of [[0.9, 0.05], [0.9, 0.25], [1.08, 0.15]] as const) brass.push(stud([a * u, y, b * 1.155], [0, 0, b], 0.018, scaleRgb(BRASS, 1.3)), stud([a * 1.155, y, b * u], [a, 0, 0], 0.018, scaleRgb(BRASS, 1.3)));
  }
  for (const b of [-1, 1]) for (let i = 0; i < 9; i++) brass.push(faceted(flat(laid(tint(new THREE.ConeGeometry(0.035, 0.05, 4).rotateX((b * Math.PI) / 2).translate((i - 4) * 0.16, 0.14, b * 1.15), scaleRgb(BRASS, 0.9))))));
  // what was left in it: every hand's breadth of its underside
  let k = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    k++;
    const [w, d, h] = [0.4 + 0.14 * own(k, 30), 0.46 + 0.1 * own(k, 31), 0.12 + 0.17 * own(k, 32) ** 0.7];
    const b = book(own(k, 33) > 0.5 ? w : d, own(k, 33) > 0.5 ? d : w, h, k);
    const turn = Math.floor(own(k, 34) * 4) * (Math.PI / 2) + (own(k, 35) - 0.5) * 0.35;
    const seat = new THREE.Matrix4().makeRotationY(turn).setPosition((i - 1.5) * 0.555 + (own(k, 36) - 0.5) * 0.06, 0.012, (j - 1.5) * 0.555 + (own(k, 37) - 0.5) * 0.06);
    hide.push(...b.hide.map((g) => g.applyMatrix4(seat)));
    leaf.push(...b.leaf.map((g) => g.applyMatrix4(seat)));
  }
  f.body.add(mesh(join(wood), WOOD()), mesh(join([...iron, ...brass, turned([[0.24, 0.49], [0.26, 0.5], [0.26, 0.55], [0.19, 0.6], [0.17, 0.66]], scaleRgb(IRON, 1.2), 16)]), METAL()), mesh(join(hide), stuff('hide', { texture: 'hide' })), mesh(join(leaf), CLOTH()));
  const loose = Array.from({ length: 7 }, (_, i) => {
    const q = strand({ joints: 3, long: 0.22 + 0.14 * own(i, 40), wide: 0.07, across: [Math.cos(i * 2.1), 0, Math.sin(i * 2.1)], curl: 0.5, drag: 0.12, weight: 6, color: (t) => scaleRgb(PAGES, 1.05 - 0.2 * t) }, CLOTH());
    const seat = at((own(i, 41) - 0.5) * 2, -0.2, (own(i, 42) - 0.5) * 2);
    f.still.add(q.mesh);
    return { q, seat };
  });
  // the screw, in lengths that are each a third of a turn of three threads: as many show as are under the ceiling
  const S = 0.45;
  const worm = join([
    rod([0, 0, 0], [0, S, 0], 0.115, [0.42, 0.4, 0.38], 14),
    ...[0, 1, 2].map((i) => tube(Array.from({ length: 7 }, (_, j): P3 => { const a = (i + j / 6) * (TAU / 3); return [Math.cos(a) * 0.125, (S * j) / 6, Math.sin(a) * 0.125]; }), 0.03, (): Rgb => [0.62, 0.59, 0.54], 5, 14)),
  ]);
  const screw = new THREE.Group();
  screw.position.y = 0.6;
  const lengths = Array.from({ length: Math.ceil(f.high / S) }, (_, i) => { const g = mesh(worm, METAL()); g.position.y = i * S; screw.add(g); return g; });
  // the wheel it was turned by, a turned grip on every arm and one arm gone
  const spokes = [0, 1, 2, 3, 4].flatMap((i) => {
    const a = (i / 6) * TAU;
    const g = [turned([[0.02, 0.1], [0.026, 0.3], [0.045, 0.52], [0.05, 0.66], [0.035, 0.7], [0.052, 0.75], [0.03, 0.8], [0.001, 0.81]], [0.5, 0.33, 0.19], 9)];
    return g.map((q) => q.rotateZ(-Math.PI / 2).rotateY(a));
  });
  const wheel = new THREE.Group();
  wheel.add(mesh(join(spokes), WOOD()), mesh(join([flat(laid(tint(new THREE.TorusGeometry(0.47, 0.026, 6, 30).rotateX(Math.PI / 2), BRASS))), turned([[0.14, -0.05], [0.2, -0.04], [0.2, 0.04], [0.14, 0.05]], scaleRgb(BRASS, 0.9), 14)]), METAL()));
  wheel.position.y = 0.02;
  screw.add(wheel);
  f.body.add(screw);
  f.still.add(mesh(join(gantry(f, scaleRgb(OAK, 0.85))), WOOD()));
  f.still.add(mesh(join([
    turned([[0.17, f.high - 0.1], [0.3, f.high - 0.1], [0.34, f.high - 0.04], [0.34, f.high + 0.05]], scaleRgb(IRON, 1.15), 18),
    ...[-1.4, 1.4].flatMap((z) => [-0.7, 0.7].flatMap((x) => [bar(0.12, 0.31, 0.27, x, f.high - 0.12, z, scaleRgb(IRON, 1.1), 0.014), stud([x, f.high - 0.12, z - Math.sign(z) * 0.14], [0, 0, -z], 0.03, scaleRgb(IRON, 1.5)), stud([x, f.high - 0.12, z + Math.sign(z) * 0.14], [0, 0, z], 0.03, scaleRgb(IRON, 1.5))])),
  ]), METAL()));
  const blow = at(0, 0, 0);
  let spin = 0;
  return {
    pose(m) {
      spin = (m.y / (S * 3)) * TAU + (m.state === 'warn' ? 0.09 * Math.sin(m.time * 21) * m.warn : 0) + 0.5 * Math.exp(-m.since * 5) * Math.sin(m.since * 26);
      screw.rotation.y = spin;
      lengths.forEach((g, i) => void (g.visible = m.y + 0.6 + i * S < f.high));
      blow.set(0, m.fallen < 1 && m.state === 'on' ? 60 : 0, 0);
      for (const { q, seat } of loose) q.step(O.set(seat.x, m.y + seat.y, seat.z), m.dt, blow);
    },
  };
};

// ---- the fivefold slab -------------------------------------------------------------------------------------------------------------------

const star = (r: number, dip: number, turn = 0): [number, number][] => Array.from({ length: 10 }, (_, i) => { const a = turn + (i / 10) * TAU; const q = i % 2 ? r * dip : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const ICE = (): THREE.ShaderMaterial => stuff('rime', { texture: 'cloth', neutralCloth: true, gloss: [0.9, 34, 0.5] });
/** A spike of ice hung from (x, y, z). */
const icicle = (x: number, y: number, z: number, long: number, r: number, k: number): Geo =>
  shade(faceted(tube([[x, y + 0.03, z], [x + 0.01, y - long * 0.5, z], [x + 0.02 * (own(k) - 0.5), y - long, z]], (t) => r * (1.04 - t) ** 0.8, [0.62, 0.72, 0.78], 6, 5)), (_x, _y, _z, i) => 0.7 + 0.55 * own(Math.floor(i / 3), k));
/** Their dots: so many in a ring about one, sunk or proud, on a face that looks along `out`, its sideways `u` and its up `v`. */
const dots = (o: P3, u: P3, v: P3, out: P3, r: number, n: number, size: number, c: Rgb): Geo[] =>
  [[0, 0] as [number, number], ...ring(r, n, Math.PI / 2, Math.PI / 2 + TAU)].map(([a, b]) => stud([o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b], out, size, c));

const fivefold: Build = (f) => {
  const soap: Rgb = [0.4, 0.5, 0.45];
  const pale = scaleRgb(soap, 1.35);
  const stone: Geo[] = [hewn(2.3, 0.4, 2.3, 0, 0.2, 0, soap, { round: 0.06, wear: 0.012, cell: 0.16, seed: 3 }), hewn(1.9, 0.14, 1.9, 0, 0.45, 0, scaleRgb(soap, 0.92), { round: 0.05, seed: 7 })];
  // the star beneath: two courses of it, its arms to the edge, and dots on every arm
  const lay = (g: Geo, y: number): Geo => g.rotateX(Math.PI / 2).translate(0, y, 0);
  stone.push(faceted(lay(plate([...star(1.16, 0.52, 0.31)].reverse(), 0.2, scaleRgb(soap, 1.08), [], 0.04), -0.08)), faceted(lay(plate([...star(0.92, 0.5, 0.31)].reverse(), 0.16, scaleRgb(soap, 1.2), [], 0.05), -0.22)));
  for (let i = 0; i < 5; i++) {
    const a = 0.31 + (i / 5) * TAU;
    stone.push(...dots([Math.cos(a) * 0.52, -0.3, Math.sin(a) * 0.52], [Math.cos(a), 0, Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)], [0, -1, 0], 0.09, 5, 0.026, pale));
  }
  stone.push(...dots([0, -0.3, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], 0.17, 5, 0.045, pale));
  // the band round its sides: groups by fives between two fillets, no two groups alike in size
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const u: P3 = [dz, 0, -dx];
    for (const y of [0.05, 0.35]) stone.push(bar(dx ? 0.03 : 2.2, 0.035, dx ? 2.2 : 0.03, dx * 1.15, y, dz * 1.15, scaleRgb(soap, 1.16), 0.01));
    for (let i = -2; i <= 2; i++) stone.push(...dots([dx * 1.152 + u[0] * i * 0.42, 0.2, dz * 1.152 + u[2] * i * 0.42], u, [0, 1, 0], [dx, 0, dz], 0.05 + 0.032 * own(i + 7 * dx + 3 * dz, 50), 5, 0.021, pale));
  }
  // the corners the star leaves are not empty: the ice of a hundred thousand years hangs in them
  const ice: Geo[] = [];
  let k = 0;
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i < 15; i++) {
    k++;
    const [u, v] = [own(k, 51), own(k, 52)];
    const [x, z] = [a * (1.12 - 0.62 * u * u), b * (1.12 - 0.62 * v * v)];
    ice.push(icicle(x, 0.02, z, 0.1 + 0.2 * own(k, 53), 0.032 + 0.034 * own(k, 54), k));
  }
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (let i = 0; i < 9; i++) { k++; const t = (i - 4 + own(k, 55) * 0.8) * 0.25; ice.push(icicle(dx * 1.14 + dz * t, 0.03, dz * 1.14 + dx * t, 0.07 + 0.2 * own(k, 56), 0.028, k)); }
  const rimed = shade(join(stone), (x, y, z) => { const n = 0.5 + 0.5 * rough(x * 2.2, y * 3, z * 2.2, 5); const frost = Math.max(0, n - 0.55 + (y > 0.38 ? 0.4 : 0)) * 1.4; return mixRgb(scaleRgb([1, 1, 1], 0.78 + 0.3 * n), [1.7, 1.6, 1.8], Math.min(0.75, frost)); });
  f.body.add(mesh(rimed, stuff('soapstone', { texture: 'elder', gloss: [0.4, 14, 0.4] })), mesh(join(ice), ICE()));
  // the shaft it goes up and down on: five sides, a dot group cut on each every half metre
  const tall = f.high - 0.2;
  const shaft: Geo[] = [faceted(flat(laid(tint(new THREE.CylinderGeometry(0.2, 0.23, tall, 5, 8), scaleRgb(soap, 0.96)))).translate(0, 0.5 + tall / 2, 0))];
  for (let j = 0; j < Math.floor(tall / 0.55); j++) for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * TAU;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    if (own(j * 5 + i, 57) > 0.72) continue;
    shaft.push(...dots([x * 0.178, 0.85 + j * 0.55, z * 0.178], [z, 0, -x], [0, 1, 0], [x, 0, z], 0.055, 5, 0.019, pale));
  }
  f.body.add(mesh(join(shaft), stuff('soapstone', { texture: 'elder', gloss: [0.4, 14, 0.4] })));
  // the star laid across the walls' tops that it is let down through
  const y = f.high + 0.24;
  const arms: Geo[] = [faceted(lay(plate([...star(0.86, 0.72, 0.31)].reverse(), 0.4, soap, [ring(0.3, 5, 0.31, 0.31 + TAU)], 0.06), y))];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    const wall = Math.cos(a) > 0 ? f.walls[1] : f.walls[0];
    const reach = Math.min(2.5 + own(i, 58), (wall + 0.35) / Math.max(0.01, Math.abs(Math.cos(a))));
    const g = hewn(reach - 0.4, 0.34, 0.42, 0.4 + (reach - 0.4) / 2, y, 0, scaleRgb(soap, 0.85 + 0.15 * own(i, 59)), { round: 0.06, wear: 0.02, cell: 0.2, seed: i });
    arms.push(bent(g, (v) => void (v.z *= 1.15 - 0.42 * Math.min(1, v.x / reach))).rotateY(-a));
    for (let j = 0; j < 7; j++) { k++; const t = 0.6 + own(k, 60) * (reach - 0.8); ice.length = 0; arms.push(icicle(Math.cos(a) * t, y - 0.15, Math.sin(a) * t, 0.12 + 0.35 * own(k, 61), 0.035, k)); }
  }
  f.still.add(mesh(join(arms), stuff('soapstone', { texture: 'elder', gloss: [0.4, 14, 0.4] })));
  return {
    pose(m) {
      const grind = m.state === 'warn' ? 0.012 * m.warn * Math.sin(m.time * 63) : 0;
      f.body.rotation.y = grind;
    },
  };
};

// ---- the block of R'lyeh -----------------------------------------------------------------------------------------------------------------

const cyclopean: Build = (f) => {
  const green: Rgb = [0.3, 0.38, 0.33];
  const lift = new THREE.Group(); // it turns about its own middle
  f.body.add(lift);
  lift.position.y = 0.12;
  const wrong = (g: Geo): Geo => bent(g, (v) => { // square where it strikes and nowhere else
    const t = (v.y + 0.3) / 0.85;
    const [x, z] = [v.x, v.z];
    const a = 0.16 * t;
    v.x = (x * Math.cos(a) - z * Math.sin(a)) * (1 - 0.16 * t) + 0.12 * t;
    v.z = (x * Math.sin(a) + z * Math.cos(a)) * (1 + 0.03 * t) - 0.09 * t * (1 + x);
    v.y += t * (0.12 * x - 0.17 * z - 0.12);
  });
  const parts: Geo[] = [hewn(2.3, 0.85, 2.3, 0, 0.125, 0, green, { round: 0.05, wear: 0.03, cell: 0.1, seed: 12, edge: 1.3 })];
  // what is cut in its sides cannot be followed round a corner
  for (const [n, [dx, dz]] of ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).entries()) for (let i = 0; i < 7; i++) {
    const [u0, v0] = [(i - 3) * 0.31, 0.1 + 0.18 * (own(i + n * 9, 62) - 0.5)];
    const pts = Array.from({ length: 6 }, (_, j): P3 => { const t = j / 5; const r = 0.06 + 0.1 * own(i + n * 9, 63) * t; const a = own(i, 64 + n) * 6 + t * (3 + 4 * own(i, 68 + n)); const [u, v] = [u0 + Math.cos(a) * r, v0 + Math.sin(a) * r * 1.7]; return [dx * 1.155 + dz * u, v, dz * 1.155 - dx * u]; });
    parts.push(tube(pts, (t) => 0.024 * (1.1 - 0.7 * t), scaleRgb(green, 0.42), 5, 14));
  }
  const slab = wrong(join(parts));
  shade(slab, (x, y, z) => { const slime = 0.5 + 0.5 * rough(x * 1.9, y * 1.2, z * 1.9, 7); return mixRgb(scaleRgb([1, 1, 1], 0.7 + 0.5 * slime), [0.72, 1.1, 0.62], Math.max(0, slime - 0.45) * 1.5); });
  lift.add(mesh(slab.translate(0, -0.12, 0), stuff('slimed', { texture: 'cyclops', gloss: [0.75, 22, 0.55], vary: 0.2 })));
  // the shells and the weed of the deep on it
  const shells: Geo[] = [];
  for (let i = 0; i < 60; i++) {
    const [a, b, side] = [own(i, 70) * 2 - 1, own(i, 71), i % 5];
    const p: P3 = side === 4 ? [a * 1.0, -0.3, (b * 2 - 1) * 1.0] : side < 2 ? [side ? 1.16 : -1.16, -0.25 + b * 0.55, a] : [a, -0.25 + b * 0.55, side === 2 ? 1.16 : -1.16];
    const out: P3 = side === 4 ? [0, -1, 0] : side < 2 ? [p[0], 0, 0] : [0, 0, p[2]];
    const q = turned([[0.034, 0], [0.026, 0.02], [0.013, 0.034], [0.008, 0.02]], [0.55, 0.55, 0.48], 7).scale(0.8 + own(i, 72), 0.8 + own(i, 72), 0.8 + own(i, 72));
    q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(at(0, 1, 0), at(...out).normalize())).translate(...p);
    shells.push(q);
  }
  // under it, blunt teeth of the same stone, where it was broken from its bed
  lift.add(mesh(wrong(join(shells)).translate(0, -0.12, 0), STONE()));
  const weeds = Array.from({ length: 16 }, (_, i) => {
    const [edge, t] = [i % 4, own(i, 73) * 2 - 1];
    const seat = at(edge < 2 ? (edge ? 1.12 : -1.12) : t, -0.1 + 0.3 * own(i, 74), edge < 2 ? t : edge === 2 ? 1.12 : -1.12);
    const w = strand({ joints: 7, long: 0.45 + 0.75 * own(i, 75), wide: (u) => 0.03 + 0.016 * Math.sin(u * 19 + i), across: edge < 2 ? [0, 0, 1] : [1, 0, 0], curl: (own(i, 76) - 0.5) * 3, drag: 0.07, color: (u, e) => scaleRgb(i % 3 ? [0.26, 0.32, 0.14] : [0.38, 0.22, 0.13], (1.15 - 0.4 * u) * (e ? 1.2 : 0.8)), floor: 0.015 }, stuff('weed', { texture: 'cloth', neutralCloth: true, gloss: [0.6, 18, 0.5] }));
    f.still.add(w.mesh);
    return { w, seat };
  });
  // the walls lean in over it: two horns of the same stone that do not touch it
  const horns = f.walls.map((wall, i) => {
    const k = i ? 1 : -1;
    const g = hewn(wall + 0.6 - 0.55, 0.62, 0.95, 0, 0, 0, scaleRgb(green, 0.85), { round: 0.05, wear: 0.03, cell: 0.16, seed: 20 + i });
    const long = wall + 0.05;
    bent(g, (v) => { const t = 0.5 - (v.x * k) / long; v.y = v.y * (1 - 0.72 * t) - 0.1 * t + 0.35; v.z = v.z * (1 - 0.6 * t) + 0.35 * t * k; });
    return shade(g.translate(k * (wall + 0.35 - long / 2 + 0.25), f.high + 0.25, 0), (x, y, z) => 0.75 + 0.35 * rough(x, y, z, 4));
  });
  f.still.add(mesh(join(horns), stuff('slimed', { texture: 'cyclops', gloss: [0.75, 22, 0.55], vary: 0.2 })));
  const [tx, tz] = [spring(0.8, 0.35), spring(0.7, 0.3)];
  let turn = 0;
  return {
    pose(m) {
      const up = m.state === 'on' ? (m.fallen < 1 ? (1 - m.fallen) ** 2 : Math.min(1, m.haul * 1.5) ** 1.4) : 1;
      const wild = m.state === 'warn' ? m.warn : 0;
      const [gx, gz] = [(0.13 + 0.1 * wild) * Math.sin(m.time * 0.61 + f.seed) + 0.05 * wild * Math.sin(m.time * 17), (0.12 + 0.08 * wild) * Math.cos(m.time * 0.47 + f.seed) + 0.04 * wild * Math.sin(m.time * 23)];
      const [x, z] = m.state === 'on' ? [((tx.at = gx * up), tx.at), ((tz.at = gz * up), tz.at)] : [tx.step(gx, m.dt), tz.step(gz, m.dt)];
      turn = 0.22 * Math.sin(m.time * 0.23 + f.seed) * up - 0.5 * wild * wild * (m.state === 'warn' ? 1 : 0) - (m.state === 'on' && m.fallen < 1 ? 0.5 * (1 - m.fallen) : 0); // it turns the wrong way as it comes, and lands true
      lift.rotation.set(x, turn, z);
      lift.updateMatrix();
      for (const { w, seat } of weeds) {
        O.copy(seat).applyMatrix4(lift.matrix);
        O.y += m.y;
        w.step(O, m.dt);
      }
    },
  };
};

// ---- the harrow on its rope --------------------------------------------------------------------------------------------------------------

const portcullis: Build = (f) => {
  const oak = (k: number): Rgb => scaleRgb([0.4, 0.29, 0.19], 0.75 + 0.4 * own(k, 2));
  const wood: Geo[] = [], iron: Geo[] = [];
  const n = 6;
  const p = (i: number): number => (i - (n - 1) / 2) * 0.43;
  for (let i = 0; i < n; i++) {
    const rim = i === 0 || i === n - 1;
    wood.push(grained(bar(rim ? 0.17 : 0.13, 0.16, 2.3, p(i), 0.08, 0, oak(i), 0.018), 3 + i), grained(bar(2.3, 0.16, rim ? 0.17 : 0.13, 0, 0.24, p(i), oak(i + 8), 0.018), 13 + i));
    for (const e of [-1, 1]) iron.push(bar(rim ? 0.19 : 0.15, 0.18, 0.09, p(i), 0.08, e * 1.11, scaleRgb(RUST, 0.95), 0.01), bar(0.09, 0.18, rim ? 0.19 : 0.15, e * 1.11, 0.24, p(i), scaleRgb(RUST, 0.95), 0.01)); // shod at every end
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { // a tooth through every crossing, and its rove above
    const k = i * n + j;
    const [long, r] = [0.27 + 0.03 * own(k, 3), 0.05 + 0.012 * own(k, 4)];
    const tooth = new THREE.CylinderGeometry(r, 0.006, long, 4, 3).rotateY(Math.PI / 4).translate(p(i), -long / 2 + 0.01, p(j));
    iron.push(shade(faceted(flat(laid(tint(tooth, scaleRgb(IRON, 1.05))))), (_x, y) => (y < -long * 0.62 ? 1.75 : 0.95)), bar(0.13, 0.025, 0.13, p(i), -0.006, p(j), scaleRgb(RUST, 1.05), 0.006), stud([p(i), 0.32, p(j)], [0, 1, 0], 0.036, scaleRgb(IRON, 1.2)));
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) wood.push(grained(tube([[a * 1.0, 0.33, b * 1.0], [a * 0.55, 0.43, b * 0.55], [a * 0.1, 0.5, b * 0.1]], 0.06, oak(a * 2 + b + 30), 6, 6), 6));
  iron.push(turned([[0.001, 0.4], [0.2, 0.42], [0.21, 0.5], [0.15, 0.54], [0.001, 0.55]], scaleRgb(IRON, 0.95), 12), flat(laid(tint(new THREE.TorusGeometry(0.09, 0.028, 7, 14).translate(0, 0.6, 0), scaleRgb(IRON, 1.2)))));
  f.body.add(mesh(join(wood), WOOD()), mesh(join(iron), METAL()));
  // the beams, the sheave over it, and the rope: up out of the ring, along under the ceiling, over a second sheave and down the wall to a windlass
  const side = f.walls[1] > f.walls[0] ? 1 : -1;
  const wall = side > 0 ? f.walls[1] : f.walls[0];
  const xw = side * (wall - 0.2);
  const hemp: Rgb = [0.52, 0.43, 0.29];
  const [low, top] = [2.35, f.high - 0.2];
  f.still.add(mesh(join([...gantry(f, scaleRgb(OAK, 0.65), 1.38, 0.24), grained(bar(0.16, 0.4, 0.3, xw, top + 0.12, 0, scaleRgb(OAK, 0.6), 0.02), 3), ...[-0.24, 0.24].map((z) => grained(bar(0.34, 0.5, 0.07, side * (wall - 0.15), low, z, scaleRgb(OAK, 0.62), 0.015), 4))]), WOOD()));
  const sheave = (r: number): Geo => join([turned([[0.03, -0.045], [r, -0.045], [r * 0.82, 0], [r, 0.045], [0.03, 0.045]], scaleRgb(OAK, 0.85), 16).rotateX(Math.PI / 2), rod([0, 0, -0.1], [0, 0, 0.1], 0.02, IRON, 6), bar(r * 1.2, 0.03, 0.096, 0, r * 0.4, 0, scaleRgb(OAK, 0.6), 0.004)]);
  const wheels = [[0.0, f.high + 0.03, 0.15], [xw - side * 0.02, top, 0.13]].map(([x, y, r]) => { const g = mesh(sheave(r!), WOOD()); g.position.set(x!, y!, 0); f.still.add(g); return g; });
  f.still.add(mesh(join([bar(0.03, 0.34, 0.05, xw, top + 0.02, 0.08, RUST, 0.006), bar(0.03, 0.34, 0.05, xw, top + 0.02, -0.08, RUST, 0.006)]), METAL()));
  const drum = new THREE.Group();
  drum.position.set(side * (wall - 0.2), low, 0);
  const teeth: [number, number][] = Array.from({ length: 24 }, (_, i) => { const a = (Math.floor(i / 2) / 12) * TAU + (i % 2 ? 0.12 : 0); const r = i % 2 ? 0.14 : 0.19; return [Math.cos(a) * r, Math.sin(a) * r]; });
  drum.add(mesh(join([rod([0, 0, -0.2], [0, 0, 0.2], 0.085, scaleRgb(OAK, 0.8), 10)]), WOOD()), mesh(join([plate(teeth, 0.03, scaleRgb(IRON, 1.1), [], 0.008).translate(0, 0, 0.3), bar(0.035, 0.4, 0.03, 0, 0.16, -0.3, RUST, 0.008), rod([0, 0.34, -0.3], [0, 0.34, -0.48], 0.02, OAK, 6), rod([0, 0, -0.34], [0, 0, 0.34], 0.022, IRON, 6)]), METAL()));
  const coils = [0, 1].map((layer) => mesh(cord(Array.from({ length: 40 }, (_, i): P3 => { const a = (i / 40) * TAU * 5; return [Math.cos(a) * (0.105 + layer * 0.05), Math.sin(a) * (0.105 + layer * 0.05), (layer ? 1 : -1) * (-0.15 + (0.3 * i) / 40)]; }), 0.04, scaleRgb(hemp, 0.85 + 0.12 * layer), 44), CLOTH()));
  drum.add(...coils);
  f.still.add(drum);
  const seg = 0.3;
  const length = (): Geo => cord([[0, -0.012, 0], [0.003, seg / 2, 0], [0, seg + 0.012, 0]], 0.047, hemp, 3);
  const drop = hanging(length(), seg, Math.ceil(f.high / seg), CLOTH());
  const run = hanging(length(), seg, Math.ceil((top - low) / seg) + 1, CLOTH());
  f.still.add(drop.root, run.root, mesh(cord([[side * 0.14, f.high + 0.06, 0], [xw * 0.55, f.high - 0.06, 0], [xw, top + 0.15, 0]], 0.045, scaleRgb(hemp, 0.9), 16), CLOTH()));
  // where it is rotten: strands that have parted already, and those that part before it falls
  const rot = low + (top - low) * 0.42;
  const frays = Array.from({ length: 13 }, (_, i) => {
    const early = i < 5;
    const q = strand({ joints: 5, long: 0.12 + 0.2 * own(i, 80), wide: 0.0085, round: true, drag: 0.1, weight: early ? 7 : 5, color: (t, k) => scaleRgb(hemp, (1.2 - 0.3 * t) * (0.7 + 0.5 * k)) }, CLOTH());
    f.still.add(q.mesh);
    return { q, early, y: rot + (own(i, 81) - 0.5) * 0.4, a: own(i, 82) * TAU, when: 0.2 + 0.7 * own(i, 83), gone: false };
  });
  const [foot, head, bow, air] = [at(0, 0, 0), at(0, 0, 0), at(0, 0, 0), at(0, 0, 0)];
  let wound = 0;
  return {
    spots: [[xw - side * 0.05, rot, 0]],
    pose(m) {
      const slack = m.since < 3 ? Math.exp(-m.since * 1.3) : 0;
      const loose = m.state === 'on' && m.fallen >= 1 ? Math.max(0, 1 - m.haul * 7) : 0; // the rope lies slack until the first notches take it up
      foot.set(0, m.y + 0.66, 0);
      head.set(0, f.high + 0.02, 0);
      bow.set(0.34 * loose * Math.cos(m.since * 5) + 0.2 * slack * Math.sin(m.since * 19), 0, 0.3 * loose * Math.sin(m.since * 4.1));
      drop.lay(foot, head, bow, 0.6 * loose);
      foot.set(side * (wall - 0.1 - 0.02), low + 0.02, 0);
      head.set(xw + side * 0.1, top, 0);
      const jerk = m.state === 'warn' ? 0.02 * m.warn * Math.sin(m.time * 55) : 0;
      bow.set(-side * (0.22 * loose + 0.16 * slack * Math.abs(Math.sin(m.since * 15))) + jerk, 0, 0.26 * loose * Math.sin(m.since * 3) + 0.3 * slack * Math.sin(m.since * 17) + jerk);
      run.lay(foot, head, bow, 0.5 * slack);
      wound = (f.hang - m.y) / 0.13;
      drum.rotation.z = side * wound - (m.state === 'warn' ? 0.08 * m.warn * m.warn : 0) + 0.06 * m.tug;
      coils[1]!.visible = m.y > f.hang * 0.55;
      wheels.forEach((w, i) => void (w.rotation.z = (i ? 1 : -1) * -side * wound * 0.9));
      for (const q of frays) {
        if (!q.early && !q.gone) {
          if (m.state === 'warn' && m.warn > q.when) {
            q.gone = true;
            q.q.shove((i) => [-side * 0.03 * i, 0.05 * i, 0.04 * i * Math.sin(q.a)]);
          }
        } else if (!q.early && m.state === 'idle') q.gone = false;
        q.q.mesh.visible = q.early || q.gone;
        const t = (q.y - low) / (top - low);
        const s = Math.sin(Math.PI * t);
        O.set(foot.x + (head.x - foot.x) * t + bow.x * s + Math.cos(q.a) * 0.04, q.y, bow.z * s + Math.sin(q.a) * 0.04);
        air.set(Math.cos(q.a) * 4, 3 + 2 * Math.sin(m.time * 1.7 + q.a), Math.sin(q.a) * 4);
        if (q.q.mesh.visible) q.q.step(O, m.dt, air);
      }
    },
  };
};

// ---- the plinth --------------------------------------------------------------------------------------------------------------------------

/** A square moulding: `profile` gives how far out its face stands at each height, its corners mitred. */
function moulded(profile: readonly (readonly [half: number, y: number])[], c: Rgb, cells = 8): Geo {
  const pos: number[] = [];
  for (let side = 0; side < 4; side++) for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < cells; j++) {
    const [[a, y0], [b, y1]] = [profile[i]!, profile[i + 1]!];
    const [t0, t1] = [(j / cells) * 2 - 1, ((j + 1) / cells) * 2 - 1];
    const turn = (x: number, y: number, z: number): P3 => (side === 0 ? [x, y, z] : side === 1 ? [z, y, -x] : side === 2 ? [-x, y, -z] : [-z, y, x]);
    const q = [turn(t0 * a, y0, a), turn(t1 * a, y0, a), turn(t1 * b, y1, b), turn(t0 * b, y1, b)];
    pos.push(...q[0]!, ...q[1]!, ...q[2]!, ...q[0]!, ...q[2]!, ...q[3]!);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return laid(tint(g, c));
}

/** A hand of stone that reaches from `o` along `way`, its fingers spread by `open` and hooked by `hook`; `k` its size. */
function hand(o: P3, way: P3, roll: number, open: number, hook: number, k: number, c: Rgb): ReturnType<typeof lump>[] {
  const q = new THREE.Quaternion().setFromUnitVectors(at(0, 0, 1), at(...way).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(at(0, 0, 1), roll));
  const p = (x: number, y: number, z: number): S3 => { const v = at(x * k, y * k, z * k).applyQuaternion(q); return [o[0] + v.x, o[1] + v.y, o[2] + v.z]; };
  const soft = (d: Field, melt: number): ReturnType<typeof lump> => lump(d, c, melt * k);
  const out = [soft(limbOf(p(0, 0, -0.2), p(0, 0, 0.12), 0.085 * k, 0.05 * k), 0.08), soft(rope([p(-0.035, 0, 0.12), p(-0.04, -0.005, 0.24)], [0.045 * k, 0.045 * k]), 0.05), soft(rope([p(0.03, 0, 0.12), p(0.04, -0.005, 0.24)], [0.045 * k, 0.045 * k]), 0.05)];
  for (let i = 0; i < 4; i++) {
    const [x, s] = [(i - 1.5) * 0.037, (i - 1.5) * open];
    const long = [0.85, 1, 0.96, 0.76][i]!;
    out.push(soft(rope([p(x, 0, 0.23), p(x + s * 0.09, -0.012 - hook * 0.03, 0.23 + 0.11 * long), p(x + s * 0.14, -0.02 - hook * 0.12, 0.23 + 0.17 * long), p(x + s * 0.15, -0.03 - hook * 0.2, 0.23 + 0.18 * long)], [0.024 * k, 0.021 * k, 0.019 * k, 0.013 * k]), 0.02));
  }
  out.push(soft(rope([p(-0.05, 0, 0.13), p(-0.12, -0.02, 0.2), p(-0.15, -0.05 - hook * 0.04, 0.27)], [0.032 * k, 0.025 * k, 0.016 * k]), 0.03));
  return out;
}

const plinth: Build = (f) => {
  const white: Rgb = [0.74, 0.72, 0.68];
  const MARBLE = (): THREE.ShaderMaterial => stuff('marble', { texture: 'marble', gloss: [0.35, 24, 0.3] });
  const mould = moulded([[0.001, 0.0], [1.15, 0.0], [1.15, 0.13], [1.12, 0.15], [1.1, 0.15], [1.08, 0.175], [1.03, 0.2], [0.99, 0.215], [0.97, 0.215], [0.97, 0.36], [1.0, 0.36], [1.03, 0.385], [1.09, 0.41], [1.13, 0.43], [1.13, 0.54], [0.001, 0.55]], white, 10);
  const work: Geo[] = [mould];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (let i = 0; i < 9; i++) { // the band of its die: a key pattern, broken here and there
    if (own(i + dx * 3 + dz * 7, 90) > 0.86) continue;
    const u = (i - 4) * 0.215;
    for (const [a, b, w, h] of [[-0.05, 0, 0.022, 0.1], [0, 0.04, 0.12, 0.022], [0.05, 0.01, 0.022, 0.08], [0.02, -0.022, 0.075, 0.022]] as const) work.push(bar(dx ? 0.02 : w, h, dx ? w : 0.02, dx * 0.975 + dz * (u + a), 0.287 + b, dz * 0.975 + dx * (u + a), scaleRgb(white, 1.08), 0.005));
  }
  shade(join(work), () => 1);
  const stone = shade(join(work), (x, y, z) => { const n = rough(x * 1.7, y * 2.5, z * 1.7, 3); const vein = Math.abs(rough(x * 1.3 + 4, y * 1.3, z * 1.3, 9)) < 0.045 ? 0.55 : 1; return mixRgb(scaleRgb([1, 1, 1], (0.9 + 0.12 * n) * vein), [0.78, 0.68, 0.52], Math.max(0, n) * 0.55); });
  f.body.add(mesh(stone, MARBLE()));
  // what was on it: roughed out of the block, and never let go of it
  const c: Rgb = [0.78, 0.755, 0.71];
  const raw = scaleRgb(c, 0.86);
  const masses = [
    lump(chipped(brick([0, -0.0, 0], [1.1, 0.07, 1.1], 0.03), 0.03, 7, 2), raw, 0.02),
    lump(chipped(egg([0.05, -0.02, 0.02], [0.5, 0.2, 0.42]), 0.04, 6, 5), raw, 0.1),
    // a face, half out: brow, nose, the hollow of a cheek, a mouth that is open
    lump(egg([0.02, -0.13, 0.0], [0.17, 0.15, 0.22]), c, 0.05), lump(egg([0.02, -0.225, -0.075], [0.13, 0.04, 0.035]), c, 0.04), lump(rope([[0.02, -0.24, -0.06], [0.02, -0.285, 0.01], [0.02, -0.262, 0.03]], [0.02, 0.026, 0.03]), c, 0.03), lump(egg([0.02, -0.235, 0.15], [0.06, 0.035, 0.03]), c, 0.03),
    { ...lump(egg([-0.05, -0.262, -0.03], [0.036, 0.03, 0.024]), scaleRgb(c, 0.35), 0.015), cut: true }, { ...lump(egg([0.09, -0.262, -0.03], [0.036, 0.03, 0.024]), scaleRgb(c, 0.35), 0.015), cut: true }, { ...lump(egg([0.02, -0.26, 0.095], [0.042, 0.05, 0.03]), scaleRgb(c, 0.25), 0.015), cut: true },
    ...hand([-0.72, -0.02, -0.62], [0.1, -1, 0.15], 0.4, 0.55, 0.6, 0.72, c), ...hand([0.76, -0.02, -0.55], [-0.25, -1, 0.1], 2.4, 0.6, 0.8, 0.72, c), ...hand([0.62, -0.02, 0.7], [0.05, -1, -0.2], 4.0, 0.5, 0.7, 0.74, c), ...hand([-0.66, -0.02, 0.66], [0.15, -1, 0], 5.6, 0.65, 0.5, 0.72, c),
    ...hand([-0.42, -0.02, 0.1], [0.2, -1, 0.3], 1.5, 0.4, 1.1, 0.66, c), ...hand([0.36, -0.02, -0.86], [0, -1, 0.1], 3.1, 0.5, 0.9, 0.7, c), ...hand([-0.05, -0.02, 0.85], [-0.2, -1, 0], 0.9, 0.6, 0.7, 0.7, c), ...hand([0.95, -0.02, 0.1], [-0.1, -1, 0.1], 5, 0.5, 0.6, 0.7, c), ...hand([-0.98, -0.02, 0.02], [0.1, -1, 0], 2, 0.5, 0.8, 0.7, c),
  ];
  f.body.add(mesh(carved(masses, 0.026), MARBLE()));
  // slings round it, and the tackle it was hoisted by
  const hemp: Rgb = [0.6, 0.5, 0.34];
  const slings = [-0.86, 0.86].map((z) => cord([[-1.02, 0.56, z], [-1.17, 0.5, z], [-1.18, 0.2, z], [-1.17, -0.02, z], [-1.1, -0.05, z], [0, -0.055, z], [1.1, -0.05, z], [1.17, -0.02, z], [1.18, 0.2, z], [1.17, 0.5, z], [1.02, 0.56, z]], 0.032, hemp, 34));
  const pads = [-0.86, 0.86].flatMap((z) => [-1, 1].map((k) => bar(0.05, 0.16, 0.2, k * 1.17, 0.07, z, [0.55, 0.5, 0.4], 0.02)));
  f.body.add(mesh(join([...slings, ...pads]), CLOTH()));
  f.still.add(mesh(join(gantry(f, [0.5, 0.42, 0.32], 1.42, 0.2)), WOOD()));
  const seg = 0.4;
  const geo = cord([[0, -0.012, 0], [0, seg / 2, 0], [0, seg + 0.012, 0]], 0.03, hemp, 5);
  const ropes = [-1, 1].flatMap((a) => [-1, 1].map((b) => {
    const r = hanging(geo, seg, Math.ceil(f.high / seg), CLOTH());
    f.still.add(r.root);
    return { r, a, b, k: own(a * 2 + b, 91) };
  }));
  const blocks: Geo[] = ropes.flatMap(({ a, b }) => [turned([[0.02, -0.05], [0.1, -0.04], [0.08, 0], [0.1, 0.04], [0.02, 0.05]], [0.42, 0.3, 0.2], 12).rotateX(Math.PI / 2).translate(a, f.high + 0.03, b * 0.86), bar(0.03, 0.2, 0.14, a, f.high + 0.0, b * 0.86, scaleRgb(IRON, 0.9), 0.008)]);
  f.still.add(mesh(join(blocks), METAL()));
  const [foot, head, bow] = [at(0, 0, 0), at(0, 0, 0), at(0, 0, 0)];
  const [tx, tz] = [spring(1.3, 0.16), spring(1.1, 0.16)];
  return {
    pose(m) {
      const loose = m.state === 'on' && m.fallen >= 1 ? Math.max(0, 1 - m.haul * 7) : 0;
      const whip = m.since < 3 ? Math.exp(-m.since * 2.2) : 0;
      const lying = m.state === 'on' && m.fallen >= 1 && m.haul < 0.02;
      const [gx, gz] = lying ? [0, 0] : m.state === 'warn' ? [0.05 * m.warn * Math.sin(m.time * 9), 0.07 * Math.min(1, m.warn * 2.2)] : [0.006 * Math.sin(m.time * 0.7), 0.006 * Math.cos(m.time * 0.9)]; // one of its ropes gives first
      f.body.rotation.x = m.state === 'on' && m.fallen < 1 ? tx.at * (1 - m.fallen) : lying ? (tx.at = 0) : tx.step(gx + 0.02 * m.tug, m.dt);
      f.body.rotation.z = m.state === 'on' && m.fallen < 1 ? tz.at * (1 - m.fallen) : lying ? (tz.at = 0) : tz.step(gz, m.dt);
      ropes.forEach(({ r, a, b, k }) => {
        foot.set(a * 1.02, m.y + 0.56 + a * 1.02 * f.body.rotation.z, b * 0.86);
        head.set(a, f.high, b * 0.86);
        const p = k * 5;
        bow.set(0.26 * loose * Math.cos(p) + 0.24 * whip * Math.sin(m.since * (15 + 5 * k) + p), 0, 0.26 * loose * Math.sin(p) + 0.18 * whip * Math.sin(m.since * (18 - 4 * k)));
        r.lay(foot, head, bow, 0.7 * whip);
      });
    },
  };
};

export const SLABS = { press, fivefold, cyclopean, portcullis, plinth } as const;
