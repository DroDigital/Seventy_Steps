/** The effects drawn from a body (render/foeFx.ts, render/shotFx.ts) on a game with no pictures: what they throw goes to `particles`, their walls, tracks and pieces nowhere. */
import type { Entity } from '../src/core/ecs';
import type { BodyTrails } from '../src/render/bodyTrails';
import type { BodyKit } from '../src/render/foeBody';
import type { FxChips } from '../src/render/fxChips';
import type { FxSheets } from '../src/render/fxSheets';
import { createMatterForms } from '../src/render/matterForms';
import { createBodyPoints, type Posed } from '../src/render/models/bodyPoints';
import type { Particles } from '../src/render/particles';
import { createShotFx, type ShotFx } from '../src/render/shotFx';
import type { Game } from '../src/systems/components';

/** What a body's effects are drawn with; `posed`: the bodies there are (none: every creature is where the simulation has it, and no more). */
export function kitOf(g: Game, particles: Particles, posed: (id: Entity) => Posed | undefined = () => undefined): BodyKit {
  const trails: BodyTrails = { lay: () => undefined, update: () => undefined, count: () => 0 };
  const sheets: FxSheets = { throw: () => undefined, update: () => undefined };
  const chips: FxChips = { throw: () => undefined, update: () => undefined };
  return { points: createBodyPoints(posed), trails, forms: createMatterForms(g, particles, sheets, chips) };
}

export function shotFxOf(g: Game, particles: Particles): ShotFx {
  const { points, trails, forms } = kitOf(g, particles);
  return createShotFx(g, trails, forms, points);
}
