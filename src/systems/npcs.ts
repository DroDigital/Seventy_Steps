/**
 * The people met in the dream (playtest round 1): each stands beside their Elder Sign, turned
 * toward where the investigator rises there, and E beside one talks with them. They say the first
 * of their topics whose conditions hold (data/npcs.ts); talking closes the quest stages waiting on
 * them (quests.ts), then the topic may begin a quest. Nothing hunts them and nothing can hurt them.
 * A roster ally may speak for someone (round 12: Nasht & Kaman-Thah): it is talked with where it stands.
 * 2026-12-27: those shut in behind their doors (data/shutIns.ts) are spoken with in the same way, at the step of their
 * house: there is nobody there to see, so they have a place and no model. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { turnToward, yawOf, type XZ } from '../core/geom';
import type { Place } from '../data/arena';
import { NPCS, TRADERS, npcDef, type NpcDef, type Speaker, type Topic, type When } from '../data/npcs';
import { SHUT_INS, shutIn } from '../data/shutIns';
import { speakerDef } from '../data/speakers';
import { worldLayout } from '../world/placements';
import { shutInSpot } from '../world/shutInAt';
import { DIRS } from '../world/worldMap';
import { actFor } from './actFor';
import type { Game } from './components';
import { atAct, managed } from './npcLife';
import { rumorFor } from './omens';
import { asked, isDone, stageOf, talked, UNSTARTED } from './quests';
import { QUESTS } from '../data/quests';
import { horrorGrade } from './threat';

export const NPC_PREFIX = 'npc:';
const SIDE = 3.8; // metres beside the rising point (out of reach from it: talking is a step away)
const AHEAD = 1; // ...and toward the sign
const TURN = 4; // radians a second they turn to the one talking with them

/** Where an NPC stands: beside their sign's rising point, facing it; or at the place the story gives them (data/npcActs.ts `post`). */
export function npcPlace(n: NpcDef): Place | undefined {
  const post = actFor(n.id)?.post; // a place of their own, not by the sign
  if (post) return { x: post.x, ...(post.y !== undefined && { y: post.y }), z: post.z, yaw: post.yaw };
  const s = worldLayout().signs.find((x) => x.id === n.sign);
  if (!s) return undefined;
  const f = DIRS[s.face];
  const [x, z] = [s.rest.x + f.z * SIDE * n.side - f.x * AHEAD, s.rest.z - f.x * SIDE * n.side - f.z * AHEAD];
  return { x, ...(s.rest.y !== undefined && { y: s.rest.y }), z, yaw: yawOf(s.rest.x - x, s.rest.z - z) };
}

/** Where one goes to speak with someone: beside them, or to the step before their door. */
export function speakerPlace(id: string): XZ | undefined {
  const behind = shutIn(id);
  if (behind) return shutInSpot(id)?.step;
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
    const pos = { x: at.x, y: g.world.ground(at.x, at.z, at.y), z: at.z };
    c.transform.set(e, { pos, prev: { ...pos }, yaw: at.yaw, prevYaw: at.yaw });
    c.body.set(e, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
    c.model.set(e, `${NPC_PREFIX}${n.id}`);
    c.npc.set(e, n.id);
  }
  for (const s of SHUT_INS) { // and, last, those behind their doors: at the door itself, heard and never seen
    const door = shutInSpot(s.id)?.place;
    if (!door) continue;
    const e = g.ecs.spawn();
    const pos = { x: door.x, y: g.world.ground(door.x, door.z, door.y), z: door.z };
    c.transform.set(e, { pos, prev: { ...pos }, yaw: door.yaw, prevYaw: door.yaw });
    c.body.set(e, { radius: 0.05, height: 1.8, aimHeight: 1.6, fixed: true });
    c.npc.set(e, s.id);
  }
}

/** A creature just risen: if someone speaks through it (round 12: the Cavern's priests), E beside it talks with them. */
export function voice(g: Game, e: Entity, roster: string): void {
  const n = NPCS.find((x) => x.creature === roster);
  if (n) g.ecs.c.npc.set(e, n.id);
}

function holds(g: Game, w: When): boolean {
  const s = stageOf(g, w.quest);
  const n = QUESTS[w.quest]?.stages.length ?? 0;
  return w.at === 'unstarted' ? s === UNSTARTED : w.at === 'done' ? s >= n : s === w.at;
}

/** What they would talk about now. */
export function topicOf(g: Game, n: Speaker): Topic {
  const slain = (t: Topic): boolean => (t.slain === undefined ? [] : [t.slain].flat()).every((id) => !!g.overworld?.slain.has(`boss:${id}`));
  const ok = (t: Topic): boolean => (t.when ?? []).every((w) => holds(g, w)) && (!t.has || g.player.laudanum > 0) && slain(t);
  return n.topics.find(ok) ?? n.topics[n.topics.length - 1];
}

/** Their thanks, once, after what they asked was done. */
function thanksOf(g: Game, n: Speaker): readonly string[] {
  const key = `thanks:${n.id}`;
  const told = g.overworld?.told;
  if (!n.thanks || !told || told.has(key) || !isDone(g, n.thanks.quest)) return [];
  told.add(key);
  return n.thanks.lines;
}

/** Talks with them: what they say goes to the dialogue (the Talked event). */
export function talk(g: Game, id: string): void {
  const n = speakerDef(id);
  if (!n) return;
  const topic = topicOf(g, n);
  const unready = topic.unready && horrorGrade(g, topic.unready.boss) !== 'within' ? topic.unready.lines : [];
  const lines = [...thanksOf(g, n), ...topic.lines, ...unready];
  talked(g, id, topic.leaves);
  if (topic.starts) asked(g, topic.starts, id);
  g.overworld?.met.add(id);
  g.player.listening = npcEntity(g, id) ?? null; // turned to them, the camera framing them (round 12) until the hand turns it (round 68)
  g.player.glance = false;
  const rumor = n.voice || shutIn(id) ? undefined : rumorFor(g, id); // unrecorded world news is a written note after the voiced conversation (the trader at the lamps brings none: Morgan has told it; nor does one who never goes out)
  g.events.emit('Talked', { npc: id, name: n.name, title: n.title, lines, ...(n.voice && { voice: n.voice }), ...(rumor && { rumor }), ...(n.shop && { shop: n.shop }) });
}

/** Each step: the one talked with turns to the investigator, the others back toward where they rise (round 12). */
export function npcSystem(g: Game, dt: number): void {
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const [e, id] of g.ecs.c.npc) {
    const tr = g.ecs.c.transform.get(e)!;
    const n = npcDef(id);
    if (!n) continue; // (behind a door)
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
