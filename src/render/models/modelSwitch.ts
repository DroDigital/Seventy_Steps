/**
 * The one switch (docs/CREATURE_MODELS.md §7). Until the author says otherwise the game draws the creatures' sprites; their
 * models show with `?models` (and in `?spawn` and `?bestiary`, which turn it on). Only the picture is switched: nothing of how a
 * creature fights reads this. `?models=bilinear` filters their textures (the author's choice to make; nearest is the default),
 * `?models=off` keeps the sprites where a route would show models.
 */

export type ModelFilter = 'nearest' | 'bilinear';

export const MODELS: { on: boolean; filter: ModelFilter; detail: number; shadows: boolean } = {
  on: false,
  filter: 'nearest',
  detail: 1, // the quality ladder's (render/autoQuality.ts): how far each level of detail reaches, x this
  shadows: true, // and whether a model is drawn into the shadow maps
};

/** Reads the switch from the page's address: `routeShows` is true on a route that shows models of itself (`?spawn`, `?bestiary`). */
export function readModelSwitch(params: URLSearchParams, routeShows: boolean): void {
  const asked = params.get('models');
  MODELS.on = asked === 'off' ? false : params.has('models') || routeShows;
  MODELS.filter = asked === 'bilinear' ? 'bilinear' : 'nearest';
}
