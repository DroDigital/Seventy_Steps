/**
 * The colour of a realm's lamplight (2026-12-12; data/looks.ts `lamp`, `pane`): what its street lamps' and its lit windows' light and halo are
 * multiplied by, eased from realm to realm with the rest of its look (render/realmLook.ts) and read by render/worldLights.ts. Arkham's lamps
 * burn a sick yellow-green, the college's amber, Innsmouth's a drowned pallor; a fire and a torch are fire in every realm. The moon over a scene
 * (2026-12-25) is the realm's own moon's colour. Render only.
 */

import type { LightKind } from '../data/tuning';

export const LAMP_TINT: Record<'lamp' | 'window' | 'moon', [number, number, number]> = { lamp: [1, 1, 1], window: [1, 1, 1], moon: [1, 1, 1] };

const WHITE: readonly [number, number, number] = [1, 1, 1];

/** What a light of `kind` is multiplied by in this realm. */
export const lampTint = (kind: LightKind): readonly [number, number, number] => (kind === 'lamp' || kind === 'window' || kind === 'moon' ? LAMP_TINT[kind] : WHITE);
