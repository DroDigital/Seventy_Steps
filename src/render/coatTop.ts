/**
 * The investigator's coat above the belt, as cloth (2026-12-31): the wool over his back, his sides and his chest, from the belt to the yoke, and the edge of the collar that stands about his neck.
 * It is a coat that fits, buttoned, belted and strapped: so it is not a sheet let fall about him, as the skirts are (coatCloth.ts), but a skin of wool that lies where it was cut and has a
 * finger's breadth to go in: most between his shoulder blades and the belt, little where it is buttoned, next to nothing under the strap. Two things move it. His body folds it: where a bend, a
 * twist or a shoulder squeezes the wool it rises in folds across the way it is squeezed, and where it is drawn tight it lies flat. And it has a weight of its own: it comes after him as he
 * quickens, slows and turns, is shaken at each step and stands off his back as he runs; so the folds come a moment after what makes them, and settle after it.
 * Each node says how far the wool there is from where the cut has it (out from him, round him and up), and how high it is folded each of four ways (`WAYS`): the folds themselves, a hand's
 * breadth from one to the next, are too fine for the nodes, and are laid by each point of the coat for itself (shaders/looseCoat.ts). Pure: no Three.js; metres and seconds.
 */

export const TOP_COLUMNS = 32; // round him, from his back by his right side, his front and his left
/** The heights the cloth is solved at as he was cut, metres: from the belt's upper edge to the yoke, the root of the collar, and the collar. */
export const TOP_ROWS = [1.19, 1.221, 1.252, 1.283, 1.314, 1.345, 1.376, 1.407, 1.438, 1.469, 1.5, 1.57, 1.63, 1.69] as const;
export const TOP_NODES = TOP_COLUMNS * TOP_ROWS.length;
/** How freely the cloth goes at each: not at all where it is held by the belt, lies on his shoulders and is sewn to the collar. */
const FREE = [0, 0.5, 0.85, 1, 1, 1, 0.95, 0.8, 0.55, 0.28, 0, 0, 0.45, 1] as const;
const YOKE = 10;

export const TOP = {
  hz: 60, // substeps a second
  weight: 0.5, // the share of its weight that the seams do not carry for it, as he bends out of how it was cut
  felt: [24, 0.022], // m/s² and s: what his own quickening comes to in the cloth (a jerk never so much), and how long it takes to come through
  air: 0.22, // 1/m: how hard the air he goes through presses it: off his back, and flat on his chest
  shake: 0.5, // of that, shaken over it
  keeps: 55, // 1/s²: how firmly it is drawn to where he has it
  still: 0.4, // the share it has of the friction that would let it settle without swinging past
  next: 200, // 1/s²: how far each node goes with those about it
  back: 0.021, side: 0.013, front: 0.009, collar: 0.008, // metres: the most it goes out from him there
  within: 0.35, // of that, how far in
  along: 0.5, // and how far round him, and up and down
  strapped: 0.35, // of all of it, what is left under the strap
  folds: 0.075, // metres a fold rises for each part the wool is squeezed by (a tenth: 7.5 mm)
  slack: 0.03, // how far it is squeezed before it folds at all
  most: 0.12, // and the most that counts beyond that
  high: [0.011, 0.007], // metres: the highest a fold stands, on his back and sides, and on his chest
  rises: [0.06, 0.16], // s: how long a fold takes to rise, and to go
} as const;

export interface CoatTop {
  /** How far each node is from where it was cut, and how fast it goes: out, round and up, by row and column. */
  off: Float32Array;
  speed: Float32Array;
  /** The most each may go out from him, metres. */
  most: Float32Array;
  /** Where each was at the last frame, how fast it went, and what it feels of his quickening. */
  was: Float32Array;
  went: Float32Array;
  felt: Float32Array;
  known: number; // how much of those is known: nothing, the places, the speeds too
  time: number;
  /** How high it is folded each of the four ways, and the highest it can be there, metres. */
  folds: Float32Array;
  high: Float32Array;
  /** Of the cut: how far apart the nodes to either side are, round and up, and how far those two ways lean on one another. */
  cut: Float32Array;
}

export interface TopFrame {
  /** Where the cut has each node now, in the world, and which way is out, round and up there (rows of nine). */
  at: Float32Array;
  axes: Float32Array;
  size: number;
}

/**
 * The ways it folds: how many folds there are round him, and how many to a metre up him. Upright ones, as he hunches his shoulders; level ones over the belt, as he bends; and the two aslant, from a
 * shoulder to the other hip, as he twists. `goes`: which way the wool is squeezed that folds so, round and up.
 */
export const WAYS = [
  { round: 9, up: 0, goes: [1, 0] }, { round: 0, up: 10.5, goes: [0, 1] },
  { round: 6, up: 6.5, goes: [Math.SQRT1_2, Math.SQRT1_2] }, { round: -6, up: 6.5, goes: [-Math.SQRT1_2, Math.SQRT1_2] },
] as const;

const beside = (i: number, by: number): number => i - (i % TOP_COLUMNS) + ((i + by + TOP_COLUMNS) % TOP_COLUMNS);
const above = (i: number): number => (i + TOP_COLUMNS < TOP_NODES ? i + TOP_COLUMNS : i);
const under = (i: number): number => (i >= TOP_COLUMNS ? i - TOP_COLUMNS : i);

/** How far apart node `i`'s neighbours are round him and up him, and how far those ways lean on one another, into `to`. */
function spread(at: ArrayLike<number>, i: number, to: Float32Array, k: number): void {
  const a = 3 * beside(i, -1), b = 3 * beside(i, 1), c = 3 * under(i), d = 3 * above(i);
  const rx = at[b] - at[a], ry = at[b + 1] - at[a + 1], rz = at[b + 2] - at[a + 2];
  const ux = at[d] - at[c], uy = at[d + 1] - at[c + 1], uz = at[d + 2] - at[c + 2];
  const round = Math.sqrt(rx * rx + ry * ry + rz * rz), up = Math.sqrt(ux * ux + uy * uy + uz * uz);
  to[k] = round;
  to[k + 1] = up;
  to[k + 2] = (rx * ux + ry * uy + rz * uz) / (round * up + 1e-9);
}

/** `rest`: where each node was cut to lie. `strapped`, `sewn`: 0 to 1, how far each is held down there by the strap, and into an armhole. */
export function createTop(rest: ArrayLike<number>, strapped: ArrayLike<number>, sewn: ArrayLike<number>): CoatTop {
  const n = 3 * TOP_NODES;
  const c: CoatTop = {
    off: new Float32Array(n), speed: new Float32Array(n), most: new Float32Array(TOP_NODES), was: new Float32Array(n), went: new Float32Array(n), felt: new Float32Array(n), known: 0, time: 0,
    folds: new Float32Array(4 * TOP_NODES), high: new Float32Array(TOP_NODES), cut: new Float32Array(3 * TOP_NODES),
  };
  for (let i = 0; i < TOP_NODES; i++) {
    const row = Math.floor(i / TOP_COLUMNS), turn = (2 * Math.PI * (i % TOP_COLUMNS)) / TOP_COLUMNS, ahead = -Math.cos(turn); // 1 in front, -1 behind
    const free = row > YOKE ? TOP.collar * (0.75 + 0.25 * ahead) : ahead > 0 ? TOP.side + (TOP.front - TOP.side) * ahead : TOP.side + (TOP.back - TOP.side) * -ahead;
    const held = FREE[row] * (1 - (1 - TOP.strapped) * strapped[i]) * (1 - sewn[i]);
    c.most[i] = free * held;
    if (row < YOKE) c.high[i] = (ahead > 0 ? TOP.high[0] + (TOP.high[1] - TOP.high[0]) * ahead : TOP.high[0]) * held; // (the collar is too stiff to fold)
    spread(rest, i, c.cut, 3 * i);
  }
  return c;
}

const drive = new Float32Array(3 * TOP_NODES), lies = new Float32Array(3 * TOP_NODES), wants = new Float32Array(4 * TOP_NODES), tight = new Float32Array(TOP_NODES).fill(1), now = new Float32Array(3);

/** How his body has the wool: how high it is squeezed into folds each way, as they rise and go in `dt` seconds, and how far it is drawn tight (`tight`: how firmly it is held to him, 1 where it is not). */
function fold(c: CoatTop, f: TopFrame, dt: number): void {
  wants.fill(0);
  for (let i = 0; i < TOP_NODES; i++) { // where the wool is now, along him: what it has slipped squeezes it as he does
    const a = 3 * i, r = 9 * i, round = c.off[a + 1], up = c.off[a + 2];
    for (let k = 0; k < 3; k++) lies[a + k] = f.at[a + k] + round * f.axes[r + 3 + k] + up * f.axes[r + 6 + k];
  }
  for (let i = 0; i < YOKE * TOP_COLUMNS; i++) {
    tight[i] = 1;
    if (!c.high[i]) continue;
    spread(lies, i, now, 0);
    const round = now[0] / (c.cut[3 * i] * f.size) - 1, up = now[1] / (c.cut[3 * i + 1] * f.size) - 1, lean = now[2] - c.cut[3 * i + 2];
    let drawn = 0;
    for (let w = 0; w < WAYS.length; w++) {
      const [r, u] = WAYS[w].goes;
      const longer = round * r * r + up * u * u + lean * r * u;
      wants[4 * i + w] = Math.min(TOP.most, Math.max(0, -longer - TOP.slack));
      drawn = Math.max(drawn, longer);
    }
    tight[i] = 1 + 14 * Math.min(drawn, 0.12);
  }
  const rise = 1 - Math.exp(-dt / TOP.rises[0]), go = 1 - Math.exp(-dt / TOP.rises[1]);
  for (let i = 0; i < YOKE * TOP_COLUMNS; i++) {
    const high = c.high[i];
    if (!high) continue;
    const l = 4 * beside(i, 1), r = 4 * beside(i, -1), u = 4 * under(i), o = 4 * above(i);
    for (let w = 0; w < WAYS.length; w++) {
      const a = 4 * i + w, over = 0.4 * wants[a] + 0.15 * (wants[l + w] + wants[r + w] + wants[u + w] + wants[o + w]); // (a fold does not end from one hand's breadth to the next)
      const to = high * (1 - Math.exp((-TOP.folds * over) / high));
      c.folds[a] += (to - c.folds[a]) * (to > c.folds[a] ? rise : go);
    }
  }
}

function solve(c: CoatTop, h: number, calm: number): void {
  const { off, speed, most } = c;
  const slows = Math.exp(-Math.min(2 * TOP.still * Math.sqrt(TOP.keeps) * calm, 0.9 / h) * h);
  for (let i = 0; i < TOP_NODES; i++) {
    const free = most[i];
    if (!free) continue;
    const a = 3 * i, l = beside(i, 1), r = beside(i, -1), u = under(i), o = above(i);
    for (let k = 0; k < 3; k++) {
      const x = off[a + k], room = k ? free * TOP.along : free;
      const about = 0.25 * (off[3 * l + k] + off[3 * r + k] + off[3 * u + k] + off[3 * o + k]), far = x / room;
      speed[a + k] = (speed[a + k] + h * (drive[a + k] - TOP.keeps * tight[i] * (1 + 3 * far * far) * x + TOP.next * (about - x))) * slows; // (the further out, the harder it is held)
    }
  }
  for (let i = 0; i < TOP_NODES; i++) {
    const free = most[i];
    if (!free) continue;
    for (let k = 0; k < 3; k++) {
      const a = 3 * i + k, last = k ? free * TOP.along : free, least = k ? -last : -free * TOP.within;
      const to = off[a] + h * speed[a];
      off[a] = to < least ? least : to > last ? last : to;
      if (off[a] !== to) speed[a] = 0;
    }
  }
}

/** What each node feels, in its own axes: his quickening, the air he goes through, and its weight, less what it bore as it was cut. */
function feel(c: CoatTop, f: TopFrame, dt: number): void {
  const { at, axes } = f, { was, went, felt } = c;
  const comes = 1 - Math.exp(-dt / TOP.felt[1]);
  if (!c.known) felt.fill(0);
  for (let i = 0; i < TOP_NODES; i++) {
    if (!c.most[i]) continue;
    const a = 3 * i, r = 9 * i;
    const x = c.known ? (at[a] - was[a]) / dt : 0, y = c.known ? (at[a + 1] - was[a + 1]) / dt : 0, z = c.known ? (at[a + 2] - was[a + 2]) / dt : 0;
    const jx = c.known > 1 ? (went[a] - x) / dt : 0, jy = c.known > 1 ? (went[a + 1] - y) / dt : 0, jz = c.known > 1 ? (went[a + 2] - z) / dt : 0;
    const k = TOP.felt[0] / (TOP.felt[0] + Math.sqrt(jx * jx + jy * jy + jz * jz));
    felt[a] += (jx * k - felt[a]) * comes;
    felt[a + 1] += (jy * k - felt[a + 1]) * comes;
    felt[a + 2] += (jz * k - felt[a + 2]) * comes;
    was[a] = at[a];
    was[a + 1] = at[a + 1];
    was[a + 2] = at[a + 2];
    went[a] = x;
    went[a + 1] = y;
    went[a + 2] = z;
    const speed = Math.min(8, Math.sqrt(x * x + y * y + z * z)), wind = TOP.air * speed;
    const down = 9.81 * TOP.weight, wx = felt[a] - wind * x, wy = felt[a + 1] - wind * y - down, wz = felt[a + 2] - wind * z;
    for (let n = 0; n < 3; n++) drive[a + n] = wx * axes[r + 3 * n] + wy * axes[r + 3 * n + 1] + wz * axes[r + 3 * n + 2] + (n === 2 ? down : 0);
    drive[a] += TOP.shake * wind * speed * Math.sin(c.time * (8 + 1.6 * speed) - 0.65 * Math.floor(i / TOP_COLUMNS) + 0.4 * (i % TOP_COLUMNS));
  }
  c.known = Math.min(2, c.known + 1);
}

/** One frame of `dt` seconds. */
export function stepTop(c: CoatTop, f: TopFrame, dt: number): void {
  c.time += dt;
  fold(c, f, dt);
  feel(c, f, dt);
  const steps = Math.max(1, Math.ceil(dt * TOP.hz - 1e-6));
  for (let n = 0; n < steps; n++) solve(c, dt / steps, 1);
}

/** As it lies on him when he is still as he is now, whatever went before. */
export function settleTop(c: CoatTop, f: TopFrame): void {
  c.off.fill(0);
  c.speed.fill(0);
  c.known = 0;
  fold(c, f, 10);
  feel(c, f, 1);
  c.known = 0;
  for (let n = 0; n < 24; n++) solve(c, 1 / TOP.hz, 2);
  c.speed.fill(0);
}
