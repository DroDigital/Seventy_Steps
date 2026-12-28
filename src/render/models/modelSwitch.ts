/**
 * The one switch (docs/CREATURE_MODELS.md §7). A creature the author has approved (`model.approved`, data/schema.ts) is drawn as its
 * model by default (2026-12-04: models only seen with a flag were never played; 2026-12-24: every creature's is approved); one not
 * approved draws its sprite, and every model shows with `?models` (and in `?spawn` and `?bestiary`, which turn it on). `?models=off`
 * keeps every sprite. Only the picture is switched:
 * nothing of how a creature fights reads this. `?models=bilinear` filters their textures (the author's choice to make; nearest is the
 * default). `?life=off` leaves out what is laid over the great adversaries' clips (docs/BOSS_MOTION.md).
 */

import type { ModelRecipe } from '../../data/schema';

export const MODEL_LOD = [14, 30] as const; // metres from the eye for creatures and people

export type ModelFilter = 'nearest' | 'bilinear';

export const MODELS: { on: boolean; all: boolean; filter: ModelFilter; detail: number; shadows: boolean; dual: number; volumes: boolean; whole: boolean; life: boolean } = {
  on: true, // any model may be drawn (false: `?models=off`)...
  all: false, // ...every creature's that has one, or only the approved
  filter: 'nearest',
  detail: 1, // the quality ladder's (render/autoQuality.ts): how far each level of detail reaches, x this
  shadows: true, // and whether a model is drawn into the shadow maps
  volumes: false, // the lab's overlay is on: each body keeps its parts' capsules as drawn (ui/fxVolumes.ts)
  whole: false, // for the proof's pictures alone: a body never seen whole (modelShows.ts) is drawn whole (tools/creature_shots.mjs --whole)
  life: true, // (2026-12-27) the great adversaries' own life laid over their clips (docs/BOSS_MOTION.md); `?life=off` plays the clips alone, to compare
  dual: 1, // how far a bend is blended as dual quaternions, which keep a limb's girth (0: matrices, which draw a folded joint thin)
};

/** Reads the switch from the page's address: `routeShows` is true on a route that shows models of itself (`?spawn`, `?bestiary`). */
export function readModelSwitch(params: URLSearchParams, routeShows: boolean): void {
  const asked = params.get('models');
  MODELS.on = asked !== 'off';
  MODELS.all = MODELS.on && (params.has('models') || routeShows);
  MODELS.filter = asked === 'bilinear' ? 'bilinear' : 'nearest';
  MODELS.life = params.get('life') !== 'off';
}

/** Whether a creature of this recipe is drawn as its model now. */
export const showsModel = (recipe: ModelRecipe | undefined): recipe is ModelRecipe => !!recipe && MODELS.on && (MODELS.all || !!recipe.approved);
