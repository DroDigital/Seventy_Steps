/**
 * The one who wants them, their minute, the hand, and Zadok Allen's night (docs/IN_YOUR_CARE.md 2.3 to 2.5, 4.3 and 5, numbers 2, 4, 8 and 9; systems/careFoes.ts,
 * careTrouble.ts, careNight.ts). What must hold for everybody in care is asked of him here, for he is the first who is fought over: nobody of them is anybody's target; what comes
 * for them says so and takes its time; any blow draws it off; nobody is lost but in their minute, beside whom nobody held out a hand. The players who go through the night twenty
 * times each are in careNights.test.ts, with the audits; here each of them goes once.
 */

import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { distXZ, type XZ } from '../src/core/geom';
import { emptyInput, type InputFrame } from '../src/core/input';
import { CARE } from '../src/data/care';
import { CARE_FOES } from '../src/data/careFoes';
import { ZADOK_CARE } from '../src/data/careFolk/zadok';
import { WHARF } from '../src/data/careNight';
import { askedKey, deedKey, keptKey, lostKey, truceKey } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { SIM } from '../src/data/tuning';
import { answer, openAsks } from '../src/systems/answers';
import { startMove } from '../src/systems/actions';
import { shown } from '../src/data/speech';
import { careAction } from '../src/systems/care';
import { comers, stillThere, type Comer } from '../src/systems/careFoes';
import { letsBy, secondShadow } from '../src/systems/careLedger';
import { nightNow, snores, type Hour } from '../src/systems/careNight';
import { teleport } from '../src/systems/checkpoints';
import { strike } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { createWorldGame, stepGame } from '../src/systems/game';
import type { GameEvents } from '../src/systems/gameEvents';
import { talk } from '../src/systems/npcs';
import { spawnCreature } from '../src/systems/creatures';
import { playNight, playOn, speak, wharf } from './nightBots';

const POST = { x: 1040.4, z: 857.4, yaw: Math.PI / 2 };
const at = (g: Game, e: Entity = g.player.id): XZ & { y: number } => g.ecs.c.transform.get(e)!.pos;
const him = (g: Game): Entity => g.care!.e;
const beside = (g: Game): void => teleport(g, { x: at(g, him(g)).x - 0.9, z: at(g, him(g)).z - 0.9, yaw: 0.8 });
/** He goes to him, and says that he is there. */
const comesTo = (g: Game): void => {
  beside(g);
  wait(g, 0.1);
  careAction(g)!.run();
};
const holds = (): InputFrame => {
  const f = emptyInput();
  f.held.interact = true;
  return f;
};
/** Steps until it is so; how many seconds that took. It never waits for longer than `most`. */
function until(g: Game, when: () => boolean, most = 90, input: () => InputFrame = emptyInput): number {
  for (let i = 0; i < most * SIM.hz; i++) {
    if (when()) return i / SIM.hz;
    stepGame(g, input());
  }
  if (!when()) throw new Error(`it did not come to that in ${most} s: ${nightNow(g)?.hour}, ${g.care?.trouble}, ${g.care?.minute}`);
  return most;
}
const wait = (g: Game, seconds: number, input: () => InputFrame = emptyInput): void => {
  for (let i = 0; i < Math.round(seconds * SIM.hz); i++) stepGame(g, input());
};
function heard<K extends keyof GameEvents>(g: Game, name: K): GameEvents[K][] {
  const all: GameEvents[K][] = [];
  g.events.on(name, (e) => void all.push(structuredClone(e)));
  return all;
}

/** A night in which nobody can hurt the investigator, who stands on the planks and looks on. */
function asleepBy(reply: 'asleep' | 'the_water' | null = 'asleep', seed = 1): Game {
  const g = wharf(seed);
  comesTo(g);
  until(g, () => nightNow(g)!.hour === 'water', 40);
  teleport(g, POST);
  if (!reply) return g;
  until(g, () => nightNow(g)!.civil?.does === 'stands', 60);
  wait(g, 0.2);
  speak(g, reply);
  return g;
}
/** ...and he who comes first has set out. */
function wanted(seed = 1): { g: Game; x: () => Comer } {
  const g = asleepBy('asleep', seed);
  until(g, () => g.care!.wanter !== undefined, 60);
  return { g, x: () => comers(g).get(g.care!.wanter!)! };
}
/** ...and it has come to his minute, with nobody lifting a hand. */
function minute(seed = 1): Game {
  const { g } = wanted(seed);
  until(g, () => g.care!.minute !== null, 60);
  return g;
}
/** A blow of the investigator's, as light as one can be. */
const taps = (g: Game, e: Entity, damage = 1, by = g.player.id): void => void strike(g, by, e, { damage, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false });
/** Whoever is there has had enough. */
const enough = (g: Game): void => {
  for (const x of comers(g).values()) if (!x.idle && x.does !== 'hat' && x.does !== 'goes') g.ecs.c.health.get(x.e)!.hp = CARE_FOES.floor;
};
/** The night goes on to an hour, everybody who comes being beaten off at once. */
const onTo = (g: Game, hour: Hour, most = 120): void => void until(g, () => (enough(g), nightNow(g)!.hour === hour), most);

describe('whoever is in the investigator\'s care', () => {
  it('is nobody\'s target: no health, no side, no mind of a foe, through the whole of a night; and nothing in it is drawn from the world\'s dice', () => {
    const g = wharf(3);
    const c = g.ecs.c;
    const seen: string[] = [];
    let steps = 0;
    playOn(g, { manner: 'stares', seed: 3, each: () => {
      const e = him(g);
      steps++;
      for (const what of ['health', 'combatant', 'brain', 'actor', 'poise', 'stamina'] as const) if (c[what].has(e)) seen.push(what);
      if (g.lock?.target === e) seen.push('lock');
    } });
    expect(steps).toBeGreaterThan(5000);
    expect(seen).toEqual([]);
  });
});

describe('the one who wants them', () => {
  it('goes to them and past the investigator, looks at them, and takes more than a second from his first move to his hold; and his hands are never a blow', () => {
    const { g, x } = wanted();
    const hits = heard(g, 'Hit');
    const one = x().e;
    expect(comers(g).size, 'one, in a carter\'s apron').toBe(1);
    let faces = 0;
    let looked = 0;
    until(g, () => {
      const b = g.ecs.c.brain.get(one)!;
      if (b.target !== null) expect(b.target, 'after nobody but him').toBe(him(g));
      if (x().does === 'takes') {
        const [a, to] = [g.ecs.c.transform.get(one)!, at(g, him(g))];
        looked++;
        if (Math.cos(Math.atan2(to.x - a.pos.x, to.z - a.pos.z) - a.yaw) > 0.4) faces++;
      }
      return g.care!.trouble > 0;
    }, 60);
    expect(looked / SIM.hz, 'one has seen it coming').toBeGreaterThan(CARE.shows - 0.05);
    expect(faces / looked).toBeGreaterThan(0.9);
    expect(CARE_FOES.takes.blow / SIM.hz).toBeGreaterThan(1);
    expect(hits.filter((h) => h.target === g.player.id), 'he has not touched the investigator').toEqual([]);
  });

  it('is turned by any blow that lands on him, for six seconds, on whoever struck it; and then he wants him again', () => {
    const { g, x } = wanted();
    const one = x().e;
    until(g, () => at(g, one).x > 1036, 40);
    taps(g, one);
    wait(g, 0.1);
    expect(g.care!.wanter).toBeUndefined();
    expect(g.ecs.c.brain.get(one)!.target).toBe(g.player.id);
    expect(comers(g).get(one)!.does).toBe('fights');
    const took = until(g, () => g.care!.wanter === one, 12, () => ((g.ecs.c.health.get(g.player.id)!.hp = 200), emptyInput()));
    expect(took).toBeGreaterThan(CARE.drawnOff - 0.6);
    expect(took).toBeLessThan(CARE.drawnOff + 0.6);
  });

  it('and with two at the screen it is whichever of the two it was; and he counts as one of those who may be at anybody', () => {
    const { g, x } = wanted();
    joinCompanion(g);
    wait(g, 0.5);
    const one = x().e;
    const mate = g.coop!.seat.id;
    taps(g, one, 1, mate);
    wait(g, 0.1);
    expect(g.ecs.c.brain.get(one)!.target).toBe(mate);
  });

  it('has had enough at the last of his strength: he picks up his hat and goes home, and nobody can lay a blade on him any more', () => {
    const { g, x } = wanted();
    const died = heard(g, 'Died');
    const one = x().e;
    until(g, () => at(g, one).x > 1036, 40);
    taps(g, one, 5000);
    wait(g, 0.1);
    expect(g.ecs.c.transform.has(one)).toBe(true);
    expect(g.ecs.c.combatant.has(one)).toBe(false);
    expect(comers(g).get(one)!.does).toBe('hat');
    const from = at(g, one).x;
    until(g, () => !g.ecs.c.transform.has(one) || at(g, one).x < from - 6, 30);
    expect(died).toEqual([]);
    until(g, () => nightNow(g)!.hour === 'three', 30);
  });

  it('knocked off the planks he walks round, and comes up them again', () => {
    const { g, x } = wanted();
    const one = x().e;
    const tr = g.ecs.c.transform.get(one)!;
    until(g, () => at(g, one).x > 1027, 40);
    tr.pos = { x: 1027.2, y: g.world.ground(1027.2, 864.5), z: 864.5 };
    tr.prev = { ...tr.pos };
    comers(g).get(one)!.does = 'fights';
    until(g, () => g.care!.trouble > 0, 60);
  });
});

describe('their minute', () => {
  it('is heard half way and near its end, and is over after sixty seconds with nobody beside him', () => {
    const g = minute();
    const said = heard(g, 'Care');
    const ran = until(g, () => !!g.care?.over, 70);
    expect(ran).toBeGreaterThan(CARE.minute - 0.5);
    expect(ran).toBeLessThan(CARE.minute + 0.5);
    expect(said.map((s) => s.change)).toEqual(['half', 'late', 'lost']);
    expect(g.care!.how).toBe('near');
  });

  it('runs at half its pace while something is at the investigator, and not at all in a talk, in a fall, or with him forty metres off', () => {
    const g = minute();
    const was = g.care!.minute!;
    wait(g, 2);
    expect(was - g.care!.minute!).toBeCloseTo(2, 1);
    const foe = spawnCreature(g, 'innsmouth_hybrid', { x: 1034, z: 857, yaw: 0 })!;
    const hunts = (): InputFrame => {
      Object.assign(g.ecs.c.brain.get(foe)!, { state: 'engage', target: g.player.id, aware: 1 });
      g.ecs.c.health.get(g.player.id)!.hp = 200;
      return emptyInput();
    };
    wait(g, 0.2, hunts);
    const pressed = g.care!.minute!;
    wait(g, 3, hunts);
    expect(pressed - g.care!.minute!).toBeCloseTo(3 * CARE.pressed, 1);
    g.ecs.despawn(foe);
    const paused = (what: string): void => {
      const before = g.care!.minute!;
      wait(g, 2);
      expect(g.care!.minute, what).toBe(before);
    };
    talk(g, 'zadok');
    g.player.listening = him(g);
    paused('a talk');
    g.player.listening = null;
    teleport(g, { x: 1000, z: 858, yaw: 0 });
    paused('far off');
    expect(g.care!.over).toBeUndefined();
  });

  it('never runs while a hand is on him; two seconds of it are enough, together, with one second of the minute left as with sixty', () => {
    const g = minute();
    const c = g.ecs.c;
    until(g, () => g.care!.minute! < 1, 70);
    beside(g);
    const was = g.care!.minute!;
    wait(g, 1.2, holds);
    expect(g.care!.minute).toBe(was);
    expect(g.care!.held?.by).toBe(g.player.id);
    startMove(c.actor.get(g.player.id)!, 'stagger'); // struck: it is broken off, and what was done of it is kept
    wait(g, 0.05, holds);
    expect(g.care!.held).toBeUndefined();
    const kept = g.care!.hand;
    expect(kept).toBeGreaterThan(1.1);
    c.actor.get(g.player.id)!.move = null;
    const rest = until(g, () => g.care!.minute === null, 3, holds);
    expect(rest).toBeLessThan(CARE.hand - kept + 0.2);
    expect(g.care!.over).toBeUndefined();
    expect(g.care!.trouble).toBe(0);
  });

  it('is sixty seconds, then forty-five, then thirty, and no less', () => {
    const g = wharf(1);
    comesTo(g);
    until(g, () => nightNow(g)!.hour === 'water', 40);
    teleport(g, POST);
    until(g, () => nightNow(g)!.civil?.does === 'stands', 60);
    speak(g, 'asleep');
    const whole: number[] = [];
    for (let i = 0; i < 4; i++) {
      until(g, () => g.care!.minute !== null, 90);
      whole.push(Math.round(g.care!.minute!));
      beside(g);
      until(g, () => g.care!.minute === null, 4, holds);
      teleport(g, POST);
    }
    expect(whole).toEqual([CARE.minute, CARE.minuteAgain, CARE.minuteLeast, CARE.minuteLeast]);
  });

  it('says how it was: he had held out a hand, he was somewhere else, he was there', () => {
    const tried = minute();
    beside(tried);
    wait(tried, 0.6, holds);
    until(tried, () => !!tried.care?.over, 70);
    expect(tried.care!.how).toBe('tried');
    const away = minute();
    teleport(away, { x: 1026, z: 858, yaw: 0 });
    until(away, () => !!away.care?.over, 70);
    expect(away.care!.how).toBe('away');
  });

  it('is broken off by a blow on one of them as well: they let go of him, and he goes back to his place', () => {
    const g = minute();
    const x = [...comers(g).values()].find((one) => one.does === 'hauls')!;
    taps(g, x.e);
    wait(g, 0.2);
    expect(g.care!.minute).toBeNull();
    enough(g);
    until(g, () => distXZ(at(g, him(g)), WHARF.lies) < 0.3, 30);
  });
});

describe('Zadok Allen\'s night', () => {
  it('nobody lays a hand on him while he sits up; he lies down when one has come, and sleeps', () => {
    const g = wharf(2);
    teleport(g, { x: 1032, z: 858, yaw: 0 });
    wait(g, 20);
    expect(nightNow(g)!.hour).toBe('sits');
    expect(comers(g).size).toBe(0);
    comesTo(g);
    until(g, () => snores(g), 40);
  });

  it('comes with one, then with three and the lamp goes out in the middle of it, then with ten quiet seconds, and then with the two', () => {
    const g = asleepBy();
    const seen = heard(g, 'CareSeen');
    until(g, () => nightNow(g)!.hour === 'apron', 60);
    const civil = nightNow(g)!.civil;
    expect(!civil || at(g, civil.e).x < WHARF.shore.x - 10, 'the planks are theirs alone once he has gone').toBe(true); // (he is still to be seen, on his way into the town)
    until(g, () => comers(g).size > 0, 5);
    expect(comers(g).size).toBe(1);
    onTo(g, 'three');
    until(g, () => stillThere(g, 'three').length === 3, 20);
    expect(g.care!.dark).toBeFalsy();
    until(g, () => !!g.care!.dark, 30);
    onTo(g, 'quiet');
    const quiet = until(g, () => nightNow(g)!.hour === 'firemen', 20);
    expect(quiet).toBeCloseTo(10, 0);
    until(g, () => stillThere(g, 'firemen').length === 2, 5);
    onTo(g, 'tide');
    until(g, () => g.care?.over === 'kept', 20);
    expect(seen.map((s) => s.words)).toEqual(expect.arrayContaining([ZADOK_CARE.reads.lamp, ZADOK_CARE.reads.quiet, ZADOK_CARE.reads.turns]));
    expect(g.overworld!.told.has(keptKey('zadok'))).toBe(true);
  });

  it('the two from the fire station go home at a word, where he has spoken of them; and at one blow each, where he has not', () => {
    const word = asleepBy();
    word.overworld!.told.add(askedKey('zadok', 'firemen'));
    onTo(word, 'firemen', 200);
    until(word, () => stillThere(word, 'firemen').length === 2, 5);
    until(word, () => stillThere(word, 'firemen').some((x) => at(word, x.e).x > 1034), 40);
    talk(word, 'fireman');
    const row = openAsks(word, 'fireman').rows.find((r) => r.id === 'speaks');
    expect(row, 'it can be said to them').toBeDefined();
    answer(word, 'fireman', row!);
    word.player.listening = null;
    wait(word, 0.3);
    expect(stillThere(word, 'firemen')).toEqual([]);

    const blow = asleepBy();
    onTo(blow, 'firemen', 200);
    until(blow, () => stillThere(blow, 'firemen').some((x) => at(blow, x.e).x > 1034), 40);
    expect(openAsks(blow, 'fireman').rows.some((r) => r.id === 'speaks'), 'nor is it known here').toBe(false);
    const [first] = stillThere(blow, 'firemen');
    taps(blow, first!.e, 12);
    wait(blow, 0.1);
    expect(stillThere(blow, 'firemen')).toHaveLength(1);
  });

  it('a shot, or steel beside his ear, wakes him; he says so, and it is nothing worse', () => {
    const g = asleepBy(null);
    until(g, () => snores(g), 10);
    wait(g, 2);
    const said = heard(g, 'Overheard');
    beside(g);
    startMove(g.ecs.c.actor.get(g.player.id)!, 'shoot');
    wait(g, 1.5);
    expect(nightNow(g)!.woken).toBe(1);
    expect(snores(g)).toBe(false);
    expect(g.care!.trouble).toBe(0);
    until(g, () => said.length > 0, 5);
    until(g, () => snores(g), 20);
  });

  it('one goes off, and he wakes and sits there, and they are gone; a fall in it costs him nothing', () => {
    const { g } = wanted(4);
    teleport(g, { x: 996, z: 858, yaw: 0 });
    wait(g, 3);
    expect(g.care!.asleep).toBe(true);
    expect(g.care!.trouble).toBe(0);
    expect(stillThere(g, 'apron')).toEqual([]);
    wait(g, 30);
    expect(g.care!.over).toBeUndefined();
  });

  it('kept: he says that he slept, if nothing woke him; and gives the whistle, once', () => {
    const g = asleepBy();
    onTo(g, 'tide', 240);
    const said = heard(g, 'Overheard');
    until(g, () => !!g.care?.over, 20);
    until(g, () => said.length > 0, 10);
    expect(nightNow(g)?.woken ?? 0).toBe(0);
    expect(ZADOK_CARE.says.kept_slept!.some((line) => shown(line).includes(said[0]!.text)), said[0]!.text).toBe(true);
  });

  it('lost: it is written down as what it was, whoever came goes home, and he is nowhere any more', () => {
    const g = minute();
    const splash = heard(g, 'CareSound');
    const book = heard(g, 'Deed');
    until(g, () => g.care?.over === 'lost', 70);
    wait(g, 1);
    expect(splash.map((s) => s.what)).toContain('splash');
    expect(book.map((d) => d.id)).toEqual(['lost_zadok']);
    expect([...comers(g).values()].every((x) => x.does === 'hat' || x.does === 'goes')).toBe(true);
    until(g, () => !g.care, 60);
    expect(g.overworld!.told.has(lostKey('zadok'))).toBe(true);
    expect(g.overworld!.told.has(lostKey('zadok', 'near'))).toBe(true);
    expect(secondShadow(g)).toBe('zadok');
  });

  it('given up: one looks at the sea for a while, nobody can hurt him in it, and nobody in Innsmouth has anything against him until he rests', () => {
    const g = asleepBy('the_water');
    const seen = heard(g, 'CareSeen');
    wait(g, 0.5);
    expect(g.care!.over).toBe('gave');
    expect(g.overworld!.told.has(deedKey('rest_zadok'))).toBe(true);
    expect(g.care!.sea).toBe(true);
    until(g, () => seen.some((s) => s.words === ZADOK_CARE.reads.gave), 20);
    until(g, () => !g.care, 60);
    expect(g.overworld!.told.has(truceKey('innsmouth'))).toBe(true);
    const foe = spawnCreature(g, 'innsmouth_hybrid', { x: 1034, z: 858, yaw: Math.PI / 2 })!;
    g.player.peace = null;
    wait(g, 0.2);
    expect(letsBy(g, foe, at(g, foe))).toBe(true);
    wait(g, 5);
    expect(g.ecs.c.brain.get(foe)!.state).not.toBe('engage');
    taps(g, foe);
    g.events.emit('Rested', { sign: 'innsmouth_square' } as never);
    wait(g, 0.2);
    expect(letsBy(g, foe, at(g, foe))).toBe(false);
  });

  it('there is another way than this: a dose, and he comes away from the water for a night, and the question stays open', () => {
    const g = createWorldGame();
    g.overworld!.met.add('zadok');
    g.overworld!.quests.set('zadok', QUESTS.zadok!.stages.length);
    g.player.laudanum = 1;
    talk(g, 'zadok');
    const rows = openAsks(g, 'zadok').rows;
    expect(rows.map((r) => r.id)).toEqual(expect.arrayContaining(['watch', 'come_away']));
    answer(g, 'zadok', rows.find((r) => r.id === 'come_away')!);
    expect(g.player.laudanum).toBe(0);
    expect(g.care, 'nobody is watched over tonight').toBeUndefined();
    g.player.listening = null;
    g.events.emit('Rested', { sign: 'innsmouth_square' } as never); // (another evening)
    wait(g, 0.2);
    talk(g, 'zadok');
    const again = openAsks(g, 'zadok').rows.map((r) => r.id);
    expect(again, 'there is another night coming').toContain('watch');
    expect(again).not.toContain('come_away');
  });
});

describe('players', () => {
  for (const manner of ['strikes', 'learns', 'masters'] as const) {
    it(`one who ${manner} brings him through`, () => {
      const went = playNight({ manner, seed: 21 });
      expect(went.end, went.trail.join(', ')).toBe('kept');
      expect(went.seconds).toBeLessThan(330);
    }, 240_000);
  }

  it('one who only stares does not, and was told of it for a whole minute', () => {
    const went = playNight({ manner: 'stares', seed: 21 });
    expect(went.end, went.trail.join(', ')).toBe('lost');
    expect(went.minutes).toBe(1);
    expect(went.trail.some((s) => s.endsWith('half')) && went.trail.some((s) => s.endsWith('late'))).toBe(true);
  }, 240_000);

  it('and with a second at the screen it is one night, and as fair', () => {
    const went = playNight({ manner: 'learns', seed: 22, mate: true });
    expect(went.end, went.trail.join(', ')).toBe('kept');
  }, 240_000);
});
