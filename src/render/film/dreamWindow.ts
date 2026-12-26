/**
 * The middle window of the reading room as the dream has it (2026-12-26, asked for: the opening "should be impressive and awesome looking in every way"): its casements stand open, its muslin blows in
 * over the sill, and past that lies the town that is not Arkham (matteView.ts), which lights its windows one after another once it is looked at. Render only.
 */

import * as THREE from 'three';
import { SHEER_FRAG, SHEER_VERT } from '../shaders/filmSheer';
import { worldUniforms } from '../worldMaterial';
import type { FilmLight } from './filmLight';
import { BRASS } from './furnish';
import { matteView } from './matteView';
import { BACK, DARK, WINDOWS } from './readingHall';
import { createKit, sash, slab, type Opening } from './setKit';

/** The way to the dream's moon, and its radius. */
export const DREAM_MOON = [0.05, 0.27, -1, 0.12] as const;
const DEEP = 0.34; // how far into the wall the window stands
const MUSLIN = { high: 5.94, long: 4.6, before: 0.13, wind: 0.8 };
/** Its sheets: the middle of each along the rod, its breadth, and which of them it is (they do not swing together). On the one side only: on the other somebody stands. */
const SHEETS = [[-0.62, 0.66, 1], [-0.5, 0.5, 2.6]] as const;

export interface DreamWindow {
  readonly root: THREE.Group;
  /** `wake`: how much of the town has lit its windows; `stir`: how plainly what stands behind it is seen. */
  tick(time: number, light: FilmLight, wake: number, stir: number): void;
  dispose(): void;
}

/** One leaf of a casement, hinged at x 0 and reaching toward `s`: a frame, its bars, and its catch of brass. */
function leaf(wide: number, o: Opening, s: 1 | -1): { wood: THREE.BufferGeometry[]; brass: THREE.BufferGeometry } {
  const [f, bar, foot, head] = [0.075, 0.034, o.sill + 0.02, o.head - 0.06];
  const piece = (x0: number, x1: number, y0: number, y1: number, half: number): THREE.BufferGeometry => slab(s * x0, s * x1, y0, y1, -half, half, DARK);
  const wood = [piece(0, f, foot, head, 0.024), piece(wide - f, wide, foot, head, 0.024), piece(0, wide, foot, foot + f * 1.4, 0.024), piece(0, wide, head - f, head, 0.024), piece(wide / 2 - bar / 2, wide / 2 + bar / 2, foot, head, 0.016)];
  for (let j = 1; j < 5; j++) {
    const y = foot + ((head - foot) * j) / 5;
    wood.push(piece(0, wide, y - bar / 2, y + bar / 2, 0.016));
  }
  return { wood, brass: slab(s * (wide - 0.05), s * (wide - 0.03), 2.35, 2.55, 0.024, 0.06, BRASS) };
}

export function dreamWindow(parent: THREE.Object3D): DreamWindow {
  const root = new THREE.Group();
  parent.add(root);
  const kit = createKit();
  root.add(kit.root);
  const o = WINDOWS[1];
  const [l, r] = [o.x - o.wide / 2, o.x + o.wide / 2];
  const fan = sash({ ...o, sill: o.head - 0.001 }, DEEP, 1, 1, DARK, 0.05).slice(3); // (the arch over them stays shut)
  kit.put('polish', { z: BACK }, ...fan, slab(l, l + 0.05, o.sill, o.head, -DEEP - 0.05, -DEEP + 0.05, DARK), slab(r - 0.05, r, o.sill, o.head, -DEEP - 0.05, -DEEP + 0.05, DARK));
  for (const [x, yaw, s] of [[l + 0.05, -1.6, 1], [r - 0.05, 1.6, -1]] as const) {
    const { wood, brass } = leaf(o.wide / 2 - 0.05, o, s);
    kit.put('polish', { x, z: BACK - DEEP + 0.03, yaw }, ...wood);
    kit.put('metal', { x, z: BACK - DEEP + 0.03, yaw }, brass);
  }
  kit.build();

  const view = matteView('town', [0, 2.5, BACK], DREAM_MOON);
  root.add(view.mesh);
  const shared = {
    uDepthOnly: worldUniforms.uDepthOnly,
    uTime: { value: 0 }, uWind: { value: MUSLIN.wind },
    uMoonTo: { value: new THREE.Vector3() }, uMoonTone: { value: new THREE.Vector3() }, uTown: { value: new THREE.Vector3() },
    uOpening: { value: new THREE.Vector4(o.x, o.wide / 2 - 0.05, o.sill, o.head) }, uWall: { value: BACK - DEEP },
  };
  const cut = new THREE.PlaneGeometry(1, 1, 90, 48);
  const muslin = SHEETS.map(([x, broad, n], i) => {
    const material = new THREE.ShaderMaterial({
      vertexShader: SHEER_VERT, fragmentShader: SHEER_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { ...shared, uHang: { value: new THREE.Vector4(o.x + x, MUSLIN.high, MUSLIN.long - 0.3 * i, BACK + MUSLIN.before + 0.05 * i) }, uBroad: { value: new THREE.Vector2(broad, n) } },
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    const mesh = new THREE.Mesh(cut, material);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  });
  return {
    root,
    tick(time, light, wake, stir) {
      view.tick(time, wake, stir);
      shared.uTime.value = time;
      shared.uMoonTo.value.set(...light.sun.to);
      shared.uMoonTone.value.set(...light.sun.tone);
      shared.uTown.value.set(0.05, 0.035, 0.016).multiplyScalar(wake).addScalar(0.006);
    },
    dispose() {
      kit.dispose();
      view.dispose();
      cut.dispose();
      for (const m of muslin) (m.material as THREE.Material).dispose();
    },
  };
}
