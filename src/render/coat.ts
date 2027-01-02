/**
 * Round 80, the coats of the land (data/coats.ts): the realm's coat eased as the investigator walks from one realm to the next (at once when
 * the camera has leapt: a journey), taken off at the door of a roofed place, and laid in the world shader's uniforms (shaders/world.ts).
 * Called by the realm's look (render/realmLook.ts), which knows when a leap has been made. Render only.
 */

import { COAT_EASE, coatOf, easeCoat, mossOf, NO_COAT, type CoatLook } from '../data/coats';
import { MATERIAL } from '../data/fxTuning';
import { worldUniforms } from './worldMaterial';

export interface CoatLayer {
  /** The coat now. */
  readonly now: CoatLook;
  /** `dt` seconds on (1e9: at once): eased toward the coat of `region`, or toward none under a roof. */
  update(region: string | null, enclosed: boolean, dt: number): void;
}

/** Lays a coat in the shared uniforms. */
export function lay(c: CoatLook, u: typeof worldUniforms = worldUniforms): void {
  u.uCoatCol.value.set(c.cap[0], c.cap[1], c.cap[2]);
  u.uCoatStain.value.set(c.stain[0], c.stain[1], c.stain[2]);
  u.uCoatA.value.set(c.capShare, c.wind, c.stainShare, c.amount);
  u.uCoatLine.value.set(c.line, Math.max(c.soft, 0.05), c.wobble, c.crust);
}

export function createCoatLayer(): CoatLayer {
  let eased = NO_COAT;
  let soak = 0;
  lay(eased);
  return {
    get now() {
      return eased;
    },
    update(region, enclosed, dt) {
      const want = enclosed ? NO_COAT : coatOf(region);
      const span = enclosed ? COAT_EASE.roofed : COAT_EASE.realm;
      eased = dt >= 1e9 ? want : easeCoat(eased, want, Math.min(1, dt / span));
      lay(eased);
      const [moss, grows, toward] = [worldUniforms.uMoss.value, mossOf(region), dt >= 1e9 ? 1 : Math.min(1, dt / span)]; // 2027-01-02: and what grows on its wet stones, under a roof too
      moss.set(moss.x + (grows[0] - moss.x) * toward, moss.y + (grows[1] - moss.y) * toward, moss.z + (grows[2] - moss.z) * toward);
      const damp = enclosed ? 0 : (MATERIAL.soak[region ?? ''] ?? 0); // 2026-12-12: and its standing damp, eased as the coat is (shaders/material.ts)
      soak = dt >= 1e9 ? damp : soak + (damp - soak) * Math.min(1, dt / span);
      worldUniforms.uSoak.value = soak;
    },
  };
}
