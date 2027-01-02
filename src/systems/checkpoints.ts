/**
 * Elder Signs and gates (spec §3D). A sign is found by coming near it. Resting at one (E) heals,
 * restores sanity and Laudanum, makes it the respawn point and brings the foes back, unless one is
 * hunting the investigator. From a sign, or from the map when nothing hunts them (playtest round 7),
 * they may fast-travel to any sign found, and resting at the hub's Sleeper's Sign lets them descend
 * into the Dreamlands. A gate leads to its twin in another realm. Pure: no Three.js.
 */

import { gateModel } from '../data/gateFrames';
import { t } from '../core/i18n';
import { knockAt } from './knock';
import { calledWithin, named } from './known';
import { handBusy, handsNow, layHand, layingSystem } from './laying';
import { talk } from './npcs';
import { placePerson } from '../data/placePeople';
import { shutIn } from '../data/shutIns';
import { speakerDef } from '../data/speakers';
import { isStranger } from '../data/strangers';
import type { InputFrame } from '../core/input';
import { distXZ } from '../core/geom';
import type { Place } from '../data/arena';
import { WORLD } from '../data/tuning';
import { resetAim, resetBoom } from './camera';
import { fogToPass, passFog } from './fogGates';
import { worldLayout, type GatePlace, type SignPlace } from '../world/placements';
import { yawOfDir } from '../world/worldMap';
import { engagedFights } from './bossFight';
import { restMends } from './bothRoads';
import { caseHolds } from './coatDose';
import { isAway } from './careKept';
import { isAbsent, type Game } from './components';
import { resetFoes, restore } from './death';
import { loadRounds } from './gun';
import { spawnPiece } from './hiddenLayer';
import { spawnTome } from './insight';
import { laudanumMax } from './levels';
import { setLock } from './lockOn';
import { reopen } from './overworld';
import { setSanity } from './sanity';
import { dismissMount } from './mounts';
import { clearPortalRide, keepPortalCamera, portalVeil } from './mountPortal';
import { demoAllows, demoRefuses } from './demo';
import { furnishShortcuts } from './shortcuts';
import { sitsAwayAct } from './sitsAway';

export const signPlace = (id: string): SignPlace | undefined => worldLayout().signs.find((s) => s.id === id);
export const gatePlace = (id: string): GatePlace | undefined => worldLayout().gates.find((g) => g.id === id);

/** Puts the world's Elder Signs, gates, unread tomes and hidden-layer pieces into the game. */
export function furnishWorld(g: Game): void {
  const w = worldLayout();
  const c = g.ecs.c;
  const put = (x: number, z: number, yaw: number, model: string): number => {
    const e = g.ecs.spawn();
    const pos = { x, y: g.world.ground(x, z), z };
    c.transform.set(e, { pos, prev: { ...pos }, yaw, prevYaw: yaw });
    c.model.set(e, model);
    return e;
  };
  for (const s of w.signs) c.sign.set(put(s.x, s.z, yawOfDir(s.face), 'elderSign'), { id: s.id, name: s.name });
  for (const t of w.gates) c.gate.set(put(t.x, t.z, yawOfDir(t.face), gateModel(t.id)), { id: t.id, name: t.name, to: t.to });
  for (const t of w.tomes) if (!t.after && !g.overworld?.read.has(t.name)) spawnTome(g, { ...t.at, name: t.name, insight: t.insight, vial: t.vial, note: t.note, echoes: t.echoes, stones: t.stones, shard: t.shard, weapon: t.weapon, rounds: t.rounds, silver: t.silver });
  for (const p of w.pieces) spawnPiece(g, p);
  furnishShortcuts(g); // round 127: the dungeons' barred doors
}

/** Moves the investigator to `at` (no healing), the camera behind them. `keepRide` is the gate they walked in the saddle: the ride comes through, the pace with it (mountPortal.ts). Every other jump sets them down. */
export function teleport(g: Game, at: Place, keepRide = false): void {
  const keep = keepRide && portalVeil(g) && !!g.player.mount.active;
  if (!keep) {
    dismissMount(g);
    g.player.gatePass = null; // a jump abandons a walk into a veil, so the veil cannot pull them back afterwards
    clearPortalRide(g);
  }
  const tr = g.ecs.c.transform.get(g.player.id)!;
  tr.pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
  tr.prev = { ...tr.pos };
  [tr.yaw, tr.prevYaw] = [at.yaw, at.yaw];
  Object.assign(g.ecs.c.mover.get(g.player.id)!, { vx: 0, vz: 0, face: at.yaw });
  setLock(g, null);
  g.player.listening = null;
  g.player.kneeling = null;
  resetAim(g.camera, at.yaw);
  resetBoom(g.camera);
  if (keep) {
    g.player.mount.yawRate = 0; // out of the gate straight, not still turning from the far side
    g.player.mount.jam = 0;
    keepPortalCamera(g);
  }
}

/** Marks a sign found; true the first time. */
export function discover(g: Game, id: string): boolean {
  const ow = g.overworld;
  const s = signPlace(id);
  if (!ow || !s || ow.discovered.has(id)) return false;
  ow.discovered.add(id);
  g.events.emit('Discovered', { sign: id, name: s.name });
  return true;
}

/** Whether a foe is hunting the investigator close by, or whoever is in their care (no resting then). */
export function hunted(g: Game): boolean {
  const pp = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const [id, br] of g.ecs.c.brain) {
    if ((br.target !== g.player.id && !(g.care && br.target === g.care.e)) || br.state !== 'engage' || isAbsent(g, id)) continue;
    if (distXZ(g.ecs.c.transform.get(id)!.pos, pp) <= WORLD.restFoes) return true;
  }
  return false;
}

/** Rests at a sign: whole again, sanity and Laudanum restored, the respawn point set, the foes back. */
export function rest(g: Game, id: string): boolean {
  const ow = g.overworld;
  const s = signPlace(id);
  if (!ow || !s) return false;
  if (hunted(g)) {
    g.events.emit('RestRefused', { sign: id });
    return false;
  }
  discover(g, id);
  const tr = g.ecs.c.transform.get(g.player.id)!;
  restore(g, g.player.id, { x: tr.pos.x, z: tr.pos.z, yaw: tr.yaw });
  g.player.laudanum = laudanumMax(g);
  g.player.reagent = caseHolds(g);
  loadRounds(g); // the cylinder filled from the spare rounds
  setSanity(g, Math.max(g.mind.sanity, restMends(g)));
  ow.sign = id;
  g.player.checkpoint = { ...s.rest };
  resetFoes(g);
  reopen(g, tr.pos);
  g.player.kneeling = { x: s.x, z: s.z }; // down on one knee before the stone (round 15)
  g.events.emit('Rested', { sign: id, name: s.name });
  return true;
}

/** Whether the demo keeps the investigator from sign `id` (found in a save from the full game), or out through gate `id`: asked before a journey's veil falls, so a refusal is said at once (review of PR 142). */
export function signBeyondDemo(g: Game, id: string): boolean {
  const s = signPlace(id);
  return !!s && !demoAllows(g, s.rest);
}
export function gateBeyondDemo(g: Game, id: string): boolean {
  const twin = gatePlace(gatePlace(id)?.to ?? '');
  return !!twin && !demoAllows(g, twin.arrive);
}

/** Fast travel to a sign found (spec §3D): it becomes the respawn point. */
export function travel(g: Game, id: string): boolean {
  const ow = g.overworld;
  const s = signPlace(id);
  if (!ow || !s || !ow.discovered.has(id)) return false;
  if (signBeyondDemo(g, id)) return !demoRefuses(g); // a sign beyond the demo (found in a save from the full game)
  teleport(g, s.rest);
  g.player.kneeling = { x: s.x, z: s.z }; // they arrive on one knee before the stone, as after a rest (round 29)
  ow.sign = id;
  g.player.checkpoint = { ...s.rest };
  g.events.emit('Travelled', { via: 'sign', to: id, name: s.name });
  return true;
}

/**
 * Why no journey may begin from the map now (playtest round 7), or null: a boss fight on, a foe
 * hunting the investigator close by (as for resting), or the investigator fallen.
 */
export function travelBar(g: Game): 'boss' | 'foes' | 'fallen' | null {
  if (engagedFights(g).length) return 'boss';
  if (hunted(g)) return 'foes';
  return g.ecs.c.health.get(g.player.id)!.hp <= 0 ? 'fallen' : null;
}

/** Whether the stair into the Dreamlands opens: only once Keziah Mason is gone from the Witch House (round 12). */
export const descentOpen = (g: Game): boolean => !!g.overworld?.slain.has('boss:keziah_mason');

/** From the Sleeper's Sign, down the seventy steps of light slumber into the Dreamlands (once it opens). */
export function dream(g: Game): boolean {
  const at = worldLayout().dream;
  if (!g.overworld || !at || !signPlace(g.overworld.sign)?.dream || !descentOpen(g)) return false;
  if (!demoAllows(g, at)) return !demoRefuses(g); // the stair leads into the full game
  teleport(g, at);
  g.events.emit('Travelled', { via: 'dream', to: 'slumber', name: __DEMO__ ? t('travel.sleepersStair') : 'Stairs of Slumber' });
  return true;
}

/** Whether a gate is barred now: none opens while a boss fight holds the investigator (round 12: the Ultimate Gate stands in Kadath's hall). */
export function gateBarred(g: Game): boolean {
  return engagedFights(g).length > 0;
}

/** Passes a gate to its twin (refused, and told why, while a boss fight is on). */
export function passGate(g: Game, id: string): boolean {
  const twin = gatePlace(gatePlace(id)?.to ?? '');
  if (!g.overworld || !twin) return false;
  if (gateBarred(g)) {
    g.events.emit('Notice', { text: t('n.gateHeld'), mark: 'gate' });
    return false;
  }
  if (gateBeyondDemo(g, id)) return !demoRefuses(g); // a far realm, in the full game
  teleport(g, twin.arrive, true); // a ride taken through the veil is still in the saddle (mountPortal.ts)
  g.events.emit('Travelled', { via: 'gate', to: twin.id, name: twin.name });
  return true;
}

export interface Interactable {
  kind: 'sign' | 'npc' | 'fog' | 'lay' | 'visit'; // (the hand's: what is said aloud where somebody stood, and what they left, are `visit` too; 2026-12-28: a place where something carried can be set down, or something is to be done: laying.ts)
  id: string;
  name: string; // for those two: the prompt's own words, whole
  door?: 'strange' | 'known'; // someone behind a door (data/shutIns.ts), before they have been spoken with and after
  unnamed?: true; // one who waits at a place and whose name has not been told: `name` is what one sees, in the language chosen (known.ts)
  greet?: string; // ...and what is done to be heard by them, where it is not simply speaking: the prompt's own words, whole
}

const HAND_LEVEL = 2.2; // metres above or under one's feet within which a thing's place can be come to

/**
 * How near a thing at distance `d` seems to an investigator facing `yaw`: its distance, lengthened
 * the further it lies from straight ahead, so E takes the one they face (playtest round 12: near a
 * sign, the person standing by it took E from their side).
 */
function seems(at: { x: number; z: number }, from: { x: number; z: number }, yaw: number, d: number): number {
  if (d < 1e-3) return 0;
  const cos = (Math.sin(yaw) * (at.x - from.x) + Math.cos(yaw) * (at.z - from.z)) / d;
  return d * (1 + (WORLD.faceWeight * (1 - cos)) / 2);
}

/** The sign, person, boss's fog or place for the hand within reach of a free investigator that they face most nearly, if any. A gate is no such thing (round 60): it is walked into (gateWalk.ts). */
export function interactable(g: Game): Interactable | null {
  if (!g.overworld || g.ecs.c.actor.get(g.player.id)!.move !== null) return null;
  if (g.player.gatePass || g.player.fogPass || g.player.knock || handBusy(g)) return null; // drawn on through a gate or a fog: the walk is not theirs, nor is E (round 60)
  if (g.player.falling || g.cutscene) return null; // (2026-12-28: nobody is spoken with, and no sign rested at, on the way down past it, nor under a scene's lens)
  const tr = g.ecs.c.transform.get(g.player.id)!;
  let best: Interactable | null = null;
  let bestScore = Infinity;
  const consider = (it: Interactable, at: { x: number; z: number }, reach: number): void => {
    const d = distXZ(at, tr.pos);
    const score = d <= reach ? seems(at, tr.pos, tr.yaw, d) : Infinity;
    if (score < bestScore) [best, bestScore] = [it, score];
  };
  const w = worldLayout();
  for (const s of w.signs) consider({ kind: 'sign', id: s.id, name: s.name }, s, WORLD.signReach);
  const met = g.overworld.met;
  for (const [e, id] of g.ecs.c.npc) {
    if (isAway(g, id) || sitsAwayAct(g, id)) continue; // (nor is one spoken with who sits for a while by somebody else: data/sitsAway.ts)
    const door = shutIn(id) && (met.has(id) ? 'known' : 'strange');
    const strange = !named(g, id);
    const greet = met.has(id) ? undefined : placePerson(id)?.greet;
    consider({ kind: 'npc', id, name: door === 'strange' ? t('hud.litDoor') : strange ? calledWithin(g, id)! : speakerDef(id)?.name ?? id, ...(door && { door }), ...(strange && { unnamed: true as const }), ...(greet && { greet }) }, g.ecs.c.transform.get(e)!.pos, WORLD.reach + (isStranger(id) ? g.ecs.c.body.get(e)?.radius ?? 0 : 0)); // (from the hem of a thing twice a man's height, and not from its middle)
  }
  for (const h of handsNow(g)) if (Math.abs(g.world.ground(h.at.x, h.at.z) - tr.pos.y) < HAND_LEVEL) consider({ kind: h.kind === 'lay' || h.kind === 'door' ? 'lay' : 'visit', id: `${h.quest}.${h.id}`, name: h.press }, h.at, WORLD.reach);
  const fog = fogToPass(g); // a boss's fog, close by: E passes it (round 35)
  if (fog && best === null) return { kind: 'fog', id: fog.id, name: t('hud.theFog') };
  return best;
}

/** One step: signs found by coming near, what the hand is at (laying.ts), and the interact button (rest, talk, set something down, or pass a boss's fog). */
export function checkpointSystem(g: Game, input: InputFrame): void {
  if (!g.overworld) return;
  const pp = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const s of worldLayout().signs) if (!g.overworld.discovered.has(s.id) && distXZ(s, pp) <= WORLD.discover) discover(g, s.id);
  layingSystem(g, input);
  if (!input.pressed.interact) return;
  const t = interactable(g);
  if (t?.kind === 'sign') rest(g, t.id);
  else if (t?.kind === 'npc') (t.door ? knockAt : talk)(g, t.id); // (somebody behind a door is knocked for: knock.ts)
  else if (t?.kind === 'lay' || t?.kind === 'visit') layHand(g, handsNow(g).find((h) => `${h.quest}.${h.id}` === t.id)!);
  else if (t?.kind === 'fog') {
    const w = fogToPass(g);
    if (w) passFog(g, w);
  }
}
