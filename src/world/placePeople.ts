/**
 * Where those who wait stand (2026-12-28; data/placePeople/, docs/THOSE_WHO_WAIT.md): each at the spot of their place that is written for
 * them, looking where the tale has them look. What grows and lies about is taken from the ground round them, so that one can walk up, stand
 * and be seen from behind one's own back; no foe of the land keeps a post within their peace (a place's own guard stays: it is held to its
 * number in the place's row); and a lamp or the moon is laid on those whose place has no light of its own on them.
 *
 * Laid after everything else in the region's plan (regionPlan.ts), with no draw of chance: nothing that stood in the world moves.
 * Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { PLACE_PLAN as P } from '../data/peopleTuning';
import { everybody, type Waiting } from '../data/placeFolk';
import { PLACE_PEOPLE, type PlacePerson, type Standing } from '../data/placePeople';
import { getEntity } from '../data/registry';
import type { RegionDef } from '../data/regions';
import { colliderGap } from './colliders';
import type { SpawnPoint } from './placements';
import type { PoiSite } from './poiPlan';
import { propColliders, type Prop } from './props';
import { makeSceneKit } from './sceneKit';
import { surface } from './terrain';
import { isPaving, isStair } from './walkOver';

/** One of the places somebody stands at, in the world's own coordinates. */
export interface PersonSpot extends XZ {
  id: string; // whose
  n: number; // which of theirs, by the order of their data (`PlacePerson.at`)
  poi: string;
  yaw: number; // the way they face
  up: number; // metres over the ground
}

/** What stands where it is, whoever stands by it: a house, and a piece of a scene or a monument. */
const HARD: ReadonlySet<Prop['kind']> = new Set(['house', 'set']);

/** A point of a place's own frame, metres out of its front and to its left, in the world (as poiSites.ts `placeSpot`, which asks the plan that is being made here). */
const inPlace = (site: Pick<PoiSite, 'x' | 'z' | 'yaw'>, out: number, left: number): XZ => {
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  return { x: site.x + s * out - c * left, z: site.z + c * out + s * left };
};

/** Where `at` is, at its place: `face` turns them from the place's front toward its left, as a scene's pieces are turned; else they look toward the way in. */
export function spotOf(id: string, n: number, at: Standing, site: Pick<PoiSite, 'x' | 'z' | 'yaw'>): PersonSpot {
  const [out, left] = at.spot;
  const p = inPlace(site, out, left);
  const way = inPlace(site, Math.max(P.look, out + P.look), 0);
  return { id, n, poi: at.poi, ...p, yaw: at.face === undefined ? Math.atan2(way.x - p.x, way.z - p.z) : site.yaw - at.face, up: at.up ?? 0 };
}

/** Whether they have their back to the way in. */
const backTurned = (at: PersonSpot, site: Pick<PoiSite, 'yaw'>): boolean => Math.cos(at.yaw - site.yaw) < 0;

/** The spots about them that are kept free: before them, at each hand; and, for one who has their back to the way in, on the side one comes from. */
export function freeSpots(at: PersonSpot, site: Pick<PoiSite, 'yaw'>): XZ[] {
  const toward = (yaw: number, d: number): XZ => ({ x: at.x + Math.sin(yaw) * d, z: at.z + Math.cos(yaw) * d });
  const ways = backTurned(at, site) ? [at.yaw, site.yaw] : [at.yaw];
  return [
    { x: at.x, z: at.z },
    ...ways.flatMap((yaw) => P.before.map((d) => toward(yaw, d))),
    ...[1, -1].map((side) => toward(at.yaw + (side * Math.PI) / 2, P.beside)),
  ];
}

/** Whether a thing of the place's own (its chest, its oil, its keepsake, what is sent for) lies out of the way of a talk with whoever stands at `at`. */
export function aside(thing: XZ, at: PersonSpot, site: Pick<PoiSite, 'yaw'>): boolean {
  const [dx, dz] = [thing.x - at.x, thing.z - at.z];
  const far = Math.hypot(dx, dz);
  if (far < P.things.near) return false;
  if (far >= P.things.far) return true;
  const ways = backTurned(at, site) ? [at.yaw, site.yaw] : [at.yaw];
  return ways.every((yaw) => (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / far < Math.cos((P.things.aside * Math.PI) / 180));
}

/** Whether a piece of the scene is a small thing lying about: a bone, a board, a tuft. Never what is walked on, burns, or is a light. */
const litter = (p: Prop): boolean =>
  p.kind === 'set' && !!p.set && !p.set.lit && !p.set.glow && !isPaving(p.set.id) && !isStair(p.set.id) &&
  Math.max(p.w, p.d) <= P.litter && p.h <= P.litter && !propColliders(p).length;

/** A lamp set down by them, or the moon on them. */
function lightOn(who: Waiting, at: PersonSpot, site: Pick<PoiSite, 'yaw'>): Prop[] {
  if (who.light !== 'lantern' && who.light !== 'moon') return [];
  const kit = makeSceneKit({ x: at.x, z: at.z, y: 0, front: { x: Math.sin(at.yaw), z: Math.cos(at.yaw) } }, {}, `person:${who.id}:${at.n}`);
  const own = who.at[at.n]?.lamp;
  if (who.light === 'moon') kit.moon(0, 0);
  else if (own) kit.put('sc_light', own[0], own[1], { y: own[2], flame: own[3], lit: 'lamp', v: 1, walk: true });
  else kit.put('swp_lantern', backTurned(at, site) ? -P.lamp[0] : P.lamp[0], P.lamp[1], { lit: 'lamp', walk: true }); // (to their left: what a hand is at in the people's acts is at the right one's)
  for (const p of kit.props) p.y += surface(p.x, p.z) + at.up;
  return kit.props;
}

/** Those of `region` at the places among `sites`, and the company they keep: frees the ground round them of `props`, gives up the land's posts among `spawns`, lays their light. */
export function planPeople(region: RegionDef, props: Prop[], spawns: SpawnPoint[], sites: readonly PoiSite[], people: readonly PlacePerson[] = PLACE_PEOPLE): PersonSpot[] {
  const out: PersonSpot[] = [];
  for (const { who, region: home, peace = P.peace } of everybody(people)) {
    if (home !== region.id) continue;
    for (const [n, at] of who.at.entries()) {
      const site = sites.find((s) => s.def.id === at.poi);
      if (!site) continue; // (tests/placePeople.test.ts holds every one of them to a place)
      const spot = spotOf(who.id, n, at, site);
      const free = freeSpots(spot, site);
      if (at.lamp) { // (a tuft grew before Alice's, in the gap between those spots)
        const [before, right] = at.lamp;
        free.push({ x: spot.x + Math.sin(spot.yaw) * before - Math.cos(spot.yaw) * right, z: spot.z + Math.cos(spot.yaw) * before + Math.sin(spot.yaw) * right });
      }
      for (let i = props.length - 1; i >= 0; i--) {
        const p = props[i]!;
        if (HARD.has(p.kind)) {
          if (!spot.up && Math.hypot(p.x - spot.x, p.z - spot.z) < P.feet && litter(p)) props.splice(i, 1);
          continue;
        }
        const solid = propColliders(p);
        if (free.some((q) => (solid.length ? solid.some((c) => colliderGap(c, q.x, q.z) < P.clear) : Math.hypot(p.x - q.x, p.z - q.z) < p.w + P.clear))) props.splice(i, 1);
      }
      for (let i = spawns.length - 1; i >= 0; i--) {
        const s = spawns[i]!;
        if (Math.hypot(s.at.x - spot.x, s.at.z - spot.z) < peace && landsOwn(s)) spawns.splice(i, 1);
      }
      if (!out.some((o) => o.id === spot.id && Math.hypot(o.x - spot.x, o.z - spot.z) < 0.1)) props.push(...lightOn(who, spot, site)); // (another standing on the same spot: one light, not one on the other)
      out.push(spot);
    }
  }
  return out;
}

/** Whether a post is the land's to give up: no place's guard, nothing there is only one of, and nobody who is on the investigator's side. */
export const landsOwn = (s: SpawnPoint): boolean => !s.id.startsWith('poi:') && !s.unique && getEntity(s.entity)?.tier !== 'ally';
