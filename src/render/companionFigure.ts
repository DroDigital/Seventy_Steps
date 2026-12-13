/**
 * The companion's figure (2026-11-30, local co-op): the investigator's own, every part and clip of it, in a coat of another cloth, so the
 * two are told apart at a glance in the dark: what is dark on the investigator is a weathered sea-grey on the companion, lifted toward
 * bone, and the light (the face, the hands, the brass) is left as it is. No colour is added: the world's rule that colour means
 * something is wrong holds for it too.
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import { investigator } from './investigator';
import { BASE, mixRgb, type Rgb } from './palette';

const CLOTH: Rgb = mixRgb(BASE.seaGrey, BASE.bone, 0.5);
const SHARE = 0.72; // how far the darkest of the coat is taken toward the cloth (less the lighter a colour already is)

/** One vertex colour of the investigator's turned to the companion's. */
export function companionTint(c: Rgb): Rgb {
  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const k = SHARE * Math.max(0, 1 - lum / 0.6);
  return mixRgb(c, CLOTH, k);
}

export function companionFigure(): Figure {
  const f = investigator();
  if (f.skin?.fitted) {
    // All three levels share the companion's map. Leave the local investigator's source bytes alone.
    const texture = (f.skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.DataTexture;
    const rgba = new Uint8Array(texture.image.data as Uint8Array);
    for (let i = 0; i < rgba.length; i += 4) {
      const col = companionTint([rgba[i] / 255, rgba[i + 1] / 255, rgba[i + 2] / 255]);
      for (let k = 0; k < 3; k++) rgba[i + k] = Math.round(col[k] * 255);
    }
    texture.image.data = rgba;
    texture.needsUpdate = true;
  }
  f.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (f.skin?.fitted && o.material === f.skin.mesh.material) return;
    const geo = (o.geometry as THREE.BufferGeometry).clone(); // (the investigator's parts may be shared: playerParts.ts)
    const colour = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (colour) {
      for (let i = 0; i < colour.count; i++) {
        const [r, g, b] = companionTint([colour.getX(i), colour.getY(i), colour.getZ(i)]);
        colour.setXYZ(i, r, g, b);
      }
      colour.needsUpdate = true;
    }
    o.geometry = geo;
  });
  return f;
}
