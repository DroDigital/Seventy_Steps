/**
 * The people met in the dream (playtest round 1): each stands beside their Elder Sign, turned
 * toward where the investigator rises there, and E beside one talks with them. They say the first
 * of their topics whose conditions hold (data/npcs.ts); talking closes the quest stages waiting on
 * them (quests.ts), then the topic may begin a quest. Nothing hunts them and nothing can hurt them.
 * A roster ally may speak for someone (round 12: Nasht & Kaman-Thah): it is talked with where it stands.
 * 2026-12-27: those shut in behind their doors (data/shutIns.ts) are spoken with in the same way, at the step of their
 * house: there is nobody there to see, so they have a place and no model. 2026-12-28: and those who wait at the places of
 * interest (data/placePeople/), whom placeFolk.ts sets down as one comes near; with them nobody talks while they are hunted. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { turnToward, yawOf } from '../core/geom';
import { asksOf } from '../data/asks';
import { NPCS, TRADERS, npcDef, type NpcDef, type Speaker, type Topic } from '../data/npcs';
import { handedKey, laidKey } from '../data/outsideKeys';
import { isPlaceFolk, leadsOf } from '../data/placePeople';
import { SHUT_INS, shutIn } from '../data/shutIns';
import { speakerDef } from '../data/speakers';
import { isHim, isStranger, oneOf } from '../data/strangers';
import { worldLayout } from '../world/placements';
import { personSpot } from '../world/personAt';
import { shutInSpot } from '../world/shutInAt';
import { DIRS } from '../world/worldMap';
import { actFor } from './actFor';
import { hunted } from './checkpoints';
import { careWaits, talkBegins } from './answers';
import { isAway, isGone } from './careKept';
import type { Game } from './components';
import { holds, stands } from './conditions';
import { firstMeeting, greet, sameMeeting, wordWith } from './meetings';
import { atAct, managed } from './npcLife';
import { rumorFor } from './omens';
import { asked, caughtUp, isDone, talked } from './quests';
import { remarkNow } from './remarks';
import { hisLines } from './tallManSays';
import { horrorGrade } from './threat';

export const NPC_PREFIX = 'npc:';
const SIDE = 3.8; // metres beside the rising point (out of reach from it: talking is a step away)
const AHEAD = 1; // ...and toward the sign
const TURN = 4; // radians a second they turn to the one talking with them

/** Where an NPC stands: beside their sign's rising point, facing it; or at the place the story gives them (data/npcActs.ts `post`). */
export function npcPlace(n: NpcDef): { x: number; z: number; yaw: number } | undefined {
  const post = actFor(n.id)?.post; // a place of their own, not by the sign
  if (post) return { x: post.x, z: post.z, yaw: post.yaw };
  const s = worldLayout().signs.find((x) => x.id === n.sign);
  if (!s) return undefined;
  const f = DIRS[s.face];
  const [x, z] = [s.rest.x + f.z * SIDE * n.side - f.x * AHEAD, s.rest.z - f.x * SIDE * n.side - f.z * AHEAD];
  return { x, z, yaw: yawOf(s.rest.x - x, s.rest.z - z) };
}

/** Where one goes to speak with someone: beside them, or to the step before their door. One who waits at a place (2026-12-28) can have several, one after the other: with the game, the one that is theirs now. */
export function speakerPlace(id: string, g?: Game): { x: number; z: number } | undefined {
  if (g && isAway(g, id)) return undefined; // (lost out of one's care, or given up: they are nowhere)
  const behind = shutIn(id);
  if (behind) return shutInSpot(id)?.step;
  if (isPlaceFolk(id)) return personSpot(id, g);
  const n = npcDef(id);
  return n && npcPlace(n);
}

/** Puts everyone in the world (those a roster ally speaks for come with the ally: `voice`). */
export function spawnNpcs(g: Game): void {
  const c = g.ecs.c;
  for (const n of [...NPCS, ...TRADERS]) { // and the trader at every second sign (data/traders.ts)
    if (n.creature) continue;
    const at = npcPlace(n);
    if (!at) continue;
    const e = g.ecs.spawn();
    const pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
    c.transform.set(e, { pos, prev: { ...pos }, yaw: at.yaw, prevYaw: at.yaw });
    c.body.set(e, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
    c.model.set(e, `${NPC_PREFIX}${n.id}`);
    c.npc.set(e, n.id);
  }
  for (const s of SHUT_INS) { // and, last, those behind their doors: at the door itself, heard and never seen
    const door = shutInSpot(s.id)?.place;
    if (!door) continue;
    const e = g.ecs.spawn();
    const pos = { x: door.x, y: g.world.ground(door.x, door.z), z: door.z };
    c.transform.set(e, { pos, prev: { ...pos }, yaw: door.yaw, prevYaw: door.yaw });
    c.body.set(e, { radius: 0.05, height: 1.8, aimHeight: 1.6, fixed: true });
    c.npc.set(e, s.id);
  }
}

/** Takes whoever was lost, or given up, out of the world (careKept.ts): at once where a game is begun or loaded; in play (placeFolk.ts) as soon as nobody could see it, if whoever told of it has not done so already. */
export function takeGone(g: Game, may: (e: Entity) => boolean = () => true): void {
  for (const [e, id] of [...g.ecs.c.npc]) if (isAway(g, id) && e !== g.player.listening && may(e)) g.ecs.despawn(e);
}

/** A creature just risen: if someone speaks through it (round 12: the Cavern's priests), E beside it talks with them. */
export function voice(g: Game, e: Entity, roster: string): void {
  const n = NPCS.find((x) => x.creature === roster);
  if (n) g.ecs.c.npc.set(e, n.id);
}

/** Whoever has no topics: what they say is put together as they are spoken with (the tall man's: tallManSays.ts). */
const NOTHING: Topic = { lines: [] };

/** What they would talk about now: what they say instead of the rest, while it holds (data/asks/types.ts `Asks.instead`); else the first of their topics that holds, else the last. */
export const topicOf = (g: Game, n: Speaker): Topic => [...(asksOf(n.id)?.instead ?? []), ...n.topics].find((t) => stands(g, t, n.id)) ?? n.topics[n.topics.length - 1] ?? NOTHING;

/** Their thanks, once, after what they asked was done. */
function thanksOf(g: Game, n: Speaker): readonly string[] {
  const key = `thanks:${n.id}`;
  const told = g.overworld?.told;
  if (isGone(g, n.id) || !n.thanks || !told || told.has(key) || !isDone(g, n.thanks.quest)) return [];
  told.add(key);
  return n.thanks.lines;
}

/**
 * What they have to say of somebody they sent one to, or would have sent one to: once, when it is over, by what was decided (data/placePeople/types.ts
 * `Lead.after`). It is said of their own accord, and goes by meetings as a remark does (remarks.ts): one at a meeting, never at the first, and
 * never of what was only just done with them. Nor of somebody they would not have spoken of yet (what their own list waits for, this waits for too),
 * unless it was to them that the thing was brought.
 */
function sequelOf(g: Game, id: string): readonly string[] {
  const ow = g.overworld;
  if (!ow || firstMeeting(g, id) || sameMeeting(g, id)) return [];
  for (const p of leadsOf(id)) {
    const key = `thanks:${id}:${p.quest}`;
    const lead = p.leads.find((l) => l.by === id)!;
    if (ow.told.has(key) || !isDone(g, p.quest)) continue;
    const sends = lead.asks.find((q) => q.starts === p.quest)?.when ?? [];
    const has = p.tale.stages.some(({ goal }) => goal.kind === 'lay' && goal.at.some((l) => l.kind === 'with' && l.npc === id && ow.told.has(laidKey(goal.thing, l.id))));
    if (!has && !sends.every((w) => w.quest === p.quest || holds(g, w))) continue;
    const said = lead.after.find((s) => stands(g, s, id));
    if (!said) continue;
    ow.told.add(key);
    wordWith(g, id);
    return said.lines;
  }
  return [];
}

/** Talks with them: what they say goes to the dialogue (the Talked event). */
export function talk(g: Game, id: string): void {
  const n = speakerDef(id);
  if (!n || isAway(g, id)) return;
  if ((isPlaceFolk(id) || isHim(id)) && hunted(g)) { // (2026-12-28: a talk shelters, and among a place's guard that would win every fight. A sign refuses its rest for the same reason; at the signs and the doors it is as it was)
    g.events.emit('TalkRefused', { npc: id, why: 'hunted' });
    return;
  }
  talkBegins(g);
  caughtUp(g, id);
  const topic = topicOf(g, n);
  const unready = topic.unready && horrorGrade(g, topic.unready.boss) !== 'within' ? topic.unready.lines : [];
  const own = [...thanksOf(g, n), ...sequelOf(g, id)];
  const remark = remarkNow(g, id); // (of their own accord, once: before what is on their mind; not where they have had a word on somebody they sent one to)
  const lines = [...own, ...(remark?.lines ?? []), ...(isHim(id) ? hisLines(g, id, !!remark) : []), ...topic.lines, ...unready, ...careWaits(g, id)];
  const page = topic.page ?? remark?.page; // (one opens at the end of a talk; the other lies in the journal)
  talked(g, id, topic.leaves);
  if (topic.starts) asked(g, topic.starts, id);
  if (topic.keeps) {
    g.overworld?.told.add(topic.keeps);
    wordWith(g, id); // (what is said only once is a word that matters)
  }
  if (topic.page) g.overworld?.told.add(handedKey(id, topic.page.title));
  greet(g, id);
  g.overworld?.met.add(oneOf(id));
  g.player.listening = npcEntity(g, id) ?? null; // turned to them, the camera framing them (round 12) until the hand turns it (round 68)
  g.player.glance = false;
  const rumor = n.voice || isStranger(id) || isGone(g, id) || shutIn(id) || isPlaceFolk(id) ? undefined : rumorFor(g, id); // unrecorded world news is a written note after the voiced conversation (the trader at the lamps brings none: Morgan has told it; nor does one who never goes out)
  g.events.emit('Talked', { npc: id, name: n.name, title: n.title, lines, ...(page && { page }), ...(n.voice && { voice: n.voice }), ...(rumor && { rumor }), ...(n.shop && { shop: n.shop }) });
}

/** Each step: the one talked with turns to the investigator, the others back toward where they rise (round 12). */
export function npcSystem(g: Game, dt: number): void {
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const [e, id] of g.ecs.c.npc) {
    const tr = g.ecs.c.transform.get(e)!;
    const n = npcDef(id);
    if (!n) continue; // (behind a door; or one who waits at a place, whose turning is npcLife.ts's)
    if (e === g.player.listening && atAct(g, e)) continue; // at their act, they keep to it while spoken with
    if (n.creature && e !== g.player.listening) continue; // a creature's own brain turns it
    if (e !== g.player.listening && managed(g, e)) continue; // and one who lives a round turns as it walks (npcLife.ts; round 26)
    const want = e === g.player.listening ? yawOf(me.x - tr.pos.x, me.z - tr.pos.z) : npcPlace(n)?.yaw;
    tr.prevYaw = tr.yaw;
    if (want !== undefined) tr.yaw = turnToward(tr.yaw, want, TURN * dt);
  }
}

/** The entity standing for an NPC. */
export const npcEntity = (g: Game, id: string): Entity | undefined => [...g.ecs.c.npc].find(([, x]) => x === id)?.[0];
