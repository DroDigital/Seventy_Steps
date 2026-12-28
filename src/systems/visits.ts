/**
 * The spots a quest sends one to stand at (2026-12-28; data/quests.ts `visit`, docs/THOSE_WHO_WAIT.md 5): which of them are left, and that one of
 * them was stood at. Most are met by standing there, some by a press of the hand (laying.ts); some want a while, and the seconds stood there add
 * up, are kept in the save, and are never lost by walking off. Nothing there can be failed. Pure: no Three.js.
 */

import { distXZ, type XZ } from '../core/geom';
import { visitKey } from '../data/outsideKeys';
import type { Goal, Spot } from '../data/quests';
import { placeSpot } from '../world/poiSites';
import type { Game } from './components';

export type Visit = Extract<Goal, { kind: 'visit' }>;

/** The numbers of it. */
export const VISIT = {
  near: 2.2, // metres from a spot within which one stands at it
  level: 2.5, // metres above or under it, at most
  every: 0.5, // seconds from one look to the next (quests.ts `questSystem`)
} as const;

/** Where a spot of a place of interest lies on the ground. */
export function spotAt(s: Pick<Spot, 'poi' | 'spot'>): XZ | null {
  const at = placeSpot(s.poi, s.spot);
  return at ? { x: at.x, z: at.z } : null;
}

/** The spots not yet stood at that count now: the next alone, where they have an order. */
export function spotsLeft(g: Game, quest: string, goal: Visit): readonly Spot[] {
  const left = goal.spots.filter((s) => !g.overworld?.told.has(visitKey(quest, s.id)));
  return goal.ordered ? left.slice(0, 1) : left;
}

/** It was stood at: kept, and said (gameEvents.ts `Visited`). */
export function visit(g: Game, quest: string, s: Spot): void {
  g.overworld!.told.add(visitKey(quest, s.id));
  g.events.emit('Visited', { quest, spot: s.id, ...(s.seen && { seen: s.seen }) });
}

/**
 * How long each spot of the open stage has been stood at, in looks of half a second. It is kept where a hunt's count is (`Overworld.hunted`, by
 * quest, saved, and let go as the stage closes: a stage is a hunt or a visit, never both), all the spots' in the one number: eight bits to a spot.
 */
const BITS = 256;
const place = (goal: Visit, s: Spot): number => BITS ** goal.spots.indexOf(s);
const looks = (g: Game, quest: string, goal: Visit, s: Spot): number => Math.floor((g.overworld!.hunted.get(quest) ?? 0) / place(goal, s)) % BITS;

/** Seconds stood at `s` so far. */
export const stoodFor = (g: Game, quest: string, goal: Visit, s: Spot): number => looks(g, quest, goal, s) * VISIT.every;

/** One look more at `s`; whether that is as long as it asks. */
export function standOn(g: Game, quest: string, goal: Visit, s: Spot): boolean {
  if (!s.hold) return true;
  if (stoodFor(g, quest, goal, s) >= s.hold) return true;
  g.overworld!.hunted.set(quest, (g.overworld!.hunted.get(quest) ?? 0) + place(goal, s));
  return stoodFor(g, quest, goal, s) >= s.hold;
}

/** The spot of `goal` one is standing at now, of those that count. */
export function standingAt(g: Game, quest: string, goal: Visit): Spot | undefined {
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  return spotsLeft(g, quest, goal).find((s) => {
    const at = spotAt(s);
    return !!at && distXZ(at, me) <= VISIT.near && Math.abs(g.world.ground(at.x, at.z) + (s.up ?? 0) - me.y) <= VISIT.level + (s.up ?? 0);
  });
}

/** Every half second: whoever stands at a spot that asks no press is there, or has been there a little longer. Whether anything was met by it. */
export function visitSystem(g: Game, quest: string, goal: Visit): boolean {
  const c = g.ecs.c;
  const p = g.player;
  if (g.cutscene || p.falling || p.gatePass || p.fogPass || c.actor.get(p.id)!.move === 'death') return false;
  const s = standingAt(g, quest, goal);
  if (!s || s.press !== undefined || !standOn(g, quest, goal, s)) return false;
  visit(g, quest, s);
  return true;
}
