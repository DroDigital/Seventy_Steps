/**
 * What is built at a barrow (2026-12-23; data/dungeonShells.ts `BARROWS`, the hill world/moundHill.ts's): before each way in a porch
 * under the hill's brow, a front of its own tale at the porch's mouth (a castle's gate, two great stones and their capstone, a
 * mausoleum, a farm's stone outhouse, a brick vault, the Great Race's blocks, a reef's pillars) and the walls of the cut that splays out
 * from it; and on the crest what is left of what stood there. Built in the mouth's own frame (x across it, z out from it, y over the
 * hill's base) and set down; what stops a body is world/hillParts.ts's. Render only: geometry.
 */

import * as THREE from 'three';
import { fbm } from '../core/noise';
import { createRng, type Rng } from '../core/rng';
import { BARROWS, type BarrowLook } from '../data/dungeonShells';
import type { DungeonLayout } from '../world/dungeonKit';
import { MOUTH_PIER, MOUTH_SIDE, mouthRun } from '../world/hillParts';
import { crestOf, cutAt, HILL, riseAt, type Hill, type HillMouth } from '../world/moundHill';
import { DIRS } from '../world/worldMap';
import { cutAway } from './cutAway';
import { insideOf } from './dungeonShell';
import { emptyOut } from './hallWalls';
import { hangLamp } from './hangLamp';
import { candleLantern } from './lampForms';
import { box, groundShade, worldUv } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import { layTrue } from './trueUv';
import { lump, roughen } from './propKit';
import type { Mat } from './propMeshes';
import { block, DARK, drum, gable, IRON, rnd, TIMBER } from './workKit';
import type { LightSpot } from './worldLights';

/** What a piece is of: 'stone' is one dressed stone, or, where it is broader than any stone, a wall of them; 'courses' a wall however narrow. */
type Stuff = Mat | 'courses';

/** `groups`: what is built there; `hung`: a lantern's parts, which move of themselves and so are drawn on their own. */
export interface HillWorks { groups: Map<Mat, THREE.BufferGeometry[]>; hung: { mat: Mat; geo: THREE.BufferGeometry }[]; lights: LightSpot[] }

const LAMP_MAT = { iron: 'metal', glassware: 'glassware', faint: 'wax' } as const;

const PLAIN: BarrowLook = { front: 'trilith', wings: 'slabs', stuff: 'rock', tint: [0.5, 0.5, 0.48] };
const GAIN = 1.5; // the textures average about half brightness
const Z = HILL.brow + 0.3; // the front's middle, metres out from the doorway
const THICK = 0.8;
const WALL_FACE = 1.7; // metres: stone with a face broader than this each way is a wall of stones
const WOOD_SEED = 6; // (the seed the props' wood is drawn with: render/propMeshes.ts)

/** What one mouth, or one crown, is built of, in its own frame. */
class Works {
  readonly parts = new Map<Mat, THREE.BufferGeometry[]>();
  constructor(readonly look: BarrowLook, readonly rng: Rng, readonly seed: number) {}
  /** The masonry's own colour, `k` times as bright, no two blocks quite alike. */
  tone(k = 1, spread = 0.16): Rgb {
    return scaleRgb(this.look.tint as Rgb, GAIN * k * (1 - spread / 2 + spread * this.rng()));
  }
  /**
   * Lays pieces of `mat`, their texture at its true size (render/trueUv.ts). 2026-12-23: what is named stone is one dressed stone, but a face of it
   * broader than any stone, which is a wall and laid in courses: a pier, a quoin and a lintel had each a whole wall painted over it.
   */
  add(mat: Stuff, ...geos: THREE.BufferGeometry[]): void {
    for (const g of geos) {
      const broad = layTrue(g, mat === 'wood' ? WOOD_SEED : undefined);
      this.lay(mat === 'stone' && broad <= WALL_FACE ? 'hewn' : mat, g);
    }
  }
  /** What a wall of the masonry is of, whatever its stretches' size. */
  get wall(): Stuff {
    return this.look.stuff === 'stone' ? 'courses' : this.look.stuff;
  }
  /** Lays pieces whose texture is laid already. */
  lay(stuff: Stuff, ...geos: THREE.BufferGeometry[]): void {
    const mat = stuff === 'courses' || stuff === 'stone' ? this.look.courses ?? 'stone' : stuff;
    let list = this.parts.get(mat);
    if (!list) this.parts.set(mat, (list = []));
    for (const g of geos) list.push(g.index ? g.toNonIndexed() : g);
  }
  /** A dressed block of the masonry: `w` across, `h` high from `y`, `d` deep, its middle at (x, z). */
  dressed(w: number, h: number, d: number, x: number, y: number, z: number, k = 1, mat: Stuff = this.look.stuff): void {
    this.add(mat, worldUv(block(w, h, d, x, y + h / 2, z, this.tone(k, mat === 'stone' ? 0.16 : 0.08)), { x: 0, z: 0 })); // (laid by where it stands: courses run on from one piece of a front to the next, and no two stones show the same face)
  }
  /** A stone no one squared: a block with its faces knocked about, leaning by `lean` and `tilt`, its foot sunk. */
  rough(w: number, h: number, d: number, x: number, y: number, z: number, o: { lean?: number; tilt?: number; turn?: number; k?: number; taper?: number; mat?: Stuff } = {}): void {
    const g = block(w, h, d, 0, h / 2, 0, this.tone(o.k ?? 1, 0.24));
    const pos = g.getAttribute('position');
    const taper = o.taper ?? 0.82;
    for (let i = 0; i < pos.count; i++) {
      const s = 1 - (1 - taper) * (pos.getY(i) / h);
      pos.setX(i, pos.getX(i) * s);
      pos.setZ(i, pos.getZ(i) * s);
    }
    roughen(g, 0.075, this.rng() * 50, [0, h / 2, 0]);
    this.add(o.mat ?? 'rock', g.rotateY(o.turn ?? 0).rotateZ(o.tilt ?? 0).rotateX(o.lean ?? 0).translate(x, y, z));
  }
}

/** A stretch of a wall whose courses run on through the next, in its own frame yet (x along the wall, z through it): its texture laid by where it stands along the wall (`along`, its middle) and over the ground (`foot`). */
function coursed(g: THREE.BufferGeometry, long: number, along: number, foot: number): THREE.BufferGeometry {
  const [pos, nor, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')];
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i) + foot, pos.getZ(i)];
    const [nx, ny] = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i))];
    uv.setXY(i, (nx > 0.7 ? z + (nor.getX(i) > 0 ? long / 2 : -long / 2) + along : x + along) / 2, (ny > 0.7 ? z : y) / 2);
  }
  return g;
}

/** A round arch in the front: half the wall `W`, `top` over the ground, springing from `spring`, its ring of voussoirs proud of the wall. */
function arch(w: Works, W: number, spring: number, r: number, top: number, thick: number, mat: Stuff, ringMat: Stuff, rings = 1): void {
  for (const s of [-1, 1]) w.dressed(W - r, spring, thick, s * (W + r) / 2, 0, Z, 0.96, mat);
  const rows = 7;
  for (let k = 0; k < rows; k++) { // the wall about the ring, in courses
    const [y0, y1] = [(k * r) / rows, ((k + 1) * r) / rows];
    const cut = Math.sqrt(Math.max(0, r * r - y0 * y0));
    if (W - cut > 0.08) for (const s of [-1, 1]) w.dressed(W - cut, y1 - y0, thick, (s * (W + cut)) / 2, spring + y0, Z, 0.95, mat);
  }
  if (top > spring + r) w.dressed(W * 2, top - spring - r, thick, 0, spring + r, Z, 0.97, mat);
  for (let q = 0; q < rings; q++) {
    const [deep, from] = [0.42, r + q * 0.42];
    const n = 13 + q * 2;
    for (let i = 0; i < n; i++) {
      const phi = ((i + 0.5) / n) * Math.PI;
      const key = i === (n - 1) / 2;
      const g = block(((Math.PI * (from + deep / 2)) / n) * 0.97, deep * (key ? 1.35 : 1), thick + 0.22 - q * 0.08, 0, 0, 0, w.tone(key ? 1.2 : 1.02 + 0.08 * (i % 2)));
      w.add(ringMat, g.rotateZ(phi - Math.PI / 2).translate(Math.cos(phi) * (from + deep / 2), spring + Math.sin(phi) * (from + deep / 2), Z));
    }
  }
  for (const s of [-1, 1]) w.dressed(0.62, 0.3, thick + 0.26, s * (r + 0.24), spring - 0.3, Z, 1.12, ringMat); // the imposts
}

const GLYPH_TURNS = [0.4, 3.7, 1.9, 5.2, 2.8, 0.9, 4.4]; // radians: no two neighbours of the script alike
const R = 2.2; // half an arched way in
const FRONTS: Readonly<Record<BarrowLook['front'], (w: Works) => void>> = {
  castle(w) {
    arch(w, 3.6, 1.8, R, 5.5, THICK + 0.3, 'courses', 'stone', 2);
    for (let x = -3.2, k = 0; x < 3.4; x += 0.8, k++) { // what the years left of its battlements
      const h = [1.25, 0.5, 1.3, 0.25, 0, 0.7, 0.3, 1.1, 0.45][k] ?? 0.4;
      if (h) w.dressed(0.78, h, 0.7, x, 5.5, Z, 0.98);
    }
    for (const [s, h] of [[-1, 7.4], [1, 5.1]] as const) { // a square turret to either side, one of them fallen in
      w.dressed(1.9, h - 1.2, 2, s * 4.3, -0.3, Z - 0.1, 0.92);
      w.dressed(2.2, 0.7, 2.3, s * 4.3, -0.3, Z - 0.1, 0.8);
      for (let q = 0; q < 4; q++) w.dressed(0.9, 0.5 + 1.1 * w.rng(), 0.95, s * 4.3 + (q % 2 ? 0.48 : -0.48), h - 1.5, Z - 0.1 + (q < 2 ? 0.5 : -0.5), 1);
      w.add('stone', box(0.2, 1.3, 0.1, s * 4.3, 3.4, Z + 0.93, DARK));
    }
  },
  trilith(w) {
    for (const s of [-1, 1]) {
      w.rough(1.5, 4.3, 1.3, s * 2.95, -0.2, Z, { tilt: s * 0.03, taper: 0.8 });
      w.rough(1.35, 3.5, 1, s * 4.35, -0.3, Z - 0.1, { tilt: -s * 0.05, lean: -0.1, taper: 0.68, turn: -s * 0.25 });
      w.rough(1.2, 2.5, 0.9, s * 5.5, -0.3, Z + 0.25, { tilt: -s * 0.09, lean: -0.14, taper: 0.6, turn: -s * 0.4 });
    }
    w.rough(8.2, 1.35, 1.9, 0.15, 3.95, Z - 0.1, { tilt: 0.025, taper: 0.9 });
    w.rough(4.6, 0.85, 1.6, -0.6, 5.15, Z - 0.5, { tilt: -0.05, taper: 0.8, turn: 0.1 });
  },
  mausoleum(w) {
    const top = 4.3;
    for (const s of [-1, 1]) {
      w.dressed(1.98, top, THICK, s * 3.05, 0, Z, 0.95); // (its inner face a finger before the porch's, not in it)
      w.dressed(2.1, 0.5, THICK + 0.3, s * 3.05, -0.1, Z, 0.8, 'stone');
      for (const x of [2.42, 3.72]) { // a pilaster at each edge of the pier, its foot and its capital
        w.dressed(0.5, top - 0.75, THICK + 0.32, s * x, 0.4, Z, 1.12, 'stone');
        w.dressed(0.66, 0.35, THICK + 0.5, s * x, top - 0.35, Z, 1.2, 'stone');
      }
      w.add('stone', box(0.62, 1.7, THICK + 0.06, s * 3.07, 2.3, Z, scaleRgb(w.look.tint as Rgb, 0.62))); // a blind niche between them
      w.add('stone', drum(0.31, 0.31, THICK + 0.06, 10, 0, scaleRgb(w.look.tint as Rgb, 0.62)).rotateX(Math.PI / 2).translate(s * 3.07, 3.15, Z - (THICK + 0.06) / 2));
    }
    w.dressed(8.3, 0.62, THICK + 0.34, 0, top, Z, 1.02, 'stone');
    w.dressed(8.8, 0.24, THICK + 0.8, 0, top + 0.62, Z, 1.16, 'stone');
    w.add('stone', gable(4.4, 1.75, THICK + 0.5, top + 0.86, Z, w.tone(1.1)), gable(3.5, 1.3, THICK + 0.56, top + 1, Z, scaleRgb(w.look.tint as Rgb, 0.8)));
    w.add('stone', drum(0.42, 0.42, 0.16, 12, 0, w.tone(1.3)).rotateX(Math.PI / 2).translate(0, top + 1.45, Z + THICK / 2 + 0.24));
    for (const x of [-4.1, 4.1]) { // an urn at each end, one of them gone from its plinth
      w.dressed(0.7, 0.45, 0.7, x, top + 0.86, Z, 1.1, 'stone');
      if (x < 0) w.add('stone', drum(0.16, 0.36, 0.5, 9, top + 1.31, w.tone(1.15)).translate(x, 0, Z), drum(0.36, 0.2, 0.24, 9, top + 1.81, w.tone(1.05)).translate(x, 0, Z));
    }
    w.add('stone', box(0.2, 1.3, 0.2, 0, top + 3.1, Z, w.tone(1.15)), box(0.85, 0.2, 0.2, 0, top + 3.3, Z, w.tone(1.15))); // the cross at its peak
  },
  outhouse(w) {
    const top = 5;
    for (const s of [-1, 1]) {
      w.dressed(3.8, top, THICK, s * 4, 0, Z, 0.98);
      w.dressed(THICK, top + 0.4, 3, s * 5.6, 0, Z - 1.5, 0.92); // its end walls, run back into the hill
      for (const y of [0, 0.9, 1.8, 2.7, 3.6]) w.dressed(y % 1.8 ? 0.75 : 0.5, 0.88, THICK + 0.14, s * (R + 0.18), y, Z, 1.12, 'stone'); // quoins about the door
      for (const x of [3.6, 4.75]) w.add('stone', box(0.5, 1.95, THICK + 0.1, s * x, 3.1, Z, w.tone(1.14)), box(0.2, 1.6, THICK + 0.14, s * x, 3.1, Z, DARK)); // "only high narrow slits for windows"
    }
    w.dressed(4.2, top - 4.1, THICK, 0, 4.1, Z, 0.98);
    w.add('wood', block(5.6, 0.5, THICK + 0.24, 0, 3.85, Z, scaleRgb(TIMBER, 1.5)));
    const [run, rise] = [4.1, 2];
    w.add('shingle', block(12.4, 0.2, Math.hypot(run, rise), 0, 0, 0, scaleRgb([0.4, 0.41, 0.44], GAIN)).rotateX(Math.atan2(rise, run)).translate(0, top + rise / 2 - 0.05, Z + 0.7 - run / 2));
    for (let x = -5.7; x <= 5.8; x += 1.14) w.add('wood', box(0.16, 0.2, 0.6, x, top - 0.22, Z + 0.62, scaleRgb(TIMBER, 1.3))); // the rafters' ends under its eaves
  },
  vault(w) {
    arch(w, 3.9, 1.8, R, 5, THICK + 0.1, 'brick', 'stone', 2);
    for (const s of [-1, 1]) {
      w.dressed(1.1, 5, THICK + 0.7, s * 4.1, -0.2, Z, 0.9, 'brick');
      w.dressed(1.3, 0.24, THICK + 0.95, s * 4.1, 3.4, Z, 1.1, 'stone');
    }
    for (let x = -4.2; x <= 4.3; x += 0.6) w.dressed(0.3, 0.3, 0.3, x, 4.7, Z + THICK / 2 + 0.12, 0.85, 'brick'); // a corbel table under the parapet
    w.dressed(9.6, 0.26, THICK + 0.55, 0, 5, Z, 0.95, 'stone');
    w.dressed(5.4, 0.75, THICK - 0.2, -1.9, 5.26, Z, 0.92, 'brick');
    w.dressed(2, 0.4, THICK - 0.2, 1.9, 5.26, Z, 0.86, 'brick');
    w.dressed(5.6, 0.2, THICK + 0.1, -1.9, 6.01, Z, 1.05, 'stone');
    for (const [x, y] of [[-3.3, 0.9], [3.2, 2.6], [2.9, 4.4]] as const) w.add('brick', box(1.1, 0.5, THICK + 0.16, x, y, Z, scaleRgb([0.34, 0.32, 0.3], GAIN))); // patched, and sooted
  },
  cyclopean(w) {
    for (const s of [-1, 1]) {
      let y = -0.4;
      for (let k = 0; k < 3; k++) { // three blocks to a pier, none quite over the last
        const h = 1.62 - 0.1 * k;
        w.rough(2.5 - 0.15 * k, h, 2 - 0.15 * k, s * (3.5 + 0.1 * (w.rng() - 0.5)), y, Z - 0.2 + 0.18 * (w.rng() - 0.5), { taper: 0.96, turn: (w.rng() - 0.5) * 0.05, mat: 'hewn', k: 0.9 + 0.1 * k });
        y += h - 0.03;
      }
      w.rough(2.2, 2.6, 1.8, s * 5.9, -0.5, Z + 0.1, { taper: 0.94, tilt: s * 0.1, turn: s * 0.2, mat: 'hewn', k: 0.86 });
    }
    w.rough(9.4, 1.6, 2.3, 0, 4.05, Z - 0.2, { taper: 0.95, mat: 'hewn' });
    w.rough(3.6, 1.3, 1.9, -2.4, 5.6, Z - 0.35, { taper: 0.95, turn: 0.06, mat: 'hewn', k: 0.94 });
    w.rough(2.6, 1.3, 1.9, 1.2, 5.6, Z - 0.35, { taper: 0.93, tilt: -0.03, turn: -0.08, mat: 'hewn', k: 1.05 });
    const cut = scaleRgb(w.look.tint as Rgb, 0.55);
    for (let x = -4.1, k = 0; x <= 4.2; x += 0.82, k++) { // the curved script of the Great Race cut along the lintel, worn shallow: a curl, and within or about it another or a point
      const turn = GLYPH_TURNS[k % GLYPH_TURNS.length]!;
      const [big, wide] = [0.17 + 0.07 * w.rng(), 0.8 + 0.75 * w.rng()];
      const arc = (r: number, sweep: number, at: number, dx: number, dy: number): void => w.add('hewn', tinted(new THREE.TorusGeometry(r, 0.04, 4, 9, Math.PI * sweep).rotateZ(at).translate(x + dx, 4.77 + dy, Z + 0.93), cut));
      arc(big, wide, turn, 0, 0);
      if (k % 3 !== 1) arc(big * 0.5, 0.9 + 0.4 * w.rng(), turn + 2.4, 0.04 * Math.cos(turn), -0.05);
      if (k % 4 === 1) arc(0.03, 2, 0, 0.17, 0.2);
      if (k % 5 === 2) arc(big * 1.5, 0.35, turn + 3.6, -0.02, 0);
    }
  },
  reef(w) {
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) { // a pillar of four drums, each turned on the last
        const r = 0.92 - 0.07 * k;
        w.add('rock', roughen(drum(r, r * 0.94, 1.12, 8, 0, w.tone(1 + 0.06 * (k % 2))).rotateY(k * 0.4), 0.04, k + s, [0, 0.5, 0]).translate(s * (3 - 0.05 * k), -0.2 + k * 1.1, Z));
      }
      w.dressed(2.3, 0.4, 2.1, s * 2.95, 4.15, Z, 1.08, 'rock');
      for (let k = 0; k < 6; k++) { // what the reef has grown over them
        const r = 0.6 + 0.9 * w.rng();
        w.add('rock', lump(r, r * (0.8 + 0.5 * w.rng()), w.rng, w.tone(0.86, 0.3), scaleRgb(w.look.tint as Rgb, 1.7), 0.4, { seg: 9, rows: 7 }).translate(s * (4 + 1.7 * w.rng()), 0.2 + 3.2 * w.rng() * w.rng() + (k % 3), Z - 0.2 + 0.7 * (w.rng() - 0.5)));
      }
    }
    w.rough(8.6, 1.25, 1.9, 0, 4.5, Z - 0.1, { taper: 0.86, tilt: -0.03 });
    for (let x = -3.6; x < 4; x += 1.3) {
      const r = 0.55 + 0.6 * w.rng();
      w.add('rock', lump(r, r * 0.9, w.rng, w.tone(0.9, 0.3), scaleRgb(w.look.tint as Rgb, 1.7), 0.45, { seg: 9, rows: 7 }).translate(x, 5.7 + 0.2 * w.rng(), Z - 0.3));
    }
  },
};

const tinted = (g: THREE.BufferGeometry, c: Rgb): THREE.BufferGeometry => {
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
};

/** The porch under the hill's brow: its two sides and its roof. */
function porch(w: Works): void {
  const mat = w.wall;
  for (const s of [-1, 1]) w.dressed(MOUTH_SIDE[1] - MOUTH_SIDE[0], 4.3, HILL.brow - 0.1, (s * (MOUTH_SIDE[0] + MOUTH_SIDE[1])) / 2, -0.4, (HILL.brow + 0.4) / 2 - 0.1, 0.86, mat); // (their backs well within the wall: its rough stone left a crack there)
  w.dressed(MOUTH_SIDE[1] * 2, HILL.porch - 3.95, HILL.brow - 0.3, 0, 3.95, (HILL.brow + 0.4) / 2, 0.8, mat);
  for (const s of [-1, 1]) w.dressed(MOUTH_SIDE[0] - MOUTH_PIER + 0.05, 4, 0.3, (s * (MOUTH_SIDE[0] + MOUTH_PIER)) / 2, -0.05, Z - THICK / 2 + 0.05, 0.9, mat);
}

/** The walls of the cut, stepping down with the hill beside them to where it meets the land. */
function wings(w: Works, run: number, top: (a: number, o: number) => number): void {
  const slope = Math.atan(cutAt(HILL.brow + 1) - cutAt(HILL.brow));
  const kind = w.look.wings;
  const from = Z + THICK / 2;
  const n = Math.max(1, Math.round((run + 0.4 - from) / (kind === 'ashlar' ? 1.25 : 1.05)));
  const long = (run + 0.4 - from) / n;
  for (const s of [-1, 1]) {
    for (let k = 0; k < n; k++) {
      const o = from + (k + 0.5) * long;
      const a = cutAt(o);
      const h = Math.max(0.55, Math.min(4.6, Math.max(top(s * (a + 0.7), o - long / 2), top(s * (a + 1.1), o)) + 0.28));
      const len = long / Math.cos(slope); // (end to end: they ran three centimetres into one another, and where two tones of stone lay in one plane there it flickered: tests/landFights.test.ts)
      if (kind === 'ashlar') {
        for (const [geoH, y, d, tone, mat] of [[h + 0.4, -0.4, 0.8, 0.95, w.wall], [0.2, h, 1.02, 1.14, 'stone']] as const) {
          const g = block(len, geoH, d, 0, y + geoH / 2, 0, w.tone(tone, y < 0 ? 0.06 : 0.16));
          const stand = (b: THREE.BufferGeometry): THREE.BufferGeometry => b.rotateY(Math.PI / 2 + s * slope).translate(s * (a + 0.4), 0, o);
          if (y < 0) w.lay(mat, stand(coursed(g, len, -o, 0)));
          else w.add(mat, stand(g));
        }
      } else if (kind === 'slabs') {
        w.rough(0.95, h + 0.7 + 0.35 * w.rng(), len * 1.02, s * (a + 0.45), -0.45, o, { turn: s * slope + (w.rng() - 0.5) * 0.12, tilt: -s * (0.04 + 0.05 * w.rng()), taper: 0.84, mat: w.look.stuff === 'brick' ? 'stone' : w.look.stuff });
      } else {
        for (let y = -0.2; y < h; y += 0.75) {
          const r = 0.62 + 0.28 * w.rng();
          w.add('rock', boulder(r, w.rng, w.tone(0.95, 0.3), scaleRgb(w.look.tint as Rgb, 1.6)).translate(s * (a + 0.5 + 0.12 * y), y + 0.25, o + (w.rng() - 0.5) * 0.4));
        }
        w.dressed(0.5, h + 0.2, len, s * (a + 0.95), -0.3, o, 0.7, 'rock');
      }
    }
  }
}

/** A boulder of a dry wall, its stone's texture wrapped about it as often as it is long (a sphere's own runs once round). */
function boulder(r: number, rng: Rng, c: Rgb, top: Rgb): THREE.BufferGeometry {
  const g = lump(r, r * 0.85, rng, c, top, 0.4, { seg: 12, rows: 8 });
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 1.6);
  return g;
}

/** A wall's ruin between two points: blocks side by side, their tops where the years left them (`height` by the share along it). */
function ruinWall(w: Works, from: readonly [number, number], to: readonly [number, number], thick: number, height: (t: number) => number, foot: (x: number, z: number) => number, mat: Stuff = w.wall): void {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.max(1, Math.round(len / 0.95));
  const turn = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const h = height(t);
    if (h < 0.3) continue;
    const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    const y = foot(x, z) - 0.8;
    const g = block(len / n + 0.01, h + 0.8, thick, 0, (h + 0.8) / 2, 0, w.tone(0.95, 0.06)); // (one wall: no stretch of it a stone of its own colour)
    w.lay(mat, coursed(g, len / n, len * t, y).rotateY(turn).translate(x, y, z));
    if (w.rng() < 0.6) w.add(w.look.stuff === 'brick' ? 'brick' : 'hewn', block((len / n) * 0.55, 0.42, thick * 0.94, (w.rng() - 0.5) * 0.4, h + 1, 0, w.tone(1.02)).rotateY(turn).translate(x, y, z)); // a stone or two of the next course
  }
}

/** What stands on the crest, about the origin; `foot` is the hill's height there, off the crest's own. */
const CROWNS: Readonly<Record<NonNullable<BarrowLook['crown']>, (w: Works, foot: (x: number, z: number) => number) => void>> = {
  keep(w, foot) {
    const s = 3.6;
    const jag = (lo: number, hi: number, k: number) => (t: number): number => lo + (hi - lo) * t + 1.5 * (fbm(t * 5, k, w.seed, 2) - 0.5) * 2;
    const c: readonly (readonly [number, number])[] = [[-s, -s], [s, -s], [s, s], [-s, s]];
    ruinWall(w, c[0]!, c[1]!, 1.1, jag(12, 10, 1), foot);
    ruinWall(w, c[1]!, c[2]!, 1.1, jag(9.5, 4, 2), foot);
    ruinWall(w, c[2]!, c[3]!, 1.1, jag(3.5, 7.5, 3), foot);
    ruinWall(w, c[3]!, c[0]!, 1.1, jag(8, 12.5, 4), foot);
    for (const [x, z] of c) w.dressed(1.7, 2.2, 1.7, x, foot(x, z) - 0.8, z, 0.85);
    for (const y of [3.4, 7.2]) for (const side of [-1, 1]) w.add('stone', box(0.26, 1.5, 1.16, side * 1.1, y, -s, DARK), box(1.16, 1.5, 0.26, -s, y, side * 1.1, DARK));
    ruinWall(w, [s, -s], [s + 9, -s - 1.5], 0.95, jag(5, 1.2, 5), foot);
    ruinWall(w, [-s, s], [-s - 1.5, s + 8], 0.95, jag(4.4, 0.8, 6), foot);
  },
  blacktower(w, foot) {
    const [r, n] = [3.7, 20];
    for (let i = 0; i < n; i++) {
      const phi = (i / n) * Math.PI * 2;
      const t = 0.5 + 0.5 * Math.cos(phi - 0.7);
      const h = 9 + 11 * t ** 1.6 + 1.6 * (rnd(w.seed, i) - 0.5) * 2;
      const [x, z] = [Math.cos(phi) * r, Math.sin(phi) * r];
      const y = foot(x, z) - 1;
      const g = block(1.22, h + 1, 0.95, 0, (h + 1) / 2, 0, w.tone(0.95));
      const pos = g.getAttribute('position');
      for (let q = 0; q < pos.count; q++) pos.setZ(q, pos.getZ(q) - 0.045 * pos.getY(q)); // (drawn in as it goes up)
      w.lay('courses', coursed(g, 1.16, i * 1.16, y).rotateY(Math.PI / 2 - phi).translate(x, y, z));
      if (i % 5 === 1) for (let q = 3.5 + (i % 3); q < h - 2; q += 5) w.add('stone', box(0.3, 1.5, 1.1, 0, q, -0.045 * q, DARK).rotateY(Math.PI / 2 - phi).translate(x, y, z));
    }
    w.add('stone', drum(r + 1.1, r + 0.75, 2.2, 20, -1.2 + foot(0, 0), w.tone(0.8)));
    for (let k = 0; k < 9; k++) { // what fell from it
      const [a, d] = [w.rng() * 6.283, r + 1.6 + 3.5 * w.rng()];
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      w.rough(0.9 + 0.7 * w.rng(), 0.8 + 0.4 * w.rng(), 0.8, x, foot(x, z) - 0.25, z, { turn: w.rng() * 3, tilt: (w.rng() - 0.5) * 0.7, mat: 'stone' });
    }
  },
  steeple(w, foot) { // the church's own walls about its steeple (which is a prop: world/hillOutside.ts)
    const run = (lo: number, hi: number, k: number) => (t: number): number => Math.max(0, lo + (hi - lo) * t + 1.3 * (fbm(t * 6, k, w.seed, 2) - 0.5) * 2);
    ruinWall(w, [3, -3.4], [12, -3.4], 0.8, run(5.2, 2.6, 1), foot, 'brick');
    ruinWall(w, [3, 3.4], [10, 3.4], 0.8, run(4.6, 0.6, 2), foot, 'brick');
    ruinWall(w, [12.2, -3.4], [12.2, 1.2], 0.8, run(4.8, 3, 3), foot, 'brick');
  },
  ring(w, foot) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2;
      const [x, z] = [Math.cos(a) * 4.6, Math.sin(a) * 4.6];
      if (k === 3) w.rough(1.3, 3.1, 0.7, x, foot(x, z) + 0.15, z, { turn: a, lean: 1.45, mat: 'stone' });
      else w.rough(1.1 + 0.5 * w.rng(), 2.3 + 1.7 * w.rng(), 0.65, x, foot(x, z) - 0.6, z, { turn: Math.PI / 2 - a, tilt: (w.rng() - 0.5) * 0.3, lean: (w.rng() - 0.5) * 0.24, taper: 0.78, mat: 'stone' });
    }
    w.dressed(2.6, 0.9, 1.4, 0, foot(0, 0) - 0.2, 0, 0.9, 'stone');
    w.dressed(3, 0.26, 1.8, 0, foot(0, 0) + 0.7, 0, 1.1, 'stone');
  },
  chimney(w, foot) {
    const y = foot(0, 0) - 0.8;
    const mat = w.wall;
    w.dressed(1.9, 2.2, 1.5, 0, y, 0, 0.88, mat);
    w.dressed(1.45, 5.4, 1.1, 0, y, 0, 0.98, mat);
    w.dressed(1.75, 0.3, 1.4, 0, y + 5.2, 0, 1.1, 'stone');
    for (const x of [-0.36, 0.36]) w.add('brick', drum(0.24, 0.19, 0.75, 8, y + 5.5, scaleRgb([0.55, 0.38, 0.3], GAIN)).translate(x, 0, 0));
  },
  monoliths(w, foot) {
    const mat = w.look.stuff;
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + w.rng();
      const d = 1.5 + 2.1 * k;
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      const tall = k % 3 === 0;
      const [bw, bh, bd] = tall ? [1.6 + 0.5 * w.rng(), 5.5 + 3 * w.rng(), 1.3] : [2.4 + 1.4 * w.rng(), 1.9 + 0.8 * w.rng(), 2 + 0.7 * w.rng()];
      w.rough(bw, bh, bd, x, foot(x, z) - (tall ? 1 : 0.7), z, { turn: w.rng() * 3, tilt: (w.rng() - 0.5) * (tall ? 0.3 : 0.45), lean: (w.rng() - 0.5) * 0.3, taper: tall ? 0.7 : 0.94, mat });
    }
  },
};

/** Everything built at a dungeon's hill, in the world. */
export function hillWorks(d: DungeonLayout, h: Hill): HillWorks {
  const look = BARROWS[d.def.id] ?? PLAIN;
  const groups: HillWorks['groups'] = new Map();
  const lights: LightSpot[] = [];
  const hung: HillWorks['hung'] = [];
  const set = (w: Works, x: number, y: number, z: number, yaw: number): void => {
    for (const [mat, geos] of w.parts) for (const g of geos) (groups.get(mat) ?? groups.set(mat, []).get(mat)!).push(g.rotateY(yaw).translate(x, y, z));
  };
  h.mouths.forEach((m: HillMouth, q) => {
    const n = DIRS[m.side];
    const yaw = Math.atan2(n.x, n.z);
    const w = new Works(look, createRng(h.seed * 31 + q), h.seed);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    porch(w);
    FRONTS[look.front](w);
    wings(w, mouthRun(h, m), (a, o) => riseAt(h, m.x + a * c + o * s, m.z - a * s + o * c));
    if (look.lamp) { // an iron bracket beside the way in, and the lantern that sways on it (2026-12-23: with a candle alight behind its panes: lampForms.ts)
      const [x, y, z] = [2.75, 3.31, Z + THICK / 2 + 0.62];
      w.add('metal', box(0.08, 0.08, 0.7, x, y + 0.04, z - 0.27, IRON), box(0.12, 0.34, 0.05, x, y - 0.06, Z + THICK / 2 + 0.02, IRON));
      const lamp = emptyOut();
      hangLamp(lamp, lights, candleLantern(1.3), [x, y, z], { pivot: [x, y, z], axis: [0, 0, 1], swing: 0.05, rate: 0.9, phase: q }, { x: m.x, y: d.base, z: m.z, yaw }, { mendsSanity: true }); // (in the open, as a street's)
      hung.push(...(['iron', 'glassware', 'faint'] as const).flatMap((k) => lamp[k].map((geo) => ({ mat: LAMP_MAT[k], geo }))));
    }
    for (const geos of w.parts.values()) for (const g of geos) groundShade(g, 0.5, 1.5, [0.78, 1.02, 0.72]); // darker toward the ground, and green with its damp
    set(w, m.x, d.base, m.z, yaw);
  });
  const at = look.crown ? crestOf(h) : null;
  if (look.crown && at) {
    const n = DIRS[h.mouths[0]!.side];
    const yaw = Math.atan2(n.x, n.z);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const w = new Works(look, createRng(h.seed * 17 + 5), h.seed);
    const top = riseAt(h, at.x, at.z);
    CROWNS[look.crown](w, (x, z) => riseAt(h, at.x + x * c + z * s, at.z - x * s + z * c) - top);
    set(w, at.x, d.base + top, at.z, yaw);
  }
  const rooms = d.rooms.map(insideOf);
  for (const [mat, geos] of groups) groups.set(mat, geos.flatMap((g) => cutAway(g, rooms) ?? [])); // (2026-12-23: a stone of Y'ha-nthlei's crest, a metre in its hill, came through the ceiling under it)
  return { groups, hung, lights };
}
