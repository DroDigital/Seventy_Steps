/**
 * What the sleepers speak of (2026-12-25; data/film.ts; 2026-12-26: wellStair.ts, silverKey.ts): a stair that goes down into the dark with no end to it, and a silver key that turns with no hand on it.
 * Each a set of its own, seen for a breath. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../../core/rng';
import type { V3 } from '../../data/film';
import type { Rgb } from '../palette';
import { procession } from './descent';
import { createCast } from './filmCast';
import { newLight, type FilmLamp, type FilmLight } from './filmLight';
import { reach } from './filmMotion';
import type { FilmSet } from './filmSet';
import { createKit, sheet } from './setKit';
import { silverKey } from './silverKey';
import { ASLEEP, PEASLEE } from './sleepers';
import { deepLight, wellStair, type Well } from './wellStair';

const WELL: Well = { inner: 1.45, outer: 3.2, round: 34, rise: 0.15, steps: 250, top: 0, high: 4, walled: 38, line: 1.89 };

const DOWN = [8, 2, 3, 1, 5, -1, 10, 8, 7] as const; // who goes down it, by their beds, and he who was found in the library
const APART = 6; // steps
const AT = [3.35, 9.35, 13.35] as const; // how far down the first of them are (on the same foot, all of them, and on their way with it)
const PACE = 0.95; // steps a second: in their sleep
const MORE = 17; // who are below those, where they are little but their lights
const FLAMES = 24; // of all their candles, as many as are drawn as flames

const LEANS = { back: 0.2, more: 0.09, at: 0.6 } as const; // how far their flames lie back from the way they go, and how much more as a foot comes down (when, of a step): radians

/** Whose candle each of the lamps is that light anything, and whose it is from when on, as the lens falls past the first of them (seconds: it goes out and comes up again in `TURNS`). */
type Whose = readonly [whose: number, then?: number, from?: number];
const LIT: readonly Whose[] = [[1, 9, 1.45], [2, 10, 1.75], [0, 8, 1.1], [3], [4], [5]];
/** And what of it lies on the steps of the three who are near: no more than tells where their feet are. It comes from within their skirts, so that the linen has none of it: so far behind and under the flame, metres. */
const SPILLS: readonly Whose[] = [[1, 7, 1.15], [2], [0, 6, 0.75]];
const SPILT = { behind: 0.24, under: 0.75 } as const;
const TURNS = 0.3;
/** The light that is under all of it. It comes from below the last of the steps: none of them has it on its top (the first that had was the edge of a green disc), but every one on its end and its underside,
 *  and so have hems, hands and chins, the fainter the higher they are. What tells how deep it goes is the haze, that is greener from each turn of the stair to the next. */
const BOTTOM = 38; // metres down
const DEEP: readonly (readonly [range: number, power: number, falls: number, air: number])[] = [[60, 0.6, 0.01, 0], [30, 0.5, 0.05, 0], [20, 0.5, 0.2, 2]];
const DEPTH = { tone: [0.05, 0.38, 0.3], near: 6, far: 48, most: 0.95 } satisfies FilmLight['haze'];
const HEART = { around: 0.1, strong: 0.6, wide: 0.2 } as const; // and where it comes from: a light with no edge to it at the bottom, as much of it as gets up through the haze
const RISES = [0.1, 1.7, 0.3] as const; // it comes up to meet the lens: from when to when, seconds, and how much of it there is before

const CANDLE = { range: 1.5, tone: [1.05, 0.61, 0.255], power: 3.7, falls: 55, air: 0.5 } satisfies Partial<FilmLamp>; // (chin, hand and breast are in it, and hardly anything below)
const SPILL = { range: 2.2, tone: [1.0, 0.56, 0.23], power: 0.62, falls: 7, air: 0 } satisfies Partial<FilmLamp>;
const FARTHER = { range: 2.7, power: 2.1, falls: 16 } satisfies Partial<FilmLamp>; // (of those who have only the one: both)

export function stair(): FilmSet {
  const kit = createKit();
  wellStair(kit, createRng(70), WELL, { steps: 64, from: 1.62, to: 1.98, rng: createRng(71) });
  const cast = createCast(kit.root);
  const crowd = procession(cast, kit, WELL, DOWN.map((i) => (i < 0 ? PEASLEE : ASLEEP[i]!)), MORE, APART, 1.35, DOWN.map((_, i) => i), { near: [0, 1, 2], at: AT });
  deepLight(kit, WELL, -39, HEART.around, HEART.strong, HEART.wide);
  kit.root.userData.going = 1; // (seconds that they have been on their way when they are first seen: tools/film_lay.page.js)
  kit.build();
  const at = new THREE.Vector3();
  const deep = DEEP.map(([range, power, falls, air]): FilmLamp => ({ at: [0, -BOTTOM, 0], range, tone: [0.2, 1.0, 0.76], power, falls, air }));
  const candles = LIT.map((_, i): FilmLamp => ({ ...CANDLE, at: [0, 0, 0], flicker: 0.1, shadow: i < 2 }));
  const spills = SPILLS.map((): FilmLamp => ({ ...SPILL, at: [0, 0, 0], flicker: 0.1 }));
  const flames = Array.from({ length: FLAMES }, (_, i): FilmLamp => ({ at: [0, 0, 0], range: 0, tone: [3.2, 1.75, 0.66], power: 1, flicker: 0.1, halo: i < 5 ? 0.42 : 0.8, flame: { tall: 0.085, form: 'wick' } }));
  const light = newLight({
    air: [0.012, 0.02, 0.026],
    mist: [0.016, 0.5, 0.7, 30],
    haze: { ...DEPTH },
    grade: [[0.003, 0.007, 0.011], [0.08, 0.13, 0.145], [0.5, 0.56, 0.5], [1, 0.98, 0.88]],
    graded: 0.25,
    lamps: [...deep, ...candles, ...spills, ...flames], // (twelve of them light something: shaders/common.ts LAMP_SLOTS)
  });
  return {
    root: kit.root,
    cast,
    light,
    floor: -200,
    tick(m) {
      cast.begin(m);
      const since = m.since('stair');
      crowd.tick(since * PACE);
      const up = RISES[2] + (1 - RISES[2]) * reach((since - RISES[0]) / (RISES[1] - RISES[0]));
      deep.forEach((lamp, i) => (lamp.power = DEEP[i][1] * up * (1 + 0.06 * Math.sin(m.time * 2.1 + i * 0.9))));
      light.haze.tone = [DEPTH.tone[0] * up, DEPTH.tone[1] * up, DEPTH.tone[2] * up];
      const give = ([whose, then, from = 0]: Whose, lamp: FilmLamp, of: Partial<FilmLamp>): void => {
        const its = then !== undefined && since > from ? then : whose;
        Object.assign(lamp, of, its > 2 ? FARTHER : undefined);
        lamp.at = crowd.light(its, at).toArray();
        if (then !== undefined) lamp.power *= reach(Math.abs(since - from) / TURNS);
      };
      LIT.forEach((its, i) => give(its, candles[i], CANDLE));
      SPILLS.forEach((its, i) => {
        give(its, spills[i], SPILL);
        const [x, y, z] = spills[i].at;
        const k = SPILT.behind / Math.hypot(x, z);
        spills[i].at = [x + z * k, y - SPILT.under, z - x * k]; // (they go round the well from its x to its z)
      });
      const blown = LEANS.back + LEANS.more * Math.cos(2 * Math.PI * (since * PACE + AT[0] - LEANS.at));
      flames.forEach((lamp, i) => {
        lamp.at = crowd.light(i, at).toArray();
        const k = Math.sin(blown) / Math.hypot(at.x, at.z);
        lamp.flame!.at = [at.x, at.y - (i < DOWN.length ? 0.036 : 0.085), at.z];
        lamp.leans = [at.z * k, Math.cos(blown), -at.x * k];
      });
    },
    dispose: () => kit.dispose(),
  };
}

/** How the key hangs: how far its length leans (its bow to the left), and how it turns about that, radians: from where, as it is first seen, how fast, and how much it nods meanwhile. */
const KEY_HANGS = { leans: 1.1, from: -0.78, pace: 0.9, nods: 0.05 } as const;
const [LEFT, UP] = [[-Math.sin(KEY_HANGS.leans), Math.cos(KEY_HANGS.leans)], [Math.cos(KEY_HANGS.leans), Math.sin(KEY_HANGS.leans)]]; // along it to its bow, and across it, in the picture's plane
/** A place by the key: `along` metres towards its bow, and `far` from it, `round` degrees about its length from where the lens is (up is before 90). */
function beside(along: number, round: number, far: number): [x: number, y: number, z: number] {
  const [up, near] = [Math.sin(round * (Math.PI / 180)) * far, Math.cos(round * (Math.PI / 180)) * far];
  return [LEFT[0] * along + UP[0] * up, LEFT[1] * along + UP[1] * up, near];
}

/** A cloth with the light on it, hung out of the picture, its middle at `at`, `long` metres along the key and `high` across, looking at it: softest at its edges. Polished silver has no light of its own and
 *  shows nothing but what stands about it, so that is what it is lit by (filmAround.ts): a lamp on it is a white point with a hard edge. */
function hung(at: V3, long: number, high: number, tone: Rgb): THREE.BufferGeometry {
  const g = sheet(24, 20, (u, v) => [(u - 0.5) * long, (v - 0.5) * high, 0], (u, v) => {
    const k = (Math.sin(Math.PI * u) * Math.sin(Math.PI * v)) ** 0.8;
    return [tone[0] * k, tone[1] * k, tone[2] * k];
  });
  const faces = (g.index ? g.toNonIndexed() : g).rotateZ(KEY_HANGS.leans - Math.PI / 2);
  const turn = new THREE.Matrix4().lookAt(new THREE.Vector3(...at), new THREE.Vector3(), new THREE.Vector3(0, 1, 0));
  const back = faces.clone().rotateY(Math.PI).rotateZ(2 * (KEY_HANGS.leans - Math.PI / 2)); // (seen from either side)
  return mergeGeometries([faces.applyMatrix4(turn), back.applyMatrix4(turn)]).translate(...at);
}

const SHINES = { along: 0.02, round: 38, far: 0.3 } as const; // where the light over it is that its metal gives back: metres along it to its bow, degrees round it from the lens, and metres off
const RUNS = { from: 0.118, to: -0.138, begins: 0.06, takes: 1.26, round: 34, far: 0.06 } as const; // and a gleam, close over it, that runs along it from its bow down the shank to its bit as it turns, and is all the light there is on it: metres, and seconds
const MOTES = 32; // of dust in the light behind it, far out of the focus
const DUST = 5; // how bright they are

export function keyInTheDark(): FilmSet {
  const kit = createKit();
  const key = kit.thing('metal', silverKey());
  key.rotation.order = 'ZYX'; // (it turns about its own length, whichever way that leans)
  kit.put(
    'glow', {},
    hung(beside(0, 62, 1.1), 1.7, 0.5, [0.3, 0.31, 0.335]), // the one broad light, over it: no more than tells that there is a key
    hung(beside(0, 12, 1.3), 2.2, 1.5, [0.021, 0.024, 0.028]), // the dim of the room behind the lens
    hung(beside(0, -82, 1.2), 1.8, 0.7, [0.02, 0.14, 0.105]), // what comes up from the deep: a thin edge along all that looks down
    hung(beside(0, 114, 1.25), 1.6, 0.4, [0.15, 0.165, 0.19]), // and a rim, from behind it and above
  );
  kit.build();
  const dark = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.002, 0.003, 0.005), side: THREE.BackSide })); // (or the clear colour shows, which is the world's fog)
  kit.root.add(dark);

  const shine: FilmLamp = { at: beside(SHINES.along, SHINES.round, SHINES.far), range: 2.4, tone: [0.94, 0.98, 1.06], power: 0.05, air: 0 };
  const gleam: FilmLamp = { at: [0, 0, 0], range: 0.14, tone: [0.94, 0.98, 1.06], power: 0.9, air: 0 };
  const abyss: FilmLamp = { at: [0.15, -1.15, -1.1], range: 2.6, tone: [0.2, 1.0, 0.76], power: 0.6, air: 8 };
  const rng = createRng(71);
  const drift = Array.from({ length: MOTES }, () => ({ at: [(rng() - 0.5) * 1.9, (rng() - 0.35) * 0.95, -0.5 - rng() * 1.1] as const, way: [(rng() - 0.3) * 0.03, 0.012 + rng() * 0.03] as const, seed: rng() * 6.28 }));
  const motes = drift.map(({ at: [, , z] }): FilmLamp => ({ at: [0, 0, 0], range: 0, tone: [0.72, 0.78, 0.86], power: 1, air: 0, halo: 0.014 - z * 0.012 }));
  const light = newLight({
    air: [0.02, 0.022, 0.028],
    mist: [0.02, 0.5, 0.8, 3],
    haze: { tone: [0.004, 0.006, 0.01], near: 3, far: 12, most: 1 },
    grade: [[0.003, 0.004, 0.007], [0.11, 0.115, 0.135], [0.58, 0.61, 0.64], [1, 1, 0.98]],
    graded: 0.3,
    lamps: [shine, gleam, abyss, ...motes],
  });
  return {
    root: kit.root,
    light,
    tick(m) {
      const t = m.since('key') > -90 ? m.since('key') : m.time;
      key.rotation.set(KEY_HANGS.nods * Math.sin(t * 1.3), KEY_HANGS.from + t * KEY_HANGS.pace, KEY_HANGS.leans + 0.035 * (t - 0.7));
      const run = THREE.MathUtils.clamp((t - RUNS.begins) / RUNS.takes, 0, 1);
      gleam.at = beside(THREE.MathUtils.lerp(RUNS.from, RUNS.to, 0.5 * (run + reach(run))), RUNS.round, RUNS.far);
      motes.forEach((mote, i) => {
        const { at, way, seed } = drift[i];
        mote.at = [at[0] + way[0] * t + 0.006 * Math.sin(t * 1.9 + seed), at[1] + way[1] * t, at[2]];
        mote.power = DUST * (0.5 + 0.35 * Math.sin(t * 2.3 + seed * 3)) * (0.35 + 0.65 * Math.exp(-((at[0] + at[1]) ** 2) / 0.35)); // (most of it where the light comes through)
      });
    },
    dispose: () => kit.dispose(),
  };
}
