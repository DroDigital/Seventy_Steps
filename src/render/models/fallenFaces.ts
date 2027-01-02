/**
 * Where the eyes of the slain are, as their bodies lie (models/modelFallen.ts has them, and says so here): for whoever bends over one. It is the
 * limb on the investigator that closes them (limbStirs.ts). Render only.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import type { Game } from '../../systems/components';

type Face = (id: Entity) => V3 | null;
const faces = new WeakMap<Game, Face>();

export const tellFaces = (g: Game, of: Face): void => void faces.set(g, of);

/** The eyes of the slain `id` in the world now; null where nothing lies there, or it has no eyes, or no head any more. */
export const faceOf = (g: Game, id: Entity): V3 | null => faces.get(g)?.(id) ?? null;
