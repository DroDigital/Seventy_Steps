/**
 * The back of a bare head (2026-12-27): under a hat the hair about the ears and down to the nape is painted on a head that is flat there. What is combed back over the crown goes on down over that, as thick as
 * hair is cut there, to where the painted hair ends. Here is found what it lies on. `hair.ts` makes the head, and lays the hair on it. Render only.
 */

import * as THREE from 'three';

const [ROUND, ROWS, STEP] = [120, 27, 0.004]; // places about a head, and down it, so many metres apart
const SMOOTH = 16; // passes: what is hollow and narrower than a thumb lies under the hair...
const SUNK = 0.003; // ...and what stands out behind is no more than so many metres higher than it is laid (it came through: two dark notches in somebody's hair)
const FAR = 0.135; // metres from the middle: what is farther is no head's
const OUTER = 0.014; // ...nor what stands off so much more than its upper edge does
const BACK = 2.27; // radians from the front: from there on there is nothing but hair or neck
const NAPE = { least: 0.03, most: 0.082, usual: 0.06 }; // metres under the hat's edge

export interface Under {
  /** How far from the middle the skin is, by the azimuth and the height, metres. */
  far(round: number, y: number): number;
  /** The height at which the painted hair ends behind. */
  nape: number;
}
interface Page {
  data: Uint8Array;
  width: number;
  height: number;
}

/** Whether a painted colour (0..255) is some hair's: it is dark, or grey. */
export const hairy = (r: number, g: number, b: number): boolean => 0.3 * r + 0.59 * g + 0.11 * b < 27 || (r - b) / Math.max(1, r) < 0.3;

/** What is under the edge a hat left at the height `top`, about the axis at (`cx`, `cz`). `mine`: whether a corner of the body is the head's own. */
export function underOf(g: THREE.BufferGeometry, page: Page, mine: (v: number) => boolean, cx: number, cz: number, top: number): Under {
  const [pos, uv, index] = [g.getAttribute('position'), g.getAttribute('uv'), g.index!];
  const far = new Float32Array(ROUND * ROWS);
  const hair = new Uint8Array(ROUND * ROWS);
  const P = [0, 0, 0, 0]; // where a face crosses a height: x, z, and its place on the page
  const Q = [0, 0, 0, 0];
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const high = face.map((v) => pos.getY(v));
    const [least, most] = [Math.min(...high), Math.max(...high)];
    if (least > top || most < top - ROWS * STEP || !face.every(mine)) continue;
    for (let row = Math.max(0, Math.ceil((top - most) / STEP)); row < ROWS && top - row * STEP >= least; row++) {
      const y = top - row * STEP;
      let ends = 0;
      for (let k = 0; k < 3 && ends < 2; k++) {
        const [a, b] = [k, (k + 1) % 3];
        if (high[a] > y === high[b] > y) continue;
        const s = (y - high[a]) / (high[b] - high[a]);
        const [u, v] = [face[a], face[b]];
        const to = ends++ ? Q : P;
        to[0] = pos.getX(u) + (pos.getX(v) - pos.getX(u)) * s - cx;
        to[1] = pos.getZ(u) + (pos.getZ(v) - pos.getZ(u)) * s - cz;
        to[2] = uv.getX(u) + (uv.getX(v) - uv.getX(u)) * s;
        to[3] = uv.getY(u) + (uv.getY(v) - uv.getY(u)) * s;
      }
      if (ends < 2) continue;
      const from = Math.atan2(P[0], P[1]);
      const turn = Math.atan2(Q[0], Q[1]) - from;
      const along = Math.atan2(Math.sin(turn), Math.cos(turn));
      const [first, last] = [Math.min(from, from + along), Math.max(from, from + along)].map((a) => ((a + Math.PI) / (Math.PI * 2)) * ROUND);
      for (let c = Math.ceil(first); c <= last; c++) {
        const round = (c / ROUND) * Math.PI * 2 - Math.PI;
        const [dx, dz] = [Math.sin(round), Math.cos(round)];
        const [ex, ez] = [Q[0] - P[0], Q[1] - P[1]];
        const across = dx * ez - dz * ex;
        if (Math.abs(across) < 1e-9) continue;
        const s = (dz * P[0] - dx * P[1]) / across;
        const t = (P[0] + ex * s) * dx + (P[1] + ez * s) * dz;
        const cell = row * ROUND + (((c % ROUND) + ROUND) % ROUND);
        if (t <= far[cell] || t > FAR) continue;
        far[cell] = t;
        const at = [P[2] + (Q[2] - P[2]) * s, P[3] + (Q[3] - P[3]) * s];
        const texel = (Math.min(page.height - 1, Math.max(0, Math.floor(at[1] * page.height))) * page.width + Math.min(page.width - 1, Math.max(0, Math.floor(at[0] * page.width)))) * 4;
        hair[cell] = hairy(page.data[texel], page.data[texel + 1], page.data[texel + 2]) ? 1 : 0;
      }
    }
  }
  const ends: number[] = [];
  for (let c = 0; c < ROUND; c++) {
    const behind = Math.abs((c / ROUND) * Math.PI * 2 - Math.PI) > BACK;
    let own = 0;
    let last = 0;
    let bare = 0;
    for (let row = 0; row < ROWS; row++) { // (a collar that stands about it is no neck, and where there is nothing it is as it was above)
      const cell = row * ROUND + c;
      if (own && (!far[cell] || far[cell] > own + OUTER)) far[cell] = far[cell - ROUND];
      else if (far[cell] && bare < 3) {
        bare = hair[cell] ? 0 : bare + 1;
        if (hair[cell]) last = row;
      }
      own ||= far[cell];
    }
    if (behind && own) ends.push(last * STEP);
  }
  const middle = ends.sort((a, b) => a - b)[ends.length >> 1] ?? 0;
  const nape = top - (middle < 0.012 ? NAPE.usual : Math.min(NAPE.most, Math.max(NAPE.least, middle)));
  const usual = far.reduce((sum, x) => sum + x, 0) / Math.max(1, far.reduce((n, x) => n + (x ? 1 : 0), 0));
  for (let k = 0; k < far.length; k++) far[k] ||= usual;
  const skin = far.slice();
  for (let pass = 0; pass < SMOOTH; pass++) { // hair is no truer to a skull than this
    const was = far.slice();
    for (let row = 0; row < ROWS; row++) for (let c = 0; c < ROUND; c++) {
      const at = (r: number, k: number): number => was[Math.min(ROWS - 1, Math.max(0, r)) * ROUND + ((k + ROUND) % ROUND)];
      const even = (4 * at(row, c) + at(row, c - 1) + at(row, c + 1) + at(row - 1, c) + at(row + 1, c)) / 8;
      const behind = Math.abs((c / ROUND) * Math.PI * 2 - Math.PI) > BACK; // (no ear)
      far[row * ROUND + c] = behind ? Math.max(even, skin[row * ROUND + c] - SUNK) : even;
    }
  }
  return {
    nape,
    far(round, y) {
      const c = ((Math.atan2(Math.sin(round), Math.cos(round)) + Math.PI) / (Math.PI * 2)) * ROUND;
      const r = Math.min(ROWS - 1.001, Math.max(0, (top - y) / STEP));
      const [c0, r0] = [Math.floor(c), Math.floor(r)];
      const at = (i: number, k: number): number => far[i * ROUND + (k % ROUND)];
      const [k, j] = [c - c0, r - r0];
      return (at(r0, c0) * (1 - k) + at(r0, c0 + 1) * k) * (1 - j) + (at(r0 + 1, c0) * (1 - k) + at(r0 + 1, c0 + 1) * k) * j;
    },
  };
}
