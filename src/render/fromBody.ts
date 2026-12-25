/**
 * What a creature's effects are drawn from (docs/FX_FIDELITY.md): what it is, a horror (data/horrorFx.ts; render/bodyFx.ts and
 * render/castFx.ts draw it) or one of all the others (render/attackLook.ts `isQuiet`; render/foeFx.ts), and whether there is a body to follow.
 */

import type { Entity } from '../core/ecs';
import { horrorFx, type HorrorFx } from '../data/horrorFx';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { MODEL_STEPS } from './models/modelSteps';

/** What the effects of horror `id` are made of: undefined for any other creature. */
export const horrorOf = (g: Game, id: Entity): HorrorFx | undefined => horrorFx(creatureOf(g, id)?.id);

/** Whether creature `id` is drawn as its model now. A picture (`?models=off`, or a model that is not there yet) has no hand to follow. */
export const hasBody = (id: Entity): boolean => MODEL_STEPS.own.has(id);
