import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { emptyInput } from '../src/core/input';
import type { ClaimNow } from '../src/data/claimCourse';
import { CLAIM_BLEND, CLAIM_GRASS, CLAIM_ROUND } from '../src/data/claimLens';
import { claimLeftAt, claimRestAt } from '../src/data/claimNights';
import { CLAIM } from '../src/data/claimScene';
import type { ClaimPiece } from '../src/data/claimSound';
import { BREATH, STOPS } from '../src/data/claimSong';
import { CLAIM_AWAY } from '../src/data/claimWhen';
import { CLAIM as SEEN, LOOKED_AWAY } from '../src/data/outsideKeys';
import { RENDER, SIM } from '../src/data/tuning';
import { createCinema } from '../src/render/cinema';
import { leansFor, type Eye } from '../src/render/claimEye';
import { ringOf } from '../src/render/claimRing';
import { createClaimScene, type ClaimParts } from '../src/render/claimScene';
import { placeCamera } from '../src/render/followCamera';
import { claimHand, claimNow, claimSystem } from '../src/systems/claim';
import { NIGHT, phaseOf } from '../src/systems/clock';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import type { CinemaUi } from '../src/ui/cinemaUi';
import { outside } from './claimKit';

/**
 * How the thing in the night sky is played (2027-01-02; docs/OUTSIDENESS.md 4.3; render/claimScene.ts): the whole scene from its first picture to the follow camera's again, by the real rules
 * and the real player of scenes, and what its lens, its sky, its voices, its words, its light and its ring do in every one of its pictures. That nothing in it is ever cut to where it can be
 * seen is the author's wish: "integrated in the sky extremely well ... smooth transitions and animations". When it comes is tests/claim.test.ts', what the sky looks like claimSky.test.ts'.
 */

/** One drawn picture of it. */
interface Shown {
  t: number; // the scene's second; -1 once it is over
  pos: Vector3;
  turn: Quaternion;
  fov: number;
  sky: ClaimNow | null | undefined;
  asks: [held: number, shown: number];
  lit: boolean;
  ring: number;
  dark: boolean; // the picture is black
  heard: number | null; // the second the voices were told
  beats: number; // his heart, as the hands have it
}
/** ...and the whole of it: `said` is what was asked of the voices and of the nights after, in turn (`at` with its seconds). */
interface Played { g: Game; shown: Shown[]; said: { what: 'fetch' | 'at' | 'away' | 'forget' | 'begun' | 'ready' | 'sing'; t?: number; piece?: ClaimPiece }[] }

const FRAME = 1 / 30; // (two steps to a picture, as on a slow machine: whatever jumps does so the more)

/** Plays it in `g` from where he stands. `away`: the second from which he holds the key to look away; `pausedAt`: a second at which a menu lies over it for a while. */
function play(g: Game, o: { away?: number; still?: boolean; pausedAt?: number } = {}): Played {
  vi.stubGlobal('addEventListener', vi.fn());
  vi.stubGlobal('document', { addEventListener: vi.fn(), pointerLockElement: null });
  const ui = { bars: vi.fn(), open: vi.fn(), rest: vi.fn(), leave: vi.fn(), fade: vi.fn(), caption: vi.fn(), title: vi.fn(), hint: vi.fn(), clear: vi.fn(), wipe: vi.fn() };
  const cinema = createCinema(g, ui as CinemaUi, { stinger: vi.fn(), sample: vi.fn() } as never, { spawn: vi.fn() } as never, { enabled: () => true });
  const said: Played['said'] = []; // (kept by hand: what a mock was called with is forgotten between two tests)
  const voice = { fetch: () => void said.push({ what: 'fetch' }), at: (t: number) => void said.push({ what: 'at', t }), away: () => void said.push({ what: 'away' }), forget: () => void said.push({ what: 'forget' }), ready: (piece: ClaimPiece) => void said.push({ what: 'ready', piece }), sing: (piece: ClaimPiece) => void said.push({ what: 'sing', piece, t: cinema.time }) };
  const lights = { add: vi.fn(), remove: vi.fn() };
  const sky = { update: vi.fn(), keeps: vi.fn() };
  const night = {
    begun: () => void said.push({ what: 'begun' }),
    rest: (time: number, still: boolean) => claimRestAt(phaseOf(time), 0, true, still ? time * CLAIM.still : time),
  };
  const scene = createClaimScene(g, { cinema, ui: ui as CinemaUi, sky: sky as never, night, voice: voice as never, lights: lights as never, warm: vi.fn(), calm: () => !!o.still } satisfies ClaimParts);
  const camera = new PerspectiveCamera(RENDER.fovDeg, 16 / 9, RENDER.near, RENDER.far);
  const shown: Shown[] = [];
  let lit = false;
  let veil = { dark: 0, to: 0, over: 0 }; // (the page's fades, as they run)
  lights.add.mockImplementation(() => void (lit = true));
  lights.remove.mockImplementation(() => void (lit = false));
  ui.fade.mockImplementation((tint: string, over: number) => void (veil = { dark: over ? veil.dark : +(tint !== 'clear'), to: +(tint !== 'clear'), over }));
  expect(claimNow(g)).toBe(true);
  let after = 0;
  for (let i = 0; i < 140 / FRAME && after < 1.5; i++) {
    for (let k = 0; k < FRAME * SIM.hz - 0.5; k++) { // (the rules' own part of a step: the rest of the game stands still about him)
      if (!cinema.step(1 / SIM.hz)) continue;
      g.frame++;
      NIGHT.hurried = g.overworld!.hurried ?? 0;
      claimHand(g, { ...emptyInput(), held: { ...emptyInput().held, interact: cinema.sceneId === 'claim' && o.away !== undefined && cinema.time >= o.away } });
      claimSystem(g);
    }
    const time = g.frame / SIM.hz;
    placeCamera(camera, g, 1);
    camera.fov = RENDER.fovDeg;
    scene.hear();
    cinema.update(camera, 1);
    scene.update(time);
    camera.fov = cinema.lensFov(RENDER.fovDeg);
    veil.dark += Math.sign(veil.to - veil.dark) * Math.min(Math.abs(veil.to - veil.dark), veil.over ? FRAME / veil.over : 1);
    if (!scene.plays && !shown.length) continue; // (the silence before it)
    if (!scene.plays) after += FRAME;
    const [, held = 0, plain = 0] = ui.leave.mock.lastCall ?? [];
    shown.push({
      t: scene.plays ? cinema.time : -1, pos: camera.position.clone(), turn: camera.quaternion.clone(), fov: camera.fov, sky: scene.plays ? sky.update.mock.lastCall?.[0] : undefined,
      asks: [held, plain], lit, ring: scene.ring?.share ?? 0, dark: veil.dark > 0.995, heard: said.filter((x) => x.what === 'at').at(-1)?.t ?? null, beats: scene.beats,
    });
    if (o.pausedAt !== undefined && cinema.time >= o.pausedAt) {
      for (let n = 0; n < 20; n++) scene.hear(); // (nothing else of it goes on)
      o.pausedAt = undefined;
    }
  }
  return { g, shown, said };
}

/** How far the lens goes from one picture to the next where that can be seen: metres, degrees and degrees of its width. */
const steps = (shown: readonly Shown[]) => shown.slice(1).map((b, i) => {
  const a = shown[i]!;
  return { t: b.t, from: a.t, dark: a.dark && b.dark, moved: a.pos.distanceTo(b.pos), turned: (a.turn.angleTo(b.turn) * 180) / Math.PI, widened: Math.abs(a.fov - b.fov) };
});
const during = (p: Played): Shown[] => p.shown.filter((s) => s.t >= 0);
const times = (p: Played, what: Played['said'][number]['what']): number => p.said.filter((x) => x.what === what).length;
const heard = (p: Played): number[] => p.said.flatMap((x) => (x.what === 'at' ? [x.t!] : []));
/** The most the lens goes in a thirtieth of a second while it leans round him (4.8 m in one, at its quickest), and by how much that may change from one to the next. */
const [PACE, JERK] = [0.2, 0.012];

afterEach(() => void vi.unstubAllGlobals());

describe('the scene of the thing in the night sky, for whoever stays', () => {
  let whole: Played;
  beforeAll(() => {
    whole = play(outside(), { pausedAt: 30 });
  }, 120_000);

  it('lasts as long as it is written to, and then the follow camera has him again', () => {
    const last = during(whole).at(-1)!;
    expect(last.t).toBeGreaterThan(CLAIM.seconds - 0.2);
    expect(whole.g.cutscene).toBe(false);
    expect(whole.g.overworld!.claiming).toBeUndefined();
    expect(whole.g.overworld!.told.has(SEEN)).toBe(true);
    expect(whole.g.overworld!.told.has(LOOKED_AWAY)).toBe(false);
    expect(times(whole, 'begun')).toBe(1);
  });

  it('begins at the follow camera and gives the picture back to it, and its lens never jumps where that can be seen', () => {
    const all = steps(whole.shown);
    for (const [i, s] of all.entries()) {
      if (s.dark) continue;
      expect(s.moved, `moved at ${s.t.toFixed(2)} s`).toBeLessThan(PACE);
      if (i > 0 && !all[i - 1]!.dark) expect(Math.abs(s.moved - all[i - 1]!.moved), `jerks at ${s.t.toFixed(2)} s`).toBeLessThan(JERK);
      expect(s.turned, `turned at ${s.t.toFixed(2)} s`).toBeLessThan(3);
      expect(s.widened, `widened at ${s.t.toFixed(2)} s`).toBeLessThan(0.6);
    }
    expect(all.filter((s) => s.dark && s.moved > 1).length).toBe(1); // (from the sky to the grass at his feet, in the dark)
  });

  it('leans round him no quicker from before his face than from his side', () => {
    const him = { x: 4, y: 0, z: -3 };
    const eye = (bearing: number): Eye => ({ pos: { x: him.x + 6 * Math.sin(bearing), y: 2, z: him.z + 6 * Math.cos(bearing) }, yaw: bearing + Math.PI, pitch: 0, roll: 0, fov: 66 });
    for (let round = 10; round <= 180; round += 10) {
      const seconds = leansFor(eye(1), eye(1 + (round * Math.PI) / 180), him);
      expect((round * 1.875) / seconds, `degrees a second at its quickest, ${round} round`).toBeLessThan(44); // (1.875: how much quicker its glide is in the middle than on the whole)
      expect(seconds).toBeLessThanOrEqual(CLAIM_BLEND[0] + CLAIM_ROUND.more + 1e-9);
    }
  });

  it('is nowhere under the ground, and has him in the picture, small and low, with the point over him', () => {
    const { g } = whole;
    const him = g.ecs.c.transform.get(g.player.id)!.pos;
    const camera = new PerspectiveCamera(RENDER.fovDeg, 16 / 9, 0.1, 500);
    const at = (v: Vector3): Vector3 => v.clone().project(camera);
    const flat = Math.cos(CLAIM.elevation);
    for (const s of during(whole)) {
      expect(s.pos.y - g.world.ground(s.pos.x, s.pos.z)).toBeGreaterThan(0.2);
      if (s.t < CLAIM_BLEND[0] + CLAIM_ROUND.more || s.t > CLAIM_GRASS.at - 1) continue;
      camera.position.copy(s.pos);
      camera.quaternion.copy(s.turn);
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const [feet, crown] = [at(new Vector3(him.x, him.y, him.z)), at(new Vector3(him.x, him.y + 1.8, him.z))];
      const point = at(s.pos.clone().add(new Vector3(Math.sin(CLAIM.bearing) * flat, Math.sin(CLAIM.elevation), Math.cos(CLAIM.bearing) * flat).multiplyScalar(100)));
      expect(Math.abs(crown.x), `he is in the picture at ${s.t.toFixed(1)} s`).toBeLessThan(0.9);
      expect(crown.y).toBeLessThan(0.1);
      expect(crown.y - feet.y).toBeLessThan(0.75);
      expect(Math.abs(point.x), `and the point at ${s.t.toFixed(1)} s`).toBeLessThan(0.75);
      expect(point.y).toBeGreaterThan(crown.y + 0.2);
      expect(point.y).toBeLessThan(0.95);
    }
  });

  it('the voices are told every second of it in turn, and the same one for as long as a menu lies over it', () => {
    const told = heard(whole);
    for (let i = 1; i < told.length; i++) {
      expect(told[i]! - told[i - 1]!).toBeGreaterThanOrEqual(0);
      expect(told[i]! - told[i - 1]!).toBeLessThan(0.1);
    }
    expect(told.at(-1)).toBeGreaterThan(CLAIM.seconds - 0.2);
    const stood = told.find((t, i) => t === told[i + 10])!;
    expect(stood, 'it stands while a menu lies over it').toBeCloseTo(30, 0);
    expect(told.filter((t) => t === stood).length).toBeGreaterThanOrEqual(20);
    expect(times(whole, 'fetch')).toBe(1); // (in the silence before it)
    expect(times(whole, 'forget')).toBe(1);
  });

  it('he lets go the breath he has held when the last of them is out, after one cricket, and each is heard once, also if a menu lies over it (2027-01-02)', () => {
    const ends = whole.said.filter((x) => x.what === 'sing');
    expect(ends.map((x) => x.piece)).toEqual(['cricket', 'letsGo']);
    for (const x of ends) expect(x.t).toBeGreaterThan(72);
    for (const x of ends) expect(x.t).toBeLessThan(CLAIM.seconds);
    expect(whole.said.filter((x) => x.what === 'ready').map((x) => x.piece)).toEqual(['cricket', 'letsGo']); // (fetched while the silence lasts)
  });

  it('one is told that one can look away, once the first note has been sung, plainly for a while and hardly after that, and not when they have stopped', () => {
    const plain = (t: number): number => during(whole).find((s) => s.t >= t)!.asks[1];
    expect(plain(CLAIM_AWAY.from - 0.2)).toBe(0);
    expect(plain(CLAIM_AWAY.from + 1.1)).toBe(1);
    expect(plain(30)).toBeCloseTo(0.3);
    expect(plain(STOPS)).toBe(0);
    expect(whole.shown.at(-1)!.asks).toEqual([0, 0]);
  });

  it('a light falls on him when all of them have turned to him, and is gone with the last of them', () => {
    const lit = during(whole).filter((s) => s.lit).map((s) => s.t);
    expect(lit[0]).toBeGreaterThan(60);
    expect(lit.at(-1)).toBeLessThan(70.8);
    expect(whole.shown.at(-1)!.lit).toBe(false);
  });

  it('his heart is felt from when it stirs to the moment they stop, and not once after that (2027-01-02)', () => {
    const all = during(whole);
    const beats = (from: number, to: number): number[] => all.filter((s) => s.t >= from && s.t < to).map((s) => s.beats);
    expect(Math.max(...beats(0, 42))).toBe(0);
    const [stirs, last] = [Math.max(...beats(43, 46)), Math.max(...beats(51, STOPS))];
    expect(stirs).toBeGreaterThan(0.1);
    expect(last).toBeGreaterThan(stirs * 3); // (nearer and nearer)
    expect(Math.min(...beats(51, STOPS))).toBeLessThan(0.05); // (strokes, and no humming)
    expect(Math.max(...beats(STOPS, CLAIM.seconds))).toBe(0);
  });

  it('the grass lies down about him with the one breath, in the dark, and the ring is where he stood from then on', () => {
    const ring = (t: number): number => during(whole).find((s) => s.t >= t)!.ring;
    expect(ring(BREATH - 0.1)).toBe(0);
    expect(ring(CLAIM_GRASS.at)).toBe(1);
    const at = ringOf(whole.g.overworld!.told)!;
    const him = whole.g.ecs.c.transform.get(whole.g.player.id)!.pos;
    expect(Math.hypot(at.x - him.x, at.z - him.z)).toBeLessThan(0.1);
  });
});

describe('and for whoever looks away', () => {
  const from = 30;
  let torn: Played;
  beforeAll(() => {
    torn = play(outside(), { away: from });
  }, 120_000);

  it('the key has to be held; then it is over in a few seconds, and the night goes on as it does', () => {
    const left = during(torn).findIndex((s, i, all) => i > 0 && s.t - all[i - 1]!.t > 1);
    expect(during(torn)[left - 1]!.t).toBeGreaterThan(from + CLAIM_AWAY.holds - 0.1);
    expect(during(torn)[left - 1]!.t).toBeLessThan(from + CLAIM_AWAY.holds + 0.2);
    expect((during(torn).length - left) * FRAME).toBeLessThan(CLAIM_AWAY.takes + 0.2);
    expect(torn.g.overworld!.told.has(LOOKED_AWAY)).toBe(true);
    expect(torn.g.cutscene).toBe(false);
    expect(times(torn, 'begun')).toBe(1);
  });

  it('his eyes are torn down to the ground, from where they were and with no cut', () => {
    const all = steps(torn.shown);
    const tear = all.findIndex((s) => s.t - s.from > 1);
    for (const [i, s] of all.entries()) {
      expect(s.dark, 'it is never black').toBe(false);
      const whips = i >= tear && i < tear + 1.2 / FRAME;
      expect(s.moved, `moved at ${s.t.toFixed(2)} s`).toBeLessThan(whips ? 0.5 : PACE);
      expect(s.turned, `turned at ${s.t.toFixed(2)} s`).toBeLessThan(whips ? 16 : 3);
    }
    expect(all[tear]!.turned, 'it sets off from rest').toBeLessThan(2.5);
    const down = during(torn).findIndex((s, i, a) => i > 0 && s.t - a[i - 1]!.t > 1) + Math.round(0.6 / FRAME);
    expect(new Vector3(0, 0, -1).applyQuaternion(during(torn)[down]!.turn).y, 'he looks at the ground').toBeLessThan(-0.35);
  });

  it('he breathes again at once, and the crickets begin after that (2027-01-02)', () => {
    const ends = torn.said.filter((x) => x.what === 'sing');
    expect(ends.map((x) => x.piece)).toEqual(['letsGo', 'cricket']);
    expect(ends[0]!.t! - (CLAIM.seconds - CLAIM_AWAY.takes)).toBeLessThan(0.7);
  });

  it('the voices are gone with the look, and are not told another second', () => {
    expect(times(torn, 'away')).toBeGreaterThan(0);
    expect(Math.max(...heard(torn))).toBeLessThan(from + CLAIM_AWAY.holds + 0.2);
    expect(torn.shown.at(-1)!.asks).toEqual([0, 0]);
    expect(torn.shown.some((s) => s.lit)).toBe(false);
  });

  it('behind his back it goes to what stays of it that night, and the ring is there when he looks down', () => {
    const was = { ...during(torn).find((s) => s.t >= from)!.sky! };
    const rest = claimRestAt(0.72, 0, true, 100)!;
    expect(claimLeftAt(0, was, rest)!.near).toBeCloseTo(was.near, 3);
    const end = claimLeftAt(2, was, rest)!;
    for (const [k, v] of Object.entries(rest)) if (typeof v === 'number') expect(end[k as 'near'], k).toBeCloseTo(v, 6);
    const after = during(torn).filter((s) => s.t > CLAIM.seconds - CLAIM_AWAY.takes);
    expect(after.find((s) => s.t > CLAIM.seconds - CLAIM_AWAY.takes + 0.4)!.ring).toBe(1);
    expect(after.at(-1)!.sky!.near).toBeCloseTo(rest.near, 2);
  });
});

describe('with motion reduced', () => {
  it('the lens does not lean: it stands, cuts once, and has no roll; looking away is a cut in the dark', { timeout: 120_000 }, () => {
    const p = play(outside(), { still: true, away: 20 });
    const cuts = steps(p.shown).filter((s) => s.moved > 0.3 || s.turned > 4);
    expect(cuts.length).toBe(2);
    expect(cuts[0]!.t).toBeCloseTo(0.6, 0);
    expect(cuts[1]!.dark).toBe(true);
    for (const s of during(p)) expect(Math.abs(new Vector3(1, 0, 0).applyQuaternion(s.turn).y), `roll at ${s.t.toFixed(1)} s`).toBeLessThan(0.01);
  });
});

describe('where it has gone by without being seen', () => {
  it('one cricket begins again; and none, where it was he who broke it off', () => {
    const g = createGame({ bare: true, luck: false, seed: 4 });
    const sung: ClaimPiece[] = [];
    const voice = { fetch: vi.fn(), ready: vi.fn(), forget: vi.fn(), sing: (piece: ClaimPiece) => void sung.push(piece) };
    createClaimScene(g, { voice, warm: vi.fn() } as never);
    g.events.emit('ClaimBroken', { passed: false });
    expect(sung).toEqual([]);
    g.events.emit('ClaimBroken', { passed: true });
    expect(sung).toEqual(['cricket']);
  });
});
