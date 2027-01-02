/**
 * The skirts of the investigator's coat as cloth (2026-12-22): two sheets of seven columns by five nodes, from the belt to the hem, that lap in front and part behind. The top row is
 * sewn to the belt; the rest are points of heavy wool that fall, drag in the air they are carried through, keep their lengths, may fold but not stretch, are kept out by the legs
 * and the ground, and are drawn a little toward the way the coat was cut to hang. Solved by positions in many small steps, so it neither bursts nor depends on the picture's rate.
 * Each node has a side of his legs it belongs on, the way it faces as he stands, and is put out of a leg that way and no other: so a stride, a tumble or a step across himself
 * always finds the cloth about his legs, never between them; and what has been caught on the wrong side is drawn back over the leg, and gains no speed by it.
 * 2026-12-31: the lantern at his belt lies on it, and presses its hollow in it (lanternBulk.ts): the cloth goes in, never the lantern out, so neither shakes the other.
 * Pure: no Three.js; places are in the world, in metres. (Written flat, without small arrays: it runs some thousand times a frame.)
 */

import { HANGS, inHollow } from './lanternBulk';
import { BONES, LEG, outOfLegs } from './legBulk';

export const COLUMNS = 7;
export const NODES = 5; // down a column, from the belt to the hem
const SHEETS = 2; // his right cloth, then his left, each from his right to his left as seen from within
const SHEET = COLUMNS * NODES;
export const POINTS = SHEETS * SHEET;

export const COAT = {
  hz: 240, // substeps a second
  passes: 2, // over the constraints, each substep
  gravity: 9.81,
  drag: [0.4, 0.15], // 1/s and 1/m: a run lifts the tails a little, a sprint streams them behind him
  cut: [0, 420, 52, 20, 10], // 1/s², by node: how firmly it is drawn to where the cut would have it
  settle: [0, 24, 6, 3.4, 2.6], // 1/s, by node: how fast it stops swinging about its body
  give: [0, 1.01, 1.1, 1.24, 1.36], // the most of its width, by node: the flutes it falls in open as he sets his boots apart, and its front still closes before his knees; sat on, it has none
  goes: [0.4, 1.6, 9, 3], // metres a second from which he goes and no longer stands, and at which there is no standing in it; and how quickly the cloth is taken up, and let out again, a second
  within: [0.035, 0.2, 0.05], // metres: a leg of a man on foot is not left further in it than this at a substep's end (what lies under the coat is drawn 6 cm behind itself: figureSkin.ts `aUnder`), unless it must come so far to be out that the leg has gone by it; and the most it is moved for that at once, or its front would snap from his knees at a sprint
  strain: 0.025, // metres: the most a length is left over its own once the legs have pushed it, on foot
  under: 0.017, // metres: how far within the lantern at his belt its nodes lie (the wool is 11 mm out from them: `lap`)
  fold: 0.72, // the least of its width a panel may be pressed to
  droop: [0.5, 0.34, 0.22, 0.12], // the least share of each length, from the belt down, that lies the way it falls: so it flies out behind him and never over his belt, lining outward
  swing: [0, 0.1, 0.27, 0.44, 0.6], // metres, by node, from where the cut has it: beyond this it is held back
  through: 0.02, // metres a substep: how fast a fold caught on the wrong side of a leg is drawn back over it...
  deep: [0.035, 0.1], // ...and how far in it must be to be caught there, not merely pressed: as he goes or rides, and as he strikes (a lunge brings a thigh 4 cm in a substep, and what was eased over it then would be left within it)
  reach: 0.4, // metres the two front edges may part, at the hem
  shut: [0.014, 14, 3], // metres the left front is over the right at the least as he stands: a gust does not open him, nor the lantern, which presses its hollow in that cloth and takes the width of it from the edge; and how soon that is let go as he strikes or sets off, when a thigh wants the room, and holds again, 1/s
  shuts: 0.0006, // ...and metres they are drawn together at once: wide apart, as when he gets down, it falls to by its own weight
  lap: 0.005, // metres: how far within the line of the left cloth's front the right's lies, where it goes on beneath it (that line is a chord of the coat: 5 mm within it is 11 within the cloth)
  crossed: 0.035, // metres: further the wrong side of it than this, it is drawn back little by little, `through` a substep
  rub: 0.5, // the share of its slide along the ground a node loses in a substep
  fastest: 14, // m/s about the body
  // no real coat is ever in a dodge as quick as a game's: what is harder or faster than these, the cloth is carried through with him
  felt: 22, // m/s² along the ground
  sink: 5, // m/s² downward: less than its weight, so that it never floats as he drops
  breeze: 6.6, // m/s of air
  kick: 0.8, // the share of a leg's push that moves the cloth and does not throw it
  flutter: 0.28, // of the air's push, shaken across the cloth
} as const;

export interface CoatCloth {
  p: Float32Array; // where each node is
  v: Float32Array;
  /** The lengths it was cut to: down each column, and across each row. */
  down: Float32Array;
  across: Float32Array;
  /** Which way each node faces as he stands: level, by his left and his front. */
  home: Float32Array;
  pin: Float32Array; // the last frame's sewn row and cut, from which the substeps go on to this frame's
  legs: Float32Array;
  hangs: Float32Array; // ...and his lantern
  hips: Float32Array; // and how fast his hips went, m/s
  ease: number; // how much of `COAT.give` it has: all of it as he stands (1), none as he goes (0)
  shut: number; // how much of `COAT.shut` holds: none as he strikes, goes or sits
}

export interface CoatFrame {
  /** Where the cut has each node now, the top row sewn there. */
  cut: Float32Array;
  legs: Float32Array; // (legBulk.ts)
  /** How the lantern hangs that lies on it (lanternBulk.ts), where one does. */
  hangs?: Float32Array;
  floor: number;
  /** Which way it falls: down, or, as he tumbles, along his legs. */
  fall: readonly [number, number, number];
  wind: readonly [number, number, number];
  time: number;
  striking?: boolean;
  seat?: CoatSeat; // when he sits; `floor` is then the cushion
  bed?: CoatBed; // when he lies on what is no broader than a bench; `floor` is then its top
}

/** How his coat lies as he sits: its front along his thighs, its tails under him, and what is past the seat's front edge falling before his shins. */
export interface CoatSeat {
  /** How much of each node lies along his thighs (0 to 1), and so falls ahead as well as down. */
  lap: Float32Array;
  /** 1: it is under him, and his legs do not put it out... */
  under: Uint8Array;
  /** ...and how firmly he sits on it, or it lies in the crease of his lap (0 to 1): held where the cut has it. */
  sat: Float32Array;
  /** The front edge: a point of it, and the way ahead (x, z); and how far under the cushion the cloth may fall past it. */
  edge: [number, number, number, number];
  drop: number;
}

/** What he lies on where that ends beside him (2027-01-02: a bench, over whose edge a skirt of his coat has slipped): a point of its middle line and the way across it, level (x, z); half as wide as it is; and how
 *  far under its top the cloth may hang past it. */
export interface CoatBed {
  at: readonly [x: number, z: number];
  across: readonly [x: number, z: number];
  half: number;
  drop: number;
  /** How far the right front of the coat is thrown open, 0 to 1: it lies out over that edge then, and nothing draws it shut. */
  open: number;
}
const BEDDED = { droop: 0.25, apart: 1.1 }; // the share of `COAT.droop` that holds where he lies: cloth sinks between his legs, and does not stand off along them; and the metres his fronts may part when they are thrown open

/** A cloth cut to `rest` (each node's place as he stands: xyz by sheet, column, node; his hips' middle at x = z = 0). */
export function createCoat(rest: Float32Array): CoatCloth {
  const down = new Float32Array(POINTS);
  const across = new Float32Array(POINTS);
  const home = new Float32Array(2 * POINTS);
  const dist = (i: number, j: number): number => Math.hypot(rest[3 * i] - rest[3 * j], rest[3 * i + 1] - rest[3 * j + 1], rest[3 * i + 2] - rest[3 * j + 2]);
  for (let i = 0; i < POINTS; i++) {
    const k = i % NODES;
    if (k + 1 < NODES) down[i] = dist(i, i + 1);
    if ((i % SHEET) + NODES < SHEET) across[i] = dist(i, i + NODES);
    const x = rest[3 * i], z = rest[3 * i + 2] - 0.025;
    const r = Math.hypot(x, z);
    home[2 * i] = x / r;
    home[2 * i + 1] = z / r;
  }
  return { p: rest.slice(), v: new Float32Array(3 * POINTS), down, across, home, pin: rest.slice(), legs: new Float32Array(BONES * LEG), hangs: new Float32Array(HANGS), hips: new Float32Array(3), ease: 1, shut: 1 };
}

/** Moves i and j to be no more than `length` apart and no less than `least`. A sewn node (weight 0) stays. */
function hold(p: Float32Array, i: number, j: number, wi: number, length: number, least: number, stiff: number): void {
  const a = 3 * i, b = 3 * j;
  const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
  const d = Math.sqrt(x * x + y * y + z * z);
  if (d < 1e-9) return;
  const want = d > length ? length : d < least ? least : d;
  if (want === d) return;
  const k = (stiff * (d - want)) / (d * (wi + 1));
  p[a] += x * k * wi;
  p[a + 1] += y * k * wi;
  p[a + 2] += z * k * wi;
  p[b] -= x * k;
  p[b + 1] -= y * k;
  p[b + 2] -= z * k;
}

const legs = new Float32Array(BONES * LEG); // this substep's
const before = new Float32Array(3 * POINTS);
const target = new Float32Array(3 * POINTS);
const caught = new Uint8Array(POINTS);
let pressedTo: number = COAT.deep[0]; // which of `COAT.deep` holds in this step
const push = new Float32Array(3);
const hangs = new Float32Array(HANGS); // this substep's lantern
let hung = false; // whether there is one

/** How far a point of the cloth that faces (hx, hz) must go, the way it faces, to have his legs behind it, or no more than `within` metres before it: into `push`. */
const outOf = (x: number, y: number, z: number, hx: number, hz: number, within = 0): number => outOfLegs(legs, x, y, z, hx, hz, within, push);

/** A node put out of a leg it is `deep` in: a pressed fold at once, and carried, not thrown, for `kick` of the way; one with the leg come right into it a little at a time, and gains nothing by it. */
function shove(p: Float32Array, a: number, deep: number): void {
  const pressed = deep <= pressedTo;
  const share = pressed ? 1 : COAT.through / (COAT.passes * deep);
  const kick = pressed ? COAT.kick : 1;
  for (let x = 0; x < 3; x++) {
    p[a + x] += push[x] * share;
    before[a + x] += push[x] * share * kick;
  }
}

/** The cloth of his left side put in from under the lantern, which lies on it (2026-12-31): every node there, and what is between it and the next ones down and across, for the lantern is no wider than a panel. It is carried, and hardly thrown. */
function layUnder(p: Float32Array): void {
  for (let i = SHEET; i < POINTS; i++) {
    const k = i % NODES;
    if (k) comeIn(p, i, i, 0, 1, 0);
    if (k + 1 < NODES) for (let n = 1; n < 4; n++) comeIn(p, i, i + 1, n / 4, k ? 1 : 0, 1);
    if (k && i + NODES < POINTS) for (let n = 1; n < 4; n++) comeIn(p, i, i + NODES, n / 4, 1, 1);
  }
}
/** The point `u` of the way from node i to node j, put in by what of the two is free to go (`fi`, `fj`: 0 where it is sewn). */
function comeIn(p: Float32Array, i: number, j: number, u: number, fi: number, fj: number): void {
  const a = 3 * i, b = 3 * j, w = 1 - u;
  const deep = inHollow(hangs, p[a] * w + p[b] * u, p[a + 1] * w + p[b + 1] * u, p[a + 2] * w + p[b + 2] * u, COAT.under);
  if (deep <= 0) return;
  const wa = w * fi, wb = u * fj, share = wa * wa + wb * wb;
  if (share < 0.05) return;
  const by = Math.min(deep, COAT.through) / share;
  for (let x = 0; x < 3; x++) {
    const go = -hangs[6 + x] * by;
    p[a + x] += go * wa;
    before[a + x] += go * wa * COAT.kick;
    if (!wb) continue;
    p[b + x] += go * wb;
    before[b + x] += go * wb * COAT.kick;
  }
}

/** The columns that lie over one another in front, each against each strip of the other cloth: which column of the whole coat it is, that strip's first, and on which side of it the column belongs (-1: within it). */
const LAPS: readonly (readonly [column: number, strip: number, side: number])[] = [
  [COLUMNS - 1, COLUMNS, -1], [COLUMNS - 1, COLUMNS + 1, -1], [COLUMNS - 2, COLUMNS, -1], [COLUMNS - 2, COLUMNS + 1, -1],
  [COLUMNS, COLUMNS - 2, 1], [COLUMNS, COLUMNS - 3, 1], [COLUMNS + 1, COLUMNS - 2, 1],
];

/**
 * His left cloth kept over his right where they lap in front, so that neither comes through the other: each node of the one that lies along a strip of the other is put to the side of it
 * that it belongs on, both giving way alike. Where they have come to be crossed (a tumble, a knee flung up) they are drawn past one another a little at a time. `was`: where the nodes were as
 * the substep began, carried with them, so that nothing is thrown by it.
 */
export function layLaps(p: Float32Array, was?: Float32Array): void {
  for (let k = 1; k < NODES; k++)
    for (let l = 0; l < LAPS.length; l++) {
      const [column, strip, side] = LAPS[l];
      const n = 3 * (column * NODES + k), a = 3 * (strip * NODES + k), b = a + 3 * NODES, up = a - 3;
      const ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], ez = p[b + 2] - p[a + 2];
      const x = p[n] - p[a], y = p[n + 1] - p[a + 1], z = p[n + 2] - p[a + 2];
      const t = (x * ex + y * ey + z * ez) / (ex * ex + ey * ey + ez * ez + 1e-9);
      if (t < 0 || t > 1) continue;
      // out of the coat there: square to the strip and to the way it hangs
      const dx = p[a] - p[up], dy = p[a + 1] - p[up + 1], dz = p[a + 2] - p[up + 2];
      let nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex;
      const size = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (size < 1e-9) continue;
      const off = (side * (x * nx + y * ny + z * nz)) / size;
      const deep = COAT.lap - off;
      if (deep <= 0 || deep > 0.2) continue; // (a hand's breadth and more the wrong side of it is not lying on it at all: a tail flung round)
      const give = ((was && deep > COAT.crossed ? COAT.through / COAT.passes : deep) * side) / (2 * size);
      nx *= give;
      ny *= give;
      nz *= give;
      const [ga, gb] = [1 - t, t];
      p[n] += nx;
      p[n + 1] += ny;
      p[n + 2] += nz;
      p[a] -= nx * ga;
      p[a + 1] -= ny * ga;
      p[a + 2] -= nz * ga;
      p[b] -= nx * gb;
      p[b + 1] -= ny * gb;
      p[b + 2] -= nz * gb;
      if (!was) continue;
      was[n] += nx;
      was[n + 1] += ny;
      was[n + 2] += nz;
      was[a] -= nx * ga;
      was[a + 1] -= ny * ga;
      was[a + 2] -= nz * ga;
      was[b] -= nx * gb;
      was[b + 1] -= ny * gb;
      was[b + 2] -= nz * gb;
    }
}

/** Draws his two front edges over each other again where they have parted further than to lie `over` metres one on the other, each half the way. */
function shutFront(p: Float32Array, over: number): void {
  if (over < 1e-4) return;
  const [right, left] = [3 * 3 * NODES, 3 * (SHEET + 3 * NODES)]; // (sewn at his sides)
  const x = target[left] - target[right], z = target[left + 2] - target[right + 2];
  const d = Math.sqrt(x * x + z * z);
  if (d < 1e-6) return;
  for (let k = 2; k < NODES; k++) {
    const a = 3 * (SHEET - NODES + k), b = 3 * (SHEET + k);
    const parted = over + ((p[b] - p[a]) * x + (p[b + 2] - p[a + 2]) * z) / d;
    if (parted <= 0) continue;
    const by = Math.min(parted, COAT.shuts) / (2 * d);
    p[a] += x * by;
    p[a + 2] += z * by;
    p[b] -= x * by;
    p[b + 2] -= z * by;
  }
}

function constrain(c: CoatCloth, fall: readonly [number, number, number], seat?: CoatSeat, bed?: CoatBed): void {
  const { p, down, across, home } = c;
  const [fx, fy, fz] = fall;
  const droop = bed ? BEDDED.droop : 1;
  for (let i = 0; i < POINTS; i++) {
    const k = i % NODES;
    if (k + 1 < NODES) {
      const a = 3 * i;
      const lap = seat ? seat.lap[i + 1] : 0, one = lap ? 1 / Math.sqrt(1 + lap * lap) : 1; // (in his lap it falls ahead as well as down, and never back over itself)
      const x = (fx + (lap && lap * seat!.edge[2])) * one, y = fy * one, z = (fz + (lap && lap * seat!.edge[3])) * one;
      const short = droop * COAT.droop[k] * down[i] - ((p[a + 3] - p[a]) * x + (p[a + 4] - p[a + 1]) * y + (p[a + 5] - p[a + 2]) * z);
      if (short > 0) {
        p[a + 3] += x * short;
        p[a + 4] += y * short;
        p[a + 5] += z * short;
      }
      hold(p, i, i + 1, k ? 1 : 0, down[i], down[i], 1);
    }
    if (k && across[i]) hold(p, i, i + NODES, 1, across[i] * (seat ? 1.01 : 1.01 + Math.max(0, COAT.give[k] - 1.01) * c.ease), across[i] * COAT.fold, 0.7);
  }
  // buttoned in front as far as the hips, and free below but for the reach of the cloth; sewn behind down to the vent
  for (let k = 1; k < NODES; k++) {
    hold(p, SHEET - NODES + k, SHEET + k, 1, 0.055 + ((COAT.reach + BEDDED.apart * (bed?.open ?? 0)) * (k - 1)) / (NODES - 2), 0, 0.6);
    if (k < 3) hold(p, k, POINTS - NODES + k, 1, 0.012, 0, 0.8);
  }
  if (!seat && !bed?.open) {
    shutFront(p, COAT.shut[0] * c.shut * c.ease * c.ease);
    layLaps(p, before);
  }
  for (let i = 0; i < POINTS; i++) {
    const k = i % NODES, a = 3 * i;
    if (!k) continue;
    // no further from the way it is cut than cloth sewn at the waist can swing
    const x = p[a] - target[a], y = p[a + 1] - target[a + 1], z = p[a + 2] - target[a + 2];
    const d = Math.sqrt(x * x + y * y + z * z);
    if (d > COAT.swing[k]) {
      const back = (0.35 * (d - COAT.swing[k])) / d;
      p[a] -= x * back;
      p[a + 1] -= y * back;
      p[a + 2] -= z * back;
    }
    if (seat?.sat[i]) for (let n = 0; n < 3; n++) p[a + n] += (target[a + n] - p[a + n]) * seat.sat[i];
    // out of the legs: every node, and the cloth half-way to the next one down and across
    if (caught[i] || seat?.under[i]) continue;
    const hx = home[2 * i], hz = home[2 * i + 1];
    const into = outOf(p[a], p[a + 1], p[a + 2], hx, hz);
    if (into) shove(p, a, into);
    for (let to = 0; to < 2; to++) {
      const j = to ? i + NODES : i + 1;
      if ((to ? !across[i] : k + 1 === NODES) || caught[j] || seat?.under[j]) continue;
      const b = 3 * j;
      const deep = outOf((p[a] + p[b]) / 2, (p[a + 1] + p[b + 1]) / 2, (p[a + 2] + p[b + 2]) / 2, (hx + home[2 * j]) / 2, (hz + home[2 * j + 1]) / 2);
      if (!deep) continue;
      shove(p, a, deep); // (a thigh that has come between the two)
      shove(p, b, deep);
    }
  }
  if (hung) layUnder(p);
}

/** How far a point is over the edge of what he lies on, metres (less than nothing: so far within it), by `side` (1 or -1) of its middle line. */
const besides = ({ at, across, half }: CoatBed, x: number, z: number, side: number): number => side * ((x - at[0]) * across[0] + (z - at[1]) * across[1]) - half;
/** Which side of it a point is on. */
const sideOf = ({ at, across }: CoatBed, x: number, z: number): number => ((x - at[0]) * across[0] + (z - at[1]) * across[1] < 0 ? -1 : 1);

/** The cloth kept out of a bench he lies on where it goes over its edge: what is between two nodes of it, one on the top and one hanging, is straight, and would cut the corner off. */
function overEdge(p: Float32Array, bed: CoatBed, top: number, across: Float32Array): void {
  for (let i = 0; i < POINTS; i++) {
    const k = i % NODES;
    for (let to = 0; to < 2; to++) {
      const j = to ? i + NODES : i + 1;
      if (to ? !across[i] || !k : k + 1 === NODES) continue;
      const a = 3 * i, b = 3 * j;
      for (let n = 1; n < 4; n++) {
        const u = n / 4, w = 1 - u;
        const x = p[a] * w + p[b] * u, y = p[a + 1] * w + p[b + 1] * u, z = p[a + 2] * w + p[b + 2] * u;
        const side = sideOf(bed, x, z);
        const [deep, out] = [top - y, -besides(bed, x, z, side)];
        if (deep <= 0 || out <= 0) continue;
        const [wa, wb] = [k ? w : 0, u];
        const share = wa * wa + wb * wb;
        if (share < 0.05) continue;
        const by = Math.min(deep, out, 0.03) / share;
        const [gx, gy, gz] = deep < out ? [0, by, 0] : [side * bed.across[0] * by, 0, side * bed.across[1] * by];
        for (const [q, s] of [[a, wa], [b, wb]] as const) {
          p[q] += gx * s;
          p[q + 1] += gy * s;
          p[q + 2] += gz * s;
          before[q] += gx * s;
          before[q + 1] += gy * s;
          before[q + 2] += gz * s;
        }
      }
    }
  }
}

/** Metres a node is past the seat's front edge. */
const ahead = ({ edge }: CoatSeat, p: Float32Array, a: number): number => (p[a] - edge[0]) * edge[2] + (p[a + 2] - edge[1]) * edge[3];

/** The cloth put where the cut has it, at rest and out of the legs: after a jump, or for a picture of one moment. */
export function dropCoat(c: CoatCloth, f: CoatFrame): void {
  c.p.set(f.cut);
  c.v.fill(0);
  c.pin.set(f.cut);
  c.legs.set(f.legs);
  if (f.hangs) c.hangs.set(f.hangs);
  c.hips.fill(0);
  c.ease = 1;
  c.shut = Number(!f.striking && !f.seat);
  for (let i = 0; i < 5; i++) stepCoat(c, f, 0.1, 6);
  c.v.fill(0);
}

/** The cloth held as it hangs while a blow holds him, and gone along with what he still moves by. */
export function carryCoat(c: CoatCloth, f: CoatFrame): void {
  for (let i = 0; i < c.p.length; i++) c.p[i] += f.cut[i] - c.pin[i];
  c.pin.set(f.cut);
  c.legs.set(f.legs);
  if (!f.hangs) return;
  c.hangs.set(f.hangs);
  hangs.set(f.hangs);
  layUnder(c.p); // (which swings on while he is held)
}

/** One frame of `dt` seconds. */
export function stepCoat(c: CoatCloth, f: CoatFrame, dt: number, calm = 1): void {
  const { p, v, pin, hips, down } = c;
  const { seat, bed } = f;
  hung = !!f.hangs;
  if (f.hangs && !c.hangs[4]) c.hangs.set(f.hangs); // (hung on him this moment)
  pressedTo = COAT.deep[f.striking ? 1 : 0];
  const steps = Math.max(1, Math.ceil(dt * COAT.hz - 1e-6));
  const h = dt / steps;
  // the hips' own speed: the sides' second nodes, right and left
  const [ra, la] = [3 * (3 * NODES + 1), 3 * (SHEET + 3 * NODES + 1)];
  const vx = (f.cut[ra] - pin[ra] + f.cut[la] - pin[la]) / (2 * dt);
  const vy = (f.cut[ra + 1] - pin[ra + 1] + f.cut[la + 1] - pin[la + 1]) / (2 * dt);
  const vz = (f.cut[ra + 2] - pin[ra + 2] + f.cut[la + 2] - pin[la + 2]) / (2 * dt);
  const [jx, jz] = [vx - hips[0], vz - hips[2]];
  const thrown = Math.sqrt(jx * jx + jz * jz);
  const share = thrown > COAT.felt * dt ? 1 - (COAT.felt * dt) / thrown : 0;
  const drop = Math.min(0, vy - hips[1] + COAT.sink * dt);
  if (share || drop)
    for (let i = 0; i < v.length; i += 3) {
      v[i] += jx * share;
      v[i + 1] += drop;
      v[i + 2] += jz * share;
    }
  hips[0] = vx;
  hips[1] = vy;
  hips[2] = vz;
  const going = Math.min(1, Math.max(0, (Math.sqrt(vx * vx + vz * vz) - COAT.goes[0]) / (COAT.goes[1] - COAT.goes[0])));
  c.ease += (1 - going - c.ease) * (1 - Math.exp(-COAT.goes[going > 1 - c.ease ? 2 : 3] * dt));
  const shuts = f.striking ? 0 : 1 - going;
  if (seat) c.shut = 0; // (it closes little by little once he has got down)
  else c.shut += (shuts - c.shut) * (1 - Math.exp(-COAT.shut[shuts < c.shut ? 1 : 2] * dt));
  const wx = f.wind[0], wy = f.wind[1], wz = f.wind[2];
  const gx = COAT.gravity * f.fall[0], gy = COAT.gravity * f.fall[1], gz = COAT.gravity * f.fall[2];
  for (let n = 1; n <= steps; n++) {
    const u = n / steps;
    for (let i = 0; i < target.length; i++) target[i] = pin[i] + (f.cut[i] - pin[i]) * u;
    for (let i = 0; i < legs.length; i++) legs[i] = c.legs[i] + (f.legs[i] - c.legs[i]) * u;
    if (f.hangs) for (let i = 0; i < HANGS; i++) hangs[i] = c.hangs[i] + (f.hangs[i] - c.hangs[i]) * u;
    before.set(p);
    for (let i = 0; i < POINTS; i++) {
      const k = i % NODES, a = 3 * i;
      if (!k) {
        p[a] = target[a];
        p[a + 1] = target[a + 1];
        p[a + 2] = target[a + 2];
        continue;
      }
      // the air it is carried through, and what the cloth itself makes of it
      const ax = v[a] - wx, ay = v[a + 1] - wy, az = v[a + 2] - wz;
      const speed = Math.min(COAT.breeze, Math.sqrt(ax * ax + ay * ay + az * az));
      const drag = COAT.drag[0] + COAT.drag[1] * speed;
      const level = Math.sqrt(ax * ax + az * az);
      const shake = level < 0.3 ? 0 : (COAT.flutter * COAT.drag[1] * speed * speed * Math.sin(f.time * (9 + 1.7 * speed) - 1.5 * k + (1.9 * (i - k)) / NODES) * k) / ((NODES - 1) * level); // level, across the way it goes
      const s = COAT.settle[k] * calm, g = COAT.cut[k];
      let nx = v[a] + h * (gx - drag * ax + s * (vx - v[a]) + g * (target[a] - p[a]) + shake * az);
      let ny = v[a + 1] + h * (gy - drag * ay + s * (vy - v[a + 1]) + g * (target[a + 1] - p[a + 1]));
      let nz = v[a + 2] + h * (gz - drag * az + s * (vz - v[a + 2]) + g * (target[a + 2] - p[a + 2]) - shake * ax);
      const over = Math.sqrt((nx - vx) * (nx - vx) + (ny - vy) * (ny - vy) + (nz - vz) * (nz - vz)) / COAT.fastest;
      if (over > 1) {
        nx = vx + (nx - vx) / over;
        ny = vy + (ny - vy) / over;
        nz = vz + (nz - vz) / over;
      }
      p[a] += h * nx;
      p[a + 1] += h * ny;
      p[a + 2] += h * nz;
    }
    for (let i = 0; i < POINTS; i++) {
      const deep = i % NODES && !seat?.under[i] ? outOf(p[3 * i], p[3 * i + 1], p[3 * i + 2], c.home[2 * i], c.home[2 * i + 1]) : 0;
      caught[i] = deep > pressedTo ? 1 : 0;
      if (!caught[i]) continue;
      const a = 3 * i;
      if (seat) { // (a seated leg is still about his hips: what speed the fold has into it, it loses, or it would fall there for ever and be put back as often)
        const far = push[0] * push[0] + push[1] * push[1] + push[2] * push[2] + 1e-9;
        const into = Math.min(0, ((p[a] - before[a] - vx * h) * push[0] + (p[a + 1] - before[a + 1] - vy * h) * push[1] + (p[a + 2] - before[a + 2] - vz * h) * push[2]) / far);
        for (let n = 0; n < 3; n++) p[a + n] -= push[n] * into;
      }
      for (let k = 0; k < COAT.passes; k++) shove(p, a, deep);
    }
    for (let pass = 0; pass < COAT.passes; pass++) constrain(c, f.fall, seat, bed);
    if (bed) overEdge(p, bed, f.floor, c.across);
    if (!seat)
      for (let i = 0; i < POINTS; i++) {
        const a = 3 * i;
        if (!(i % NODES)) continue;
        const deep = outOf(p[a], p[a + 1], p[a + 2], c.home[2 * i], c.home[2 * i + 1], COAT.within[0]);
        if (deep && deep < COAT.within[1]) { // (the legs have the last word: what the lengths have drawn back into one shows as a knee through the coat)
          const share = Math.min(1, COAT.within[2] / deep);
          for (let x = 0; x < 3; x++) {
            p[a + x] += push[x] * share;
            before[a + x] += push[x] * share;
          }
        }
        hold(p, i - 1, i, 0, down[i - 1] + COAT.strain, 0, 1);
      }
    if (hung) layUnder(p); // (and the lantern, which his leg has put as far out already)
    for (let i = 0; i < POINTS; i++) {
      const a = 3 * i;
      if (!(i % NODES)) continue;
      const side = bed ? sideOf(bed, p[a], p[a + 2]) : 0;
      const past = bed ? besides(bed, p[a], p[a + 2], side) : seat ? ahead(seat, p, a) : 0;
      if (bed && past > p[a + 1] - f.floor) { // over its edge, or nearer to coming out there than up through its top
        const over = Math.min(0, past);
        p[a] -= over * side * bed.across[0];
        p[a + 2] -= over * side * bed.across[1];
        p[a + 1] = Math.max(p[a + 1], f.floor - bed.drop);
      } else if (p[a + 1] < f.floor) {
        if (seat && (past > p[a + 1] - f.floor || ahead(seat, target, a) > 0)) { // before the seat, nearer to coming out there than up through the cushion, or cut to hang there
          const over = Math.min(0, Math.max(past, -COAT.through));
          p[a] -= over * seat.edge[2];
          p[a + 2] -= over * seat.edge[3];
          p[a + 1] = Math.max(p[a + 1], f.floor - seat.drop);
        } else {
          p[a + 1] = f.floor;
          p[a] += (before[a] - p[a]) * COAT.rub;
          p[a + 2] += (before[a + 2] - p[a + 2]) * COAT.rub;
        }
      }
      v[a] = (p[a] - before[a]) / h;
      v[a + 1] = (p[a + 1] - before[a + 1]) / h;
      v[a + 2] = (p[a + 2] - before[a + 2]) / h;
    }
  }
  c.pin.set(f.cut);
  c.legs.set(f.legs);
  if (f.hangs) c.hangs.set(f.hangs);
  else c.hangs.fill(0);
}
