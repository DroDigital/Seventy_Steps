import { describe, expect, it } from 'vitest';
import { DISCOVERIES } from '../src/data/discoveriesAll';
import { LANGS } from '../src/data/lang';
import { QUESTS } from '../src/data/quests';
import { createWorldGame } from '../src/systems/game';
import { goalPlace, mainLead, trackedLead } from '../src/systems/lead';
import { startQuest, track } from '../src/systems/quests';
import { briefLine, distanceWords } from '../src/ui/questBrief';
import { onlyPassing, pointerAngle } from '../src/ui/questTracker';
import { worldLayout } from '../src/world/placements';

describe('the quest tracker (ui/questTracker.ts)', () => {
  it('names the quest and the goal of the lead: a first errand, then the open stage', () => {
    const g = createWorldGame();
    const first = mainLead(g)!;
    expect(first.title).toBe(QUESTS.sleepers.title);
    expect(first.goal).toEqual({ kind: 'talk', npc: 'peaslee' });
    expect(briefLine(first.goal)).toBe('Speak with Wingate Peaslee');
    startQuest(g, 'sleepers');
    const now = mainLead(g)!;
    expect([now.title, briefLine(now.goal)]).toEqual([QUESTS.sleepers.title, 'Speak with Walter Gilman']);
  });

  it('follows the side quest picked in the journal in place of the main line', () => {
    const g = createWorldGame();
    expect(trackedLead(g)).toBeNull();
    startQuest(g, 'zadok');
    expect(track(g, 'zadok')).toBe(true);
    const lead = trackedLead(g)!;
    expect(lead.title).toBe(QUESTS.zadok.title);
    expect(briefLine(lead.goal)).toBe('Bring Zadok Allen a dose of Laudanum');
  });

  it('says every stage of every quest in a line, in every language, with no word left unfilled', () => {
    for (const [id, q] of Object.entries(QUESTS)) {
      q.stages.forEach((s, i) => {
        const line = briefLine(s.goal, 2);
        expect(line.length, `${id} ${i}`).toBeGreaterThan(4);
        expect(line, `${id} ${i}`).not.toMatch(/[{}]|undefined/);
        expect(line.length, `${id} ${i}: short enough for the side of the screen`).toBeLessThan(90);
      });
    }
    for (const lang of LANGS) for (const k of ['talk', 'give', 'slay', 'reach', 'read', 'seals', 'rite', 'vigil', 'step', 'here', 'hunt', 'fetch', 'knock', 'door', 'nearer'] as const) expect(lang.table[`hud.track.${k}`], `${lang.id} ${k}`).toBeTruthy();
  });

  it('sets a name after a colon in German, French and Spanish, for many begin with a title or an article that a word before it would have to bend', () => {
    for (const { id, table } of LANGS) {
      if (id === 'en') continue; // (there the article stands small within the line: the next test)
      for (const k of ['talk', 'door', 'give', 'reach', 'ending', 'answer', 'visit', 'lay', 'seek', 'back'] as const) expect(table[`hud.track.${k}`], `${id} ${k}`).toMatch(/:[ \u00A0]\{name\}$/);
      for (const k of ['lead.speak', 'find.from', 'find.leftBy', 'talk.from'] as const) expect(table[k], `${id} ${k}`).toMatch(/:[ \u00A0]\{name\}/);
      for (const k of ['hud.callOn', 'hud.talkTo', 'hud.restAt'] as const) expect(table[k], `${id} ${k}`).toMatch(/:$/); // (the prompts put the name after them)
    }
  });

  it('sets a name that begins with an article small within an English line', () => {
    expect(briefLine({ kind: 'talk', npc: 'operator' })).toBe('Call on the Night Operator');
    expect(briefLine({ kind: 'slay', boss: 'dunwich_horror' })).toBe('Slay the Dunwich Horror');
    expect(briefLine({ kind: 'talk', npc: 'gilman' })).toBe('Speak with Walter Gilman');
  });

  it('says HERE at what is sought alone, not at a gate the way to it goes through', () => {
    const { gates, signs } = worldLayout();
    const fetch = { kind: 'fetch', thing: 'ammonia' } as const;
    for (const { x, z } of [...gates, ...signs]) expect(onlyPassing({ x, z }, fetch)).toBe(true);
    for (const [id, q] of Object.entries(QUESTS)) for (const s of q.stages) expect(onlyPassing(goalPlace(s.goal), s.goal), id).toBe(false);
    expect(onlyPassing(null, fetch)).toBe(false);
  });

  it("reads a discovery's acts: the altar's own words, a rite, a vigil", () => {
    const acts = Object.entries(DISCOVERIES).flatMap(([boss, d]) => d.steps.map((s, i) => ({ s, line: briefLine({ kind: 'step', boss, i }) })));
    const offer = acts.find((a) => a.s.kind === 'offer')!;
    expect(offer.line).toBe(offer.line.charAt(0).toUpperCase() + offer.line.slice(1));
    expect(acts.filter((a) => a.s.kind === 'rite').every((a) => a.line === 'Kindle the lights in their order')).toBe(true);
    expect(acts.filter((a) => a.s.kind === 'vigil').every((a) => a.line === 'Keep a vigil at the mark')).toBe(true);
  });

  it('counts the seals that have fallen, never above the count asked', () => {
    expect(briefLine({ kind: 'seals', count: 3 }, 1)).toBe('Break the seals · 1 of 3');
    expect(briefLine({ kind: 'seals', count: 3 }, 5)).toBe('Break the seals · 3 of 3');
  });

  it('reads a distance to the metre when near, to five when farther, in kilometres at a thousand', () => {
    expect(distanceWords(42.4)).toBe('42 m');
    expect(distanceWords(437)).toBe('435 m');
    expect(distanceWords(1260)).toBe('1.3 km');
  });

  it("points as the minimap does: ahead is up, the world's +x lies on the left, and it turns with the camera", () => {
    const o = { x: 0, z: 0 };
    expect(pointerAngle(o, { x: 0, z: 10 }, 0)).toBeCloseTo(-Math.PI / 2); // north, with the camera facing north
    expect(pointerAngle(o, { x: 10, z: 0 }, 0)).toBeCloseTo(Math.PI); // east lies on the left
    expect(pointerAngle(o, { x: 0, z: -10 }, 0)).toBeCloseTo(Math.PI / 2); // behind
    expect(pointerAngle(o, { x: 10, z: 0 }, Math.PI / 2)).toBeCloseTo(-Math.PI / 2); // the camera turned to face +x: it is ahead
  });
});
