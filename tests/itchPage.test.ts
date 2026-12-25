import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOCUMENTS } from '../src/data/documents';
import { DUNGEONS } from '../src/data/dungeons';
import { ENDINGS } from '../src/data/endings';
import { QUESTS } from '../src/data/quests';
import { REGIONS } from '../src/data/regions';
import { getEntity } from '../src/data/registry';
import { ROSTER_IDS } from '../src/data/roster';
import { WEAPONS } from '../src/data/weapons';
import { DEMO } from '../src/systems/demo';
import { worldLayout } from '../src/world/placements';

const at = (file: string): string => `packaging/itch-page/${file}`;
const page = JSON.parse(readFileSync(at('page.json'), 'utf8'));
const description = readFileSync(at('description.html'), 'utf8');
const install = readFileSync(at('install.html'), 'utf8');
const words = description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** The bosses: every creature with a fight written for it. */
const bosses = ROSTER_IDS.filter((id) => getEntity(id)?.bossScript);

describe('the itch.io page', () => {
  it('counts what is in the game', () => {
    const inDemo = new Set(worldLayout().spawns.filter((s) => s.id.startsWith('boss:') && DEMO.regions.has(s.region)).map((s) => s.entity));
    const stories = new Set(ROSTER_IDS.map((id) => getEntity(id)?.source));
    const claims = [
      `${REGIONS.filter((r) => r.id !== 'slumber_stairs').length} realms`, // (the stairs are the way between two of them)
      `fight ${bosses.length} bosses`,
      `${DUNGEONS.filter((d) => DEMO.regions.has(d.region)).length} dungeons and ${bosses.filter((id) => inDemo.has(id)).length} of the bosses`,
      `${ROSTER_IDS.length} creatures from ${stories.size} Lovecraft stories`,
      `${DUNGEONS.length} dungeons among them`,
      `${Object.keys(QUESTS).length} quests and ${Object.keys(DOCUMENTS).length} books and notes`,
    ];
    for (const claim of claims) expect(words, claim).toContain(claim);
    expect(page.tagline).toContain(`${bosses.length} bosses`);
    expect(Object.keys(WEAPONS)).toHaveLength(5); // "five melee weapons"
    expect(Object.keys(ENDINGS)).toHaveLength(3); // "three endings"
  });

  it('keeps to what itch.io allows', () => {
    expect(page.tagline.length).toBeLessThanOrEqual(120);
    expect(page.tags.length).toBeLessThanOrEqual(10);
    for (const html of [description, install]) {
      for (const [, names] of html.matchAll(/class="([^"]*)"/g)) for (const name of names.split(' ')) expect(name).toMatch(/^custom-/); // (any other class is stripped)
      expect(html).not.toMatch(/\sid=|href="#|style=|<script|<iframe/);
    }
    const css = readFileSync(at('style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, rule] of css.matchAll(/([^{}]+)\{/g)) expect(rule.trim()).toMatch(/^#wrapper \.formatted_description /);
  });

  it('has a place, a description and a size itch.io takes for each picture', () => {
    const slots = [...description.matchAll(/<img src="\{\{(\w+)\}\}" alt="([^"]+)">/g)];
    expect(slots.map((m) => m[1])).toEqual(page.pictures.filter((p: { slot?: string }) => p.slot).map((p: { slot: string }) => p.slot));
    expect(description.match(/<img/g)).toHaveLength(slots.length);
    for (const { file } of page.pictures) expect(statSync(at(file)).size, file).toBeLessThan(3_000_000);
  });

  it('says what the generative tools made, as the credits do', () => {
    for (const made of ['ElevenLabs', 'Suno', 'Claude Code', 'text and dialogue', 'pictures of the creatures', 'Tripo Studio']) expect(words, made).toContain(made);
  });
});
