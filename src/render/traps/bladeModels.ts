/**
 * What swings (2026-12-31; blades.ts swings it). A bell's clapper in the choir and the belfry, forged and rusted, bright only where it has struck, under a headstock
 * whose straps hold no bell; an arm of the Great Race's in the archives, two bones of bronze and a nipper of a metal no one has named, worked by toothed wheels; a pair
 * of moons of black steel on a haft of long bones, bound in the yellow silk of the thing that sits in the monastery of Leng; and in the old captain's house the lead that
 * hangs in each of his bottles, as large as a man, with what is left of the bottle. Everything that strikes fills what is struck: half a metre every way from its middle,
 * from the knee to the breast. Render only.
 */

import * as THREE from 'three';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { tint } from '../meshKit';
import { bar, bent, BRONZE, CLOTH, cord, flat, grained, IRON, join, laid, LEAD, mesh, METAL, OAK, own, plate, ring, rod, ROPE, rough, RUST, shade, stud, stuff, tube, turned, WOOD, type Geo, type P3 } from './kit';
import { hanging, spring, strand, type Strand } from './sway';

/** What a blade is built with: its frame's origin is the pivot, x along the swing, y up, z across it. */
export interface BladeFrame {
  still: THREE.Group; // what does not swing
  arm: THREE.Group; // what turns about the pivot, and all it strikes with
  long: number; // metres from the pivot to the middle of what strikes
  walls: readonly [number, number]; // how far it is to the walls, along -x and along +x
  over: number; // metres from the pivot up to the ceiling
  seed: number;
}
/** `angle` radians it hangs out along x, `way` -1..1 how fast it goes, and which way. */
export type Pose = (angle: number, way: number, time: number, dt: number) => void;

const TAU = Math.PI * 2;
const pin = new THREE.Vector3();
const air = new THREE.Vector3();
/** A point of the arm's own (x, y, z), where it is in the frame when the arm hangs out by `angle`. */
const onArm = (out: THREE.Vector3, x: number, y: number, z: number, angle: number): THREE.Vector3 => out.set(x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z);

/** A beam from wall to wall along the swing, `h` × `d`, its middle `y` under the pivot and `z` before it. */
const crossbeam = (f: BladeFrame, h: number, d: number, y: number, z: number, c: Rgb): Geo => {
  const [a, b] = [f.walls[0] + 0.08, f.walls[1] + 0.08];
  return grained(bar(a + b, h, d, (b - a) / 2, y, z, c, 0.025), 3 + Math.round(z * 10));
};

/** A turned thing's outline drawn round through its points: what is as large as a man's chest shows every flat of it. */
const roundly = (outline: [number, number][], per = 4): [number, number][] => {
  const line = new THREE.CatmullRomCurve3(outline.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  return line.getPoints((outline.length - 1) * per).map((v): [number, number] => [Math.max(0, v.x), v.y]);
};

/** Iron as it was forged: dented, scaled with rust in its hollows, `bright` where it is worn. */
const forged = (g: Geo, seed: number, bright: (x: number, y: number, z: number) => number, dent = 0.008): Geo => {
  bent(g, (v) => {
    const k = rough(v.x * 2.4, v.y * 2.1, v.z * 2.4, seed) * dent;
    const r = Math.hypot(v.x, v.z) || 1;
    v.x += (v.x / r) * k;
    v.z += (v.z / r) * k;
  });
  return shade(g, (x, y, z) => {
    const old = 0.5 + 0.5 * rough(x * 3.1 + 2, y * 2.3, z * 3.1, seed + 4);
    const worn = Math.min(1, Math.max(0, bright(x, y, z)));
    const c = mixRgb([1, 0.98, 0.95], [1.12, 0.78, 0.56], old * (1 - worn));
    return scaleRgb(c, (0.78 + 0.3 * old) * (1 + 0.95 * worn));
  });
};

export function clapper(f: BladeFrame): Pose {
  const c: Rgb = [0.4, 0.375, 0.35];
  const L = f.long;
  // the shaft with its eye, the ball, and the flight under it that a founder leaves to steady the swing
  const ball = turned(roundly([[0, -0.5], [0.085, -0.5], [0.125, -0.47], [0.12, -0.42], [0.1, -0.385], [0.17, -0.35], [0.3, -0.27], [0.395, -0.15], [0.435, 0], [0.4, 0.14], [0.31, 0.26], [0.2, 0.34], [0.15, 0.4], [0.135, 0.46], [0.1, 0.52]]), c, 52).translate(0, -L, 0);
  const shaft = turned([[0.1, -L + 0.5], [0.085, -L + 0.8], [0.072, -L + 1.5], [0.064, -L * 0.55], [0.07, -L * 0.52], [0.062, -L * 0.48], [0.056, -L * 0.25], [0.06, -0.42], [0.095, -0.36], [0.1, -0.3], [0.06, -0.22]], c, 10);
  const eye = flat(laid(tint(new THREE.TorusGeometry(0.12, 0.042, 8, 16).scale(1, 1.25, 1).translate(0, -0.1, 0), c)));
  const struck = (x: number, y: number, z: number): number => 1.5 - Math.hypot(Math.abs(x) - 0.43, (y + L) * 0.9, z) / 0.17;
  f.arm.add(mesh(join([
    forged(ball, f.seed % 50, struck, 0.014), forged(shaft, 3, () => 0, 0.006), forged(eye, 5, (_x, y) => (y > 0 ? 1 : 0), 0.004),
    ...[0.27, 0.315].map((y, i) => forged(flat(laid(tint(new THREE.TorusGeometry(i ? 0.268 : 0.312, 0.015, 5, 26).rotateX(Math.PI / 2).translate(0, y - L, 0), c))), 7, () => 0.25, 0.004)),
  ]), METAL()));
  // the leather it was hung in, wound about the eye and riveted
  const leather: Rgb = [0.34, 0.2, 0.12];
  const wound = [-1, 0, 1].map((k) => tube(Array.from({ length: 9 }, (_, i): P3 => { const a = (i / 8) * TAU; return [Math.sin(a) * 0.1 + 0.01 * k, -0.06 + Math.cos(a) * 0.17, k * 0.055 + 0.012 * Math.sin(a * 2)]; }), 0.036, scaleRgb(leather, 0.85 + 0.12 * k), 6, 20));
  f.arm.add(mesh(join(wound), CLOTH()));

  // the headstock, on its gudgeons between two beams; its straps are empty
  const yoke = new THREE.Group();
  f.still.add(yoke);
  const oak = scaleRgb(OAK, 0.9);
  const stock = grained(bar(0.3, 0.26, 1.02, 0, 0.0, 0, oak, 0.05), 5);
  const straps: Geo[] = [];
  for (const z of [-0.36, -0.2, 0.2, 0.36]) {
    straps.push(bar(0.33, 0.29, 0.055, 0, 0, z, scaleRgb(RUST, 0.85), 0.012));
    for (const x of [-0.17, 0.17]) straps.push(bar(0.02, 0.3 + 0.14 * own(z * 50, 3), 0.045, x, -0.24, z, scaleRgb(IRON, 0.85), 0.006), stud([x * 1.06, -0.04, z], [x, 0, 0], 0.024, IRON));
  }
  straps.push(rod([0, 0, -0.78], [0, 0, 0.78], 0.045, scaleRgb(IRON, 1.2), 10));
  yoke.add(mesh(stock, WOOD()), mesh(join(straps), METAL()));
  const frame = [-0.68, 0.68].map((z) => crossbeam(f, 0.24, 0.2, f.over - 0.12, z, scaleRgb(OAK, 0.7)));
  f.still.add(mesh(join(frame), WOOD()), mesh(join([-0.68, 0.68].flatMap((z) => [ // the bearings the gudgeons lie in
    bar(0.26, 0.05, 0.23, 0, -0.06, z, scaleRgb(IRON, 0.8), 0.01), ...[-1, 1].map((k) => bar(0.05, 0.3, 0.12, k * 0.11, 0.06, z + Math.sign(z) * 0.06, scaleRgb(RUST, 0.8), 0.012)),
  ])), METAL()));
  // the ringer's rope, its woollen grip rotted to rags, still made fast to the headstock's end; and one of the straps' chains
  const tail = strand({ joints: 9, long: 1.75, wide: (t) => (t > 0.42 && t < 0.86 ? 0.042 + 0.012 * Math.sin(t * 60) : 0.016), round: true, color: (t, k) => (t > 0.42 && t < 0.86 ? scaleRgb(Math.floor(t * 22) % 3 ? [0.52, 0.47, 0.4] : [0.45, 0.13, 0.1], 0.75 + 0.35 * k) : scaleRgb(ROPE, 0.7 + 0.4 * ((k + t * 9) % 1))), drag: 0.02 }, CLOTH());
  const rags = [0, 1, 2].map((i) => strand({ joints: 4, long: 0.3 + 0.13 * i, wide: 0.024, across: [1, 0, 0.4 * i], curl: 1, color: (t) => scaleRgb(leather, 1 - 0.4 * t), drag: 0.05 }, CLOTH()));
  f.still.add(tail.mesh, ...rags.map((r) => r.mesh));
  const late = spring(0.5, 0.2);
  return (angle, way, _time, dt) => {
    yoke.rotation.z = late.step(angle * 0.34, dt);
    tail.step(onArm(pin, 0.14, -0.13, 0.46, yoke.rotation.z), dt);
    air.set(-way * 5, 0, 0);
    rags.forEach((r, i) => r.step(onArm(pin, 0.05 * (i - 1), -0.25, 0.09 - 0.09 * i, angle), dt, air));
  };
}

/** A toothed wheel about z: `n` teeth, its web pierced. */
function wheel(r: number, n: number, thick: number, c: Rgb, holes = 5): Geo {
  const rim: [number, number][] = [];
  for (let i = 0; i < n; i++) for (const [t, q] of [[0.02, 0.86], [0.2, 1], [0.44, 1], [0.62, 0.86]] as const) { const a = ((i + t) / n) * TAU; rim.push([Math.cos(a) * r * q, Math.sin(a) * r * q]); }
  const cut = Array.from({ length: holes }, (_, i) => ring(r * 0.17, 9, 0, TAU, Math.cos((i / holes) * TAU) * r * 0.5, Math.sin((i / holes) * TAU) * r * 0.5).reverse());
  return join([
    shade(plate(rim, thick, c, cut), (x, y) => (Math.hypot(x, y) > r * 0.84 ? 1.35 : 0.82 + 0.2 * rough(x * 4, y * 4, 0, n))),
    turned([[0.001, -thick], [r * 0.24, -thick], [r * 0.26, -thick * 0.7], [r * 0.26, thick * 0.7], [r * 0.2, thick], [0.001, thick]], scaleRgb(c, 1.15), 14).rotateX(Math.PI / 2),
  ]);
}

const LUNAR: Rgb = [0.56, 0.55, 0.62]; // the archive's metal: neither silver nor steel, a little violet
/** One leaf of the nipper: a broad shell, hinged at its head, bellied out and in again to a point; its rims ground bright. */
function leaf(long: number, belly: number, half: number): Geo {
  const [n, w] = [12, 6];
  const at: number[] = [], col: number[] = [];
  const point = (u: number, v: number, skin: number): P3 => { // v 0..1 down it, u -1..1 across it
    const out = 0.1 + belly * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.06)) ** 0.85 - 0.1 * v ** 4;
    const spread = half * Math.sin(Math.PI * (0.16 + 0.84 * v) * 0.98) ** 0.75 * (1 - 0.35 * v ** 3) + 0.012;
    const a = (u * spread) / Math.max(0.12, out * 1.05);
    const r = out - skin * 0.03 * (1 - Math.abs(u)) * (1 - 0.6 * v) - 0.04 * (1 - Math.cos(a));
    return [Math.cos(a) * r, -v * long, Math.sin(a) * r];
  };
  const paint = (u: number, v: number, skin: number): Rgb => {
    const edge = Math.max(0, (Math.abs(u) - 0.72) / 0.28, (v - 0.9) / 0.1);
    const rib = Math.abs(u) < 0.12 && v < 0.8 ? 0.72 : 1;
    return scaleRgb(mixRgb(LUNAR, [0.92, 0.93, 1], Math.min(1, edge * 0.9)), (skin ? 0.42 : 0.92) * rib * (0.92 + 0.12 * Math.sin(v * 30 + Math.cos(u * 3) * 2)));
  };
  for (const skin of [0, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) {
    const [u0, u1, v0, v1] = [(j / w) * 2 - 1, ((j + 1) / w) * 2 - 1, i / n, (i + 1) / n];
    const q: [number, number][] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const k of skin ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      at.push(...point(...q[k]!, skin));
      col.push(...paint(...q[k]!, skin));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return flat(laid(g));
}

export function machine(f: BladeFrame): Pose {
  const L = f.long;
  const old = (x: number, y: number, z: number): Rgb => { const k = 0.5 + 0.5 * rough(x * 2.6, y * 2.2, z * 2.6, 9); return k > 0.52 ? [0.62, 1.16, 1.75] : scaleRgb([1, 1, 1], 0.85 + 0.35 * k); }; // (bronze times this is verdigris)
  const bronze = (g: Geo): Geo => shade(g, old);
  // two cheeks let into the vault, and between them the wheels that work it
  const cheek: [number, number][] = [[-0.86, 0.1], [-0.9, -0.14], [-0.74, -0.34], [-0.42, -0.42], [-0.26, -0.56], [0, -0.62], [0.26, -0.56], [0.42, -0.42], [0.74, -0.34], [0.9, -0.14], [0.86, 0.1]];
  f.still.add(mesh(join([
    ...[-0.25, 0.25].map((z) => bronze(plate([...cheek].reverse(), 0.07, BRONZE, [ring(0.17, 14, 0, TAU, -0.55, -0.1).reverse(), ring(0.17, 14, 0, TAU, 0.55, -0.1).reverse()], 0.02).translate(0, 0, z))),
    ...[-0.31, 0.31].flatMap((z) => [...cheek.slice(1, -1).map(([x, y]) => stud([x * 0.9, y * 0.86, z * 0.93], [0, 0, z], 0.032, scaleRgb(BRONZE, 1.3))),
      // the curved letters of the Race, let into the bronze in the archive's metal
      ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => tube(Array.from({ length: 6 }, (_, j): P3 => [k * (0.12 + 0.09 * i) + 0.03 * Math.sin(j * (1.1 + own(i, 60)) + i), -0.34 + 0.032 * j - 0.03 * i, z * 0.945]), 0.0085, LUNAR, 4, 14)))]),
    bronze(plate(ring(0.36, 10), 0.6, scaleRgb(BRONZE, 0.7)).rotateX(Math.PI / 2).translate(-0.98, 0.0, 0)), bronze(plate(ring(0.36, 10), 0.6, scaleRgb(BRONZE, 0.7)).rotateX(Math.PI / 2).translate(0.98, 0.0, 0)),
  ]), METAL()));
  const great = mesh(bronze(wheel(0.44, 20, 0.1, BRONZE, 6)), METAL());
  const small = [-1, 1].map((k) => { const g = mesh(wheel(0.2, 9, 0.12, LUNAR, 3), METAL()); g.position.set(k * 0.6, -0.1, 0); f.still.add(g); return g; });
  const outer = [-1, 1].map((k) => { const g = mesh(bronze(wheel(0.3, 14, 0.05, BRONZE, 4)), METAL()); g.position.set(k * 0.6, -0.1, 0.36 * k); f.still.add(g); return g; });
  f.still.add(great);
  // the upper bone: two bowed ribs and what ties them; the lower, a fluted horn; each turns at the elbow
  const [la, lb] = [L * 0.45, L * 0.55 - 0.5];
  const upper = new THREE.Group();
  const rib = (k: number): P3[] => [[k * 0.05, -0.05, 0], [k * 0.17, -la * 0.28, 0], [k * 0.15, -la * 0.66, 0], [k * 0.06, -la + 0.02, 0]];
  upper.add(mesh(join([
    ...[-1, 1].flatMap((k) => [-0.075, 0.075].map((z) => bronze(tube(rib(k).map(([x, y]): P3 => [x, y, z]), 0.036, scaleRgb(BRONZE, 1.1), 6, 16)))),
    ...[0.2, 0.36, 0.52, 0.68, 0.84].flatMap((t, i) => [bar(0.3 - Math.abs(t - 0.45) * 0.3, 0.05, 0.2, 0, -la * t, 0, scaleRgb(BRONZE, 0.75 + 0.1 * (i % 2)), 0.012)]),
    rod([0, -0.1, 0], [0, -la, 0], 0.03, LUNAR, 8), turned([[0.001, -0.13], [0.15, -0.13], [0.17, -0.1], [0.17, 0.1], [0.15, 0.13], [0.001, 0.13]], LUNAR, 18).rotateX(Math.PI / 2).translate(0, -la, 0),
    ...[-0.14, 0.14].map((z) => bronze(turned([[0.001, 0], [0.11, 0], [0.09, 0.05], [0.001, 0.06]], BRONZE, 12).rotateX((Math.PI / 2) * Math.sign(z)).translate(0, -la, z))),
  ]), METAL()));
  const lower = new THREE.Group();
  const horn = turned([[0.07, -lb], [0.1, -lb + 0.05], [0.085, -lb + 0.14], [0.075, -lb * 0.7], [0.095, -lb * 0.42], [0.135, -lb * 0.2], [0.1, -0.12], [0.06, 0]], scaleRgb(BRONZE, 1.05), 20);
  shade(horn, (x, y, z) => { const k = Math.cos(Math.atan2(z, x) * 10); return y < -lb + 0.16 ? 1.2 : 0.78 + 0.34 * k; });
  lower.add(mesh(join([bronze(horn), ...[0.3, 0.42, 0.72].map((t) => flat(laid(tint(new THREE.TorusGeometry(0.075 + (t < 0.6 ? 0.05 : 0.015), 0.017, 6, 18).rotateX(Math.PI / 2).translate(0, -lb * t, 0), LUNAR))))]), METAL()));
  // the nipper: four leaves about a boss, that part as it hangs at the end of its swing and shut as it passes
  const claw = new THREE.Group();
  claw.add(mesh(join([turned([[0.02, -0.2], [0.07, -0.14], [0.17, -0.06], [0.2, 0], [0.18, 0.05], [0.1, 0.1], [0.07, 0.16]], scaleRgb(BRONZE, 1.15), 16), ...ring(0.17, 4, Math.PI / 4, Math.PI / 4 + TAU).map(([x, z]) => stud([x * 1.1, 0, z * 1.1], [x, 0, z], 0.045, LUNAR))]), METAL()));
  const leaves = Array.from({ length: 4 }, (_, i) => {
    const turn = new THREE.Group();
    turn.rotation.y = Math.PI / 4 + (i * Math.PI) / 2;
    const hinge = new THREE.Group();
    hinge.position.set(0.05, 0, 0);
    hinge.add(mesh(leaf(0.98, 0.36, 0.33), METAL()));
    turn.add(hinge);
    claw.add(turn);
    return hinge;
  });
  f.still.add(upper, lower, claw);
  const [elbow, wrist, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [bend, gape, nod] = [spring(1.1, 0.3), spring(3.2, 0.32, 0.2), spring(1.4, 0.22)];
  return (angle, way, _time, dt) => {
    onArm(wrist, 0, -L + 0.48, 0, angle);
    const e = bend.step(-way * 0.26, dt);
    elbow.copy(wrist).multiplyScalar(la / (la + lb));
    elbow.x += e * Math.cos(angle);
    elbow.y += e * Math.sin(angle);
    upper.rotation.z = Math.atan2(elbow.x, -elbow.y);
    upper.scale.y = elbow.length() / la;
    d.subVectors(wrist, elbow);
    lower.position.copy(elbow);
    lower.rotation.z = Math.atan2(d.x, -d.y);
    lower.scale.y = d.length() / lb;
    claw.position.copy(wrist);
    claw.rotation.z = angle * 0.8 + nod.step(way * 0.1, dt);
    const open = gape.step(0.3 * (1 - Math.abs(way)) ** 1.5, dt);
    for (const h of leaves) h.rotation.z = open;
    great.rotation.z = upper.rotation.z * 2.4;
    small.forEach((g) => void (g.rotation.z = -great.rotation.z * 2.2 + 0.17));
    outer.forEach((g, i) => void (g.rotation.z = great.rotation.z * (i ? 1.5 : -1.5)));
  };
}

const SILK: Rgb = [0.72, 0.53, 0.14];
/** A long bone from (0, y0) down to (0, y1): two heads and a shaft between. */
const longBone = (y0: number, y1: number, r: number, c: Rgb, seed: number): Geo => {
  const n = 14;
  const g = tube(Array.from({ length: 6 }, (_, i): P3 => [0.018 * Math.sin(i * 1.3 + seed), y0 + ((y1 - y0) * i) / 5, 0.012 * Math.cos(i * 1.7 + seed)]), (t) => r * (0.66 + 0.75 * Math.abs(t * 2 - 1) ** 5 + 0.05 * Math.sin(t * 17 + seed)), c, 9, n);
  const knobs = [-1, 1].flatMap((k) => [y0, y1].map((y) => flat(laid(tint(new THREE.SphereGeometry(r * 0.92, 9, 7).scale(1, 0.8, 0.9).translate(k * r * 0.62, y, 0), c)))));
  return shade(join([g, ...knobs]), (x, y, z) => 0.8 + 0.3 * rough(x * 5, y * 1.4, z * 5, seed) - (Math.abs(Math.sin(y * 9 + seed)) > 0.985 ? 0.3 : 0));
};

/** A moon of black steel, horns up, its rim ground bright: `R` to its edge. */
function moon(R: number, seed: number): Geo {
  const tip = [0.41 / 0.5, 0.284 / 0.5];
  const a1 = Math.atan2(tip[1]!, tip[0]!);
  const b1 = Math.atan2(tip[1]! - 0.4, tip[0]!);
  const outer = (k: number): [number, number][] => ring(R * k, 30, Math.PI - a1, TAU + a1);
  const inner = ring(R * 0.84, 24, Math.PI - b1, TAU + b1, 0, R * 0.4).reverse();
  const body = shade(plate([...outer(0.94), ...inner], 0.05, [0.3, 0.31, 0.34], [], 0.018), (x, y) => 0.8 + 0.35 * rough(x * 3, y * 3, seed, seed));
  const hone = shade(plate([...outer(1), ...ring(R * 0.9, 30, Math.PI - a1 * 0.9, TAU + a1 * 0.9).reverse()], 0.022, [0.8, 0.82, 0.84], [], 0.009), (x, y) => (rough(x * 9, y * 9, 2, seed) > 0.62 ? 0.5 : 0.9 + 0.2 * own(Math.round(Math.atan2(y, x) * 14), seed)));
  // what is cut in it: a row of small moons, waxing
  const marks = [-2, -1, 0, 1, 2].flatMap((i) => [-1, 1].map((side) => flat(laid(tint(new THREE.TorusGeometry(0.026, 0.0065, 4, 10, Math.PI * 1.3).rotateZ(i * 0.5 + 2.4).translate(Math.sin(i * 0.3) * R * 0.7, -Math.cos(i * 0.3) * R * 0.7, side * 0.026), [0.66, 0.5, 0.2])))));
  return join([body, hone, ...marks]);
}

export function scythe(f: BladeFrame): Pose {
  const L = f.long;
  const ivory: Rgb = [0.62, 0.56, 0.44];
  // the haft: four long bones end to end, none of them a man's, and yellow silk wound over each joint
  const from = [-0.12, -L * 0.27, -L * 0.52, -L * 0.76, -L + 0.36];
  const bones = from.slice(1).map((y1, i) => longBone(from[i]! - (i ? 0.05 : 0), y1 + 0.03, 0.062 + 0.006 * i, scaleRgb(ivory, 0.88 + 0.12 * own(i, 71)), i * 3 + 1));
  f.arm.add(mesh(join(bones), stuff('longbone', { texture: 'bone', seed: 11 })));
  const wraps: Geo[] = [];
  for (const [i, y] of from.slice(1, -1).entries()) for (let k = 0; k < 7; k++) wraps.push(flat(laid(tint(new THREE.TorusGeometry(0.088 + 0.012 * Math.sin((k / 6) * Math.PI) + 0.004 * own(k, i), 0.017, 5, 12).rotateX(Math.PI / 2 + 0.16 * (own(k, i + 5) - 0.5)).translate(0, y - 0.085 + k * 0.028, 0), scaleRgb(SILK, 0.75 + 0.4 * own(k, i + 9))))));
  f.arm.add(mesh(join(wraps), CLOTH()));
  // two moons, splayed, on one socket
  const steel: Geo[] = [-1, 1].map((k) => moon(0.52, 4 + k).rotateY(k * 0.6).translate(0, -L + 0.05, 0));
  steel.push(turned([[0.05, -0.12], [0.1, -0.09], [0.125, 0.02], [0.105, 0.12], [0.115, 0.2], [0.09, 0.26]], scaleRgb(BRONZE, 0.9), 12).translate(0, -L + 0.04, 0));
  steel.push(bar(0.09, 0.34, 0.075, 0, -L - 0.12, 0, [0.34, 0.34, 0.37], 0.016));
  steel.push(flat(laid(tint(new THREE.TorusGeometry(0.1, 0.03, 7, 14).translate(0, -0.06, 0), BRONZE))));
  f.arm.add(mesh(join(steel), METAL()));
  // the beam: black, laid across the hall from wall to wall, and the hook
  const black: Rgb = [0.17, 0.15, 0.18];
  f.still.add(mesh(shade(crossbeam(f, 0.3, 0.34, f.over - 0.02, 0, black), (x, y, z) => 0.9 + 0.3 * rough(x, y * 3, z * 3, 6)), WOOD()));
  f.still.add(mesh(join([
    tube([[0, 0.02, 0], [0.13, -0.02, 0], [0.12, -0.15, 0], [0, -0.18, 0], [-0.08, -0.12, 0]], (t) => 0.034 * (1.15 - 0.6 * t), scaleRgb(BRONZE, 0.95), 7),
    ...[-0.75, 0, 0.75].map((x) => bar(x ? 0.12 : 0.3, 0.33, 0.37, x, f.over - 0.02, 0, scaleRgb(BRONZE, x ? 0.75 : 0.95), 0.02)),
  ]), METAL()));
  // prayers on yellow silk, tied under each joint and to the horns of the moons, streaming after
  const red: Rgb = [0.5, 0.1, 0.08];
  const flags = Array.from({ length: 9 }, (_, i) => {
    const long = 0.55 + 0.45 * own(i, 81);
    const look = strand({ joints: 8, long, wide: (t) => 0.042 * (1 - 0.25 * t) * (t > 0.96 ? 0.35 : 1), across: [0.25, 0, 1], curl: (own(i, 82) - 0.5) * 2.2, drag: 0.09, weight: 5, color: (t, e) => (Math.sin(t * 40 + i) > 0.62 && !(e && i % 2) ? red : scaleRgb(SILK, (0.85 + 0.25 * own(i, 83)) * (1 - 0.45 * t))) }, CLOTH());
    f.still.add(look.mesh);
    const spot: P3 = i < 3 ? [0, from[1]! - 0.1, 0.05 * (i - 1)] : i < 6 ? [0, from[3]! - 0.1, 0.05 * (i - 4)] : [0.03 * (i - 7), -L + 0.3, 0.08 * (i - 7)];
    return { look, spot, beat: 5 + 3 * own(i, 84) };
  });
  return (angle, way, time, dt) => {
    flags.forEach(({ look, spot, beat }, i) => {
      air.set(-way * 3 + 1.2 * Math.sin(time * beat + i), 0.6 * Math.sin(time * beat * 1.3 + i * 2), 2.2 * Math.sin(time * beat * 0.8 + i * 1.7) * (0.4 + Math.abs(way)));
      look.step(onArm(pin, ...spot, angle), dt, air);
    });
  };
}

const BOTTLE = (): THREE.ShaderMaterial => stuff('bottle', { texture: 'cloth', emissive: 0.12, opacity: 0.52, surface: 'glass' });
/** A turn of rope about a knot's middle. */
const turnOf = (r: number, y: number, tilt: number, c: Rgb, thick = 0.03): Geo => cord(Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * TAU; return [Math.cos(a) * r, y + Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt)]; }), thick, c, 9);

export function lead(f: BladeFrame): Pose {
  const L = f.long;
  const grey: Rgb = [LEAD[0] * 1.02, LEAD[1] * 1.04, LEAD[2] * 1.1];
  // the bob, and all that hangs with it
  const bob = new THREE.Group();
  const body = turned(roundly([[0, -0.48], [0.06, -0.475], [0.2, -0.42], [0.34, -0.3], [0.43, -0.13], [0.455, 0.03], [0.42, 0.17], [0.33, 0.29], [0.2, 0.38], [0.12, 0.43], [0.09, 0.49], [0.001, 0.5]]), grey, 56);
  bent(body, (v) => { // it has been dropped, and knocked, and never mended
    const k = 0.013 * rough(v.x * 1.7, v.y * 1.9, v.z * 1.7, 3);
    v.multiplyScalar(1 + k);
    for (const [x, y, z, r, d] of [[0.42, 0.1, 0.16, 0.17, 0.045], [-0.3, -0.26, 0.24, 0.15, 0.035], [-0.36, 0.16, -0.2, 0.2, 0.05], [0.12, -0.12, 0.44, 0.13, 0.03]] as const) {
      const near = Math.hypot(v.x - x, v.y - y, v.z - z) / r;
      if (near < 1) v.multiplyScalar(1 - d * (1 - near * near) * 2);
    }
  });
  shade(body, (x, y, z) => {
    const white = Math.max(0, rough(x * 2.6, y * 2.1, z * 2.6, 8) - 0.18); // the bloom that lead takes
    const seam = Math.abs(z) < 0.018 ? 1.3 : 1;
    return scaleRgb(mixRgb([1, 1, 1], [1.4, 1.42, 1.38], white * 1.6), (0.88 + 0.16 * rough(x * 7, y * 7, z * 7, 2)) * seam);
  });
  const cut = (pts: P3[]): Geo => tube(pts.map(([a, y]): P3 => { const r = 0.462 - 1.05 * y * y; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), 0.009, [0.74, 0.76, 0.8], 4, pts.length * 3);
  const scratched = [0, Math.PI].flatMap((o) => [ // a mate's tally, and an anchor, cut with a knife: the bright metal shows
    ...[0, 1, 2, 3].map((i) => cut([[o - 0.62 + i * 0.07, 0.1, 0], [o - 0.6 + i * 0.07, -0.07, 0]])), cut([[o - 0.7, -0.04, 0], [o - 0.34, 0.07, 0]]),
    cut([[o + 0.3, 0.14, 0], [o + 0.31, -0.14, 0]]), cut([[o + 0.12, -0.03, 0], [o + 0.17, -0.11, 0], [o + 0.31, -0.15, 0], [o + 0.45, -0.11, 0], [o + 0.5, -0.03, 0]]), cut([[o + 0.2, 0.08, 0], [o + 0.42, 0.08, 0]]),
  ]);
  const hook = flat(laid(tint(new THREE.TorusGeometry(0.085, 0.026, 7, 14).translate(0, 0.56, 0), RUST)));
  bob.add(mesh(join([body, hook, ...scratched]), stuff('lead', { texture: 'cloth', neutralCloth: true, finish: 'metal', gloss: [0.34, 9, 0.5] })));
  // the bottle it hung in: the neck, the cork its line is let through, the shoulders, and there it was broken
  const glass: Rgb = [0.2, 0.46, 0.3];
  const n = 26;
  const pts: number[] = [], col: number[] = [];
  const skin: [number, number][] = [[0.075, 1.4], [0.1, 1.385], [0.1, 1.34], [0.075, 1.32], [0.078, 1.14], [0.1, 1.04], [0.19, 0.94], [0.3, 0.84], [0.365, 0.7], [0.385, 0.55]];
  const edge = (i: number): number => 0.55 - 0.3 * own((i + n) % n, 91) ** 1.6 + 0.12 * own((i + n) % n, 92);
  const quad = (a: P3, b: P3, c: P3, d: P3, k: number, m: number): void => {
    for (const [p, w] of [[a, k], [b, k], [c, m], [a, k], [c, m], [d, m]] as [P3, number][]) { pts.push(...p); col.push(...scaleRgb(glass, w)); }
  };
  for (const [inside, s] of [[0, 1], [1, 0.955]] as const) for (let i = 0; i < n; i++) for (let j = 0; j < skin.length - 1; j++) {
    const [a0, a1] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    const last = j === skin.length - 2;
    const p = (a: number, k: number, e: number): P3 => { const [r, y] = skin[k]!; return [Math.cos(a) * r * s, k === skin.length - 1 ? edge(e) : y, Math.sin(a) * r * s]; };
    const q: [P3, P3, P3, P3] = [p(a0, j, i), p(a1, j, i + 1), p(a1, j + 1, i + 1), p(a0, j + 1, i)];
    const [k, m] = [j < 3 ? 1.5 : 0.9 + 0.3 * Math.sin(i * 1.3), last ? 2.1 : 1];
    if (inside) quad(q[3], q[2], q[1], q[0], m * 0.7, k * 0.7);
    else quad(q[0], q[1], q[2], q[3], k, m);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const shell = new THREE.Mesh(flat(laid(g)), BOTTLE());
  const cork = mesh(shade(turned([[0.001, 1.18], [0.066, 1.18], [0.07, 1.3], [0.074, 1.42], [0.06, 1.45], [0.001, 1.45]], [0.52, 0.38, 0.24], 12), (x, y, z) => 0.8 + 0.4 * rough(x * 20, y * 14, z * 20, 1)), WOOD());
  const hemp = scaleRgb(ROPE, 0.92);
  const knots = [ // what a sailor makes fast with: two half hitches on the ring, a stopper over the cork
    turnOf(0.06, 0.62, 0.5, hemp), turnOf(0.055, 0.67, -0.35, scaleRgb(hemp, 0.85)), turnOf(0.05, 0.72, 0.4, hemp), cord([[0, 0.62, 0], [0.012, 0.9, 0], [0, 1.2, 0]], 0.034, hemp, 9),
    turnOf(0.062, 1.49, 0.35, hemp, 0.034), turnOf(0.07, 1.54, -0.45, scaleRgb(hemp, 0.86), 0.034), turnOf(0.055, 1.6, 0.3, hemp, 0.034),
  ];
  const collar = new THREE.Group();
  collar.add(shell, cork);
  bob.add(collar, mesh(join(knots), CLOTH()));
  f.still.add(bob);
  // the line, up to the beam it is thrown round
  const seg = 0.36;
  const line = hanging(cord([[0, -0.01, 0], [0, seg / 2, 0], [0, seg + 0.01, 0]], 0.036, hemp, 4), seg, Math.ceil((L - 1.5) / seg) + 1, CLOTH());
  f.still.add(line.root);
  const beam = scaleRgb(OAK, 0.72);
  f.still.add(mesh(crossbeam(f, 0.2, 0.22, f.over - 0.1, 0, beam), WOOD()));
  const loop = (x: number, k: number): Geo => cord([[x, -0.13, 0.13], [x, 0.02, 0.145], [x + 0.01, f.over + 0.01, 0.13], [x + 0.02, f.over + 0.015, -0.13], [x + 0.03, 0, -0.145], [x + 0.03, -0.13, -0.12], [x + 0.02, -0.14, 0]], 0.034, scaleRgb(hemp, k), 14);
  f.still.add(mesh(join([loop(-0.09, 1), loop(-0.02, 0.85), loop(0.05, 0.95), turnOf(0.06, -0.17, 0.4, hemp, 0.034), turnOf(0.055, -0.22, -0.3, scaleRgb(hemp, 0.86), 0.034)]), CLOTH()));
  const tail: Strand = strand({ joints: 6, long: 0.8, wide: (t) => 0.026 * (t > 0.9 ? 1.7 : 1), round: true, color: (t, k) => scaleRgb(hemp, 0.65 + 0.45 * ((k + t * 8) % 1)) }, CLOTH());
  f.still.add(tail.mesh);
  const [foot, head, bow] = [new THREE.Vector3(), new THREE.Vector3(0, -0.2, 0), new THREE.Vector3()];
  const [lag, sag, chime] = [spring(1.7, 0.16), spring(1.2, 0.3), spring(2.6, 0.12)];
  return (angle, way, time, dt) => {
    // it says something: it trembles now and then, as the small ones do when the old man speaks to them
    const said = Math.max(0, Math.sin(time * 0.9 + f.seed) * Math.sin(time * 2.3 + f.seed * 0.7) - 0.25) ** 0.5;
    const hum = said * Math.sin(time * 74);
    onArm(foot, 0, -L, 0, angle);
    bob.position.copy(foot);
    bob.rotation.set(0.012 * hum, 0.5 * Math.sin(time * 0.37 + f.seed), angle + lag.step(way * 0.16, dt) + 0.01 * hum);
    collar.rotation.set(0.05 * Math.sin(time * 1.9) + 0.02 * said * Math.sin(time * 91), 0, chime.step(-way * 0.11, dt));
    foot.set(0, 1.6, 0).applyEuler(bob.rotation).add(bob.position);
    const s = sag.step(-way * 0.13, dt);
    bow.set(s * Math.cos(angle) + 0.006 * hum, s * Math.sin(angle), 0.004 * hum);
    line.lay(foot, head, bow, 0.25);
    tail.step(pin.set(0.07, -0.16, 0.12), dt);
  };
}

export const BLADES = { clapper, machine, scythe, lead } as const;
