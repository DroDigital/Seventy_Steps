/**
 * The oils carried for the lantern (2026-12-28; data/lanternOils.ts, docs/LANTERN.md): which is to be poured next, the pouring of it, the hood, and
 * what has been learnt of each. As a salt is (salts.ts), an oil is known by its look until it has burnt; from then on it has its name and what it does,
 * kept among what was told (`lantern:<id>`: the save holds it, and the next journey). What its light does is lanternLight.ts's, and lantern.ts burns it
 * away. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { story, t } from '../core/i18n';
import { isLanternOil, LANTERN_OIL_CARRY, LANTERN_OIL_IDS, LANTERN_OIL_KNOWN, LANTERN_OILS, LANTERN_WORK, type LanternOilId } from '../data/lanternOils';
import { SIM } from '../data/tuning';
import { WARES } from '../data/wares';
import type { Game, LanternState } from './components';
import { burning, inLight, lanternOf } from './lanternLight';

export const noLanternOils = (): Record<LanternOilId, number> => Object.fromEntries(LANTERN_OIL_IDS.map((id) => [id, 0])) as Record<LanternOilId, number>;
export const plainLantern = (): LanternState => ({ oil: null, left: 0, hooded: false, flasks: noLanternOils(), next: null, pouring: null });

/** Whether they have seen it burn. */
export const knowsLanternOil = (g: Pick<Game, 'overworld'>, id: LanternOilId): boolean => !!g.overworld?.told.has(LANTERN_OIL_KNOWN + id);

/** What it is called now, and what is to be said of it: by its look, or, once it has burnt, by its name ({action} tokens name buttons). */
export const lanternOilName = (g: Pick<Game, 'overworld'>, id: LanternOilId): string => (knowsLanternOil(g, id) ? t(`lantern.${id}`) : story(WARES[id].name));
export const lanternOilNote = (g: Pick<Game, 'overworld'>, id: LanternOilId): string => (knowsLanternOil(g, id) ? t(`lantern.${id}.note`) : story(WARES[id].note));
/** The colour it is told by: its own in the flask, then its flame's. */
export const lanternOilColour = (g: Pick<Game, 'overworld'>, id: LanternOilId): string => LANTERN_OILS[id][knowsLanternOil(g, id) ? 'flame' : 'dry'];

/** Steps a full flask of `id` burns. */
export const burnsFor = (id: LanternOilId): number => Math.round(LANTERN_OILS[id].seconds * SIM.hz);
/** How much of the oil that burns is left, 0..1 (1 for plain oil, which does not run out). */
export const lanternShare = (g: Pick<Game, 'player' | 'coop'>): number => {
  const l = lanternOf(g);
  return l.oil === null ? 1 : Math.min(1, l.left / burnsFor(l.oil));
};
/** Whether any flask for the lantern is carried. */
export const carriesLanternOil = (g: Pick<Game, 'player' | 'coop'>): boolean => LANTERN_OIL_IDS.some((id) => lanternOf(g).flasks[id] > 0);

/** The next oil carried is chosen to be poured, and after the last of them none: the hand then works the hood. With none carried the press is refused. */
export function nextLanternOil(g: Game): void {
  const l = g.player.lantern;
  const order: (LanternOilId | null)[] = [null, ...LANTERN_OIL_IDS.filter((id) => l.flasks[id] > 0)];
  if (order.length === 1) return g.events.emit('Refused', { entity: g.player.id, want: 'lantern' });
  l.next = order[(order.indexOf(l.next) + 1) % order.length];
  g.events.emit('LanternOilChosen', { oil: l.next });
}

/**
 * A flask of `id` comes to hand. The first of any is chosen at once, so that the button that pours has something to pour; but not while the lantern is
 * hooded, or the hand that means to open the hood would pour it over what is saved up under there. False when no more can be carried.
 */
export function takeLanternOil(g: Game, id: LanternOilId, most: number): boolean {
  const l = lanternOf(g);
  if (l.flasks[id] >= most) return false;
  if (!carriesLanternOil(g) && !l.hooded) l.next = id;
  l.flasks[id]++;
  return true;
}

/**
 * What the lantern's button asks of the hand now: to pour the oil chosen, or, with none chosen, to draw the hood or open it. Where the oil chosen is in it
 * already and not far down there is nothing to pour: a hood that is down is opened, and else the press is refused (null).
 */
export function lanternMove(g: Game): 'pour' | 'hood' | null {
  const l = g.player.lantern;
  if (l.next === null || l.flasks[l.next] <= 0) return 'hood';
  if (l.next !== l.oil || l.left <= burnsFor(l.oil) * LANTERN_WORK.topUp) return 'pour';
  return l.hooded ? 'hood' : null;
}

/** The hand takes up the flask chosen: that one is poured, whatever is chosen while it is. */
export function takeUpOil(g: Game): void {
  g.player.lantern.pouring = g.player.lantern.next;
}

/** Oil of `id` burns in the lantern from now, `share` of a flask of it; its hood is up. */
export function fillLantern(g: Game, id: LanternOilId, share = 1): void {
  const l = lanternOf(g);
  const was = l.oil;
  Object.assign(l, { oil: id, left: Math.max(1, Math.round(burnsFor(id) * share)), hooded: false });
  g.events.emit('LanternFed', { oil: id, was });
}

/** What was in it is gone, and plain oil burns. */
export function emptyLantern(g: Game): void {
  const l = lanternOf(g);
  if (l.oil === null) return;
  const was = l.oil;
  Object.assign(l, { oil: null, left: 0 });
  g.events.emit('LanternFed', { oil: null, was });
}

/** The flask in his hand is tipped into the lantern: it is spent now, and not before, so a blow that lands first keeps it. With the last of them the choice goes to another that is carried. */
export function pourLantern(g: Game): void {
  const l = g.player.lantern;
  const id = l.pouring;
  l.pouring = null;
  if (id === null || l.flasks[id] <= 0) return;
  l.flasks[id]--;
  if (l.next === id && l.flasks[id] <= 0) l.next = LANTERN_OIL_IDS.find((o) => l.flasks[o] > 0) ?? null;
  fillLantern(g, id);
}

/** A horror's darkness poured out beside the lantern drinks its oil, as it puts out a lamp (reality.ts asks when the lantern is the light nearest to it); true when it did. */
export function darkenLantern(g: Game, by: Entity): boolean {
  if (!burning(g)?.ward || !inLight(g, by)) return false;
  const l = lanternOf(g);
  l.left -= LANTERN_WORK.darkened * SIM.hz;
  if (l.left <= 0) emptyLantern(g);
  return true;
}

/** The hood is drawn down over the flame, or opened. */
export function workHood(g: Game): void {
  const l = g.player.lantern;
  l.hooded = !l.hooded;
  g.events.emit('LanternHooded', { hooded: l.hooded });
}

/** Oil of `id` has burnt before their eyes: what it is, is known from now on. */
export function learnLanternOil(g: Game, id: LanternOilId): void {
  if (!g.overworld || knowsLanternOil(g, id)) return;
  g.overworld.told.add(LANTERN_OIL_KNOWN + id);
  g.events.emit('Notice', { text: t(`lantern.${id}.found`), mark: 'lantern' });
}

/** The lantern as a save holds it. */
export interface KeptLantern { oil?: string; left?: number; hooded?: boolean; flasks?: Record<string, number>; next?: string }

export const lanternKept = (g: Pick<Game, 'player'>): KeptLantern => {
  const l = g.player.lantern;
  return { ...(l.oil && { oil: l.oil, left: l.left }), ...(l.hooded && { hooded: true }), flasks: { ...l.flasks }, ...(l.next && { next: l.next }) };
};

/** The lantern a save's words describe, whatever has become of them: plain oil and no flasks where nothing can be read. */
export function lanternFrom(kept: KeptLantern | undefined): LanternState {
  const out = plainLantern();
  if (!kept) return out;
  const whole = (x: unknown, most: number): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(most, Math.max(0, Math.round(x))) : 0);
  for (const id of LANTERN_OIL_IDS) out.flasks[id] = whole(kept.flasks?.[id], LANTERN_OIL_CARRY);
  const left = isLanternOil(kept.oil) ? whole(kept.left, burnsFor(kept.oil)) : 0;
  if (isLanternOil(kept.oil) && left > 0) Object.assign(out, { oil: kept.oil, left });
  out.hooded = kept.hooded === true;
  if (isLanternOil(kept.next) && out.flasks[kept.next] > 0) out.next = kept.next;
  return out;
}
