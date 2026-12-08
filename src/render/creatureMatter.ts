/**
 * What a creature is made of, as a colour (round 83; render only): the flesh, hide, shell or stone of its drawing
 * (data/reviewedLook.ts, measured from the art), lifted so a clot of a dark body shows on dark ground. A blow
 * throws it off as chunks and spray; every form threw the same grey before. A form with no drawing of its own
 * (the drawn fallback sprites, a colossus built in code) has none, and its blows keep the grey. A creature drawn as
 * a model whose page was measured (2026-12-07: `meta.matter`, tools/creatures/paint.py) throws its model's colour
 * instead, while it is drawn so (render/models/modelViews.ts says which, each frame: `drawnMatter`).
 */

import type { Entity } from '../core/ecs';
import { REVIEWED_MATTER } from '../data/reviewedLook';
import type { Game } from '../systems/components';
import { MODEL_PREFIX } from '../systems/creatures';
import type { Rgb } from './palette';

const LIFT = { scale: 0.85, floor: 0.1 } as const;
const lift = (c: readonly number[]): Rgb => [c[0] * LIFT.scale + LIFT.floor, c[1] * LIFT.scale + LIFT.floor, c[2] * LIFT.scale + LIFT.floor];

/** The colour a creature of model `model` (`creature:<id>[#variant]`) is made of, or undefined. */
export function matterColour(model: string | undefined): Rgb | undefined {
  if (!model?.startsWith(MODEL_PREFIX)) return undefined;
  const found = REVIEWED_MATTER[model.slice(MODEL_PREFIX.length)];
  return found && lift(found);
}

/** A model's measured colour from its file's meta (`matter`: three numbers 0..1), or undefined. */
export function modelMatter(meta: Readonly<Record<string, unknown>>): Rgb | undefined {
  const m = meta.matter;
  return Array.isArray(m) && m.length === 3 && m.every((v) => typeof v === 'number' && v >= 0 && v <= 1) ? [m[0], m[1], m[2]] : undefined;
}

const drawn = new WeakMap<Game, Map<Entity, Rgb>>();

/** The creatures of game `g` drawn as a measured model in the last frame, and that model's colour (as measured, not lifted). */
export function drawnMatter(g: Game): Map<Entity, Rgb> {
  let m = drawn.get(g);
  if (!m) drawn.set(g, (m = new Map()));
  return m;
}

export const matterOf = (g: Game, id: Entity): Rgb | undefined => {
  const own = drawn.get(g)?.get(id);
  return own ? lift(own) : matterColour(g.ecs.c.model.get(id));
};
