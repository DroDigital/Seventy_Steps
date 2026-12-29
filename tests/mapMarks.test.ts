/**
 * What the map marks, and how it reads (round 60): the figures that are shown, the words each has, and what the zoom holds.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { setLocale } from '../src/core/i18n';
import { LANGS } from '../src/data/lang';
import { asksOf } from '../src/data/asks';
import { NPCS } from '../src/data/npcs';
import { markedKey, replyKey } from '../src/data/outsideKeys';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { REGIONS } from '../src/data/regions';
import { explore } from '../src/systems/exploration';
import { createWorldGame } from '../src/systems/game';
import { layPlaces } from '../src/systems/lead';
import { addMarker } from '../src/systems/marker';
import { speakerPlace } from '../src/systems/npcs';
import { track } from '../src/systems/quests';
import { reach } from '../src/ui/mapIcons';
import { DETAIL, gatherMarks, markAt, type Mark } from '../src/ui/mapMarks';
import type { MapView } from '../src/ui/mapView';
import { mapPlaces, realmOf } from '../src/world/mapData';
import { placesOf } from '../src/world/namedPlaces';
import { personSpot } from '../src/world/personAt';
import { realmAt } from '../src/world/worldMap';

/** A world game, the ground about the first Elder Sign not yet found seen (the one it begins at is found at once). */
function scene() {
  const g = createWorldGame();
  const first = mapPlaces().find((p) => p.kind === 'sign' && !g.overworld!.discovered.has(p.id))!;
  explore(g.overworld!.explored, first, 400);
  const realm = realmOf(first.region);
  const view = (scale: number): MapView => ({ cx: first.x, cz: first.z, scale, w: 1280, h: 720 });
  return { g, first, realm, view };
}

const of = (marks: readonly Mark[], kind: Mark['kind']): Mark[] => marks.filter((m) => m.kind === kind);

describe('what the map marks (round 60)', () => {
  afterEach(() => setLocale(0));

  it('marks a sign that is seen but not found dim, and says so; found, it is lit, named and chosen for a journey', () => {
    const { g, first, realm, view } = scene();
    let [marks, labels] = ((r) => [r.marks, r.labels] as const)(gatherMarks(g, view(2), realm, true, 7, 1));
    const dim = marks.find((m) => m.place?.id === first.id)!;
    expect(dim.state.lit).toBe(false);
    expect(dim.name).toBe('');
    expect(dim.note).toMatch(/light it/i);
    expect(labels.some((l) => l.text === first.name)).toBe(false); // an unfound sign is not named
    g.overworld!.discovered.add(first.id);
    [marks, labels] = ((r) => [r.marks, r.labels] as const)(gatherMarks(g, view(2), realm, true, 7, 1));
    const lit = marks.find((m) => m.place?.id === first.id)!;
    expect(lit.state.lit).toBe(true);
    expect(lit.name).toBe(first.name);
    expect(lit.note).toMatch(/fast travel/i);
    expect(labels.some((l) => l.text === first.name)).toBe(true);
  });

  it('holds back the places found until the map is zoomed in, shows the people at every zoom, and all of it on the minimap as ever', () => {
    const { g, first, realm, view } = scene();
    const [ow, npc] = [g.overworld!, NPCS.find((n) => ow_has(g, n.id))];
    for (const r of REGIONS) for (const pl of placesOf(r.id)) ow.places.add(pl.id);
    for (const n of NPCS) ow.met.add(n.id);
    explore(ow.explored, first, 4000);
    const far = gatherMarks(g, view(DETAIL.places * 0.35), realm, true, 7, 1);
    expect(of(far.marks, 'person').filter((m) => !m.state.door).length).toBeGreaterThan(0); // (2026-12-28: they are somewhere to go, as the lit doors are)
    expect(of(far.marks, 'person').filter((m) => m.state.door).length).toBeGreaterThan(0);
    expect(of(far.marks, 'place')).toHaveLength(0);
    expect(far.labels.filter((l) => NPCS.some((n) => n.name === l.text)), 'and named further in').toHaveLength(0);
    const near = gatherMarks(g, view(DETAIL.placeNames * 1.5), realm, true, 7, 1);
    expect(of(near.marks, 'place').length + of(near.marks, 'person').length).toBeGreaterThan(0);
    const mini = gatherMarks(g, view(0.5), realm, false, 5, 1);
    expect(of(mini.marks, 'person').length + of(mini.marks, 'place').length).toBeGreaterThan(0);
    expect(mini.labels).toHaveLength(0); // the minimap names nothing
    expect(npc === undefined || typeof npc.name === 'string').toBe(true);
  });

  it('names a person only once met, and the names of the places only as far in as they can be read', () => {
    const { g, first, realm, view } = scene();
    const ow = g.overworld!;
    for (const n of NPCS) ow.met.add(n.id);
    for (const r of REGIONS) for (const pl of placesOf(r.id)) ow.places.add(pl.id);
    explore(ow.explored, first, 4000);
    const mid = gatherMarks(g, view((DETAIL.peopleNames + DETAIL.placeNames) / 2), realm, true, 7, 1).labels.map((l) => l.text);
    const deep = gatherMarks(g, view(DETAIL.placeNames * 1.2), realm, true, 7, 1).labels.map((l) => l.text);
    expect(deep.length).toBeGreaterThan(mid.length);
  });

  it('shows those who wait at the places of interest like a lit door: once their ground is walked, they are sent for, or the place is marked, beside the mark of the place itself', () => {
    for (const p of PLACE_PEOPLE) {
      const at = speakerPlace(p.id, createWorldGame())!;
      const realm = realmOf(p.region);
      const v = (scale: number): MapView => ({ cx: at.x, cz: at.z, scale, w: 1280, h: 720 });
      const theirs = (g: ReturnType<typeof createWorldGame>, scale = 3): Mark | undefined =>
        of(gatherMarks(g, v(scale), realm, true, 7, 1).marks, 'person').filter((m) => !m.state.door).sort((a, b) => Math.hypot(a.x - 640, a.y - 360) - Math.hypot(b.x - 640, b.y - 360)).find((m) => Math.hypot(m.x - 640, m.y - 360) < 40);
      const none = createWorldGame();
      none.overworld!.explored.clear();
      expect(theirs(none), `${p.id}: nobody has been there, or said a word`).toBeUndefined();

      const walked = createWorldGame();
      explore(walked.overworld!.explored, at, 100);
      for (const scale of [0.2, 0.8, 3]) expect(theirs(walked, scale), `${p.id}: at ${scale}`).toBeDefined();
      expect(theirs(walked)!.name, 'and no name before it is told').not.toBe(p.name);

      const sent = createWorldGame();
      sent.overworld!.explored.clear();
      sent.overworld!.quests.set(p.quest, 0);
      expect(theirs(sent), `${p.id}: sent for`).toBeDefined();

      const marked = createWorldGame();
      marked.overworld!.explored.clear();
      const poi = personSpot(p.id, marked)!.poi; // (where they stand at the start)
      marked.overworld!.told.add(markedKey(poi));
      const all = gatherMarks(marked, v(3), realm, true, 7, 1).marks;
      const [who, place] = [theirs(marked)!, of(all, 'secret').sort((a, b) => Math.hypot(a.x - 640, a.y - 360) - Math.hypot(b.x - 640, b.y - 360))[0]!];
      expect(who, `${p.id}: marked`).toBeDefined();
      expect(place, `${poi} stands too`).toBeDefined();
      expect(Math.hypot(who.x - place.x, who.y - place.y), 'side by side').toBeGreaterThan((who.r + place.r) * 0.6);
    }
  });

  it('marks every place that will take what one carries, with its name, at every zoom', () => {
    let seen = 0;
    for (const p of PLACE_PEOPLE)
      for (const [i, { goal }] of p.tale.stages.entries()) {
        if (goal.kind !== 'lay') continue;
        const before = p.tale.stages[i - 1]?.goal; // (what was answered a stage before may decide where it can be laid: every answer in its turn)
        const asked = before?.kind === 'answer' ? asksOf(before.npc)!.questions.find((q) => q.id === before.question)! : null;
        for (const reply of asked?.replies ?? [null]) {
          const g = createWorldGame();
          g.overworld!.quests.set(p.quest, i);
          if (asked && reply) g.overworld!.told.add(replyKey(p.id, asked.id, reply.id));
          track(g, p.quest);
          const places = layPlaces(g, goal);
          expect(places.length, `${p.quest}, answered ${reply?.id ?? 'nothing'}`).toBeGreaterThan(0);
          for (const l of places)
            for (const scale of [0.2, 0.8, 3]) {
              const realm = realmOf(realmAt(l.at.x, l.at.z)!.id);
              const { marks, labels } = gatherMarks(g, { cx: l.at.x, cz: l.at.z, scale, w: 1280, h: 720 }, realm, true, 7, 1);
              expect(marks.some((m) => m.kind === 'lead' && m.name === l.name), `${l.id} at ${scale}`).toBe(true);
              expect(labels.some((x) => x.text === l.name)).toBe(true);
              seen++;
            }
        }
      }
    expect(seen).toBeGreaterThan(0);
  });

  it('puts the signs first among the names, so that they are the ones that are kept when there is no room', () => {
    const { g, first, realm, view } = scene();
    const ow = g.overworld!;
    ow.discovered.add(first.id);
    for (const n of NPCS) ow.met.add(n.id);
    explore(ow.explored, first, 4000);
    const { labels } = gatherMarks(g, view(DETAIL.placeNames * 1.2), realm, true, 7, 1);
    expect(labels[0].text).toBe(first.name);
  });

  it('describes a horror\'s lair by what is known of it: no name until met, and struck from the living once slain', () => {
    const { g, first, realm } = scene();
    const lair = mapPlaces().find((p) => p.kind === 'arena' && realmOf(p.region) === realm)!;
    explore(g.overworld!.explored, lair, 300);
    const [x, z] = [lair.x, lair.z];
    const v: MapView = { cx: x, cz: z, scale: 2, w: 1280, h: 720 };
    const before = gatherMarks(g, v, realm, true, 7, 1).marks.find((m) => m.place === lair)!;
    expect(before.kind).toBe('boss');
    expect(before.state.slain).toBe(false);
    expect(before.name).toBe('');
    g.mind.seen.add(lair.bosses[0]);
    const met = gatherMarks(g, v, realm, true, 7, 1).marks.find((m) => m.place === lair)!;
    expect(met.name).not.toBe('');
    for (const b of lair.bosses) g.overworld!.slain.add(`boss:${b}`);
    const done = gatherMarks(g, v, realm, true, 7, 1).marks.find((m) => m.place === lair)!;
    expect(done.state.slain).toBe(true);
    expect(done.title).toMatch(/slain/i);
    expect(first).toBeDefined();
  });

  it('says how far a marker is in the language chosen, as the tracker under the minimap writes a distance', () => {
    const g = createWorldGame();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(addMarker(g, { x: at.x, z: at.z + 262 })).toBe('added');
    const said = LANGS.map((_, i) => {
      setLocale(i);
      return gatherMarks(g, { cx: at.x, cz: at.z, scale: 1, w: 1280, h: 720 }, realmOf('hub'), true, 7, 1).marks.find((m) => m.kind === 'marker')!.name;
    });
    expect(said).toEqual(['260 m away', '260 m entfernt', 'à 260 m', 'a 260 m']);
  });

  it('keeps a mark until it is wholly off the chart, however large it is drawn', () => {
    const { g, first, realm } = scene();
    for (const unit of [10, 20, 37.5, 75]) { // the interface at its own size, on a window twice as tall, at the largest setting, and that on a dense screen
      const off = (by: number): boolean => gatherMarks(g, { cx: first.x, cz: first.z - (360 + by) / 2, scale: 2, w: 1280, h: 720 }, realm, true, unit, unit / 10).marks.some((m) => m.place?.id === first.id);
      expect([off(0), off(reach('sign', unit) - 1), off(unit * 3)], `a mark of ${unit} pixels`).toEqual([true, true, false]);
    }
  });

  it('picks the mark under a point within its reach, the one drawn on top winning where two lie close', () => {
    const marks = [
      { kind: 'sign', x: 100, y: 100, r: 7 },
      { kind: 'dungeon', x: 104, y: 100, r: 7 },
      { kind: 'gate', x: 300, y: 300, r: 7 },
    ] as unknown as Mark[];
    expect(markAt(marks, 301, 301)?.kind).toBe('gate');
    expect(markAt(marks, 104, 100)?.kind).toBe('dungeon');
    expect(markAt(marks, 100, 100)?.kind).toBe('sign');
    expect(markAt(marks, 200, 200)).toBeNull();
  });
});

const ow_has = (g: { overworld?: { met: Set<string> } | null }, id: string): boolean => !!g.overworld?.met.has(id);
