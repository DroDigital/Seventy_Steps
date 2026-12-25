import { describe, expect, it, vi } from 'vitest';
import { HABITS, TIER_NAMES, weaknessLine, wherever } from '../src/data/bestiaryFacts';
import { FIELD_NOTES } from '../src/data/bestiaryNotes';
import { DISCOVERIES } from '../src/data/discoveriesAll';
import { DOCUMENTS, NOTE_SITES } from '../src/data/documents';
import { ENTITIES, getEntity } from '../src/data/registry';
import { ARCHETYPE_IDS, TIERS } from '../src/data/schema';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { OTHER_BODY } from '../src/systems/insight';
import { beheld, shapesOf } from '../src/ui/bestiaryPage';
import { worldLayout } from '../src/world/placements';

const models = vi.hoisted(() => ({ read: true }));
vi.mock('../src/render/beastStage', () => ({ modelled: () => models.read, paintModel: () => false }));

describe('the bestiary (round 34)', () => {
  it('has a field note for every creature, and none for anything not in the roster', () => {
    const ids = new Set(ENTITIES.map((e) => e.id));
    expect(ENTITIES.filter((e) => !FIELD_NOTES[e.id]).map((e) => e.id)).toEqual([]);
    expect(Object.keys(FIELD_NOTES).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('keeps its notes to a line or two, finished, and in their own words', () => {
    for (const [id, note] of Object.entries(FIELD_NOTES)) {
      expect(note.length, id).toBeGreaterThan(60);
      expect(note.length, id).toBeLessThan(260);
      expect(/[.!?"”]$/.test(note), `${id} ends`).toBe(true);
      expect(note, id).not.toMatch(/\s{2,}|undefined|TODO/);
    }
    expect(new Set(Object.values(FIELD_NOTES)).size).toBe(Object.keys(FIELD_NOTES).length);
  });

  it('says how every kind of behaviour fights, and names every tier', () => {
    expect(ARCHETYPE_IDS.filter((a) => !HABITS[a])).toEqual([]);
    expect(TIERS.filter((t) => !TIER_NAMES[t])).toEqual([]);
  });

  it('writes down what hurts a creature and what turns the blow, and where it is met', () => {
    expect(weaknessLine({ weak: ['fire'], resist: ['slash', 'shot'] })).toBe('Hurt by fire. Turns the blade and the revolver.');
    expect(weaknessLine({})).toBe('');
    for (const e of ENTITIES) {
      expect(e.regions.every((r) => REGIONS.some((x) => x.id === r)), e.id).toBe(true);
      expect(wherever(e).length, e.id).toBeGreaterThan(0);
    }
  });

  it('lists only what has been beheld, in the roster\'s order', () => {
    const mind = { seen: new Set(['mi_go', 'deep_one', 'not_a_creature']) } as never;
    expect(beheld({ mind }).map((e) => e.id)).toEqual(['deep_one', 'mi_go']);
  });

  it('has a page for the other body of a creature that has been seen in it, by how it comes to be (2026-12-25)', () => {
    const g = { overworld: { told: new Set(['deep_one', 'whisperer', 'nyarlathotep', 'dagon_priest', 'zoog'].map((id) => OTHER_BODY + id)) } } as never;
    const of = (id: string) => shapesOf(g, getEntity(id)!).map((s) => [s.key, s.e.name, s.how]);
    expect(of('deep_one')).toEqual([['deep_one', 'Deep One', undefined], ['deep_one#eldritch', 'Deep One', 'To a failing mind']]);
    expect(of('whisperer')[1]).toEqual(['whisperer#eldritch', getEntity('whisperer')!.name, 'In its true form']);
    expect(of('nyarlathotep')[1]![1], 'by the name it has then').toBe('Nyarlathotep, the Crawling Chaos');
    expect(of('serpent_man'), 'never seen so').toHaveLength(1);
    expect([of('dagon_priest'), of('zoog')].map((s) => s.length), 'none where it has no other').toEqual([1, 1]);
    models.read = false;
    expect(of('deep_one'), 'nor where there is no model to show').toHaveLength(1);
    models.read = true;
  });
});

describe('the field notes left about the world (round 34)', () => {
  it('has a note to find in every realm, two in most, each of them written', () => {
    for (const r of REGIONS) expect((NOTE_SITES[r.id] ?? []).length, r.id).toBeGreaterThanOrEqual(LANDLESS.has(r.id) ? 0 : 1); // (round 123: no ground to leave a note on in the Stairs of Slumber's realm)
    for (const sites of Object.values(NOTE_SITES)) for (const [name] of sites) expect(DOCUMENTS[name]?.kind, name).toBe('note');
    expect(Object.entries(NOTE_SITES).filter(([, s]) => s.length >= 2).length).toBeGreaterThanOrEqual(12);
  });

  it('puts every one of them in the world, once, on dry ground clear of any dungeon (the pages of the courts too)', () => {
    const placed = worldLayout().tomes.filter((t) => t.note).map((t) => t.name);
    const wanted = [...Object.values(NOTE_SITES).flat().map(([n]) => n), ...Object.values(DISCOVERIES).flatMap((d) => d.leaves.map((l) => l.doc))]; // (and the pages in the courts of the horrors' houses, round 63)
    expect(placed.sort()).toEqual([...wanted].sort());
    expect(Object.keys(DOCUMENTS).filter((n) => DOCUMENTS[n].kind === 'note').sort()).toEqual([...wanted].sort()); // none written and never placed
  });

  it('keeps the open-world boss arena notes short and free of old gate-puzzle instructions', () => {
    const courtNotes = Object.values(DISCOVERIES).flatMap((d) => d.leaves.map((l) => l.doc));
    expect(courtNotes.length).toBeGreaterThan(0);
    for (const name of courtNotes) {
      const doc = DOCUMENTS[name];
      expect(doc?.kind, name).toBe('note');
      expect(doc.text.length, name).toBeLessThanOrEqual(2);
      const joined = doc.text.join(' ');
      const words = joined.split(/\s+/).filter(Boolean).length;
      expect(words, `${name} words`).toBeLessThanOrEqual(80);
      expect(joined.length, `${name} chars`).toBeLessThanOrEqual(450);
      expect(joined, `${name} puzzle remnant`).not.toMatch(/\b(lit in order|four (lamps|lights|braziers|pipes|green fires)|three (candles|lifts)|hour before (dawn|sunrise)|pay it plainly|echoes|laudanum|keep a clear head|keeps one’s head clear|takes a toll|asks a toll|out of its turn)\b/i);
    }
  });
});
