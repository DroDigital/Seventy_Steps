/**
 * The demo's pruning of the creatures and the horrors (docs/DEMO_BUILD.md): the entity tables, every table keyed by a creature, a horror,
 * a hall, an arena or a non-player, and their pictures, sounds, blows and cutscenes. See rules/index.ts.
 */

import { OPENING_CAST } from '../../../src/data/demoContent.ts';
import type { PruneRule } from '../prune.ts';
import { hasVoice, kept, strikes } from './keep.ts';

const entities = kept('entities');
const arenas = kept('arenas');
const halls = kept('halls');
const npcs = kept('npcs');
/** Who is seen in the demo, if only asleep in its opening. */
const seen = (id: string): boolean => npcs(id) || (OPENING_CAST as readonly string[]).includes(id);
const shutIns = kept('shutIns');
const weapons = kept('weapons');
const achievements = kept('achievements');
const voices = kept('voices');
const bosses = kept('bosses');
const bossTracks = kept('bossTracks');

/** The keyed tables of creatures: each keyed by an entity id (a variant key `id#eldritch` keeps with its id). */
const byEntity = (file: string, decl: string, mustRemove = true): PruneRule => ({ file, decl, shape: 'properties', keep: entities, mustRemove });

/** The tables of blows, each keyed by a blow's own id. */
const byBlow = (file: string, decl: string): PruneRule => ({ file, decl, shape: 'properties', keep: strikes });

/** The entity tables: each `tier(…, [ { id, regions, … } ])`. A creature the demo keeps keeps only the regions the demo keeps. */
const tier = (file: string, decl: string): PruneRule[] => [
  { file, decl, shape: 'elements', by: 'id', keep: entities },
  { file, decl, shape: 'elements', by: 'id', nested: 'regions', keep: kept('regions'), mustRemove: false },
];

export const rules: readonly PruneRule[] = [
  byEntity('src/data/hurt/index.ts', 'HURT_DATA'), // the baked hurt shapes (tools/creatures/hurt_bake.mjs): only those of the creatures the demo keeps
  ...tier('src/data/entities/lesser.ts', 'LESSER'),
  ...tier('src/data/entities/greater.ts', 'GREATER'),
  ...tier('src/data/entities/named.ts', 'NAMED'),
  ...tier('src/data/entities/greatOldOnes.ts', 'GREAT_OLD_ONES'),
  ...tier('src/data/entities/outerGods.ts', 'OUTER_GODS'),
  ...tier('src/data/entities/allies.ts', 'ALLIES'),
  byEntity('src/data/bestiaryNotes.ts', 'FIELD_NOTES'),
  byEntity('src/data/creatureSounds.ts', 'CREATURE_SOUNDS'),
  { file: 'src/data/creatureSets.ts', decl: 'CREATURE_SETS', shape: 'properties', keep: hasVoice }, // (2026-12-25: their own recordings; the small lives' stay)
  byEntity('src/data/creatureFoley.ts', 'CLIP_SOUNDS'), // (2026-12-19: a creature's own marked sounds, a boss's change of phase)
  byEntity('src/data/heft.ts', 'HEFT'), // (2026-12-24, the weight pass: what each great body's mass asks of its blows, its falls, and what it sounds like coming down)
  byEntity('src/data/heft.ts', 'REEL'),
  byEntity('src/data/horrorFx.ts', 'HORROR_FX'), // (2026-12-25, the effects rework: what each horror's blows are made of, and what their changes of phase do to the water and the air)
  byEntity('src/data/bossPhaseFx.ts', 'PHASE_FX'),
  byEntity('src/data/bossArrivalFx.ts', 'COMING_FX'), // (the other moments, 2026-12-25: how each comes, how each comes down, and those that are called up other than out of the ground)
  byEntity('src/data/bossArrivalFx.ts', 'ARRIVAL_FX'),
  byEntity('src/data/bossFallFx.ts', 'FALL_FX'),
  byEntity('src/data/calledTuning.ts', 'CALLED'),
  byEntity('src/data/landings.ts', 'LAND_VOICE'),
  byEntity('src/data/reviewedLook.ts', 'REVIEWED_EYES'),
  byEntity('src/data/reviewedLook.ts', 'REVIEWED_BODY'),
  byEntity('src/data/reviewedLook.ts', 'REVIEWED_GROUND'),
  byEntity('src/data/reviewedLook.ts', 'REVIEWED_GLINTS'),
  byEntity('src/data/reviewedLook.ts', 'REVIEWED_MATTER'),
  byEntity('src/data/attackSignatures.ts', 'HORRORS'),
  byEntity('src/data/attackSignatures.ts', 'THEMED_GREATER'),
  byEntity('src/data/bossPunish.ts', 'BOSS_BAND'),
  byEntity('src/data/bossMovesFirst.ts', 'FIRST_MOVES'), // every horror's own blows (2026-11-24), by horror
  byEntity('src/data/bossMovesMiddle.ts', 'MIDDLE_MOVES'),
  byEntity('src/data/bossMovesDream.ts', 'DREAM_MOVES'),
  byEntity('src/data/bossMovesDeep.ts', 'DEEP_MOVES'),
  byEntity('src/data/bossMovesLast.ts', 'LAST_MOVES'),
  byEntity('src/data/foeMovesLesser.ts', 'LESSER_FOE_MOVES', false), // the standard enemies' own blows (2026-12-02), by creature: so far all the demo's own (it keeps every one)
  byEntity('src/data/foeMovesGreater.ts', 'GREATER_FOE_MOVES', false),
  byEntity('src/data/allyMoves.ts', 'ALLY_MOVES'), // the allies' own (2026-12-24, Phase 21)
  byEntity('src/data/bossAttackTheme.ts', 'BOSS_ATTACK_THEME'),
  byEntity('src/data/bossStanding.ts', 'BOSS_STANDING'),
  byEntity('src/data/bossAuras.ts', 'BOSS_AURAS'),
  byEntity('src/data/affinities.ts', 'AFFINITIES'), // (2026-12-29: what each is weak to and what it turns)
  ...['BLEEDS', 'POISONS', 'BURNS', 'FREEZES', 'MADDENS'].map((decl) => byBlow('src/data/blowAfflictions.ts', decl)), // (what each blow leaves on him)
  byBlow('src/data/grips.ts', 'GRIPS'),
  byBlow('src/data/holdTuning.ts', 'HOLD_COILS'),
  byEntity('src/data/foeNerve.ts', 'NERVE'),
  byEntity('src/data/gripPaths.ts', 'GRIP_PATHS'),
  byEntity('src/data/foeBlows.ts', 'FOE_BLOWS'),
  byEntity('src/data/foeBlows.ts', 'OWN_BLOWS', false), // (a line for each of their attacks)
  byEntity('src/data/eyeLights.ts', 'EYE_LIGHTS'), // whose eyes are lit (2027-01-01)
  byEntity('src/data/creatureFx.ts', 'FAR_READ'), // how a model still reads far off, and a light it carries (2026-12-04, 2026-12-22)
  byEntity('src/data/shotForms.ts', 'SHOTS'),
  byEntity('src/data/beamStyles.ts', 'BEAM_STYLES'),
  byEntity('src/data/epitaphs.ts', 'EPITAPHS'),
  byEntity('src/data/bossCards.ts', 'EPITHETS'),
  byEntity('src/data/speechBosses.ts', 'BOSS_SAY'),
  byEntity('src/data/rumors.ts', 'RUMORS'),
  byEntity('src/data/cutscenesBoss.ts', 'BESPOKE'),
  byEntity('src/data/cutscenesFall.ts', 'FALLS'),
  byEntity('src/data/cutscenesMore.ts', 'MORE'),
  byEntity('src/data/cutscenesRest.ts', 'REST'),
  byEntity('src/data/cutscenesDeep.ts', 'DEEP'),
  byEntity('src/data/cutscenesPhaseEarth.ts', 'EARTH_CHANGES'), // the scenes of their changes of phase (2026-12-25)
  byEntity('src/data/cutscenesPhaseDeep.ts', 'DEEP_CHANGES'),
  byEntity('src/data/fogThemes.ts', 'BY_BOSS'),
  byEntity('src/data/ngPlusTuning.ts', 'CREATURE_JOURNEY'),
  // the registries of the horrors: the places, signatures and aoe looks the demo's arenas use (Colour and the Black Man, in EXTRAS)
  { file: 'src/world/places/index.ts', decl: 'PLACES', shape: 'properties', keep: [] }, // (every other place's planner goes with it: its module is no longer read)
  { file: 'src/systems/signatures.ts', decl: 'SIGNATURES', shape: 'properties', keep: bosses },
  { file: 'src/render/aoeLook.ts', decl: 'ASSIGN', shape: 'properties', keep: entities },
  // the boss themes (data/bossMusic.ts, data/bossMusicMap.ts): by track, and the horrors each track scores
  { file: 'src/data/bossMusic.ts', decl: 'BOSS_TRACKS', shape: 'properties', keep: bossTracks },
  { file: 'src/data/bossMusic.ts', decl: 'BOSS_TRACKS', shape: 'properties', keep: bosses, nested: 'bosses', mustRemove: false },
  { file: 'src/data/bossMusic.ts', decl: 'OVERRIDES', shape: 'properties', keep: bossTracks },
  { file: 'src/data/bossMusicMap.ts', decl: 'BOSS_MAP', shape: 'properties', keep: bossTracks },
  // the halls of the dungeons' horrors, and the arenas of the open ones
  { file: 'src/data/hallSetsEarth.ts', decl: 'EARTH_HALLS', shape: 'properties', keep: halls },
  { file: 'src/data/hallSetsLairs.ts', decl: 'LAIR_HALLS', shape: 'properties', keep: halls },
  { file: 'src/data/hallSetsFar.ts', decl: 'FAR_HALLS', shape: 'properties', keep: halls },
  { file: 'src/data/arenaStyles.ts', decl: 'ARENA_STYLES', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaMists.ts', decl: 'ARENA_MISTS', shape: 'properties', keep: arenas },
  // how each place a boss is fought in is lit and roofed (2026-12-25)
  { file: 'src/data/hallLooksHouses.ts', decl: 'HOUSE_LOOKS', shape: 'properties', keep: halls },
  { file: 'src/data/keyLightsHouses.ts', decl: 'HOUSE_KEYS', shape: 'properties', keep: halls },
  { file: 'src/data/hallVaults.ts', decl: 'HALL_VAULTS', shape: 'properties', keep: halls },
  { file: 'src/data/courtLooks.ts', decl: 'COURT_LOOKS', shape: 'properties', keep: arenas },
  { file: 'src/data/keyLightsCourts.ts', decl: 'COURT_KEYS', shape: 'properties', keep: arenas },
  { file: 'src/data/discoveriesEarth.ts', decl: 'EARTH_DISCOVERIES', shape: 'properties', keep: arenas },
  { file: 'src/data/discoveriesBeyond.ts', decl: 'BEYOND_DISCOVERIES', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaHousesBeyond.ts', decl: 'BEYOND_HOUSES', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaSetsBeyond.ts', decl: 'BEYOND_SETS', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaWaysBeyond.ts', decl: 'BEYOND_WAYS', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaOuter.ts', decl: 'OUTER_HOUSES', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaOuter.ts', decl: 'OUTER_SETS', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaOuter.ts', decl: 'OUTER_WAYS', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaHousesEarth.ts', decl: 'EARTH_HOUSES', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaSetsEarth.ts', decl: 'EARTH_SETS', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaWaysEarth.ts', decl: 'EARTH_WAYS', shape: 'properties', keep: arenas },
  { file: 'src/data/arenaOuter.ts', decl: 'OUTER_DISCOVERIES', shape: 'properties', keep: arenas },
  // the people (the story's tables, by the person they are about)
  { file: 'src/data/npcs.ts', decl: 'NEAR_NPCS', shape: 'elements', by: 'id', keep: npcs },
  { file: 'src/data/npcsFar.ts', decl: 'FAR_NPCS', shape: 'elements', by: 'id', keep: npcs },
  { file: 'src/data/epilogues.ts', decl: 'FATES', shape: 'properties', keep: npcs },
  { file: 'src/data/npcActs.ts', decl: 'ACTS', shape: 'properties', keep: npcs },
  { file: 'src/data/overheard.ts', decl: 'OVERHEARD', shape: 'properties', keep: (id) => npcs(id) || shutIns(id) },
  // those shut in behind the lit doors (data/shutIns.ts, 2026-12-27): the arrays of the realms the demo has not are cut whole, and those of its own two (HUB, ARKHAM) stand
  ...['PROVIDENCE', 'COAST', 'HILLS', 'DREAM'].map((decl): PruneRule => ({ file: 'src/data/shutIns.ts', decl, shape: 'elements', by: 'id', keep: shutIns })),
  { file: 'src/data/speechShutIns.ts', decl: 'NEAR_THROUGH', shape: 'properties', keep: shutIns },
  { file: 'src/data/speechShutInsFar.ts', decl: 'FAR_THROUGH', shape: 'properties', keep: shutIns },
  // (the people's shops, and 'wayside': the lamp traders of data/npcs.ts sell from it, so a cut would leave them selling nothing)
  { file: 'src/data/wares.ts', decl: 'SHOPS', shape: 'properties', keep: (id) => npcs(id) || id === 'wayside' },
  // the things the player finds and keeps
  { file: 'src/data/weapons.ts', decl: 'WEAPONS', shape: 'properties', keep: weapons },
  { file: 'src/data/weapons.ts', decl: 'WEAPON_WHERE', shape: 'properties', keep: weapons },
  { file: 'src/data/relics.ts', decl: 'RELICS', shape: 'properties', keep: () => false },
  { file: 'src/data/relics.ts', decl: 'TEMPERS', shape: 'properties', keep: weapons },
  { file: 'src/data/achievements.ts', decl: 'ACHIEVEMENTS', shape: 'properties', keep: achievements },
  // the endings, which the demo does not reach
  { file: 'src/data/endings.ts', decl: 'ENDINGS', shape: 'properties', keep: () => false },
  { file: 'src/data/endingNarration.ts', decl: 'ENDING_NARRATION', shape: 'properties', keep: () => false },
  { file: 'src/data/cutscenesEndings.ts', decl: 'NARRATION_AT', shape: 'properties', keep: () => false },
  { file: 'src/data/cutscenesEndings.ts', decl: 'ENDING_SCENES', shape: 'properties', keep: () => false },
  // the voices: each speaker the demo has a recording of
  { file: 'src/data/speechCast.ts', decl: 'CAST', shape: 'properties', keep: voices },
  // the registries and tables of horrors and people the demo does not keep
  { file: 'src/render/npcFigures.ts', decl: 'WHO', shape: 'properties', keep: seen },
  { file: 'src/data/npcLooks.ts', decl: 'NPC_LOOKS', shape: 'properties', keep: seen },
  { file: 'src/systems/seaBosses.ts', decl: 'PARTNER', shape: 'properties', keep: bosses },
  { file: 'src/render/beastStage.ts', decl: 'IN_WATER', shape: 'elements', by: 'self', keep: entities }, // (who rears out of the water on its page of the journal)
  { file: 'src/data/playTuning.ts', decl: 'SEALS', path: ['after'], shape: 'properties', keep: bosses },
  { file: 'src/data/endings.ts', decl: 'ENDING_IDS', shape: 'elements', by: 'self', keep: () => false }, // (the endings are the rest of the game's)
  { file: 'src/render/sprites/reviewedMerge.ts', decl: 'ALLIED_ART_KEYS', shape: 'elements', by: 'self', keep: entities }, // (the allies the demo keeps: its art)
  { file: 'src/data/gore.ts', decl: 'GORE', shape: 'properties', keep: entities }, // (each creature's break and blood, round 113)
  byEntity('src/data/foeLoot.ts', 'LOOT_OF'), // (whose purse each ordinary foe has, 2026-12-28)
  byEntity('src/data/gore.ts', 'CREEPS'), // (what is cut from it draws itself back, 2026-12-22)
  byEntity('src/data/impact.ts', 'MATTERS'), // (what each is made of, to the ear and to the hand that strikes it, 2026-12-28)
  byEntity('src/data/bossDeathsWaking.ts', 'WAKING_DEATHS'), // (each horror's own death, 2026-11-23)
  byEntity('src/data/bossDeathsDeep.ts', 'DEEP_DEATHS'),
  { file: 'src/data/hallLore.ts', decl: 'EARTH_LORE', shape: 'properties', keep: halls }, // (a boss hall's lore, by its first boss: round 108)
  { file: 'src/data/hallLoreLairs.ts', decl: 'LAIR_LORE', shape: 'properties', keep: halls },
];

export const rest: readonly string[] = [];
