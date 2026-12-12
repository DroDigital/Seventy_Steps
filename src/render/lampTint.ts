/**
 * The colour of a realm's lamplight (2026-12-12; data/looks.ts `lamp`, `pane`): what its street lamps' and its lit windows' light and halo are
 * multiplied by, eased from realm to realm with the rest of its look (render/realmLook.ts) and read by render/worldLights.ts. Arkham's lamps
 * burn a sick yellow-green, the college's amber, Innsmouth's a drowned pallor; a fire and a torch are fire in every realm. Render only.
 */

import type { LightKind } from '../data/tuning';

export const LAMP_TINT: { lamp: [number, number, number]; window: [number, number, number] } = { lamp: [1, 1, 1], window: [1, 1, 1] };

const WHITE: readonly [number, number, number] = [1, 1, 1];

/** What a light of `kind` is multiplied by in this realm. */
export const lampTint = (kind: LightKind): readonly [number, number, number] => (kind === 'lamp' ? LAMP_TINT.lamp : kind === 'window' ? LAMP_TINT.window : WHITE);
