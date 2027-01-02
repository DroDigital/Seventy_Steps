/**
 * The planted realms' painted sheets (2027-01-01; docs/FLORA.md): each is painted the first time its realm comes near, on a thread of its own (sheetWorker.ts), and worn from then on; until it has come
 * nothing of that realm is planted (field.ts), and a journey's veil waits for it. With no thread to be had it is painted where it is asked for. Render only.
 */

import * as THREE from 'three';
import type { Copy } from './brush';
import { FAMILIES } from './family';
import { paintOf } from './paintOf';

interface Painted {
  readonly texture: THREE.DataTexture;
  come: boolean;
}
const sheets = new Map<string, Painted>();

function wear(p: Painted, copies: readonly Copy[]): void {
  const [whole] = copies;
  p.texture.image = { data: whole!.data, width: whole!.w, height: whole!.h } as never;
  p.texture.mipmaps = copies.map((c) => ({ data: c.data, width: c.w, height: c.h })) as never;
  p.texture.dispose(); // (it stood in with one point: it is sent anew in its own size)
  p.texture.needsUpdate = true;
  p.come = true;
}

/** A realm's sheet, painted or not yet. Smooth between its points, since it is a picture and not a pattern: what makes the game's own points of it is the last pass. */
export function sheetOf(region: string): THREE.DataTexture {
  return blankOf(region).texture;
}

function blankOf(region: string): Painted {
  let p = sheets.get(region);
  if (p) return p;
  const texture = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
  texture.name = `plants:${region}`;
  texture.generateMipmaps = false;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  sheets.set(region, (p = { texture, come: false }));
  return p;
}

const asked = new Set<string>();
/** Whether a realm's sheet has come; the first to ask has it painted. `now`: it cannot wait. */
export function sheetCome(region: string, now = false): boolean {
  const p = blankOf(region);
  const f = FAMILIES[region];
  if (p.come || !f) return p.come;
  const here = (): void => void (p.come || wear(p, paintOf(f)));
  if (now || typeof Worker === 'undefined') here();
  else if (!asked.has(region)) {
    asked.add(region);
    try {
      const worker = new Worker(new URL('./sheetWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<Copy[]>) => {
        worker.terminate();
        if (!p.come) wear(p, data);
      };
      worker.onerror = (e) => {
        console.warn('a sheet of leaves could not be painted off the page', e.message);
        worker.terminate();
        here();
      };
      worker.postMessage(region);
    } catch {
      here();
    }
  }
  return p.come;
}
