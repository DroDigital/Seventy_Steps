/**
 * What the lantern's light does to those in it (2026-12-28; data/lanternOils.ts, docs/LANTERN.md): whether it burns, with what, how far it reaches
 * and who stands in it. The systems a power belongs to ask here: the senses (perception.ts), the foes' wait between blows (brain.ts), the mind
 * (sanity.ts), the breath (vitals.ts), a blow's weight (combat.ts), the Haunter's lamps (reality.ts), and what keeps out of it (lightShy.ts). There is
 * one lantern that lights: the investigator's (a companion's flame burns beside it and gives none, docs/COOP.md). Read-only. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type V3 } from '../core/geom';
import { LANTERN_OILS, LANTERN_WORK, type LanternOilDef } from '../data/lanternOils';
import { REALITY, SIM } from '../data/tuning';
import { hasLineOfSight } from '../world/colliders';
import type { Game, LanternState } from './components';
import { fogBetween } from './fogGates';
import { keepScale } from './keepsakes';
import { seenFarther } from './bothRoads';
import { hostId } from './seats';

type Lit = Pick<Game, 'player' | 'coop' | 'mind'>;

/** The one lantern that lights: the investigator's, whoever's turn it is at the controls. */
export const lanternOf = (g: Pick<Game, 'player' | 'coop'>): LanternState => (g.coop?.host ?? g.player).lantern;

/** Whether it burns: not under its hood, nor for an Unmoored mind, which puts it out (round 58, render/lanternLife.ts). */
export const lanternLit = (g: Lit): boolean => !lanternOf(g).hooded && !lanternOf(g).covered && g.mind.band !== 'unmoored';

/** The oil whose light falls now: none while plain oil burns, or none does. */
export function burning(g: Lit): LanternOilDef | null {
  const { oil } = lanternOf(g);
  return oil !== null && lanternLit(g) ? LANTERN_OILS[oil] : null;
}

/** How much of its strength an oil has with so many seconds of it left: all of it, until it begins to fail, and at its last drop none. */
const strength = (seconds: number): number => Math.min(1, Math.max(0, seconds / LANTERN_WORK.wanes));
export function strengthOf(g: Lit): number {
  const l = lanternOf(g);
  return l.oil === null ? 1 : strength(l.left / SIM.hz);
}

/** And the share of its light's reach. */
export const drawnIn = (seconds: number): number => LANTERN_WORK.shrink + (1 - LANTERN_WORK.shrink) * strength(seconds);

/** How much farther, or less far, whatever light the lantern gives goes here than it would of itself: a lens carries it (keepsakes.ts), a horror's darkness draws it in (reality.ts). */
export const carriedBy = (g: Pick<Game, 'overworld' | 'reality'>): number => keepScale(g, 'lantern') * (1 - REALITY.darkLantern * g.reality.darkness);

/**
 * Metres from the lantern within which the oil that burns does what it does. It is its light that does it: so as far as that goes, drawn in as the oil fails, farther with a lens, less far in a
 * horror's darkness. The light is drawn by the same three (render/lanternPool.ts, render/realityFx.ts), and that is all that tells how far it is (2026-12-29).
 */
export function reachOf(g: Game): number {
  const def = burning(g);
  return def === null ? 0 : def.reach * drawnIn(lanternOf(g).left / SIM.hz) * carriedBy(g);
}

/** Where the flame is, for the lines from it. */
export function flameAt(g: Game): V3 {
  const p = g.ecs.c.transform.get(hostId(g))!.pos;
  return { x: p.x, y: p.y + LANTERN_WORK.height, z: p.z };
}

/** Whether `id` stands in the oil's light: any of its body within reach, no farther above or below than a storey, and nothing between it and the flame. */
export function inLight(g: Game, id: Entity): boolean {
  const reach = reachOf(g);
  if (reach <= 0) return false;
  if (id === hostId(g)) return true;
  const p = g.ecs.c.transform.get(id)?.pos;
  if (!p) return false;
  const body = g.ecs.c.body.get(id);
  const flame = flameAt(g);
  if (distXZ(flame, p) > reach + (body?.radius ?? 0)) return false;
  if (p.y > flame.y + LANTERN_WORK.rise || p.y + (body?.height ?? 1) < flame.y - LANTERN_WORK.rise) return false;
  return !fogBetween(g, flame, p) && hasLineOfSight(g.world, flame, { x: p.x, y: p.y + Math.min(body?.aimHeight ?? 1, 1.6), z: p.z });
}

/** What the oil from under Kingsport does for `other`, who stands in its light: for the investigator, a companion and allies, and not for the foes their allies look for. */
function hushOver(g: Game, other: Entity): LanternOilDef['hush'] {
  const hush = burning(g)?.hush;
  const { combatant } = g.ecs.c;
  return hush && combatant.get(other)?.faction === combatant.get(hostId(g))?.faction && inLight(g, other) ? hush : undefined;
}

/** What share of its sight a foe has of `other` now: less while the lantern is out, and less yet of one in the light of the oil from under Kingsport; more where it is dark and the lantern is known (bothRoads.ts). */
export function seenShare(g: Game, other: Entity): number {
  if (!lanternLit(g)) return other === hostId(g) ? LANTERN_WORK.hooded : 1;
  const known = seenFarther(g, other);
  const dark = known === 1 || (g.lit?.(g.ecs.c.transform.get(other)!.pos) ?? 0) < LANTERN_WORK.dark;
  return (hushOver(g, other)?.sight ?? 1) * (dark ? known : 1);
}

/** ...and the share of the pace at which it grows sure of them. */
export const sureShare = (g: Game, other: Entity): number => hushOver(g, other)?.sure ?? 1;

/** Whether this step of a foe's wait between blows does not count: it stands in the light of the oil of Dothur, and stares. */
export function stupefied(g: Game, id: Entity): boolean {
  const dull = burning(g)?.dull;
  return !!dull && g.frame % (g.ecs.c.fight.has(id) ? dull.horror : dull.foe) === 0 && inLight(g, id);
}

/** The share of a loss the mind takes in the lantern's light. */
export function mindTakes(g: Lit): number {
  const mind = burning(g)?.mind;
  return mind && 'loses' in mind ? mind.loses : 1;
}

/** How fast breath comes back to one of those at the controls. */
export function breathOf(g: Game, id: Entity): number {
  const breath = burning(g)?.breath;
  return breath && inLight(g, id) ? breath : 1;
}

/** Whether the light has laid `id` bare (the oil of Ibn Ghazi): seen though it is unseen, and struck harder. */
export const isBared = (g: Pick<Game, 'ecs' | 'frame'>, id: Entity): boolean => (g.ecs.c.bared.get(id) ?? -1) >= g.frame;

/** What a blow on `target` weighs more for its standing bared in the light. */
export const baredWeight = (g: Game, target: Entity): number => (isBared(g, target) ? (burning(g)?.bare?.blow ?? 1) : 1);

/** Whether the lantern is to `id`, a horror bound by the light, as a lit lamp: sanctuary oil burns in it, close by. */
export function lampTo(g: Game, id: Entity): boolean {
  const ward = burning(g)?.ward;
  if (!ward) return false;
  const [at, p] = [flameAt(g), g.ecs.c.transform.get(id)?.pos];
  return !!p && distXZ(at, p) <= ward.lamp + (g.ecs.c.body.get(id)?.radius ?? 0) && inLight(g, id);
}
