import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ANY_NIGHT, QUIET_OVER, QUIET_PARTS, type Quiet } from '../src/data/claimHush';
import { ANSWERS, CLAIM_AGAIN, claimRestAt, GOES_IN, SUNG_AFTER } from '../src/data/claimNights';
import { CLAIM } from '../src/data/claimScene';
import type { ClaimPiece } from '../src/data/claimSound';
import { stepSungKey } from '../src/data/outsideKeys';
import { CLOCK } from '../src/data/tuning';
import type { ClaimHeard, ClaimSinging } from '../src/render/audio/claimVoice';
import { CLAIM_NOW } from '../src/render/claimLook';
import { createClaimNight } from '../src/render/claimNight';
import { CLAIM_QUIET, CLAIM_STILL, createClaimQuiet } from '../src/render/claimQuiet';
import { createClaimSky } from '../src/render/claimSky';
import { createClaimSongs, heardFrom, SONG_HEARD } from '../src/render/claimSongs';
import { lastWordOf, nextSong, singNow, songNears, songSystem, SUNG_WHEN, type Singing } from '../src/systems/claimSung';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import { claim, outsideStage } from '../src/systems/outsideness';
import { createOverworld } from '../src/systems/overworld';
import { SEAL_REGIONS } from '../src/systems/sealCount';

/**
 * How the songs of the later nights are heard and seen (2027-01-02; docs/OUTSIDENESS.md 4.4, 4.6): from where, from when on, what ends one; the silence about it; and the thing in the sky
 * that comes near for it, is driven off, and answers. When there is one is the rules' (tests/claimSong.test.ts).
 */

/** What became of one that was begun. */
interface Heard { piece: ClaimPiece; how: ClaimHeard; from: { pan: number; lowpass?: number }[]; gone: number | null; into: number }

/** Somebody who has seen that night, under an open sky, and whoever listens and looks on his behalf; the wall's clock and the song's own are moved by hand. */
function stage() {
  const g = createGame({ bare: true, luck: false, seed: 5 } as Parameters<typeof createGame>[0]);
  g.overworld = createOverworld('arkham');
  g.overworld.region = 'arkham';
  for (const e of [...g.ecs.c.dread.keys()]) g.ecs.despawn(e);
  claim(g);
  g.overworld.told.add(stepSungKey(1));
  g.camera.yaw = CLAIM.bearing;
  const heard: Heard[] = [];
  const ready: ClaimPiece[] = [];
  const seen: [what: string, ...rest: (string | number)[]][] = [];
  const wall = { now: 100 };
  const songs = createClaimSongs(g, {
    clock: () => wall.now,
    voice: {
      ready: (piece) => void ready.push(piece),
      sing: (piece, how = {}) => {
        const one: Heard = { piece, how, from: [], gone: null, into: how.since?.() ?? 0 };
        heard.push(one);
        const singing = ((seconds = 0) => void (one.gone ??= seconds)) as ClaimSinging;
        singing.from = (pan, lowpass) => void one.from.push({ pan, ...(lowpass !== undefined && { lowpass }) });
        return singing;
      },
    },
    night: {
      comes: (time, what) => (seen.push(['comes', time, what]), true),
      goes: (time) => void seen.push(['goes', time]),
      answers: (time) => void seen.push(['answers', time]),
    },
  });
  /** One begins (or none is there any more), at its second `t`. */
  const sings = (song: Partial<Singing> | null): void => {
    if (song) g.overworld!.singing = { what: 'seal', n: 1, t: 0, drowned: null, ...song } as Singing;
    else delete g.overworld!.singing;
  };
  /** A frame, so many seconds after the last: the song has gone on by as much, unless the game stood. */
  const frame = (by = 1 / 60, stood = false): void => {
    wall.now += by;
    const now = g.overworld!.singing;
    if (now && !stood) now.t += by;
    songs.hear();
    if (!stood) songs.update(wall.now);
  };
  return { g, heard, ready, seen, songs, wall, sings, frame };
}

describe('a song of the later nights, as it is heard', () => {
  it('begins two seconds after the crickets have stopped, and not before', () => {
    const s = stage();
    s.sings({ what: 'step', n: 3 });
    for (let t = 0; t < SUNG_AFTER - 0.05; t += 1 / 60) s.frame();
    expect(s.heard).toHaveLength(0);
    for (let i = 0; i < 12; i++) s.frame();
    expect(s.heard.map((h) => h.piece)).toEqual(['step3']);
    expect(s.heard[0]!.into).toBeCloseTo(0, 1); // (from its first note)
    expect(s.heard[0]!.gone).toBeNull();
  });

  it('comes from where the point stands, to whichever side of him that is, and duller the farther he has his back to it', () => {
    const point = [Math.sin(CLAIM.bearing), Math.cos(CLAIM.bearing)] as const;
    for (let turn = -3; turn <= 3; turn += 0.25) {
      const yaw = CLAIM.bearing + turn;
      const right = [-Math.cos(yaw), Math.sin(yaw)] as const; // (CLAUDE.md: yaw 0 faces +z, right = (−cos, sin))
      expect(heardFrom(yaw).pan, `${turn}`).toBeCloseTo(SONG_HEARD.aside * (point[0] * right[0] + point[1] * right[1]), 6);
    }
    expect(heardFrom(CLAIM.bearing).lowpass).toBe(SONG_HEARD.before);
    expect(heardFrom(CLAIM.bearing + Math.PI).lowpass).toBeCloseTo(SONG_HEARD.behind, 3);
    const s = stage();
    s.g.camera.yaw = CLAIM.bearing + 1;
    s.sings({ t: SUNG_AFTER });
    s.frame();
    expect(s.heard[0]!.how).toMatchObject(heardFrom(CLAIM.bearing + 1));
    s.g.camera.yaw = CLAIM.bearing - 2; // (he has turned)
    s.frame();
    expect(s.heard[0]!.from.at(-1)).toEqual(heardFrom(CLAIM.bearing - 2));
  });

  it('goes under somebody’s noise, and never comes back out of it', () => {
    const s = stage();
    s.sings({ t: SUNG_AFTER });
    s.frame();
    s.g.overworld!.singing!.drowned = 'kitten';
    for (let i = 0; i < 90; i++) s.frame();
    expect(s.heard).toHaveLength(1);
    expect(s.heard[0]!.gone).toBe(SONG_HEARD.drowned);
  });

  it('sung to its end, there is one cricket after it, a moment later; driven off, there is none (2027-01-02)', () => {
    const s = stage();
    s.sings({ t: SUNG_AFTER });
    s.frame();
    s.g.overworld!.singing!.t = CLAIM_AGAIN.seal.seconds;
    s.frame();
    s.sings(null);
    for (let t = 0; t < SONG_HEARD.cricket - 0.05; t += 1 / 60) s.frame();
    expect(s.heard.map((h) => h.piece)).toEqual(['couplet1']);
    for (let i = 0; i < 120; i++) s.frame();
    expect(s.heard.map((h) => h.piece)).toEqual(['couplet1', 'cricket']);
    const cut = stage();
    cut.sings({ t: SUNG_AFTER });
    cut.frame();
    cut.g.overworld!.singing!.drowned = 'kitten';
    cut.frame();
    cut.sings(null);
    for (let i = 0; i < 120; i++) cut.frame();
    expect(cut.heard.map((h) => h.piece)).toEqual(['couplet1']);
  });

  it('stops short when a fight or a door has him', () => {
    const s = stage();
    s.sings({ t: SUNG_AFTER });
    s.frame();
    s.sings(null);
    s.frame();
    expect(s.heard[0]!.gone).toBe(SONG_HEARD.broken);
  });

  it('holds its breath while the game is paused, and goes on from where it was', () => {
    const s = stage();
    s.sings({ t: SUNG_AFTER + 4 });
    s.frame();
    for (let i = 0; i < 30; i++) s.frame(1 / 60, true);
    expect(s.heard[0]!.gone).toBe(SONG_HEARD.stands);
    expect(s.heard).toHaveLength(1); // (silent as long as it stands)
    s.frame();
    expect(s.heard).toHaveLength(2);
    expect(s.heard[1]!.into).toBeCloseTo(4 + 2 / 60, 3);
    for (let i = 0; i < 30; i++) s.frame();
    expect(s.heard).toHaveLength(2);
    expect(s.heard[1]!.gone).toBeNull();
  });

  it('is fetched before it begins: whichever is next, and each of them once', () => {
    const s = stage();
    for (let i = 0; i < 200; i++) s.frame();
    expect(s.ready).toEqual([]); // no seal is broken, and he is no nearer to the tall man
    s.g.overworld!.slain.add(`boss:${SEAL_REGIONS.find((r) => r.id === 'arkham')!.bosses[0]}`);
    s.g.frame += SUNG_WHEN.apart * 60 * 4;
    const next = nextSong(s.g);
    if (next) for (let i = 0; i < 200; i++) s.frame();
    expect(next).not.toBeNull();
    expect(s.ready).toEqual(['couplet1']);
  });
});

describe('a song of the later nights, as it is seen', () => {
  it('comes near with the first second of it, goes at once when it is driven off, and by itself when it was sung through', () => {
    const through = stage();
    through.sings({ t: 0 });
    through.frame(1);
    expect(through.seen).toEqual([['comes', through.wall.now - 1, 'seal']]); // (a second in: it began a second ago)
    through.g.overworld!.singing!.t = lastWordOf('seal') + 0.1;
    through.frame();
    through.sings(null);
    through.frame();
    expect(through.seen).toHaveLength(1);

    const drowned = stage();
    drowned.sings({ what: 'step', t: 3 });
    drowned.frame();
    drowned.g.overworld!.singing!.drowned = 'hymn';
    for (let i = 0; i < 5; i++) drowned.frame();
    drowned.sings(null);
    drowned.frame();
    expect(drowned.seen.map((e) => e[0])).toEqual(['comes', 'goes']);

    const broken = stage();
    broken.sings({ t: 3 });
    broken.frame();
    broken.sings(null);
    broken.frame();
    expect(broken.seen.map((e) => e[0])).toEqual(['comes', 'goes']);
  });

  it('whoever looks up at it is answered, once: by the first note of its night, and by a little more of it', () => {
    const s = stage();
    s.g.events.emit('SkyAnswered', {});
    s.frame();
    s.frame();
    expect(s.heard.map((h) => h.piece)).toEqual(['answer']);
    expect(s.seen.map((e) => e[0])).toEqual(['answers']);
  });
});

/** The seconds at which the night stands at a phase (systems/clock.ts). */
const at = (phase: number): number => (phase - CLOCK.start + 1) * CLOCK.night;

describe('the thing in the sky at its song', () => {
  afterEach(() => { CLAIM_NOW.state = null; });
  const sky = () => {
    const { g } = stage();
    const night = createClaimNight(g, createClaimSky());
    const rest = claimRestAt(0.8, outsideStage(g))!.near;
    const near = (seconds: number): number => { night.update(at(0.8) + seconds, false, false, false); return CLAIM_NOW.state!.near; };
    return { night, near, rest };
  };
  /** How far off it is: what one sees it come and go by. */
  const off = (near: number): number => Math.log(1 - near);

  it('driven off, it is as far away as on any other night within 1.6 s, without a leap, and stays there', () => {
    const { night, near, rest } = sky();
    night.comes(at(0.8), 'seal');
    const stood = near(5);
    expect(stood).toBeGreaterThan(rest);
    let was = stood;
    night.goes(at(0.8) + 5);
    let most = 0;
    for (let t = 5; t < 5 + GOES_IN; t += 1 / 60) {
      const now = near(t);
      most = Math.max(most, Math.abs(off(now) - off(was)));
      was = now;
    }
    expect(most).toBeLessThan((2 * Math.abs(off(rest) - off(stood))) / (GOES_IN * 60)); // (at no frame more than twice its even pace)
    for (const t of [GOES_IN + 0.05, 4, CLAIM_AGAIN.seal.seconds]) expect(near(5 + t), `${t}`).toBeCloseTo(rest, 6);
  });

  it('looked up at, it opens by a third and is as it was when its note is out', () => {
    const { night, near, rest } = sky();
    night.answers(at(0.8));
    const course = Array.from({ length: Math.round(ANSWERS * 30) }, (_, i) => near(i / 30));
    expect(course[0]).toBeCloseTo(rest, 3);
    expect(Math.max(...course)).toBeGreaterThan(rest);
    expect((1 - rest) / (1 - Math.max(...course))).toBeCloseTo(1.35, 1); // (as much larger)
    expect(near(ANSWERS + 0.1)).toBeCloseTo(rest, 6);
    for (let i = 1; i < course.length; i++) expect(Math.abs(off(course[i]!) - off(course[i - 1]!))).toBeLessThan(0.02);
  });
});

describe('the silence about a song', () => {
  beforeEach(() => void Object.assign(CLAIM_QUIET, ANY_NIGHT));
  afterEach(() => void Object.assign(CLAIM_QUIET, ANY_NIGHT));
  /** Every part of it frame by frame while `course` runs, which says at each second what the game has. */
  const listen = (g: Game, seconds: number, at: (t: number) => void): Quiet[] => {
    const quiet = createClaimQuiet(g);
    return Array.from({ length: Math.round(seconds * 60) }, (_, i) => {
      at(i / 60);
      quiet.update(1000 + i / 60);
      return { ...CLAIM_QUIET };
    });
  };
  const leaps = (all: readonly Quiet[], parts: readonly (keyof Quiet)[], most: number): void => {
    for (const k of parts) for (let i = 1; i < all.length; i++) expect(Math.abs(all[i]![k] - all[i - 1]![k]), `${k} at ${(i / 60).toFixed(2)} s`).toBeLessThan(most);
  };

  it('falls with the crickets, is whole when the first note comes, and everything is back half a minute after the last', () => {
    const { g, sings } = stage();
    const long = CLAIM_AGAIN.seal.seconds;
    const all = listen(g, long + QUIET_OVER.sung + 1, (t) => (t === 0 ? sings({ t: 0 }) : t < long ? void (g.overworld!.singing!.t = t) : sings(null)));
    const then = (t: number): Quiet => all[Math.round(t * 60)]!;
    expect(then(0.2).insects).toBe(0);
    expect(then(0.2).wind).toBe(1); // (the crickets first: it is they who have noticed)
    expect(then(SUNG_AFTER + 0.4)).toMatchObject({ insects: 0, calls: 0, score: 0 });
    expect(then(SUNG_AFTER + 0.4).wind).toBeLessThan(0.4);
    expect(then(long + 2)).toMatchObject({ insects: 0, near: 0 }); // (there is one, and the others wait: SONG_HEARD.cricket)
    expect(then(long + 7).near).toBeGreaterThan(0.6); // (and then they are close by still)
    expect(all.at(-1)).toEqual(ANY_NIGHT);
    leaps(all, ['wind', 'far', 'lamp', 'score'], 0.05);
  });

  it('breaks off with the song when somebody makes a noise against it, and is over sooner', () => {
    const { g, sings } = stage();
    const all = listen(g, 5 + QUIET_OVER.cut + 1, (t) => {
      if (t === 0) sings({ t: 0 });
      else if (g.overworld!.singing) g.overworld!.singing.t = t;
      if (t >= 5 && g.overworld!.singing) g.overworld!.singing.drowned = 'prayer';
    });
    expect(all[Math.round(5 * 60) - 1]!.insects).toBe(0);
    expect(all[Math.round(7 * 60)]!.insects).toBe(1);
    expect(all.at(-1)).toEqual(ANY_NIGHT);
    leaps(all, ['wind', 'far', 'lamp', 'score'], 0.05);
  });

  it('is heard to come: the crickets draw in about him and the wind lets up, until at the first second of the song there are none at all (2027-01-02)', () => {
    const { g } = stage();
    expect(singNow(g, 1, true)).toBe(true);
    const near: number[] = [];
    const still: boolean[] = [];
    const all = listen(g, SUNG_WHEN.comes + 2, () => {
      g.frame++;
      songSystem(g);
      near.push(songNears(g));
      still.push(CLAIM_STILL.on);
    });
    const begins = near.lastIndexOf(Math.max(...near)) + 1;
    expect(begins / 60).toBeGreaterThan(SUNG_WHEN.comes - 1);
    expect(begins / 60).toBeLessThan(SUNG_WHEN.comes + 0.6);
    for (let i = 1; i < begins; i++) expect(near[i]! - near[i - 1]!, `${i}`).toBeCloseTo(1 / 60, 3); // (second by second, between two looks as well)
    const before = all[begins - 1]!;
    expect(before.near).toBeGreaterThan(0.9);
    expect(before).toMatchObject({ insects: 1, calls: 0, score: 0, lamp: 1 });
    expect(before.wind).toBeCloseTo(0.5, 1);
    for (let i = 1; i < begins; i++) expect(all[i]!.near).toBeGreaterThanOrEqual(all[i - 1]!.near);
    expect(all[begins + 6]).toMatchObject({ insects: 0, near: 0 }); // (a tenth of a second)
    expect(all[begins + 6]!.wind).toBeCloseTo(before.wind, 1); // (it does not come back for having been less than a song leaves of it)
    leaps(all, ['wind', 'far', 'lamp', 'score'], 0.05);
    leaps(all.slice(0, begins), ['near'], 0.05);
    expect([still[begins - 2], still[begins + 2]]).toEqual([false, true]); // (whatever lives there stops with them, and not before)
  });

  it('goes back as it came when a door has him before it is there', () => {
    const { g } = stage();
    singNow(g, 1, true);
    const all = listen(g, 6 + QUIET_OVER.lets + 1, (t) => {
      if (t > 6) g.overworld!.region = 'dreamlands';
      g.frame++;
      songSystem(g);
    });
    expect(all[6 * 60]!.near).toBeGreaterThan(0.8);
    expect(all.at(-1)).toEqual(ANY_NIGHT);
    expect(g.overworld!.singing).toBeUndefined();
    leaps(all, QUIET_PARTS.filter((k) => k !== 'calls'), 0.05);
  });

  it('is never less deep than it was before: a second song begins where the first has left the night', () => {
    const { g, sings } = stage();
    const through = CLAIM_AGAIN.step.seconds;
    const all = listen(g, through + 6, (t) => {
      if (t === 0) sings({ what: 'step', t: 0 });
      else if (t < through) g.overworld!.singing!.t = t;
      else if (t < through + 2) sings(null);
      else if (!g.overworld!.singing) sings({ t: 0 }); // (another, two seconds after it: the crickets are not back yet)
      else g.overworld!.singing.t += 1 / 60;
    });
    const second = Math.round((through + 2) * 60);
    for (const k of QUIET_PARTS) for (let i = second; i < all.length; i++) expect(all[i]![k], `${k} at ${(i / 60).toFixed(2)} s`).toBeLessThanOrEqual(all[second - 1]![k] + 1e-9);
  });
});
