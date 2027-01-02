/**
 * The menus' own small renderer (2026-12-23), beside the game's: what is shown in the round on their pages is drawn with it, a thing or a
 * person (render/showcase.ts) and a creature (render/beastStage.ts), and stamped into the page's canvas. It is made the first time one is
 * shown. Where there is no second WebGL context to be had there is none, and the menus draw signs instead. Render only.
 */

import * as THREE from 'three';
import { SHEETS, sheetsOf } from './models/modelSheet';

let renderer: THREE.WebGLRenderer | null | undefined;

/** The renderer, or null where a second context is not to be had. */
export function showRenderer(): THREE.WebGLRenderer | null {
  if (renderer !== undefined) return renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
    sheetsOf(renderer, SHEETS.menus);
  } catch {
    renderer = null;
  }
  return renderer;
}
