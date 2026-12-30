/**
 * The markers (round 60: "add the ability to set a marker on the map, that has its own minimap arrow indicator"; round 68: "more than
 * one custom waypoint ... and the ability to delete them"): the places the investigator has marked on the map of a realm, up to
 * `MARKER.most`, kept in the save. The minimap points to each, as it points to where the story leads, in a colour and shape of its own,
 * and shows it where it lies within the minimap's reach. They are set and removed from the full map (ui/mapScreen.ts); coming within
 * `MARKER.arrive` of one clears it, with a word. Pure: no DOM.
 */

import { distXZ, type XZ } from '../core/geom';
import { t } from '../core/i18n';
import type { RegionDef } from '../data/regions';
import { MARKER } from '../data/tuning';
import { realmOf } from '../world/mapData';
import { standable } from '../world/terrain';
import { realmAt } from '../world/worldMap';
import type { Game } from './components';

/** Whether `at` lies on a realm's ground or its coast's (a marker in the sea, on the black beyond the edge of the world, is no marker). */
export const markable = (at: XZ): boolean => standable(at.x, at.z);

/** Adds a marker at `at`: 'added', 'full' when `MARKER.most` stand already, or 'refused' for a place that is no ground, or no overworld. */
export function addMarker(g: Pick<Game, 'overworld'>, at: XZ): 'added' | 'full' | 'refused' {
  const ow = g.overworld;
  if (!ow || !Number.isFinite(at.x) || !Number.isFinite(at.z) || !markable(at)) return 'refused';
  if (ow.markers.length >= MARKER.most) return 'full';
  ow.markers.push({ x: at.x, z: at.z });
  return 'added';
}

/** Removes the marker `m` (the one itself, as `markersHere` gave it); false if it does not stand. */
export function removeMarker(g: Pick<Game, 'overworld'>, m: XZ): boolean {
  const ow = g.overworld;
  const i = ow ? ow.markers.findIndex((x) => x === m || (x.x === m.x && x.z === m.z)) : -1;
  if (!ow || i < 0) return false;
  ow.markers.splice(i, 1);
  return true;
}

/** Removes every marker, in every realm; how many there were. */
export function clearMarkers(g: Pick<Game, 'overworld'>): number {
  const n = g.overworld?.markers.length ?? 0;
  if (g.overworld) g.overworld.markers = [];
  return n;
}

/** The markers that lie in `realm` (its regions): the realm on show on the full map. */
export function markersIn(g: Pick<Game, 'overworld'>, realm: readonly RegionDef[]): XZ[] {
  const ms = g.overworld?.markers;
  if (!ms?.length || !realm.length) return [];
  return ms.filter((m) => {
    const theirs = realmAt(m.x, m.z);
    return !!theirs && realm.some((r) => r.id === theirs.id);
  });
}

/** The markers that lie in the realm the investigator is in (another realm's are kept, and not shown there). */
export function markersHere(g: Pick<Game, 'overworld' | 'ecs' | 'player'>): XZ[] {
  if (!g.overworld?.markers.length) return [];
  const pos = g.ecs.c.transform.get(g.player.id)!.pos;
  const mine = realmAt(pos.x, pos.z);
  return mine ? markersIn(g, realmOf(mine.id)) : [];
}

/** How far a marker is from the investigator (metres). */
export const markerDistance = (g: Pick<Game, 'ecs' | 'player'>, m: XZ): number => distXZ(m, g.ecs.c.transform.get(g.player.id)!.pos);

/** One step: each marker reached is cleared, with a word. */
export function markerSystem(g: Game): void {
  const ow = g.overworld;
  if (!ow?.markers.length) return;
  for (const m of markersHere(g)) {
    if (markerDistance(g, m) > MARKER.arrive) continue;
    removeMarker(g, m);
    g.events.emit('Notice', { text: t('n.markerReached'), mark: 'chart' });
  }
}
