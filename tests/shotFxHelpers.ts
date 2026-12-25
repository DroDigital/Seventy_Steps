/** The shots' effects (render/shotFx.ts) on a game with no pictures: what they throw goes to `particles`, their walls, wakes and pieces nowhere. */
import type { BodyTrails } from '../src/render/bodyTrails';
import type { FxChips } from '../src/render/fxChips';
import type { FxSheets } from '../src/render/fxSheets';
import { createMatterForms } from '../src/render/matterForms';
import { createBodyPoints } from '../src/render/models/bodyPoints';
import type { Particles } from '../src/render/particles';
import { createShotFx, type ShotFx } from '../src/render/shotFx';
import type { Game } from '../src/systems/components';

export function shotFxOf(g: Game, particles: Particles): ShotFx {
  const trails: BodyTrails = { lay: () => undefined, update: () => undefined, count: () => 0 };
  const sheets: FxSheets = { throw: () => undefined, update: () => undefined };
  const chips: FxChips = { throw: () => undefined, update: () => undefined };
  return createShotFx(g, trails, createMatterForms(g, particles, sheets, chips), createBodyPoints(() => undefined));
}
