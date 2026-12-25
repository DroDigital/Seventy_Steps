/** Whether a horror's blows are drawn from its own body (docs/FX_FIDELITY.md; render/bodyFx.ts), and what they are made of: it has been brought over (data/fxReworked.ts), and is drawn as its model now, for a picture has no hand to follow. */

import type { Entity } from '../core/ecs';
import { reworkedMatter, type FxMatter } from '../data/fxReworked';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { MODEL_STEPS } from './models/modelSteps';

export const fromBody = (g: Game, id: Entity): FxMatter | undefined => (MODEL_STEPS.own.has(id) ? reworkedMatter(creatureOf(g, id)?.id) : undefined);
