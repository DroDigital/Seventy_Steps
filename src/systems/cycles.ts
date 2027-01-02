/**
 * A new journey through the dream (playtest round 12: there was no NG+). After an ending, beginning
 * anew may carry the investigator's strength into a new dream: levels, arms and how far each is
 * reinforced, star-stones and the Trapezohedron's shards, relics and keepsakes, the mind's upgrades,
 * Silver Vials, the revolver's levels, Echoes, the hints given, the salts and the lantern's oils known, opened boss houses, lit Elder Signs
 * and explored maps. Everything else (the world, its quests and bosses) begins again. Ordinary foes
 * become hardier; enemies strike harder and leave more Echoes (NEW_GAME_PLUS). Boss health rises by
 * journey. Of the Tall Man's path nothing goes on: whoever begins anew is nobody's. Only, where the last
 * journey ended with the knee bent, that it did is known, and what stood in its book (2026-12-28,
 * docs/OUTSIDENESS.md 10: an old page headed *In another hand*, and the coat he wears). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { DEEDS } from '../data/deeds';
import { foundKey } from '../data/discoveries';
import { DISCOVERIES } from '../data/discoveriesAll';
import { GUIDE, HINT_IDS, HINT_KEPT, hintGiven } from '../data/fieldGuide';
import { isKeepsake, keepKey, type KeepsakeId } from '../data/keepsakes';
import { deedKey, turnedKey } from '../data/outsideKeys';
import { LANTERN_OIL_IDS, LANTERN_OIL_KNOWN, type LanternOilId } from '../data/lanternOils';
import { REGIONS } from '../data/regions';
import type { RelicId } from '../data/relics';
import { SALT_IDS, SALT_KNOWN, type SaltId } from '../data/salts';
import { BOSS, DEFAULT_DIFFICULTY, DIFFICULTIES, GUN, isDifficulty, LEVELS, NEW_GAME_PLUS, REAGENT, REINFORCE, UPGRADES, type DifficultyId, type LevelId, type UpgradeId } from '../data/tuning';
import { isWeapon, WEAPON_IDS, type WeaponId } from '../data/weapons';
import { worldLayout } from '../world/placements';
import { equip } from './arms';
import type { Game } from './components';
import { DEMO } from './demo';
import { mergeExplored, packExplored, revealRegion, unpackExplored } from './exploration';
import { isFound } from './found';
import { keepsakes, relicSlots } from './keepsakes';
import { knowsLanternOil } from './lanternOil';
import { applyLevels, LEVEL_IDS } from './levels';
import { isRelic, KEY as RELIC_KEY, owned as ownedRelics, slotsOf as relicSlotsOf } from './relicLoadout';
import { settleRelics, wear } from './relics';
import { knowsSalt } from './salts';
import { journeyBossDamage } from './bossScaling';
import { homeRung, journeyIndex } from './ngPlus';
import type { JourneyHome } from './ngPlus';

/** Kept in `overworld.told` once a later journey has carried or retrospectively restored its Elder Signs and explored maps. */
export const NG_ATLAS_KEPT = 'ng:atlas';
/** ...and once the journey before this one has ended with the knee bent; with the lines of its book, and which of them were struck through (the deeds' names: data/deeds.ts). */
export const NG_KNELT = 'ng:knelt';
const lineKey = (deed: string): string => `ng:line:${deed}`;
const struckKey = (deed: string): string => `ng:struck:${deed}`;

/** The book of the journey before: what stood in it, in the order it was written, and which of those lines were struck through. */
export interface OldBook {
  lines: string[];
  struck: string[];
}

export interface Carry {
  cycle: number; // the journey it carries into (1: the second)
  difficulty: DifficultyId; // the difficulty goes with it: it is chosen once
  levels: Record<LevelId, number>;
  arms: WeaponId[];
  weapon: WeaponId;
  reinforced: Record<WeaponId, number>;
  stones: number;
  shards?: number; // (2026-11-29: a carry of an older build has none)
  gun: number; // the revolver's levels (its rounds start again)
  upgrades: Record<UpgradeId, number>;
  reagentMax: number;
  echoes: number;
  hints: string[]; // the hints given: one who has been told how to dodge is not told again (the Field Guide goes with them)
  found: string[]; // the horrors whose houses have been opened (round 63): a second journey knows the way in, and its gates stand open
  salts?: SaltId[]; // the salts seen to burn (2026-12-23): what is known of them is not forgotten, though the papers are spent
  lanternOils?: LanternOilId[]; // the lantern's oils seen to burn (2026-12-28), the same way
  keepsakes?: KeepsakeId[]; // the keepsakes found in earlier journeys
  relics?: RelicId[]; // the relics found in earlier journeys
  wornRelics?: (RelicId | null)[]; // the relic loadout worn when the previous journey ended
  discovered?: string[]; // the Elder Signs lit in earlier journeys: still visible and open to fast travel
  explored?: Record<string, string>; // the ground seen in earlier journeys, as base64 bits by region (exploration.ts)
  knelt?: OldBook; // the journey that ends here ended with the knee bent, and this stood in its book (2026-12-28)
}

/** What has been told with this before it, the rest of each. */
const after = (told: ReadonlySet<string>, key: string): string[] => [...told].filter((k) => k.startsWith(key)).map((k) => k.slice(key.length));

/** What stands in this journey's book, if the dream has ended as the herald's. */
function bookOf(g: Game): OldBook | undefined {
  const ow = g.overworld;
  return ow?.ending === 'herald' ? { lines: after(ow.told, deedKey('')), struck: after(ow.told, turnedKey('')) } : undefined;
}

/** The book of the one who knelt at the end of the journey before this one; null for whoever did not, or in a first journey. */
export function oldBook(g: Game): OldBook | null {
  const told = g.overworld?.told;
  return told?.has(NG_KNELT) ? { lines: after(told, lineKey('')), struck: after(told, struckKey('')) } : null;
}

/** What the investigator carries into the next journey. */
export const carryOf = (g: Game): Carry => ({
  cycle: Math.min(NEW_GAME_PLUS.most, g.player.cycle + 1),
  difficulty: g.player.difficulty,
  levels: { ...g.player.levels },
  arms: [...g.player.arms],
  weapon: g.player.weapon,
  reinforced: { ...g.player.reinforced },
  stones: g.player.stones,
  shards: g.player.shards,
  gun: g.player.gun,
  upgrades: { ...g.mind.upgrades },
  reagentMax: g.player.reagentMax,
  echoes: g.player.echoes,
  hints: HINT_IDS.filter((id) => !!g.overworld && hintGiven(g.overworld.told, id)),
  found: Object.keys(DISCOVERIES).filter((id) => isFound(g, id)),
  salts: SALT_IDS.filter((id) => knowsSalt(g, id)),
  lanternOils: LANTERN_OIL_IDS.filter((id) => knowsLanternOil(g, id)),
  keepsakes: keepsakes(g),
  relics: ownedRelics(g),
  wornRelics: relicSlotsOf(g),
  discovered: g.overworld ? [...g.overworld.discovered] : [],
  explored: g.overworld ? packExplored(g.overworld.explored) : {},
  ...(bookOf(g) && { knelt: bookOf(g)! }),
});

const num = (x: unknown, lo: number, hi: number): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : lo);
const counts = <K extends string>(raw: unknown, keys: readonly K[], most: (k: K) => number): Record<K, number> =>
  Object.fromEntries(keys.map((k) => [k, num((raw as Record<string, unknown> | undefined)?.[k], 0, most(k))])) as Record<K, number>;
const isPlain = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** A stored book: only lines there are, each once, and struck through only what stands in it. */
function parseBook(raw: unknown): OldBook | undefined {
  if (!isPlain(raw)) return undefined;
  const known = (x: unknown): string[] => [...new Set((Array.isArray(x) ? x : []).filter((id): id is string => typeof id === 'string' && Object.hasOwn(DEEDS, id)))];
  const lines = known(raw.lines);
  return { lines, struck: known(raw.struck).filter((id) => lines.includes(id)) };
}

/** A stored carry, every field checked and clamped; null when it is not one. */
export function parseCarry(raw: unknown): Carry | null {
  if (!isPlain(raw) || !Number.isFinite(raw.cycle)) return null;
  const o = raw;
  const arms = ['cane', ...new Set((Array.isArray(o.arms) ? o.arms : []).filter((a): a is WeaponId => typeof a === 'string' && isWeapon(a) && a !== 'cane'))] as WeaponId[];
  const weapon = typeof o.weapon === 'string' && isWeapon(o.weapon) && arms.includes(o.weapon) ? o.weapon : 'cane';
  const keptKeepsakes = Array.isArray(o.keepsakes)
    ? [...new Set((o.keepsakes as unknown[]).filter((id): id is KeepsakeId => typeof id === 'string' && isKeepsake(id)))]
    : undefined;
  const keptRelics = Array.isArray(o.relics)
    ? [...new Set((o.relics as unknown[]).filter((id): id is RelicId => typeof id === 'string' && isRelic(id)))]
    : undefined;
  const relicSet = new Set(keptRelics ?? []);
  const usedSlots = new Set<RelicId>();
  const wornRelics = Array.isArray(o.wornRelics)
    ? (o.wornRelics as unknown[]).map((id): RelicId | null => {
        if (typeof id !== 'string' || !isRelic(id) || !relicSet.has(id) || usedSlots.has(id)) return null;
        usedSlots.add(id);
        return id;
      })
    : undefined;
  const signs = Array.isArray(o.discovered) ? new Set(worldLayout().signs.map((s) => s.id)) : null;
  const discovered = signs ? [...new Set((o.discovered as unknown[]).filter((id): id is string => typeof id === 'string' && signs.has(id)))] : undefined;
  const explored = isPlain(o.explored) ? Object.fromEntries(Object.entries(o.explored).filter((entry): entry is [string, string] => typeof entry[1] === 'string')) : undefined;
  const knelt = parseBook(o.knelt);
  return {
    cycle: num(o.cycle, 1, NEW_GAME_PLUS.most),
    difficulty: isDifficulty(o.difficulty) ? o.difficulty : DEFAULT_DIFFICULTY,
    levels: counts(o.levels, LEVEL_IDS, (k) => LEVELS[k].max),
    arms,
    weapon,
    reinforced: counts(o.reinforced, WEAPON_IDS, () => REINFORCE.max),
    stones: num(o.stones, 0, 999),
    shards: num(o.shards, 0, 999),
    gun: num(o.gun, 0, GUN.level.max),
    upgrades: counts(o.upgrades, Object.keys(UPGRADES) as UpgradeId[], (k) => UPGRADES[k].max),
    reagentMax: num(o.reagentMax, REAGENT.doses, REAGENT.maxDoses),
    echoes: num(o.echoes, 0, 1e9),
    hints: (Array.isArray(o.hints) ? o.hints : []).filter((id): id is string => typeof id === 'string' && Object.hasOwn(GUIDE, id)),
    found: (Array.isArray(o.found) ? o.found : []).filter((id): id is string => typeof id === 'string' && Object.hasOwn(DISCOVERIES, id)),
    ...(Array.isArray(o.salts) && { salts: SALT_IDS.filter((id) => (o.salts as unknown[]).includes(id)) }),
    ...(Array.isArray(o.lanternOils) && { lanternOils: LANTERN_OIL_IDS.filter((id) => (o.lanternOils as unknown[]).includes(id)) }),
    ...(keptKeepsakes !== undefined && { keepsakes: keptKeepsakes }),
    ...(keptRelics !== undefined && { relics: keptRelics }),
    ...(wornRelics !== undefined && { wornRelics }),
    ...(discovered !== undefined && { discovered }),
    ...(explored !== undefined && { explored }),
    ...(knelt && { knelt }),
  };
}

/**
 * Retrospectively restores Elder Signs and explored maps for a later journey begun before they
 * carried over: because the prior journey's save was cleared when NG+ began, every playable Elder
 * Sign and region map is revealed and opened for fast travel once.
 */
export function restoreLegacyNgAtlas(g: Game): void {
  const ow = g.overworld;
  if (!ow || ow.told.has(NG_ATLAS_KEPT)) return;
  const allowed = (region: string): boolean => (!g.demo && !__DEMO__) || DEMO.regions.has(region);
  for (const s of worldLayout().signs) if (allowed(s.region)) ow.discovered.add(s.id);
  for (const r of REGIONS) if (allowed(r.id)) revealRegion(ow.explored, r);
  ow.told.add(NG_ATLAS_KEPT);
}

/** Puts a carried strength into a new dream's investigator. */
export function applyCarry(g: Game, c: Carry): void {
  const p = g.player;
  Object.assign(p, { cycle: c.cycle, difficulty: c.difficulty, levels: { ...c.levels }, arms: [...c.arms], reinforced: { ...c.reinforced }, stones: c.stones, shards: c.shards ?? 0, gun: c.gun, echoes: c.echoes });
  Object.assign(g.mind.upgrades, c.upgrades);
  [p.reagentMax, p.reagent] = [c.reagentMax, c.reagentMax];
  const ow = g.overworld;
  if (ow) {
    for (const id of c.keepsakes ?? []) if (isKeepsake(id)) ow.told.add(keepKey(id));
    for (const id of c.relics ?? []) if (isRelic(id)) ow.told.add(RELIC_KEY + id);
    if (c.wornRelics !== undefined) {
      const slots = relicSlots(g);
      for (let i = 0; i < slots; i++) wear(g, i, c.wornRelics[i] ?? null);
    } else if (c.relics?.length) {
      settleRelics(ow.told);
    }
    for (const id of c.hints) ow.told.add(HINT_KEPT + id);
    for (const id of c.found) ow.told.add(foundKey(id));
    for (const id of c.salts ?? []) ow.told.add(SALT_KNOWN + id);
    if (c.knelt) {
      ow.told.add(NG_KNELT);
      for (const id of c.knelt.lines) ow.told.add(lineKey(id));
      for (const id of c.knelt.struck) ow.told.add(struckKey(id));
    }
    for (const id of c.lanternOils ?? []) ow.told.add(LANTERN_OIL_KNOWN + id);
    if (c.discovered !== undefined || c.explored !== undefined) {
      const signs = new Set(worldLayout().signs.map((s) => s.id));
      for (const id of c.discovered ?? []) if (signs.has(id)) ow.discovered.add(id);
      mergeExplored(ow.explored, unpackExplored(c.explored));
      ow.told.add(NG_ATLAS_KEPT);
    } else {
      restoreLegacyNgAtlas(g);
    }
  }
  applyLevels(g);
  const h = g.ecs.c.health.get(p.id)!;
  h.hp = h.max;
  const st = g.ecs.c.stamina.get(p.id)!;
  st.value = st.max;
  if (!equip(g, c.weapon)) equip(g, 'cane');
}

/** How much hardier ordinary foes and encounter servants are in this journey. */
export const foeHealth = (g: Pick<Game, 'player'>, home?: JourneyHome): number => homeRung(home, g.player.cycle).health;

/** The weight this journey, and the difficulty chosen, put on a blow from `attacker` (1 for the investigator and their allies). */
export function foeDamage(g: Game, attacker: Entity): number {
  if (g.ecs.c.combatant.get(attacker)?.faction !== 'enemy') return 1;
  const home = g.ecs.c.journey.get(attacker);
  const servant = g.ecs.c.minion.has(attacker) || home?.servant ? BOSS.servantDamage : 1;
  const fight = g.ecs.c.fight.get(attacker);
  const level = fight ? journeyBossDamage(fight.id, g.player.cycle, home?.profile) : homeRung(home, g.player.cycle).damage;
  const land = fight ? 1 : g.ecs.c.dread.get(attacker)?.land ?? 1;
  return servant * DIFFICULTIES[g.player.difficulty].foe * level * land;
}

/** The Echoes this journey's foes leave, against the first's. */
export const foeBounty = (g: Pick<Game, 'player'>): number => 1 + NEW_GAME_PLUS.echoes * journeyIndex(g.player.cycle);
