/**
 * The companion's figure (2026-11-30, local co-op): the investigator's own, every part and clip of it, in a coat of another cloth, so the
 * two are told apart at a glance in the dark: what is dark on the investigator is a weathered sea-grey on the companion, lifted toward
 * bone, and what has a colour of its own (the face, the leather, the scarf, the brass) is left as it is (2026-12-23: it was told by
 * brightness alone, and the whole of them was washed grey). No colour is added: the world's rule that colour means something is
 * wrong holds for it too.
 */

import * as THREE from 'three';
import { tintFitted } from './figureModels';
import type { Figure } from './figures';
import { investigator } from './investigator';
import { BASE, mixRgb, type Rgb } from './palette';

const CLOTH: Rgb = mixRgb(BASE.seaGrey, BASE.bone, 0.5);
const SHARE = 0.72; // how far the darkest of the coat is taken toward the cloth (less the lighter a colour already is)
const FOLDS = [0.3, 3.1] as const; // how light the cloth is where the coat was black, and how much lighter for the coat's own light: its wear must still be seen in the paler cloth
const OWN = [0.17, 0.27] as const; // from how much colour a thing begins to keep it, and keeps the whole (the coat has 0.07, the hat 0.06, the trousers 0.12, the boots 0.28, skin and leather 0.30 and more)
const DARK = 0.12; // under about so much light a colour tells nothing: what is all but black is the coat's, whatever speck of brown is in it

/** One vertex colour of the investigator's turned to the companion's. */
export function companionTint(c: Rgb): Rgb {
  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const most = Math.max(...c);
  const k = SHARE * Math.max(0, 1 - lum / 0.6) * (1 - THREE.MathUtils.smoothstep((most - Math.min(...c)) / (most + DARK), OWN[0], OWN[1]));
  const own = FOLDS[0] + FOLDS[1] * lum; // the coat's own folds, seams and wear, kept in the paler cloth
  return mixRgb(c, [CLOTH[0] * own, CLOTH[1] * own, CLOTH[2] * own], k);
}

export function companionFigure(shown = false): Figure {
  const f = investigator(shown);
  const fitted = tintFitted(f.skin, companionTint);
  f.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.material === fitted || o.userData.lantern) return; // (their lantern is the same brass)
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
