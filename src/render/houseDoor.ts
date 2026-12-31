/**
 * The leaves of the houses' doors (2026-12-31, docs/DECISIONS.md: "the visible crude square patches on house doors"). A door was one slab a metre wide with
 * four darker slabs stuck on it for panels, all in the planks of the wood texture, whose joints, butt ends and nails lay over them in squares. It is
 * joined now as a door is: stiles and rails with panels sunk between them behind a moulding, each panel's field raised again; or boards with a joint
 * between each and the next, hung on iron straps, or on ledges and braces; and every part is cut out of a texture with no joint in it
 * (render/textureBuilt.ts `joinery`). Which house has which is its realm's (data/houseLooks.ts `leaves`) and its own.
 *
 * A leaf is made in its own frame: x from its middle (hinges at -x, the lock at +x), y from its foot, z out from the face of its stiles. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import type { HouseLook, LeafKind } from '../data/houseLooks';
import type { HouseStyle } from '../data/townTypes';
import { box, tint } from './meshKit';
import { BASE, scaleRgb, type Rgb } from './palette';
import { JOINERY } from './textureBuilt';

type P2 = readonly [number, number];
type P3 = readonly [number, number, number];
type G = THREE.BufferGeometry;

/** What a leaf is made as. */
export interface LeafSpec {
  kind: LeafKind;
  tone: Rgb; // its paint, or its wood's stain
  peeled: boolean; // its paint is going, its boards have silvered
  brass: boolean; // else black iron
  dressed: boolean; // a knocker and a letter plate, where it is panelled
  seed: number; // the grain and the tone of each of its parts
}

export interface Leaf {
  wood: G[];
  metal: G[];
  face: (x: number, y: number) => number; // how far out from its stiles' face its surface lies there, for what is drawn on it
  keyhole: P3 | null; // the middle of its keyhole, on the plate about it
}

const IRON: Rgb = scaleRgb(BASE.charcoal, 1.7);
const BRASS: Rgb = [0.74, 0.56, 0.27];
const HOLE: Rgb = [0.03, 0.03, 0.03];
const SUNK = 0.26; // how bright the bottom of a joint is, beside the face: no light finds it
const METRES = 2; // to a UV unit

/** The door of a house: which leaf, and how it is painted and fitted. `n`: the house's own number; `plain`: nothing hangs in the middle of it, for the sign is chalked there (render/shutInFront.ts). */
export function leafSpec(look: Pick<HouseLook, 'leaves' | 'peeled' | 'brass'>, style: HouseStyle, tone: Rgb, n: number, plain = false): LeafSpec {
  const draw = (salt: number): number => hash2(n & 0xffff, salt, 1692);
  const kinds = look.leaves[style].filter((k) => !plain || k !== 'ledged'); // (nor over ledges and braces)
  const kind = kinds[Math.floor(draw(1) * kinds.length)]!;
  const brass = draw(2) < look.brass;
  return { kind, tone, peeled: look.peeled, brass, dressed: brass && !plain && draw(3) < 0.6, seed: Math.floor(draw(4) * 4096) };
}

type Uv = (x: number, y: number) => P2;

/** Flat faces, each with its own corners, so that every arris is sharp; laid in the quarter of the texture they are cut from. */
class Sheet {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly colour: number[] = [];
  private readonly index: number[] = [];

  constructor(private readonly spec: LeafSpec, private readonly bare: boolean) {}

  /**
   * Where part `n` is cut from, whose middle is at (x, y): at its true size, its grain up the door, or along it where it lies across (`lying`). A part
   * that stands is as worn at its foot as the foot of a door is.
   */
  part(n: number, x: number, y: number, lying = false): Uv {
    const u = (this.bare ? JOINERY.bare : JOINERY.painted) + JOINERY.half * (0.14 + 0.72 * hash2(n, this.spec.seed, 401));
    const v = this.spec.peeled ? JOINERY.worn : JOINERY.kept;
    if (!lying) return (px, py) => [u + (px - x) / METRES, v + py / METRES];
    const at = v + Math.min(0.68, Math.max(0.32, y / METRES));
    return (px, py) => [u + (py - y) / METRES, at + (px - x) / METRES];
  }

  /** How light part `n` is beside the rest: no two are of one tree, or took the paint alike. */
  tone(n: number, spread: number): number {
    return 1 + spread * (2 * hash2(n, this.spec.seed, 419) - 1);
  }

  /** A flat face of any number of corners, anticlockwise as it is seen, each with how bright it is. */
  face(corners: readonly P3[], bright: number | readonly number[], uv: Uv): void {
    const from = this.pos.length / 3;
    const { tone } = this.spec;
    corners.forEach((c, i) => {
      const k = typeof bright === 'number' ? bright : bright[i]!;
      this.pos.push(...c);
      this.uv.push(...uv(c[0], c[1]));
      this.colour.push(tone[0] * k, tone[1] * k, tone[2] * k);
    });
    for (let i = 1; i + 1 < corners.length; i++) this.index.push(from, from + i, from + i + 1);
  }

  /** An upright rectangle of the face at depth `z`. */
  flat(x0: number, x1: number, y0: number, y1: number, z: number, bright: number, uv: Uv): void {
    this.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], bright, uv);
  }

  done(): G {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

/** What a colour that was laid over the planks (`wood`) is multiplied by to look the same over this: the two textures' mean colours, one by the other. */
const AS_PLANKS: Rgb = [0.387 / 0.48, 0.281 / 0.46, 0.236 / 0.43];

/**
 * A piece of the case about a door, or of the hood over it, cut from the same wood as the leaf: at its true size, its grain along its longest side, and as
 * light as the window frames beside it, which are of the planks. `n`: which piece of the doorway it is.
 */
export function joined(g: G, n: number, bare: boolean, peeled: boolean, seed: number): G {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const size = max.clone().sub(min);
  const along = size.x >= size.y && size.x >= size.z ? 'x' : size.y >= size.z ? 'y' : 'z';
  const [pos, normal, uv, colour] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv'), g.getAttribute('color')];
  const u0 = (bare ? JOINERY.bare : JOINERY.painted) + JOINERY.half * (0.16 + 0.4 * hash2(n, seed, 443));
  const v0 = (peeled ? JOINERY.worn : JOINERY.kept) + (along === 'y' ? 0 : 0.05 + 0.1 * hash2(n, seed, 449));
  const read = { x: (i: number) => pos.getX(i) - min.x, y: (i: number) => pos.getY(i) - min.y, z: (i: number) => pos.getZ(i) - min.z };
  for (let i = 0; i < pos.count; i++) {
    const face = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const out = face[0]! >= face[1]! && face[0]! >= face[2]! ? 'x' : face[1]! >= face[2]! ? 'y' : 'z';
    const [a, b] = (['x', 'y', 'z'] as const).filter((q) => q !== out) as ['x' | 'y', 'y' | 'z'];
    const [run, across] = a === along ? [a, b] : [b, a];
    uv.setXY(i, u0 + read[across](i) / METRES, v0 + read[run](i) / METRES);
    colour.setXYZ(i, colour.getX(i) * AS_PLANKS[0], colour.getY(i) * AS_PLANKS[1], colour.getZ(i) * AS_PLANKS[2]);
  }
  return g;
}

/* ---- the panelled leaves ---- */

const STILE = 0.125;
const MIDDLE = 0.11; // the stile between two panels
const CREASE = 0.012; // the dark between a leaf and its case

/** A panel from the edge of its opening inward: how far in, how far out from the stiles' face, how bright. A moulding down to a sunk margin, a broad bevel up from it, a field with a sharp edge. */
const PANEL: readonly (readonly [inward: number, z: number, bright: number])[] = [
  [0, 0, 0.98], [0.01, -0.009, 0.84], [0.026, -0.027, 0.46], [0.038, -0.027, 0.42], [0.088, -0.009, 0.88], [0.093, -0.003, 1.12],
];
const ARC = 8; // sides to a half round

interface Opening { x0: number; x1: number; y0: number; y1: number; arched: boolean }

/** The rails and the rows of panels of a leaf 2.14 m high, from its foot: a rail, a row, a rail... */
const ROWS: Readonly<Record<'six' | 'four' | 'arched', readonly number[]>> = {
  six: [0.24, 0.56, 0.2, 0.68, 0.1, 0.24, 0.12],
  four: [0.24, 0.56, 0.2, 1.02, 0.12],
  arched: [0.24, 0.56, 0.2, 1.02, 0.12],
};

/** The outline of an opening, `d` in from its edge, anticlockwise from the left of its foot. */
function outline({ x0, x1, y0, y1, arched }: Opening, d: number): P2[] {
  const foot: P2[] = [[x0 + d, y0 + d], [x1 - d, y0 + d]];
  if (!arched) return [...foot, [x1 - d, y1 - d], [x0 + d, y1 - d]];
  const [r, x] = [(x1 - x0) / 2, (x0 + x1) / 2];
  return [...foot, ...Array.from({ length: ARC + 1 }, (_, k): P2 => [x + (r - d) * Math.cos((Math.PI * k) / ARC), y1 - r + (r - d) * Math.sin((Math.PI * k) / ARC)])];
}

/** How far in from the edge of an opening (x, y) is: less than nothing outside it. */
function inward({ x0, x1, y0, y1, arched }: Opening, x: number, y: number): number {
  const [r, cx] = [(x1 - x0) / 2, (x0 + x1) / 2];
  const beside = Math.min(x - x0, x1 - x, y - y0);
  if (!arched) return Math.min(beside, y1 - y);
  return y > y1 - r ? r - Math.hypot(x - cx, y - (y1 - r)) : beside;
}

function panelAt(d: number): number {
  if (d <= 0) return 0;
  for (let i = 1; i < PANEL.length; i++) {
    const [[a, za], [b, zb]] = [PANEL[i - 1]!, PANEL[i]!];
    if (d < b) return za + ((zb - za) * (d - a)) / (b - a);
  }
  return PANEL[PANEL.length - 1]![1];
}

function panelled(spec: LeafSpec, kind: 'six' | 'four' | 'arched', w: number, h: number): { wood: G[]; face: Leaf['face'] } {
  const s = new Sheet(spec, false);
  const half = w / 2;
  const holes: Opening[] = [];
  let part = 0;
  // the stiles, and the crease about the leaf
  for (const side of [-1, 1] as const) {
    const x = side * (half - STILE / 2);
    const uv = s.part(++part, x, 0);
    const k = s.tone(part, 0.05);
    const [out, rim, inn] = [side * half, side * (half - CREASE), side * (half - STILE)];
    s.flat(Math.min(rim, inn), Math.max(rim, inn), 0, h - CREASE, 0, k, uv);
    const crease: P3[] = side > 0 ? [[rim, 0, 0], [out, 0, -CREASE], [out, h, -CREASE], [rim, h - CREASE, 0]] : [[out, 0, -CREASE], [rim, 0, 0], [rim, h - CREASE, 0], [out, h, -CREASE]];
    s.face(crease, side > 0 ? [k * 0.8, SUNK, SUNK, k * 0.8] : [SUNK, k * 0.8, k * 0.8, SUNK], uv);
  }
  s.face([[-half + CREASE, h - CREASE, 0], [half - CREASE, h - CREASE, 0], [half, h, -CREASE], [-half, h, -CREASE]], [0.8, 0.8, SUNK, SUNK], s.part(++part, 0, h, true));
  // the rails, and between them the rows
  const rows = ROWS[kind];
  const inside = half - STILE;
  let y = 0;
  rows.forEach((share, i) => {
    const [y0, y1] = [y, y + (share * h) / 2.14];
    y = y1;
    if (i % 2 === 0) {
      s.flat(-inside, inside, y0, Math.min(y1, h - CREASE), 0, s.tone(++part, 0.05), s.part(part, 0, (y0 + y1) / 2, true));
      return;
    }
    s.flat(-MIDDLE / 2, MIDDLE / 2, y0, y1, 0, s.tone(++part, 0.05), s.part(part, 0, 0));
    for (const side of [-1, 1] as const) {
      const [a, b] = [side * (MIDDLE / 2), side * inside];
      holes.push({ x0: Math.min(a, b), x1: Math.max(a, b), y0, y1, arched: kind === 'arched' && i === rows.length - 2 });
    }
  });
  for (const hole of holes) {
    const middle = (hole.x0 + hole.x1) / 2;
    const uv = s.part(++part, middle, 0);
    const k = s.tone(part, 0.07);
    const rings = PANEL.map(([d]) => outline(hole, d));
    for (let i = 1; i < PANEL.length; i++) {
      const [[outer, inner], [, z0, k0], [, z1, k1]] = [[rings[i - 1]!, rings[i]!], PANEL[i - 1]!, PANEL[i]!];
      for (let a = 0; a < outer.length; a++) {
        const b = (a + 1) % outer.length;
        s.face([[...outer[a]!, z0], [...outer[b]!, z0], [...inner[b]!, z1], [...inner[a]!, z1]], [k0 * k, k0 * k, k1 * k, k1 * k], uv);
      }
    }
    const [, z, bright] = PANEL[PANEL.length - 1]!;
    s.face(rings[PANEL.length - 1]!.map(([px, py]): P3 => [px, py, z]), bright * k * 0.94, uv);
    if (hole.arched) { // the wood over the round head, of one piece with the rail
      const round = rings[0]!.slice(2);
      const rail = s.part(++part, middle, hole.y1, true);
      for (let a = 0; a < ARC; a++) s.face([[...round[a]!, 0], [a < ARC / 2 ? hole.x1 : hole.x0, hole.y1, 0], [...round[a + 1]!, 0]], 0.98, rail);
    }
  }
  return { wood: [s.done()], face: (px, py) => panelAt(Math.max(...holes.map((o) => inward(o, px, py)))) };
}

/* ---- the boarded ones ---- */

const JOINT = 0.011; // half the joint between two boards, and how deep it is
const LEDGE = { ys: [0.3, 1.08, 1.82], wide: 0.135, out: 0.03, brace: 0.115, under: 0.022, edge: 0.01 } as const; // (a brace lies a little lower than the ledges it runs into)

/** A board laid over the others from `a` to `b`, `wide` across and `out` proud, its arrises planed off. */
function batten(s: Sheet, n: number, [ax, ay]: P2, [bx, by]: P2, wide: number, out: number): void {
  const long = Math.hypot(bx - ax, by - ay);
  const [dx, dy] = [(bx - ax) / long, (by - ay) / long];
  const at = (l: number, c: number, z: number): P3 => [ax + dx * l - dy * c, ay + dy * l + dx * c, z];
  const cut = s.part(n, 0, 0);
  const uv: Uv = (x, y) => { // its grain runs along it
    const [l, c] = [(x - ax) * dx + (y - ay) * dy, (y - ay) * dx - (x - ax) * dy];
    return cut(c, l + 0.7);
  };
  const [c, e, k] = [wide / 2, LEDGE.edge, s.tone(n, 0.1)];
  s.face([at(e, -c + e, out), at(long - e, -c + e, out), at(long - e, c - e, out), at(e, c - e, out)], k, uv);
  s.face([at(0, -c, 0), at(long, -c, 0), at(long - e, -c + e, out), at(e, -c + e, out)], [SUNK, SUNK, 0.6 * k, 0.6 * k], uv);
  s.face([at(long, -c, 0), at(long, c, 0), at(long - e, c - e, out), at(long - e, -c + e, out)], [0.5, 0.5, 0.8 * k, 0.8 * k], uv);
  s.face([at(long, c, 0), at(0, c, 0), at(e, c - e, out), at(long - e, c - e, out)], [0.7, 0.7, 1.12 * k, 1.12 * k], uv);
  s.face([at(0, c, 0), at(0, -c, 0), at(e, -c + e, out), at(e, c - e, out)], [0.5, 0.5, 0.8 * k, 0.8 * k], uv);
}

function boarded(spec: LeafSpec, w: number, h: number, n: number): { wood: G[]; face: Leaf['face']; joints: number[] } {
  const s = new Sheet(spec, true);
  const widths = Array.from({ length: n }, (_, i) => 1 + (spec.kind === 'studded' ? 0.08 : 0.34) * (2 * hash2(i, spec.seed, 431) - 1));
  const sum = widths.reduce((a, b) => a + b, 0);
  const joints = [-w / 2];
  for (const share of widths) joints.push(joints[joints.length - 1]! + (share / sum) * w);
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [joints[i]!, joints[i + 1]!];
    const uv = s.part(i + 1, (x0 + x1) / 2, 0);
    const k = s.tone(i + 1, spec.kind === 'studded' ? 0.09 : 0.17);
    const top = h - 0.006 - (spec.kind === 'studded' ? 0 : 0.022 * hash2(i, spec.seed, 433)); // no two sawn off alike
    s.flat(x0 + JOINT, x1 - JOINT, 0, top, 0, k, uv);
    s.face([[x0, 0, -JOINT], [x0 + JOINT, 0, 0], [x0 + JOINT, top, 0], [x0, top, -JOINT]], [SUNK * 0.7, k * 0.72, k * 0.72, SUNK * 0.7], uv);
    s.face([[x1 - JOINT, 0, 0], [x1, 0, -JOINT], [x1, top, -JOINT], [x1 - JOINT, top, 0]], [k * 0.72, SUNK * 0.7, SUNK * 0.7, k * 0.72], uv);
    s.face([[x0, top, -JOINT], [x0 + JOINT, top, 0], [x1 - JOINT, top, 0], [x1, top, -JOINT], [x1, h, -JOINT], [x0, h, -JOINT]], 0.12, uv); // the dark over it
  }
  const ledged = spec.kind === 'ledged';
  const ledges = ledged ? LEDGE.ys.map((y): readonly [P2, P2] => [[-w / 2 + 0.015, (y * h) / 2.14], [w / 2 - 0.015, (y * h) / 2.14]]) : [];
  const braces = ledged ? [0, 1].map((k): readonly [P2, P2] => [[-w / 2 + 0.13, ledges[k]![0][1] + 0.03], [w / 2 - 0.13, ledges[k + 1]![0][1] - 0.03]]) : []; // up from the hinge, so that they carry the leaf
  braces.forEach(([a, b], k) => batten(s, 30 + k, a, b, LEDGE.brace, LEDGE.under));
  ledges.forEach(([a, b], k) => batten(s, 20 + k, a, b, LEDGE.wide, LEDGE.out));
  const on = (x: number, y: number, [[ax, ay], [bx, by]]: readonly [P2, P2], wide: number): boolean => {
    const long = Math.hypot(bx - ax, by - ay);
    const l = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long;
    return l > 0 && l < long && Math.abs(((y - ay) * (bx - ax) - (x - ax) * (by - ay)) / long) < wide / 2;
  };
  const face = (x: number, y: number): number => (ledges.some((l) => on(x, y, l, LEDGE.wide)) ? LEDGE.out : braces.some((l) => on(x, y, l, LEDGE.brace)) ? LEDGE.under : 0);
  return { wood: [s.done()], joints, face };
}

/* ---- what they are fitted with ---- */

/** A plate cut out along `points` and laid on the leaf at depth `z`, its edge filed off. */
function plate(points: readonly P2[], c: Rgb, thick: number, z = 0): G {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const edge = Math.min(0.003, thick / 2);
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick - edge, bevelEnabled: true, bevelThickness: edge, bevelSize: 0.0015, bevelOffset: -0.0015, bevelSegments: 1, curveSegments: 1 });
  g.setIndex([...Array(g.getAttribute('position').count).keys()]);
  return tint(g.translate(0, 0, z), c);
}
const ring = (x: number, y: number, r: number, squash: number, n = 10): P2[] => Array.from({ length: n }, (_, i): P2 => [x + r * Math.cos((i / n) * Math.PI * 2), y + r * squash * Math.sin((i / n) * Math.PI * 2)]);
/** A form turned about the way out of the door, from [radius, out] points. */
const turned = (points: readonly P2[], x: number, y: number, c: Rgb, sides = 10): G =>
  tint(new THREE.LatheGeometry(points.map(([r, out]) => new THREE.Vector2(Math.max(r, 1e-4), out)), sides).rotateX(Math.PI / 2).translate(x, y, 0), c);
const hoop = (r: number, thick: number, x: number, y: number, z: number, lean: number, c: Rgb): G => tint(new THREE.TorusGeometry(r, thick, 5, 14).translate(0, -r, 0).rotateX(-lean).translate(x, y, z), c);
const head = (x: number, y: number, r: number, z: number, c: Rgb): G => tint(new THREE.ConeGeometry(r, r * 0.75, 5).rotateX(Math.PI / 2).translate(x, y, z + r * 0.375), c); // a nail's, forged

/** A keyhole in its plate: a round and a slot. */
const keyhole = (x: number, y: number, z: number): G[] => [box(0.011, 0.012, 0.002, x, y + 0.008, z, HOLE), box(0.006, 0.022, 0.002, x, y - 0.006, z, HOLE)];
const PLATE = 0.006;

/** A strap hinge at height `y` from the leaf's hinge side, over `long` metres of it: tapered, ending in a spear, on its pin, nailed through each board. */
function strap(w: number, y: number, long: number, joints: readonly number[], c: Rgb, scrolls: boolean): G[] {
  const x0 = -w / 2;
  const tip = x0 + long;
  const taper = (x: number): number => 0.036 - (0.018 * (x - x0)) / long;
  const out = [
    plate([[x0, y - 0.036], [tip - 0.09, y - taper(tip - 0.09)], [tip - 0.07, y - 0.034], [tip, y], [tip - 0.07, y + 0.034], [tip - 0.09, y + taper(tip - 0.09)], [x0, y + 0.036]], c, 0.009),
    tint(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 7).translate(x0 + 0.004, y, 0.008), c),
  ];
  for (let i = 0; i + 1 < joints.length; i++) {
    const x = (joints[i]! + joints[i + 1]!) / 2;
    if (x > x0 + 0.03 && x < tip - 0.06) out.push(head(x, y, 0.011, 0.008, scaleRgb(c, 1.25)));
  }
  if (scrolls) { // a crescent forged on at the hinge's end, its horns curling toward the spear, broad where it is welded and thin at its tips
    const [cx, steps, reach] = [x0 + 0.165, 14, Math.PI * 0.68];
    const arc = (side: number): P2[] => Array.from({ length: steps + 1 }, (_, i): P2 => {
      const share = (2 * i) / steps - 1;
      const [a, r] = [Math.PI + reach * share, 0.115 + side * (0.004 + 0.013 * (1 - Math.abs(share)))];
      return [cx + r * Math.cos(a), y + r * Math.sin(a)];
    });
    out.push(plate([...arc(1), ...arc(-1).reverse()], c, 0.007));
    for (const s of [-1, 1]) out.push(head(cx + 0.115 * Math.cos(Math.PI - reach), y + s * 0.115 * Math.sin(Math.PI - reach), 0.013, 0.003, scaleRgb(c, 1.1)));
  }
  return out;
}

function panelFittings(spec: LeafSpec, w: number, h: number): { metal: G[]; keyhole: P3 } {
  const c = spec.brass ? BRASS : IRON;
  const x = w / 2 - STILE / 2;
  const key = (0.875 * h) / 2.14;
  const metal = [
    turned([[0.034, 0], [0.034, 0.004], [0.028, 0.008], [0.012, 0.011], [0.0105, 0.03], [0.021, 0.036], [0.031, 0.047], [0.03, 0.058], [0.018, 0.067], [0, 0.07]], x, key + 0.115, c),
    plate(ring(x, key, 0.018, 1.75), c, PLATE), ...keyhole(x, key, PLATE),
    ...[0.24, 1.0, 1.9].map((y) => tint(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 6).translate(-w / 2 + 0.006, (y * h) / 2.14, 0.003), scaleRgb(c, 0.8))), // the knuckles of its hinges
  ];
  if (spec.dressed) {
    const slot = (0.9 * h) / 2.14; // the letter plate, on the lock rail
    metal.push(plate([[-0.125, slot - 0.034], [0.125, slot - 0.034], [0.125, slot + 0.034], [-0.125, slot + 0.034]], c, PLATE), plate([[-0.1, slot - 0.019], [0.1, slot - 0.019], [0.1, slot + 0.019], [-0.1, slot + 0.019]], scaleRgb(c, 0.72), 0.005, PLATE));
    const up = ((spec.kind === 'six' ? 1.62 : 1.55) * h) / 2.14; // and the knocker, on the middle stile
    metal.push(plate(ring(0, up, 0.034, 1.25), c, 0.008), turned([[0.017, 0.006], [0.017, 0.024], [0.01, 0.031], [0, 0.033]], 0, up + 0.004, c, 8), hoop(0.05, 0.0085, 0, up - 0.004, 0.027, 0.13, scaleRgb(c, 1.12)), turned([[0.014, 0], [0.014, 0.006], [0, 0.009]], 0, up - 0.104, c, 8));
  }
  return { metal, keyhole: [x, key, PLATE] };
}

function boardFittings(spec: LeafSpec, w: number, h: number, joints: readonly number[]): { metal: G[]; keyhole: P3 | null } {
  const studded = spec.kind === 'studded';
  const at = [0.34, 1.78].map((y) => (y * h) / 2.14);
  const metal: G[] = [];
  const x = w / 2 - 0.1;
  if (spec.kind === 'ledged') { // nails through the ledges, and small hinges on the end of two of them
    for (const ledge of LEDGE.ys) for (let i = 0; i + 1 < joints.length; i++) for (const s of [-1, 1]) metal.push(head((joints[i]! + joints[i + 1]!) / 2 + s * 0.02, (ledge * h) / 2.14 + s * 0.03, 0.009, LEDGE.out, IRON));
    for (const ledge of [LEDGE.ys[0], LEDGE.ys[2]]) metal.push(plate([[-w / 2, (ledge * h) / 2.14 - 0.03], [-w / 2 + 0.24, (ledge * h) / 2.14 - 0.012], [-w / 2 + 0.24, (ledge * h) / 2.14 + 0.012], [-w / 2, (ledge * h) / 2.14 + 0.03]], IRON, 0.007, LEDGE.out));
  } else for (const y of at) metal.push(...strap(w, y, w * (studded ? 0.82 : 0.66), joints, IRON, studded));
  if (studded) {
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      const y = ((0.14 + (r * 1.88) / (rows - 1)) * h) / 2.14;
      if (at.some((q) => Math.abs(q - y) < 0.09)) continue; // (the straps' own nails are there)
      for (let i = 0; i + 1 < joints.length; i++) {
        const sx = (joints[i]! + joints[i + 1]!) / 2;
        if (Math.abs(sx - x) < 0.08 && Math.abs(y - 0.98) < 0.2) continue; // (nor through the lock)
        metal.push(head(sx, y, 0.017, 0, scaleRgb(IRON, 1.1)));
      }
    }
    const key = (0.875 * h) / 2.14;
    metal.push(plate([[x - 0.045, key - 0.06], [x + 0.045, key - 0.06], [x + 0.052, key + 0.05], [x - 0.052, key + 0.05]], IRON, PLATE), ...keyhole(x, key, PLATE));
    metal.push(plate(ring(x, key + 0.19, 0.036, 1), IRON, 0.008), turned([[0.013, 0.006], [0.013, 0.026], [0, 0.032]], x, key + 0.19, IRON, 7), hoop(0.052, 0.008, x, key + 0.188, 0.024, 0.16, scaleRgb(IRON, 1.2)));
    return { metal, keyhole: [x, key, PLATE] };
  }
  const y = (0.98 * h) / 2.14; // a thumb latch: its cusps, its bowed grip, and the thumb's plate over it
  metal.push(plate([[x, y - 0.15], [x + 0.022, y - 0.115], [x + 0.01, y - 0.08], [x + 0.01, y + 0.08], [x + 0.024, y + 0.12], [x, y + 0.17], [x - 0.024, y + 0.12], [x - 0.01, y + 0.08], [x - 0.01, y - 0.08], [x - 0.022, y - 0.115]], IRON, 0.005));
  const bow = new THREE.CatmullRomCurve3([[0, -0.095, 0.004], [0, -0.07, 0.034], [0, 0, 0.044], [0, 0.07, 0.034], [0, 0.095, 0.004]].map(([a, b, c]) => new THREE.Vector3(x + a!, y + b!, c!)));
  metal.push(tint(new THREE.TubeGeometry(bow, 8, 0.009, 5), scaleRgb(IRON, 1.2)), box(0.034, 0.008, 0.04, x, y + 0.112, 0.022, IRON));
  return { metal, keyhole: null };
}

/** The leaf of `spec`, `w` metres by `h`, in its own frame. */
export function doorLeaf(spec: LeafSpec, w: number, h: number): Leaf {
  if (spec.kind === 'six' || spec.kind === 'four' || spec.kind === 'arched') return { ...panelled(spec, spec.kind, w, h), ...panelFittings(spec, w, h) };
  const { wood, face, joints } = boarded(spec, w, h, spec.kind === 'studded' ? 5 : 4 + Math.floor(2 * hash2(1, spec.seed, 439)));
  return { wood, face, ...boardFittings(spec, w, h, joints) };
}
