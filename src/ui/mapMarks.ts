/**
 * What the map marks and how it reads (round 60: the map was a heap of small like marks, all drawn at once, and a key of glyphs
 * that were not the ones drawn). Each thing the investigator knows of in the realm on show becomes one `Mark`: its figure, where it
 * falls, what it is called and what may be done with it (the words a hover shows), and the name drawn beside it, if any. The
 * full map keeps to what its zoom can hold: the signs, gates, dungeons and horrors always, the named places as it is zoomed in, their names
 * further in. The minimap shows all it has room for, and no names. 2026-12-28: the people stand at every zoom, for they are somewhere to go,
 * as the lit doors are; so do those who wait at the places of interest, beside the mark of their place, and wherever a thing one carries can
 * be set down there is a mark with a name, so that the choice is seen to be one. No drawing here: the painter draws these, and the screen
 * picks among them. Pure: no DOM.
 */

import type { XZ } from '../core/geom';
import { story, t } from '../core/i18n';
import { ERRANDS } from '../data/errands';
import { NPCS } from '../data/npcs';
import { markedKey } from '../data/outsideKeys';
import { PLACE_PEOPLE } from '../data/placePeople';
import type { PoiKind } from '../data/pois';
import { QUESTS } from '../data/quests';
import { SHUT_INS } from '../data/shutIns';
import { getEntity } from '../data/registry';
import type { RegionDef } from '../data/regions';
import { isAway } from '../systems/careKept';
import type { Game } from '../systems/components';
import { isExplored } from '../systems/exploration';
import { gateGrade } from '../systems/gateWalk';
import { calledNow } from '../systems/known';
import { layPlaces } from '../systems/lead';
import { markerDistance, markersHere, markersIn } from '../systems/marker';
import { npcPlace, speakerPlace } from '../systems/npcs';
import { poiMark } from '../systems/pois';
import { canTrack } from '../systems/quests';
import { DEMO, demoAllows } from '../systems/demo';
import { parted } from '../systems/endings';
import { grave, gravest, horrorGrade, landGrade } from '../systems/threat';
import { mapPlaces, type MapPlace } from '../world/mapData';
import { placeAt, placesOf } from '../world/namedPlaces';
import { poiSitesOf } from '../world/poiSites';
import { realmAt, regionRect } from '../world/worldMap';
import { BONE, DIM, type MarkKind, type MarkState, PIN_TIP, reach } from './mapIcons';
import { isMarked, wrongMark } from '../systems/wrongThings';
import { WRONG_MARK } from '../data/wrongs';
import type { MapLabel } from './mapLabels';
import { falseStar, slip, SLIDE } from './mapWrong';
import { screenX, screenY, type MapView } from './mapView';
import { BRASS } from './menuCss';
import { distanceWords } from './questBrief';
import { GRADE_COLOUR, threatWords } from './threatWords';

export interface Mark {
  kind: MarkKind;
  x: number; // canvas pixels (a failing mind's slide included)
  y: number;
  r: number; // the radius it is drawn at
  state: MarkState;
  title: string; // what it is
  name: string; // what it is called, if the investigator knows
  note: string; // what may be done with it, or what is so of it
  badge: 'live' | 'slain' | null; // a dungeon's horror, once met
  place: MapPlace | null;
  label: MapLabel | null;
  at?: XZ; // a marker's place in the world (round 68: which of the markers a click is on)
}

/** What each kind of secret is called on its hover card (round 61). */
const SECRET_TITLE = (kind: PoiKind): string => t(`mark.${kind}`);

/** Pixels a metre, divided by the UI's scale, from which each thing is drawn on the full map, and then named. */
export const DETAIL = { peopleNames: 1.8, places: 1.2, placeNames: 2.2, doorNames: 1.0 } as const;

const GATE_NAME = '#c3a4ee';
const DOOR_NAME = '#b9b19c';

export interface Gathered {
  marks: Mark[]; // drawn in this order, the first underneath
  labels: MapLabel[]; // the signs' first, then the regions'
}

/**
 * The marks of `realm` on `view`. `full`: the full map (names, and a zoom's worth of detail); `unit`: the radius of a mark, pixels;
 * `k`: the UI's scale, which sizes the names.
 */
export function gatherMarks(g: Game, view: MapView, realm: readonly RegionDef[], full: boolean, unit: number, k: number): Gathered {
  const ow = g.overworld;
  const out: Gathered = { marks: [], labels: [] };
  if (!ow) return out;
  const inRealm = new Set(realm.map((r) => r.id));
  const [sanity, bucket] = [g.mind.sanity, Math.floor(performance.now() / 1000 / SLIDE)];
  const detail = view.scale / k;
  const slain = (id: string): boolean => ow.slain.has(`boss:${id}`);
  const px = view.px ?? 1;
  const off = 2 * unit; // past the edge by more than any mark reaches, at whatever size it is drawn
  const near = (x: number, y: number): boolean => x > -off && y > -off && x < view.w + off && y < view.h + off;
  const [under, middle, beside, over]: [Mark[], Mark[], Mark[], Mark[]] = [[], [], [], []]; // (`beside`: those who stand at a place of interest, whose own mark keeps its ground)
  const labels: Record<'signs' | 'regions' | 'doors' | 'people' | 'places', MapLabel[]> = { signs: [], regions: [], doors: [], people: [], places: [] };
  const add = (list: Mark[], m: Omit<Mark, 'r' | 'label' | 'badge' | 'place'> & Partial<Pick<Mark, 'badge' | 'place'>>, scale: number, label: MapLabel | null, row: keyof typeof labels): void => {
    const r = unit * scale;
    const placed = label ? { ...label, gap: reach(m.kind, r) + 3 * px } : null;
    list.push({ badge: null, place: null, ...m, r, label: placed });
    if (placed) labels[row].push(placed);
  };
  const slid = (id: string, x: number, y: number): [number, number] => {
    const o = slip(id, sanity, bucket, px); // a failing mind's map slides (round 26)
    return [x + o.dx, y + o.dy];
  };

  for (const p of mapPlaces()) {
    if (!inRealm.has(p.region)) continue;
    const [x, y] = slid(p.id, screenX(view, p.x), screenY(view, p.z));
    if (!near(x, y)) continue;
    const found = ow.discovered.has(p.id);
    if (!isExplored(ow.explored, p.x, p.z) && !(p.kind === 'sign' && found)) continue;
    if (p.kind === 'sign') {
      const text = { text: story(p.name), x, y, size: 14 * k, color: BONE, gap: 0 };
      add(middle, {
        kind: 'sign', x, y, state: { lit: found }, place: p,
        title: found ? t('mark.sign') : t('mark.unlit'),
        name: found ? story(p.name) : '',
        note: found ? t('mark.signNote') : t('mark.unlitNote'),
      }, 1, found && full ? text : null, 'signs');
    } else if (p.kind === 'gate') {
      add(middle, { kind: 'gate', x, y, state: {}, place: p, title: t('mark.gate'), name: story(p.name), note: `${t('mark.gateNote')}${threatWords(gateGrade(g, p.id))}` }, 1,
        full && detail >= DETAIL.doorNames ? { text: story(p.name), x, y, size: 13 * k, color: GATE_NAME, gap: 0 } : null, 'doors');
    } else if (p.kind === 'dungeon') {
      const met = p.bosses.filter((b) => g.mind.seen.has(b) || slain(b));
      const done = met.length > 0 && met.every(slain);
      add(middle, {
        kind: 'dungeon', x, y, state: {}, place: p, badge: met.length ? (done ? 'slain' : 'live') : null,
        title: t('mark.dungeon'), name: story(p.name), note: !met.length ? t('mark.doorOpen') : done ? t('mark.dungeonSlain') : `${t('mark.lurks')}${threatWords(gravest(met.filter((b) => !slain(b)).map((b) => horrorGrade(g, b))))}`, // (2026-11-28: how the horrors met within stand to the investigator)
      }, 1, full && detail >= DETAIL.doorNames ? { text: story(p.name), x, y, size: 13 * k, color: DOOR_NAME, gap: 0 } : null, 'doors');
    } else {
      const done = p.bosses.every(slain);
      const calm = p.bosses.every((b) => parted(g, b)); // (the Guide, once he has yielded: slain or not, he stands there)
      const known = p.bosses.filter((b) => g.mind.seen.has(b) || slain(b)).map((b) => story(getEntity(b)?.name ?? ''));
      add(middle, {
        kind: 'boss', x, y, state: { slain: done }, place: p,
        title: calm ? t('mark.yielded') : done ? t('mark.slain') : t('mark.lair'), name: known.join(' · '), note: calm ? t('mark.aside') : done ? t('mark.noRise') : `${t('mark.dwells')}${threatWords(gravest(p.bosses.filter((b) => !slain(b)).map((b) => horrorGrade(g, b))))}`, // (and a lair's: seen or not, what it asks is known)
      }, 1.05, null, 'doors');
    }
  }

  for (const n of NPCS) { // the people met in the dream: a figure where they stand, named once met (2026-12-28: at every zoom; below .9 they were gone, and they are somewhere to go as much as a lit door is)
    const at = isAway(g, n.id) ? undefined : npcPlace(n);
    if (!at || !inRealm.has(realmAt(at.x, at.z)?.id ?? '') || !isExplored(ow.explored, at.x, at.z)) continue;
    const [x, y] = slid(n.id, screenX(view, at.x), screenY(view, at.z));
    if (!near(x, y)) continue;
    const met = ow.met.has(n.id);
    add(under, { kind: 'person', x, y, state: { met }, title: met ? t('mark.met') : t('mark.figure'), name: met ? story(n.name) : '', note: met ? '' : t('mark.speak') }, 0.8,
      full && met && detail >= DETAIL.peopleNames ? { text: story(n.name), x, y, size: 13 * k, color: DIM, gap: 0 } : null, 'people');
  }

  for (const s of SHUT_INS) { // those shut in (2026-12-27): their lit door, at every zoom, for it is somewhere to go
    const at = inRealm.has(s.region) ? speakerPlace(s.id) : undefined;
    if (!at || !isExplored(ow.explored, at.x, at.z)) continue;
    const [x, y] = slid(s.id, screenX(view, at.x), screenY(view, at.z));
    if (!near(x, y)) continue;
    const met = ow.met.has(s.id);
    add(under, { kind: 'person', x, y, state: { met, door: true }, title: met ? t('mark.doorMet') : t('mark.door'), name: met ? story(s.name) : '', note: met ? '' : t('mark.doorNote') }, 0.9,
      full && met && detail >= DETAIL.peopleNames ? { text: story(s.name), x, y, size: 13 * k, color: DIM, gap: 0 } : null, 'people');
  }

  for (const p of PLACE_PEOPLE) { // those who wait at the places (2026-12-28): once their ground is walked, they are sent for, or somebody has marked the place
    const at = inRealm.has(p.region) ? speakerPlace(p.id, g) : undefined; // (none: they are there no longer)
    if (!at || !demoAllows(g, at)) continue;
    const met = ow.met.has(p.id);
    const sent = canTrack(g, p.quest) || p.at.some((s) => ow.told.has(markedKey(s.poi)));
    if (!met && !sent && !isExplored(ow.explored, at.x, at.z)) continue;
    const [x, y] = slid(p.id, screenX(view, at.x), screenY(view, at.z));
    if (!near(x, y)) continue;
    const called = calledNow(g, p.id)!;
    add(beside, { kind: 'person', x, y, state: { met }, title: met ? t('mark.met') : t('mark.figure'), name: called, note: met ? '' : t('mark.speak') }, 0.8, // (as large as the fifteen are)
      full && (met || sent) && detail >= DETAIL.peopleNames ? { text: called, x, y, size: 13 * k, color: DIM, gap: 0 } : null, 'people');
  }

  for (const [id, stage] of ow.quests) { // where the thing one carries can be set down: every place that will take it, named at every zoom (2026-12-28)
    const goal = QUESTS[id]?.stages[stage]?.goal;
    if (goal?.kind !== 'lay') continue;
    for (const l of layPlaces(g, goal)) {
      if (!inRealm.has(realmAt(l.at.x, l.at.z)?.id ?? '')) continue;
      const [x, y] = [screenX(view, l.at.x), screenY(view, l.at.z)];
      if (!near(x, y)) continue;
      const followed = ow.tracked === id; // (the key is the followed quest's, as it is at the nearest of them: leadMark.ts)
      add(over, { kind: followed ? 'lead' : 'place', x, y, state: {}, title: story(ERRANDS[goal.thing]?.name ?? ''), name: l.name, note: t('mark.layNote') }, 1,
        full ? { text: l.name, x, y, size: 13 * k, color: followed ? BONE : DIM, gap: 0 } : null, 'people');
    }
  }

  if (!full || detail >= DETAIL.places) {
    for (const pl of realm.flatMap((r) => placesOf(r.id))) { // the named places found, marked and named last (round 18)
      if (!ow.places.has(pl.id)) continue;
      const [x, y] = [screenX(view, pl.x), screenY(view, pl.z)];
      add(under, { kind: 'place', x, y, state: {}, title: t('mark.place'), name: story(pl.name), note: '' }, 0.7,
        full && detail >= DETAIL.placeNames ? { text: story(pl.name), x, y, size: 12 * k, color: DIM, gap: 0 } : null, 'places');
    }
  }

  for (const r of realm) { // the secrets of the land (round 61): a grey ? where ground near one is charted, its kind's figure once found
    for (const site of poiSitesOf(r.id)) {
      const told = ow.told.has(markedKey(site.def.id)) && demoAllows(g, site); // (2026-12-28: somebody has said where it is, and what)
      const seen = poiMark(g, site);
      const mark = told && (seen === 'hidden' || seen === 'rumour') ? 'told' : seen;
      if (mark === 'hidden') continue;
      const [x, y] = slid(`poi:${site.def.id}`, screenX(view, site.x), screenY(view, site.z));
      if (!near(x, y)) continue;
      const rumour = mark === 'rumour';
      const named = !rumour && full && detail >= DETAIL.placeNames && placeAt(site.x, site.z)?.name !== site.def.name; // (a place the map already names under the same name is not named twice)
      add(middle, {
        kind: 'secret', x, y, state: rumour ? { rumour: true } : { poi: site.def.kind, spent: mark === 'spent' },
        title: rumour ? t('mark.strange') : SECRET_TITLE(site.def.kind), name: rumour ? '' : story(site.def.name),
        note: rumour ? t('mark.strangeNote') : mark === 'spent' ? t('mark.chestTaken') : site.def.hoard ? t('mark.chest') : '',
      }, 0.9, named ? { text: story(site.def.name), x, y, size: 12 * k, color: DIM, gap: 0 } : null, 'places');
    }
  }

  for (const d of g.ecs.query('drop')) {
    const at = g.ecs.c.transform.get(d)!.pos;
    add(over, { kind: 'echo', x: screenX(view, at.x), y: screenY(view, at.z), state: {}, title: t('mark.echo'), name: '', note: t('mark.echoNote') }, 0.85, null, 'places');
  }

  const scrawled = full ? wrongMark(g) : null; // in his own ink, and he does not remember it: there is always something there (systems/wrongThings.ts)
  if (scrawled && inRealm.has(realmAt(scrawled.x, scrawled.z)?.id ?? '')) {
    add(over, { kind: 'scrawl', x: screenX(view, scrawled.x), y: screenY(view, scrawled.z), state: { marked: isMarked() }, title: story(WRONG_MARK), name: '', note: '' }, 0.8, null, 'places');
  }

  const here = full ? new Set(markersHere(g)) : null;
  for (const pin of full ? markersIn(g, realm) : []) { // the investigator's own markers in the realm on show (the minimap draws them as beacons, upright: leadMark.ts)
    const r = unit * 0.95;
    const away = here!.has(pin) ? t('mark.away', { far: distanceWords(markerDistance(g, pin)) }) : ''; // no distance across realms
    add(over, { kind: 'marker', x: screenX(view, pin.x), y: screenY(view, pin.z) - PIN_TIP * r, state: {}, title: t('mark.marker'), name: away, note: t('mark.markerNote'), at: pin }, 0.95, null, 'places'); // its point on the place
  }

  if (full) {
    const anchors = [...middle.filter((m) => m.kind !== 'secret'), ...over];
    const movable = [...under, ...middle.filter((m) => m.kind === 'secret'), ...beside]; // (each gives way to those before it: a place keeps its ground, and whoever stands there is drawn next to it)
    for (let i = 0; i < movable.length; i++) {
      const m = movable[i];
      for (let pass = 0; pass < 2; pass++) {
        for (const other of anchors) {
          const [dx, dy] = [m.x - other.x, m.y - other.y];
          const minD = (m.r + other.r) * 1.08;
          const d = Math.hypot(dx, dy);
          if (d < minD) {
            const ang = d > 0.5 ? Math.atan2(dy, dx) : (i * 2.39996) % (Math.PI * 2);
            const push = minD - d;
            m.x += Math.cos(ang) * push;
            m.y += Math.sin(ang) * push;
          }
        }
        for (let j = 0; j < i; j++) {
          const other = movable[j];
          const [dx, dy] = [m.x - other.x, m.y - other.y];
          const minD = (m.r + other.r) * 0.96;
          const d = Math.hypot(dx, dy);
          if (d < minD) {
            const ang = d > 0.5 ? Math.atan2(dy, dx) : ((i + j + 1) * 2.39996) % (Math.PI * 2);
            const push = minD - d;
            m.x += Math.cos(ang) * push;
            m.y += Math.sin(ang) * push;
          }
        }
      }
      if (m.label) [m.label.x, m.label.y] = [m.x, m.y];
    }
  }

  if (full) {
    for (const r of realm) {
      const walked = ow.explored.get(r.id)?.some((v) => v > 0);
      const grade = r.bosses.length && (!g.demo || DEMO.regions.has(r.id)) ? landGrade(g, r.id) : null;
      if (!walked && !grade) continue; // (a realm that has nothing to say of itself is named once it is walked)
      const rc = regionRect(r);
      const land = { x0: screenX(view, rc.x1), y0: screenY(view, rc.z1), x1: screenX(view, rc.x0), y1: screenY(view, rc.z0) };
      const [x, y] = [(land.x0 + land.x1) / 2, walked ? land.y0 + 8 * k : (land.y0 + land.y1) / 2 - 18 * k]; // 2026-12-27: a realm not yet walked is named too, in the middle of its dark, so the map says what lies which way
      labels.regions.push({ text: story(r.name).toUpperCase(), x, y, size: 14 * k, color: walked ? BRASS : DIM, gap: 0, land });
      if (grave(grade)) labels.regions.push({ text: t(`threat.${grade}`), x, y: y + 20 * k, size: 11 * k, color: GRADE_COLOUR[grade], gap: 0, land }); // ...and whether it asks more than they have
    }
  }
  out.marks.push(...under, ...middle, ...beside, ...over);
  out.labels.push(...labels.signs, ...labels.regions, ...labels.doors, ...labels.people, ...labels.places);
  return out;
}

/** A star that is not there, for a failing mind's map (round 26): where, in canvas pixels, or null while the mind holds. */
export function falseSign(g: Game, view: MapView): { x: number; y: number } | null {
  const bucket = Math.floor(performance.now() / 1000 / SLIDE);
  const lie = falseStar(g.mind.sanity, bucket, Math.min(view.w, view.h) / 2);
  return lie && performance.now() % (SLIDE * 1000) < 4000 ? { x: view.w / 2 + lie.dx, y: view.h / 2 + lie.dy } : null;
}

/** The mark nearest a point on the canvas, within its own reach and `slack` pixels, if any; what lies on top (the last drawn) wins a tie. */
export function markAt(marks: readonly Mark[], x: number, y: number, slack = 4): Mark | null {
  let best: Mark | null = null;
  let bestD = Infinity;
  for (const m of marks) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d <= reach(m.kind, m.r) + slack && d <= bestD) [best, bestD] = [m, d];
  }
  return best;
}
