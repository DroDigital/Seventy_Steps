/**
 * The pictures of the land beyond each gate (2026-12-24; docs/PORTALS.md; `public/gates`, one file a gate, made by tools/gates): fetched as the gate comes within
 * sight, and kept. None in the demo, whose two gates end in the mist, and none in the tests: the veil is whole without one.
 */

import * as THREE from 'three';

const kept = new Map<string, THREE.Texture | null>(); // (null: asked for, or not to be had)

/** The picture seen through gate `id`, once it has come; asks for it the first time. */
export function portalWindow(id: string): THREE.Texture | null {
  if (__DEMO__ || typeof document === 'undefined') return null;
  if (!kept.has(id)) {
    kept.set(id, null);
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}gates/${id}.webp`, (tex) => {
      tex.minFilter = tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      kept.set(id, tex);
    }, undefined, () => undefined); // (none: the veil stays drawn)
  }
  return kept.get(id) ?? null;
}
