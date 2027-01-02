/**
 * A far body told in fewer faces (2027-01-01; docs/HORIZON.md): the water before the eye mirrors the whole horizon once more, at half the picture's
 * size and through its own ripples (render/reflection.ts), and a citadel of four hundred thousand faces is a few dozen dots across there. So its
 * corners are gathered, all that lie in one cell of space on one of them, and the faces that come to nothing are left out. The corners
 * are the body's own, so it moves and is lit as the whole one. What is built of flat walls has corners of its own for every wall, and one of them
 * cannot stand for the next, which faces another way: that is mirrored whole. Pure: it is made where the body is unpacked (farWorker.ts).
 */

const LIGHT = 30_000; // faces: one of fewer is mirrored whole
const CELLS = 160; // along its longest side...
const LEAST = 0.8; // ...but none of fewer metres than this (a dot of the mirror where the ships go)
const WALLS = 0.8; // corners to a face: with more, it is flat walls (what is smooth has one to every two faces)
const WORTH = 0.6; // and where no more is saved than the rest of this share, it is mirrored whole

/** The faces of a body in few, as corners of its own; none where it has few. `place`: four numbers to a corner, the first three across its box, ÷ 65535. */
export function roughFaces(place: Uint16Array, index: Uint32Array, box: readonly [number, number, number, number, number, number]): Uint32Array {
  if (index.length < LIGHT * 3 || place.length / 4 > (index.length / 3) * WALLS) return new Uint32Array(0);
  const long = [box[3] - box[0], box[4] - box[1], box[5] - box[2]];
  const cell = Math.max(LEAST, Math.max(...long) / CELLS);
  const [nx, ny, nz] = long.map((l) => l / cell / 65535) as [number, number, number]; // cells to a step of `place`
  const [wide, high] = [Math.ceil(long[0]! / cell) + 2, Math.ceil(long[1]! / cell) + 2];
  const n = place.length / 4;
  const first = new Map<number, number>(); // the corner that stands for each cell: the first one in it
  const stands = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const key = Math.round(place[i * 4]! * nx) + wide * (Math.round(place[i * 4 + 1]! * ny) + high * Math.round(place[i * 4 + 2]! * nz));
    const one = first.get(key);
    if (one === undefined) first.set(key, i);
    stands[i] = one ?? i;
  }
  const out = new Uint32Array(index.length);
  let k = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [stands[index[t]!]!, stands[index[t + 1]!]!, stands[index[t + 2]!]!];
    if (a === b || b === c || a === c) continue;
    out[k++] = a;
    out[k++] = b;
    out[k++] = c;
  }
  return out.slice(0, k < index.length * WORTH ? k : 0);
}
