import { afterEach, describe, expect, it } from 'vitest';
import { setLocale, story } from '../src/core/i18n';
import { CLAIM_AGAIN, NOTES_OF, SUNG_AFTER, type ClaimAgain } from '../src/data/claimNights';
import { HELD, NOTES, RHYME, STOPS, TONE, TUNE } from '../src/data/claimSong';
import { CLAIM_PARTS, CLAIM_PIECES, partAt } from '../src/data/claimSound';
import { SUNG_NEARER } from '../src/data/cutscenesClaim';
import { drownedKey, stepSungKey, sungAtKey, sungKey } from '../src/data/outsideKeys';
import { SIM } from '../src/data/tuning';
import { goesStill, speechless } from '../src/systems/claimStill';
import { coupletAt, hushSong, lastWordOf, nextSong, SECOND_LINE, singNow, songSystem, SUNG_WHEN } from '../src/systems/claimSung';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import type { GameEvents } from '../src/systems/gameEvents';
import { claim, remeasure } from '../src/systems/outsideness';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { SEAL_REGIONS, sealsBroken } from '../src/systems/sealCount';
import { sungTo, sungWords } from '../src/ui/sungLine';
import { record } from './worldHelpers';

/**
 * What is sung in the night sky (2027-01-02; docs/OUTSIDENESS.md 4.5, 4.6): the tune and its words, when each of them is sung in the nights after, what ends one, and how its words are
 * read. How it is heard and seen: tests/claimSongs.test.ts.
 */

/** Him under an open sky in Arkham with nobody near, the night behind him, and what is sung to everybody first after it (the first line once more) as well. */
function out(): Game {
  const g = createGame({ bare: true, luck: false, seed: 5 } as Parameters<typeof createGame>[0]);
  g.overworld = createOverworld('arkham');
  g.overworld.region = 'arkham';
  for (const e of [...g.ecs.c.dread.keys()]) g.ecs.despawn(e);
  claim(g);
  g.overworld.told.add(stepSungKey(1));
  return g;
}
/** The rule alone: nothing else of the game has a say in it. */
const step = (g: Game, seconds: number): void => {
  for (let i = 0; i < seconds * SIM.hz; i++) {
    g.frame++;
    songSystem(g);
  }
};
/** Until one begins: the seconds that took, or null. */
function begins(g: Game, most: number): number | null {
  for (let i = 0; i < most * SIM.hz; i++) {
    if (g.overworld!.singing) return i / SIM.hz;
    step(g, 1 / SIM.hz);
  }
  return null;
}
const falls = (g: Game, region: string): void => void g.overworld!.slain.add(`boss:${SEAL_REGIONS.find((r) => r.id === region)!.bosses[0]}`);
const ended = (g: Game): GameEvents['SungThrough'][] => record(g, 'SungThrough');

afterEach(() => setLocale(0));

describe('the song', () => {
  it('has the words of the star in Polaris, letter by letter', () => {
    expect(RHYME.flat()).toEqual([
      'Slumber, watcher, till the spheres', 'Six and twenty thousand years', 'Have revolv’d, and I return', 'To the spot where now I burn.', 'Other stars anon shall rise',
      'To the axis of the skies;', 'Stars that soothe and stars that bless', 'With a sweet forgetfulness:', 'Only when my round is o’er', 'Shall the past disturb thy door.',
    ]);
  });

  it('is made of whole overtones of one tone; every couplet wants to go on but the last, which comes home', () => {
    for (const n of [...NOTES, ...NOTES_OF.seal, ...NOTES_OF.step]) expect(Number.isInteger(n.overtone) && n.overtone > 6 && n.overtone < 14, `${n.overtone}`).toBe(true);
    expect(TONE).toBeCloseTo(36.708, 3);
    for (const line of [TUNE.first, TUNE.second, TUNE.last]) expect(line).toHaveLength(HELD.length);
    expect([TUNE.first.at(-1), TUNE.second.at(-1), TUNE.last.at(-1)]).toEqual([8, 9, 8]);
  });

  it('each note of its night lies in the part of the recording that sounds then, and none after they have stopped', () => {
    for (const n of NOTES) expect(partAt(n.at + 0.05), `${n.at}`).not.toBeNull();
    expect(Math.max(...NOTES.map((n) => n.at))).toBeLessThan(STOPS);
    for (let t = STOPS; t < 59; t += 0.1) expect(partAt(t), `${t}`).toBeNull();
    expect(CLAIM_PARTS.every((p) => p.to <= STOPS || p.from >= 59)).toBe(true);
  });

  it('a later night’s lasts as long as its recording, which begins when one has had the time to look up', () => {
    for (const n of [1, 2, 3, 4] as const) {
      expect(CLAIM_AGAIN.seal.seconds).toBeCloseTo(SUNG_AFTER + CLAIM_PIECES[`couplet${n}`].lasts, 1);
      expect(CLAIM_AGAIN.step.seconds).toBeGreaterThan(SUNG_AFTER + CLAIM_PIECES[`step${n}`].lasts - 0.05);
    }
    for (const what of ['seal', 'step'] as ClaimAgain[]) expect(NOTES_OF[what][0]!.at).toBeCloseTo(SUNG_AFTER + 0.5, 6);
  });
});

describe('when it is sung again', () => {
  it('not at once after that night, however many seals were broken before it: then the first of them, and only under an open sky', () => {
    const g = out();
    falls(g, 'arkham');
    goesStill(g); // (the last second of its night)
    g.overworld!.region = 'dreamlands'; // (no sky of that kind there)
    expect(begins(g, SUNG_WHEN.apart + 12)).toBeNull();
    g.overworld!.region = 'arkham';
    const took = begins(g, 30);
    expect(took).toBeGreaterThan(SUNG_WHEN.calm - 1);
    expect(took).toBeLessThan(SUNG_WHEN.calm + 2);
    const soon = out();
    falls(soon, 'arkham');
    goesStill(soon);
    expect(begins(soon, SUNG_WHEN.apart)).toBeNull();
    expect(begins(soon, 30)).not.toBeNull();
  });

  it('whichever lands he goes to first, he hears each of the first eight lines once, in their order', () => {
    for (const order of [SEAL_REGIONS.map((r) => r.id), SEAL_REGIONS.map((r) => r.id).reverse()]) {
      const g = out();
      const through = ended(g);
      const sung = record(g, 'Sung');
      for (const region of order.slice(0, 6)) {
        falls(g, region);
        const due = sealsBroken(g);
        if (begins(g, SUNG_WHEN.apart + SUNG_WHEN.calm + 4) === null) expect(due, region).toBeGreaterThan(SUNG_WHEN.couplets);
        else step(g, CLAIM_AGAIN.seal.seconds + 0.5);
      }
      expect(sung.flatMap((e) => e.lines)).toEqual(RHYME.slice(0, 4).flat());
      expect(through.map((e) => [e.what, e.n, e.by])).toEqual([1, 2, 3, 4].map((n) => ['seal', n, null]));
      for (const n of [1, 2, 3, 4]) expect(g.overworld!.told.has(sungKey(n)) && g.overworld!.told.has(sungAtKey(n, 'arkham'))).toBe(true);
      expect(nextSong(g)).toBeNull();
    }
  }, 60_000);

  it('a step nearer to the tall man has the first line again before any couplet; of two taken at once the nearer is heard', () => {
    const g = out();
    g.overworld!.told.delete(stepSungKey(1));
    falls(g, 'arkham');
    expect(nextSong(g)).toEqual({ what: 'step', n: 1 }); // (to everybody who has seen it: that it comes again)
    setStage(g, 3);
    expect(nextSong(g)).toEqual({ what: 'step', n: 3 });
    expect(begins(g, 30)).not.toBeNull();
    expect(g.overworld!.singing).toMatchObject({ what: 'step', n: 3 });
    step(g, CLAIM_AGAIN.step.seconds + 0.5);
    expect([1, 2, 3, 4].map((n) => g.overworld!.told.has(stepSungKey(n)))).toEqual([true, true, true, false]);
    expect(nextSong(g)).toEqual({ what: 'seal', n: 1 });
    setStage(g, 5); // (where there is nothing to hear any more)
    expect(nextSong(g)).toEqual({ what: 'seal', n: 1 });
  });

  it('broken off before its last word it is sung another time, and sooner; after that it was heard', () => {
    const g = out();
    falls(g, 'arkham');
    const [cut, through] = [record(g, 'SungCut'), ended(g)];
    expect(singNow(g)).toBe(true);
    step(g, lastWordOf('seal') - 1);
    g.overworld!.region = 'dreamlands';
    step(g, 0.1);
    expect([cut, through, g.overworld!.singing]).toEqual([[{ by: null }], [], undefined]);
    expect(nextSong(g)).toEqual({ what: 'seal', n: 1 });
    g.overworld!.region = 'arkham';
    expect(begins(g, 60)).toBeGreaterThan(40);
    step(g, lastWordOf('seal') + 0.2);
    g.overworld!.region = 'dreamlands';
    step(g, CLAIM_AGAIN.seal.seconds);
    expect(through).toEqual([{ what: 'seal', n: 1, by: null }]);
    expect(cut).toHaveLength(1);
  });

  it('a noise goes over it until its last word is out, is kept with whose it was, and lets the next one wait as long', () => {
    const g = out();
    for (const region of ['arkham', 'dunwich']) falls(g, region);
    const [cut, through] = [record(g, 'SungCut'), ended(g)];
    expect([hushSong(g, 'kitten'), coupletAt(g)]).toEqual([false, null]);
    singNow(g);
    step(g, SECOND_LINE[0] + 1);
    expect(coupletAt(g)).toBeCloseTo(SECOND_LINE[0] + 1, 1);
    expect([hushSong(g, 'kitten'), hushSong(g, 'prayer'), coupletAt(g)]).toEqual([true, false, null]);
    step(g, CLAIM_AGAIN.seal.seconds);
    expect([cut, through]).toEqual([[{ by: 'kitten' }], [{ what: 'seal', n: 1, by: 'kitten' }]]);
    expect([g.overworld!.told.has(drownedKey(1, 'kitten')), g.overworld!.told.has(sungKey(1))]).toEqual([true, false]);
    expect(begins(g, SUNG_WHEN.apart - CLAIM_AGAIN.seal.seconds)).toBeNull();
    expect(begins(g, 40)).not.toBeNull();
    step(g, lastWordOf('seal') + 0.1);
    expect(hushSong(g, 'hymn')).toBe(false);
  });

  it('nobody speaks into it, and nothing is found; once a noise is over it everything may', () => {
    const g = out();
    expect(speechless(g)).toBe(false);
    singNow(g);
    expect(speechless(g)).toBe(true);
    step(g, SECOND_LINE[0] + 1);
    hushSong(g, 'kitten');
    expect(speechless(g)).toBe(false);
  });

  it('is nothing to whoever has not seen the night itself', () => {
    const g = out();
    g.overworld!.told.clear();
    remeasure(g);
    falls(g, 'arkham');
    expect(nextSong(g)).toBeNull();
  });

  it.each(['seal', 'silver_key', 'herald'] as const)('nor is anything sung once the dream has had its ending (%s), and what is being sung then is broken off for good', (ending) => {
    const g = out();
    falls(g, 'arkham');
    expect(nextSong(g)).toMatchObject({ what: 'seal', n: 1 });
    g.overworld!.ending = ending;
    g.overworld!.told.delete(stepSungKey(1)); // (a step's line is wanting as well)
    expect(nextSong(g)).toBeNull();
    expect(begins(g, SUNG_WHEN.apart + SUNG_WHEN.calm + 5)).toBeNull();
  });
});

describe('its words on the screen', () => {
  const LANGUAGES = ['en', 'de', 'fr', 'es'] as const;

  it('first that the crickets have stopped; then each word with its note, and both lines stand until the last has been sung', () => {
    for (const n of [1, 2, 3, 4]) {
      const [crickets, first, second] = sungWords('seal', n);
      expect(crickets!.until).toBeLessThan(first!.words[0]!.at);
      expect([first, second].map((r) => r!.words.map((w) => w.text).join(' '))).toEqual([...RHYME[n - 1]!]);
      const at = [...first!.words, ...second!.words].map((w) => w.at);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect([at[0], second!.words[0]!.at]).toEqual([NOTES_OF.seal[0]!.at, NOTES_OF.seal[7]!.at]);
      for (const a of at) expect(NOTES_OF.seal.some((note) => Math.abs(note.at - a) < 1e-6), `${n}: ${a}`).toBe(true);
      const last = NOTES_OF.seal.at(-1)!;
      for (const r of [first!, second!]) expect(r.until - r.goes).toBeGreaterThan(last.at + last.held);
      expect(second!.until).toBeLessThan(CLAIM_AGAIN.seal.seconds);
    }
  });

  it.each([0, 1, 2])('go to the same seven notes as they are written in this language (%i)', (locale) => {
    setLocale(locale);
    for (const line of RHYME.flat()) for (const w of sungTo(story(line), LANGUAGES[locale]!)) expect(w.note, `${story(line)}: ${w.text}`).toBeCloseTo(Math.round(w.note), 6);
  });

  it('a step has what he hears, which is nearer every time; and there are words for it in every language', () => {
    for (const locale of [0, 1, 2, 3]) {
      setLocale(locale);
      const said = [1, 2, 3, 4].map((n) => sungWords('step', n)[1]!);
      expect(said.map((r) => r.words[0]!.text)).toEqual(SUNG_NEARER.map((s) => story(s)));
      if (locale) for (const [i, s] of SUNG_NEARER.entries()) expect(story(s), LANGUAGES[locale]).not.toBe(SUNG_NEARER[i]);
      for (const r of said) expect(r.until - r.goes - r.words[0]!.at).toBeGreaterThan(5); // (long enough to be read)
    }
  });
});
