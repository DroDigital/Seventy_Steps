/**
 * The keep tests the rules share (docs/DEMO_BUILD.md): an entry stays when its id is one the demo keeps (`KEEP`, src/data/demoContent.ts).
 * A variant key (`deep_one#eldritch`) keeps with its id. Each test names the kind of id it asks of, so a rule reads as what it cuts.
 */

import { OWNER } from '../../../src/data/bossMoves.ts';
import { KEEP } from '../../../src/data/demoContent.ts';
import { FAUNA, SKY_VISITORS } from '../../../src/data/fauna.ts';
import { HERDS } from '../../../src/data/herds.ts';
import { FALSE_CITY, SKYLINES } from '../../../src/data/skylines.ts';
import { ANY_SIGHTS, REALM_SIGHTS, SIGHT_BODY, type SightId } from '../../../src/data/seaSights.ts';
import { LANTERN_OIL_IDS } from '../../../src/data/lanternOils.ts';
import { ROUNDS } from '../../../src/data/rounds.ts';
import { STANDS } from '../../../src/data/stands.ts';
import { groundsOf } from '../../../src/render/groundFaces.ts';

type Kind = keyof typeof KEEP;

/** Keeps an entry whose id (or variant key's id) the demo keeps of `kind`. */
export const kept = (kind: Kind): ((id: string) => boolean) => {
  const set = new Set<string>(KEEP[kind]);
  return (id) => set.has(id) || set.has(id.split('#')[0]!);
};

/** Whether a blow is one the demo's creatures strike: their own, or the library's, which is nobody's (for a table keyed by blow and not by creature). */
export const strikes = (blow: string): boolean => OWNER[blow] === undefined || kept('entities')(OWNER[blow]!);

/** Whether the demo has the recordings of `who` (public/audio/foes/<who>): a creature it keeps, or one of the small lives (src/data/fauna.ts). */
export const hasVoice = (who: string): boolean => kept('entities')(who) || FIRST_LIVES.includes(who) || livesThere(who);

/** The small lives the game had before each realm had its own (src/data/fauna.ts): any realm's lamp has its moths, and no name among them tells of a place the demo has not. */
export const FIRST_LIVES: readonly string[] = ['crow', 'gull', 'whippoorwill', 'bat', 'rat', 'moth', 'cat', 'firefly'];

/** Whether a small life keeps about a realm of the demo's, or crosses its sky in flocks (2026-12-31): the others' bodies (data/lifeModels.ts) are cut, and their models not shipped. */
export const livesThere = (critter: string): boolean => KEEP.regions.some((r) => (FAUNA[r] ?? []).some((h) => h.critter === critter) || (SKY_VISITORS[r] ?? []).some((v) => v.flock === critter) || (HERDS[r] ?? []).some((h) => h.critter === critter) || (ROUNDS[r] ?? []).some((h) => h.critter === critter));

/**
 * Whether the demo has the recordings of the place `who` (public/audio/places/<who>): a dungeon it keeps, the hall or the arena of a horror it
 * keeps, or what several places share. A sound's id (`library/air`) is asked of by its place.
 */
export const hasPlaceSound = (who: string): boolean => {
  const place = who.split('/')[0]!;
  return place === 'shared' || kept('dungeons')(place) || kept('bosses')(place);
};

/** What is seen on the seas of the demo's realms, now and then (src/data/seaSights.ts). */
export const SIGHTS_KEPT: ReadonlySet<string> = new Set(KEEP.regions.flatMap((r) => Object.keys(REALM_SIGHTS[r] ?? ANY_SIGHTS)));

/** The bodies at the horizon and upon the sea (public/far/<id>.s7f) that the demo's realms show, and the city a failing mind sees. */
export const FAR_KEPT: ReadonlySet<string> = new Set([
  FALSE_CITY.id,
  ...KEEP.regions.flatMap((r) => (SKYLINES[r]?.bodies ?? []).map((b) => b.id)),
  ...[...SIGHTS_KEPT].flatMap((s) => SIGHT_BODY[s as SightId] ?? []),
]);

/** Every realm of the full game, by id (data/regions.ts; `tests/demoContent.test.ts` holds this list to the file). */
export const ALL_REALMS: readonly string[] = [
  'hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont', 'mountains', 'pnakotus', 'kn_yan', 'dreamlands', 'rlyeh', 'yuggoth', 'beyond',
  'cloud_summit', 'black_wood', 'pale_lattice', 'piping_dark', 'spheres', 'court_centre', 'slumber_stairs',
];

/**
 * For a table keyed by realm and also by other keys (a scene's `title` or `arena`): a realm the demo does not keep is cut, and any
 * other key stays.
 */
export const realmsOrOther = (): ((id: string) => boolean) => {
  const keptRealms = new Set<string>(KEEP.regions);
  const realms = new Set<string>(ALL_REALMS);
  return (id) => keptRealms.has(id) || !realms.has(id);
};

/**
 * Whether the demo has the recorded effect `id` (data/effectSets.ts, public/audio/made): not the ship's, the motor car's, the Sleeper's breath, a
 * swing of an arm it has not, or the drone of a realm it has not (2026-12-31).
 */
export const hasEffect = (id: string): boolean => {
  const [group, name] = id.split('/') as [string, string];
  if (group === 'drone') return realmsOrOther()(name);
  if (group === 'arms' && name.startsWith('swing_')) return weaponsOrOther()(name.slice(6));
  return group !== 'ship' && !/^(engine_|gears|tyre_|wash|sleeper|wheel_tyre)/.test(name);
};

/** Every weapon of the full game (data/weapons.ts; `tests/demoContent.test.ts` holds this list to the file). */
export const ALL_WEAPONS: readonly string[] = ['cane', 'axe', 'razor', 'cutlass', 'rapier'];

/** For a table keyed by weapon, and by a weapon's move (`axe.guard`) too: a weapon the demo does not keep is cut, any other key stays. */
export const weaponsOrOther = (): ((id: string) => boolean) => {
  const keptWeapons = new Set<string>(KEEP.weapons);
  const weapons = new Set<string>(ALL_WEAPONS);
  return (id) => {
    const w = id.split('.')[0]!;
    return keptWeapons.has(w) || !weapons.has(w);
  };
};

/** For a list of player parts: an arm of a weapon the demo does not keep (`arm_axe`) is cut; every other part stays. */
export const weaponPartsOrOther = (): ((id: string) => boolean) => {
  const keptWeapons = new Set<string>(KEEP.weapons);
  const weapons = new Set<string>(ALL_WEAPONS);
  return (id) => !(id.startsWith('arm_') && weapons.has(id.slice(4)) && !keptWeapons.has(id.slice(4)));
};

/** For the ways the investigator's right hand closes: about a weapon the demo does not keep (`grip:axe:0`, `palm:axe`) is cut; every other way stays. */
export const weaponGripsOrOther = (): ((id: string) => boolean) => {
  const keptWeapons = new Set<string>(KEEP.weapons);
  return (id) => !/^(grip|palm):/.test(id) || keptWeapons.has(id.split(':')[1]!);
};

/**
 * For a table that tells of the lantern's oils, and of other things too: every key that names an oil the demo does not keep is cut, wherever in it the
 * oil stands (a ware `<id>`, a line `lantern.<id>.note`, a sound `amb/lantern_<id>`), and any other key stays.
 */
export const oilsOrOther = (): ((key: string) => boolean) => {
  const cut = new Set<string>(LANTERN_OIL_IDS.filter((id) => !(KEEP.lanternOils as readonly string[]).includes(id)));
  return (key) => !key.split(/[./_]/).some((part) => cut.has(part));
};

/** Every realm of the full game that the demo does not keep is cut from a list of realms; a list's other words stay. */
export const realmsNotKept = (): ((id: string) => boolean) => {
  const keptRealms = new Set<string>(KEEP.regions);
  const realms = new Set<string>(ALL_REALMS);
  return (id) => keptRealms.has(id) || !realms.has(id);
};

/** The demo's land, by what it is called in the tables of it: its realms, and the bare land past them (data/regions.ts EDGE, FAR). */
export const DEMO_LANDS: readonly string[] = [...KEEP.regions, 'd_edge', 'i_edge', 'p_edge', 'v_edge', 'full_game'];

/** The photographed grounds of the demo (data/groundScans.ts, public/ground; 2026-12-31): what its own land wears, and no other realm's. */
export const groundKept = (): ((kind: string) => boolean) => {
  const worn = new Set<string>(DEMO_LANDS.flatMap(groundsOf));
  return (kind) => worn.has(kind);
};

/** What was sculpted for its plantings (data/stands.ts, public/wonders; 2027-01-01): what was made for a realm it keeps. */
export const standKept = (id: string): boolean => kept('regions')(STANDS[id as keyof typeof STANDS]?.realm ?? '');
