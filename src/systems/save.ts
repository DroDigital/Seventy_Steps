/**
 * Save and load (spec §3D): the investigator's progress as localStorage JSON — where they stand,
 * the Elder Sign they rest at and those found, bosses slain or called, tomes read, the ending chosen, Echoes carried and dropped,
 * health, levels, arms (and the star-stones set into them), the mind (sanity, insight, upgrades, horrors beheld), Laudanum, the ground seen, the
 * quests and the people met, and the wounds of foes still standing. Parsing checks every
 * field, so a damaged or foreign save is ignored. Three slots (round 12), one in use, and beside each
 * the night before its ending, once there was one (2026-12-29). Pure: the storage is handed in.
 */

import { distXZ } from '../core/geom';
import type { Place } from '../data/arena';
import { ENDING_IDS } from '../data/endings';
import { NIGHT_KEPT } from '../data/outsideKeys';
import { QUESTS } from '../data/quests';
import { shardsOpened } from '../data/pois';
import { isSalt, SALT_CARRY, SALT_IDS } from '../data/salts';
import { WARES } from '../data/wares';
import { START_SIGN } from '../data/sites';
import { FREE_MOUNT, isMount, type MountId } from '../data/mounts';
import { DEFAULT_DIFFICULTY, GUN, isDifficulty, LEVELS, MARKER, NEW_GAME_PLUS, REAGENT, REINFORCE, UPGRADES, WORLD, type LevelId, type UpgradeId } from '../data/tuning';
import { realmAt } from '../world/worldMap';
import { dungeonRoomAt } from '../world/terrain';
import { signPlace, teleport } from './checkpoints';
import { beginPeace } from './peace';
import { footingSafe } from './falls';
import { breaksKept, parseBreaks, restoreBreaks, type KeptBreaks } from './breakables';
import { lootKept, restoreLoot, type KeptLoot } from './foeLoot';
import { openAround } from './passages';
import type { Game } from './components';
import { packExplored, unpackExplored } from './exploration';
import { woundsNow } from './overworld';
import type { Tally } from './tally';
import { boxesAsLeft, changeInsight } from './insight';
import { applyLevels, laudanumMax, LEVEL_IDS, savedHealth } from './levels';
import { equip, stonesOfSlain } from './arms';
import { isWeapon, WEAPON_IDS, type WeaponId } from '../data/weapons';
import { pocketHolds } from './gun';
import { oilCarry } from './keepsakes';
import { roadsFrom, type RoadsKept } from './roadsKept';
import { stirringFrom, type Stirring } from './stirClock';
import { influenceFrom, keptInfluence, type KeptInfluence } from './influenceState';
import { lanternFrom, lanternKept, type KeptLantern } from './lanternOil';
import { canTrack } from './quests';
import { settleRelics } from './relics';
import { setSanity } from './sanity';
import { spawnDrop } from './spawn';
import { carryForward, GAME_VERSION, newerSave, SAVE_VERSION } from './saveVersion';
import { JOURNEY_BALANCE_VERSION } from '../data/ngPlusTuning';
import { balanceBackupKey, keepBalanceBackup } from './balanceMigration';
import { NG_ATLAS_KEPT, restoreLegacyNgAtlas } from './cycles';

export const SAVE_KEY = 'lovecraft-souls-like/save';
const VERSION = SAVE_VERSION; // 2: the world doubled in size (playtest round 1), so a version 1 position means nothing now; 3: the Witch House's stages; older and newer: saveVersion.ts

export interface SaveData {
  version: typeof VERSION;
  made?: string; // the game's version that wrote it (round 47)
  balance?: number; // journey tuning revision, independent of the structural save version
  at: Place;
  sign: string;
  discovered: string[];
  slain: string[];
  read: string[];
  echoes: number;
  drop: { x: number; y: number; z: number; amount: number } | null;
  loot?: KeptLoot[]; // the star-stones and shards the foes have left that are not yet taken (2026-12-28; none in an older save)
  hp: number;
  sanity: number;
  insight: number;
  upgrades: Partial<Record<UpgradeId | 'vigour' | 'endurance', number>>; // before levels, Vigour and Endurance were bought with insight
  levels?: Record<LevelId, number>; // bought with Echoes (playtest round 4)
  arms?: string[]; // the weapons owned...
  weapon?: string; // ...and the one in hand
  stones?: number; // star-stones carried (round 12; an older save is paid for the bosses it slew)...
  shards?: number; // shards of the Shining Trapezohedron carried (2026-11-29; none in an older save)
  reinforced?: Record<string, number>; // ...and each weapon's reinforcement
  seen: string[];
  laudanum: number;
  reagent?: number; // West's Reagent: doses left and the most it holds
  reagentMax?: number;
  oil?: number; // flasks of lamp oil (round 12)
  salts?: Record<string, number>; // papers of the salts that colour it, and the one chosen (2026-12-23)
  salt?: string;
  lantern?: KeptLantern; // what burns in the lantern, for how many steps more, and the flasks for it (2026-12-28; none in an older save: plain oil)
  ammo?: number; // the revolver's cylinder, the spare rounds and its levels (round 22)
  rounds?: number;
  silver?: number; // the spare silver rounds, and whether the cylinder holds silver (2026-12-27)
  silvered?: boolean;
  gun?: number;
  cycle?: number; // the journey through the dream (NG+; round 12)
  mount?: MountId; // preferred appearance only: active mounts and verified DLC ownership are never saved
  difficulty?: string; // chosen when the dream began (round 38; none: the default)
  named?: number; // times Hastur's name has appeared
  called?: string[]; // bosses called into the world
  watched?: string[]; // horrors whose arrival has been shown (round 20)
  candles?: string[]; // the candles lit before the horrors' fog (round 45)
  ending?: string; // the ending chosen
  explored?: Record<string, string>; // the ground seen, as base64 bits by region (exploration.ts)
  quests?: Record<string, number>; // each quest begun: its stage (quests.ts)
  hunted?: Record<string, number>; // how many have fallen of those a quest's open hunt asks (2026-12-27)
  tracked?: string; // the side quest followed on the minimap and the map
  stirring?: Stirring; // when what is in his sleeve stirs again (limbs.ts; 2027-01-02)
  roads?: RoadsKept; // the dose in his coat, and who fetched him home (roadsKept.ts; 2027-01-02)
  influence?: KeptInfluence; // what the thing in the sky has left in his mind (influenceState.ts; 2027-01-02)
  marker?: { x: number; z: number }; // the place marked on the map (round 60; an older save's one, read as the first of `markers`)
  markers?: { x: number; z: number }[]; // the places marked on the map (round 68)
  met?: string[]; // the people talked with
  places?: string[]; // the named places found (round 18)
  told?: string[]; // what has been told or shown once (round 26)
  breaks?: KeptBreaks; // what has been broken in this journey, and what is started (2026-12-28; none in an older save: all stands whole)
  sold?: Record<string, number>; // wares bought, by ware (round 12)
  tally?: Record<string, number>; // the run's numbers (round 12)
  wounds?: Record<string, number>; // wounded foes by spawn id: their health fractions (a reload does not heal them)
}

/** The part of the Web Storage API a save needs (localStorage, or a stand-in in tests). */
export interface SaveStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): boolean | void; // false: the store says the write failed (the shell's files); void: written, or it threw
  removeItem(key: string): boolean | void; // false: the store says the removal failed (the shell's files); void: removed, or it threw
}

const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

export function snapshot(g: Game): SaveData {
  const ow = g.overworld!;
  const c = g.ecs.c;
  const tr = c.transform.get(g.player.id)!;
  const [drop] = g.ecs.query('drop');
  const kept = lootKept(g);
  return {
    version: VERSION,
    made: GAME_VERSION,
    balance: JOURNEY_BALANCE_VERSION,
    at: { x: tr.pos.x, z: tr.pos.z, yaw: tr.yaw },
    sign: ow.sign,
    discovered: [...ow.discovered],
    slain: [...ow.slain],
    read: [...ow.read],
    echoes: g.player.echoes,
    drop: drop === undefined ? null : { ...c.transform.get(drop)!.pos, amount: c.drop.get(drop)!.amount },
    ...(kept.length && { loot: kept }),
    ...(ow.breaks.broken.size + ow.breaks.started.size > 0 && { breaks: breaksKept(ow.breaks) }),
    hp: savedHealth(g), // (a share of their whole health: 2026-11-29)
    sanity: g.mind.sanity,
    insight: g.mind.insight,
    upgrades: { ...g.mind.upgrades },
    levels: { ...g.player.levels },
    arms: [...g.player.arms],
    weapon: g.player.weapon,
    stones: g.player.stones,
    shards: g.player.shards,
    reinforced: { ...g.player.reinforced },
    seen: [...g.mind.seen],
    laudanum: g.player.laudanum,
    reagent: g.player.reagent,
    reagentMax: g.player.reagentMax,
    oil: g.player.oil,
    salts: { ...g.player.salts },
    ...(g.player.salt && { salt: g.player.salt }),
    lantern: lanternKept(g),
    ammo: g.player.ammo,
    rounds: g.player.rounds,
    ...(g.player.silver > 0 && { silver: g.player.silver }),
    ...(g.player.silvered && { silvered: true }),
    gun: g.player.gun,
    cycle: g.player.cycle,
    difficulty: g.player.difficulty,
    mount: g.player.mount.selected,
    named: ow.named,
    called: [...ow.called],
    watched: [...ow.watched],
    candles: [...ow.candles],
    ...(ow.ending && { ending: ow.ending }),
    explored: packExplored(ow.explored),
    quests: Object.fromEntries(ow.quests),
    ...(ow.hunted.size && { hunted: Object.fromEntries(ow.hunted) }),
    ...(ow.tracked && { tracked: ow.tracked }),
    ...(ow.stirring && { stirring: { ...ow.stirring } }),
    ...(ow.roads && Object.keys(ow.roads).length > 0 && { roads: { ...ow.roads } }),
    ...(ow.influence && { influence: keptInfluence(ow.influence) }),
    ...(ow.markers.length && { markers: ow.markers.map((m) => ({ x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10 })) }),
    met: [...ow.met],
    places: [...ow.places],
    told: [...ow.told],
    sold: Object.fromEntries(ow.sold),
    tally: { ...ow.tally },
    wounds: Object.fromEntries(woundsNow(g)),
  };
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const has = (x: unknown, ...keys: string[]): x is Record<string, unknown> => typeof x === 'object' && x !== null && keys.every((k) => isNum((x as Record<string, unknown>)[k]));
const isPlain = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** The strings of a list (none where it is not a list, or where none of it is a string). */
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);
/** The numbered entries of a map, or undefined where it is not a map. */
const counts = (x: unknown): Record<string, number> | undefined => {
  if (!isPlain(x)) return undefined;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(x)) if (isNum(v)) out[k] = v;
  return out;
};

/**
 * A save from JSON, or null when it is missing, of another version, or has lost what a body cannot be rebuilt without: where it
 * stands and the five numbers it lives by. Every other field is mended where it does not read: a torn list or map keeps its good
 * entries, a torn field is left out. One bad field costs what that field held, and not the whole run (2026-12-08; it was all or nothing).
 */
export function parseSave(json: string | null): SaveData | null {
  if (!json) return null;
  let o: unknown;
  try {
    o = carryForward(JSON.parse(json));
  } catch {
    return null;
  }
  if (!has(o, 'version', 'echoes', 'hp', 'sanity', 'insight', 'laudanum') || o.version !== VERSION) return null;
  if (!has(o.at, 'x', 'z', 'yaw')) return null;
  const m: Record<string, unknown> = { ...o };
  const leave = (k: string): void => void delete m[k];
  // what a body is rebuilt from: a list that is not a list of strings reads as the strings it has, and none at all as none
  for (const k of ['discovered', 'slain', 'read', 'seen']) m[k] = strings(m[k]);
  m.upgrades = counts(m.upgrades) ?? {};
  for (const k of ['called', 'watched', 'candles', 'met', 'places', 'told', 'arms']) if (m[k] !== undefined) m[k] = strings(m[k]);
  for (const k of ['levels', 'quests', 'hunted', 'sold', 'tally', 'reinforced', 'wounds', 'salts']) {
    if (m[k] === undefined) continue;
    const kept = counts(m[k]);
    if (kept) m[k] = kept;
    else leave(k);
  }
  for (const k of ['named', 'ammo', 'rounds', 'silver', 'gun', 'cycle', 'oil', 'stones', 'shards', 'reagent', 'reagentMax']) if (m[k] !== undefined && !isNum(m[k])) leave(k);
  for (const k of ['sign', 'tracked', 'weapon', 'difficulty', 'made', 'salt']) if (m[k] !== undefined && typeof m[k] !== 'string') leave(k);
  if (m.silvered !== undefined && typeof m.silvered !== 'boolean') leave('silvered');
  if (m.balance !== undefined && (!isNum(m.balance) || m.balance < 0 || !Number.isInteger(m.balance))) leave('balance');
  if (m.ending !== undefined && !(ENDING_IDS as readonly unknown[]).includes(m.ending)) leave('ending');
  if (m.explored !== undefined) {
    // a torn region costs that region alone: the rest of the map seen is kept
    if (isPlain(m.explored)) m.explored = Object.fromEntries(Object.entries(m.explored).filter(([, v]) => typeof v === 'string'));
    else leave('explored');
  }
  if (m.drop !== undefined && m.drop !== null && !has(m.drop, 'x', 'y', 'z', 'amount')) m.drop = null;
  if (m.loot !== undefined) {
    if (Array.isArray(m.loot)) m.loot = m.loot.filter((l) => has(l, 'x', 'y', 'z') && typeof l.id === 'string');
    else leave('loot');
  }
  if (m.breaks !== undefined) m.breaks = parseBreaks(m.breaks);
  if (m.marker !== undefined && !has(m.marker, 'x', 'z')) leave('marker');
  if (m.markers !== undefined) {
    if (Array.isArray(m.markers)) m.markers = m.markers.filter((p) => has(p, 'x', 'z'));
    else leave('markers');
  }
  if (m.lantern !== undefined && !isPlain(m.lantern)) leave('lantern'); // (what is in it is mended as it is put back: lanternOil.ts)
  if (m.mount !== undefined && !isMount(m.mount)) leave('mount');
  return m as unknown as SaveData;
}

const clampInt = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, Math.round(x)));

/** A raised Insight threshold must not strand an older save inside a side branch, including rooms beyond its first door or bridge. */
function insightExitOpen(insight: number, at: Place): boolean {
  const here = dungeonRoomAt(at.x, at.z);
  if (!here) return true;
  for (let room = here.room.def; ; ) {
    if (room.hidden?.minInsight !== undefined && insight < room.hidden.minInsight) return false;
    if (!room.from) return true;
    const parent = here.layout.def.rooms.find((r) => r.id === room.from);
    if (!parent) return true;
    room = parent;
  }
}

/** The known sign nearest where a save stands, for a save whose own sign is gone from the game (a content change renamed or removed it): the respawn point stays near where they were, not back at the start (2026-12-08). */
function nearestKnownSign(s: SaveData): string | null {
  let best: string | null = null;
  let bestAt = Infinity;
  for (const id of s.discovered) {
    const place = signPlace(id);
    if (!place) continue;
    const d = distXZ(s.at, place.rest);
    if (d < bestAt) {
      bestAt = d;
      best = id;
    }
  }
  return best;
}

/** Puts a freshly built world game into the saved state. */
export function applySave(g: Game, s: SaveData): void {
  const ow = g.overworld!;
  const c = g.ecs.c;
  const m = g.mind;
  g.player.mount.selected = isMount(s.mount) ? s.mount : FREE_MOUNT;
  ow.sign = typeof s.sign === 'string' && signPlace(s.sign) ? s.sign : nearestKnownSign(s) ?? START_SIGN; // a sign the game no longer has, or none at all: the nearest one known
  ow.discovered = new Set([...s.discovered.filter((id) => signPlace(id)), ow.sign]);
  g.player.checkpoint = { ...signPlace(ow.sign)!.rest };
  ow.slain = new Set(s.slain);
  ow.read = new Set(s.read);
  ow.named = clampInt(s.named ?? 0, 0, 99);
  ow.called = new Set(s.called ?? []);
  ow.watched = new Set(s.watched ?? []);
  ow.candles = new Set(s.candles ?? []);
  ow.ending = s.ending ?? null;
  ow.explored = unpackExplored(s.explored);
  ow.quests = new Map(Object.entries(s.quests ?? {}).filter(([id]) => Object.hasOwn(QUESTS, id)).map(([id, n]) => [id, clampInt(n, -1, QUESTS[id].stages.length)]));
  ow.hunted = new Map(Object.entries(s.hunted ?? {}).filter(([id, n]) => ow.quests.has(id) && n > 0).map(([id, n]) => [id, Math.floor(n)]));
  ow.stirring = stirringFrom(s.stirring);
  ow.roads = roadsFrom(s.roads);
  ow.tracked = s.tracked && canTrack(g, s.tracked) ? s.tracked : null;
  ow.markers = [...(s.markers ?? (s.marker ? [s.marker] : []))].slice(0, MARKER.most).map((m) => ({ x: m.x, z: m.z }));
  ow.met = new Set(s.met ?? []);
  ow.places = new Set(s.places ?? []);
  ow.told = new Set(s.told ?? []);
  settleRelics(ow.told); // a save from before the slots: the first two relics found stay worn
  for (const k of Object.keys(ow.tally) as (keyof Tally)[]) ow.tally[k] = Math.max(0, Math.round(s.tally?.[k] ?? 0));
  ow.influence = influenceFrom(s.influence, ow.tally.frames); // (after the run's clock, which it counts by)
  ow.sold = new Map(Object.entries(s.sold ?? {}).filter(([id]) => Object.hasOwn(WARES, id)).map(([id, n]) => [id, clampInt(n, 0, 99)]));
  ow.wounds = new Map(Object.entries(s.wounds ?? {}).map(([id, f]) => [id, Math.min(1, Math.max(0.01, f))]));
  for (const [id, t] of c.tome) if (ow.read.has(t.name)) g.ecs.despawn(id);
  boxesAsLeft(g);
  for (const k of UPGRADE_IDS) m.upgrades[k] = clampInt(s.upgrades[k] ?? 0, 0, UPGRADES[k].max);
  const was = s.levels ?? { vigour: ((s.upgrades.vigour ?? 0) * 20) / LEVELS.vigour.hp!, endurance: ((s.upgrades.endurance ?? 0) * 15) / LEVELS.endurance.stamina!, might: 0 }; // an older save's insight upgrades (20 health, 15 stamina a level) as the levels nearest them
  for (const k of LEVEL_IDS) g.player.levels[k] = clampInt(was[k] ?? 0, 0, LEVELS[k].max);
  g.player.cycle = clampInt(s.cycle ?? 0, 0, NEW_GAME_PLUS.most); // before the world fills
  if (g.player.cycle > 0 && !ow.told.has(NG_ATLAS_KEPT)) restoreLegacyNgAtlas(g); // a NG+ run begun before maps and signs carried over
  applyLevels(g);
  g.player.arms = ['cane', ...new Set((s.arms ?? []).filter((id): id is WeaponId => isWeapon(id) && id !== 'cane'))];
  if (!equip(g, s.weapon ?? 'cane')) equip(g, 'cane');
  g.player.stones = clampInt(s.stones ?? stonesOfSlain(s.slain), 0, 999);
  g.player.shards = clampInt(s.shards ?? shardsOpened(s.read), 0, 999); // (an older save: a shard for each chest it opened that holds one now, as its star-stones from the horrors it slew; Codex on PR 331)
  for (const id of WEAPON_IDS) g.player.reinforced[id] = clampInt(s.reinforced?.[id] ?? 0, 0, REINFORCE.max);
  const h = c.health.get(g.player.id)!;
  h.hp = Math.min(h.max, Math.max(1, s.hp));
  const st = c.stamina.get(g.player.id)!;
  st.value = st.max;
  m.seen = new Set(s.seen);
  changeInsight(g, clampInt(s.insight, 0, 999) - m.insight, 'load', 'save');
  setSanity(g, s.sanity);
  g.player.echoes = Math.max(0, Math.round(s.echoes));
  g.player.laudanum = clampInt(s.laudanum, 0, laudanumMax(g));
  g.player.reagentMax = clampInt(s.reagentMax ?? REAGENT.doses, REAGENT.doses, REAGENT.maxDoses);
  g.player.reagent = clampInt(s.reagent ?? g.player.reagentMax, 0, g.player.reagentMax + 1); // (one may be over the count: putBy.ts)
  g.player.oil = clampInt(s.oil ?? 0, 0, oilCarry(g)); // (what was told is loaded by now: a keepsake's room counts)
  for (const id of SALT_IDS) g.player.salts[id] = clampInt(s.salts?.[id] ?? 0, 0, SALT_CARRY);
  g.player.salt = isSalt(s.salt) && g.player.salts[s.salt] > 0 ? s.salt : null;
  g.player.lantern = lanternFrom(s.lantern);
  g.player.gun = clampInt(s.gun ?? 0, 0, GUN.level.max);
  g.player.silvered = s.silvered === true;
  g.player.ammo = clampInt(s.ammo ?? GUN.chamber, 0, GUN.chamber); // a save from before the revolver's limits: a full cylinder. (Before the pockets: what is loaded counts toward what is carried)
  g.player.rounds = clampInt(s.rounds ?? GUN.start, 0, pocketHolds(g));
  g.player.silver = clampInt(s.silver ?? 0, 0, pocketHolds(g, true));
  g.player.difficulty = isDifficulty(s.difficulty) ? s.difficulty : DEFAULT_DIFFICULTY;
  if (s.drop && s.drop.amount > 0) spawnDrop(g, Math.round(s.drop.amount), { x: s.drop.x, y: s.drop.y, z: s.drop.z });
  restoreLoot(g, s.loot ?? []);
  restoreBreaks(g, s.breaks, s.at.x, s.at.z); // (before the footing is judged: they may stand where a cask stood)
  const body = c.body.get(g.player.id)!;
  openAround(g, s.at); // the passages they stood at, open as they left them, before the footing is judged
  const standing = realmAt(s.at.x, s.at.z) && insightExitOpen(m.insight, s.at) && footingSafe(g, { x: s.at.x, y: g.world.ground(s.at.x, s.at.z), z: s.at.z }, body.radius, body.height); // unsafe footing or a newly closed secret branch returns to the checkpoint
  const at = standing ? s.at : g.player.checkpoint;
  teleport(g, at);
  if (distXZ(at, g.player.checkpoint) <= WORLD.signReach) beginPeace(g); // a game continued at its stone begins at peace, as every arrival does; one left out in the world, a fight or a hall is continued as it was (round 88: peace.ts)
}

/** Save slots (round 12): three, the first under the old key so a save from before slots is its. */
export const SLOTS = 3;
export const SLOT_KEY = 'lovecraft-souls-like/slot';
export const slotKey = (slot: number): string => (slot <= 1 ? SAVE_KEY : `${SAVE_KEY}-${slot}`);
let active = 1;

/** The slot saved to and loaded from. */
export const activeSlot = (): number => active;

/** Makes `slot` the one in use, and remembers it beside the saves. */
export function useSlot(store: SaveStore | null, slot: number): void {
  active = clampInt(slot, 1, SLOTS);
  try {
    store?.setItem(SLOT_KEY, String(active));
  } catch {
    // Storage refused: the slot holds for this session.
  }
}

/** Takes up the slot last used (the first when none was). */
export function recallSlot(store: SaveStore | null): number {
  const n = Number(store?.getItem(SLOT_KEY));
  return (active = Number.isFinite(n) ? clampInt(n, 1, SLOTS) : 1);
}

/**
 * The save before this one is kept beside it (round 46), taken at most every BACKUP_EVERY ms and the first time in a session
 * (so the one from the session's start always stands), and only if it still reads: a save a bug has damaged never replaces
 * a good one. A save that cannot be read is made good from it, once, and the player is told (`takeRecovery`).
 */
const BACKUP_EVERY = 5 * 60 * 1000;
export const backupKey = (key: string): string => `${key}-backup`;
const backedAt = new WeakMap<SaveStore, Map<string, number>>(); // each store and slot has its own backup clock
const recovered = new Set<number>(); // the slots mended from their backup since last asked

export function saveGame(g: Game, store: SaveStore, slot = active, now = Date.now()): boolean {
  const key = slotKey(slot);
  const json = JSON.stringify(snapshot(g));
  const previous = store.getItem(key);
  const parsed = parseSave(previous);
  keepBalanceBackup(store, key, previous, parsed);
  const times = backedAt.get(store) ?? new Map<string, number>();
  if (previous && parsed && now - (times.get(key) ?? -Infinity) >= BACKUP_EVERY) {
    try {
      if (store.setItem(backupKey(key), previous) !== false) {
        times.set(key, now);
        backedAt.set(store, times);
      }
    } catch {
      // Storage refused the copy: the save itself is still tried.
    }
  }
  return store.setItem(key, json) !== false; // false: the store refused the write, and the caller says so
}

export function loadSave(store: SaveStore, slot = active): SaveData | null {
  const key = slotKey(slot);
  const raw = store.getItem(key);
  const own = parseSave(raw);
  if (own || raw === null || newerSave(raw)) return own; // a newer build's save is not this one's to mend
  const backup = store.getItem(backupKey(key)); // it exists and does not read: the one before it stands in, and is made the save
  const spare = parseSave(backup);
  if (spare && backup) {
    recovered.add(slot);
    try {
      store.setItem(key, backup);
    } catch {
      // Storage refused: it stands in for this session.
    }
  }
  return spare;
}

/** Whether this slot's save was damaged and its backup used instead, since last asked (the title says so, once): asking about one slot does not spend another's. */
export function takeRecovery(slot = active): boolean {
  return recovered.delete(slot);
}

/**
 * The night before the Court (2026-12-29; docs/OUTSIDENESS.md 9.5): the last save from before an ending could be had, beside the slot's own, so
 * that the last of another road can be walked without a second journey. It is written at the last sign and when the Gate opens (ui/autosave.ts),
 * never once an ending has been told, and only another such night takes its place: a new journey in the slot leaves it where it is.
 */
export const nightKey = (slot = active): string => `${slotKey(slot)}-court`;

/** Keeps it. False where the dream has ended, and where the store would not take it: whatever was kept before is kept then. */
export function keepNight(g: Game, store: SaveStore, slot = active): boolean {
  const ow = g.overworld;
  if (__DEMO__ || !ow || ow.ending) return false;
  const first = !ow.told.has(NIGHT_KEPT);
  ow.told.add(NIGHT_KEPT); // (it is in the night's own save too: whoever comes back to it is not told of it again)
  try {
    if (store.setItem(nightKey(slot), JSON.stringify(snapshot(g))) !== false) return true;
  } catch {
    // Storage refused: play on without it.
  }
  if (first) ow.told.delete(NIGHT_KEPT);
  return false;
}

/** What was kept of it: null where there is none, or it cannot be read. */
export function peekNight(store: SaveStore, slot = active): SaveData | null {
  if (__DEMO__) return null;
  try {
    return parseSave(store.getItem(nightKey(slot)));
  } catch {
    return null;
  }
}

/** Puts the slot back to that night: it takes the place of the slot's save, and of the backup, which is of what came after it. Whoever calls this has seen to it that nothing saves over it (ui/autosave.ts `haltAutosave`). False, and nothing changed, where there is none or the store refused it. */
export function backToNight(store: SaveStore, slot = active): boolean {
  if (!peekNight(store, slot)) return false;
  const key = slotKey(slot);
  try {
    const night = store.getItem(nightKey(slot))!;
    if (store.setItem(key, night) === false || store.getItem(key) !== night) return false;
  } catch {
    return false;
  }
  try {
    store.removeItem(backupKey(key));
  } catch {
    // It stays, and is only read if the save itself is damaged.
  }
  backedAt.get(store)?.delete(key);
  return true;
}

/** Empties a slot: its save, its backup and its balance backups; not the night before the Court, which only another takes the place of. False when the store refused a removal (the slot may still hold some of them); it never throws. */
export function clearSave(store: SaveStore, slot = active): boolean {
  const key = slotKey(slot);
  let cleared = true;
  const remove = (k: string): void => {
    try {
      if (store.removeItem(k) === false) cleared = false; // the store says it is still there
    } catch {
      cleared = false; // storage refused: what it would not remove is still there
    }
  };
  remove(key);
  remove(backupKey(key));
  for (let version = 1; version <= JOURNEY_BALANCE_VERSION; version++) remove(balanceBackupKey(key, version));
  backedAt.get(store)?.delete(key);
  recovered.delete(slot);
  return cleared;
}

/** What a slot holds, for the title's list: read, never written. `loadSave` mends a damaged save from its backup and writes it back; listing the slots must not, and must not spend the notice either. */
export function peekSave(store: SaveStore, slot = active): SaveData | null {
  const key = slotKey(slot);
  const raw = store.getItem(key);
  if (raw === null || newerSave(raw)) return parseSave(raw); // empty, or a newer build's: kept, not read, as `loadSave` leaves it
  return parseSave(raw) ?? parseSave(store.getItem(backupKey(key)));
}
