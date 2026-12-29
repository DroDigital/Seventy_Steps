/**
 * What the free hand does for the errands of those who wait (2026-12-28; data/quests.ts `lay` and `visit`, docs/THOSE_WHO_WAIT.md 4): a thing
 * carried is set down at one of the spots it may be set down at, or put under a door, and something is done at a spot a quest sends one to. E
 * takes it as it takes a sign or a person (checkpoints.ts). It is an act of the body and no word in a list: the investigator goes up to it,
 * knocks where it is a door, goes down on one knee (or reaches, where the place for it is as high as his hands), and only then is it done. A
 * step away, a blow or any other press before that calls it off, and nothing is lost by it. (A thing that is given to somebody is a line of
 * their talk: answers.ts.)
 *
 * What is kept: `laidKey` and the spot's deed, or `visitKey`; the stage waiting for it closes at once (quests.ts). What the investigator then
 * sees is written, and never spoken (ui/hud.ts, by the events Laid and Visited). Pure: no Three.js.
 */

import { distXZ, wrapAngle, yawOf, type XZ } from '../core/geom';
import { story, t } from '../core/i18n';
import type { Button, InputFrame } from '../core/input';
import { ERRANDS } from '../data/errands';
import { laidKey } from '../data/outsideKeys';
import { QUESTS, type LayAtDoor, type LayAtSpot, type LaySpot, type Spot } from '../data/quests';
import { PLAYER, SHUT_IN } from '../data/tuning';
import { resolveCapsule } from '../world/colliders';
import { layDoor } from '../world/layDoors';
import { startMove } from './actions';
import type { Game } from './components';
import { stands } from './conditions';
import { deed } from './outsideness';
import { aloudNow, leftNow, sayAloud, takeLeft, type Aloud, type Left } from './sayAloud';
import { laid, visited } from './quests';
import { spotAt, spotsLeft, standOn, visit, VISIT, type Visit } from './visits';

/** Something the hand can do at a place now. */
export interface Hand {
  kind: 'lay' | 'door' | 'visit' | 'aloud' | 'left'; // (the two last are of nobody's quest: what is said aloud where somebody stood, and what one of the lost has left there: sayAloud.ts)
  quest: string;
  id: string; // the spot's
  press: string; // the prompt's words, in English
  at: XZ; // what it is done to: the spot, or the foot of the door
  stand?: XZ; // where one stands to do it, where that is one place: the step before a door
  yaw?: number; // and the way one faces there
  up: number; // metres over the ground
  thing?: string; // what is set down
  deed?: string;
  spot?: Spot; // what is looked to, on a visit
  aloud?: Aloud;
  left?: Left;
}

const REACH = {
  arm: 0.62, // metres from a spot at which one kneels or reaches to it
  most: 1.7, // ...and the most, where the thing itself keeps one off
  stuck: 14, // frames without a step nearer after which one is as near as one gets
  step: 0.004, // metres that count as one
  there: 0.05, // metres from the step of a door, and radians from it, at which one is before it
  door: 0.3, // metres from it at which the knuckles still come to the wood
  halt: 0.35, // metres short of it from which one slows
  high: 0.75, // metres over the ground from which a thing is reached to, standing: under it, one kneels
} as const;

/** The act itself, in frames. */
const ACT = {
  knelt: 58, // from the first bend of the knee until the hand is at the ground (render/playerBearing.ts: he is down in .95 s)
  rise: 22, // and until he gets up again
  reached: 22, // of the move of a hand at a thing breast high (data/moves.ts `unbar`)
  heard: 13, // after the last rap, before the hand goes to the sill
  sprung: 3, // after a rap, as the hand springs back from the wood: from there it can go on as after any other (tools/player/clips/items.py `knock`)
  drawn: 5, // before a rap, with the hand drawn back for it: so it waits between one time of raps and the next
  between: 18, // for so long
} as const;

/** How he knocks with a thing, in raps, where whoever gave it told him how: three and then two (data/placePeople/ed.ts). Else as at any door, three. */
const RAPS: Readonly<Record<string, readonly number[]>> = { last_letter: [3, 2] };

const LOOK = 0.1; // metres between the places looked at along a way
const SQUARE = [0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.2, 3.6, 4]; // metres straight out before a door: between its porch's posts and past them (knock.ts has the same)

/** The door or the spot a thing may be set down at. */
function handAt(quest: string, thing: string, l: LaySpot & (LayAtSpot | LayAtDoor)): Hand | null {
  const what = { quest, id: l.id, press: l.press, thing, ...(l.deed && { deed: l.deed }) };
  if (l.kind === 'spot') {
    const at = spotAt(l);
    return at && { ...what, kind: 'lay', at, up: l.up ?? 0 };
  }
  const door = layDoor(l.region, thing, l.id);
  return door ? { ...what, kind: 'door', at: door.wood, stand: door.step, yaw: wrapAngle(door.yaw + Math.PI), up: 0 } : null;
}

/** All that the hand can do now for the quests under way, wherever it is: what may be set down, as far as its conditions hold, and the spots that ask a press. */
export function handsNow(g: Game): Hand[] {
  const out: Hand[] = [];
  for (const [quest, stage] of g.overworld?.quests ?? []) {
    const goal = QUESTS[quest]?.stages[stage]?.goal;
    if (goal?.kind === 'lay') for (const l of goal.at) if (l.kind !== 'with' && stands(g, l)) out.push(...[handAt(quest, goal.thing, l)].flatMap((h) => h ?? []));
    if (goal?.kind !== 'visit') continue;
    for (const spot of spotsLeft(g, quest, goal)) {
      const at = spot.press === undefined ? null : spotAt(spot);
      if (at) out.push({ kind: 'visit', quest, id: spot.id, press: spot.press!, at, up: spot.up ?? 0, spot });
    }
  }
  const left = leftNow(g);
  for (const x of left) out.push({ kind: 'left', quest: 'left', id: x.thing, press: t('hud.takeUp', { name: story(ERRANDS[x.thing]!.name) }), at: x.at, up: 0, left: x });
  aloudNow(g).forEach((x, i) => {
    if (left.some((l) => distXZ(l.at, x.at) < 1)) return; // (what lies there is taken up first)
    out.push({ kind: 'aloud', quest: 'aloud', id: `${x.deed}.${i}`, press: t('hud.sayAloud'), at: x.at, up: 0, aloud: x });
  });
  return out;
}

/** What is seen when `thing` is set down at `spot`: the investigator's own words, in English. Undefined where nothing is written, or where it was given to somebody. */
export function laidWords(thing: string, spot: string): string | undefined {
  for (const q of Object.values(QUESTS)) {
    for (const { goal } of q.stages) {
      const l = goal.kind === 'lay' && goal.thing === thing ? goal.at.find((x) => x.id === spot) : undefined;
      if (l) return l.kind === 'with' ? undefined : l.seen;
    }
  }
  return undefined;
}

/** The act under way. */
interface Doing {
  hand: Hand;
  part: 'go' | 'knock' | 'act' | 'up';
  frame: number; // of the part
  free: boolean; // the stick, pushed as it was asked for, has been let go since: pushed again, it is a change of mind
  raps: number[]; // the raps still to give, a number for each time he knocks
  wait: number; // frames his hand still waits by the wood before the next
  near: number; // how near he has come, and
  still: number; // for how many frames he has come no nearer
  off: () => void; // no blow is listened for any more
}

const doing = new WeakMap<Game, Doing>();

/** Whether the hand is at something: on the way to it, knocking, or down on one knee. */
export const handBusy = (g: Game): boolean => doing.has(g);

/** Lets it be. `body`: what his body was at for it is broken off. */
function letBe(g: Game, body: boolean): void {
  const d = doing.get(g);
  if (!d) return;
  d.off();
  doing.delete(g);
  g.player.kneeling = null;
  const a = g.ecs.c.actor.get(g.player.id)!;
  if (body && (a.move === 'knock' || a.move === 'unbar')) Object.assign(a, { move: null, frame: 0 });
}

/** Sets the investigator to `hand`. */
export function layHand(g: Game, hand: Hand): void {
  if (doing.has(g) || g.player.knock) return;
  const p = g.player;
  p.listening = p.kneeling = null;
  const off = g.events.on('Hit', ({ target, damage, lingering }) => void (target === p.id && damage > 0 && !lingering && doing.get(g)?.part !== 'up' && letBe(g, true)));
  doing.set(g, { hand, part: 'go', frame: 0, free: false, raps: hand.kind === 'door' ? [...(RAPS[hand.thing ?? ''] ?? [3])] : [], wait: 0, near: Infinity, still: 0, off });
}

/** What may be pressed meanwhile without a change of mind (knock.ts has the same). */
const SAME_MIND: readonly Button[] = ['interact', 'salt'];

/** Whether the hand has thought better of it: any other press, a stick pushed afresh, or one never let go and pushed away. */
function thinksBetter(g: Game, input: InputFrame, d: Doing, toward: number): boolean {
  if (d.part === 'go' && d.frame === 0) return false; // (the press that asked for it)
  if (input.held.block || (Object.keys(input.pressed) as Button[]).some((b) => input.pressed[b] && !SAME_MIND.includes(b))) return true;
  if (Math.hypot(input.moveX, input.moveY) <= 0.1) d.free = true;
  else if (d.free) return true;
  else return Math.cos(g.camera.yaw - Math.atan2(input.moveX, input.moveY) - toward) < -0.2;
  return false;
}

/** Whether nothing stands in the straight way from `from` to `to`. */
function wayOpen(g: Game, from: XZ, to: XZ): boolean {
  const n = Math.ceil(distXZ(from, to) / LOOK);
  for (let i = 1; i <= n; i++) {
    const [x, z] = [from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n];
    const p = { x, y: g.world.ground(x, z), z };
    resolveCapsule(g.world, p, PLAYER.radius, PLAYER.height);
    if (Math.hypot(p.x - x, p.z - z) > 0.02) return false;
  }
  return true;
}

/** Where to make for: the step of a door (round a porch's post, if one stands in the way), or the spot itself. */
function wayTo(g: Game, h: Hand, from: XZ): XZ {
  if (!h.stand || wayOpen(g, from, h.stand)) return h.stand ?? h.at;
  const out = h.yaw! + Math.PI;
  const before = SQUARE.map((m) => ({ x: h.stand!.x + Math.sin(out) * m, z: h.stand!.z + Math.cos(out) * m }));
  return before.find((p) => wayOpen(g, from, p)) ?? h.stand;
}

/** It is done: kept, its deed with it, and said. */
function done(g: Game, h: Hand): void {
  if (h.aloud) return void sayAloud(g, h.aloud);
  if (h.left) return void takeLeft(g, h.left);
  if (h.spot) {
    visit(g, h.quest, h.spot);
    visited(g, h.quest);
    return;
  }
  g.overworld!.told.add(laidKey(h.thing!, h.id));
  g.events.emit('Laid', { thing: h.thing!, spot: h.id, at: { x: h.at.x, y: g.world.ground(h.at.x, h.at.z) + h.up, z: h.at.z } }); // (first: what the quest and the deed then say waits behind the line of what was seen)
  if (h.deed) deed(g, h.deed);
  laid(g, h.thing!);
}

/** The last of the way. True once he is there; it lets be what cannot be come to. */
function walk(g: Game, d: Doing): boolean {
  const c = g.ecs.c;
  const [m, tr] = [c.mover.get(g.player.id)!, c.transform.get(g.player.id)!];
  const h = d.hand;
  const goal = h.stand ?? h.at;
  const off = distXZ(goal, tr.pos);
  const stop = h.stand ? REACH.there : REACH.arm;
  const aim = off < REACH.halt && h.yaw !== undefined ? h.yaw : yawOf(goal.x - tr.pos.x, goal.z - tr.pos.z);
  const facing = off < 1e-3 ? 0 : Math.abs(wrapAngle(aim - tr.yaw));
  d.still = off < d.near - REACH.step ? 0 : d.still + 1;
  d.near = Math.min(d.near, off);
  const kept = !h.stand && d.still > REACH.stuck && off <= REACH.most; // (the thing itself is in the way: a table, a well's rim)
  if ((off <= stop || kept) && facing <= (h.stand ? REACH.there : 0.2)) return true;
  if (d.frame >= SHUT_IN.give) {
    if (off <= (h.stand ? REACH.door : REACH.most)) return true;
    letBe(g, false);
    return false;
  }
  const to = wayTo(g, h, tr.pos);
  const far = distXZ(to, tr.pos) || 1;
  const pace = off <= stop || kept ? 0 : SHUT_IN.pace * Math.min(1, 0.25 + (off - (h.stand ? 0 : REACH.arm)) / REACH.halt);
  m.vx = ((to.x - tr.pos.x) / far) * pace;
  m.vz = ((to.z - tr.pos.z) / far) * pace;
  m.face = to === goal ? aim : yawOf(to.x - tr.pos.x, to.z - tr.pos.z);
  return false;
}

/** The next part of it: another time of raps, the act, or getting up. */
function begin(g: Game, d: Doing, part: Doing['part']): void {
  const a = g.ecs.c.actor.get(g.player.id)!;
  [d.part, d.frame] = [part, 0];
  if (part === 'knock') startMove(a, 'knock');
  else if (part === 'act') {
    if (a.move === 'knock') Object.assign(a, { move: null, frame: 0 }); // (his hand goes from the wood to the sill)
    if (d.hand.up >= REACH.high) startMove(a, 'unbar');
  }
}

/** Knuckles on the wood. True when the last time of raps has been given, and heard. */
function knocking(g: Game, d: Doing): boolean {
  const a = g.ecs.c.actor.get(g.player.id)!;
  const raps = a.moves.knock.raps!;
  const y = g.ecs.c.transform.get(g.player.id)!.pos.y;
  if (!a.frozen && raps.includes(a.frame)) g.events.emit('Knocked', { npc: `${d.hand.quest}.${d.hand.id}`, at: { x: d.hand.at.x, y: y + 1.45, z: d.hand.at.z }, nth: raps.indexOf(a.frame) });
  const last = raps[raps.length - 1]!;
  const next = raps[raps.length - (d.raps[1] ?? 0)]; // the rap of the clip that the next time begins with: its last ones are given again
  if (next !== undefined && a.frame >= last + ACT.sprung) {
    d.raps.shift();
    d.wait = ACT.between;
    a.frame = next - ACT.drawn - 2;
  } else if (d.wait > 0 && a.frame >= firstRap(raps, d) - ACT.drawn) {
    d.wait--;
    a.frame = firstRap(raps, d) - ACT.drawn;
  }
  return d.raps.length === 1 && a.frame >= last + ACT.heard;
}

/** The rap of the clip that the time of raps he is at begins with. */
const firstRap = (raps: readonly number[], d: Doing): number => raps[raps.length - d.raps[0]!]!;

/** One step of it. Runs after the hand's own control, which it stands in for (checkpoints.ts). */
export function layingSystem(g: Game, input: InputFrame): void {
  const d = doing.get(g);
  if (!d) return;
  const c = g.ecs.c;
  const p = g.player;
  const [a, m, tr] = [c.actor.get(p.id)!, c.mover.get(p.id)!, c.transform.get(p.id)!];
  const h = d.hand;
  const own = d.part === 'knock' ? 'knock' : d.part === 'act' && h.up >= REACH.high ? 'unbar' : null;
  const toward = h.yaw ?? yawOf(h.at.x - tr.pos.x, h.at.z - tr.pos.z);
  if (g.cutscene || p.falling || p.mount.active || p.gatePass || p.fogPass || a.move !== own || g.coop?.reviving) { // (the last: his hands are the companion's now, coopLife.ts)
    letBe(g, false);
    return;
  }
  if (d.part === 'up') { // it is done: he gets up when he likes
    if (++d.frame > ACT.rise || Math.hypot(input.moveX, input.moveY) > 0.1 || Object.values(input.pressed).some(Boolean)) letBe(g, false);
    else p.kneeling = { x: h.at.x, z: h.at.z };
    return;
  }
  if (thinksBetter(g, input, d, toward)) {
    letBe(g, true);
    return;
  }
  d.frame++;
  if (d.part === 'go') {
    if (!walk(g, d)) return;
    begin(g, d, h.kind === 'door' ? 'knock' : 'act');
  }
  Object.assign(m, { vx: 0, vz: 0, face: toward });
  if (d.part === 'knock') {
    if (!knocking(g, d)) return;
    begin(g, d, 'act');
  }
  const reach = h.up >= REACH.high;
  if (!reach) p.kneeling = { x: h.at.x, z: h.at.z };
  if (d.frame < (reach ? ACT.reached : ACT.knelt)) return;
  if (h.spot?.hold && !stayed(g, h)) return;
  done(g, h);
  if (reach) letBe(g, false); // (his arm finishes what it is at)
  else begin(g, d, 'up');
}

/** A spot that is knelt at for a while: a look more every half second, as at one that is only stood at. */
function stayed(g: Game, h: Hand): boolean {
  const goal = QUESTS[h.quest]!.stages[g.overworld!.quests.get(h.quest)!]!.goal as Visit;
  return g.frame % (VISIT.every * 60) === 0 && standOn(g, h.quest, goal, h.spot!);
}
