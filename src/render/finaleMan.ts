/**
 * The tall man (round 98): Nyarlathotep in the investigator's own figure. The look of the coat is kept
 * and only hued to the Court; the growth (finaleGrowth) is his alone. Feet at the origin, facing +z.
 * Render only.
 */

import * as THREE from 'three';
import { tintFittedPage } from './figureModels';
import type { FigureSkin } from './figureSkin';
import { dread } from './finaleDread';
import { attachGrowth, type Growth } from './finaleGrowth';
import { investigator } from './investigator';
import { driveLantern, newLanternState } from './lanternView';
import { rotateHue } from './palette';
import { castParts, castSkin } from './personCast';

export interface TallMan {
  root: THREE.Group;
  writhe: Growth['writhe'];
  skin?: FigureSkin;
}

const HUE = -0.12; // the coat's brown and the scarf, toward the Court's wine

/** The model's own light and dark, hue only. */
function hue(mesh: THREE.Mesh): void {
  const col = mesh.geometry.getAttribute('color');
  for (let i = 0; i < col.count; i++) {
    const h = rotateHue([col.getX(i), col.getY(i), col.getZ(i)], HUE);
    col.setXYZ(i, h[0], h[1], h[2]);
  }
  col.needsUpdate = true;
}

/** The dressed investigator, hued, with the growth hung on him. His light is a person's, not the lantern-bearer's. */
export function tallMan(): TallMan {
  const f = investigator();
  const fitted = tintFittedPage(f.skin, (color) => rotateHue(color, HUE));
  for (const m of f.materials) m.uniforms.uCharacter.value = 1;
  f.root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material !== fitted && !o.userData.lantern) hue(o);
  });
  const growth = attachGrowth(f);
  castParts(f, false);
  if (f.skin) castSkin(f.skin, () => f.root.visible, false);
  const lamp = newLanternState(0.53);
  return {
    root: f.root,
    skin: f.skin,
    writhe: (time, grown) => {
      dread(f, time, grown);
      growth.writhe(time, grown);
      driveLantern(f, lamp, time, { floor: f.root.position.y });
      if (f.root.visible) f.skin?.sleeves?.follow(time, f.root);
    },
  };
}
