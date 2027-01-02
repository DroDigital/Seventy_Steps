/**
 * The demo's pruning of the world (docs/DEMO_BUILD.md): the realms' tables (sites, dungeons, points of interest, the land's layouts and
 * looks, the realms' sounds and weather), keyed by what each realm or place is. See rules/index.ts.
 */

import { KEEP } from '../../../src/data/demoContent.ts';
import type { PruneRule } from '../prune.ts';
import { DEMO_LANDS, FAR_KEPT, SIGHTS_KEPT, groundKept, hasPlaceSound, kept, livesThere, realmsOrOther, standKept, FIRST_LIVES } from './keep.ts';

const regions = kept('regions');
const dungeons = kept('dungeons');

export const rules: readonly PruneRule[] = [
  // the realms: the land's own tables, keyed by region (a realm the demo does not keep has no entry in the demo)
  { file: 'src/data/regions.ts', decl: 'ALL', shape: 'elements', by: 'id', keep: regions }, // (the edge stubs stand after it, in the demo's list: data/regions.ts)
  { file: 'src/data/samples.ts', decl: 'AMBIENCE', shape: 'properties', keep: realmsOrOther() }, // (a scene's own keys, title and arena, stay)
  { file: 'src/data/voices.ts', decl: 'DRONES', shape: 'properties', keep: realmsOrOther() },
  { file: 'src/data/scripts.ts', decl: 'REALM_SCRIPTS', shape: 'properties', keep: regions, mustRemove: false }, // (2026-12-14: the scripts the stones are cut in)
  { file: 'src/data/realmMusic.ts', decl: 'BY_REGION', shape: 'properties', keep: regions },
  { file: 'src/data/realmMusic.ts', decl: 'REALM_TRACKS', shape: 'properties', keep: kept('realmTracks') }, // (the titles and realms of the tracks: the demo's two only)
  { file: 'src/data/playTuning.ts', decl: 'SKY', path: ['regions'], shape: 'properties', keep: regions },
  { file: 'src/data/lifeTuning.ts', decl: 'WEATHER', path: ['regions'], shape: 'properties', keep: regions },
  { file: 'src/data/dreadPicture.ts', decl: 'EYES', path: ['regions'], shape: 'properties', keep: regions },
  { file: 'src/data/sites.ts', decl: 'SITES', shape: 'properties', keep: regions },
  { file: 'src/data/documents.ts', decl: 'NOTE_SITES', shape: 'properties', keep: regions },
  { file: 'src/data/regionFeatures.ts', decl: 'REGION_LAYOUTS', shape: 'properties', keep: regions },
  { file: 'src/data/townPlans.ts', decl: 'TOWN_PLANS', shape: 'properties', keep: regions }, // (2026-11-28: the towns' plans, by realm; a plan's own constant is unused once its realm is cut, and falls out of the bundle)
  { file: 'src/data/townPlansDream.ts', decl: 'DREAM_PLANS', shape: 'properties', keep: regions },
  { file: 'src/data/looks.ts', decl: 'LOOKS', shape: 'properties', keep: regions },
  { file: 'src/data/fogs.ts', decl: 'FOGS', shape: 'properties', keep: regions },
  { file: 'src/data/fogBanks.ts', decl: 'BANKS', shape: 'properties', keep: regions }, // (2026-12-15: the mist's formations, by realm)
  { file: 'src/data/airFields.ts', decl: 'AIR_FIELDS', shape: 'properties', keep: regions },
  { file: 'src/data/skylines.ts', decl: 'SKYLINES', shape: 'properties', keep: regions },
  { file: 'src/data/skyAir.ts', decl: 'STAR_FACES', shape: 'properties', keep: regions },
  { file: 'src/data/farLooks.ts', decl: 'REALM_MATTERS', shape: 'properties', keep: regions, mustRemove: false }, // (2026-12-31: what its far land is made of, and the mist about its feet)
  { file: 'src/data/farLooks.ts', decl: 'REALM_MIST', shape: 'properties', keep: regions, mustRemove: false },
  { file: 'src/data/farMotion.ts', decl: 'FAR_MOTION', shape: 'properties', keep: (id) => FAR_KEPT.has(id) },
  { file: 'src/data/seaSights.ts', decl: 'REALM_SIGHTS', shape: 'properties', keep: regions },
  { file: 'src/data/seaSights.ts', decl: 'SIGHTS', shape: 'properties', keep: (id) => SIGHTS_KEPT.has(id) }, // (2027-01-01: what no sea of the demo's shows: its sounds, its body, and what makes it)
  { file: 'src/data/seaSights.ts', decl: 'SIGHT_BODY', shape: 'properties', keep: (id) => SIGHTS_KEPT.has(id) },
  { file: 'src/render/seaSights.ts', decl: 'MAKERS', shape: 'properties', keep: (id) => SIGHTS_KEPT.has(id) },
  { file: 'src/data/seaSights.ts', decl: 'SEA_LIGHTS', shape: 'properties', keep: regions, mustRemove: false },
  { file: 'src/data/hours.ts', decl: 'HOUR_COLOURS', shape: 'properties', keep: regions },
  { file: 'src/data/regionPress.ts', decl: 'REGION_PRESS', shape: 'properties', keep: regions },
  { file: 'src/data/openGround.ts', decl: 'OPEN_GROUND', shape: 'properties', keep: regions }, // (2026-12-29: how each realm's open ground is peopled, and who keeps to what of it)
  { file: 'src/data/habitats.ts', decl: 'HABITATS', shape: 'properties', keep: kept('entities') },
  { file: 'src/data/ngPlusTuning.ts', decl: 'REGION_JOURNEYS', shape: 'properties', keep: regions },
  { file: 'src/data/placeNames.ts', decl: 'LEXICONS', shape: 'properties', keep: regions },
  { file: 'src/data/placeNames.ts', decl: 'TOLD', shape: 'properties', keep: regions },
  { file: 'src/data/fauna.ts', decl: 'FAUNA', shape: 'properties', keep: regions },
  { file: 'src/data/fauna.ts', decl: 'SKY_VISITORS', shape: 'properties', keep: regions },
  { file: 'src/data/herds.ts', decl: 'HERDS', shape: 'properties', keep: regions },
  { file: 'src/data/rounds.ts', decl: 'ROUNDS', shape: 'properties', keep: regions, mustRemove: false }, // (so far the demo's own realm alone has one that goes a round)
  { file: 'src/data/fauna.ts', decl: 'CRITTERS', shape: 'properties', keep: (k: string): boolean => livesThere(k) || FIRST_LIVES.includes(k) },
  { file: 'src/data/lifeModels.ts', decl: 'LIFE_MODELS', shape: 'properties', keep: livesThere },
  { file: 'src/data/placeSounds.ts', decl: 'PLACE_VOICES', shape: 'properties', keep: regions },
  { file: 'src/data/weatherSkins.ts', decl: 'SKINS', shape: 'properties', keep: regions },
  { file: 'src/data/weatherSkins.ts', decl: 'STREAKS', shape: 'properties', keep: regions },
  { file: 'src/data/coats.ts', decl: 'COATS', shape: 'properties', keep: regions },
  { file: 'src/data/fxTuning.ts', decl: 'MATERIAL', path: ['roads'], shape: 'properties', keep: regions }, // (2026-12-12: each realm's road wear and standing damp)
  { file: 'src/data/fxTuning.ts', decl: 'MATERIAL', path: ['soak'], shape: 'properties', keep: regions },
  { file: 'src/data/fxTuning.ts', decl: 'MATERIAL', path: ['cart', 'realms'], shape: 'elements', by: 'self', keep: regions }, // (2027-01-01: whose roads are of earth)
  { file: 'src/data/coldBreath.ts', decl: 'COLD', shape: 'properties', keep: regions },
  { file: 'src/data/bodyTuning.ts', decl: 'COLD', shape: 'properties', keep: regions },
  { file: 'src/data/cosmos.ts', decl: 'COSMOS', shape: 'properties', keep: regions },
  { file: 'src/data/coverKinds.ts', decl: 'REGION_COVER', shape: 'properties', keep: regions },
  { file: 'src/data/underfoot.ts', decl: 'UNDERFOOT', shape: 'properties', keep: (id) => DEMO_LANDS.includes(id) }, // (2027-01-02: and what it is to a foot)
  { file: 'src/data/underfoot.ts', decl: 'HOLDS', shape: 'properties', keep: (id) => DEMO_LANDS.includes(id) }, // (and how much of the rain stands on it)
  { file: 'src/render/groundFaces.ts', decl: 'LANDS', shape: 'properties', keep: (id) => DEMO_LANDS.includes(id) }, // (2026-12-23: the ground each realm's open land wears)
  // (2026-12-31: the photographed grounds themselves: what is not in these is neither read by the demo nor shipped with it, tools/demo/assets.ts)
  { file: 'src/data/groundScans.ts', decl: 'DEFS', shape: 'properties', keep: groundKept() },
  { file: 'src/data/groundScans.ts', decl: 'LAID_SCANS', shape: 'elements', by: 'self', keep: groundKept() },
  { file: 'src/data/groundScans.ts', decl: 'COMBED', shape: 'elements', by: 'self', keep: groundKept() },
  { file: 'src/data/stands.ts', decl: 'STANDS', shape: 'properties', keep: standKept },
  { file: 'src/data/wondersDeep.ts', decl: 'INK', path: ['regions'], shape: 'elements', by: 'self', keep: regions }, // (where a failing mind sees the inky things)
  { file: 'src/data/skies.ts', decl: 'SKIES', shape: 'properties', keep: regions }, // (2026-12-31: each realm's sky; what lives in its land is cut where it is made, src/render/wonders/index.ts)
  { file: 'src/render/localStone.ts', decl: 'REALM', shape: 'properties', keep: regions }, // (2026-12-23: what each realm's stone is, and each horror's place's)
  { file: 'src/render/localStone.ts', decl: 'PLACE', shape: 'properties', keep: kept('bosses') },
  { file: 'src/data/coasts.ts', decl: 'COASTS', shape: 'properties', keep: regions }, // (2026-12-22: the land's edge in the way of each realm)
  { file: 'src/data/acoustics.ts', decl: 'REGION_SPACE', shape: 'properties', keep: regions },
  { file: 'src/data/ambienceRoles.ts', decl: 'BED_ROLE', shape: 'properties', keep: regions },
  { file: 'src/data/horizonLife.ts', decl: 'LAMPS', shape: 'elements', by: { prop: 'region' }, keep: regions },
  { file: 'src/data/wanderers.ts', decl: 'WANDERINGS', shape: 'elements', by: 'id', keep: kept('wanderings') },
  { file: 'src/data/deathLines.ts', decl: 'FRAGMENTS', shape: 'properties', keep: regions },
  { file: 'src/data/kits.ts', decl: 'DUNGEON_KITS', shape: 'properties', keep: dungeons },
  { file: 'src/data/dungeonsWaking.ts', decl: 'WAKING_DUNGEONS', shape: 'elements', by: 'id', keep: dungeons }, // (round 127: the legacy dungeons in two tables of their own)
  { file: 'src/data/dungeonsDeep.ts', decl: 'DEEP_DUNGEONS', shape: 'elements', by: 'id', keep: dungeons },
  { file: 'src/data/dungeonsFar.ts', decl: 'FAR_DUNGEONS', shape: 'elements', by: 'id', keep: dungeons },
  { file: 'src/data/lairs.ts', decl: 'LAIRS', shape: 'elements', by: 'id', keep: dungeons },
  { file: 'src/data/roomSets.ts', decl: 'ROOM_SETS', shape: 'properties', keep: (k) => KEEP.roomSets.includes(k as never) },
  // (2026-12-13: the LairsB lore pass's single rooms and their air, keyed 'dungeon/room')
  ...([['src/render/lore/roomsRedHook.ts', 'RED_HOOK'], ['src/render/lore/roomsOldMan.ts', 'OLD_MAN'], ['src/render/lore/roomsWhateley.ts', 'WHATELEY'],
    ['src/render/lore/roomsWaite.ts', 'WAITE'], ['src/render/lore/roomsHypnos.ts', 'HYPNOS'], ['src/render/lore/roomsZann.ts', 'ZANN'], ['src/data/lore/airLairsB.ts', 'AIR']] as const)
    .map(([file, decl]): PruneRule => ({ file, decl, shape: 'properties', keep: (k) => dungeons(k.split('/')[0]!) })),
  { file: 'src/data/poisWaking.ts', decl: 'POIS_WAKING', shape: 'elements', by: 'id', keep: kept('pois') },
  { file: 'src/data/pois.ts', decl: 'POIS', shape: 'elements', by: 'id', keep: kept('pois'), mustRemove: false }, // (its four tables are spread in: their own rules cut them)
  { file: 'src/data/poisBeyond.ts', decl: 'POIS_BEYOND', shape: 'elements', by: 'id', keep: kept('pois') },
  { file: 'src/data/poisDream.ts', decl: 'POIS_DREAM', shape: 'elements', by: 'id', keep: kept('pois') },
  { file: 'src/data/poisOuter.ts', decl: 'POIS_OUTER', shape: 'elements', by: 'id', keep: kept('pois') },
  { file: 'src/data/keepsakes.ts', decl: 'KEEPSAKES', shape: 'properties', keep: kept('keepsakes') }, // (each lies at a point of interest: the demo's secrets hold one)
  { file: 'src/data/monumentsWaking.ts', decl: 'MONUMENTS_WAKING', shape: 'elements', by: 'id', keep: kept('pois') }, // the monuments (docs/MONUMENTS.md): secrets with ground of their own
  { file: 'src/data/monumentsDeep.ts', decl: 'MONUMENTS_DEEP', shape: 'elements', by: 'id', keep: kept('pois') },
  { file: 'src/data/monumentsDream.ts', decl: 'MONUMENTS_DREAM', shape: 'elements', by: 'id', keep: kept('pois') },
  { file: 'src/world/scenes/index.ts', decl: 'SCENES', shape: 'properties', keep: kept('pois') }, // the secrets' scenes (docs/POI_SCENES.md), each with what it stands
  { file: 'src/world/monumentDress.ts', decl: 'REALMS', shape: 'properties', keep: regions }, // (what each realm lays about its monuments)
  { file: 'src/world/monuments/index.ts', decl: 'BLUEPRINTS', shape: 'properties', keep: kept('monumentForms') }, // (a blueprint nothing names is dropped whole, and the models it stands with it)
  { file: 'src/data/gateStyles.ts', decl: 'GATE_STYLES', shape: 'properties', keep: kept('arenas') },
  { file: 'src/data/gateFrames.ts', decl: 'GATE_FRAME', shape: 'properties', keep: kept('gates') },
  { file: 'src/data/documentsHouses.ts', decl: 'HOUSE_DOCUMENTS', shape: 'properties', keep: kept('documents') },
  { file: 'src/data/documentsOuter.ts', decl: 'OUTER_DOCUMENTS', shape: 'properties', keep: kept('documents') },
  { file: 'src/data/documentsBeyond.ts', decl: 'BEYOND_DOCUMENTS', shape: 'properties', keep: kept('documents') },
  { file: 'src/data/documents.ts', decl: 'DOCUMENTS', shape: 'properties', keep: kept('documents') },
  { file: 'src/data/quests.ts', decl: 'HAND', shape: 'properties', keep: kept('quests') }, // (the discoveries' quests come from their own tables, cut above)
  { file: 'src/data/questsShutIns.ts', decl: 'SHUT_IN_QUESTS', shape: 'properties', keep: kept('quests') }, // (2026-12-27: the favours of those shut in, cut as the people who ask them are: rules/creatures.ts)
  { file: 'src/data/errands.ts', decl: 'ERRANDS', shape: 'properties', keep: kept('errands') }, // (and the things they send one to fetch)
  { file: 'src/data/fogThemes.ts', decl: 'BY_REGION', shape: 'properties', keep: regions },
  { file: 'src/data/kits.ts', decl: 'KITS', shape: 'properties', keep: kept('kits') },
  { file: 'src/data/acoustics.ts', decl: 'KIT_SPACE', shape: 'properties', keep: kept('kits') },
  { file: 'src/data/dungeonAmbience.ts', decl: 'KIT_AMBIENCE', shape: 'properties', keep: kept('kits') }, // (round 124: each roofed kit's own sound)
  { file: 'src/data/nicheThings.ts', decl: 'NICHE_STOCK', shape: 'properties', keep: kept('kits') }, // (2026-12-12: what each kit's cut niches hold)
  { file: 'src/data/nicheThings.ts', decl: 'NICHED_ROOMS', shape: 'properties', keep: dungeons }, // (and the rooms niched by their tale)
  { file: 'src/data/dungeonAmbience.ts', decl: 'DUNGEON_ACCENTS', shape: 'properties', keep: dungeons }, // (and what a dungeon's tale adds to it)
  // (2026-12-28, docs/PLACE_SOUND.md: what each dungeon, hall and arena sounds of, its recordings' measures, and how it gives a sound back)
  { file: 'src/data/places/lairs.ts', decl: 'LAIRS', shape: 'properties', keep: dungeons },
  { file: 'src/data/places/lairs.ts', decl: 'LAIR_HALLS', shape: 'properties', keep: kept('bosses') },
  { file: 'src/data/places/waking.ts', decl: 'WAKING', shape: 'properties', keep: dungeons },
  { file: 'src/data/places/waking.ts', decl: 'WAKING_HALLS', shape: 'properties', keep: kept('bosses') },
  { file: 'src/data/places/deep.ts', decl: 'DEEP', shape: 'properties', keep: dungeons },
  { file: 'src/data/places/deep.ts', decl: 'DEEP_HALLS', shape: 'properties', keep: kept('bosses') },
  { file: 'src/data/places/arenas.ts', decl: 'ARENAS', shape: 'properties', keep: kept('bosses') },
  { file: 'src/data/placeSets.ts', decl: 'PLACE_SETS', shape: 'properties', keep: hasPlaceSound },
  { file: 'src/data/hallVoices.ts', decl: 'HALL_VOICES', shape: 'properties', keep: kept('bosses') },
  { file: 'src/data/hallVoices.ts', decl: 'DUNGEON_VOICES', shape: 'properties', keep: dungeons },
  { file: 'src/data/doors.ts', decl: 'DOOR_LOOKS', shape: 'properties', keep: kept('kits') },
  // the realms' lists and tables the demo does not keep: a realm's own entry, or a realm named in a list
  { file: 'src/data/ambienceHours.ts', decl: 'STILL_HOWL', path: ['realms'], shape: 'elements', by: 'self', keep: regions },
  { file: 'src/data/lifeTuning.ts', decl: 'LIGHTNING', path: ['every'], shape: 'properties', keep: regions },
  { file: 'src/data/playTuning.ts', decl: 'SEALS', path: ['exempt'], shape: 'elements', by: 'self', keep: regions },
  { file: 'src/data/playTuning.ts', decl: 'SEALS', shape: 'properties', keep: (k) => k !== 'kadath' }, // (the seals of Kadath's door: the demo has no such door)
  { file: 'src/world/planFill.ts', decl: 'WAKING', shape: 'elements', by: 'self', keep: regions },
  { file: 'src/data/regionEpigraphs.ts', decl: 'EPIGRAPH_REGIONS', shape: 'elements', by: 'self', keep: regions },
  { file: 'src/data/regions.ts', decl: 'OUTER_DARK', shape: 'elements', by: 'self', keep: regions },
  { file: 'src/data/regions.ts', decl: 'LANDLESS', shape: 'elements', by: 'self', keep: regions }, // (round 123: the Stairs of Slumber's realm)
  { file: 'src/data/wanderers.ts', decl: 'WANDERINGS', shape: 'elements', by: 'id', nested: 'regions', keep: regions, mustRemove: false },
  { file: 'src/data/regionPress.ts', decl: 'VERMIN_PRESS', shape: 'elements', by: 'self', keep: kept('entities') },
  { file: 'src/render/dungeonFurniture.ts', decl: 'ITEMS', shape: 'properties', keep: kept('kits') },
  // the looks of each realm's houses and props, and of each dungeon's pillars and walls (rounds 108 and 111): keyed by the realm or the dungeon
  { file: 'src/data/houseLooks.ts', decl: 'HOUSE_LOOKS', shape: 'properties', keep: regions },
  { file: 'src/data/propLooks.ts', decl: 'PROP_LOOKS', shape: 'properties', keep: regions },
  { file: 'src/data/foliage.ts', decl: 'CLIMATES', shape: 'properties', keep: regions }, // (round 116: how thick each realm grows)
  { file: 'src/data/dungeonLooks.ts', decl: 'DUNGEON_LOOKS', shape: 'properties', keep: dungeons },
  { file: 'src/data/breakableStock.ts', decl: 'BREAK_STOCK', shape: 'properties', keep: dungeons }, // (2026-12-28: what is stacked at each dungeon's walls and breaks)
  { file: 'src/data/dungeonTraps.ts', decl: 'DUNGEON_TRAPS', shape: 'properties', keep: dungeons }, // (2026-11-27: each dungeon's traps and the shape of its pits)
  { file: 'src/data/dungeonLooks.ts', decl: 'KIT_PILLARS', shape: 'properties', keep: kept('kits') },
  { file: 'src/data/dungeonLooks.ts', decl: 'KIT_LOOKS', shape: 'properties', keep: kept('kits') }, // (round 122: the Stairs of Slumber's kits' own looks)
  { file: 'src/data/relief.ts', decl: 'RELIEF', shape: 'properties', keep: regions }, // (2026-11-29: each realm's hills, the dungeons' outsides)
  { file: 'src/data/dungeonSkins.ts', decl: 'DUNGEON_SKINS', shape: 'properties', keep: dungeons },
  { file: 'src/data/dungeonGreebles.ts', decl: 'DUNGEON_GREEBLES', shape: 'properties', keep: dungeons }, // (2026-12-14: what lies at each dungeon's walls)
  { file: 'src/data/dungeonShells.ts', decl: 'DUNGEON_HOUSES', shape: 'properties', keep: dungeons },
  { file: 'src/data/dungeonShells.ts', decl: 'BARROWS', shape: 'properties', keep: dungeons },
  { file: 'src/data/dungeonShells.ts', decl: 'KIT_HOUSES', shape: 'properties', keep: kept('kits') },
  // (2026-12-13, package LairsA: the Shunned House's own rooms and air, keyed 'dungeon' or 'dungeon/room')
  { file: 'src/render/lore/lairsAShunned.ts', decl: 'ROOMS', shape: 'properties', keep: (k) => dungeons(k.split('/')[0]!) },
  { file: 'src/data/lore/airLairsA.ts', decl: 'AIR', shape: 'properties', keep: (k) => dungeons(k.split('/')[0]!) },
];

export const rest: readonly string[] = [];
