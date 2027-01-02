/**
 * Whether a moment stands (2027-01-02; docs/OUTSIDENESS.md 6.1, docs/THE_VOICE.md): the sentences of `MOMENTS` (data/whispers.ts), each as one small
 * function that says yes or no. What somebody says in the investigator's head is so when it is said, so nothing is guessed here: what cannot be
 * read off the game is no moment, and stands in `WAITS` with what it waits for. What has to be watched for a while (how long he has stood, when he
 * last rested, whom he has just left) is watched four times a second, and only once the thing in the sky has been seen; none of it is saved but what
 * influenceState.ts keeps, so a load begins such a count again, and nothing is said of what nobody remembers. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import { DOCUMENTS } from '../data/documents';
import { MOMENT, VOICE } from '../data/influenceTuning';
import { chalkDeed } from '../data/deeds';
import { RING_KEY } from '../data/outsideKeys';
import { REGIONS } from '../data/regions';
import { shutIn, SHUT_INS } from '../data/shutIns';
import { SIM } from '../data/tuning';
import { MOMENTS, type Moment } from '../data/whispers';
import { hasLineOfSight } from '../world/colliders';
import { coveredAt } from '../world/openings';
import { worldLayout } from '../world/placements';
import { regionPlan, roadShare } from '../world/regionPlan';
import { poiSitesOf } from '../world/poiSites';
import { dungeonRoomAt } from '../world/terrain';
import { chunkKey, chunkOf } from '../world/worldMap';
import { openQuestion } from './answers';
import { isAway, isGone } from './careKept';
import { idleGaze, lookedUp, pointIsUp } from './claimAfter';
import { nightOf } from './clock';
import { isAbsent, type Game } from './components';
import { hasErrand, wantedBy } from './errands';
import { frames, influenceOf, now, seconds } from './influenceState';
import { isDone, isTurned, stoodBy } from './outsideness';
import { reachOf } from './pois';
import { hostId } from './seats';
import { fighting, inPlay } from './stirClock';

/**
 * Moments whose cause is not in the game yet: a line of theirs is not said, for it would not be so. Whoever builds the cause tells it here
 * (an event, as `CatLeft`, or a question to ask) and takes the moment off the list (tests/moments.test.ts holds that nothing on it is ever said).
 */
export const WAITS: Readonly<Partial<Record<Moment, string>>> = {
  corner_near: 'the steps through the corners of the towns (docs/OUTSIDENESS.md 5.4)',
  chalk_run: 'the hold that wipes a sign off a door (his second errand)',
  dog_barks: 'dogs that bark at him (data/outside.ts `heard`; docs/OUTSIDENESS.md 7.2, II)',
  horse_shies: 'the horse that shies at mounting (7.2, II)',
  foe_lets_be: 'beasts that do not begin a fight (`beasts`; 7.2, IV)',
  foes_in_line: 'lesser foes that fall in before him (7.2, V)',
  arm_steadied: 'the first blow of a fight that does not stagger him (`steady`; 7.2, III)',
  by_a_lamp: 'lamplight that mends him half as fast (`lamp`; 7.2, III)',
  wound_closes: 'wounds that close by themselves (`mends`; 7.2, IV)',
};
/** ...and single lines that say something of such a cause at a moment that does stand. */
export const LINES_WAIT: Readonly<Record<string, string>> = {
  his_prices: 'prices a fifth higher (`prices`; 7.2, IV)',
  small_things: 'seeing what is near without a lamp (`unlit`; 7.2, V)',
};

const DEG = Math.PI / 180;
const EVERY = VOICE.look / SIM.hz;

interface Memory {
  still: number; // seconds he has stood where he stands
  seat: number; // ...has sat in the driver's seat and not driven
  rain: number; // ...it has been raining on him
  calm: number; // ...nothing has hunted him
  land: { id: string | null; for: number };
  places: Map<string, number>; // ...he has been on the ground of a place
  carried: Map<string, number>; // ...a thing has been in his bag
  north: { for: number; from: number } | null;
  idle: boolean; // he was turned to it at the last look
  night: number;
  kneels: boolean;
  rose: number; // the frame he got up from a sign
  talk: string | null; // whom he speaks with
  asks: boolean; // ...and had something open that they asked
  left: { who: string; at: number; x: number; z: number } | null; // whom he left last
  door: { who: string; at: number } | null; // whose door a favour was asked through last
  fell: { id: string; at: number } | null; // the horror that fell last
  happened: Map<Moment, number>; // the frame something of that name happened
  began: Map<Entity, number>; // the frame each lesser foe was first struck
  took: Map<string, number>; // frames the last of its kind took him
  hurt: number; // the frame he was last hit
}
const memories = new WeakMap<Game, Memory>();
const newMemory = (): Memory => ({ still: 0, seat: 0, rain: 0, calm: 0, land: { id: null, for: 0 }, places: new Map(), carried: new Map(), north: null, idle: false, night: NaN, kneels: false, rose: -Infinity, talk: null, asks: false, left: null, door: null, fell: null, happened: new Map(), began: new Map(), took: new Map(), hurt: -Infinity });
const memoryOf = (g: Game): Memory => memories.get(g) ?? (memories.set(g, newMemory()), memories.get(g)!);

const body = (g: Game): { pos: V3; yaw: number } => g.ecs.c.transform.get(hostId(g))!;
const pace = (g: Game): number => ((m) => (m ? Math.hypot(m.vx, m.vz) : 0))(g.ecs.c.mover.get(hostId(g)));
/** Under the open sky: no dungeon's room, no roof. */
const outside = (p: V3): boolean => !dungeonRoomAt(p.x, p.z) && !coveredAt(p.x, p.y + 1, p.z);
const open = (g: Game): boolean => outside(body(g).pos);
const since = (g: Game, at: number): number => seconds(g.frame - at);
/** Degrees `at` lies from where he faces. */
const off = (me: { pos: V3; yaw: number }, at: XZ): number => Math.abs(wrapAngle(yawOf(at.x - me.pos.x, at.z - me.pos.z) - me.yaw)) / DEG;
const sees = (g: Game, from: V3, to: XZ & { y?: number }, high = 1.4): boolean => hasLineOfSight(g.world, { x: from.x, y: from.y + 1.5, z: from.z }, { x: to.x, y: (to.y ?? g.world.ground(to.x, to.z)) + high, z: to.z });

/** Everything that has to be watched, four times a second. */
export function watchMoments(g: Game): void {
  if (g.frame % VOICE.look) return;
  const ow = g.overworld!;
  const m = memoryOf(g);
  const me = body(g);
  const seat = g.player.mount;
  const moving = pace(g) > 0.3;
  const night = Math.floor(nightOf(g.frame / SIM.hz));
  if (night > m.night) m.happened.set('night_turned', g.frame);
  m.night = night;
  m.still = inPlay(g) && !moving && !g.sheltered ? m.still + EVERY : 0;
  m.seat = seat.active === 'automobile' && Math.abs(seat.speed) < 0.3 ? m.seat + EVERY : 0;
  m.calm = fighting(g, me.pos) ? 0 : m.calm + EVERY;
  m.rain = open(g) && (ow.weather.kind === 'rain' || ow.weather.kind === 'storm') && ow.weather.amount > MOMENT.wet ? m.rain + EVERY : 0;
  if (m.land.id !== ow.region) m.land = { id: ow.region, for: 0 };
  else if (open(g)) m.land.for += EVERY;
  for (const s of ow.region ? poiSitesOf(ow.region) : []) {
    const id = s.def.id;
    if (distXZ(s, me.pos) <= reachOf(s)) m.places.set(id, (m.places.get(id) ?? 0) + EVERY);
    else m.places.delete(id);
  }
  const north = moving && inPlay(g) && Math.abs(wrapAngle(me.yaw)) < MOMENT.north.within * DEG && open(g);
  m.north = north ? { for: (m.north?.for ?? 0) + EVERY, from: m.north?.from ?? me.pos.y } : null;
  const idle = idleGaze(g) === 'up';
  if (idle && !m.idle) influenceOf(g).turned++;
  m.idle = idle;
  if (m.kneels && !g.player.kneeling) m.rose = g.frame;
  m.kneels = !!g.player.kneeling;
  if (m.talk && g.player.listening === null && !g.sheltered) {
    const who = m.talk;
    m.left = { who, at: g.frame, x: me.pos.x, z: me.pos.z };
    m.talk = null;
  }
}

/** Within so many seconds after something of that name happened. */
const justNow = (g: Game, m: Moment, within: number = MOMENT.asks): boolean => since(g, memoryOf(g).happened.get(m) ?? -Infinity) < within;
const unrested = (g: Game): number => seconds(now(g) - influenceOf(g).rested);
const isHim = (npc: string): boolean => npc.startsWith('tall_man');
const some = (of: string | readonly string[] | undefined, id: string): boolean => of === undefined || (typeof of === 'string' ? of === id : of.includes(id));

/** Whether anybody stands (or sits behind a lit door) before him, this far off, whom `fits` is so of, and he is on his way to them. */
function ahead(g: Game, fits: (npc: string, door: boolean) => boolean, { from, to, within }: { from: number; to: number; within: number } = MOMENT.ahead, walks = true): boolean {
  if (walks && pace(g) < 0.3) return false;
  const me = body(g);
  for (const [e, npc] of g.ecs.c.npc) {
    const at = g.ecs.c.transform.get(e)?.pos;
    if (!at || isAbsent(g, e) || isGone(g, npc) || isAway(g, npc)) continue;
    const d = distXZ(at, me.pos);
    if (d < from || d > to || off(me, at) > within) continue;
    const door = !!shutIn(npc);
    if (fits(npc, door) && (door || sees(g, me.pos, at))) return true;
  }
  return false;
}

/** Whether the lamp by their door was put out by him: its sign is wiped, and was not drawn again. */
const dark = (g: Game, who: string): boolean => isDone(g, chalkDeed(who)) && !isTurned(g, chalkDeed(who));

/** Where the nearest Elder Sign is, in metres. */
export const fromSign = (g: Game): number => Math.min(...worldLayout().signs.map((s) => distXZ(s, body(g).pos)));

/** Something he has not found lies about near by, with nothing between: a chest, a book, a thing somebody is sent for; or a way that is there and has not opened. */
function hiddenNear(g: Game): boolean {
  const me = body(g).pos;
  const c = g.ecs.c;
  for (const [e] of c.tome) {
    const at = c.transform.get(e)?.pos;
    if (at && !isAbsent(g, e) && distXZ(at, me) < MOMENT.hidden && sees(g, me, at, 0.5)) return true;
  }
  return false;
}

/** A wall before him that is none. */
function hiddenWall(g: Game): boolean {
  const me = body(g);
  for (const [e, p] of g.ecs.c.piece) {
    const layer = g.ecs.c.layer.get(e);
    if (!layer || layer.open > 0 || p.def.seal?.look !== 'wall' || !p.def.door) continue;
    if (distXZ(p.def, me.pos) < MOMENT.wall.near && Math.abs(p.def.door.y - me.pos.y) < 2 && off(me, p.def) < MOMENT.wall.within) return true;
  }
  return false;
}

/** More than half of all that lies about to be read in the lands he has been to. */
function readMost(g: Game): boolean {
  const ow = g.overworld!;
  const been = new Set([ow.region, ...worldLayout().signs.filter((s) => ow.discovered.has(s.id)).map((s) => s.region)]);
  const all = worldLayout().tomes.filter((t) => been.has(t.region) && DOCUMENTS[t.name]);
  return all.length > 0 && all.filter((t) => ow.read.has(t.name)).length * 2 > all.length;
}

/** His shadow lies before him in a lamp's light: what is lit grows lighter behind him. (Which lamp it is nobody tells the simulation; how light the ground is, it can ask.) */
function shadowBefore(g: Game): boolean {
  const { lit, step, slope, within } = MOMENT.shadow;
  const me = body(g);
  if (!g.lit || g.lit(me.pos) < lit) return false;
  const at = (x: number, z: number): number => g.lit!({ x: me.pos.x + x * step, y: me.pos.y, z: me.pos.z + z * step });
  const [dx, dz] = [at(1, 0) - at(-1, 0), at(0, 1) - at(0, -1)];
  return Math.hypot(dx, dz) > slope && Math.abs(wrapAngle(yawOf(-dx, -dz) - me.yaw)) < within * DEG;
}

const ringAt = (g: Game): XZ | null => {
  const key = [...g.overworld!.told].find((k) => k.startsWith(RING_KEY));
  const [x, z] = (key?.slice(RING_KEY.length) ?? '').split(',').map(Number);
  return key && Number.isFinite(x) && Number.isFinite(z) ? { x: x!, z: z! } : null;
};

type Asked = string | readonly string[] | undefined;
const STANDS: Readonly<Record<Exclude<Moment, keyof typeof WAITS>, (g: Game, of: Asked, m: Memory) => boolean>> & Partial<Record<Moment, (g: Game, of: Asked, m: Memory) => boolean>> = {
  long_unrested: (g) => unrested(g) >= MOMENT.unrested && pace(g) > 0.3,
  set_out: (g, _, m) => since(g, m.rose) < MOMENT.outFor && fromSign(g) > MOMENT.out && pace(g) > 0.3,
  night_turned: (g) => justNow(g, 'night_turned') && open(g),
  rain_coming: (g) => open(g) && ((w) => (w.want === 'rain' || w.want === 'storm') && (w.kind === w.want ? w.amount < MOMENT.dry : w.kind === 'clear'))(g.overworld!.weather),
  rain_falls: (_g, _, m) => m.rain >= MOMENT.rains,
  sky_open: (g) => pointIsUp(g) && !lookedUp(g),
  standing_still: (g, _, m) => m.still >= MOMENT.stands && open(g) && g.mind.sanity >= MOMENT.mind * 100,
  turned_southeast: (g, _, m) => m.idle && m.still >= MOMENT.stands && influenceOf(g).turned >= MOMENT.turns,
  in_the_seat: (_g, _, m) => m.seat >= MOMENT.stands,
  north_uphill: (g, _, m) => !!m.north && m.north.for >= MOMENT.north.seconds && body(g).pos.y - m.north.from >= MOMENT.north.rise,
  under_the_pole: (g, _, m) => unrested(g) >= MOMENT.poleUnrested && !!m.north && g.overworld!.weather.kind === 'clear' && onRoad(g),
  at_the_ring: (g) => ((at) => !!at && distXZ(at, body(g).pos) < MOMENT.ring.near && seconds(now(g) - influenceOf(g).saw) > MOMENT.ring.after)(ringAt(g)),
  hidden_near: (g) => hiddenNear(g),
  hidden_wall: (g) => hiddenWall(g),
  at_place: (_g, of, m) => [...m.places].some(([id, s]) => of !== undefined && some(of, id) && s >= MOMENT.place),
  in_land: (g, of, m) => m.land.id !== null && of !== undefined && some(of, m.land.id) && m.land.for >= MOMENT.land && open(g),
  in_house: (g, of) => ((d) => !!d && some(of, d.layout.def.id) && fromSign(g) > MOMENT.house)(dungeonRoomAt(body(g).pos.x, body(g).pos.z)),
  kill_quicker: (g) => justNow(g, 'kill_quicker', 12) && !fighting(g, body(g).pos),
  horror_fell: (g, of, m) => !!m.fell && some(of, m.fell.id) && since(g, m.fell.at) > MOMENT.horror.from && since(g, m.fell.at) < MOMENT.horror.to && share(g) >= MOMENT.horror.life && g.mind.sanity >= MOMENT.horror.mind * 100,
  carrying: (g, of) => typeof of === 'string' && carries(g, of),
  page_closed: (g) => justNow(g, 'page_closed') && readMost(g),
  note_written: (g) => justNow(g, 'note_written', Infinity),
  person_ahead: (g, of) => ahead(g, (npc, door) => !door && !isHim(npc) && some(of, npc)),
  question_ahead: (g) => ahead(g, (npc) => !isHim(npc) && !!openQuestion(g, npc)),
  question_left: (g, _, m) => justNow(g, 'question_left') && !!m.left,
  after_talk: (g, of, m) => !!m.left && some(of, m.left.who) && since(g, m.left.at) > MOMENT.after.from && since(g, m.left.at) < MOMENT.after.to && distXZ(m.left, body(g).pos) > 3 && off(body(g), m.left) > MOMENT.after.back,
  after_asked: (g, _, m) => !!m.door && since(g, m.door.at) < MOMENT.asks && awayFromDoor(g, m.door.who) > MOMENT.asked,
  door_ahead: (g, of) => ahead(g, (npc, door) => door && some(of, npc) && !dark(g, npc)),
  dark_door: (g, of) => ahead(g, (npc, door) => door && some(of, npc) && dark(g, npc), { from: 3, to: MOMENT.darkDoor, within: 90 }),
  he_waits: (g) => ahead(g, (npc) => isHim(npc) && !!openQuestion(g, npc), MOMENT.waits, false),
  stood_by_three: (g) => ((s) => s > MOMENT.stood.from && s < MOMENT.stood.to)(since(g, memoryOf(g).happened.get('stood_by_three') ?? -Infinity)),
  cat_leaves: (g) => justNow(g, 'cat_leaves', 8),
  shadow_shown: (g) => shadowBefore(g),
  after_loss: (g, _, m) => justNow(g, 'after_loss', MOMENT.lossTo) && m.calm >= MOMENT.loss && since(g, m.happened.get('after_loss')!) >= MOMENT.loss && !g.care,
};

const share = (g: Game): number => ((h) => (h ? h.hp / h.max : 0))(g.ecs.c.health.get(hostId(g)));
const awayFromDoor = (g: Game, who: string): number => {
  const e = [...g.ecs.c.npc].find(([, id]) => id === who)?.[0];
  const at = e === undefined ? undefined : g.ecs.c.transform.get(e)?.pos;
  return at ? distXZ(at, body(g).pos) : Infinity;
};
function onRoad(g: Game): boolean {
  const { x, z } = body(g).pos;
  const region = REGIONS.find((r) => r.id === g.overworld!.region);
  return !!region && roadShare(regionPlan(region).segs.get(chunkKey(chunkOf(x), chunkOf(z))), x, z) > 0.5;
}
/** It has been in his bag for five minutes, and whoever sent him for it has not had it. */
function carries(g: Game, thing: string): boolean {
  const from = memoryOf(g).carried;
  const who = hasErrand(g, thing) ? wantedBy(g, thing) : null;
  if (!who || isGone(g, who)) return from.delete(thing), false;
  if (!from.has(thing)) from.set(thing, g.frame);
  return since(g, from.get(thing)!) >= MOMENT.carries;
}

/** Whether `moment` stands now, of whom or what it asks about. Never one that waits for its cause. */
export function momentStands(g: Game, moment: Moment, of?: Asked): boolean {
  if (moment in WAITS || !(moment in MOMENTS)) return false;
  return STANDS[moment]?.(g, of, memoryOf(g)) ?? false;
}

/** The line was said (or what was new in the notebook has been looked at): what has happened is not new any more. */
export const spent = (g: Game, moment: Moment): void => void memoryOf(g).happened.delete(moment);

/** What has happened, for as long as it is worth a word. */
export function registerMoments(g: Game): void {
  const m = memoryOf(g);
  const happens = (what: Moment): void => void m.happened.set(what, g.frame);
  const c = g.ecs.c;
  g.events.on('Rested', () => {
    if (g.overworld?.influence) g.overworld.influence.rested = now(g);
  });
  g.events.on('Talked', ({ npc }) => void (m.talk = npc));
  g.events.on('RatherNot', () => happens('question_left'));
  g.events.on('CatLeft', () => happens('cat_leaves'));
  g.events.on('Read', ({ name }) => {
    if (DOCUMENTS[name]) happens('page_closed');
  });
  g.events.on('QuestChanged', ({ id, stage, done, lost }) => {
    if (!lost) happens('note_written');
    const who = stage === 0 && !done ? SHUT_INS.find((s) => s.quest === id)?.id : undefined;
    if (who) m.door = { who, at: g.frame };
  });
  g.events.on('StoodBy', () => {
    if ((MOMENT.stood.n as readonly number[]).includes(stoodBy(g).length)) happens('stood_by_three');
  });
  g.events.on('Care', ({ change }) => {
    if (change === 'lost') happens('after_loss');
  });
  g.events.on('Vanquished', ({ entity, aside }) => {
    const spawn = c.origin.get(entity);
    if (spawn?.startsWith('boss:') && !aside) m.fell = { id: spawn.slice('boss:'.length), at: g.frame };
  });
  g.events.on('Hit', ({ attacker, target, damage }) => {
    if (target === hostId(g) && damage > 0) m.hurt = g.frame;
    if (attacker === hostId(g) && c.brain.has(target) && !c.fight.has(target) && !m.began.has(target)) m.began.set(target, g.frame);
  });
  g.events.on('Died', ({ entity, killer }) => {
    const [from, kind] = [m.began.get(entity), c.dread.get(entity)?.id];
    m.began.delete(entity);
    if (from === undefined || !kind || killer !== hostId(g)) return;
    const [took, last] = [g.frame - from, m.took.get(kind)];
    m.took.set(kind, took);
    if (last !== undefined && took < last * MOMENT.quicker && m.hurt < from) happens('kill_quicker');
  });
}

/** For tests and the developer's lever: `s` seconds ago something of that name happened. */
export const pretend = (g: Game, moment: Moment, s = 0): void => void memoryOf(g).happened.set(moment, g.frame - frames(s));
