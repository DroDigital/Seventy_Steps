/**
 * Where a tree's wood is (2026-12-31), read off the very model it is drawn from (render/floraKit.ts): the ends of a bare tree's twigs, for what burns or sits at a bough's tip, and its limbs, a
 * stretch at a time, for what shines in the bark. Each point comes with how the wind has it there, so that what sits on it goes with it (render/windField.ts `blown`): a flame told once where its
 * twig ends would hang beside it at every gust. In the world's coordinates.
 */

import { createRng } from '../../core/rng';
import { formOf, lookOf } from '../../data/propLooks';
import type { Prop } from '../../world/chunks';
import { propDrop } from '../../world/propDrop';
import { floraStretches, floraTips, type FloraStretch, type FloraTip } from '../floraKit';

/** The forms with no leaves on them. */
export const BARE: ReadonlySet<string> = new Set(['dead', 'blasted', 'snag']);

const kindOf = (p: Prop): 'pine' | 'tree' => (p.kind === 'pine' ? 'pine' : 'tree');

/** The form a tree of `region` is drawn in (render/propShapes.ts). */
export function formOfTree(p: Prop, region: string): string {
  const look = lookOf(region);
  const draw = createRng(p.seed * 31 + 7)();
  return p.form ?? (p.kind === 'pine' ? formOf(look.pines, draw, 'fir') : formOf(look.trees, draw, 'dead'));
}

/** A point of a prop's own frame, in the world's. */
function placed(p: Prop): <T extends { x: number; y: number; z: number }>(t: T) => T {
  const [sin, cos, y0] = [Math.sin(p.yaw), Math.cos(p.yaw), p.y - propDrop(p)];
  return (t) => ({ ...t, x: p.x + t.x * cos + t.z * sin, y: y0 + t.y, z: p.z - t.x * sin + t.z * cos });
}

/** Up to `most` places on a bare tree's twigs, their very ends first (`end` 1) and then the wood next to them, no two nearer than `apart` metres, none below a third of its height. None on a tree in leaf, nor where the plants' library is not read. */
export function twigsOf(p: Prop, region: string, most: number, apart: number): FloraTip[] {
  const form = formOfTree(p, region);
  if (!BARE.has(form)) return [];
  const kept: FloraTip[] = [];
  const rank = (t: FloraTip): number => 10 * t.end + 0.1 * (Math.hypot(t.x, t.z) + t.y);
  for (const t of floraTips(kindOf(p), form, p, lookOf(region), region, 0.4).filter((q) => q.y > p.h * 0.33).sort((a, b) => rank(b) - rank(a))) {
    if (kept.length >= most) break;
    if (kept.every((k) => Math.hypot(k.x - t.x, k.y - t.y, k.z - t.z) > apart)) kept.push(t);
  }
  const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return kept.map(placed(p)).map((t) => ({ ...t, dx: t.dx * cos + t.dz * sin, dz: -t.dx * sin + t.dz * cos, nx: t.nx * cos + t.nz * sin, nz: -t.nx * sin + t.nz * cos }));
}

/** A tree's wood, a stretch of a limb at a time, where it is thicker than `least` metres and no higher than `top`. */
export function stretchesOf(p: Prop, region: string, least: number, top: number): FloraStretch[] {
  const put = placed(p);
  return floraStretches(kindOf(p), formOfTree(p, region), p, lookOf(region), region, least, top).map(({ from, to }) => ({ from: put(from), to: put(to) }));
}
