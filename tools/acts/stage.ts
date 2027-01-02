/**
 * The light table's stage (tools/act_sheet.mjs): one person of the game where they stand, in a game with nobody else in it but the company they keep and,
 * when it is asked for, the investigator who comes up and speaks with them. It is the game's own code that moves them: systems/placeFolk.ts sets
 * them down, systems/npcLife.ts turns them, render/actorViews.ts poses them (the pose everybody has, the act, the breeze and what follows late), sixty steps a second.
 * Only the land is not made: it was measured once (tools/acts/places.ts). Development only.
 */

import * as THREE from 'three';
import type { Entity } from '../../src/core/ecs';
import { yawOf, type V3 } from '../../src/core/geom';
import { loudCurve, voicedCurve } from '../../src/core/pace';
import { ACTS, type ActKind } from '../../src/data/npcActs';
import { waiting, regionOfWaiting } from '../../src/data/placeFolk';
import type { Standing } from '../../src/data/placePeople/types';
import { CAMERA_MODES } from '../../src/data/cameraModes';
import { CAMERA, SIM } from '../../src/data/tuning';
import { createActorViews } from '../../src/render/actorViews';
import { BARE } from '../../src/render/personActs/bareStage';
import { loadThings } from '../../src/render/personThings';
import { loadFigureModels } from '../../src/render/figureModels';
import type { Figure } from '../../src/render/figures';
import { bodyOf } from '../../src/render/npcFigures';
import { hasOwnAct, type Moment, type PersonAct } from '../../src/render/personActs';
import { worldUniforms } from '../../src/render/worldMaterial';
import { boomDir, createCameraRig, stepCamera } from '../../src/systems/camera';
import type { Game } from '../../src/systems/components';
import { createGame } from '../../src/systems/game';
import { npcLife } from '../../src/systems/npcLife';
import { createOverworld } from '../../src/systems/overworld';
import { folkSystem, standing, stoodAt } from '../../src/systems/placeFolk';
import type { Block, Patch, Places, Stand } from './places';
import { HIM } from '../../src/data/strangers';
import { tallManReady } from '../../src/render/tallManFigure';

const DT = 1 / SIM.hz;
let places: Places | null = null;
let asked: { id: string; n: number } | null = null;

/** A region's plan, as far as it is asked for here: who stands in it, and the places they stand at (tools/acts/bundle.mjs puts it in world/regionPlan.ts's stead). Of the one on the table, the standing that was asked for alone. */
export const placesPlan = (region: string): unknown => ({
  people: (places!.people[region] ?? []).filter((s) => s.id !== asked!.id || s.n === asked!.n),
  pois: (places!.pois[region] ?? []).map((s) => ({ ...s, def: { id: s.id } })),
});

/** How deep they stand in snow (render/snowPrints.ts, measured once). */
export const sinkOf = (): number => places?.stands[`${asked?.id}:${asked?.n}`]?.sink ?? 0;

/** What one of the fifteen is at, and who. */
let sign: { e: Entity; kind: ActKind } | null = null;
/** What one of the fifteen is at (their own strolls and hours need the whole world, and are not here). */
export const signAct = (e: Entity): ActKind | null => (sign?.e === e ? sign.kind : null);

/** What an act was told and asked for in its last pose. */
export interface Watched {
  moment: Moment | null;
  points: THREE.Vector3[]; // points of the place, in the figure's own frame
}
export const watch: Watched = { moment: null, points: [] };

/** `act` as it is, and what it is told and asks for noted, for the one on the table (tools/acts/bundle.mjs hands every act through here). */
export function watched(who: string, _f: Figure, act: PersonAct | undefined): PersonAct | undefined {
  if (!act || who !== asked?.id) return act;
  return {
    get struck() {
      return act.struck;
    },
    pose(m) {
      watch.points.length = 0;
      const at: Moment['at'] = (out, left, up) => {
        const p = m.at(out, left, up);
        watch.points.push(p.clone());
        return p;
      };
      watch.moment = m;
      act.pose({ ...m, at });
    },
  };
}

function lie(p: Patch, x: number, z: number): number | undefined {
  const [i, j] = [(x - p.x) / p.step, (z - p.z) / p.step];
  const [a, b] = [Math.floor(i), Math.floor(j)];
  if (a < 0 || b < 0 || a >= p.n - 1 || b >= p.n - 1) return undefined;
  const [u, v] = [i - a, j - b];
  const y = (q: number, r: number): number => p.y[r * p.n + q]!;
  return (y(a, b) * (1 - u) + y(a + 1, b) * u) * (1 - v) + (y(a, b + 1) * (1 - u) + y(a + 1, b + 1) * u) * v;
}

export interface StageOptions {
  id: string;
  standing: number;
  talk?: number; // the second somebody comes and speaks with them...
  talkFor: number; // ...for so long
  voice?: Float32Array; // what they say then, 16,000 samples a second
  lines: number; // seconds from one line of theirs to the next
  from?: readonly [out: number, left: number]; // where that somebody stands, in the place's own frame from where they stand (for the fifteen: before them)
  foe?: number; // the second a foe is upon somebody close by, for four seconds
  then?: readonly [seconds: number, standing: number]; // at that second they are in another of their standings at the same spot: before one's eyes
  told: readonly string[]; // what has happened
  company: boolean;
  off: number; // metres farther than that he stands off while nobody is to speak
  body: boolean; // the investigator's own is drawn too
}

export interface Stage {
  g: Game;
  me: Entity;
  figure: Figure;
  others: Figure[]; // the company they keep
  visitor: Figure | null; // the investigator, if he is drawn
  home: number; // the way they face, radians in the world
  at: V3; // where they stand
  place: V3 & { yaw: number }; // their place's own middle, and the way it looks
  blocks: readonly Block[];
  struck: { t: number; what: string; at: THREE.Vector3 }[];
  time: number;
  /** One step of the game. */
  step(): void;
  /** The game's own camera, as it stands behind the investigator now. */
  eye(): { at: THREE.Vector3; way: THREE.Vector3; fov: number };
  ground(x: number, z: number): number;
}

export async function setStage(kept: Places, o: StageOptions): Promise<Stage> {
  places = kept;
  asked = { id: o.id, n: o.standing };
  const who = waiting(o.id);
  if (!who && !ACTS[o.id] && !hasOwnAct(o.id)) throw new Error(`nobody is called ${o.id}`);
  if (who && who.body.kind !== 'person') throw new Error(`${o.id} has no body of a person's (${who.body.kind}): not for this table`);
  if (who && kept.at[o.id] !== JSON.stringify(who.at)) throw new Error('STALE');
  const stand: Stand | undefined = kept.stands[`${o.id}:${o.standing}`];
  if (!stand) throw new Error(`${o.id} has no standing ${o.standing}`);

  const g = createGame({ bare: true });
  const c = g.ecs.c;
  for (const [e] of [...c.transform]) if (e !== g.player.id) g.ecs.despawn(e);
  const ground = (x: number, z: number): number => lie(stand.near, x, z) ?? lie(stand.wide, x, z) ?? places!.stands[`${o.id}:${o.standing}`]!.wide.y[0]!;
  const floors = Object.values(kept.pois).flat(); // (the height of the ground at a place's own middle, which may lie farther off than the patch goes)
  g.world = { ...g.world, colliders: [], near: () => [], off: new Set(), ground: (x: number, z: number) => floors.find((p) => p.x === x && p.z === z)?.floor ?? ground(x, z) } as unknown as Game['world'];
  g.overworld = createOverworld('hub_quad');
  for (const key of o.told) g.overworld.told.add(key);
  if (!o.body) c.model.delete(g.player.id);

  const { spot } = stand;
  const region = regionOfWaiting(o.id);
  const site = who && kept.pois[region!]!.find((p) => p.id === who.at[o.standing]!.poi)!;
  const front = site ? site.yaw : spot.yaw;
  const [out, left] = o.from ?? [2.1, 0.25];
  /** The investigator, `far` metres farther off than where they speak. */
  const me = c.transform.get(g.player.id)!;
  const comes = (far: number): void => {
    const long = Math.hypot(out, left);
    const [a, b] = [(out / long) * (long + far), (left / long) * (long + far)];
    const [s, k] = [Math.sin(front), Math.cos(front)];
    const [x, z] = [spot.x + s * a - k * b, spot.z + k * a + s * b];
    me.prev = { ...me.pos };
    me.pos = { x, y: g.world.ground(x, z), z };
    me.prevYaw = me.yaw;
    me.yaw = yawOf(spot.x - x, spot.z - z) + (o.talk !== undefined && stage?.time > o.talk + o.talkFor + 1.5 ? Math.PI : 0);
  };
  let stage: Stage = undefined as unknown as Stage;
  const far = (t: number): number => {
    if (o.talk === undefined) return o.off;
    const [begins, ends] = [o.talk, o.talk + o.talkFor];
    return t < begins ? Math.min(14, (begins - t) * 3.4) : t < ends + 1.5 ? 0 : Math.min(14, (t - ends - 1.5) * 1.6);
  };
  comes(far(0));

  let e: Entity;
  if (who) {
    const at = who.at as Standing[];
    const own = at[o.standing]!;
    for (const key of [own.told ?? []].flat()) g.overworld.told.add(key);
    at[o.standing] = { poi: own.poi, spot: own.spot, face: own.face, up: own.up }; // (it holds, whatever has happened)
    // (one comes near enough for them to be set down, and is where he is after)
    const kept = { pos: me.pos, prev: me.prev };
    me.pos = me.prev = { x: spot.x + 3, y: g.world.ground(spot.x + 3, spot.z), z: spot.z };
    folkSystem(g, region!);
    Object.assign(me, kept);
    const found = [...standing(g)].find(([, id]) => id === o.id);
    if (!found) throw new Error(`${o.id} was not set down at standing ${o.standing}`);
    e = found[0];
    for (const [other] of standing(g)) { // (those who stand elsewhere in the region are not company)
      const p = c.transform.get(other)!.pos;
      if (other !== e && (!o.company || Math.hypot(p.x - spot.x, p.z - spot.z) > 8)) c.model.delete(other);
    }
  } else {
    e = g.ecs.spawn();
    const pos = { x: spot.x, y: g.world.ground(spot.x, spot.z), z: spot.z };
    c.transform.set(e, { pos, prev: { ...pos }, yaw: spot.yaw, prevYaw: spot.yaw });
    c.body.set(e, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
    c.model.set(e, `npc:${o.id}`);
    c.npc.set(e, o.id);
    sign = ACTS[o.id] ? { e, kind: ACTS[o.id]!.kind } : null;
  }

  const bodies = new Set([...c.model.values()].filter((m) => m.startsWith('npc:')).map((m) => bodyOf(m.slice(4))));
  if (o.body) bodies.add('investigator');
  const quiet = console.warn;
  console.warn = (...said: unknown[]) => (/original figure/.test(String(said[0])) ? undefined : quiet(...said)); // (somebody whose body is still to be made wears the costume)
  await Promise.all([loadFigureModels([...bodies]), loadThings([o.id])]);
  if (o.id === HIM[0]) while (!tallManReady(50)); // (his body is cut out of the investigator's, a little at a time)
  BARE.on = true;
  console.warn = quiet;

  const views = createActorViews(new THREE.Scene(), g);
  const rig = createCameraRig(me.yaw);
  let foe: Entity | null = null;
  let spokenOf = 0;
  stage = {
    g, me: g.player.id, figure: null as unknown as Figure, others: [], visitor: null, place: site ? { x: site.x, y: site.floor, z: site.z, yaw: site.yaw } : { x: spot.x, y: g.world.ground(spot.x, spot.z), z: spot.z, yaw: spot.yaw }, home: spot.yaw, at: { ...c.transform.get(e)!.pos }, blocks: stand.blocks, struck: [], time: 0,
    ground,
    step() {
      const t = (stage.time += DT);
      g.frame++;
      comes(far(t));
      const speaks = o.talk !== undefined && t >= o.talk && t < o.talk + o.talkFor;
      g.player.listening = speaks ? e : null;
      if (speaks && t >= o.talk! + spokenOf * o.lines) {
        spokenOf++;
        g.events.emit('Said', { speaker: `npc:${o.id}`, text: '' });
        if (o.voice && spokenOf === 1) g.events.emit('Speaking', { speaker: `npc:${o.id}`, text: '', rate: 1, seconds: o.voice.length / 16000, curve: voicedCurve(o.voice, 16000), loud: loudCurve(o.voice, 16000) });
      }
      if (o.foe !== undefined && !foe && t >= o.foe) {
        foe = g.ecs.spawn();
        const pos = { x: spot.x + Math.cos(spot.yaw) * 7, y: stage.at.y, z: spot.z - Math.sin(spot.yaw) * 7 };
        c.transform.set(foe, { pos, prev: { ...pos }, yaw: 0, prevYaw: 0 });
        c.brain.set(foe, { state: 'engage' } as never);
        c.combatant.set(foe, { faction: 'enemy' } as never);
        c.health.set(foe, { hp: 1, max: 1 } as never);
      }
      if (foe && t >= o.foe! + 4) c.health.set(foe, { hp: 0, max: 1 } as never);
      const stood = stoodAt(g, o.id);
      if (stood && o.then && t >= o.then[0]) (stood as { n: number }).n = o.then[1];
      if (who) npcLife(g, DT);
      const pivot = { x: me.pos.x, y: me.pos.y + CAMERA_MODES[rig.mode].pivotHeight, z: me.pos.z };
      const tr = c.transform.get(e)!.pos;
      const [len, yaw] = [Math.hypot(tr.x - pivot.x, tr.z - pivot.z), yawOf(tr.x - pivot.x, tr.z - pivot.z) + CAMERA.talkTurn];
      const focus = speaks ? { x: pivot.x + Math.sin(yaw) * len, y: tr.y + (c.body.get(e)?.aimHeight ?? 1.5), z: pivot.z + Math.cos(yaw) * len } : null; // (systems/game.ts talkFocus)
      stepCamera(rig, { lookX: 0, lookY: 0, pivot, focus, behind: me.yaw }, g.world, DT);
      worldUniforms.uTime.value = t;
      views.update(1, t);
      for (const s of views.struck) stage.struck.push({ t, what: s.what, at: s.at.clone() });
    },
    eye() {
      const d = boomDir(rig.yaw, rig.pitch);
      return { at: new THREE.Vector3(rig.pos.x, rig.pos.y, rig.pos.z), way: new THREE.Vector3(-d.x, -d.y, -d.z), fov: rig.fov };
    },
  };
  views.update(1, 0);
  const drawn = [...views.figures()];
  stage.figure = drawn.find(([id]) => id === e)![1];
  stage.others = drawn.filter(([id]) => id !== e && id !== g.player.id).map(([, f]) => f);
  stage.visitor = drawn.find(([id]) => id === g.player.id)?.[1] ?? null;
  return stage;
}
