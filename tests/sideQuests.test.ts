/**
 * The favours of the shut-in (2026-12-27, asked for: "retrieval and elimination tasks", "sequential side quests for optional bosses"; data/questsShutIns.ts,
 * systems/quests.ts, hunts.ts, errands.ts, questGifts.ts): the chain and its order, a link played through from the knock to its horror, a hunt's
 * count, a thing found before it was asked for, a horror down before anyone knocked, doors knocked at out of their order, and what of it all a
 * save keeps; and at the end every one of them in many orders drawn at random.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { createRng } from '../src/core/rng';
import { ERRANDS, errandAt } from '../src/data/errands';
import type { Speaker, Topic } from '../src/data/npcs';
import { QUESTS } from '../src/data/quests';
import { SHUT_IN_QUESTS } from '../src/data/questsShutIns';
import { SHUT_INS } from '../src/data/shutIns';
import { SPEAKERS } from '../src/data/speakers';
import { GUN } from '../src/data/tuning';
import { strike } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { spawnCreature } from '../src/systems/creatures';
import { hasErrand, takeErrand, wantedBy } from '../src/systems/errands';
import { createWorldGame } from '../src/systems/game';
import { huntCount, huntPlace, type Hunt } from '../src/systems/hunts';
import { currentLead } from '../src/systems/lead';
import { speakerPlace, talk } from '../src/systems/npcs';
import { give } from '../src/systems/questGifts';
import { canTrack, isDone, questSystem, stageOf, track, UNSTARTED } from '../src/systems/quests';
import { applySave, parseSave, snapshot } from '../src/systems/save';
import { horrorStanding } from '../src/systems/threat';
import { resolveCapsule } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { poiSite } from '../src/world/poiSites';
import { createWorldCollision } from '../src/world/worldCollision';
import { deathblow, goTo, kill, record, run } from './worldHelpers';

const say = (g: Game, npc: string): string => {
  const heard = record(g, 'Talked');
  talk(g, npc);
  return heard[0].lines.join(' ');
};
/** `n` half-seconds of the quests' own, in each of which they see what has been done in the world. */
const settle = (g: Game, n = 1): void => run(g, 30 * n + 1);
/** One of `kind` beside the investigator, put down by them. */
const down = (g: Game, kind: string): void => {
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  kill(g, spawnCreature(g, kind, { x: at.x + 2, z: at.z, yaw: 0 })!);
};
/** Whoever asks `quest`. */
const asker = (quest: string): Speaker => SPEAKERS.find((n) => n.topics.some((t) => t.starts === quest))!; // (nobody asks what begins by itself)
/** The horrors a topic waits for. */
const waitsFor = (t: Topic): readonly string[] => [t.slain ?? []].flat();
/** What whoever asks `quest` says in asking it: of those of their words that fit what has been done already, the ones that speak of the most of it. */
const opening = (g: Game, quest: string): Topic => {
  const besides = (t: Topic) => (t.when ?? []).filter((w) => w.quest !== quest);
  const fits = (t: Topic): boolean =>
    waitsFor(t).every((b) => g.overworld!.slain.has(`boss:${b}`)) &&
    besides(t).every((w) => (w.at === 'done' ? isDone(g, w.quest) : stageOf(g, w.quest) === (w.at === 'unstarted' ? UNSTARTED : w.at)));
  const weight = (t: Topic): number => waitsFor(t).length + besides(t).length;
  return asker(quest).topics.filter((t) => t.starts === quest && fits(t)).sort((a, b) => weight(b) - weight(a))[0];
};
const CHAIN: string[] = [];
for (let id: string | undefined = 'cold_room'; id; id = QUESTS[id].next) CHAIN.push(id);

describe('the chain of the lit doors', () => {
  it('runs from the first door to the last without coming back on itself, and each link begins with a word with whoever asks it', () => {
    expect(new Set(CHAIN).size).toBe(CHAIN.length);
    expect(CHAIN).toHaveLength(23);
    const alone = Object.keys(SHUT_IN_QUESTS).filter((id) => !CHAIN.includes(id));
    expect(alone.sort()).toEqual(['low_ceilings', 'sledge_dogs']); // asked at a far camp by the one who stands there
    for (const id of CHAIN) expect(QUESTS[id].stages[0].goal, id).toEqual({ kind: 'talk', npc: asker(id).id });
  });

  it('goes through the realms in the order of the journey, and in each to its horrors in the order of what they ask, or within a level of it', () => {
    const realms: string[] = [];
    const deepest = new Map<string, number>();
    for (const id of CHAIN) {
      for (const { goal } of QUESTS[id].stages) {
        if (goal.kind !== 'slay') continue;
        const region = worldLayout().spawns.find((s) => s.unique && s.entity === goal.boss)!.region;
        if (realms.at(-1) !== region) realms.push(region);
        const n = horrorStanding(goal.boss)!;
        const before = deepest.get(region) ?? 0;
        expect(n, `${id}: ${goal.boss}, after one of ${before}`).toBeGreaterThanOrEqual(before - 1); // (the measured standings move by a level as the fights are tuned: Red Hook at 21 comes after Benefit Street at 22)
        deepest.set(region, Math.max(before, n));
      }
    }
    expect(realms).toEqual(['hub', 'arkham', 'providence', 'innsmouth', 'dunwich', 'dreamlands']); // (Vermont's are hunts)
  });

  it('asks each thing once, and it lies where it is sought, on ground one can stand by', () => {
    const wanted = Object.values(QUESTS).flatMap((q) => q.stages.flatMap((s) => (s.goal.kind === 'fetch' ? [s.goal.thing] : [])));
    const sought = Object.entries(ERRANDS).filter(([, e]) => e.poi); // (what somebody gives into one's hand lies nowhere: data/placePeople/)
    expect(wanted.slice().sort()).toEqual(sought.map(([id]) => id).sort());
    const world = createWorldCollision();
    for (const [id, e] of sought) {
      const at = poiSite(e.poi)?.errand;
      expect(at, id).toBeDefined();
      expect(errandAt(e.poi)).toBe(id);
      const near = [...Array(16).keys()].some((k) => {
        const p = { x: at!.x + Math.sin((k * Math.PI) / 8) * 1.2, y: 0, z: at!.z + Math.cos((k * Math.PI) / 8) * 1.2 };
        p.y = world.ground(p.x, p.z);
        const was = { ...p };
        resolveCapsule(world, p, 0.35, 1.8);
        return Math.hypot(p.x - was.x, p.z - was.z) < 0.05 && Math.abs(p.y - world.ground(at!.x, at!.z)) < 1;
      });
      expect(near, `${id}: somewhere to stand and take it from`).toBe(true);
    }
  });
});

describe('doors knocked at out of their order', () => {
  const finish = (g: Game, id: string): void => {
    g.overworld!.quests.set(id, QUESTS[id].stages.length - 1);
    const { goal } = QUESTS[id].stages.at(-1)!;
    if (goal.kind === 'slay') g.overworld!.slain.add(`boss:${goal.boss}`);
    settle(g);
    expect(isDone(g, id), id).toBe(true);
  };

  it('the chain does not pass over a link under way, and begins nothing farther along until it is done', () => {
    const g = createWorldGame();
    for (const npc of ['herrero', 'comte']) say(g, npc);
    expect(g.overworld!.tracked).toBe('cold_room');
    finish(g, 'cold_room');
    expect(g.overworld!.tracked).toBe('thirty_two');
    expect(stageOf(g, 'wests_six')).toBe(UNSTARTED);
    finish(g, 'thirty_two');
    expect(g.overworld!.tracked).toBe('wests_six');
    expect(stageOf(g, 'wests_six')).toBe(0);
    expect(stageOf(g, 'light_on_the_board')).toBe(UNSTARTED);
  });

  it('a link with two horrors is passed over only when both of them are down', () => {
    for (const [slain, next] of [[['edward_hutchinson'], 'correspondents'], [['simon_orne'], 'correspondents'], [['simon_orne', 'edward_hutchinson'], 'sixth_carboy']] as const) {
      const g = createWorldGame();
      for (const boss of slain) g.overworld!.slain.add(`boss:${boss}`);
      finish(g, 'third_man');
      expect(['correspondents', 'sixth_carboy'].filter((id) => stageOf(g, id) === 0), slain.join(' and ')).toEqual([next]);
    }
  });

  it('whoever began farther along is led back to what stands open nearer, and then on', () => {
    const g = createWorldGame();
    for (const npc of ['assistant', 'herrero']) say(g, npc);
    expect(g.overworld!.tracked, 'what is followed is not taken from them').toBe('wests_six');
    finish(g, 'wests_six');
    expect(stageOf(g, 'light_on_the_board'), 'the next door is named').toBe(0);
    expect(g.overworld!.tracked, 'but the map leads to the open one').toBe('cold_room');
    finish(g, 'cold_room');
    expect(g.overworld!.tracked).toBe('thirty_two');
    finish(g, 'thirty_two');
    expect(g.overworld!.tracked, 'past the one already done').toBe('light_on_the_board');
  });

  it('with nothing else followed, a favour the chain had named is followed as it is asked, like any other', () => {
    const g = createWorldGame();
    say(g, 'widow');
    say(g, 'herrero');
    finish(g, 'cold_room');
    expect(g.overworld!.tracked).toBe('the_rope');
    expect(stageOf(g, 'thirty_two')).toBe(0);
    g.overworld!.tracked = null;
    say(g, 'comte');
    expect(g.overworld!.tracked).toBe('thirty_two');
  });

  it('what began by itself is not followed unasked: the first word with Peaslee leaves the map on the way to Gilman', () => {
    const g = createWorldGame();
    settle(g);
    talk(g, 'peaslee');
    expect(stageOf(g, 'borrowed_reins')).toBe(1);
    expect(g.overworld!.tracked).toBeNull();
  });

  it('goes on in the full game from a save of the demo, whose chain ends in Arkham', () => {
    const g = createWorldGame();
    g.overworld!.quests.set('black_book', QUESTS.black_book.stages.length);
    const h = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    settle(h);
    expect(stageOf(h, 'last_candle')).toBe(0);
    expect(h.overworld!.tracked).toBeNull();
  });

  it('ends where the free demo does, also in the full game started as one', () => {
    const g = createWorldGame({ demo: true });
    say(g, 'elwood');
    finish(g, 'black_book');
    settle(g);
    expect(stageOf(g, 'last_candle')).toBe(UNSTARTED);
    expect(g.overworld!.tracked).toBeNull();
    say(g, 'herrero');
    finish(g, 'cold_room');
    expect(stageOf(g, 'thirty_two'), 'and goes on as ever within it').toBe(0);
  });
});

describe('a favour played through', () => {
  it('the knock, the errand, the word, the horror, and the next door; the map follows it all the way', () => {
    const g = createWorldGame();
    const title = QUESTS.cold_room.title;
    expect(stageOf(g, 'cold_room')).toBe(UNSTARTED);
    expect(say(g, 'herrero')).toContain('Commencement Theatre');
    expect(stageOf(g, 'cold_room'), 'the first word is the asking of it').toBe(1);
    expect(g.overworld!.tracked).toBe('cold_room');
    const site = poiSite('hub_theatre')!.errand!;
    expect(currentLead(g)).toMatchObject({ title, at: { x: site.x, z: site.z } });
    expect(wantedBy(g, 'ammonia')).toBe('herrero');
    expect(say(g, 'herrero')).toContain('Carry it low');
    const found = record(g, 'Found');
    expect(takeErrand(g, 'ammonia')).toBe(true);
    expect(takeErrand(g, 'ammonia'), 'only once').toBe(false);
    expect(found[0]).toMatchObject({ kind: 'errand', id: 'ammonia' });
    settle(g);
    expect(stageOf(g, 'cold_room')).toBe(2);
    expect(currentLead(g)!.at).toEqual({ x: speakerPlace('herrero')!.x, z: speakerPlace('herrero')!.z });
    const before = g.player.echoes;
    expect(say(g, 'herrero')).toContain('eighteen years');
    expect(g.player.echoes - before).toBe(300);
    expect(stageOf(g, 'cold_room')).toBe(3);
    expect(currentLead(g)!.goal).toEqual({ kind: 'slay', boss: 'dr_munoz' });
    g.overworld!.slain.add('boss:dr_munoz');
    settle(g);
    expect(isDone(g, 'cold_room')).toBe(true);
    expect(g.player.echoes - before).toBe(900);
    expect(stageOf(g, 'thirty_two'), 'the next door is named as the horror falls').toBe(0);
    expect(g.overworld!.tracked).toBe('thirty_two');
    expect(say(g, 'herrero')).toContain('A Frenchman');
    expect(say(g, 'comte')).toContain('Rotunda');
    expect(stageOf(g, 'thirty_two')).toBe(1);
  });

  it('a hunt counts those it asks for that the investigator puts down, and no others, up to its number', () => {
    const g = createWorldGame();
    say(g, 'assistant');
    const hunted = record(g, 'Hunted');
    down(g, 'reanimated_corpse');
    down(g, 'rat_swarm');
    expect(huntCount(g, 'wests_six')).toBe(1);
    const hunt = QUESTS.wests_six.stages[1].goal as Hunt;
    expect(huntPlace(g, hunt), 'the nearest left standing').not.toBeNull();
    const saved = parseSave(JSON.stringify(snapshot(g)))!;
    const h = createWorldGame();
    applySave(h, saved);
    expect(huntCount(h, 'wests_six'), 'kept by the save').toBe(1);
    for (let i = 0; i < 5; i++) down(h, 'reanimated_corpse');
    settle(h);
    expect(stageOf(h, 'wests_six')).toBe(2);
    expect(huntCount(h, 'wests_six'), 'its stage is over').toBe(0);
    const silver = h.player.silver;
    say(h, 'assistant');
    expect(h.player.silver).toBe(silver + 6);
    expect(hunted).toHaveLength(1);
    expect(hunted[0]).toEqual({ quest: 'wests_six', n: 1, of: 6 });
  });

  it('a hunt counts what a burn, a trap or the companion puts down as the investigator\'s own, and not what another creature does', () => {
    const g = createWorldGame();
    joinCompanion(g);
    g.overworld!.quests.set('ward_two', 1);
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const beside = (kind: string): Entity => spawnCreature(g, kind, { x: at.x + 2, z: at.z, yaw: 0 })!;
    const [me, mate, stranger] = [g.player.id, g.coop!.seat.id, beside('mi_go')];
    const burn = { ...deathblow, lingering: true };
    const ways = [
      ['a blow of the companion', mate, deathblow, 1],
      ['a fire of the investigator', me, burn, 1],
      ['a fire of the companion', mate, burn, 1],
      ['a trap', stranger, { ...deathblow, credit: me }, 1], // (trapHits.ts)
      ["another creature's fire", stranger, burn, 0],
    ] as const;
    for (const [why, by, blow, counts] of ways) {
      const was = huntCount(g, 'ward_two');
      strike(g, by, beside('ghoul'), blow);
      expect(huntCount(g, 'ward_two') - was, why).toBe(counts);
    }
  });

  it('a horror is paid for once however it falls: to a burn after the blow, to another creature, or while the body is not the investigator\'s own', () => {
    for (const how of ['a burn', 'another creature', 'a body stolen'] as const) {
      const g = createWorldGame();
      g.overworld!.quests.set('doorstep', 3);
      g.overworld!.tracked = 'doorstep';
      const post = worldLayout().spawns.find((s) => s.unique && s.entity === 'ephraim_waite')!;
      goTo(g, post.at.x + 3, post.at.z);
      const him = (): Entity | undefined => g.overworld!.alive.get(post.id);
      for (let i = 0; i < 240 && him() === undefined; i++) run(g, 1);
      if (how === 'a body stolen') g.reality.stolen = 60;
      const by = how === 'another creature' ? spawnCreature(g, 'mi_go', { x: post.at.x + 40, z: post.at.z, yaw: 0 })! : g.player.id;
      const ends = record(g, 'QuestChanged');
      strike(g, by, him()!, { ...deathblow, lingering: how !== 'a body stolen' });
      const night = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! }); // (saved in the very step of it)
      for (const dream of [g, night]) {
        const before = dream.player.echoes;
        settle(dream, 2);
        expect(isDone(dream, 'doorstep'), how).toBe(true);
        expect(dream.player.echoes - before, how).toBe(QUESTS.doorstep.reward.echoes);
        expect(dream.overworld!.tracked, how).toBe('the_rope');
      }
      expect(ends.filter((e) => e.id === 'doorstep'), how).toHaveLength(1);
    }
  });

  it('a thing taken up before anybody asked is had already when they do', () => {
    const g = createWorldGame();
    takeErrand(g, 'merwins_lantern');
    expect(wantedBy(g, 'merwins_lantern')).toBeNull();
    say(g, 'ammi');
    settle(g);
    expect(stageOf(g, 'reservoir')).toBe(2);
    expect(hasErrand(g, 'merwins_lantern')).toBe(true);
    expect(say(g, 'ammi')).toContain("It's warm, all right");
  });

  it('whose a thing is, is not told before they have asked for it, though the chain has named their door', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:dr_munoz');
    say(g, 'herrero');
    settle(g);
    expect(stageOf(g, 'thirty_two')).toBe(0);
    takeErrand(g, 'counts_paper');
    expect(wantedBy(g, 'counts_paper'), 'the Comte has not been spoken with').toBeNull();
    say(g, 'comte');
    expect(wantedBy(g, 'counts_paper')).toBe('comte');
    settle(g);
    expect(wantedBy(g, 'counts_paper'), 'until it is brought to him').toBe('comte');
    say(g, 'comte');
    expect(wantedBy(g, 'counts_paper')).toBeNull();
  });

  it('a horror already down is paid for at the first knock, and the door after it is named', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:dr_munoz');
    const before = g.player.echoes;
    expect(say(g, 'herrero')).toContain('The doctor never came to ask for his ammonia');
    settle(g);
    expect(isDone(g, 'cold_room')).toBe(true);
    expect(g.player.echoes - before).toBe(QUESTS.cold_room.reward.echoes);
    expect(stageOf(g, 'thirty_two')).toBe(0);
  });

  it('nobody is sent against a horror that fell while the favour was under way: they give their thanks, say no more than still holds, and pay for both', () => {
    let doors = 0;
    for (const [id, q] of Object.entries(SHUT_IN_QUESTS)) {
      const last = q.stages.findIndex(({ goal }) => goal.kind === 'slay');
      const { goal } = q.stages[last] ?? {};
      const first = q.stages[0].goal;
      if (goal?.kind !== 'slay' || first.kind !== 'talk' || !SHUT_INS.some((s) => s.id === first.npc)) continue;
      const [before, after] = [false, true].map((fallen) => {
        const g = createWorldGame();
        if (fallen) g.overworld!.slain.add(`boss:${goal.boss}`);
        g.overworld!.quests.set(id, last - 1);
        g.player.laudanum = 2; // (the Captain's Widow asks for some)
        const heard = say(g, first.npc);
        settle(g);
        return { heard, done: isDone(g, id) };
      });
      expect(before.heard.startsWith(after.heard) && after.heard.length < before.heard.length && after.heard.length > 0, `${id}: "${after.heard}"`).toBe(true);
      expect([before.done, after.done], id).toEqual([false, true]);
      doors++;
    }
    expect(doors).toBe(18);
  });

  it('a link whose horror is down already is passed over by the chain, but still paid at its own door', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:dr_munoz').add('boss:charles_le_sorcier');
    say(g, 'herrero');
    settle(g);
    expect(stageOf(g, 'thirty_two')).toBe(UNSTARTED);
    expect(stageOf(g, 'wests_six')).toBe(0);
    say(g, 'comte');
    settle(g);
    expect(isDone(g, 'thirty_two')).toBe(true);
  });

  it('whoever has been named by the chain is heard before they are paid, though their horror fell before the knock', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:dr_munoz');
    say(g, 'herrero');
    settle(g);
    expect(stageOf(g, 'thirty_two'), 'the Comte is named').toBe(0);
    takeErrand(g, 'counts_paper');
    g.overworld!.slain.add('boss:charles_le_sorcier');
    settle(g);
    expect(stageOf(g, 'thirty_two'), 'and nothing done meanwhile passes over his asking').toBe(0);
    const before = g.player.echoes;
    expect(opening(g, 'thirty_two').slain).toBe('charles_le_sorcier');
    expect(say(g, 'comte')).toBe(opening(g, 'thirty_two').lines.join(' '));
    settle(g, 2);
    expect(isDone(g, 'thirty_two')).toBe(true);
    expect(g.player.echoes - before, 'the paper was fetched, so it is paid for too').toBe(QUESTS.thirty_two.stages[2].gift!.echoes! + QUESTS.thirty_two.reward.echoes!);
    expect(stageOf(g, 'wests_six')).toBe(0);
  });

  it('what was fetched is paid for whether it is brought back before the horror falls or after', () => {
    const paid = (first: 'word' | 'horror'): number => {
      const g = createWorldGame();
      const before = g.player.echoes;
      say(g, 'nephew');
      takeErrand(g, 'vitriol');
      settle(g);
      if (first === 'word') say(g, 'nephew');
      g.overworld!.slain.add('boss:shunned_house_entity');
      settle(g);
      expect(isDone(g, 'sixth_carboy'), first).toBe(true);
      return g.player.echoes - before;
    };
    expect(QUESTS.sixth_carboy.stages[3].goal).toEqual({ kind: 'slay', boss: 'shunned_house_entity' });
    expect(paid('word')).toBe(6800);
    expect(paid('horror')).toBe(6800);
  });

  it('what was never fetched is not paid for, once its horror is down', () => {
    const g = createWorldGame();
    const before = g.player.echoes;
    say(g, 'nephew');
    g.overworld!.slain.add('boss:shunned_house_entity');
    settle(g);
    expect(isDone(g, 'sixth_carboy')).toBe(true);
    expect(g.player.echoes - before).toBe(QUESTS.sixth_carboy.reward.echoes);
  });

  it('nor is a word that only brings news: what Gilman gives to hear of the report falls away with Keziah', () => {
    const g = createWorldGame();
    g.overworld!.quests.set('sleepers', QUESTS.sleepers.stages.length).set('witch_house', 1);
    expect(QUESTS.witch_house.stages[1].gift).toEqual({ insight: 1 });
    const before = g.mind.insight;
    g.overworld!.slain.add('boss:keziah_mason');
    settle(g);
    expect(isDone(g, 'witch_house')).toBe(true);
    expect(g.mind.insight - before).toBe(QUESTS.witch_house.reward.insight);
  });

  it('Dr. Willett knows which of the two is down, whoever fell first and whether or not the chain had come to him', () => {
    const [orne, hutchinson] = ['boss:simon_orne', 'boss:edward_hutchinson'];
    const all = QUESTS.correspondents.stages[2].gift!.echoes! + QUESTS.correspondents.reward.echoes!;
    for (const named of [false, true]) {
      const world = (): Game => {
        const g = createWorldGame();
        for (const id of ['curwen', ...(named ? ['third_man'] : [])]) g.overworld!.quests.set(id, QUESTS[id].stages.length);
        settle(g);
        expect(stageOf(g, 'correspondents')).toBe(named ? 0 : UNSTARTED);
        g.player.echoes = 0;
        return g;
      };
      const none = world();
      expect(say(none, 'willett')).toContain('Take Orne first');
      none.overworld!.slain.add(hutchinson);
      settle(none);
      expect(isDone(none, 'correspondents'), 'the second of the two does not stand for the first').toBe(false);
      expect(currentLead(none)!.goal, 'Orne is still to be found').toEqual({ kind: 'slay', boss: 'simon_orne' });
      none.overworld!.slain.add(orne);
      settle(none, 2);
      expect(isDone(none, 'correspondents')).toBe(true);
      expect(none.player.echoes).toBe(all);

      const one = world();
      one.overworld!.slain.add(orne);
      settle(one);
      const heard = say(one, 'willett');
      expect(heard).toContain('Hutchinson is left');
      expect(heard).not.toContain('Take Orne first');
      settle(one, 2);
      expect(stageOf(one, 'correspondents')).toBe(3);
      expect(one.player.echoes).toBe(QUESTS.correspondents.stages[2].gift!.echoes);

      const both = world();
      both.overworld!.slain.add(orne).add(hutchinson);
      settle(both);
      expect(say(both, 'willett')).toContain('That was you? Then take this');
      settle(both, 3); // (the letter that need not be read now, then each of the two)
      expect(isDone(both, 'correspondents')).toBe(true);
      expect(both.player.echoes).toBe(all);
    }
  });

  it('the laudanum is handed over at the door', () => {
    const g = createWorldGame();
    say(g, 'widow');
    expect(stageOf(g, 'the_rope')).toBe(1);
    g.player.laudanum = 0;
    expect(say(g, 'widow')).toContain('very good at waiting');
    expect(stageOf(g, 'the_rope')).toBe(1);
    g.player.laudanum = 2;
    expect(say(g, 'widow')).toContain('her eye');
    expect(g.player.laudanum).toBe(1);
    expect(stageOf(g, 'the_rope')).toBe(2);
  });

  it('silver past what a pocket holds is paid for in Echoes', () => {
    const g = createWorldGame();
    g.player.silver = GUN.silver.carry - 2;
    const before = g.player.echoes;
    give(g, { silver: 6 }, 'a test');
    expect(g.player.silver).toBe(GUN.silver.carry);
    expect(g.player.echoes - before).toBe(4 * GUN.silver.worth);
  });

  it('every one of them can be finished: each stage is met, in order, by what it asks', () => {
    for (const [id, q] of Object.entries(SHUT_IN_QUESTS)) {
      const g = createWorldGame();
      const who = asker(id);
      g.player.laudanum = 3;
      for (const other of who.topics.flatMap((t) => (t.starts && t.starts !== id ? [t.starts] : []))) g.overworld!.quests.set(other, QUESTS[other].stages.length); // (what they had asked before it)
      if (who.id === 'willett') g.overworld!.slain.add('boss:joseph_curwen');
      say(g, who.id);
      for (let k = stageOf(g, id); k < q.stages.length; k = stageOf(g, id)) {
        const { goal } = q.stages[k];
        if (goal.kind === 'talk' || goal.kind === 'give') say(g, goal.npc);
        if (goal.kind === 'hunt') g.overworld!.hunted.set(id, goal.n);
        if (goal.kind === 'fetch') takeErrand(g, goal.thing);
        if (goal.kind === 'read') g.overworld!.read.add(goal.doc);
        if (goal.kind === 'slay') g.overworld!.slain.add(`boss:${goal.boss}`);
        settle(g);
        expect(stageOf(g, id), `${id}: stage ${k}`).toBeGreaterThan(k);
      }
      expect(isDone(g, id), id).toBe(true);
      expect(say(g, who.id).length, `${id}: a last word`).toBeGreaterThan(0);
    }
  });

  it('a save from before any of it still loads', () => {
    const g = createWorldGame();
    const old = JSON.parse(JSON.stringify(snapshot(g))) as Record<string, unknown>;
    delete old.hunted;
    delete old.silver;
    const h = createWorldGame();
    applySave(h, parseSave(JSON.stringify(old))!);
    expect(h.overworld!.hunted.size).toBe(0);
    expect(h.player.silver).toBe(0);
  });
});

const FAVOURS = Object.keys(SHUT_IN_QUESTS);
const ORDERS = 150; // how many are drawn, each dreamt twice: once waking, once with nights between
const PAY = ['echoes', 'silver', 'stones', 'insight'] as const;
type Purse = Record<(typeof PAY)[number], number>;

/** Takes all that the investigator holds of what is ever given for a favour, and says what it was. */
function empty(g: Game): Purse {
  const had: Purse = { echoes: g.player.echoes, silver: g.player.silver, stones: g.player.stones, insight: g.mind.insight };
  Object.assign(g.player, { echoes: 0, silver: 0, stones: 0 });
  g.mind.insight = 0;
  return had;
}

/** What has come of one dream played in an order of its own. */
interface Dream {
  log: string[]; // every step of every quest as it is taken, and what is followed after each thing done
  heard: Set<string>; // the favours whose asking was heard
  forestalled: number; // of these, how many were asked with a horror of theirs down already
  ends: Map<string, number>; // how often each was brought to its end
  paid: Map<string, Purse>;
  owed: Map<string, Purse>;
}

/**
 * Every favour from its asking to its end, in an order drawn from `seed`: doors knocked at as they come, things taken up and horrors put down
 * before anybody asked (the more of it the higher `haste`), hunts broken off and gone back to, favours let go and followed by hand. What was
 * asked, begun, followed and passed over is judged at every step. With `sleeps` the dream is saved and loaded wherever the order says so.
 */
function dream(seed: number, sleeps: boolean): Dream {
  const why = `order ${seed}`;
  const rnd = createRng(seed);
  const pick = <T>(of: readonly T[]): T => of[Math.floor(rnd() * of.length)];
  const haste = rnd() * 0.35;
  const out: Dream = { log: [], heard: new Set(), forestalled: 0, ends: new Map(), paid: new Map(), owed: new Map() };
  const hunted = new Map<string, number>(); // those put down for each hunt, by our own count
  let speaking = ''; // whom a word is being had with
  const asked: string[] = []; // what has been asked in it, by them, a favour or another
  let g = createWorldGame();

  const down = (boss: string): boolean => g.overworld!.slain.has(`boss:${boss}`);
  const horrors = (id: string): string[] => QUESTS[id].stages.flatMap(({ goal }) => (goal.kind === 'slay' ? [goal.boss] : []));
  const untouched = (id: string): boolean => stageOf(g, id) === UNSTARTED && horrors(id).length > 0 && horrors(id).every(down);

  /** What `id` comes to as it ends: its reward, a horror's gift, and what was given for a thing fetched or a hunt done. */
  const owing = (id: string): Purse => {
    const { stages, reward } = QUESTS[id];
    const gifts = stages.flatMap(({ goal, gift }, k) => {
      const work = stages[k - 1]?.goal;
      if (!gift) return [];
      if (goal.kind === 'slay') return [gift];
      if (work?.kind === 'fetch') return hasErrand(g, work.thing) ? [gift] : [];
      if (work?.kind === 'hunt') return (hunted.get(id) ?? 0) >= work.n ? [gift] : [];
      throw new Error(`${id}: a gift for neither a horror, a thing nor a hunt`);
    });
    return Object.fromEntries(PAY.map((p) => [p, [reward, ...gifts].reduce((n, gift) => n + (gift[p] ?? 0), 0)])) as Purse;
  };

  const watch = (): void => {
    g.events.on('QuestChanged', ({ id, stage, done }) => {
      out.log.push(`${id} ${stage}`);
      const got = empty(g); // (what is given is given before the change is told)
      if (speaking && asker(id)?.id === speaking && stage <= 1) asked.push(id);
      if (!FAVOURS.includes(id)) return;
      const had = out.paid.get(id);
      out.paid.set(id, had ? (Object.fromEntries(PAY.map((p) => [p, had[p] + got[p]])) as Purse) : got);
      if (done) {
        out.ends.set(id, (out.ends.get(id) ?? 0) + 1);
        out.owed.set(id, owing(id));
      }
      const before = CHAIN[CHAIN.indexOf(id) - 1];
      if (stage !== 0 || !before || asker(id).id === speaking) return;
      expect(isDone(g, before) || untouched(before), `${why}: the chain begins ${id} with ${before} left at ${stageOf(g, before)}`).toBe(true);
    });
  };
  watch();

  const word = (npc: string): void => {
    const asks = FAVOURS.filter((id) => asker(id).id === npc && stageOf(g, id) <= 0);
    const should = new Map(asks.map((id) => [id, opening(g, id)]));
    let lines: readonly string[] = [];
    const off = g.events.on('Talked', (e) => {
      lines = e.lines;
    });
    g.player.laudanum = 1;
    speaking = npc;
    talk(g, npc);
    speaking = '';
    off();
    for (const id of asks) {
      if (stageOf(g, id) <= 0) continue; // (they had something else on their mind first)
      expect(lines.join(' '), `${why}: ${npc}, asking ${id}`).toContain(should.get(id)!.lines.join(' '));
      out.heard.add(id);
      if (should.get(id)!.slain) out.forestalled++;
    }
  };

  const hunt = ({ kinds }: Hunt): void => {
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const kind = pick(kinds);
    for (const id of FAVOURS) {
      const goal = QUESTS[id].stages[stageOf(g, id)]?.goal;
      if (goal?.kind === 'hunt' && goal.kinds.includes(kind)) hunted.set(id, (hunted.get(id) ?? 0) + 1);
    }
    const foe = spawnCreature(g, kind, { x: at.x + 2, z: at.z, yaw: 0 })!;
    strike(g, g.player.id, foe, deathblow);
    g.ecs.despawn(foe);
    empty(g); // (what it was worth of itself is no part of the favour)
  };

  /** What is left in the world to be done without anybody's asking. */
  const deeds: (() => void)[] = [
    ...new Set([...FAVOURS.flatMap(horrors), ...SPEAKERS.flatMap((n) => n.topics.flatMap(waitsFor)), 'joseph_curwen']),
  ].map((boss) => () => void g.overworld!.slain.add(`boss:${boss}`));
  for (const { goal } of FAVOURS.flatMap((id) => QUESTS[id].stages)) {
    if (goal.kind === 'fetch') deeds.push(() => void takeErrand(g, goal.thing));
    if (goal.kind === 'read') deeds.push(() => void g.overworld!.read.add(goal.doc));
  }

  /** The next step of `id`, done as its journal says. */
  const goOn = (id: string): void => {
    const goal = QUESTS[id].stages[Math.max(0, stageOf(g, id))].goal;
    if (goal.kind === 'talk' || goal.kind === 'give') word(goal.npc);
    if (goal.kind === 'fetch') takeErrand(g, goal.thing);
    if (goal.kind === 'hunt') hunt(goal);
    if (goal.kind === 'read') g.overworld!.read.add(goal.doc);
    if (goal.kind === 'slay') g.overworld!.slain.add(`boss:${goal.boss}`);
  };

  /** What holds after everything done, `followed` before it: `byHand`, the choice was the player's own. */
  const judge = (followed: string | null, byHand = false): void => {
    const now = g.overworld!.tracked;
    if (!byHand && now !== followed) {
      if (followed === null) expect(asked, `${why}: ${now} is followed as it is asked`).toContain(now);
      else {
        expect(isDone(g, followed), `${why}: ${followed} is let go before its end`).toBe(true);
        expect(now, `${why}: after ${followed} the map leads to the nearest left open`).toBe(CHAIN.includes(followed) ? CHAIN.find((id) => canTrack(g, id)) ?? null : null);
      }
    }
    if (now) expect(isDone(g, now), `${why}: ${now} is followed past its end`).toBe(false);
    expect(FAVOURS.filter((id) => stageOf(g, id) > 0 && !out.heard.has(id)), `${why}: favours that go on unasked`).toEqual([]);
    if (asked.some((id) => canTrack(g, id))) expect(now, `${why}: ${asked.join()} is asked, and nothing is followed`).not.toBeNull();
    out.log.push(`follows ${now}`);
    asked.length = 0;
  };

  for (let n = 0; n < 3000 && !FAVOURS.every((id) => isDone(g, id)); n++) {
    const followed = g.overworld!.tracked;
    const left = FAVOURS.filter((id) => !isDone(g, id));
    const open = left.filter((id) => stageOf(g, id) !== UNSTARTED);
    const does = rnd();
    let byHand = false;
    empty(g);
    if (does < haste && deeds.length) deeds.splice(Math.floor(rnd() * deeds.length), 1)[0]();
    else if (does < haste + 0.2) word(asker(pick(rnd() < 0.8 ? left : FAVOURS)).id);
    else if (does < haste + 0.25 && open.length) byHand = track(g, pick(open));
    else goOn(pick(open.length ? open : left));
    judge(followed, byHand);
    if (rnd() < 0.8) {
      const then = g.overworld!.tracked;
      g.frame += 30 - (g.frame % 30);
      questSystem(g);
      judge(then);
    }

    if (rnd() < 0.05 && sleeps) {
      g = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
      watch();
    }
  }
  return out;
}

describe('the favours in any order', () => {
  it('each is asked, ends once and is paid once for all that was done for it; the chain waits for a link left open; and a night\'s sleep changes nothing', () => {
    const seen = { forestalled: 0, unpaid: 0 };
    for (let seed = 1; seed <= ORDERS; seed++) {
      const a = dream(seed, false);
      for (const id of FAVOURS) {
        expect(a.heard.has(id), `order ${seed}: ${id} is asked`).toBe(true);
        expect(a.ends.get(id), `order ${seed}: ${id} ends`).toBe(1);
        expect(a.paid.get(id), `order ${seed}: what ${id} pays`).toEqual(a.owed.get(id));
        if (a.owed.get(id)!.echoes < QUESTS[id].stages.reduce((n, s) => n + (s.gift?.echoes ?? 0), QUESTS[id].reward.echoes ?? 0)) seen.unpaid++;
      }
      seen.forestalled += a.forestalled;
      expect(dream(seed, true).log, `order ${seed}, saved and loaded`).toEqual(a.log);
    }
    // the orders are worth drawing: horrors down before the knock, and errands left undone, come up often in them
    expect(seen.forestalled).toBeGreaterThan(ORDERS);
    expect(seen.unpaid).toBeGreaterThan(ORDERS);
  }, 60000);
});
