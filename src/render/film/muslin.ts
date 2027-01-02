/**
 * The muslin at the dream's window (2026-12-27, asked for: "everything should have cloth sim in the cinematics"): two sheets of it, gathered on one rod, that the night wind blows in over the sill. How they
 * billow, how they lie against the open casement and are lifted off the moon before the lens goes out beneath them was worked out ahead of time (tools/film/cloth/sheer.js; laid.ts); here it is drawn, the
 * moon shining through it (shaders/filmSheer.ts). Metres, in the reading room. Render only.
 */

import * as THREE from 'three';
import { SHEER_FRAG, SHEER_VERT } from '../shaders/filmSheer';
import { layTake, takesOf } from './clothTrack';
import { drawnNet } from './drawnNet';
import { BACK } from './readingHall';

/** One sheet: the middle of it along the rod, how far along that it is gathered, and by how many pleats; how wide it is laid flat; how long, and how much longer its outer corner is than its inner; how far before the wall. */
export interface Sheet {
  readonly x: number;
  readonly broad: number;
  readonly pleats: number;
  readonly wide: number;
  readonly long: number;
  readonly cut: number;
  readonly before: number;
}
/** Both, points across and along either, and the rod's height. They are drawn to the one side, by the open leaf: on the other somebody stands, and between them the moon is to be seen. No two corners of theirs hang at one height. */
export const MUSLIN: { readonly cols: number; readonly rows: number; readonly high: number; readonly sheets: readonly Sheet[] } = {
  cols: 85, rows: 93, high: 5.94,
  sheets: [
    { x: -0.79, broad: 0.32, pleats: 12, wide: 1.75, long: 5.05, cut: 0.42, before: 0.11 },
    { x: -0.67, broad: 0.24, pleats: 7, wide: 1, long: 4.3, cut: -0.34, before: 0.27 },
  ],
};

/** How long a sheet is so far across it, 0 at the outer side and 1 at the inner. */
export const longAt = ({ long, cut }: Sheet, u: number): number => long + cut * (0.5 - u);

/** How far a pleat stands out for a sheet to be so much wider than it is gathered: by the length of the wave it makes. */
function deep({ broad, pleats, wide }: Sheet): number {
  let [low, high] = [0, 0.3];
  for (let n = 0; n < 30; n++) {
    const a = (low + high) / 2;
    let long = 0;
    for (let i = 0; i < 60; i++) long += Math.hypot(1, ((2 * Math.PI * pleats * a) / broad) * Math.cos((2 * Math.PI * (i + 0.5)) / 60)) / 60;
    if (long < wide / broad) low = a;
    else high = a;
  }
  return low;
}

/** Where each point hangs when there is no wind, sheet after sheet, row by row down from the rod. */
export function hung(): Float32Array {
  const { cols, rows, high, sheets } = MUSLIN;
  const out = new Float32Array(sheets.length * cols * rows * 3);
  sheets.forEach((sheet, n) => {
    const { x, broad, pleats, before } = sheet;
    const a = deep(sheet);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      out.set([x + (u - 0.5) * broad, high - (longAt(sheet, u) * j) / (rows - 1), BACK + before + a * Math.sin(2 * Math.PI * pleats * u + n)], ((n * rows + j) * cols + i) * 3);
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
  const shaders = { vertexShader: SHEER_VERT, fragmentShader: SHEER_FRAG, transparent: true, side: THREE.DoubleSide, uniforms };
  const material = new THREE.ShaderMaterial({
    ...shaders, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  // The lens is told how far off its folds are, and not what lies behind them: a fold was sharp before the window's bars, and a finger beside them, before the sky, it was not.
  const thick = new THREE.ShaderMaterial({ ...shaders, defines: { THICK: '' }, colorWrite: false, depthWrite: true });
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
    for (const [of, last] of [[material, 0], [thick, 1]] as const) {
      const mesh = new THREE.Mesh(g, of);
      mesh.name = 'muslin';
      mesh.frustumCulled = false;
      mesh.renderOrder = last;
      root.add(mesh);
    }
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
      thick.dispose();
      root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    },
  };
}
