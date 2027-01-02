import { beforeEach, describe, expect, it } from 'vitest';
import { CLAIM_AGAIN, NOTES_OF, type SungNote } from '../src/data/claimNights';
import { TUNE } from '../src/data/claimSong';
import { CLAIM_PIECES, type ClaimPiece } from '../src/data/claimSound';
import { FLUTES, fluteShare, pipedFrom, PIPING, restAfter, ROUNDS, THREE } from '../src/data/courtPiping';
import { drownedKey, sungKey } from '../src/data/outsideKeys';
import { REGIONS } from '../src/data/regions';
import { SIM } from '../src/data/tuning';
import type { ClaimHeard, ClaimSinging } from '../src/render/audio/claimVoice';
import { CLAIM_QUIET, createClaimQuiet } from '../src/render/claimQuiet';
import { createCourtPiping } from '../src/render/courtPiping';
import { COURT_PIPES } from '../src/render/courtPipes';
import { blown, courtPose, COURT_STOPS } from '../src/render/courtTime';
import { COURT_LAND } from '../src/systems/claimLands';
import { hushSong, lastWordOf, nextSong, songNears, songSystem, SUNG_WHEN, wantsLast } from '../src/systems/claimSung';
import type { Fight, Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import { claim } from '../src/systems/outsideness';
import { createOverworld } from '../src/systems/overworld';
import { fluteCourt } from '../src/world/courtFlutes';
import { worldLayout } from '../src/world/placements';
import { record } from './worldHelpers';

/**
 * The piping at the Court (2027-01-02; docs/OUTSIDENESS.md 4.6, point 5): what was sung in the night sky is what the flutes there play. From where it is heard and how often, what becomes of it
 * in his fight and when he sleeps, and the last couplet, which is heard nowhere else. That its recordings are there is tests/claimVoice.test.ts's; how a note is seen, render/courtTime.ts's.
 */

const COURT = fluteCourt(COURT_LAND)!;
const FLUTE = COURT.flutes[PIPING.piper]!;
const SIGN = worldLayout().signs.find((s) => s.id === 'beyond_court')!;
const metresTo = (p: { x: number; z: number }, q: { x: number; z: number }): number => Math.hypot(p.x - q.x, p.z - q.z);
const yawTo = (p: { x: number; z: number }, q: { x: number; z: number }): number => Math.atan2(q.x - p.x, q.z - p.z);

/** What became of one recording that was begun. */
interface Heard {
  piece: ClaimPiece;
  at: number; // the wall's second
  into: number; // from which second of it on
  gain: number; // how loud, last
  lowpass: number;
  gone: { at: number; in: number; to?: number } | null;
}

/** Somebody at the Court who has seen that night, and whoever listens on his behalf. The game's clock and the wall's are moved by hand, and of the game's rules only that of the songs is asked. */
function there(at: { x: number; z: number } = SIGN, seen = true) {
  const g = createGame({ bare: true, luck: false, seed: 5 } as Parameters<typeof createGame>[0]);
  g.overworld = createOverworld('arkham');
  g.overworld.region = COURT_LAND;
  for (const e of [...g.ecs.c.dread.keys()]) g.ecs.despawn(e);
  if (seen) claim(g);
  const wall = { now: 50 };
  const heard: Heard[] = [];
  const piping = createCourtPiping(g, {
    ready: () => undefined,
    sing: (piece, how: ClaimHeard = {}) => {
      const one: Heard = { piece, at: wall.now, into: how.since?.() ?? 0, gain: how.gain ?? 1, lowpass: how.lowpass ?? Infinity, gone: null };
      heard.push(one);
      const singing = ((seconds = 0, to?: number) => void (one.gone ??= { at: wall.now, in: seconds, ...(to !== undefined && { to }) })) as ClaimSinging;
      singing.from = (_pan, lowpass = one.lowpass, gain = one.gain) => void Object.assign(one, { lowpass, gain });
      return singing;
    },
  }, { clock: () => wall.now, chance: () => 0.5 });
  const put = (p: { x: number; z: number }): void => void Object.assign(g.ecs.c.transform.get(g.player.id)!.pos, { x: p.x, z: p.z });
  put(at);
  /** So many seconds go by; `stands`: the game's own clock does not. */
  const run = (seconds: number, stands = false): void => {
    for (let i = 0; i < Math.round(seconds * SIM.hz); i++) {
      wall.now += 1 / SIM.hz;
      if (!stands) {
        g.frame++;
        songSystem(g);
      }
      piping.hear();
    }
  };
  /** Until another is begun: the seconds that took, or null. */
  const next = (most: number): number | null => {
    const before = heard.length;
    for (let i = 0; i < most * SIM.hz; i++) {
      run(1 / SIM.hz);
      if (heard.length > before) return (i + 1) / SIM.hz;
    }
    return null;
  };
  return { g, heard, wall, piping, put, run, next };
}

/** He who sleeps there is awake, and has him. */
function wakes(g: Game, more: Partial<Fight> = {}): { fight: Fight; over(sleeps: boolean): void } {
  const e = g.ecs.spawn();
  const fight = { id: 'azathoth', engaged: true, phase: 0, frames: 0, arena: { x: COURT.x, z: COURT.z, radius: 44 }, ...more } as Fight;
  g.ecs.c.fight.set(e, fight);
  g.ecs.c.health.set(e, { hp: 1, max: 1 } as never);
  return {
    fight,
    over(sleeps) {
      g.ecs.c.fight.delete(e);
      if (sleeps) g.overworld!.slain.add('boss:azathoth');
    },
  };
}
const asleep = (g: Game): void => void g.overworld!.slain.add('boss:azathoth');

const NOTHING = { music: 0, wind: 0, far: 0 };
beforeEach(() => Object.assign(COURT_PIPES, { who: [], gives: { ...NOTHING } }));

describe('the flutes of the Court', () => {
  it('stand there, four of them, the tallest has the tune, with a light by its head, and no other land has any', () => {
    expect(COURT.flutes.map((f) => f.n)).toEqual([0, 1, 2, 3]);
    expect(FLUTE.tall).toBe(Math.max(...COURT.flutes.map((f) => f.tall)));
    for (const { n } of THREE) expect(COURT.flutes[n]?.n).toBe(n);
    const light = worldLayout().arenas.flatMap((a) => a.house?.props ?? []).find((p) => p.set?.plays?.part === 'light' && p.set.plays.n === PIPING.light)!;
    for (const l of worldLayout().arenas.flatMap((a) => a.house?.props ?? [])) if (l.set?.plays?.part === 'light') expect(metresTo(light, FLUTE), 'the light nearest to it').toBeLessThanOrEqual(metresTo(l, FLUTE));
    for (const r of REGIONS) if (r.id !== COURT_LAND) expect(fluteCourt(r.id), r.id).toBeNull();
    expect(fluteCourt('')).toBeNull(); // (the demo has no such land)
  });

  it('play the tune: the first couplet, once more, and the first line twice; every note within its recording', () => {
    const high = (notes: readonly SungNote[]): number[] => notes.map((n) => n.overtone);
    expect(ROUNDS.map((r) => high(r.notes))).toEqual([[...TUNE.first, ...TUNE.second], [...TUNE.first, ...TUNE.second], [...TUNE.first, ...TUNE.first]]);
    expect(high(NOTES_OF.court)).toEqual([...TUNE.first, ...TUNE.last]);
    for (const { piece, notes } of ROUNDS) {
      expect(notes[0]!.at, piece).toBeGreaterThan(0.2);
      expect(notes.at(-1)!.at + notes.at(-1)!.held, piece).toBeLessThan(CLAIM_PIECES[piece].lasts);
      expect(CLAIM_PIECES[piece].loops ?? false, piece).toBe(false); // (each comes to an end: nothing drones there)
    }
    for (const { notes } of THREE) for (let t = 0; t < CLAIM_PIECES.fluteThree.lasts; t += 2.5) { // (and a loop has nobody rest through its seam)
      expect(notes.some((n) => n.at <= t + 2.5 && n.at + n.held >= t)).toBe(true);
    }
  });

  it('are heard thin and dull at the last sign, nearer at the gate, and whole where he sleeps', () => {
    const at = (p: { x: number; z: number }): ReturnType<typeof pipedFrom> => pipedFrom(p, yawTo(p, FLUTE), FLUTE);
    const [sign, gate, middle] = [at(SIGN), at(COURT.gate), at(COURT)];
    expect([sign.gain, gate.gain, middle.gain].map((x) => +x.toFixed(2))).toEqual([0.59, 0.8, 1]); // (0.44, 0.66, 0.94 until it was recorded in the running game: half its notes were under the wind)
    expect(sign.lowpass).toBeCloseTo(PIPING.dull, 0);
    expect(gate.lowpass).toBeGreaterThan(3 * sign.lowpass);
    expect(middle.lowpass).toBeGreaterThan(0.9 * PIPING.top);
    const me = { x: FLUTE.x, z: FLUTE.z - 30 }; // it stands straight before him when he looks along +z
    expect(pipedFrom(me, 0, FLUTE).pan).toBeCloseTo(0, 5);
    expect(pipedFrom(me, Math.PI / 2, FLUTE).pan).toBeCloseTo(PIPING.aside, 5); // he has turned to +x: what was before him is on his right now
    expect(pipedFrom(me, Math.PI, FLUTE).lowpass).toBeCloseTo(PIPING.top * PIPING.behind, 0);
  });
});

describe('on the way to him', () => {
  it('one of them has the tune, some seconds after he has come there, and again and again, and never the same twice running', () => {
    const { heard, next, run } = there();
    expect(next(20)).toBeCloseTo(PIPING.comes, 1);
    for (let i = 0; i < 4; i++) next(120);
    expect(heard.map((h) => h.piece)).toEqual(['fluteA', 'fluteB', 'fluteC', 'fluteA', 'fluteB']);
    for (const h of heard) {
      expect(h.into, 'from its beginning').toBeLessThan(0.1);
      expect(h.gain).toBeCloseTo(0.59, 2);
    }
    const rests = heard.slice(1).map((h, i) => h.at - heard[i]!.at - CLAIM_PIECES[heard[i]!.piece].lasts);
    expect(rests[0]).toBeCloseTo(PIPING.rests[1], 0); // far off, and seldom
    for (let i = 1; i < rests.length; i++) expect(rests[i]!, 'whoever stays there hears it less').toBeGreaterThan(rests[i - 1]! + 3);
    run(0.1);
  });

  it('rests for a shorter time near by, and never for longer than it may', () => {
    expect(restAfter(1, 51, 0.5)).toBeCloseTo(PIPING.rests[0], 5);
    expect(restAfter(1, 300, 0.5)).toBeCloseTo(PIPING.rests[1], 5);
    expect(restAfter(40, 51, 0.5)).toBeCloseTo(PIPING.rests[0] * PIPING.most, 5);
    expect(restAfter(1, 51, 0)).toBeLessThan(restAfter(1, 51, 1));
  });

  it('begins as he comes to the board that says what it is, also when it had just been heard, and only that once', () => {
    const near = { x: COURT.gate.x, z: COURT.gate.z - PIPING.board + 5 };
    const { heard, next, run, put } = there();
    next(20);
    run(CLAIM_PIECES.fluteA.lasts + 3);
    expect(heard).toHaveLength(1);
    put(near);
    expect(next(5)).toBeLessThan(0.1);
    run(CLAIM_PIECES.fluteB.lasts + 1);
    put(SIGN);
    run(1);
    put(near);
    run(3);
    expect(heard).toHaveLength(2);
    const other = there(near); // whoever is set down there
    expect(other.next(5)).toBeCloseTo(PIPING.least, 1);
  });

  it('lulls the land before its first note: its music, its wind and what roars there give way, and come back', () => {
    const { g, next, run } = there();
    run(PIPING.comes - PIPING.lulls[0] - 0.1);
    expect(COURT_PIPES.gives).toEqual(NOTHING);
    next(3);
    for (const k of ['music', 'wind', 'far'] as const) expect(COURT_PIPES.gives[k], k).toBeCloseTo(PIPING.gives[k], 1);
    run(2);
    expect(COURT_PIPES.gives).toEqual(PIPING.gives);
    const quiet = createClaimQuiet(g);
    quiet.update(0);
    expect(CLAIM_QUIET.score).toBeCloseTo(1 - PIPING.gives.music, 5);
    expect(CLAIM_QUIET.wind).toBeCloseTo(1 - PIPING.gives.wind, 5);
    expect(CLAIM_QUIET.far).toBeCloseTo(1 - PIPING.gives.far, 5);
    expect([CLAIM_QUIET.calls, CLAIM_QUIET.insects], 'and nothing else of it').toEqual([1, 1]);
    run(CLAIM_PIECES.fluteA.lasts + 3);
    expect(COURT_PIPES.gives).toEqual(NOTHING);
    quiet.update(0);
    expect(CLAIM_QUIET.wind).toBe(1);
  });

  it('is under what somebody says, and begins nothing meanwhile', () => {
    const { g, heard, next, run } = there();
    next(20);
    run(1);
    const loud = heard[0]!.gain;
    g.player.listening = g.player.id;
    run(1);
    expect(heard[0]!.gain).toBeCloseTo(loud * PIPING.talk, 5);
    run(CLAIM_PIECES.fluteA.lasts + 2 * PIPING.rests[1]);
    expect(heard).toHaveLength(1);
    g.player.listening = null;
    expect(next(1)).toBeLessThan(0.1);
  });

  it('holds its breath while the game stands, and goes on from there', () => {
    const { heard, next, run, wall } = there();
    next(20);
    run(6);
    run(30, true);
    expect(heard[0]!.gone!.in).toBe(PIPING.stands);
    expect(heard[0]!.gone!.at - heard[0]!.at).toBeLessThan(6 + 3 * PIPING.stands);
    expect(heard).toHaveLength(1);
    run(0.1);
    expect(heard).toHaveLength(2);
    expect(heard[1]!.piece).toBe('fluteA');
    expect(heard[1]!.into).toBeCloseTo(6, 1);
    expect(wall.now - heard[1]!.at).toBeLessThan(0.2);
  });

  it('is let go when he leaves that land, and begins anew when he comes again; no other land has any of it', () => {
    const { g, heard, next, run } = there();
    next(20);
    run(2);
    g.overworld!.region = 'arkham';
    run(60);
    expect(heard[0]!.gone!.in).toBe(PIPING.lets);
    expect(heard).toHaveLength(1);
    expect([COURT_PIPES.who, COURT_PIPES.gives]).toEqual([[], NOTHING]);
    g.overworld!.region = COURT_LAND;
    expect(next(20)).toBeCloseTo(PIPING.comes, 1);
    expect(heard[1]!.piece).toBe('fluteA');
  });

  it('breaks off where another horror of that land has him', () => {
    const { g, heard, next, run } = there();
    next(20);
    const other = wakes(g, { id: 'nyarlathotep', arena: { x: 8052, z: 3914, radius: 30 } as Fight['arena'] });
    run(90);
    expect(heard).toHaveLength(1);
    expect(heard[0]!.gone!.in).toBe(PIPING.lets);
    other.over(false);
    expect(next(120)).not.toBeNull();
  });
});

describe('in his fight', () => {
  const inTheFight = () => {
    const s = there(COURT);
    s.next(20);
    s.run(1);
    return { ...s, ...wakes(s.g) };
  };

  it('three of them play that do not agree, and the one leaves off; before everything as he stirs, and then under it', () => {
    const { heard, run } = inTheFight();
    run(2);
    expect(heard.map((h) => h.piece)).toEqual(['fluteA', 'fluteThree']);
    expect(heard[0]!.gone!.in).toBe(PIPING.lets);
    expect(heard[1]!.gain).toBeCloseTo(FLUTES.out, 5);
    run(FLUTES.lasts);
    expect(heard[1]!.gain).toBeCloseTo(FLUTES.under, 5);
    run(200);
    expect(heard).toHaveLength(2);
    expect(COURT_PIPES.gives, 'his own music is in the same key').toEqual(NOTHING);
    expect(COURT_PIPES.who.map((p) => p.n).sort()).toEqual([0, 1, 3]);
  });

  it('come forward with each change of his, and do not play while he has stopped the dance', () => {
    const { heard, run, fight } = inTheFight();
    run(10);
    const act = (seconds: number): void => {
      fight.frames = 1000 + Math.round(seconds * SIM.hz);
      run(1 / SIM.hz);
    };
    Object.assign(fight, { phase: 1, phasedAt: 1000 });
    act(1);
    run(2);
    expect(heard[1]!.gain).toBeCloseTo(FLUTES.out, 5);
    Object.assign(fight, { phase: COURT_STOPS.phase });
    act((COURT_STOPS.from + COURT_STOPS.to) / 2);
    expect(heard[1]!.gain).toBe(0);
    expect(COURT_PIPES.who, 'and nobody is seen to').toEqual([]);
    act(COURT_STOPS.to + 1);
    run(2);
    expect(heard[1]!.gain).toBeCloseTo(FLUTES.out, 5);
    act(60);
    run(2);
    expect(heard[1]!.gain).toBeCloseTo(FLUTES.end, 5);
    expect(fluteShare(60, -1, false)).toBe(FLUTES.under);
  });

  it('run down when he sleeps, like something that was wound up; and where he does not, they are let go', () => {
    const won = inTheFight();
    won.run(5);
    won.over(true);
    won.run(0.1);
    expect(won.heard[1]!.gone).toMatchObject({ in: FLUTES.falls, to: FLUTES.to });
    expect(COURT_PIPES.who).toEqual([]);
    const lost = inTheFight();
    lost.run(5);
    lost.over(false);
    lost.run(0.1);
    expect(lost.heard[1]!.gone).toMatchObject({ in: PIPING.lets });
    expect(lost.heard[1]!.gone!.to).toBeUndefined();
  });
});

describe('when he sleeps', () => {
  it('it is still, and then one of them has the last couplet, once, and after it nothing pipes there any more', () => {
    const { g, heard, run } = there(COURT);
    const [began, through] = [record(g, 'Sung'), record(g, 'SungThrough')];
    asleep(g);
    expect(wantsLast(g)).toBe(true);
    run(SUNG_WHEN.still - 1);
    expect(began).toHaveLength(0);
    expect(songNears(g), 'nothing draws in about him there').toBe(-1);
    expect(COURT_PIPES.gives, "the land's music waits for it, and it is still").toEqual(PIPING.waits);
    run(2);
    expect(began).toMatchObject([{ what: 'court', n: 5, lines: ['Only when my round is o’er', 'Shall the past disturb thy door.'] }]);
    expect(COURT_PIPES.who).toMatchObject([{ n: PIPING.piper, notes: NOTES_OF.court }]);
    run(CLAIM_AGAIN.court.seconds);
    expect(through).toMatchObject([{ what: 'court', n: 5, by: null }]);
    expect(g.overworld!.told.has(sungKey(5))).toBe(true);
    expect([wantsLast(g), nextSong(g)]).toEqual([false, null]);
    run(300);
    expect(began).toHaveLength(1);
    expect(heard, 'and none of the rounds either').toEqual([]);
    expect([COURT_PIPES.who, COURT_PIPES.gives]).toEqual([[], NOTHING]);
  });

  it('comes as well to whoever had him sleep long ago, and is heard in no other land', () => {
    const { g, run } = there(SIGN);
    asleep(g);
    g.overworld!.region = 'dreamlands';
    run(60);
    expect(g.overworld!.singing).toBeUndefined();
    expect(nextSong(g)).not.toMatchObject({ what: 'court' });
    g.overworld!.region = COURT_LAND;
    run(SUNG_WHEN.still + 1);
    expect(g.overworld!.singing).toMatchObject({ what: 'court' });
  });

  it('is had another time where it was broken off, unless its last word was out', () => {
    const { g, run } = there(COURT);
    asleep(g);
    run(SUNG_WHEN.still + 6);
    expect(g.overworld!.singing).toMatchObject({ what: 'court' });
    const other = wakes(g, { id: 'nyarlathotep' });
    run(1);
    expect(g.overworld!.singing).toBeUndefined();
    expect(g.overworld!.told.has(sungKey(5))).toBe(false);
    other.over(false);
    run(SUNG_WHEN.still + lastWordOf('court') + 1);
    wakes(g, { id: 'nyarlathotep' });
    run(CLAIM_AGAIN.court.seconds);
    expect(g.overworld!.told.has(sungKey(5))).toBe(true);
  });

  it('nobody makes a noise over it', () => {
    const { g, run } = there(COURT);
    asleep(g);
    run(SUNG_WHEN.still + 2);
    expect(hushSong(g, 'peaslee')).toBe(false);
    run(CLAIM_AGAIN.court.seconds);
    expect([g.overworld!.told.has(sungKey(5)), g.overworld!.told.has(drownedKey(5, 'peaslee'))]).toEqual([true, false]);
  });

  it('says nothing to whoever never heard the others: it stays still', () => {
    const { g, heard, run } = there(COURT, false);
    asleep(g);
    run(120);
    expect([g.overworld!.singing, heard.length, COURT_PIPES.gives]).toEqual([undefined, 0, NOTHING]);
  });
});

describe('a flute that is heard is seen', () => {
  const of = (n: number, t: number): ReturnType<typeof blown> => blown(n, [{ n: PIPING.piper, notes: NOTES_OF.court, t, much: 1 }]);

  it('to bend into every note, and to stand as it stood when none is blown', () => {
    for (const { at, held } of NOTES_OF.court) expect(of(PIPING.piper, at + Math.min(0.25, held / 2)).hard).toBeGreaterThan(0.6);
    expect(of(PIPING.piper, CLAIM_AGAIN.court.seconds + 1).hard).toBe(0);
    expect(of(0, NOTES_OF.court[3]!.at + 0.2).hard, 'another').toBe(0);
    for (let t = 0; t < CLAIM_AGAIN.court.seconds; t += 1 / 60) expect(Math.abs(of(PIPING.piper, t + 1 / 60).hard - of(PIPING.piper, t).hard), `no jerk at ${t.toFixed(2)}`).toBeLessThan(0.16);
  });

  it('with the light by its head, which is out like the others when he sleeps', () => {
    const beat = { swing: 0, phase: 0, acting: -1, over: 40, moves: [] };
    const lit = (n: number, t: number): number => courtPose('light', n, { ...beat, pipes: [{ n: PIPING.piper, notes: NOTES_OF.court, t, much: 1 }] }).lit;
    const note = NOTES_OF.court[2]!.at + 0.25;
    expect(courtPose('light', PIPING.light, beat).lit).toBe(0);
    expect(lit(PIPING.light, note)).toBeGreaterThan(0.4);
    expect(lit(PIPING.light + 1, note)).toBe(0);
  });
});
