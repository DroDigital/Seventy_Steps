/**
 * The points of interest found (round 61; data/pois.ts, world/poiSites.ts): coming within a place's reach finds it once. Its name is
 * read out with its line, what it gives is given (a little insight for the strange ones), it is kept in the save among what was told
 * (`poi:<id>`), and the map shows its mark in place of the "?". A place's chest is set down as the investigator nears and is taken
 * for good (`Hoard: <id>` among the tomes read); its dread or its comfort is felt while within it; and a place that speaks twice says
 * its second line when one comes back (or what is said of it since somebody who waits there has changed it: placeFolk.ts, which sets them down
 * with the place's own things). Looked for a few times a second. Pure: no Three.js.
 */

import { errandAt, errandName } from '../data/errands';
import { keepName } from '../data/keepsakes';
import { flaskName, hoardName, poiKey, vesselName } from '../data/pois';
import { POI, SIM } from '../data/tuning';
import { poiSitesOf, type PoiSite } from '../world/poiSites';
import { realmAt } from '../world/worldMap';
import { speechless } from './claimStill';
import type { Game } from './components';
import { demoAllows } from './demo';
import { isExplored } from './exploration';
import { layFind } from './foeLoot';
import { changeInsight, spawnTome } from './insight';
import { setPlaceDread } from './placeAura';
import { folkSystem, placeWords } from './placeFolk';
import { sitsAwaySystem } from './sitsAway';
import { hasErrand } from './errands';
import { hasKeepsake, keepScale } from './keepsakes';
import { giveGifts } from './poiGifts';
import { restoreSanity } from './sanity';

/** How near the investigator comes to a place to find it. */
export const reachOf = (s: Pick<PoiSite, 'r'>): number => Math.min(POI.most, Math.max(POI.least, s.r + POI.reach));

/** The places found among a region's, and how many it has (those the demo's edge shuts out left uncounted). */
export function poiCount(g: Game, region: string): { found: number; of: number } {
  const all = poiSitesOf(region).filter((s) => demoAllows(g, s));
  return { found: all.filter((s) => g.overworld?.told.has(poiKey(s.def.id))).length, of: all.length };
}

/** The secrets found and told of in all of `realm`'s regions (the map's heading). */
export function poiTotals(g: Game, realm: readonly { id: string }[]): { found: number; of: number } {
  return realm.reduce((n, r) => ((c) => ({ found: n.found + c.found, of: n.of + c.of }))(poiCount(g, r.id)), { found: 0, of: 0 });
}

export type PoiMark = 'hidden' | 'rumour' | 'found' | 'spent';

/**
 * What the map shows of a place: nothing until ground within POI.hint of it has been charted (in any of POI.ring directions, near and far,
 * or at its own heart); then a grey "?"; once found, its kind's mark, and a dim one once its hoard is taken.
 */
export function poiMark(g: Game, s: PoiSite): PoiMark {
  const ow = g.overworld;
  if (!ow || !demoAllows(g, s)) return 'hidden';
  if (ow.told.has(poiKey(s.def.id))) return s.def.hoard && ow.read.has(hoardName(s.def.id)) ? 'spent' : 'found';
  if (isExplored(ow.explored, s.x, s.z)) return 'rumour';
  const rings = Math.round(2 * keepScale(g, 'survey')); // two rings of looks, near and far (POI.hint); a field glass adds rings beyond them, as close set
  for (let k = 0; k < POI.ring; k++) {
    const a = (k / POI.ring) * Math.PI * 2;
    for (let f = 0.5; f <= rings / 2; f += 0.5) if (isExplored(ow.explored, s.x + Math.sin(a) * POI.hint * f, s.z + Math.cos(a) * POI.hint * f)) return 'rumour';
  }
  return 'hidden';
}

const chests = new WeakMap<Game, Set<string>>(); // the hoards set down in this world, by place (not kept: a load sets them down again)
const spoke = new WeakMap<Game, Map<string, number>>(); // the frame each place last spoke
const within = new WeakMap<Game, Set<string>>(); // the places the investigator stood in at the last look

/** The frame any place last said something in this world (nobody mutters over it: overheard.ts). */
export const placeSpoke = (g: Game): number => Math.max(-Infinity, ...(spoke.get(g)?.values() ?? []));

function setDown(g: Game, s: PoiSite): void {
  const mine = chests.get(g) ?? chests.set(g, new Set()).get(g)!;
  const id = s.def.id;
  if (s.chest && s.def.hoard && !mine.has(id) && !g.overworld?.read.has(hoardName(id))) {
    mine.add(id);
    spawnTome(g, { x: s.chest.x, z: s.chest.z, yaw: (s.chest.x * 7.3 + s.chest.z) % 6.28, name: hoardName(id), insight: 0, echoes: s.def.hoard, shard: s.def.shard });
  }
  const key = `flask:${id}`; // the flasks of lamp oil lying here (round 106), once, unless taken
  if (s.flask && s.def.flasks && !mine.has(key) && !g.overworld?.read.has(flaskName(id))) {
    mine.add(key);
    spawnTome(g, { x: s.flask.x, z: s.flask.z, yaw: (s.flask.x * 3.1 + s.flask.z) % 6.28, name: flaskName(id), insight: 0, oil: s.def.flasks });
  }
  const vessel = `vessel:${id}`; // an oil for the lantern (2026-12-28), once, unless taken
  if (s.vessel && s.def.vessel && !mine.has(vessel) && !g.overworld?.read.has(vesselName(id))) {
    mine.add(vessel);
    layFind(g, { id: s.def.vessel, x: s.vessel.x, z: s.vessel.z, yaw: (s.vessel.x * 4.3 + s.vessel.z) % 6.28, name: vesselName(id) });
  }
  const kept = `keep:${id}`; // its keepsake, until it is taken: for good, so a save that found the place before there were any finds it there still
  if (s.keep && s.def.keep && !mine.has(kept) && !hasKeepsake(g, s.def.keep)) {
    mine.add(kept);
    spawnTome(g, { x: s.keep.x, z: s.keep.z, yaw: (s.keep.x * 5.7 + s.keep.z) % 6.28, name: keepName(id), insight: 0, keep: s.def.keep });
  }
  const thing = s.errand && errandAt(id); // what somebody sends one here for: there from the start, whoever has or has not asked (2026-12-27)
  if (s.errand && thing && !mine.has(errandName(thing)) && !hasErrand(g, thing)) {
    mine.add(errandName(thing));
    spawnTome(g, { x: s.errand.x, z: s.errand.z, yaw: (s.errand.x * 4.3 + s.errand.z) % 6.28, name: errandName(thing), insight: 0, errand: thing });
  }
}

export function poiSystem(g: Game): void {
  const ow = g.overworld;
  if (!ow || g.frame % POI.every || speechless(g)) return; // (what he stands in when the thing in the night sky comes he finds once it has gone)
  const p = g.ecs.c.transform.get(g.player.id)?.pos;
  const region = p ? realmAt(p.x, p.z)?.id : undefined;
  if (!p || !region || (g.ecs.c.health.get(g.player.id)?.hp ?? 0) <= 0) {
    within.delete(g); // off the land, or fallen: in no place
    setPlaceDread(g, 0);
    return;
  }
  const dt = POI.every / SIM.hz;
  const was = within.get(g);
  const now = new Set<string>();
  within.set(g, now);
  let dread = 0; // the heaviest of the dread of the places stood in (read by sanity.ts's drain until the next look)
  for (const s of poiSitesOf(region)) {
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    const def = s.def;
    if (d > POI.range || !demoAllows(g, s)) continue;
    setDown(g, s);
    if (d > reachOf(s)) continue;
    const came = !was?.has(def.id); // just come into it
    now.add(def.id);
    const key = poiKey(def.id);
    const at = spoke.get(g) ?? spoke.set(g, new Map()).get(g)!;
    if (!ow.told.has(key)) {
      ow.told.add(key);
      at.set(def.id, g.frame);
      const { found, of } = poiCount(g, region);
      g.events.emit('PoiFound', { id: def.id, name: def.name, region, kind: def.kind, line: def.line, found, of });
      const gain = def.insight ?? (def.kind === 'anomaly' || def.kind === 'tale' ? POI.insight : 0);
      if (gain > 0) changeInsight(g, gain, 'tome', def.name);
      giveGifts(g);
    } else if (came && g.frame - (at.get(def.id) ?? -Infinity) >= POI.hear * SIM.hz) {
      const line = placeWords(g, def.id) ?? def.again;
      if (line) {
        at.set(def.id, g.frame);
        g.events.emit('PoiAgain', { id: def.id, name: def.name, line });
      }
    }
    if (def.aura && def.aura > 0) restoreSanity(g, def.aura * dt);
    else if (def.aura) dread = Math.max(dread, -def.aura);
  }
  setPlaceDread(g, dread);
  folkSystem(g, region);
  sitsAwaySystem(g);
}

export { poiSite } from '../world/poiSites';
