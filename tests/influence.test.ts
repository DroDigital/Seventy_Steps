/**
 * What the thing in the night sky leaves in the investigator's mind (systems/influence.ts; docs/OUTSIDENESS.md 6): how seldom it is, when it never is,
 * that what is wrong has something true behind it and holds no second look, that he walks in his sleep to where nothing hunts, and that whoever is on
 * neither road has the game he had. Its words: tests/whispers.test.ts; its moments: tests/moments.test.ts.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { distXZ, type XZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { STILL, VOICE, WALKS, WRONG } from '../src/data/influenceTuning';
import { declinedKey, seenThroughKey, whisperKey, wrongKey } from '../src/data/outsideKeys';
import { SLEEPWALKS } from '../src/data/sleepwalks';
import { WHISPERS } from '../src/data/whispers';
import { A_FRIENDS_LINE, WRONG_BY_STAGE, WRONG_FOR_A_REFUSER, WRONG_LETTERS, WRONG_PAGES, WRONG_REPLIES } from '../src/data/wrongs';
import { atPeace, chosen, longSince, MISLEADS, SPEAKS } from '../src/systems/atPeace';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { rest } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { influenceSystem } from '../src/systems/influence';
import { influenceFrom, influenceOf, keptInfluence, now, seconds } from '../src/systems/influenceState';
import { pretend } from '../src/systems/moments';
import { setStage } from '../src/systems/outsideLever';
import { applySave, snapshot } from '../src/systems/save';
import { spotFor } from '../src/systems/sleepwalk';
import { setStanding } from '../src/systems/standingLever';
import { say, slower, wouldSay } from '../src/systems/voice';
import { openMap, openNotebook, refuses, shownOf, somethingThere, windowSeen, wrongLetter, wrongMark, wrongNote, wrongPaper, wrongRow } from '../src/systems/wrongThings';
import { worldLayout } from '../src/world/placements';
import { poiSite } from '../src/world/poiSites';
import { realmAt } from '../src/world/worldMap';

let g: Game;
const me = (of = g) => of.ecs.c.transform.get(of.player.id)!;
function put(at: XZ, of = g): void {
  me(of).pos = { x: at.x, y: of.world.ground(at.x, at.z), z: at.z };
  of.overworld!.region = realmAt(at.x, at.z)?.id ?? null;
}
/** Play goes on, and only what this is about has a say in it. */
function goesOn(s: number, each: () => void = () => {}): void {
  for (let i = 0; i < s * 4; i++) {
    g.frame += 15;
    g.overworld!.tally.frames += 15;
    each();
    influenceSystem(g);
  }
}
const sign = (id: string) => worldLayout().signs.find((s) => s.id === id)!;
const street = (): XZ => ((s) => ({ x: s.x + 30, z: s.z + 30 }))(sign('arkham_streets'));

beforeEach(() => {
  Object.assign(chosen, { speaks: SPEAKS.written, misleads: MISLEADS.come });
  g = createWorldGame({ seed: 3 });
  setStage(g, 1);
  put(street());
  influenceOf(g);
  goesOn(STILL.after + 20);
});

describe('when nothing of it comes', () => {
  it('comes to whoever is by himself, whole, in the open', () => {
    expect(atPeace(g)).toBe(true);
    expect(longSince(g)).toBe(true);
  });

  it.each<[string, () => void]>([
    ['in a fight', () => void (g.mind.fought = g.frame)],
    ['at an Elder Sign', () => put(sign('arkham_streets'))],
    ['with less than half of his life', () => void (g.ecs.c.health.get(g.player.id)!.hp *= 0.4)],
    ['within two minutes of a death', () => g.events.emit('Respawned', { entity: g.player.id })],
    ['in a talk', () => void (g.sheltered = true)],
    ['while somebody in his care is with him', () => void (g.care = { who: 'x' } as unknown as Game['care'])],
    ['while anybody is speaking', () => void (g.overworld!.heardAt = g.frame)],
    ['before the thing in the sky was seen', () => void g.overworld!.told.clear()],
  ])('not %s', (_name, make) => {
    make();
    expect(atPeace(g)).toBe(false);
  });

  it('is nothing of the arena’s, and nothing for two at one screen', () => {
    const arena = createGame({});
    for (let i = 0; i < 60; i++) influenceSystem(arena);
    expect(arena.overworld?.influence).toBeUndefined();
    influenceOf(g).wrong = 0;
    g.coop = { host: g.player } as Game['coop'];
    goesOn(5);
    expect(influenceOf(g).now).toEqual([]);
  });
});

describe('the voice', () => {
  const said = (of = g): string[] => WHISPERS.filter((w) => of.overworld!.told.has(whisperKey(w.id))).map((w) => w.id);

  it('says one line when its moment stands, once, and then nothing for a good while', () => {
    const heard: { at: number; id: string }[] = [];
    g.events.on('Whispered', ({ id }) => void heard.push({ at: seconds(now(g)), id }));
    goesOn(3 * 3600, () => {
      if (g.frame % 36000 < 15) pretend(g, 'night_turned');
    });
    expect(heard.length).toBeGreaterThan(2);
    expect(new Set(heard.map((h) => h.id)).size).toBe(heard.length);
    for (let i = 1; i < heard.length; i++) expect(heard[i]!.at - heard[i - 1]!.at).toBeGreaterThanOrEqual(VOICE.spans[0]!.least);
    expect(said().length).toBe(heard.length);
  });

  it('keeps to what the setting asks, and to half as often and then never on the other road', () => {
    expect(slower(g)).toBe(1);
    chosen.speaks = SPEAKS.seldom;
    expect(slower(g)).toBe(VOICE.seldom);
    chosen.speaks = SPEAKS.must;
    for (const n of Array.from({ length: 40 }, (_, k) => k)) {
      pretend(g, 'night_turned', n);
      expect(wouldSay(g).every((w) => w.must)).toBe(true);
    }
    chosen.speaks = SPEAKS.written;
    setStanding(g, 2);
    expect(slower(g)).toBe(VOICE.good);
    setStanding(g, 4);
    expect(slower(g)).toBe(Infinity);
  });

  it('puts a line for the margin on the page that was written on last, and leaves it there', () => {
    g.events.emit('QuestChanged', { id: 'cold_room', title: '', stage: 0, done: false });
    const w = WHISPERS.find((x) => x.band === 'margin')!;
    say(g, w);
    expect(influenceOf(g).margins).toEqual([{ id: w.id, page: 'cold_room' }]);
  });
});

describe('what is a little wrong', () => {
  const due = (): void => {
    Object.assign(influenceOf(g), { wrong: 0, came: -1e9, quiet: 0, now: [], kind: null });
    goesOn(1);
  };

  it('is one thing at a time, and the others were never there', () => {
    g.overworld!.read.add(WRONG_PAGES[0]!.paper);
    g.overworld!.quests.set('cold_room', 0);
    due();
    expect(influenceOf(g).now.length).toBeGreaterThan(2);
    expect(shownOf(g)).toBe(0);
    openMap(g);
    expect(wrongMark(g)).not.toBeNull();
    expect(shownOf(g)).toBe(1);
    openNotebook(g);
    expect(wrongNote(g, 'cold_room')).toBeNull();
    for (const p of WRONG_PAGES) expect(wrongPaper(g, p.paper)).toBeNull();
    expect(shownOf(g)).toBe(1);
  });

  it('sets a mark where there is something, far enough and near enough, and takes it back when he has stood there', () => {
    due();
    openMap(g);
    const at = wrongMark(g)!;
    expect(distXZ(at, me().pos)).toBeGreaterThanOrEqual(WRONG.mark.least);
    expect(distXZ(at, me().pos)).toBeLessThanOrEqual(WRONG.mark.within);
    const through: (string | undefined)[] = [];
    g.events.on('SeenThrough', ({ words }) => void through.push(words));
    put({ x: at.x + 2, z: at.z });
    goesOn(2);
    expect(wrongMark(g)).toBeNull();
    expect(through).toHaveLength(1);
    expect(through[0]).toBeTruthy(); // (the one quiet line, the first time in a journey)
  });

  it('has a place for every mark in every land he can have walked', () => {
    let some = 0;
    for (const s of worldLayout().signs) {
      put({ x: s.x + 20, z: s.z });
      const there = somethingThere(g);
      if (!there) continue;
      some++;
      const known = poiSite(there.id.slice('mark.'.length)) ?? worldLayout().tomes.find((t) => t.name === there.id.slice('mark.'.length))?.at;
      expect(known && distXZ(known, there)).toBe(0);
    }
    expect(some).toBeGreaterThan(worldLayout().signs.length / 2);
  });

  it('lets a page say something else once: at the second look it says what it says', () => {
    const p = WRONG_PAGES.find((w) => w.from === 2)!;
    setStage(g, 2);
    g.overworld!.read.add(p.paper);
    due();
    const mine = influenceOf(g).now.find((w) => w.kind === 'page')!;
    influenceOf(g).now = [Object.assign(mine, { id: p.id })];
    expect(wrongPaper(g, p.paper)?.seems).toBe(p.seems);
    expect(wrongPaper(g, p.paper)).toBeNull();
    expect(wrongPaper(g, p.paper)).toBeNull();
    expect(g.overworld!.told.has(seenThroughKey(p.id))).toBe(true);
  });

  it('is not there beside an Elder Sign, after Laudanum, nor with the setting "Never"', () => {
    due();
    put(sign('arkham_streets'));
    goesOn(1);
    openMap(g);
    expect(wrongMark(g)).toBeNull();
    put(street());
    g.player.steady = 60;
    goesOn(1);
    g.player.steady = 0;
    openMap(g);
    expect(wrongMark(g)).toBeNull();
    goesOn(WRONG.steady + 30);
    chosen.misleads = MISLEADS.never;
    due();
    openMap(g);
    expect(wrongMark(g)).toBeNull();
  });

  it('comes so often at a stage, and never once the book is signed', () => {
    for (const stage of [1, 2, 3, 4, 5] as const) {
      g = createWorldGame({ seed: 4 });
      setStage(g, stage);
      put(street());
      influenceOf(g);
      for (const t of worldLayout().tomes) g.overworld!.read.add(t.name);
      for (const p of WRONG_PAGES) g.overworld!.read.add(p.paper);
      g.overworld!.quests.set('cold_room', 0);
      goesOn(40);
      for (let n = 0; n < 14; n++) {
        due();
        openNotebook(g);
        for (const p of WRONG_PAGES) wrongPaper(g, p.paper);
        openMap(g);
        wrongLetter(g);
        influenceOf(g).mark = null;
      }
      expect(shownOf(g), `stage ${stage}`).toBeLessThanOrEqual(WRONG_BY_STAGE[stage]);
      if (stage === 5) expect(shownOf(g)).toBe(0);
      else expect(shownOf(g)).toBeGreaterThan(1);
    }
  });

  it('gives whoever said no each time a friend’s line in place of the last, and it stays', () => {
    g.overworld!.told.add(declinedKey('arkham'));
    g.overworld!.met.add(A_FRIENDS_LINE.who);
    expect(refuses(g)).toBe(true);
    g.overworld!.quests.set('cold_room', 0);
    influenceOf(g).shown[1] = WRONG_FOR_A_REFUSER - 1;
    due();
    openNotebook(g);
    const page = influenceOf(g).friend!;
    for (let n = 0; n < 3; n++) {
      openNotebook(g);
      expect(wrongNote(g, page)?.who).toBe(A_FRIENDS_LINE.who);
    }
    due();
    openMap(g);
    expect(wrongMark(g)).toBeNull();
  });

  it('has a row that does nothing, and letters about places that are there', () => {
    for (const r of WRONG_REPLIES) expect(Object.keys(r.reply).sort(), r.id).toEqual(expect.arrayContaining(['id', 'say']));
    for (const l of WRONG_LETTERS) expect(poiSite(l.place), l.id).toBeTruthy();
    expect(wrongRow(g, 'nobody')).toBeNull();
  });

  it('is asked for only where such a thing is drawn: nothing that is never false asks for it', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => ((p) => (statSync(p).isDirectory() ? files(p) : [p]))(join(dir, f)));
    const asks = files('src').filter((f) => f.endsWith('.ts') && /from '[^']*wrongThings'/.test(readFileSync(f, 'utf8'))).map((f) => f.replaceAll('\\', '/')).sort();
    expect(asks).toEqual(ASKS);
  });

  it('shows a lit window of a house before him, and it is dark as he comes up to it', () => {
    Object.assign(influenceOf(g), { now: [{ id: 'window', kind: 'window', at: now(g), shown: -1, x: me().pos.x, z: me().pos.z + 45, y: me().pos.y, yaw: Math.PI }], wrong: now(g) + 1e6, came: -1e9, quiet: 0 });
    windowSeen(g);
    expect(g.overworld!.told.has(wrongKey('window'))).toBe(true);
    put({ x: me().pos.x, z: me().pos.z + 36 });
    goesOn(1);
    expect(influenceOf(g).now).toEqual([]);
  });
});

describe('the three nights on which he walks in his sleep', () => {
  it('finds a spot at a good many signs for the first, and each is on ground that holds', () => {
    const [first] = SLEEPWALKS;
    let n = 0;
    for (const s of worldLayout().signs) {
      put(s.rest);
      const spot = spotFor(g, s, first!);
      if (!spot) continue;
      n++;
      expect(distXZ(spot, s)).toBeGreaterThanOrEqual(WALKS.from - 0.01);
      expect(distXZ(spot, s)).toBeLessThanOrEqual(WALKS.to + 0.01);
    }
    expect(n).toBeGreaterThan(12);
  });

  it('is after a rest that is whole, and where he comes to himself the lamp is out', () => {
    setStage(g, 2);
    const s = sign('arkham_streets');
    put(s.rest);
    const woke: number[] = [];
    g.events.on('Woke', ({ stage }) => void woke.push(stage));
    expect(rest(g, s.id)).toBe(true);
    influenceSystem(g);
    expect(woke).toEqual([]); // (he kneels)
    g.player.kneeling = null;
    influenceSystem(g);
    expect(woke).toEqual([2]);
    expect(g.player.lantern.hooded).toBe(true);
    expect(g.overworld!.sign).toBe(s.id);
    expect(distXZ(me().pos, s)).toBeGreaterThan(WALKS.from - 0.01);
    put(s.rest);
    goesOn(3600);
    rest(g, s.id);
    g.player.kneeling = null;
    influenceSystem(g);
    expect(woke).toEqual([2]); // (once)
  });

  it('he does nothing while it is dark, and goes as soon as there is anything to be seen', () => {
    setStage(g, 2);
    const s = sign('arkham_streets');
    put(s.rest);
    rest(g, s.id);
    g.player.kneeling = null;
    influenceSystem(g);
    const at = { ...me().pos };
    for (const id of [...g.ecs.c.brain.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
    const walks = { ...emptyInput(), moveY: 1 };
    for (let i = 0; i < WALKS.dark * 60 - 2; i++) stepGame(g, walks);
    expect(distXZ(me().pos, at)).toBeLessThan(0.2);
    for (let i = 0; i < 60; i++) stepGame(g, walks);
    expect(distXZ(me().pos, at)).toBeGreaterThan(0.5);
  });

  it('is never after a death, nor when he travels from the sign', () => {
    setStage(g, 2);
    const s = sign('arkham_streets');
    put(s.rest);
    g.events.emit('Died', { entity: g.player.id, killer: null, at: me().pos });
    rest(g, s.id);
    g.player.kneeling = null;
    influenceSystem(g);
    expect(influenceOf(g).slept).toEqual([]);
    goesOn(WALKS.died + 5, () => put(street()));
    put(s.rest);
    rest(g, s.id);
    g.events.emit('Travelled', { via: 'sign', to: s.id, name: s.name });
    g.player.kneeling = null;
    influenceSystem(g);
    expect(influenceOf(g).slept).toEqual([]);
  });
});

describe('what is kept of it', () => {
  it('comes back out of a save as it went in, and an old save has none', () => {
    const i = influenceOf(g);
    Object.assign(i, { turned: 4, slept: [2], shown: [0, 2, 1, 0, 0, 0], friend: 'cold_room', mark: { id: 'mark.x', x: 1, z: 2 } });
    const save = JSON.parse(JSON.stringify(snapshot(g)));
    const other = createWorldGame({ seed: 3 });
    applySave(other, save);
    expect({ ...other.overworld!.influence! }).toEqual({ ...i });
    delete save.influence;
    const old = createWorldGame({ seed: 3 });
    applySave(old, save);
    expect(old.overworld!.influence).toBeUndefined();
  });

  it('leaves whoever comes back after days alone for half an hour', () => {
    const kept = keptInfluence(influenceOf(g), 0);
    expect(influenceFrom(kept, 100, STILL.away * 1000 - 1)!.quiet).toBe(influenceOf(g).quiet);
    expect(influenceFrom(kept, 1e7, STILL.away * 1000 + 1000)!.quiet).toBe(1e7 + STILL.back * 60);
    expect(influenceFrom({ saw: 'x' }, 0)).toBeUndefined();
  });

  it('draws nothing from the game’s chance: whoever is on neither road, or on this one, is dealt the same', () => {
    const deal = (seen: boolean): number[] => {
      const game = createWorldGame({ seed: 11 });
      if (seen) setStage(game, 1);
      put(street(), game);
      for (let i = 0; i < 300; i++) influenceSystem(game), (game.frame += 15), (game.overworld!.tally.frames += 15);
      return [game.rng(), game.rng(), game.rng()];
    };
    expect(deal(true)).toEqual(deal(false));
    for (let i = 0; i < 30; i++) stepGame(g, emptyInput());
  });
});

/** The places that draw what may be wrong, and the systems that run it. */
const ASKS = ['src/render/wrongWindow.ts', 'src/systems/influence.ts', 'src/ui/dialogue.ts', 'src/ui/hisPages.ts', 'src/ui/journal.ts', 'src/ui/mapMarks.ts', 'src/ui/mapScreen.ts'];
