/**
 * The blood's flipbook as a texture (docs/IMPACT.md §3; data/bloodSheets.ts, made by tools/blood/bake_sheets.py): what leaves a wound in its first
 * third of a second. A row is one splash from its first frame to its last, the sheets first and the bursts after them; a texel says how thick the
 * blood stands there, 0 to 3. render/particles.ts binds it as `uSheets` and draws a frame of it as a 'sheet' or a 'burst'.
 */

import * as THREE from 'three';
import { BLOOD_SHEETS } from '../data/bloodSheets';

const { cell, frames, kinds } = BLOOD_SHEETS;
export const SHEET_PAGE = { width: cell * frames, height: cell * kinds * 2 } as const;

let atlas: THREE.DataTexture | null = null;

/** Its texels, 0 to 3, row by row. */
export function bloodSheetSteps(): Uint8Array {
  const raw = atob(BLOOD_SHEETS.data);
  const steps = new Uint8Array(SHEET_PAGE.width * SHEET_PAGE.height);
  let at = 0;
  for (let i = 0; i < raw.length; i++) {
    const run = raw.charCodeAt(i);
    steps.fill(run >> 6, at, (at += (run & 63) + 1));
  }
  return steps;
}

/** In red, a third of full to a step, Nearest, no mipmaps; made once. */
export function bloodSheetTexture(): THREE.DataTexture {
  if (atlas) return atlas;
  const tex = new THREE.DataTexture(bloodSheetSteps().map((s) => s * 85), SHEET_PAGE.width, SHEET_PAGE.height, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  atlas = tex;
  return tex;
}

/** The `thick` of a 'sheet' or a 'burst' for the splash of number `kind`. */
export const sheetKind = (kind: number): number => (kind + 0.5) / kinds;
