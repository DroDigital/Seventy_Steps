/**
 * The compass in what is said to a player (2026-12-28). Playtest round 13 turned the map about, so that +x is drawn to the left and is
 * west, and the words kept the old frame: Peaslee, the first chapter's card and the journal's first notes sent every new investigator
 * west, into Providence, when Arkham lies to the east. Every wind said of a place is held here to the map as it is drawn, in every
 * language; a new line with a wind in it has to say here which two places it speaks of.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { XZ } from '../src/core/geom';
import { setLocale, story } from '../src/core/i18n';
import { LANGS, type Key } from '../src/data/lang';
import { QUESTS } from '../src/data/quests';
import { getRegion } from '../src/data/regions';
import { npcLines } from '../src/data/speechLines';
import { windOf, WINDS, type Wind } from '../src/systems/guidance';
import { worldLayout } from '../src/world/placements';
import { regionRect } from '../src/world/worldMap';

const w = worldLayout();
const sign = (id: string): XZ => w.signs.find((s) => s.id === id)!;
const middle = (id: string): XZ => {
  const r = regionRect(getRegion(id)!);
  return { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
};
const horror = (id: string): XZ => {
  const s = w.spawns.find((x) => x.id === `boss:${id}`)!;
  return s.arena ?? s.at;
};
const room = (dungeon: string, id: string): XZ => w.dungeons.find((d) => d.layout.def.id === dungeon)!.layout.rooms.find((r) => r.def.id === id)!;

/** What is said of a place with a wind in it: a piece of the English words, and the two places it is said between. */
const SAID: readonly { words: string; from: XZ; to: XZ }[] = [
  { words: 'north-east across the university grounds', from: sign('hub_quad'), to: sign('hub_dream') },
  { words: 'in Arkham, east of the university', from: middle('hub'), to: middle('arkham') },
  { words: 'and the road east', from: sign('hub_quad'), to: sign('arkham_streets') },
  { words: 'on the north side of town', from: middle('arkham'), to: sign('arkham_witch') },
  { words: 'off the landing, to the east', from: room('witch_house', 'landing'), to: room('witch_house', 'closet') },
  { words: 'south-west of here, under the old farm', from: sign('prov_benefit'), to: sign('prov_catacombs') },
  { words: "Sentinel Hill's to the east", from: sign('dunwich_village'), to: sign('dunwich_sentinel') },
  { words: 'under the sand to the north-east', from: sign('pnakotus_camp'), to: sign('pnakotus_archives') },
  { words: 'south-west of the landing', from: sign('yuggoth_landing'), to: sign('yuggoth_cities') },
  { words: 'the span north of the First Gate', from: sign('beyond_first'), to: horror('umr_at_tawil') },
  { words: "west of Azathoth's arena", from: horror('azathoth'), to: horror('nyarlathotep') },
];

/** A wind in a language's own words: its two halves, as `WINDS` writes them. */
const HALF: Readonly<Record<string, string>> = { nord: 'n', nörd: 'n', north: 'n', nor: 'n', norte: 'n', süd: 's', sud: 's', south: 's', su: 's', sur: 's', ost: 'e', öst: 'e', est: 'e', east: 'e', este: 'e', west: 'w', ouest: 'w', oeste: 'w' };
const WORD: Readonly<Record<string, RegExp>> = {
  en: /(?<!\p{L})(north|south)?-?(east|west)?(?!\p{L})/gu,
  de: /(?<!\p{L})(nord|nörd|süd)?(ost|öst|west)?(?:lich|en)(?!\p{L})/giu, // (Herbert West and his Reagent are nobody's wind)
  fr: /(?:(?<!\p{L})au |[ld]['’])(nord|sud)?-?(est|ouest)?(?!\p{L})/giu, // (never the verb `est`)
  es: /(?<!\p{L})(?:al|el|del) (nor|sur|su)?(?:d|r)?(este|oeste|norte|sur)?(?!\p{L})/giu, // (nor `este`, this)
};
const windsIn = (text: string, lang: string): string[] =>
  [...text.replace(/\u00a0/g, ' ').matchAll(WORD[lang]!)].map((m) => `${HALF[(m[1] ?? '').toLowerCase()] ?? ''}${HALF[(m[2] ?? '').toLowerCase()] ?? ''}`).filter(Boolean);

/** Every line that tells a player where to go: the quests' in the journal, the people's, and the chapters' cards. */
const LINES: readonly { of: string; en: string; in: (lang: number) => string }[] = [
  ...Object.entries(QUESTS).flatMap(([id, q]) => [...q.stages.map((s) => s.note), q.done].map((en) => ({ of: `quest ${id}`, en, in: () => story(en) }))),
  ...npcLines().map((l) => ({ of: l.speaker, en: l.text, in: () => story(l.text) })),
  ...(Object.keys(LANGS[0].table) as Key[]).filter((k) => /^part\..*\.line$/.test(k)).map((k) => ({ of: k, en: LANGS[0].table[k], in: (lang: number) => LANGS[lang].table[k] })),
];
/** How far apart two winds lie, in degrees. */
const apart = (a: XZ, b: XZ, wind: Wind): number => {
  const turn = (Math.atan2(a.x - b.x, b.z - a.z) * 180) / Math.PI;
  return Math.abs(((turn - WINDS.indexOf(wind) * 45 + 540) % 360) - 180);
};

describe('2026-12-28: a wind said of a place is the map\'s, as it is drawn', () => {
  afterEach(() => setLocale(0));

  it('every wind in the journal, in what people say and on the chapters\' cards is the one the place lies toward', () => {
    for (const s of SAID) {
      const line = LINES.find((l) => l.en.includes(s.words));
      expect(line, `nobody says "${s.words}" any more`).toBeTruthy();
      const [wind] = windsIn(s.words, 'en') as Wind[];
      expect(WINDS, s.words).toContain(wind);
      expect(apart(s.from, s.to, wind), `${line!.of}: "${s.words}", and it lies ${windOf(s.from, s.to)}`).toBeLessThan(30); // (a person's word, not a surveyor's)
    }
  });

  it('no line has a wind in it whose two places are not told here', () => {
    const left = LINES.filter((l) => windsIn(l.en, 'en').length > SAID.filter((s) => l.en.includes(s.words)).length);
    expect(left.map((l) => `${l.of}: ${l.en}`)).toEqual([]);
  });

  it('every language says the same wind', () => {
    const with_ = LINES.filter((l) => windsIn(l.en, 'en').length);
    expect(with_.length).toBe(SAID.length);
    for (let i = 1; i < LANGS.length; i++) {
      setLocale(i);
      for (const l of with_) expect(windsIn(l.in(i), LANGS[i].id), `${LANGS[i].id} ${l.of}: ${l.in(i)}`).toEqual(windsIn(l.en, 'en'));
    }
  });
});
