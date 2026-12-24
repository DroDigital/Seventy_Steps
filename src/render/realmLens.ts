/**
 * The lens of the Outer Dark (2026-12-12; data/looks.ts `lens`): beyond the Ultimate Void the picture is wrong with no mind failing. The
 * lens breathes and leans, the far land swims and its colours part at the edge of the picture, by how far out the realm lies (the Cloud
 * Summit a little, the Court at the Centre most). It is laid over what the mind's own failing gives (render/fx.ts), within the
 * accessibility cap and the same switches, and held well under what combat can be read through. Pure: no Three.js.
 */

import type { FxParams, FxState } from './fx';

export const REALM_LENS = { breatheDeg: 2.4, skew: 0.022, displace: 0.34, chroma: 0.0022 }; // what a realm whose lens is 1 adds, at an uncapped setting

/** Adds the realm's wrongness of lens to this frame's FX. */
export function applyRealmLens(fx: FxParams, lens: number, state: Pick<FxState, 'cap' | 'enabled'>): void {
  const k = Math.min(1, Math.max(0, lens)) * Math.min(1, Math.max(0, state.cap));
  if (k <= 0) return;
  if (state.enabled.lens) {
    fx.fovBreatheDeg += REALM_LENS.breatheDeg * k;
    fx.skew += REALM_LENS.skew * k;
  }
  if (state.enabled.displace) fx.displace = Math.min(1, fx.displace + REALM_LENS.displace * k);
  if (state.enabled.warp) fx.chroma += REALM_LENS.chroma * k;
}
