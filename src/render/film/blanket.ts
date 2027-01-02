/**
 * The blankets of the ward (2026-12-27, asked for: "everything should have cloth sim in the cinematics to further increase realism"): over each bed a net as wide and as long as a hospital's blanket, tucked in at
 * the foot. How it fell on whoever lies there, how it goes with their breath, and how it slides into their lap as they sit up was worked out ahead of time (tools/film/cloth/blanket.js; laid.ts). Here it is
 * drawn: twice as fine as the net, its hem as thick as wool, the sheet turned down over its upper edge. Metres, in the bed's own frame. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { KEYS, layTake, takesOf } from './clothTrack';
import { drawnNet } from './drawnNet';
import { LINEN, overBed } from './furnish';
import { casts, matter, type Matter } from './setKit';

/** Points across and along, how it is cut, where its upper edge lies, and how high what it is laid on is. */
export const BLANKET = { cols: 57, rows: 73, wide: 1.56, long: 1.95, head: -0.55, on: 0.585 } as const;
/** Where each point is while it lies flat over the bed: what was laid is told from there. `lower`: metres its upper edge is folded back from their chin; by so much less of it is left to lie on them. */
export const flat = (lower = 0): Float32Array => Float32Array.from({ length: BLANKET.cols * BLANKET.rows * 3 }, (_, n) => {
  const [i, j] = [Math.floor(n / 3) % BLANKET.cols, Math.floor(n / 3 / BLANKET.cols)];
  return [(i / (BLANKET.cols - 1) - 0.5) * BLANKET.wide, BLANKET.on, BLANKET.head + lower + (j / (BLANKET.rows - 1)) * (BLANKET.long - lower)][n % 3];
});

const { wide: NU, long: NV } = drawnNet(BLANKET.cols, BLANKET.rows);
const TURNED = 18; // rows of the drawn one that the sheet comes down over it
const WOVEN = [[TURNED + 5, TURNED + 7], [NV - 26, NV - 22]] as const; // ...and those of its darker bands
const SEEN = 0.08; // of a breath: less than that moves no thread by a third of a millimetre

interface Piece {
  readonly mesh: THREE.Mesh;
  write(at: Float32Array, out: Float32Array): void;
}
/** Some rows of the drawn net as a piece of cloth, `over` what it lies on by so much, and `thick`: its upper side, its lower, and a rounded hem about them. */
function piece(m: Matter, first: number, last: number, over: number, thick: number, tone: (row: number) => Rgb): Piece {
  const rows = last - first + 1;
  const round: number[] = []; // its hem's corners, once about it
  for (let u = 0; u < NU; u++) round.push(u);
  for (let v = 1; v < rows; v++) round.push(v * NU + NU - 1);
  for (let u = NU - 2; u >= 0; u--) round.push((rows - 1) * NU + u);
  for (let v = rows - 2; v > 0; v--) round.push(v * NU);
  const inward = round.map((i) => {
    const [u, v] = [i % NU, Math.floor(i / NU)];
    return Math.min(rows - 2, Math.max(1, v)) * NU + Math.min(NU - 2, Math.max(1, u));
  });
  const [grid, hem] = [NU * rows, round.length];
  const edge = 2 * grid;
  const count = edge + hem;
  const g = new THREE.BufferGeometry();
  const [pos, nor] = [0, 0].map(() => new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const [uv, col] = [new Float32Array(count * 2), new Float32Array(count * 3)];
  const told = (at: number, i: number): void => {
    const [u, v] = [i % NU, Math.floor(i / NU) + first];
    uv.set([(u / (NU - 1)) * BLANKET.wide, (v / (NV - 1)) * BLANKET.long], at * 2);
    col.set(tone(v), at * 3);
  };
  for (let i = 0; i < edge; i++) told(i, i % grid);
  round.forEach((i, k) => told(edge + k, i));
  const index: number[] = [];
  for (let v = 0; v < rows - 1; v++) for (let u = 0; u < NU - 1; u++) {
    const i = v * NU + u;
    index.push(i, i + NU, i + 1, i + 1, i + NU, i + NU + 1);
    const under = i + grid;
    index.push(under, under + 1, under + NU, under + 1, under + NU + 1, under + NU);
  }
  for (let k = 0; k < hem; k++) {
    const n = (k + 1) % hem;
    const [a, b, c, d, e, f] = [round[k], round[n], edge + k, edge + n, grid + round[k], grid + round[n]];
    index.push(a, b, c, c, b, d, c, d, e, e, d, f);
  }
  g.setAttribute('position', pos);
  g.setAttribute('normal', nor);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0.2), 1.7);
  const mesh = casts(new THREE.Mesh(g, matter(m)));
  mesh.name = m;
  const [P, N] = [pos.array as Float32Array, nor.array as Float32Array];
  return {
    mesh,
    write(at, out) {
      const o = first * NU * 3;
      for (let i = 0, j = grid * 3; i < grid * 3; i++, j++) {
        const n = out[o + i];
        N[i] = n;
        N[j] = -n;
        P[i] = at[o + i] + over * n;
        P[j] = P[i] - thick * n;
      }
      for (let k = 0; k < hem; k++) {
        const [i, j, a] = [round[k] * 3, inward[k] * 3, (edge + k) * 3];
        let [x, y, z] = [P[i] - P[j], P[i + 1] - P[j + 1], P[i + 2] - P[j + 2]];
        const up = x * N[i] + y * N[i + 1] + z * N[i + 2];
        [x, y, z] = [x - up * N[i], y - up * N[i + 1], z - up * N[i + 2]];
        const far = Math.hypot(x, y, z) || 1;
        const way = [x / far, y / far, z / far];
        for (let e = 0; e < 3; e++) {
          P[a + e] = P[i + e] + (thick / 2) * (way[e] - N[i + e]);
          N[a + e] = way[e];
        }
      }
      pos.needsUpdate = true;
      nor.needsUpdate = true;
    },
  };
}

export interface Blanket {
  /** As it lies on `who` of its bed at a moment of a scene; `breath`: from -1, breathed out, to 1. */
  lay(scene: string, t: number, breath: number): void;
  /** How far down the bed its upper edge lies now, `aside` of the middle; endlessly far where there is none of it. */
  hem(aside: number): number;
}

/** One over a bed, on its holder: `who` lies there, as the cast has them, and fills so much of it (`size`: a child less); `seed`: whose folds; `lower`: how far it is folded back in a scene, metres. */
export function blanket(bed: THREE.Object3D, who: string, size: number, tone: Rgb, seed: number, lower: (scene: string) => number = () => 0): Blanket {
  const its = { who, size, seed, lower: 0 };
  bed.userData.blanket = its; // (by which it is found to be laid: tools/film_lay.page.js)
  const dark: Rgb = [tone[0] * 0.42, tone[1] * 0.42, tone[2] * 0.5];
  const pieces = [
    piece('wool', TURNED - 3, NV - 1, 0, 0.007, (v) => (WOVEN.some(([a, b]) => v >= a && v <= b) ? dark : tone)),
    piece('cloth', 0, TURNED, 0.004, 0.005, () => LINEN),
  ];
  bed.add(...pieces.map((p) => p.mesh));
  let rest = flat();
  const net = new Float32Array(rest.length);
  const drawn = drawnNet(BLANKET.cols, BLANKET.rows);
  let shown = '';
  return {
    lay(scene, t, breath) {
      const back = lower(scene);
      if (back !== its.lower) [rest, its.lower] = [flat(back), back];
      const takes = takesOf(scene).filter((k) => k.who === who);
      const [moved, still] = [takes.find((k) => k.net === 'blanket'), takes.find((k) => k.net === 'breath')];
      const now = moved ? `${scene} ${t}` : `${still ? scene : 'none'} ${back} ${Math.round(breath / SEEN)}`;
      if (now === shown) return;
      shown = now;
      if (moved) layTake(moved, t, net);
      else if (still) layTake(still, still.from + (0.5 + 0.5 * breath) / KEYS, net);
      if (moved ?? still) for (let i = 0; i < net.length; i++) net[i] += rest[i];
      else { // (what was laid has not come: as it would lie on anybody)
        const place = overBed(size, seed, back);
        for (let j = 0, o = 0; j < BLANKET.rows; j++) for (let i = 0; i < BLANKET.cols; i++, o += 3) net.set(place(i / (BLANKET.cols - 1), 1 - j / (BLANKET.rows - 1)), o);
      }
      drawn.draw(net);
      for (const p of pieces) p.write(drawn.at, drawn.out);
    },
    hem(aside) {
      const { at } = drawn;
      for (let u = 1; u < NU; u++) {
        const [a, b] = [(u - 1) * 3, u * 3];
        const k = (aside - at[a]) / (at[b] - at[a]);
        if (k >= 0 && k <= 1) return at[a + 2] + (at[b + 2] - at[a + 2]) * k;
      }
      return Infinity;
    },
  };
}
