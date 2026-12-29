/**
 * Zadok Allen's night at the end of the North Wharf (2026-12-29; docs/IN_YOUR_CARE.md 4.3; data/careFolk/zadok.ts, data/careNight.ts). He sits up until
 * one comes to him, lies down, and sleeps; and what comes for him comes by the planks and up out of the water: the civil man, who only asks; one in a
 * carter's apron; three, and the harbour lamp goes out in the middle of it; ten quiet seconds; and the two who let him sit by their stove. Then the
 * tide turns. As long as he is awake nobody lays a hand on him, and going off is a pause (care.ts): he wakes, sits up, and they are gone.
 *
 * Three times they have their hands on him, each time a step more of his trouble; then two of them take him by the heels, and at the edge he has his
 * arms round the bollard. That is his minute (careTrouble.ts). A blow on either of them, or a hand held out to him, and they let go. Else there is
 * hardly a splash. Pure: no Three.js, and no dice.
 */

import type { Entity } from '../core/ecs';
import { distXZ, turnToward, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import { CARE } from '../data/care';
import { CARE_FOES } from '../data/careFoes';
import { ZADOK_CARE } from '../data/careFolk/zadok';
import { CARE_NIGHT, WHARF } from '../data/careNight';
import { askedKey, heardKey, replyKey } from '../data/outsideKeys';
import { WORLD } from '../data/tuning';
import { inWindow, moveDef, startMove } from './actions';
import { careFar, careFewer, careInDanger, careStill, endCare } from './care';
import { beatOf, careBeat, endBeat } from './careBeat';
import { astray, comers, comes, dismiss, hauls, othersGo, isBeaten, letGo, lookAt, newCompany, sendHome, stillThere, takesHold, wantedAt, wayHome, type Comer } from './careFoes';
import { beginMinute, mend, mendedAt, troubled, worsen } from './careTrouble';
import { nobodySees, setCare } from './careWalk';
import { hushCare, sayLines, stillSpeaking, tellCare } from './careWords';
import { speakerDef } from '../data/speakers';
import { hitCentre } from './combat';
import type { CareState, Game } from './components';
import type { GameEvents } from './gameEvents';
import { outsideStage } from './outsideness';
import { unseen } from './placeFolk';
import { standingPilots } from './seats';

const DEF = ZADOK_CARE;
const FOE = 'innsmouth_hybrid';
const CIVIL = 'civil_man';
const dist = (a: XZ, b: XZ): number => distXZ(a, b);

/** Where the night is. Before `water` he is awake; what comes after it goes on from there when he has been woken by one's going off. */
export type Hour = 'sits' | 'greets' | 'water' | 'civil' | 'apron' | 'breath' | 'three' | 'quiet' | 'firemen' | 'tide';

interface Civil {
  e: Entity;
  way: XZ[]; // the points still before him
  does: 'comes' | 'stands' | 'hat' | 'goes';
  t: number;
  speed: number; // m/s, gathering way and easing off
}

interface Night {
  hour: Hour;
  next: Hour; // where it goes on, when he has lain down again
  t: number; // seconds of this hour
  spoken: number; // which of its words have been said
  begun: Set<Hour>; // waves that have set out since he last lay down
  lain: number; // seconds he has been lying
  awake: number; // seconds he will still sit there, woken
  woken: number; // times something woke him
  back: number | null; // seconds since they let go of him, until he is in his place again...
  seated: number | null; // ...and since he has been sitting there
  heels: number | null; // seconds since two of them went for his heels...
  two: Entity[]; // ...and which two
  civil?: Civil;
  climbs: Map<Entity, number>; // whoever comes up out of the water, and the seconds he has been at it
  lamp: number; // seconds until the harbour lamp goes out; -1: it is out; Infinity: it burns
  over: number; // seconds since it was all over
  shown: boolean; // what he sees as he gives him up has been shown (render/careSea.ts)
  seaward: number; // ...and which way he looks meanwhile
  breath: number; // seconds of the breath he is at, asleep
  from: V3 | null; // where he went over the edge from
}

const nights = new WeakMap<CareState, Night>();
const nightOf = (care: CareState): Night => nights.get(care) ?? nights.set(care, {
  hour: 'sits', next: 'water', t: 0, spoken: 0, begun: new Set(), lain: 0, awake: 0, woken: 0, back: null, seated: null, heels: null, two: [], climbs: new Map(), lamp: Infinity, over: 0, shown: false, seaward: 0, breath: 0, from: null,
}).get(care)!;

/** The night as it is, for whoever draws it, hears it or asks after it; null when there is none. */
export const nightNow = (g: Game): Readonly<Night> | null => (g.care?.id === 'zadok' ? nightOf(g.care) : null);

const enter = (n: Night, hour: Hour): void => void ([n.hour, n.t, n.spoken] = [hour, 0, 0]);
const told = (g: Game, key: string): boolean => !!g.overworld?.told.has(key);

/** Whether he sleeps: he lies, nobody has hold of him, and nothing has woken him. */
export function snores(g: Game): boolean {
  const care = g.care;
  if (care?.id !== 'zadok' || care.over || careStill(g) !== null) return false;
  const n = nightOf(care);
  return n.lain >= CARE_NIGHT.lies && n.awake <= 0 && n.back === null && care.trouble === 0 && care.minute === null;
}

/** Whether the civil man has had his answer, in this journey: he does not ask twice. */
const answered = (g: Game): boolean => ['drunk', 'asleep'].some((r) => told(g, replyKey(CIVIL, 'jury', r)));

const sound = (g: Game, what: GameEvents['CareSound']['what'], at: XZ, y = g.world.ground(at.x, at.z)): void => g.events.emit('CareSound', { what, at: { x: at.x, y, z: at.z } });

// --- the civil man -----------------------------------------------------------------------------------------------------------------------------

function civilAt(g: Game, n: Night, at: XZ, way: readonly XZ[]): void {
  const c = g.ecs.c;
  const e = g.ecs.spawn();
  const to = way[0] ?? WHARF.lies;
  const pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
  const yaw = yawOf(to.x - at.x, to.z - at.z);
  c.transform.set(e, { pos, prev: { ...pos }, yaw, prevYaw: yaw });
  c.body.set(e, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
  c.model.set(e, `npc:${CIVIL}`);
  n.civil = { e, way: way.map((p) => ({ ...p })), does: way.length ? 'comes' : 'stands', t: 0, speed: 0 };
  if (!way.length) careBeat(g, e, 'stands');
}

function civilStep(g: Game, n: Night, dt: number): void {
  const man = n.civil;
  const tr = man && g.ecs.c.transform.get(man.e);
  if (!man || !tr) return;
  man.t += dt;
  if (man.does === 'stands') {
    if (!g.ecs.c.npc.has(man.e) && !answered(g)) g.ecs.c.npc.set(man.e, CIVIL);
    if (answered(g) && !g.sheltered && g.player.listening === null) {
      g.ecs.c.npc.delete(man.e);
      careBeat(g, man.e, 'hat_on');
      [man.does, man.t] = ['hat', 0];
      return;
    }
    const pilot = standingPilots(g)[0];
    const me = pilot !== undefined ? g.ecs.c.transform.get(pilot)!.pos : WHARF.lies;
    const at = dist(me, tr.pos) < 5 ? me : WHARF.lies; // (he looks toward the sleeper, until somebody comes to him)
    tr.yaw = turnToward(tr.yaw, yawOf(at.x - tr.pos.x, at.z - tr.pos.z), 1.6 * dt);
    return;
  }
  if (man.does === 'hat') {
    if (man.t < CARE_NIGHT.hatOn) return;
    man.does = 'goes';
    man.way = [...WHARF.way].reverse().map((p) => ({ ...p }));
    man.way.push({ ...WHARF.town[0]! });
  }
  const to = man.way[0];
  if (!to) {
    if (man.does === 'comes') {
      [man.does, man.t, man.speed] = ['stands', 0, 0];
      careBeat(g, man.e, 'stands');
    }
    return;
  }
  const d = dist(tr.pos, to);
  const last = man.way.length === 1;
  const want = yawOf(to.x - tr.pos.x, to.z - tr.pos.z);
  tr.yaw = turnToward(tr.yaw, want, 2.6 * dt);
  const off = Math.abs(Math.atan2(Math.sin(want - tr.yaw), Math.cos(want - tr.yaw)));
  const goes = off > 1 ? 0 : Math.min(CARE_NIGHT.civil, last ? 0.25 + d * 1.4 : Infinity) * (1 - 0.5 * off);
  man.speed += Math.max(-2.4 * dt, Math.min(2.4 * dt, goes - man.speed));
  const step = Math.min(man.speed * dt, d);
  const [x, z] = [tr.pos.x + Math.sin(tr.yaw) * step, tr.pos.z + Math.cos(tr.yaw) * step];
  tr.pos = { x, y: g.world.ground(x, z), z };
  if (d < (last ? 0.12 : 0.6)) man.way.shift();
  if (man.does === 'goes' && Math.round(man.t / dt) % 15 === 0 && (!man.way.length || (dist(tr.pos, WHARF.shore) > 8 && unseen(g, tr.pos, 1.8)))) {
    endBeat(g, man.e);
    g.ecs.despawn(man.e);
    delete n.civil;
  }
}

/** Whether the planks are his no more. */
const cleared = (g: Game, n: Night): boolean => {
  const at = n.civil && g.ecs.c.transform.get(n.civil.e)?.pos;
  return !at || (n.civil!.does === 'goes' && dist(at, WHARF.shore) > CARE_NIGHT.cleared);
};

function civilGone(g: Game, n: Night): void {
  if (!n.civil) return;
  g.ecs.despawn(n.civil.e);
  delete n.civil;
}

// --- those who come ----------------------------------------------------------------------------------------------------------------------------

/** A place in the town that nobody can see, and that is far enough: they are seen to come, and never to appear. */
function fromTown(g: Game, k: number): XZ {
  const at = (p: XZ): V3 => ({ x: p.x, y: g.world.ground(p.x, p.z), z: p.z });
  const far = (p: XZ): boolean => standingPilots(g).every((id) => dist(g.ecs.c.transform.get(id)!.pos, p) >= CARE.noNearer);
  const all = WHARF.town.map((_, i) => WHARF.town[(i + k) % WHARF.town.length]!);
  return all.find((p) => far(p) && unseen(g, at(p), 1.8)) ?? all.find(far) ?? all[0]!;
}

const wave = (id: string): { who: readonly string[] } => DEF.waves!.find((w) => w.id === id)!;

/** One of a wave sets out, if he has not been beaten off already. */
function setsOut(g: Game, n: Night, id: string, k: number): void {
  if (isBeaten(g, id, k)) return;
  if (id === 'three' && k === 2) {
    const [from, , up] = WHARF.swims;
    const x = comes(g, FOE, id, k, from, [], { home: WHARF.town[1]! });
    if (!x) return;
    x.way = [{ ...up }]; // (he is on his way until he stands on the planks)
    n.climbs.set(x.e, -1);
    return;
  }
  const meek = id === 'firemen';
  const x = comes(g, FOE, id, k, fromTown(g, k), WHARF.way, meek ? { meek, hp: CARE_NIGHT.meekHp } : {});
  if (x && meek) g.ecs.c.npc.set(x.e, DEF.others!.firemen!.who);
}

/** A wave comes: those of it who were not beaten off. After three falls one fewer, and nobody mentions it. */
function waveComes(g: Game, n: Night, id: 'apron' | 'three' | 'firemen'): void {
  const { who } = wave(id);
  const fewer = who.length > 2 ? careFewer(g) : 0;
  who.forEach((_, k) => {
    if (id === 'three' && k === 2) return; // (he comes by the water, and later)
    if (!(fewer && k === 1)) setsOut(g, n, id, k);
  });
  n.begun.add(n.hour);
  sound(g, 'boards', WHARF.shore);
}

/** He who swims in: at the water's face, along the end of the pier, and up over it. His feet are not on any ground until he stands on the planks. */
function swimStep(g: Game, n: Night, dt: number): void {
  const [, edge, up] = WHARF.swims;
  for (const [e, was] of [...n.climbs]) {
    const x = comers(g).get(e);
    const tr = g.ecs.c.transform.get(e);
    if (!x || !tr || x.does === 'hat' || x.does === 'goes') {
      n.climbs.delete(e);
      continue;
    }
    const water = WORLD.seaLevel - CARE_NIGHT.low;
    if (was < 0) {
      const d = dist(tr.prev, edge);
      const step = Math.min(d, CARE_NIGHT.swims * dt);
      const yaw = yawOf(edge.x - tr.prev.x, edge.z - tr.prev.z);
      tr.pos = { x: tr.prev.x + ((edge.x - tr.prev.x) / (d || 1)) * step, y: water, z: tr.prev.z + ((edge.z - tr.prev.z) / (d || 1)) * step };
      if (tr.prev.y < water - 1) tr.prev = { ...tr.pos };
      tr.yaw = yaw;
      if (d > 0.05) continue;
      n.climbs.set(e, 0);
      careBeat(g, e, 'climbs');
      sound(g, 'climbs', edge, WORLD.seaLevel);
      if (n.lamp === Infinity) n.lamp = CARE_NIGHT.climbs * 0.7;
      continue;
    }
    const t = was + dt;
    const k = Math.min(1, t / CARE_NIGHT.climbs);
    const [rise, over] = [Math.min(1, k / 0.72), Math.max(0, (k - 0.55) / 0.45)];
    const ease = (v: number): number => v * v * (3 - 2 * v);
    const deck = g.world.ground(up.x, up.z);
    tr.pos = { x: edge.x + (up.x - edge.x) * ease(over), y: water + (deck - water) * ease(rise), z: edge.z + (up.z - edge.z) * ease(over) };
    tr.yaw = turnToward(tr.yaw, yawOf(up.x - edge.x, up.z - edge.z), 4 * dt);
    if (k < 1) n.climbs.set(e, t);
    else {
      n.climbs.delete(e);
      endBeat(g, e);
      x.way = [];
    }
  }
}

/** In his minute the others of them come and wait on the planks, with their hats on. */
function othersWait(g: Game): void {
  let k = 0;
  for (const w of DEF.waves!) {
    w.who.forEach((_, i) => {
      if (isBeaten(g, w.id, i) || [...comers(g).values()].some((x) => x.wave === w.id && x.n === i)) return;
      const spot = WHARF.bystanders[k];
      if (spot) comes(g, FOE, w.id, i, fromTown(g, k), WHARF.way, { meek: true, idle: true, spot });
      k++;
    });
  }
}

// --- his sleep ---------------------------------------------------------------------------------------------------------------------------------

/** Something loud: a shot within earshot, or steel right beside his ear. */
function loud(g: Game, him: V3): boolean {
  const c = g.ecs.c;
  for (const id of standingPilots(g)) {
    const a = c.actor.get(id)!;
    const def = moveDef(a);
    const tr = c.transform.get(id)!;
    if (def?.shot && a.frame === def.shot.frame && dist(tr.pos, him) <= CARE.heard) return true;
    if (!def?.hit || !inWindow(def.hit.window, a.frame)) continue;
    const at = hitCentre(tr.pos, tr.yaw, def.hit, (a.frame - def.hit.window[0]) / (def.hit.window[1] - def.hit.window[0]));
    if (dist(at, { x: him.x + WHARF.head, z: him.z }) <= CARE_NIGHT.steel) return true;
  }
  return false;
}

/** He sits up, frightened, and nothing worse. */
function wakes(g: Game, n: Night, care: CareState): void {
  if (n.awake > 0) {
    n.awake = Math.max(n.awake, CARE_NIGHT.awake * 0.6);
    return;
  }
  const line = DEF.says.woken![Math.min(n.woken, DEF.says.woken!.length - 1)]!;
  n.woken++;
  n.awake = CARE_NIGHT.awake;
  careBeat(g, care.e, 'sits_up');
  sayLines(g, DEF.who, nameOf(), [line], true);
}

const nameOf = (): string => speakerDef(DEF.who)?.name ?? DEF.who;

function liesDown(g: Game, n: Night, care: CareState): void {
  [n.lain, n.back, n.seated] = [0, null, null];
  careBeat(g, care.e, 'lies');
}

/** They have let go of him, or never had: he comes to himself where he is, goes back to his place, sits a little, and lies down again. */
function helpedBack(g: Game, n: Night, care: CareState, dt: number): void {
  if (n.back === null) return;
  n.back += dt;
  if (n.seated !== null) {
    n.seated += dt;
    if (n.seated > CARE_NIGHT.helped && !stillSpeaking(g)) liesDown(g, n, care);
    return;
  }
  const him = g.ecs.c.transform.get(care.e)!;
  const away = dist(him.pos, WHARF.lies) > 0.3;
  if (away && n.back < CARE_NIGHT.freed + CARE_NIGHT.rises) keptThere(care, him);
  if (n.back < CARE_NIGHT.freed && away) careBeat(g, care.e, 'freed');
  else if (away) {
    endBeat(g, care.e);
    if (n.back > CARE_NIGHT.freed + CARE_NIGHT.rises) care.drawn = { ...WHARF.lies, pace: CARE_NIGHT.back };
  } else {
    delete care.drawn;
    careBeat(g, care.e, 'sits');
    n.seated = 0;
  }
}

// --- hands on him ------------------------------------------------------------------------------------------------------------------------------

/** Those who have him by the heels, the first of them the one who wanted him. */
const pullers = (g: Game): Comer[] => [...comers(g).values()].filter((x) => x.does === 'hauls');

function takenByTheHeels(g: Game, n: Night, care: CareState): void {
  const wanter = care.wanter !== undefined ? comers(g).get(care.wanter) : undefined;
  if (!wanter) return;
  n.heels = 0;
  hauls(wanter);
  const at = g.ecs.c.transform.get(care.e)!.pos;
  const others = [...comers(g).values()].filter((x) => x !== wanter && !x.idle && !x.way.length && x.does !== 'hat' && x.does !== 'goes' && x.turned <= 0);
  others.sort((a, b) => dist(g.ecs.c.transform.get(a.e)!.pos, at) - dist(g.ecs.c.transform.get(b.e)!.pos, at));
  if (others[0]) hauls(others[0]);
  n.two = pullers(g).map((x) => x.e);
}

/** Where each of the two stands who have him by the heels. */
const heelsAt = (him: XZ, k: number): XZ => {
  const way = WHARF.pulls[k]!;
  return { x: him.x + WHARF.heels * Math.cos(way), z: him.z - WHARF.heels * Math.sin(way) };
};

/** He is where they have him, and not where he sat: his own feet take him nowhere (care.ts, ownWay). */
const keptThere = (care: CareState, him: { pos: V3; yaw: number }): void => void (care.drawn = { x: him.pos.x, z: him.pos.z, yaw: him.yaw, pace: 0 });

/** They go to his feet, and then with him to the edge. There he has his arms round the bollard. */
function hauledStep(g: Game, n: Night, care: CareState, dt: number): void {
  if (n.heels === null) return;
  const two = pullers(g);
  const him = g.ecs.c.transform.get(care.e)!;
  if (two.length < n.two.length) { // (one of them has been struck: it wants two, and they let go of him)
    mend(g);
    return;
  }
  n.heels += dt;
  troubled(g); // (nothing of it goes again while they have him)
  keptThere(care, him);
  const hang = { x: WHARF.bollard.x + WHARF.hangs, z: WHARF.bollard.z };
  const hangs = care.minute !== null;
  if (care.held && !hangs) return;
  let ready = true;
  two.forEach((x, k) => {
    const tr = g.ecs.c.transform.get(x.e)!;
    const to = heelsAt(him.pos, k);
    const d = dist(tr.pos, to);
    const a = g.ecs.c.actor.get(x.e)!;
    const mind = Math.min(d, 1.5 * dt);
    if (d > 0.02) tr.pos = { ...tr.pos, x: tr.pos.x + ((to.x - tr.pos.x) / d) * mind, z: tr.pos.z + ((to.z - tr.pos.z) / d) * mind };
    const m = g.ecs.c.mover.get(x.e);
    const face = d > 0.25 ? yawOf(to.x - tr.pos.x, to.z - tr.pos.z) : yawOf(him.pos.x - tr.pos.x, him.pos.z - tr.pos.z);
    if (m) m.face = face;
    if (d > 0.12) ready = false;
    else if (a.move === null || (hangs && a.move === CARE_FOES.hauls.move)) {
      startMove(a, hangs ? CARE_FOES.heaves.move : CARE_FOES.hauls.move);
      if (k === 0) sound(g, 'pull', him.pos);
    }
  });
  const [first, second] = [two[0]!.e, two[1]?.e];
  if (hangs) {
    him.pos = { x: him.pos.x + (hang.x - him.pos.x) * Math.min(1, dt * 5), y: g.world.ground(hang.x, hang.z), z: him.pos.z + (hang.z - him.pos.z) * Math.min(1, dt * 5) };
    [him.yaw, him.prevYaw] = [-Math.PI / 2, -Math.PI / 2]; // (he rolls over on his face, his feet where they were: the body finds its way to it, render/careActs/posture.ts `Mover`, and is not swung round)
    careBeat(g, care.e, 'hangs', first, false, second);
    return;
  }
  if (!ready && n.heels < CARE_NIGHT.heels) return;
  careBeat(g, care.e, 'hauled', first, false, second);
  him.yaw = turnToward(him.yaw, Math.PI / 2, 3 * dt);
  him.pos = { ...him.pos, x: Math.min(hang.x, him.pos.x + CARE_NIGHT.hauled * dt) };
  keptThere(care, him);
  if (him.pos.x < hang.x - 0.02) return;
  beginMinute(g);
  othersWait(g);
}

/** What their hands do. */
function handsStep(g: Game, n: Night, care: CareState): void {
  const him = g.ecs.c.transform.get(care.e)!.pos;
  const lies = n.lain >= CARE_NIGHT.lies * 0.5 && n.awake <= 0 && n.back === null;
  lookAt(g, him);
  wantedAt(g, lies && care.minute === null && n.heels === null ? { x: him.x + WHARF.beside.x, z: him.z + WHARF.beside.z, yaw: 0 } : null);
  const x = care.wanter !== undefined ? comers(g).get(care.wanter) : undefined;
  if (!x || !lies || n.heels !== null) return;
  if (x.does === 'takes') troubled(g);
  if (!takesHold(x) || !worsen(g)) return;
  careBeat(g, care.e, 'hands', x.e, true);
  if (care.trouble >= DEF.trouble.steps) takenByTheHeels(g, n, care);
}

// --- the hours ---------------------------------------------------------------------------------------------------------------------------------

/** What he says as one comes to him, and as he lies down; one line is another to whoever has gone so far with the tall man. */
function goodNight(g: Game): string[] {
  const stage = DEF.stages?.[outsideStage(g) as 3 | 4 | 5];
  const [first, second] = DEF.says.lies!;
  return [...DEF.says.greets!, ...(stage ? DEF.says[stage]! : [first!]), second!];
}

const HOURS: Readonly<Record<Hour, (g: Game, n: Night, care: CareState) => void>> = {
  sits(g, n, care) {
    careBeat(g, care.e, 'sits');
    if (careFar(g) > CARE_NIGHT.comes || stillSpeaking(g) || n.t < 1) return;
    if (!care.said.has('greets')) {
      care.said.add('greets');
      sayLines(g, DEF.who, nameOf(), goodNight(g));
    } else if (n.t < 3) return;
    enter(n, 'greets');
  },
  greets(g, n, care) {
    if (stillSpeaking(g) || n.t < 0.5) return;
    if (!care.said.has('lies')) {
      care.said.add('lies');
      sayLines(g, DEF.who, nameOf(), DEF.says.lies!.slice(2));
      if ((g.player.cycle ?? 0) > 0 && DEF.again) tellCare(g, DEF, DEF.again);
    }
    liesDown(g, n, care);
    enter(n, n.next);
  },
  water(g, n) {
    if (n.t < CARE_NIGHT.lies + CARE_NIGHT.water) return;
    enter(n, answered(g) ? 'apron' : 'civil');
  },
  civil(g, n) {
    if (!n.civil && !answered(g)) {
      const clear = standingPilots(g).every((id) => dist(g.ecs.c.transform.get(id)!.pos, WHARF.shore) >= CARE.noNearer);
      if (clear && nobodySees(g, WHARF.shore)) civilAt(g, n, WHARF.shore, []);
      else if (n.t > CARE_NIGHT.walksIn) civilAt(g, n, fromTown(g, 0), [...WHARF.way, WHARF.shore]);
      if (n.civil) sound(g, 'boards', WHARF.shore);
      return;
    }
    if (answered(g) && cleared(g, n)) enter(n, 'apron');
  },
  apron: (g, n) => fights(g, n, 'apron', 'breath'),
  breath(_g, n) {
    if (n.t >= CARE_NIGHT.breath) enter(n, 'three');
  },
  three(g, n) {
    if (n.begun.has('three') && n.t >= CARE_NIGHT.swimmer && n.spoken === 0) {
      n.spoken = 1;
      setsOut(g, n, 'three', 2);
      if (isBeaten(g, 'three', 2) && n.lamp === Infinity) n.lamp = CARE_NIGHT.lampAt;
      else sound(g, 'splash', WHARF.swims[0], WORLD.seaLevel);
    }
    if (n.begun.has('three') && n.spoken === 0) return;
    fights(g, n, 'three', 'quiet');
  },
  quiet(g, n) {
    if (n.t >= CARE_NIGHT.quietSaid && n.spoken === 0) {
      n.spoken = 1;
      if (snores(g)) tellCare(g, DEF, 'quiet');
    }
    if (n.t >= CARE_NIGHT.quiet) enter(n, 'firemen');
  },
  firemen(g, n) {
    const two = stillThere(g, 'firemen');
    const near = two.find((x) => dist(g.ecs.c.transform.get(x.e)!.pos, WHARF.lies) < 7);
    if (near && n.spoken === 0) {
      n.spoken = 1;
      const { who, name, lines } = DEF.others!.firemen!;
      sayLines(g, who, name, lines);
    }
    if (n.begun.has('firemen') && told(g, askedKey(DEF.others!.firemen!.who, 'speaks')) && !g.sheltered) for (const x of two) sendHome(g, x);
    fights(g, n, 'firemen', 'tide');
  },
  tide(g, n, care) {
    if (n.back !== null || care.trouble > 0 || care.minute !== null) return void (n.t = 0);
    if (n.spoken === 0) {
      n.spoken = 1;
      tellCare(g, DEF, 'turns');
      sound(g, 'tide', WHARF.bollard, WORLD.seaLevel);
    }
    if (n.t >= CARE_NIGHT.tide * 0.6) careBeat(g, care.e, 'wakes');
    if (n.t >= CARE_NIGHT.tide) endCare(g, 'kept');
  },
};

/** A wave sets out, and the hour lasts until there is nobody left of it. */
function fights(g: Game, n: Night, id: 'apron' | 'three' | 'firemen', then: Hour): void {
  if (!n.begun.has(id)) {
    waveComes(g, n, id);
    return;
  }
  if (!stillThere(g, id).length) enter(n, then);
}

/** The night is broken off: he is awake, and sits up. Nobody comes for one who is awake; whoever was beaten off stays away. */
function brokenOff(g: Game, n: Night, care: CareState): void {
  if (n.hour !== 'sits' && n.hour !== 'greets') n.next = n.hour;
  enter(n, 'sits');
  n.begun.clear();
  Object.assign(n, { lain: 0, awake: 0, back: null, seated: null, heels: null });
  n.climbs.clear();
  delete care.drawn;
  careBeat(g, care.e, 'sits');
  dismiss(g);
}

/** One step of his night (careScenes.ts): after the blows, before the dead are counted. */
export function nightStep(g: Game, care: CareState, dt: number): void {
  const n = nightOf(care);
  if (care.over) {
    overStep(g, n, care, dt);
    return;
  }
  if (care.asleep) { // he has gone off, or fallen, or has only just come back to this evening
    if (care.minute === null && (n.hour !== 'sits' || n.lain > 0)) brokenOff(g, n, care);
    const tr = g.ecs.c.transform.get(care.e)!;
    if (care.minute === null && dist(tr.pos, WHARF.lies) < 1.5) [tr.yaw, tr.prevYaw] = [WHARF.lies.yaw, WHARF.lies.yaw];
    return;
  }
  if (!careInDanger(g)) return;
  n.t += dt;
  if (n.lain >= 0 && beatOf(g, care.e) && n.hour !== 'sits' && n.hour !== 'greets') n.lain += dt;
  const him = g.ecs.c.transform.get(care.e)!.pos;
  if (n.awake > 0) {
    n.awake -= dt;
    if (n.awake <= 0 && n.back === null) liesDown(g, n, care);
  }
  if (n.lain >= CARE_NIGHT.lies && n.back === null && n.heels === null && care.minute === null && n.hour !== 'tide' && loud(g, him)) wakes(g, n, care);
  if (mendedAt(g) >= g.frame - 1) { // a hand, or a blow
    const pulled = n.heels !== null;
    letGo(g);
    n.heels = null;
    if (pulled) {
      [n.back, n.seated] = [0, null];
      othersGo(g);
    } else if (n.awake <= 0 && n.back === null) {
      n.awake = CARE_NIGHT.awake * 0.6;
      careBeat(g, care.e, 'sits_up');
    }
  }
  helpedBack(g, n, care, dt);
  HOURS[n.hour](g, n, care);
  civilStep(g, n, dt);
  if (care.over || g.care !== care) return;
  swimStep(g, n, dt);
  handsStep(g, n, care);
  hauledStep(g, n, care, dt);
  n.breath = snores(g) ? n.breath + dt : 0;
  if (n.breath >= CARE_NIGHT.breathes) {
    n.breath -= CARE_NIGHT.breathes;
    sound(g, 'snore', him);
  }
  if (n.lamp > 0 && n.lamp !== Infinity) {
    n.lamp -= dt;
    if (n.lamp <= 0) {
      n.lamp = -1;
      care.dark = true;
      sound(g, 'lamp', WHARF.bollard);
      tellCare(g, DEF, 'lamp');
    }
  }
  const man = n.civil && g.ecs.c.transform.get(n.civil.e)?.pos;
  if (man && n.civil!.does !== 'goes' && n.civil!.does !== 'hat') care.points = { x: man.x, z: man.z };
  else delete care.points;
}

/** Which way the water is to be looked at from where he stands, so that neither the one who asked nor the one it is about is in the picture. */
function seaView(g: Game, n: Night): number {
  const me = g.ecs.c.transform.get(standingPilots(g)[0]!)!.pos;
  const man = n.civil && g.ecs.c.transform.get(n.civil.e)?.pos;
  const clear = (yaw: number): number => {
    const lens = { x: me.x - Math.sin(yaw) * CARE_NIGHT.seaLens, z: me.z - Math.cos(yaw) * CARE_NIGHT.seaLens };
    return Math.min(...[WHARF.lies, ...(man ? [man] : [])].map((p) => Math.abs(wrapAngle(yawOf(p.x - lens.x, p.z - lens.z) - yaw))));
  };
  return CARE_NIGHT.seaward.reduce((best, yaw) => (clear(yaw) > clear(best) ? yaw : best));
}

/** One of the two at the screen turns to the water, and stands there. */
function looksSeaward(g: Game, id: Entity, yaw: number, dt: number): void {
  const [tr, m] = [g.ecs.c.transform.get(id)!, g.ecs.c.mover.get(id)];
  tr.yaw = turnToward(tr.yaw, yaw, CARE_NIGHT.seaTurn * dt);
  if (m) Object.assign(m, { vx: 0, vz: 0, face: tr.yaw });
}

/** It is over. */
function overStep(g: Game, n: Night, care: CareState, dt: number): void {
  const c = g.ecs.c;
  const first = n.over === 0;
  if (care.over === 'gave' && first && (g.sheltered || g.player.listening !== null)) return; // (what he says to it is heard first)
  n.over += dt;
  delete care.points;
  const tr = c.transform.get(care.e)!;
  if (care.over === 'kept') {
    if (first) {
      civilGone(g, n);
      dismiss(g);
      tellCare(g, DEF, n.woken === 0 && care.spent === 0 ? 'kept_slept' : 'kept', true);
      c.npc.set(care.e, DEF.who);
    }
    if (n.woken === 0 && care.spent === 0 && n.over > 4.4 && n.over < 4.6) careBeat(g, care.e, 'laughs');
    if (told(g, heardKey(DEF.who, 'whistle')) && c.npc.has(care.e) && !g.sheltered && g.player.listening === null) { // (he has given it: there is nothing more to be said on a wharf)
      careBeat(g, care.e, 'whistle');
      c.npc.delete(care.e);
    }
    return;
  }
  if (care.over === 'lost') {
    if (first) {
      hushCare(g);
      n.from = { ...tr.pos };
      dismiss(g, false, 2.6, true);
      sound(g, 'splash', WHARF.over, WORLD.seaLevel);
      tellCare(g, DEF, DEF.lost.seen, true);
      care.holds = true;
    }
    const k = Math.min(1, n.over / CARE_NIGHT.slides);
    const from = n.from!;
    const down = Math.max(0, (k - 0.45) / 0.55);
    tr.pos = { x: from.x + (WHARF.over.x - from.x) * Math.min(1, k * 1.5), y: k < 1 ? from.y + (WORLD.seaLevel - 1.6 - from.y) * down * down : -20, z: from.z + (WHARF.over.z - from.z) * k };
    if (k >= 1) {
      tr.prev = { ...tr.pos };
      endBeat(g, care.e);
      delete care.holds;
    }
    return;
  }
  // given up: he looks at the sea, and hears them
  care.holds = true;
  if (first) {
    hushCare(g);
    care.sea = true;
    n.seaward = seaView(g, n);
  }
  if (care.sea) {
    n.shown ||= g.cutscene;
    for (const id of standingPilots(g)) looksSeaward(g, id, n.seaward, dt);
  }
  if (n.over < CARE_NIGHT.sea) return;
  if (care.sea) {
    care.sea = false;
    civilGone(g, n);
    dismiss(g, true);
    tr.pos = { ...WHARF.over, y: -20 };
    tr.prev = { ...tr.pos };
    endBeat(g, care.e);
    if (!n.shown) tellCare(g, DEF, DEF.gave!.seen);
  }
  delete care.holds;
}

/** Somebody who has been knocked off the planks walks back along the sand to where they begin. */
function backUp(g: Game, at: V3): XZ[] | null {
  if (at.x < WHARF.planks || at.y > g.world.ground(WHARF.lies.x, WHARF.lies.z) - WHARF.below) return null;
  const side = at.z > WHARF.middle ? 1 : -1;
  return WHARF.round.map((p) => ({ x: p.x, z: WHARF.middle + side * p.z }));
}

/** He begins to be somebody's care, or the game goes on from a save: a night of its own. */
export function nightBegins(g: Game, care: CareState): void {
  newCompany(g);
  wayHome(g, [...WHARF.way].reverse());
  astray(g, (at) => backUp(g, at));
  nights.delete(care);
  setCare(g, care.e, g.ecs.c.transform.get(care.e) ? { ...g.ecs.c.transform.get(care.e)!.pos, yaw: g.ecs.c.transform.get(care.e)!.yaw } : WHARF.lies);
}

/** After a fall, or a journey: whoever had come is gone at once, and so is the man at the shore end. */
export function nightParts(g: Game): void {
  dismiss(g, true);
  const care = g.care;
  if (care?.id !== 'zadok') return;
  const n = nightOf(care);
  civilGone(g, n);
  n.climbs.clear();
}
