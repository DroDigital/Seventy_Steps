/**
 * Whether a creature's blows are drawn from its own body (docs/FX_FIDELITY.md): it is drawn as its model now, for a picture has no hand to
 * follow, and it is a horror brought over (data/fxReworked.ts; render/bodyFx.ts draws it) or one of all the others (`quietBody`;
 * render/foeBody.ts). `?fx=old` draws every one of them as before.
 */

import type { Entity } from '../core/ecs';
import { FX, reworkedMatter, type FxMatter } from '../data/fxReworked';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { isQuiet } from './attackLook';
import { MODEL_STEPS } from './models/modelSteps';

/** What the blows of a horror brought over are made of. */
export const fromBody = (g: Game, id: Entity): FxMatter | undefined => (MODEL_STEPS.own.has(id) ? reworkedMatter(creatureOf(g, id)?.id) : undefined);

/** A creature that is not one of the horrors. */
export const quietBody = (g: Game, id: Entity): boolean => !FX.old && MODEL_STEPS.own.has(id) && isQuiet(g, id);

/** Either. */
export const drawnFromBody = (g: Game, id: Entity): boolean => quietBody(g, id) || fromBody(g, id) !== undefined;
