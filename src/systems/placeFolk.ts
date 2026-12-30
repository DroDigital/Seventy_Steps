/**
 * Those who wait, in the running game (2026-12-28; data/placePeople/): each is set down at the place that is theirs now once one comes near it,
 * and is taken away and set down elsewhere where what has happened has moved them on. Never under one's eyes: somebody who is there no longer
 * is gone when nobody could see it (`PLACE_FOLK.unseen`); one who stays at the same spot is at once what they are now, and changes before one's eyes. Not kept in a save: a load
 * sets them down again.
 *
 * They have a place, a body one goes round and, where there is anything to say to them, somebody's name; no health, no brain and no side, so nothing hunts them, nothing can hurt
 * them and nothing can lock on to them. What is drawn of them is said by their model: `npc:<id>` by the people's figures (render/npcFigures.ts),
 * `creature:<roster id>` by that creature's model, standing idle. A light in the air, and one who is only heard, have no model: whoever draws
 * a light finds them by `g.ecs.c.npc` and their data (`body.kind === 'light'`). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type V3 } from '../core/geom';
import { quietKey } from '../data/outsideKeys';
import { PLACE_FOLK } from '../data/peopleTuning';
import { everybody, waiting, type Waiting } from '../data/placeFolk';
import { PLACE_PEOPLE } from '../data/placePeople';
import { POI } from '../data/tuning';
import { hasLineOfSight } from '../world/colliders';
import { personSpot, type PersonSpot } from '../world/personAt';
import { createActor } from './actions';
import type { Game } from './components';
import { stands } from './conditions';
import { creatureModel } from './creatures';
import { demoAllows } from './demo';
import { takeGone } from './npcs';

interface Folk {
  stood: Map<string, { e: Entity; spot: PersonSpot }>; // who stands in this world, and where
  near: Set<string>; // the spots that were near at the last look
}

const folk = new WeakMap<Game, Folk>();
const folkOf = (g: Game): Folk => folk.get(g) ?? folk.set(g, { stood: new Map(), near: new Set() }).get(g)!;

/** Where somebody is seen to stand in this world now; undefined for one who is not set down. */
export const stoodAt = (g: Game, id: string): PersonSpot | undefined => folk.get(g)?.stood.get(id)?.spot;

/** Everybody who stands at a place in this world now, with the one who says nothing and so is nobody's to speak with (`g.ecs.c.npc` has only those who do). */
export function* standing(g: Game): Generator<[Entity, string]> {
  for (const [id, { e }] of folk.get(g)?.stood ?? []) yield [e, id];
}

const MAN = { radius: 0.35, height: 1.8, aim: 1.5 } as const;

/** Makes them, at `spot`. */
function stand(g: Game, who: Waiting, spot: PersonSpot): Entity {
  const c = g.ecs.c;
  const e = g.ecs.spawn();
  const pos = { x: spot.x, y: g.world.ground(spot.x, spot.z) + spot.up, z: spot.z };
  const bulk = who.bulk ?? MAN;
  c.transform.set(e, { pos, prev: { ...pos }, yaw: spot.yaw, prevYaw: spot.yaw });
  c.body.set(e, { radius: bulk.radius, height: bulk.height, aimHeight: bulk.aim, fixed: true });
  if (who.body.kind === 'person') c.model.set(e, `npc:${who.id}`);
  if (who.body.kind === 'creature') {
    c.model.set(e, creatureModel(who.body.of));
    c.actor.set(e, createActor({})); // (a creature's look is read off what it is at: nothing, for good)
  }
  if (who.topics.length) c.npc.set(e, who.id); // (company that says nothing is only there: nobody is asked to speak with it)
  return e;
}

/** Whether nobody could see what happens to a body `height` tall at `at`: too far off, or behind something, from the investigator's eye and from the camera's. */
export function unseen(g: Game, at: V3, height: number): boolean {
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  if (distXZ(at, me) >= PLACE_FOLK.unseen) return true;
  const eyes = [{ x: me.x, y: me.y + PLACE_FOLK.eye, z: me.z }, g.camera.pos];
  const d = distXZ(at, me) || 1;
  const [ax, az] = [((at.z - me.z) / d) * MAN.radius, (-(at.x - me.x) / d) * MAN.radius]; // across the look, a shoulder's breadth to each side
  return eyes.every((eye) => [0, 1, -1].every((k) => [0.35, 0.95].every((share) => !hasLineOfSight(g.world, eye, { x: at.x + ax * k, y: at.y + height * share, z: at.z + az * k }))));
}

/** The body of one who waits, for whoever takes them over (care.ts): where they stand, or set down at the spot that is theirs if nobody has come near it yet. */
export function bringFolk(g: Game, id: string): Entity | undefined {
  const { stood } = folkOf(g);
  const was = stood.get(id);
  if (was) return was.e;
  const who = waiting(id);
  const spot = personSpot(id, g) ?? personSpot(id);
  if (!who || !spot) return undefined;
  const e = stand(g, who, spot);
  stood.set(id, { e, spot });
  return e;
}

/** Somebody let go of again (care.ts), somewhere on the way: the next look takes them from there, as anybody who has moved on, and sets them down where they belong now. */
export function seatAgain(g: Game, id: string): void {
  const was = folk.get(g)?.stood.get(id);
  if (was) was.spot = { ...was.spot, n: -1 };
}

/** One look, a few times a second (pois.ts): whoever is due near `me` is set down, whoever has gone on is taken away once it cannot be seen. */
export function folkSystem(g: Game, region: string): void {
  const { stood, near } = folkOf(g);
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!.pos;
  for (const [id, was] of [...stood]) {
    if (was.e === g.care?.e) continue; // in the investigator's care, and moved by nobody else until it is over (care.ts)
    const now = personSpot(id, g);
    if (now?.n === was.spot.n) continue;
    const drawn = waiting(id)?.body;
    if (now && !(drawn?.kind === 'person' && drawn.later) && now.poi === was.spot.poi && distXZ(now, was.spot) < 0.01 && now.yaw === was.spot.yaw && now.up === was.spot.up) { // it is they who have changed, and not their place: before one's eyes
      was.spot = now;
      continue;
    }
    const [tr, body] = [c.transform.get(was.e), c.body.get(was.e)];
    if (tr && body && (g.player.listening === was.e || !unseen(g, tr.pos, body.height))) continue;
    if (tr) g.ecs.despawn(was.e);
    stood.delete(id);
  }
  for (const { who, region: home } of everybody()) {
    if (home !== region) continue;
    const spot = personSpot(who.id, g);
    const key = spot && `${who.id}:${spot.n}`;
    const close = !!spot && distXZ(spot, me) <= POI.range && demoAllows(g, spot);
    if (!close) {
      if (key) near.delete(key);
      continue;
    }
    const came = !near.has(key!); // just come within reach of the place: by foot from far off, or by a gate or a load, before anything is seen
    if (!stood.has(who.id)) {
      const at = { x: spot.x, y: g.world.ground(spot.x, spot.z) + spot.up, z: spot.z };
      if (came || unseen(g, at, (who.bulk ?? MAN).height)) stood.set(who.id, { e: stand(g, who, spot), spot });
    }
    near.add(key!);
  }
  takeGone(g, (e) => {
    const [tr, body] = [c.transform.get(e), c.body.get(e)];
    return !tr || !body || unseen(g, tr.pos, body.height);
  });
  hushPlaces(g);
}

/** The places whose own guard comes back no more, from now on and for good (population.ts reads it): where somebody stands, once their `quietAfter` holds, and whatever else they let be (`quiets`). */
function hushPlaces(g: Game): void {
  const told = g.overworld!.told;
  for (const who of PLACE_PEOPLE) {
    for (const other of who.quiets ?? []) if (stands(g, other)) told.add(quietKey(other.poi));
    if (!who.quietAfter || !stands(g, who.quietAfter)) continue;
    const at = personSpot(who.id, g);
    for (const poi of at ? [at.poi] : who.at.map((s) => s.poi)) told.add(quietKey(poi));
  }
}

/** What is said of a place on coming back to it, where somebody who waits there has changed it: the first of their lines that holds. */
export function placeWords(g: Game, poi: string): string | undefined {
  for (const who of PLACE_PEOPLE) {
    if (!who.placeSays || !who.at.some((s) => s.poi === poi)) continue;
    const said = who.placeSays.find((s) => stands(g, s));
    if (said) return said.line;
  }
  return undefined;
}
