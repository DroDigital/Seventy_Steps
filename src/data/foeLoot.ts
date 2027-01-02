/**
 * What the ordinary foes leave behind (2026-12-28, docs/LOOT.md; asked: "a primary probability threshold to determine if a drop occurs,
 * followed by secondary probabilities to define the specific item(s) dropped"). The first roll is the foe's rank's `chance`; the second is
 * drawn on the weights of its purse, each row of them out of a hundred. `LOOT_OF` says whose purse each foe has. The rolls and the things'
 * life on the ground are systems/foeLoot.ts's, their looks render/foeLootFigures.ts's. 2026-12-29: the five weapon oils lie in every purse, and
 * in each the one or two most that belong to whoever carries it (docs/AFFLICTIONS.md §7).
 */

import { BLADE_OIL_IDS } from './bladeOils';
import { LANTERN_OIL_IDS } from './lanternOils';

/** Everything a foe may leave, the common things first. The lantern's oils (2026-12-28) and the weapons' (2026-12-29) are the foes' as the salts are: each lies in the purses it fits. */
export const LOOT_IDS = ['reagent', 'laudanum', 'oil', 'rounds', 'copper', 'verdigris', 'potash', 'olibanum', 'petrol', 'sanctuary', 'river', 'ghazi', 'dothur', ...BLADE_OIL_IDS, 'gold', 'ruby', 'leaf', 'star_stone', 'shard'] as const;
export type LootId = (typeof LOOT_IDS)[number];

/** What fills a pocket, and can find it full: only these are drawn again when they would not fit. */
export const SUPPLIES = ['reagent', 'laudanum', 'oil', 'rounds', 'copper', 'verdigris', 'potash', 'olibanum', 'petrol', 'sanctuary', 'river', 'ghazi', 'dothur', ...BLADE_OIL_IDS] as const satisfies readonly LootId[];
export type SupplyId = (typeof SUPPLIES)[number];
export const isSupply = (id: LootId): id is SupplyId => (SUPPLIES as readonly LootId[]).includes(id);

/** What is worth Echoes and nothing else. */
export const isTreasure = (id: LootId): id is 'gold' | 'ruby' => id === 'gold' || id === 'ruby';

/** What stays where it fell until it is taken, is kept in the save, and wears a light seen from afar. */
export const isRare = (id: LootId): id is 'star_stone' | 'shard' => id === 'star_stone' || id === 'shard';

/** How a foe ranks at the first roll. Its own scale, not its Echoes': those are tuned for other reasons. */
export const RANKS = ['vermin', 'lesser', 'greater'] as const;
export type LootRank = (typeof RANKS)[number];

export const LOOT = {
  /** The first roll: the share of the kills that leave anything. */
  chance: { vermin: 0.1, lesser: 0.25, greater: 0.5 } satisfies Record<LootRank, number>,
  /** Each kill that left nothing adds `step` to the next one's chance, `most` in all; whatever is left takes it away again. */
  mercy: { step: 0.03, most: 0.15 },
  /** A foe in its eldritch body: its chance, times this. */
  eldritch: 1.25,
  /** The chance that a second thing, never the same as the first, comes with it. */
  second: { vermin: 0, lesser: 0.15, greater: 0.35 } satisfies Record<LootRank, number>,
  /** The cartridges in one drop, from and to. */
  rounds: { vermin: [1, 2], lesser: [2, 3], greater: [3, 5] } satisfies Record<LootRank, readonly [number, number]>,
  /** Gold and rubies: the foe's own Echoes times one of these, never under `least`, to the nearest ten; what comes only because the pockets were full is worth `spare` of that. */
  treasure: { times: [0.8, 1.3] as const, least: 40, spare: 0.5 },
  leaf: 1, // the Insight of a torn leaf
  /** Frames (60 a second). */
  delay: 14, // from the foe's fall until the thing leaves the body
  stagger: 7, // ...and until the second one does
  settle: 16, // after it lands, until it can be taken
  warn: 180, // between two sayings that there is no room for it
  /** Metres. */
  reach: 1.2, // taken by touch from here, as every find is (PLAYER.pickupRadius)
  clear: [0.65, 1.15] as const, // how far from the edge of the body it comes to rest
  apart: 0.6, // from anything else lying there
  step: 1.1, // the ground it rests on is no more than this above or below the body's
  forget: 130, // a common thing this far off is gone
} as const;

export type PurseId = 'hands' | 'grave' | 'sea' | 'beast' | 'dream' | 'galley' | 'learned' | 'outside';

/** What there is in a purse when there is room for none of the rest: gold, or in the dream a ruby. */
export const TRINKET: Readonly<Record<PurseId, 'gold' | 'ruby'>> = { hands: 'gold', grave: 'gold', sea: 'gold', beast: 'gold', dream: 'ruby', galley: 'ruby', learned: 'gold', outside: 'gold' };

/** The second roll: what is in each purse, in hundredths. Each row sums to 100 (a test holds it). */
export const PURSES: Readonly<Record<PurseId, Readonly<Partial<Record<LootId, number>>>>> = {
  // Men, and what were men: what a pocket holds in 1928, the motor's petrol and a druggist's bottles among it, and the oil of the churches they have taken.
  hands: { rounds: 17, laudanum: 14, oil: 11, reagent: 10, gold: 8, aconite: 5, phosphorus: 5, petrol: 5, leaf: 5, leech: 4, sanctuary: 4, potash: 3, copper: 2, verdigris: 2, olibanum: 2, rime: 1, moontree: 1, star_stone: 0.8, shard: 0.2 },
  // The dead and what eats them: West's work still in the veins, and what was buried with them, the river's oil, the vault's olibanum and the priest's last oil; the phosphorus that is got out of bones, the embalmer's leeches.
  grave: { reagent: 21, laudanum: 14, gold: 12, rounds: 11, oil: 7, leech: 6, phosphorus: 5, olibanum: 4, river: 4, sanctuary: 3, aconite: 3, leaf: 2.2, potash: 2, copper: 2, verdigris: 2, rime: 0.5, moontree: 0.5, star_stone: 0.6, shard: 0.2 },
  // The sea's: "a queer foreign kind" of gold, copper and its green rust, and the oil of the river under Kingsport. The stars of the Old Ones ward them, and few carry one.
  sea: { gold: 25, verdigris: 12, reagent: 11, laudanum: 10, copper: 9, river: 6, leech: 5, rime: 5, oil: 5, rounds: 5, potash: 2.5, phosphorus: 2, aconite: 1, moontree: 0.5, star_stone: 0.8, shard: 0.2 },
  // Beasts: whoever came this way before, some of them with a bait of wolfsbane.
  beast: { rounds: 17, reagent: 15, laudanum: 14, gold: 13.4, oil: 8, aconite: 7, leech: 5, petrol: 5, olibanum: 3, copper: 3, verdigris: 2, potash: 2, phosphorus: 1.6, rime: 1.4, leaf: 1.2, moontree: 0.6, star_stone: 0.6, shard: 0.2 },
  // The dream's own, the oil that lit Sarnath, and what the zoogs press from their tree.
  dream: { ruby: 22, laudanum: 17, reagent: 15, moontree: 10, rounds: 6, oil: 5, dothur: 5, olibanum: 5, aconite: 3, leaf: 3, copper: 2, verdigris: 2, potash: 2, leech: 0.7, phosphorus: 0.7, rime: 0.6, star_stone: 0.8, shard: 0.2 },
  // The black galleys': they pay in rubies, and have been to the moon.
  galley: { ruby: 30, laudanum: 14, reagent: 12, moontree: 8, oil: 6, rounds: 5, dothur: 5, olibanum: 4, leech: 3, leaf: 3, aconite: 2, potash: 2, copper: 1.5, verdigris: 1.5, phosphorus: 1, rime: 1, star_stone: 0.8, shard: 0.2 },
  // Those that know: salts for their arts, Ibn Ghazi's powder, the cold their engines make, leaves of what they read, and the stones they were driven off with.
  learned: { reagent: 17, laudanum: 12, gold: 9, leaf: 9, ghazi: 7, copper: 7, verdigris: 7, potash: 7, rime: 6, oil: 5, phosphorus: 4, aconite: 3, moontree: 2.5, leech: 1.5, star_stone: 2.5, shard: 0.5 },
  // What came from outside: whatever it has gone over.
  outside: { reagent: 18, laudanum: 15, gold: 14, rounds: 11, oil: 7, rime: 5, ghazi: 5, phosphorus: 4, petrol: 4, moontree: 3, copper: 2.5, verdigris: 2.5, potash: 2.5, leaf: 2, leech: 1.5, aconite: 1, star_stone: 1.5, shard: 0.5 },
};

/** Whose purse each ordinary foe has, and its rank. Every lesser and greater foe of the roster is here (a test holds it), and no other. */
export const LOOT_OF: Readonly<Record<string, readonly [purse: PurseId, rank: LootRank]>> = {
  deep_one: ['sea', 'lesser'],
  innsmouth_hybrid: ['hands', 'lesser'],
  dagon_priest: ['hands', 'lesser'],
  cthulhu_cultist: ['hands', 'lesser'],
  ghoul: ['grave', 'lesser'],
  ghast: ['dream', 'lesser'],
  zoog: ['dream', 'vermin'],
  night_gaunt: ['dream', 'lesser'],
  moon_beast: ['galley', 'lesser'],
  man_of_leng: ['galley', 'lesser'],
  cat_from_saturn: ['dream', 'lesser'],
  wamp: ['dream', 'lesser'],
  gnorri: ['sea', 'lesser'],
  serpent_man: ['learned', 'lesser'],
  kn_yan_dweller: ['hands', 'lesser'],
  ym_bhi: ['grave', 'lesser'],
  gyaa_yothn: ['beast', 'lesser'],
  reanimated_corpse: ['grave', 'lesser'],
  martense_degenerate: ['hands', 'lesser'],
  exham_troglodyte: ['grave', 'lesser'],
  rat_swarm: ['beast', 'vermin'],
  winged_hybrid: ['hands', 'lesser'],
  moon_bog_wraith: ['grave', 'lesser'],
  being_of_ib: ['sea', 'lesser'],
  nameless_city_reptile: ['grave', 'lesser'],
  hybrid_mummy: ['grave', 'lesser'],
  venusian_man_lizard: ['beast', 'lesser'],
  beast_in_the_cave: ['beast', 'lesser'],
  child_of_yig: ['beast', 'vermin'],
  albino_penguin: ['beast', 'vermin'],
  gnoph_keh: ['beast', 'lesser'],
  mi_go: ['learned', 'greater'],
  elder_thing: ['learned', 'greater'],
  shoggoth: ['outside', 'greater'],
  star_spawn: ['outside', 'greater'],
  yithian: ['learned', 'greater'],
  flying_polyp: ['outside', 'greater'],
  gug: ['dream', 'greater'],
  dhole: ['outside', 'greater'],
  shantak: ['dream', 'greater'],
  formless_spawn: ['outside', 'greater'],
  yekubian: ['learned', 'greater'],
  being_from_beyond: ['outside', 'greater'],
  thousand_young: ['outside', 'greater'],
};

/** What `id` leaves most often, the likeliest first: what the Bestiary says of it. The three salts count as one thing (their first stands for them), so do the lantern's oils (their first again), and so do the weapon oils (the likeliest of them stands for them, by its name). */
export function leaves(id: string, n = 4): LootId[] {
  const own = LOOT_OF[id];
  if (!own) return [];
  const row = { ...PURSES[own[0]] };
  const fold = (kinds: readonly LootId[], into: LootId): void => {
    const all = kinds.reduce((sum, k) => sum + (row[k] ?? 0), 0);
    for (const k of kinds) delete row[k];
    if (all > 0) row[into] = all;
  };
  fold(['copper', 'verdigris', 'potash'], 'copper');
  fold(LANTERN_OIL_IDS, LANTERN_OIL_IDS[0]);
  fold(BLADE_OIL_IDS, BLADE_OIL_IDS.reduce((best, k) => ((row[k] ?? 0) > (row[best] ?? 0) ? k : best)));
  return (Object.keys(row) as LootId[]).sort((a, b) => row[b]! - row[a]!).slice(0, n);
}
