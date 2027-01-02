/**
 * 'Umr at-Tawil once he has yielded (systems/guide.ts; docs/OUTSIDENESS.md 9.3): his fight is over for good and he is spoken with; he hears the
 * turnings of the key and opens the Gate for nine of them; asked to, he stands aside, which counts as his fall; and whatever was done to him, he
 * stands in his ring after the next rest and will still hear whoever comes with the nine, so that this way out can be lost to nobody.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { distXZ, yawOf } from '../src/core/geom';
import { t } from '../src/core/i18n';
import { COME_AGAIN, HEARD, NOT_THE_NINTH, READY, SIGNED_HAND } from '../src/data/asks/umr_at_tawil';
import { GUIDE } from '../src/data/finale';
import { GUIDE_YIELDED, replyKey, stepTaken, turningKey } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { ROADS } from '../src/data/roads';
import { NINTH, TURNINGS } from '../src/data/turnings';
import { answer, openAsks, type Row } from '../src/systems/answers';
import { engagedFights } from '../src/systems/bossFight';
import { interactable, rest as restAt } from '../src/systems/checkpoints';
import { isUnseen, type Fight, type Game } from '../src/systems/components';
import { endGame, GUIDE_SPAWN, parted, UMR } from '../src/systems/endings';
import { fightAction } from '../src/systems/fightActions';
import { createWorldGame } from '../src/systems/game';
import { gateStands, gateWaits } from '../src/systems/guide';
import { bossPlace } from '../src/systems/lead';
import { toggleLock } from '../src/systems/lockOn';
import { talk } from '../src/systems/npcs';
import { remeasure } from '../src/systems/outsideness';
import { stageOf } from '../src/systems/quests';
import { owned } from '../src/systems/relics';
import { needs } from '../src/systems/roads';
import { bossAwake } from '../src/systems/sealCount';
import { parseSave, snapshot } from '../src/systems/save';
import { targetsOf } from '../src/systems/targets';
import { creatureOf, goTo, kill, record, run, slay } from './worldHelpers';

interface There {
  g: Game;
  him: Entity;
  f: Fight;
}
const find = (g: Game): There => {
  const him = creatureOf(g, GUIDE_SPAWN)!;
  return { g, him, f: g.ecs.c.fight.get(him)! };
};
/** Into his ring, `gap` metres from where he stands. */
function to(g: Game, gap = 5): There {
  const at = bossPlace(UMR)!;
  goTo(g, at.x, at.z + gap, Math.PI);
  run(g, 3);
  const him = creatureOf(g, GUIDE_SPAWN)!;
  const p = g.ecs.c.transform.get(him)!.pos;
  goTo(g, p.x, p.z + gap, Math.PI);
  return find(g);
}
/** His fight begun, and his strength failing in it. */
function yielding(g = createWorldGame()): There {
  const t = to(g);
  run(g, 30);
  expect(engagedFights(g).map(([e]) => e)).toEqual([t.him]);
  g.ecs.c.health.get(t.him)!.hp = g.ecs.c.health.get(t.him)!.max * 0.2;
  run(g, 3);
  return t;
}
const tell = (g: Game, ...keys: string[]): void => {
  for (const k of keys) g.overworld!.told.add(k);
  remeasure(g);
};
const others = TURNINGS.filter((x) => !x.doc).map((x) => turningKey(x.from));
const NINE = [...others.slice(0, ROADS.turnings), turningKey(NINTH.from)];
const row = (g: Game, id: string): Row => {
  const r = openAsks(g, UMR).rows.find((x) => x.id === id);
  expect(r, `${id} stands on the list`).toBeDefined();
  return r!;
};
const ids = (g: Game): string[] => openAsks(g, UMR).rows.map((r) => r.id);
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
const rest = (g: Game): void => {
  restAt(g, g.overworld!.sign);
  run(g, 2);
};

beforeAll(() => void yielding(), 240000); // (the first world of a run is made slowly, and by none of the tests)

describe('he yields', () => {
  it('once and for good: no fight, no veil, nothing that served him, and no second beginning of it, not in a talk and not after one', () => {
    const { g, him, f } = yielding();
    const begun = record(g, 'BossEngaged');
    const said = record(g, 'Notice');
    expect(g.overworld!.told.has(GUIDE_YIELDED)).toBe(true);
    expect([f.engaged, f.veiled, f.minions, engagedFights(g)]).toEqual([false, false, [], []]);
    talk(g, UMR);
    g.sheltered = true;
    run(g, 200);
    g.sheltered = false;
    g.player.listening = null;
    run(g, 400);
    expect(begun).toEqual([]);
    expect(said.filter((n) => n.text === t('sig.umrOffer')), 'and it is said once').toEqual([]);
    expect(f.phase).toBe(f.script.phases.length - 1);
    expect(g.ecs.c.health.get(him)!.hp).toBeGreaterThan(0);
  });

  it('it is said as he stops, with how to hear him, and the eye is let go of him', () => {
    const g = createWorldGame();
    const said = record(g, 'Notice');
    const { him } = to(g);
    run(g, 30);
    g.lock.target = him;
    g.ecs.c.health.get(him)!.hp *= 0.2;
    run(g, 3);
    expect(said.filter((n) => n.text === t('sig.umrOffer') && n.text.includes('{interact}'))).toHaveLength(1);
    expect(g.lock.target).toBeNull();
  });

  it('a blow he had begun is not struck to its end', () => {
    const g = createWorldGame();
    const { him } = to(g);
    const a = g.ecs.c.actor.get(him)!;
    for (let i = 0; i < 900 && !a.move; i++) run(g, 1);
    expect(a.move).not.toBeNull();
    g.ecs.c.health.get(him)!.hp *= 0.2;
    run(g, 2);
    expect(a.move).toBeNull();
  });

  it('he is there to be seen: beside him, in the talk, after a rest, after a load, after the ending', () => {
    const { g, him } = yielding();
    expect(isUnseen(g, him)).toBe(false);
    talk(g, UMR);
    g.sheltered = true;
    run(g, 60);
    expect(isUnseen(g, him)).toBe(false);
    g.sheltered = false;
    rest(g);
    const after = to(g, 9);
    expect(isUnseen(g, after.him)).toBe(false);
    const l = loaded(g);
    const there = to(l, 9);
    expect(isUnseen(l, there.him)).toBe(false);
    endGame(l, 'silver_key');
    run(l, 5);
    expect(isUnseen(l, there.him)).toBe(false);
  });

  it('what he was wounded he stays, also after a rest, and he takes his place again there', () => {
    const { g } = yielding();
    rest(g);
    const { him } = to(g, 9);
    run(g, 5);
    const h = g.ecs.c.health.get(him)!;
    expect(h.hp / h.max).toBeLessThanOrEqual(GUIDE.left + 1e-6);
    expect(g.ecs.c.npc.get(him)).toBe(UMR);
    expect(engagedFights(g)).toEqual([]);
  });

  it('he turns to whoever has come into his ring', () => {
    const { g, him } = yielding();
    const at = g.ecs.c.transform.get(him)!.pos;
    goTo(g, at.x + 6, at.z);
    run(g, 150);
    const [p, me] = [g.ecs.c.transform.get(him)!, g.ecs.c.transform.get(g.player.id)!.pos];
    const off = Math.atan2(Math.sin(p.yaw - yawOf(me.x - p.pos.x, me.z - p.pos.z)), Math.cos(p.yaw - yawOf(me.x - p.pos.x, me.z - p.pos.z)));
    expect(Math.abs(off)).toBeLessThan(0.1);
  });
});

describe('he is spoken with', () => {
  it('by E, from the hem of him; the first time and every later time he bids one welcome in the words of the tale, and brings no rumour', () => {
    const { g, him } = yielding();
    const p = g.ecs.c.transform.get(him)!.pos;
    goTo(g, p.x, p.z + 3, Math.PI);
    run(g, 1);
    expect(interactable(g)).toMatchObject({ kind: 'npc', id: UMR });
    const talks = record(g, 'Talked');
    talk(g, UMR);
    talk(g, UMR);
    expect(talks[0]!.lines.join(' ')).toMatch(/You are welcome\. .*If you fear, you need not advance\. You may still go back unharmed the way you came\. .*But if you choose to advance\.\.\./);
    expect(talks[1]!.lines.join(' ')).toMatch(/You are welcome, even though long delayed\./);
    expect(talks.every((x) => x.voice === `boss:${UMR}` && !x.rumor)).toBe(true);
  });

  it('there are two answers, and one may go and come back: he asks each time anew', () => {
    const { g } = yielding();
    talk(g, UMR);
    expect(ids(g)).toEqual(['advance', 'aside', 'leave']);
    const { hold, shows } = row(g, 'advance');
    expect([hold, shows]).toEqual([ROADS.held, 'turnings']);
    answer(g, UMR, row(g, 'advance'));
    expect(ids(g)).toEqual(['advance', 'aside', 'leave']);
    expect([...g.overworld!.told].filter((k) => k.startsWith(replyKey(UMR, 'advance', '')))).toEqual([]);
  });

  it('with fewer than nine he says how many he has heard, and whose the last is; a hand that has signed he sends away', () => {
    const { g } = yielding();
    for (let n = 0; n < ROADS.turnings; n++) {
      if (n) tell(g, others[n - 1]!);
      expect(answer(g, UMR, row(g, 'advance')).lines, `${n} of them`).toEqual([HEARD[n], COME_AGAIN]);
    }
    tell(g, others[ROADS.turnings - 1]!);
    expect(answer(g, UMR, row(g, 'advance')).lines).toEqual(NOT_THE_NINTH);
    tell(g, turningKey(NINTH.from), stepTaken(1));
    expect(answer(g, UMR, row(g, 'advance')).lines).toEqual([SIGNED_HAND]);
    expect(gateStands(g)).toBe(false);
  });

  it('nobody else is given his answers: the row of the turnings is his', () => {
    const { g } = yielding();
    const r = row(g, 'advance');
    kill(g, creatureOf(g, GUIDE_SPAWN)!);
    expect(answer(g, UMR, r).lines, 'nor is there anybody to answer when he lies there').toEqual([]);
  });
});

describe('the Gate', () => {
  /** With all nine, answered. */
  function open(): There {
    const t = yielding();
    tell(t.g, ...NINE);
    const got = answer(t.g, UMR, row(t.g, 'advance'));
    expect(got).toEqual({ lines: READY, over: true });
    return t;
  }
  const atGate = ({ g, f }: There): void => (goTo(g, f.sig.gx!, f.sig.gz!), run(g, 1));

  it('opens for nine, where one can walk to it, once; he turns to it; and E at it ends the dream with the ending that has always been his', () => {
    const t = open();
    const { g, him, f } = t;
    expect(gateStands(g)).toBe(true);
    expect(distXZ({ x: f.sig.gx!, z: f.sig.gz! }, f.arena)).toBeLessThan(f.arena.radius);
    expect(ids(g), 'what stands open is not asked for').toEqual(['aside', 'leave']);
    run(g, 200);
    expect(gateStands(g), 'and it stays').toBe(true);
    const p = g.ecs.c.transform.get(him)!;
    const off = p.yaw - yawOf(f.sig.gx! - p.pos.x, f.sig.gz! - p.pos.z);
    expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(0.1);
    const endings = record(g, 'Ending');
    expect(fightAction(g)?.label ?? '', 'not from where one speaks with him').not.toMatch(/Gate/);
    atGate(t);
    expect(fightAction(g)?.label).toBe('step through the Gate');
    fightAction(g)!.run();
    expect(endings).toEqual([{ id: 'silver_key' }]);
    expect(fightAction(g)?.label ?? '').not.toMatch(/Gate/);
  });

  it('comes up as he says that it is ready, and not while he says that the Key will be found in one\'s hand; and at once for whoever does not hear him out', () => {
    for (const hears of [true, false]) {
      const { g, him, f } = yielding();
      tell(g, ...NINE);
      const came = record(g, 'ArchOpened');
      g.sheltered = true; // (the talk: ui/dialogue.ts)
      answer(g, UMR, row(g, 'advance'));
      g.events.emit('LineUp', { npc: UMR, text: READY[0]! });
      run(g, 200);
      expect(gateWaits(g)).toBe(true);
      expect(came).toEqual([]);
      const p = g.ecs.c.transform.get(him)!;
      const me = g.ecs.c.transform.get(g.player.id)!.pos;
      const off = p.yaw - yawOf(me.x - p.pos.x, me.z - p.pos.z);
      expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))), 'he faces whoever he says it to').toBeLessThan(0.1);
      if (hears) g.events.emit('LineUp', { npc: UMR, text: READY[1]! });
      else g.sheltered = false;
      run(g, 2);
      expect(gateWaits(g)).toBe(false);
      expect(came).toEqual([{ x: f.sig.gx, z: f.sig.gz }]);
      run(g, 60);
      expect(came, 'once').toHaveLength(1);
    }
  });

  it('lets no hand through that has signed since', () => {
    const t = open();
    tell(t.g, stepTaken(1));
    atGate(t);
    expect(needs(t.g, 'silver_key').map((n) => n.kind)).toEqual(['hand']);
    expect(fightAction(t.g)?.label ?? '').not.toMatch(/Gate/);
  });

  it('is shut after a death, a rest and a load, and he opens it again to whoever asks', () => {
    const { g, him } = open();
    slay(g, him); // (whoever's hand it was)
    run(g, 400);
    for (const w of [g, loaded(g)]) {
      rest(w);
      to(w, 9);
      run(w, 2);
      expect(gateStands(w)).toBe(false);
      talk(w, UMR);
      answer(w, UMR, row(w, 'advance'));
      expect(gateStands(w)).toBe(true);
    }
  });
});

describe('he stands aside', () => {
  /** What a fall of his brings. */
  const brings = (g: Game) => ({ slain: g.overworld!.slain.has(GUIDE_SPAWN), next: bossAwake(g, 'yog_sothoth'), relics: [...owned(g)].sort(), stones: g.player.stones });

  it('and it is his fall in everything but that nobody falls: the Echoes, the stones, the relic, the way on, the story', () => {
    const [a, b] = [yielding(), yielding()];
    for (const { g } of [a, b]) g.overworld!.quests.set('silver_key', QUESTS.silver_key!.stages.findIndex((s) => s.goal.kind === 'slay' && s.goal.boss === UMR));
    const was = a.g.player.echoes;
    expect(brings(a.g).slain).toBe(false);
    const [falls, died] = [record(a.g, 'Vanquished'), record(a.g, 'Died')];
    const got = answer(a.g, UMR, row(a.g, 'aside'));
    expect(got.over).toBe(true);
    expect(got.lines.join(' ')).toMatch(/Then I stand aside\. .*The veil is yours to lift\./);
    run(a.g, 90);
    kill(b.g, b.him);
    expect(falls).toHaveLength(1);
    expect(falls[0]).toMatchObject({ entity: a.him, aside: true });
    expect(died).toEqual([]);
    expect(brings(a.g)).toEqual(brings(b.g));
    expect(brings(a.g).slain).toBe(true);
    expect(a.g.player.echoes - was).toBeGreaterThan(0);
    expect(a.g.player.echoes).toBe(b.g.player.echoes);
    expect(stageOf(a.g, 'silver_key')).toBe(stageOf(b.g, 'silver_key'));
    expect(a.g.ecs.c.health.get(a.him)!.hp).toBeGreaterThan(0);
    expect(creatureOf(a.g, GUIDE_SPAWN), 'he stands there').toBe(a.him);
  });

  it('once: it is not asked again, nothing is paid twice, and no blow reaches him any more', () => {
    const { g, him } = yielding();
    const r = row(g, 'aside');
    answer(g, UMR, r);
    const [echoes, falls] = [g.player.echoes, record(g, 'Vanquished')];
    expect(answer(g, UMR, r).lines).toEqual([]);
    expect(ids(g)).toEqual(['advance', 'leave']);
    expect([g.player.echoes, falls]).toEqual([echoes, []]);
    expect(targetsOf(g, g.player.id)).not.toContain(him);
    toggleLock(g);
    expect(g.lock.target).not.toBe(him);
  });

  it('the way out through the Gate is still his to open afterwards', () => {
    const { g } = yielding();
    answer(g, UMR, row(g, 'aside'));
    tell(g, ...NINE);
    answer(g, UMR, row(g, 'advance'));
    expect(gateStands(g)).toBe(true);
  });
});

describe('he is struck down', () => {
  it('by the hand of whoever will, but not in a talk, and by nobody else', () => {
    const { g, him } = yielding();
    expect(targetsOf(g, g.player.id)).toContain(him);
    g.sheltered = true;
    expect(targetsOf(g, g.player.id)).not.toContain(him);
  });

  it('and it is the same fall; he lies there until the next rest, and then stands in his ring, and nothing is paid twice', () => {
    const { g, him } = yielding();
    const falls = record(g, 'Vanquished');
    kill(g, him);
    expect(falls).toHaveLength(1);
    expect(falls[0]!.aside).toBeUndefined();
    expect(interactable(g)?.kind, 'nobody speaks with a body').not.toBe('npc');
    run(g, 120);
    const lies = creatureOf(g, GUIDE_SPAWN);
    expect(lies === undefined || g.ecs.c.dead.has(lies) || g.ecs.c.health.get(lies)!.hp <= 0, 'he does not stand up where he fell').toBe(true);
    rest(g);
    const after = to(g, 9);
    run(g, 5);
    expect(g.ecs.c.npc.get(after.him)).toBe(UMR);
    expect([...g.ecs.c.npc.values()].filter((x) => x === UMR), 'and there is one of him').toHaveLength(1);
    expect(engagedFights(g)).toEqual([]);
    expect(targetsOf(g, g.player.id)).not.toContain(after.him);
    expect(falls).toHaveLength(1);
    tell(g, ...NINE);
    talk(g, UMR);
    answer(g, UMR, row(g, 'advance'));
    expect(gateStands(g)).toBe(true);
  });

  it('in a save from before he could be spoken with as well: he stands in his ring, and will hear whoever comes', () => {
    const g = createWorldGame();
    g.overworld!.slain.add(GUIDE_SPAWN);
    const old = loaded(g);
    expect(old.overworld!.told.has(GUIDE_YIELDED)).toBe(false);
    expect(parted(old, UMR)).toBe(true);
    const { him } = to(old, 9);
    run(old, 60);
    expect(engagedFights(old)).toEqual([]);
    expect(old.ecs.c.npc.get(him)).toBe(UMR);
    talk(old, UMR);
    expect(ids(old)).toEqual(['advance', 'leave']);
  });
});

it('a new journey has him as he was: nobody has parted from him, and he fights', () => {
  const g = createWorldGame();
  expect(parted(g, UMR)).toBe(false);
  const t = to(g);
  run(g, 30);
  expect(t.f.engaged).toBe(true);
  expect(g.ecs.c.npc.has(t.him)).toBe(false);
});
