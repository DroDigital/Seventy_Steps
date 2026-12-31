/**
 * The muslin at the dream's window (2026-12-27, asked for: "everything should have cloth sim in the cinematics"): two sheets of it, gathered on one rod, that the night wind blows in over the sill. How they
 * billow, how they lie against the open casement and give way to the lens that goes out between them was worked out ahead of time (tools/film/cloth/sheer.js; laid.ts); here it is drawn, the moon shining
 * through it (shaders/filmSheer.ts). Metres, in the reading room. Render only.
 */

import * as THREE from 'three';
import { SHEER_FRAG, SHEER_VERT } from '../shaders/filmSheer';
import { layTake, takesOf } from './clothTrack';
import { drawnNet } from './drawnNet';
import { BACK } from './readingHall';

/** Each sheet: the middle of it along the rod, how broad it hangs, how long it is, how far before the wall; and points across and along either. On the one side only: on the other somebody stands. */
export const MUSLIN = {
  cols: 45, rows: 93, high: 5.94, pleats: 8,
  full: 1.7, // times as broad as it hangs, laid flat
  sheets: [{ x: -0.6, broad: 0.68, long: 4.6, before: 0.13 }, { x: -0.44, broad: 0.52, long: 4.2, before: 0.19 }],
} as const;

/** How far a pleat stands out for the sheet to be so much broader than it hangs: by the length of the wave it makes. */
function deep(broad: number): number {
  const { full, pleats } = MUSLIN;
  let [low, high] = [0, 0.2];
  for (let n = 0; n < 30; n++) {
    const a = (low + high) / 2;
    let long = 0;
    for (let i = 0; i < 60; i++) long += Math.hypot(1, ((2 * Math.PI * pleats * a) / broad) * Math.cos((2 * Math.PI * (i + 0.5)) / 60)) / 60;
    if (long < full) low = a;
    else high = a;
  }
  return low;
}

/** Where each point hangs when there is no wind, sheet after sheet, row by row down from the rod. */
export function hung(): Float32Array {
  const { cols, rows, high, pleats, sheets } = MUSLIN;
  const out = new Float32Array(sheets.length * cols * rows * 3);
  sheets.forEach(({ x, broad, long, before }, n) => {
    const a = deep(broad);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      out.set([x + (u - 0.5) * broad, high - (long * j) / (rows - 1), BACK + before + a * Math.sin(2 * Math.PI * pleats * u + n)], ((n * rows + j) * cols + i) * 3);
    }
  });
  return out;
}

export interface Muslin {
  readonly root: THREE.Group;
  /** As it hangs `t` seconds into a scene. */
  lay(scene: string, t: number): void;
  dispose(): void;
}

/** `uniforms`: the light it hangs in (dreamWindow.ts). */
export function muslin(uniforms: Record<string, THREE.IUniform>): Muslin {
  const { cols, rows, sheets } = MUSLIN;
  const root = new THREE.Group();
  root.userData.muslin = true; // (by which it is found to be laid: tools/film_lay.page.js)
  const material = new THREE.ShaderMaterial({
    vertexShader: SHEER_VERT, fragmentShader: SHEER_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const rest = hung();
  const net = new Float32Array(rest.length);
  const one = cols * rows * 3;
  const drawn = sheets.map((_, n) => {
    const { wide, long, at, out, draw } = drawnNet(cols, rows);
    const g = new THREE.PlaneGeometry(1, 1, wide - 1, long - 1); // (its faces, and how far across and down each corner is: 1 at the hem)
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    const [pos, nor] = [at, out].map((a) => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('position', pos);
    g.setAttribute('normal', nor);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = 'muslin';
    mesh.frustumCulled = false;
    root.add(mesh);
    return () => {
      draw(net.subarray(n * one, (n + 1) * one));
      pos.needsUpdate = true;
      nor.needsUpdate = true;
    };
  });
  let shown = '';
  return {
    root,
    lay(scene, t) {
      const take = takesOf(scene).find((k) => k.net === 'muslin' && t > k.from - 0.5);
      const now = take ? `${scene} ${t}` : 'still';
      if (now === shown) return;
      shown = now;
      if (take) layTake(take, t, net);
      for (let i = 0; i < net.length; i++) net[i] = take ? net[i] + rest[i] : rest[i];
      for (const draw of drawn) draw();
    },
    dispose() {
      material.dispose();
      root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    },
  };
}
