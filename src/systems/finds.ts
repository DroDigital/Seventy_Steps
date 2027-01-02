/**
 * What has come into the investigator's hands and what they have yet to look at (round 60: "many users obtain weapons and relics
 * without sufficient awareness of the process or inventory status"). A weapon walked over, a relic left by a horror slain, a
 * quest's gift: each is marked new, kept among what has been told so that the save holds it, until the Arms page has shown it,
 * and says so by the `Found` event, which a card answers (ui/findCard.ts) once the investigator is free. This module holds the
 * marks, when a find may be shown, and what a weapon is against the one in hand. Pure: no DOM.
 */

import { grouped, story, t } from '../core/i18n';
import { TEMPERS } from '../data/relics';
import { FINDS } from '../data/tuning';
import { WEAPONS, type Keen, type WeaponId, type Wounding } from '../data/weapons';
import { edgeAt } from './arms';
import { travelBar } from './checkpoints';
import type { Game } from './components';
import { might } from './levels';

export type FindKind = 'weapon' | 'relic' | 'keepsake' | 'errand';

const NEW = 'new:';
const keyOf = (kind: FindKind, id: string): string => `${NEW}${kind}:${id}`;

/** Marks a find not yet looked at. */
export function markNew(g: Pick<Game, 'overworld'>, kind: FindKind, id: string): void {
  g.overworld?.told.add(keyOf(kind, id));
}

/** Whether a find has not been looked at yet. */
export const isNew = (g: Pick<Game, 'overworld'>, kind: FindKind, id: string): boolean => !!g.overworld?.told.has(keyOf(kind, id));

/** Marks one find (or, with no `id`, every one of its kind, or, with neither, all) as looked at. */
export function clearNew(g: Pick<Game, 'overworld'>, kind?: FindKind, id?: string): void {
  const told = g.overworld?.told;
  if (!told) return;
  const from = kind ? (id ? keyOf(kind, id) : `${NEW}${kind}:`) : NEW;
  for (const k of [...told]) if (id ? k === from : k.startsWith(from)) told.delete(k);
}

/** How many finds have not been looked at yet (the pause menu's mark on Arms). */
export const newFinds = (g: Pick<Game, 'overworld'>): number => [...(g.overworld?.told ?? [])].filter((k) => k.startsWith(NEW)).length;

/** Whether a card may open now: the investigator is free (no scene, no fight, no foe hunting close, not falling or fallen, not walking through a gate or a fog). */
export function free(g: Game): boolean {
  const p = g.player;
  return !!g.overworld && !g.cutscene && !p.gatePass && !p.fogPass && !p.falling && g.ecs.c.actor.get(p.id)?.move !== 'death' && travelBar(g) === null;
}

/** The figures of weapon `id` as the investigator would swing it: the Might and its reinforcement counted, as the Arms page shows them. */
export function weaponFigures(g: Game, id: WeaponId): { light: number; heavy: number; lands: number; reach: number; stamina: number; keen: Keen; wound: Wounding } {
  const [w, k] = [WEAPONS[id], might(g, g.player.id) * edgeAt(g.player.reinforced[id])];
  const [light, heavy] = [w.moves.light1, w.moves.heavy1];
  return {
    light: Math.round((light?.hit?.damage ?? 0) * k),
    heavy: Math.round((heavy?.hit?.damage ?? 0) * k),
    lands: Math.round(((light?.hit?.window[0] ?? 0) / 60) * 100) / 100,
    reach: Math.round((light?.hit?.reach ?? 0) * 10) / 10,
    stamina: light?.stamina ?? 0,
    keen: w.keen,
    wound: w.wound,
  };
}

/** Critical strikes in words: how many blows in a hundred, and what one weighs (systems/keen.ts). */
export const keenWords = (k: Keen): string => t('fig.keen', { chance: Math.round(k.chance * 100), weight: grouped(k.weight, 1) });

/** The wounds its edge opens in words: how many light blows in a hundred do, and how much of a gauge of bleeding one of them fills (systems/edgeWounds.ts). */
export const woundWords = (w: Wounding): string => t('fig.wound', { chance: Math.round(w.chance * 100), load: w.load });

export interface Figure {
  text: string;
  tone: 'good' | 'bad' | 'dim';
}

/** What critical strikes add to a weapon's blows, taken together. */
const gain = (k: Keen): number => Math.round(1000 * k.chance * (k.weight - 1));

/** What its light blows fill of a foe's gauge of bleeding, one with another. */
const bled = (w: Wounding): number => Math.round(10 * w.chance * w.load);

const signed = (d: number): string => (d === 0 ? '' : ` (${d > 0 ? '+' : '−'}${grouped(Math.abs(Math.round(d * 100) / 100))})`);

/** Weapon `id` against the one in hand, as figures: green where it is the better, red where it is the worse; the temper's line, if it has one. Only the figures if it is the one in hand. */
export function weaponFigureList(g: Game, id: WeaponId): Figure[] {
  const [a, b] = [weaponFigures(g, id), weaponFigures(g, g.player.weapon)];
  const same = id === g.player.weapon;
  const tone = (d: number, higherIsBetter: boolean): Figure['tone'] => (same || d === 0 ? 'dim' : d > 0 === higherIsBetter ? 'good' : 'bad');
  const rows: Figure[] = [
    { text: `${t('fig.light', { n: a.light })}${signed(a.light - b.light)}`, tone: tone(a.light - b.light, true) },
    { text: `${t('fig.heavy', { n: a.heavy })}${signed(a.heavy - b.heavy)}`, tone: tone(a.heavy - b.heavy, true) },
    { text: `${t('fig.lands', { n: grouped(a.lands, 2) })}${signed(a.lands - b.lands)}`, tone: tone(a.lands - b.lands, false) },
    { text: `${t('fig.reach', { n: grouped(a.reach, 1) })}${signed(a.reach - b.reach)}`, tone: tone(a.reach - b.reach, true) },
    { text: `${t('fig.stamina', { n: a.stamina })}${signed(a.stamina - b.stamina)}`, tone: tone(a.stamina - b.stamina, false) },
    { text: keenWords(a.keen), tone: tone(gain(a.keen) - gain(b.keen), true) },
    { text: woundWords(a.wound), tone: tone(bled(a.wound) - bled(b.wound), true) },
  ];
  return rows;
}

/** A weapon's temper in a line, if it has one. */
export const temperOf = (id: WeaponId): string | undefined => {
  const line = (TEMPERS as Partial<Record<WeaponId, { line: string }>>)[id]?.line;
  return line && story(line); // in the language chosen (1.5.0)
};

/** The find whose card is due: the first in the queue, once it has waited its moment (`now` and `at` in milliseconds). */
export const due = <T extends { kind: FindKind; at: number }>(queue: readonly T[], now: number): T | undefined =>
  queue.length > 0 && now - queue[0].at >= FINDS.wait[queue[0].kind] ? queue[0] : undefined;

