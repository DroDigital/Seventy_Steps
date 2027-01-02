/**
 * What the Bestiary page says of a creature besides its field note (round 34): how it fights, from its
 * behaviour archetype, and what hurts it or turns the blow, from its entry, in the language chosen (1.5.0).
 */

import { localeId, story, t } from '../core/i18n';
import { AFFLICTION_IDS, type AfflictionId } from './afflictions';
import { isBladeOil } from './bladeOils';
import { BLOW_AFFLICTIONS } from './blowAfflictions';
import { isLanternOil } from './lanternOils';
import { isSalt } from './salts';
import { leaves } from './foeLoot';
import type { Key } from './lang/en';
import { getRegion } from './regions';
import { WARES } from './wares';
import { ARCHETYPE_IDS, TIERS, type ArchetypeId, type AttackId, type DamageType, type EntityDef, type Tier } from './schema';

/** How each archetype fights, as the key of its line (data/lang/pages: `beast.habit.*`). */
export const HABITS: Readonly<Record<ArchetypeId, Key>> = Object.fromEntries(ARCHETYPE_IDS.map((a) => [a, `beast.habit.${a}`])) as Record<ArchetypeId, Key>;

/** Each tier's heading, as its key (`beast.tier.*`). */
export const TIER_NAMES: Readonly<Record<Tier, Key>> = Object.fromEntries(TIERS.map((x) => [x, `beast.tier.${x}`])) as Record<Tier, Key>;

/** A tier in the small line under a creature's name (`beast.kind.*`). */
export const tierKind = (tier: Tier): string => t(`beast.kind.${tier}`);

/** "fire, silver and the blade". */
const listed = (words: readonly string[]): string => (words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + t('beast.and') + words[words.length - 1]);
const what = (d: readonly DamageType[]): string => listed(d.map((x) => t(`beast.what.${x}`)));
const ails = (d: readonly AfflictionId[]): string => listed(AFFLICTION_IDS.filter((x) => d.includes(x)).map((x) => t(`beast.ail.${x}`)));

/** "Hurt by fire. Turns the blade.", in the language chosen: empty when it has neither. */
export function weaknessLine(def: Pick<EntityDef, 'weak' | 'resist'>): string {
  const [weak, resist] = [def.weak ?? [], def.resist ?? []];
  return [weak.length && t('beast.hurt', { what: what(weak) }), resist.length && t('beast.turns', { what: what(resist) })].filter(Boolean).join(' ');
}

/** "Soon taken by burning. Slow to take frost. Untouched by bleeding and poison.", by the afflictions (2026-12-29): empty for one that takes them all as they come. */
export function temperLine(def: Pick<EntityDef, 'frail' | 'hardy' | 'immune'>): string {
  return (['frail', 'hardy', 'immune'] as const).filter((k) => def[k]?.length).map((k) => t(`beast.${k}`, { what: ails(def[k]!) })).join(' ');
}

/** "Brings: bleeding and poison.", by the blows given: empty for one whose blows only hurt. */
export function bringsLine(attacks: readonly AttackId[]): string {
  const kinds = attacks.flatMap((id) => BLOW_AFFLICTIONS.get(id)?.kind ?? []);
  return kinds.length ? t('beast.brings', { what: ails(kinds) }) : '';
}

/** The names of the realms it is met in, as the map names them. */
export const wherever = (def: Pick<EntityDef, 'regions'>): string => def.regions.map((r) => story(getRegion(r)?.name ?? r)).join(' · ');

/** A ware's name as it stands within a sentence: French and Spanish write it small there. */
const within = (name: string): string => (localeId() === 'fr' || localeId() === 'es' ? name[0].toLowerCase() + name.slice(1) : name);

/** "May leave: cartridges · lamp oil · laudanum · Reagent.", the likeliest first (data/foeLoot.ts): empty for one that leaves nothing. */
export function leavesLine(id: string): string {
  const things = leaves(id).map((x) => (isBladeOil(x) ? t('loot.some.bladeOils', { oil: within(story(WARES[x].name)) }) : t(`loot.some.${isSalt(x) ? 'salts' : isLanternOil(x) ? 'lantern' : x}`)));
  return things.length ? t('beast.leaves', { things: things.join(' · ') }) : '';
}
