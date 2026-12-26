/**
 * The grain of a film's stock (2026-12-26, asked for: "the right amount of cinematic film grain in post processing to hide even more while making it look better at the same time"): silver lies in it in
 * soft clumps of more than one size, a little otherwise in each of its three colours, and each frame's lies anew. A sheet of it is made once and laid at another place twenty-four times a second
 * (shaders/filmFinish.ts `SHOW_FRAG`). Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';

const SIZE = 256;
const SPREAD = 5; // how many of its own deviations each channel holds, from end to end
/** How soft each channel's grain is, in texels: one for each colour, and the silver all three share. */
const SOFT = [0.5, 0.5, 0.5, 0.62] as const;

/** A field of chance laid together with its neighbours, round its edges too, and brought to a deviation of 1. */
function clumps(rng: () => number, soft: number): Float32Array {
  const n = SIZE * SIZE;
  let field = Float32Array.from({ length: n }, () => rng() + rng() + rng() + rng() - 2);
  const reach = Math.ceil(soft * 3);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * soft * soft)));
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const next = new Float32Array(n);
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        weights.forEach((w, i) => (next[y * SIZE + x] += w * field[((y + dy * (i - reach) + SIZE) % SIZE) * SIZE + ((x + dx * (i - reach) + SIZE) % SIZE)]));
    field = next;
  }
  const size = Math.sqrt(field.reduce((sum, v) => sum + v * v, 0) / n);
  return field.map((v) => v / size);
}

export function grainSheet(): THREE.DataTexture {
  const rng = createRng(1928);
  const fields = SOFT.map((soft) => clumps(rng, soft));
  const data = new Uint8Array(SIZE * SIZE * 4).map((_, i) => Math.round(255 * Math.min(1, Math.max(0, 0.5 + fields[i % 4][i >> 2] / SPREAD))));
  const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** What a texel's distance from the middle is worth, in deviations. */
export const GRAIN_SPREAD = SPREAD;
