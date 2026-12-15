/**
 * 2026-12-15, a drape hung in a doorway as cloth (data/curtainTuning.ts; drawn by render/curtainMesh.ts, moved by render/doorViews.ts).
 * A leaf is a grid of points in the doorway's frame (x across it, y up from its floor, z through it), its top row pinned along the rod.
 * Each step it falls under its weight (Verlet, so a point keeps the speed it was given), is held to its weave by its links (across and
 * down, the diagonals, and every second point down for a column's stiffness), and kept out of every body near: a standing cylinder from
 * a little under the feet to the top of the head, which pushes a point out across its side and drags it a little the way the body goes.
 * So a body walking through parts the two leaves about it, a hem drags over its shoulder, and the cloth swings closed behind. The
 * cloth never leaves the opening (its jambs hold it) or goes through the floor; a drape does not stop a body. Pure: no Three.js.
 */

import { CURTAIN as C } from '../data/curtainTuning';

/** A body in the doorway's frame: its feet, radius and height, and its motion in metres a second. */
export interface ClothBody {
  x: number;
  y: number;
  z: number;
  r: number;
  h: number;
  vx: number;
  vz: number;
}

export interface Cloth {
  cols: number;
  rows: number;
  pos: Float32Array; // x, y, z of each point, row by row from the rod down
  prev: Float32Array; // where each was a step ago
  pinned: Uint8Array;
  links: Int32Array; // pairs of points
  lens: Float32Array; // each link's length at rest
  kinds: Uint8Array; // 0: held both ways (down a column), 1: held from stretching only (across, the diagonals: cloth gathers), 2: a column's stiffness
  half: number; // the doorway's half-width: the jambs
  awake: number; // seconds it is stepped yet without a touch or a motion
  carry: number; // seconds of steps not yet taken
}

/**
 * A leaf hung from its jamb at `jamb` (x) to its free edge at `edge`, its rod at `top`, in a doorway `half` wide to either side;
 * `gather`: the share of that width its rod spans (an ajar drape is drawn back toward its jamb, its folds deeper).
 */
export function hangCloth(jamb: number, edge: number, top: number, half: number, gather = 1): Cloth {
  const [cols, rows] = [C.cols, C.rows];
  const n = cols * rows;
  const pos = new Float32Array(n * 3);
  const pinned = new Uint8Array(n);
  const drop = top - C.floor;
  const span = edge - jamb;
  const fold = C.pleat * (1 + 2 * (1 - gather)); // (the fabric drawn into less width stands out in deeper folds)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    const lower = j / (rows - 1);
    pos.set([jamb + (span * gather * i) / (cols - 1), top - drop * lower, fold * (i % 2 ? 1 : -1) * (1 - 0.6 * lower)], k * 3);
    if (j === 0) pinned[k] = 1;
  }
  const links: number[] = [];
  const kinds: number[] = [];
  const add = (a: number, b: number, kind: number): void => { links.push(a, b); kinds.push(kind); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    if (i + 1 < cols) add(k, k + 1, 1);
    if (j + 1 < rows) add(k, k + cols, 0);
    if (j + 2 < rows) add(k, k + 2 * cols, 2);
    if (i + 1 < cols && j + 1 < rows) add(k, k + cols + 1, 1), add(k + 1, k + cols, 1);
  }
  const lens = new Float32Array(kinds.length);
  const cell = { across: Math.abs(span) / (cols - 1), down: drop / (rows - 1) };
  kinds.forEach((_, l) => {
    const [a, b] = [links[2 * l], links[2 * l + 1]];
    const across = Math.abs((a % cols) - (b % cols));
    const down = Math.abs(Math.floor(a / cols) - Math.floor(b / cols));
    lens[l] = Math.hypot(across * Math.hypot(cell.across, 2 * C.pleat * (across % 2)), down * cell.down); // (the fabric's own length, gathered or not)
  });
  return { cols, rows, pos, prev: pos.slice(), pinned, links: Int32Array.from(links), lens, kinds: Uint8Array.from(kinds), half, awake: 0, carry: 0 }; // (stepped a moment as it is hung, to settle)
}

/** Whether a body is near enough to `cloth` to be felt or to wake it. */
export function nearCloth(cloth: Cloth, b: ClothBody): boolean {
  const mid = cloth.pos[((cloth.cols >> 1) * 3)]; // its rod's middle, across
  return Math.abs(b.x - mid) < C.wake + b.r && Math.abs(b.z) < C.wake + b.r;
}

/** Moves `cloth` on by `dt` seconds among `bodies`, in steps of `C.step`; returns whether any body touched it, or null where no step was taken (a frame shorter than a step: nothing is known of a touch). A leaf held still (asleep, no body near it) says false: it is known that nothing touches it. */
export function stepCloth(cloth: Cloth, bodies: readonly ClothBody[], dt: number, time: number): boolean | null {
  const near = bodies.filter((b) => nearCloth(cloth, b));
  if (near.length) cloth.awake = 0;
  if (cloth.awake >= C.rest) return false; // still, and no one by: held as it hangs
  cloth.carry = Math.min(cloth.carry + dt, C.step * C.most);
  if (cloth.carry < C.step) return null;
  let touched = false;
  while (cloth.carry >= C.step) {
    cloth.carry -= C.step;
    const moved = once(cloth, near, time);
    touched = moved.touched || touched;
    cloth.awake = moved.touched || moved.fastest > C.still ? 0 : cloth.awake + C.step;
  }
  return touched;
}

/** One step: the fall, the weave and the bodies. */
function once(cloth: Cloth, bodies: readonly ClothBody[], time: number): { touched: boolean; fastest: number } {
  const { pos, prev, pinned, cols } = cloth;
  const n = pinned.length;
  const h = C.step;
  let fastest = 0;
  for (let k = 0; k < n; k++) {
    if (pinned[k]) continue;
    const o = k * 3;
    const x = pos[o], y = pos[o + 1], z = pos[o + 2];
    const low = Math.floor(k / cols) / (cloth.rows - 1);
    const draught = C.draught * low * Math.sin(time * 0.7 + x * 1.3) * (0.6 + 0.4 * Math.sin(time * 0.23 + 1.7));
    pos[o] = x + (x - prev[o]) * C.damp;
    pos[o + 1] = y + (y - prev[o + 1]) * C.damp - C.gravity * h * h;
    pos[o + 2] = z + (z - prev[o + 2]) * C.damp + draught * h * h;
    prev[o] = x;
    prev[o + 1] = y;
    prev[o + 2] = z;
    fastest = Math.max(fastest, Math.abs(pos[o] - x) + Math.abs(pos[o + 1] - y) + Math.abs(pos[o + 2] - z));
  }
  let touched = false;
  for (let it = 0; it < C.iterations; it++) {
    weave(cloth);
    for (const b of bodies) touched = push(cloth, b, it === 0) || touched;
    for (let k = 0; k < n; k++) {
      const o = k * 3;
      pos[o] = Math.min(cloth.half - 0.01, Math.max(-cloth.half + 0.01, pos[o])); // the jambs
      pos[o + 1] = Math.max(0.02, pos[o + 1]); // the floor
    }
  }
  return { touched, fastest };
}

/** Each link drawn back toward its length: down a column both ways; across and the diagonals only from stretching; a column's stiffness softly. */
function weave(cloth: Cloth): void {
  const { pos, pinned, links, lens, kinds } = cloth;
  for (let l = 0; l < lens.length; l++) {
    const [a, b] = [links[2 * l] * 3, links[2 * l + 1] * 3];
    const [dx, dy, dz] = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
    const d = Math.hypot(dx, dy, dz);
    if (d < 1e-6 || (kinds[l] === 1 && d <= lens[l])) continue;
    const [wa, wb] = [pinned[a / 3] ? 0 : 1, pinned[b / 3] ? 0 : 1];
    if (wa + wb === 0) continue;
    const share = ((d - lens[l]) / d / (wa + wb)) * (kinds[l] === 2 ? C.bend : 1);
    pos[a] += dx * share * wa;
    pos[a + 1] += dy * share * wa;
    pos[a + 2] += dz * share * wa;
    pos[b] -= dx * share * wb;
    pos[b + 1] -= dy * share * wb;
    pos[b + 2] -= dz * share * wb;
  }
}

/**
 * Every point inside `b`'s cylinder put out across its side, and, the first pass, dragged a little the way it goes; whether any was.
 * A body on the move sweeps what is before it aside, as a bow does water: a point ahead of it is put out toward the flank it is
 * already on (toward its leaf's jamb if it is dead ahead), the more the further ahead it is, so a drape parts and slides off a body
 * rather than being carried before it.
 */
function push(cloth: Cloth, b: ClothBody, drag: boolean): boolean {
  const { pos, pinned } = cloth;
  const R = b.r + C.thick;
  const speed = Math.hypot(b.vx, b.vz);
  const [mx, mz] = speed > C.moving ? [b.vx / speed, b.vz / speed] : [0, 0];
  const jamb = Math.sign(-mz * (pos[0] - b.x) + mx * (pos[2] - b.z)) || 1; // (the flank toward this leaf's jamb)
  let touched = false;
  for (let k = 0; k < pinned.length; k++) {
    if (pinned[k]) continue;
    const o = k * 3;
    const y = pos[o + 1];
    if (y < b.y - C.under || y > b.y + b.h) continue;
    let [dx, dz] = [pos[o] - b.x, pos[o + 2] - b.z];
    const d = Math.hypot(dx, dz);
    if (d >= R + C.rests) continue;
    touched = true; // (cloth lying against the body touches it, though it needs no putting out)
    if (d >= R) continue;
    [dx, dz] = d < 1e-4 ? [0, cloth.prev[o + 2] >= b.z ? 1 : -1] : [dx / d, dz / d]; // (dead on its axis: out the side it came from)
    const ahead = dx * mx + dz * mz;
    if (ahead > 0) {
      const lateral = -mz * dx + mx * dz;
      const side = Math.abs(lateral) > 0.05 ? Math.sign(lateral) : jamb;
      [dx, dz] = [dx - mz * side * C.part * ahead, dz + mx * side * C.part * ahead];
      const l = Math.hypot(dx, dz);
      [dx, dz] = [dx / l, dz / l];
    }
    const [ox, oz] = [b.x + dx * R - pos[o], b.z + dz * R - pos[o + 2]];
    pos[o] += ox;
    pos[o + 2] += oz;
    cloth.prev[o] += ox * (1 - C.bounce); // (put out, it keeps only a share of the putting as speed: it lies against the body rather than springing off it)
    cloth.prev[o + 2] += oz * (1 - C.bounce);
    if (drag) {
      pos[o] += b.vx * C.step * C.friction;
      pos[o + 2] += b.vz * C.step * C.friction;
    }
  }
  return touched;
}
