/**
 * Which way to go, and which not yet (2026-12-27; asked: "players frequently enter high-level regions and perish", "a need for improved
 * directional guidance"). The grades of systems/threat.ts were said only once a realm had been come into, when the walk back was as long as
 * the walk there. Now they are said while there is still time to turn:
 *   - the land ahead (`landAhead`): headed for a border with a realm past the investigator's strength close beyond it, the HUD keeps a line
 *     of it for as long as they are headed there and a moment after (`landLine`: one who walks along a border weaves toward it and from it), and
 *     the first time and once more a notice says it, with what is nearer their strength and the way to that. A swerve toward it says nothing;
 *     nor is anything said on the way to what they follow, on this side of the border, or in a fight or under a roof (one hunted by lesser
 *     creatures is turned every way by them, and is told only if they run for the border: `FLIGHT`), nor where what they
 *     followed has just been done (the thing found, the horror down) till they have left the spot: they have yet to turn round;
 *   - a gate into a realm beyond them (gateWalk.ts) says so at the first step in and holds them there; pressed on into for `GUIDE.hold` frames,
 *     or come back to within `GUIDE.gate` seconds, it lets them through, and it holds nobody from a realm they have been in;
 *   - a fall in such a realm, or to a horror past their strength, and the arrival in one, end with the same advice (journey.ts), and it stands
 *     under the minimap for as long as what they follow asks more than they have (ui/questTracker.ts).
 * The warning and the advice are two notices, each with time of its own to be read (`warn`).
 * The advice (`nearer`) names something to do before it names a land (2026-12-28; "Implementing sequential side quests for optional bosses
 * would further provide clear direction"): a favour begun whose next step is within their strength; else someone behind a lit door in the
 * realm they stand in, whom they have not yet spoken with; else somebody out of doors there who has something to ask (2026-12-28: one of the
 * fifteen with a favour, or one who waits at a place); else the shallowest realm that still holds its seal, or has such a door.
 * The winds are the map's, as it is drawn: +x lies to the left of one who faces north (ui/mapView.ts), so it is west. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { distXZ, type XZ } from '../core/geom';
import { NPCS } from '../data/npcs';
import { placePerson, PLACE_PEOPLE } from '../data/placePeople';
import { QUESTS } from '../data/quests';
import { getRegion, REGIONS } from '../data/regions';
import { SHUT_INS, type ShutIn } from '../data/shutIns';
import { speakerDef } from '../data/speakers';
import { GUIDE, SIM } from '../data/tuning';
import { inDungeon } from '../world/terrain';
import { realmAt, regionRect, toWorld } from '../world/worldMap';
import { engagedFights } from './bossFight';
import { isGone } from './careKept';
import { hunted } from './checkpoints';
import type { Game } from './components';
import { DEMO } from './demo';
import type { GameEvents } from './gameEvents';
import { currentLead, questPlace } from './lead';
import { wayTo } from './leadWay';
import { npcPlace, speakerPlace, topicOf } from './npcs';
import { isDone, stageOf, UNSTARTED } from './quests';
import { sealBroken } from './sealCount';
import { grave, horrorGrade, horrorStanding, landGrade, realmDepth, standing } from './threat';

export const WINDS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
export type Wind = (typeof WINDS)[number];

/** The wind `to` lies toward, seen from `from`, on the map as it is drawn. */
export function windOf(from: XZ, to: XZ): Wind {
  const turn = Math.atan2(from.x - to.x, to.z - from.z); // clockwise from north, +x to the left
  return WINDS[(Math.round(turn / (Math.PI / 4)) + WINDS.length) % WINDS.length];
}

const open = (g: Game, region: string): boolean => !g.demo || DEMO.regions.has(region);
const me = (g: Game): XZ => g.ecs.c.transform.get(g.player.id)!.pos;

/** Whether a realm is one to send them to: open, and within their strength. */
const fit = (g: Game, region: string | undefined): region is string => !!region && open(g, region) && !grave(landGrade(g, region));

/** What a favour asks from `stage` on: the standing its horror is met at, or its land's where it has none. */
function asks(quest: string, stage: number, region: string): number {
  const horrors = QUESTS[quest].stages.slice(Math.max(0, stage)).flatMap((s) => (s.goal.kind === 'slay' ? [horrorStanding(s.goal.boss) ?? 0] : []));
  return horrors.length ? Math.max(...horrors) : realmDepth(region) ?? 0;
}
const outgrown = (g: Game, ask: number): boolean => ask < standing(g) - GUIDE.outgrown;

/** Whether someone behind a lit door has yet to be spoken with, and what they would ask is still worth the walk. */
const awaits = (g: Game, s: ShutIn): boolean => stageOf(g, s.quest) === UNSTARTED && !g.overworld!.met.has(s.id) && !outgrown(g, asks(s.quest, 0, s.region));
const doorsOf = (g: Game, region: string): readonly ShutIn[] => SHUT_INS.filter((s) => s.region === region && awaits(g, s));

/** Somebody out of doors in `region` who would begin a favour of theirs that is still worth the walk, the nearest first: one who waits at a place, or one of the fifteen (whoever has a part of the story to ask is led to by the story: lead.ts). */
function askersOf(g: Game, region: string): { id: string; at: XZ }[] {
  const from = me(g);
  const waiting = PLACE_PEOPLE.flatMap((p) => {
    const at = p.region === region && !isGone(g, p.id) && !g.overworld!.met.has(p.id) && stageOf(g, p.quest) === UNSTARTED && !outgrown(g, asks(p.quest, 0, region)) ? speakerPlace(p.id, g) : undefined;
    return at ? [{ id: p.id, at }] : [];
  });
  const fifteen = NPCS.flatMap((n) => {
    const at = n.creature || isGone(g, n.id) ? undefined : npcPlace(n);
    if (!at || realmAt(at.x, at.z)?.id !== region) return [];
    const quest = topicOf(g, n).starts;
    const q = quest ? QUESTS[quest] : undefined;
    return quest && q && !q.main && stageOf(g, quest) === UNSTARTED && (!q.after || isDone(g, q.after)) && !outgrown(g, asks(quest, 0, region)) ? [{ id: n.id, at }] : [];
  });
  return [...waiting, ...fifteen].map(({ id, at }) => ({ id, at: { x: at.x, z: at.z } })).sort((a, b) => distXZ(a.at, from) - distXZ(b.at, from));
}

/** The realm that asks least of those with something left to do there, a seal that holds or a lit door not yet knocked at: where to go next. */
export function fittingRealm(g: Game): string | null {
  let best: { id: string; depth: number } | null = null;
  for (const r of REGIONS) {
    const depth = open(g, r.id) && ((r.bosses.length && !sealBroken(g, r.id)) || doorsOf(g, r.id).length) ? realmDepth(r.id) : null;
    if (depth !== null && (!best || depth < best.depth)) best = { id: r.id, depth };
  }
  return best?.id ?? null;
}

/** Something to do that asks no more than the investigator has: a favour begun, someone behind a lit door, somebody out of doors who has something to ask, or a realm. */
export interface Nearer {
  kind: 'favour' | 'door' | 'person' | 'realm';
  id: string; // the quest, the one shut in, whoever asks, or the realm
  at: XZ;
}

/** What they should turn to now, in place of `region` (the realm they are warned of) or of a horror past them: null where nothing asks less. */
export function nearer(g: Game, region?: string): Nearer | null {
  const ow = g.overworld;
  if (!ow) return null;
  const from = me(g);
  const here = realmAt(from.x, from.z)?.id;
  let favour: { id: string; at: XZ; off: number; far: number } | null = null;
  for (const id of ow.quests.keys()) { // of the favours begun that will pay in Echoes, the one that asks most nearly what they have
    const q = QUESTS[id];
    if (!q || q.main || isDone(g, id)) continue;
    const stage = stageOf(g, id);
    if (!q.reward.echoes && !q.stages.slice(stage).some((s) => s.gift?.echoes)) continue;
    const goal = q.stages[stage].goal;
    const at = questPlace(g, id);
    const land = at ? realmAt(at.x, at.z)?.id : undefined;
    if (!at || land === region || !fit(g, land) || (goal.kind === 'slay' && grave(horrorGrade(g, goal.boss)))) continue;
    const ask = asks(id, stage, land);
    if (outgrown(g, ask)) continue;
    const [off, far] = [id === ow.tracked ? 0 : Math.abs(ask - standing(g)), distXZ(from, at)];
    if (!favour || off < favour.off || (off === favour.off && far < favour.far)) favour = { id, at, off, far };
  }
  if (favour) return { kind: 'favour', id: favour.id, at: favour.at };
  const door = here !== region && fit(g, here) ? doorsOf(g, here)[0] : undefined; // (they stand in the order of what their horrors ask)
  if (door) return { kind: 'door', id: door.id, at: toWorld(getRegion(door.region)!, door.at) };
  const asker = here !== region && fit(g, here) ? askersOf(g, here)[0] : undefined;
  if (asker) return { kind: 'person', ...asker };
  const realm = fittingRealm(g);
  if (!realm || realm === region) return null;
  const land = regionRect(getRegion(realm)!);
  return { kind: 'realm', id: realm, at: { x: (land.x0 + land.x1) / 2, z: (land.z0 + land.z1) / 2 } };
}

/** What it is called in a line of the HUD or a notice. */
export function nearerName(to: Nearer, g?: Game): string {
  if (to.kind === 'door') return t('threat.fit.someone');
  if (to.kind === 'favour') return story(QUESTS[to.id].title);
  if (to.kind === 'realm') return story(getRegion(to.id)!.name);
  const known = !placePerson(to.id) && !!g?.overworld?.met.has(to.id); // (whoever has not been spoken with has no name yet)
  return known ? t('nearer.known', { name: story(speakerDef(to.id)!.name) }) : t('nearer.person');
}

/** Whether it is only the land they stand in already, which is no answer to a horror past them. */
const underfoot = (g: Game, to: Nearer): boolean => to.kind === 'realm' && realmAt(me(g).x, me(g).z)?.id === to.id;

/** What to turn to instead of a horror that asks more than they have, and where the way to it goes: null where nothing asks less. */
export function turnTo(g: Game): { name: string; at: XZ | null } | null {
  const to = nearer(g);
  return to && !underfoot(g, to) ? { name: nearerName(to, g), at: wayTo(g, me(g), to.at) } : null;
}

/** What to turn to in place of `region`, in words for a notice: empty where nothing asks less than it does (nor, where no realm is warned of, is the land they stand in an answer). */
export function fitWords(g: Game, region?: string): string {
  const to = nearer(g, region);
  if (!to) return '';
  const realm = nearerName(to, g);
  const awake = to.kind === 'realm' && doorsOf(g, to.id).length ? ` ${t('threat.fit.awake')}` : '';
  if (underfoot(g, to)) return region ? `${t('threat.fit.here', { realm })}${awake}` : '';
  const way = wayTo(g, me(g), to.at);
  return `${way ? t('threat.fit', { realm, wind: t(`wind.${windOf(me(g), way)}`) }) : t('threat.fit.far', { realm })}${awake}`;
}

/** A warning, and what to turn to instead: two notices, each with its mark, for one line of both could not be read in the time a notice stands (ui/noticeFade.ts). */
export const inTwo = (warning: string, instead: string): GameEvents['Notice'][] =>
  [{ text: warning, mark: 'skull' as const }, { text: instead, mark: 'chart' as const }].filter((n) => n.text);

/** Warns of `region`, and then says what to turn to instead. */
export function warn(g: Game, warning: string, region: string): void {
  for (const notice of inTwo(warning, fitWords(g, region))) g.events.emit('Notice', notice);
}

/** A realm that asks more than the investigator has, close beyond the border they are headed for. */
export interface LandAhead {
  region: string;
  grade: 'hard' | 'beyond';
}

const ARRIVED = 9; // metres from what they follow within which they are there, whichever way they face (the tracker's own: ui/questTracker.ts)
const BOUND = 0.7; // ...and past them, the cosine of the angle to it within which they are on their way there
const HEADED = 45; // frames a border has been headed for before it is spoken of: a swerve about a tree is no heading, and would spend one of the two notices
const FLIGHT = 8; // metres nearer to it that one who is hunted has come since, for it to be a flight that way and not a fight (2026-12-29: two of the dead by the theatre turned an investigator about, and both notices were read out over their blows)
const LINGER = 200; // frames the HUD's line of it stands once it is no longer headed for

/** Whether they are at what they follow, or headed for it, in the realm they stand in (`here`): however near the border runs, the way there is no wrong turn. */
function onTheirWay(g: Game, here: string | undefined, from: XZ, yaw: number): boolean {
  const goal = currentLead(g)?.at;
  if (!goal || realmAt(goal.x, goal.z)?.id !== here) return false;
  const [dx, dz] = [goal.x - from.x, goal.z - from.z];
  const far = Math.hypot(dx, dz);
  return far < ARRIVED || (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / far > BOUND;
}

/** Whether they walk the open land, free to cross a border: not in a horror's fight, at a door, in a gate or a fall, nor under a roof. */
function atLarge(g: Game): boolean {
  const p = g.player;
  if (!g.overworld || g.cutscene || p.gatePass || p.fogPass || p.falling || p.knock || engagedFights(g).length || (g.ecs.c.health.get(p.id)?.hp ?? 0) <= 0) return false;
  return !inDungeon(me(g).x, me(g).z);
}

/** How a realm's nearest ground lies from `from`: 0, 0 on it. */
function toLand(from: XZ, region: string): XZ {
  const land = regionRect(getRegion(region)!);
  return { x: Math.min(land.x1, Math.max(land.x0, from.x)) - from.x, z: Math.min(land.z1, Math.max(land.z0, from.z)) - from.z };
}

/**
 * The nearest such realm within `GUIDE.near` metres that they face now, or null: nothing on the way back out of one (their own is graded by its
 * card), where no border is to be crossed (`atLarge`), nor on the way to what they follow on this side of it.
 */
export function landAhead(g: Game): LandAhead | null {
  if (!atLarge(g)) return null;
  const tr = g.ecs.c.transform.get(g.player.id)!;
  const here = realmAt(tr.pos.x, tr.pos.z)?.id;
  let best: LandAhead | null = null;
  let nearest: number = GUIDE.near;
  for (const r of REGIONS) {
    if (r.id === here || !r.bosses.length || !open(g, r.id)) continue;
    const { x: dx, z: dz } = toLand(tr.pos, r.id);
    const off = Math.hypot(dx, dz);
    if (off >= nearest || (off > 1 && (dx * Math.sin(tr.yaw) + dz * Math.cos(tr.yaw)) / off < GUIDE.toward)) continue;
    const grade = landGrade(g, r.id);
    if (!grave(grade)) continue;
    [best, nearest] = [{ region: r.id, grade }, off];
  }
  return best && !onTheirWay(g, here, tr.pos, tr.yaw) ? best : null;
}

/** What has been seen of the borders from look to look (not kept: a load begins again). */
interface Looks {
  faced: string; // the realm faced at the last look, or none
  since: number; // the frame from which it has been faced at every look...
  off: number; // ...and how far its border was then, metres
  line: string; // the realm the HUD's line speaks of...
  until: number; // ...and the frame it stands to
  warned: Map<string, { at: number; n: number }>; // when each border was last warned of, and how often
  lead?: string; // what they followed at the last look...
  done?: XZ; // ...and where they stood when that moved on, till they have left the spot
}
const looks = new WeakMap<Game, Looks>();
function looksOf(g: Game): Looks {
  let l = looks.get(g);
  if (!l) looks.set(g, (l = { faced: '', since: 0, off: 0, line: '', until: -1, warned: new Map() }));
  return l;
}

/** The realm the HUD's line speaks of: the one they are headed for, and for a moment after they turn from its border; not once they have crossed it, left it far behind, or grown to it. */
export function landLine(g: Game): LandAhead | null {
  const l = looks.get(g);
  if (!l?.line || g.frame > l.until || !atLarge(g)) return null;
  const off = toLand(me(g), l.line);
  const grade = landGrade(g, l.line);
  return grave(grade) && realmAt(me(g).x, me(g).z)?.id !== l.line && Math.hypot(off.x, off.z) < GUIDE.near ? { region: l.line, grade } : null;
}

/** Whether what they follow has moved on where they stand: they faced the last of it, and have yet to turn round for the next. */
function yetToTurn(g: Game, l: Looks): boolean {
  const lead = currentLead(g);
  const now = lead ? `${lead.title}|${lead.quest ? stageOf(g, lead.quest) : ''}` : '';
  if (l.lead !== undefined && l.lead !== now) l.done = { x: me(g).x, z: me(g).z };
  l.lead = now;
  if (l.done && distXZ(me(g), l.done) > ARRIVED) l.done = undefined;
  return !!l.done;
}

/** Each few steps: the border headed for is warned of, with the way to something nearer their strength; not again for a while, and never a third time. */
export function guidanceSystem(g: Game): void {
  if (!g.overworld || g.sheltered || g.frame % GUIDE.every) return;
  const [ahead, l] = [landAhead(g), looksOf(g)];
  const turning = yetToTurn(g, l);
  const land = ahead && toLand(me(g), ahead.region);
  const off = land ? Math.hypot(land.x, land.z) : 0;
  if ((ahead?.region ?? '') !== l.faced) [l.faced, l.since, l.off] = [ahead?.region ?? '', g.frame, off];
  if (!ahead || turning || g.frame - l.since < HEADED || (hunted(g) && l.off - off < FLIGHT)) return;
  [l.line, l.until] = [ahead.region, g.frame + LINGER];
  const { at, n } = l.warned.get(ahead.region) ?? { at: -Infinity, n: 0 };
  if (n >= GUIDE.told || g.frame - at < GUIDE.again * SIM.hz) return;
  l.warned.set(ahead.region, { at: g.frame, n: n + 1 });
  warn(g, t(`threat.ahead.${ahead.grade}`, { realm: story(getRegion(ahead.region)!.name) }), ahead.region);
}
