/**
 * The small waves of all the water (2026-12-23; docs/WATER.md): one tile, made in code, that every water lays over itself at several sizes
 * (shaders/water.ts `smallWaves`). They were four calls of value noise a pixel, blobs with no direction that had to be put out past sixty
 * metres because they shimmered; a sum of real waves about one heading reads as water, and a tile with mipmaps goes quiet by itself as its
 * waves fall under a pixel. Each texel holds the slope both ways (in shares of `WAVES_MAP.span` mean slopes, 128 level), the height and the
 * foam's lace (the walls between bubbles of two sizes). Pure but for the texture it is put in.
 */

import * as THREE from 'three';
import { createRng, hash2 } from '../core/rng';
import { WAVES_MAP } from '../data/waterTuning';

/** The tile: RGBA, `n` a side. It repeats without a seam: every wave goes a whole number of times across it. */
export function wavesTile(n: number = WAVES_MAP.size, seed = 23): Uint8Array {
  const rng = createRng(seed);
  const [sin, sx, sz, h] = [new Float32Array(n), new Float32Array(n * n), new Float32Array(n * n), new Float32Array(n * n)];
  for (let i = 0; i < n; i++) sin[i] = Math.sin((i / n) * Math.PI * 2);
  for (let w = 0; w < WAVES_MAP.waves; w++) {
    const k = 2.5 * 11 ** ((w + rng()) / WAVES_MAP.waves); // crests across the tile: from a few to near thirty, evenly by octave
    const a = (rng() + rng() + rng() - 1.5) * 1.5; // most about one heading, some well across it
    const [kx, kz] = [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k)];
    const len = Math.hypot(kx, kz);
    if (len < 1) continue;
    const [amp, phase] = [len ** -1.25, Math.floor(rng() * n)]; // (its slope is amp × len: the short ones a little gentler)
    const [ax, az, quarter] = [amp * kx, amp * kz, n >> 2];
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const at = (((kx * i + kz * j + phase) % n) + n) % n;
        const [o, c] = [j * n + i, sin[(at + quarter) % n]!];
        sx[o]! += ax * c;
        sz[o]! += az * c;
        h[o]! += amp * sin[at]!;
      }
    }
  }
  const mean = (list: readonly Float32Array[]): number => Math.sqrt(list.reduce((s, l) => s + l.reduce((t, v) => t + v * v, 0), 0) / (n * n));
  const [slope, high] = [mean([sx, sz]), mean([h])];
  const out = new Uint8Array(n * n * 4);
  const byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v)));
  const lace = foamLace(n, seed + 1);
  for (let o = 0; o < n * n; o++) {
    out[o * 4] = byte(128 + (sx[o]! / slope / WAVES_MAP.span) * 127);
    out[o * 4 + 1] = byte(128 + (sz[o]! / slope / WAVES_MAP.span) * 127);
    out[o * 4 + 2] = byte(128 + (h[o]! / high / 3) * 127);
    out[o * 4 + 3] = byte(lace[o]! * 255);
  }
  return out;
}

/** Foam as it lies on water: the walls between bubbles, near 1 on a wall and 0 in a bubble's middle, in two sizes. It repeats as the tile does. */
export function foamLace(n: number, seed: number): Float32Array {
  const out = new Float32Array(n * n);
  WAVES_MAP.lace.forEach((cells, layer) => {
    const px = Array.from({ length: cells * cells }, (_, i) => [hash2(i % cells, Math.floor(i / cells), seed + layer * 7), hash2(i % cells, Math.floor(i / cells), seed + layer * 7 + 3)] as const);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const [u, v] = [(i / n) * cells, (j / n) * cells];
        const [cu, cv] = [Math.floor(u), Math.floor(v)];
        let [first, second] = [9, 9];
        for (let dv = -1; dv <= 1; dv++) {
          for (let du = -1; du <= 1; du++) {
            const p = px[((cv + dv + cells) % cells) * cells + ((cu + du + cells) % cells)]!;
            const d = Math.hypot(cu + du + p[0] - u, cv + dv + p[1] - v);
            if (d < first) [first, second] = [d, first];
            else if (d < second) second = d;
          }
        }
        const wall = Math.max(0, 1 - (second - first) / 0.55);
        out[j * n + i]! += wall * (layer === 0 ? 0.6 : 0.4);
      }
    }
  });
  return out;
}

let made: THREE.DataTexture | undefined;
let ahead: Uint8Array | undefined;

/** The tile as it was made off the page's thread (render/madeAhead.ts), kept unless it was wanted before it came. */
export const keepWaves = (tile: Uint8Array): void => void (ahead = tile);

/** The tile as every water's shader reads it, made once. */
export function wavesTexture(): THREE.DataTexture {
  if (made) return made;
  made = new THREE.DataTexture(ahead ?? wavesTile(), WAVES_MAP.size, WAVES_MAP.size, THREE.RGBAFormat);
  ahead = undefined;
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.anisotropy = 8; // (water is nearly always looked along)
  made.needsUpdate = true;
  return made;
}
