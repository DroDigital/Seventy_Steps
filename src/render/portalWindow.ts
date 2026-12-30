/**
 * The pictures of the land beyond each gate (2026-12-24; docs/PORTALS.md; `public/gates`, one file a gate, made by tools/gates): fetched as the gate comes within
 * sight, and kept. None in the demo, whose two gates end in the mist, and none in the tests: the veil is whole without one.
 */

import * as THREE from 'three';

interface Kept {
  here: THREE.Texture | null;
  readonly comes: Promise<THREE.Texture | null>;
}
const kept = new Map<string, Kept>();

function ask(id: string): Kept {
  const k = kept.get(id);
  if (k) return k;
  const asked: Kept = {
    here: null,
    comes: new Promise((resolve) => {
      new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}gates/${id}.webp`, (tex) => {
        tex.minFilter = tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        asked.here = tex;
        resolve(tex);
      }, undefined, () => resolve(null)); // (none: the veil stays drawn)
    }),
  };
  kept.set(id, asked);
  return asked;
}
const none = (): boolean => __DEMO__ || typeof document === 'undefined';

/** The picture seen through gate `id`, once it has come; asks for it the first time. */
export const portalWindow = (id: string): THREE.Texture | null => (none() ? null : ask(id).here);
/** The same, waited for (null: there is none). */
export const portalWindowComes = (id: string): Promise<THREE.Texture | null> => (none() ? Promise.resolve(null) : ask(id).comes);
