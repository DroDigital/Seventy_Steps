/**
 * Going down the stair (2026-12-26, asked for: "avoid stiffness in characters"; "less crude or underdeveloped"): the sleepers of St. Mary's themselves, in their linen, eyes shut, one behind another, each with
 * a candle in the fist, which they hold before them as still as if it were set down. How they go: stairGait.ts. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import type { Actor, Cast } from './filmCast';
import { alive } from './filmLife';
import { hang, lids, rest } from './filmPoses';
import { hold, type V3 } from './filmReach';
import { turned } from './furnish';
import type { Kit } from './setKit';
import { inNightshirt } from './shirtWorn';
import { CHILD, sleeper, type Sleeper } from './sleepers';
import { goesDown, type Going } from './stairGait';
import { underfoot } from './underfoot';
import { walkers, type Well, type Walkers } from './wellStair';

const INNER = 0.2; // of a step's breadth: how far out on it they go, near the well, where it is no deeper than a slow step
const CANDLE = { x: -0.13, y: 1.2, z: 0.36 }; // where the fist is, before the breast of someone of a man's height
const TALL = 0.21; // metres of candle
const LINEN: Rgb = [0.74, 0.72, 0.66];

interface Walker {
  a: Actor;
  going: Going;
  candle: THREE.Group;
  at: number; // steps down it is when they are first seen: all of them go in the same step, one dream over all
  way: 'plain' | 'shields' | 'bowed';
  seed: number;
}

/** What is said of them where a lens comes near: who of them are seen from near, and how far down the first ones are. */
export interface Nearby {
  near?: readonly number[];
  at?: readonly number[];
}

/** One of them as they got up: in a nightshirt, and barefoot. */
function abed(s: Sleeper, near: boolean): Actor {
  const a = sleeper(s, near);
  if (!s.dressed) inNightshirt(a, s.who, LINEN, near);
  return a;
}

/** `who` of the sleepers, `apart` steps from one to the next, the first `ahead` steps down already; `lit`: whose flames are drawn with the set's lamps. */
function descent(cast: Cast, kit: Kit, w: Well, who: readonly Sleeper[], apart: number, ahead: number, lit: readonly number[] = [], seen: Nearby = {}): Walkers {
  const line = w.inner + INNER * (w.outer - w.inner);
  const all = who.map((s, i): Walker => {
    const a = cast.on(`down${i}`, () => abed(s, !!seen.near?.includes(i)), kit.root);
    const candle = new THREE.Group();
    kit.root.add(candle);
    const wax = turned([[0, -0.055], [0.0105, -0.054], [0.0112, 0], [0.0108, TALL - 0.062], [0.0122, TALL - 0.057], [0.0085, TALL - 0.059], [0, TALL - 0.064]], [0.84, 0.79, 0.66], 16);
    kit.thing('wax', wax, candle);
    if (!lit.includes(i)) {
      const flame = kit.thing('glow', turned([[0, 0], [0.0065, 0.009], [0.0088, 0.022], [0.006, 0.044], [0, 0.068]], [1.0, 0.74, 0.36], 12), candle);
      flame.position.y = TALL - 0.058;
      flame.rotation.x = -0.1; // (they walk, and it leans back)
      flame.name = 'flame';
    }
    const size = s.child ? CHILD : 0.97 + 0.05 * Math.sin(i * 2.3);
    const going = goesDown(a, w, size, line + 0.07 * Math.sin(i * 5.1));
    return { a, going, candle, at: (seen.at?.[i] ?? ahead + i * apart) + 0.05 * Math.sin(i * 5.3), way: (['shields', 'plain', 'bowed'] as const)[i % 3], seed: i * 1.7 };
  });

  const shade = seen.near && underfoot(kit, w, all.length);
  return {
    tick(time) {
      all.forEach((p, i) => {
        const { a, seed } = p;
        const u = p.at + time;
        rest(a, time);
        a.place.visible = true;
        p.going.go(u, (p.way === 'bowed' ? 0.42 : 0.22) + 0.015 * Math.sin(time * 0.9 + seed)); // (their heads have sunk a little)
        const f = a.f;
        f.head.rotation.y += 0.1 * Math.sin(seed);
        f.head.rotation.z += 0.04 * Math.sin(seed * 2.3);
        f.skirt.forEach((panel, i) => panel.rotation.set(Math.max(-1.2, (i % 2 ? f.legL : f.legR).rotation.x * 0.8), 0, 0));
        const swing = Math.sin(Math.PI * (u - 0.35)); // (1 as the left leg goes forward: the left arm goes back)
        hang(a, 'R', { out: 0.15, bent: 0.5 });
        hang(a, 'L', { out: 0.15, back: 0.09 * swing - 0.02, turn: 0.4, bent: 0.24 - 0.05 * swing, hand: 0.05 * swing });
        alive(a, time, seed, { head: 0.35, hands: 0.4, back: 0.4 });
        lids(a, 1);
        // what they carry: it goes on at an even pace, whatever the body does
        const still = -0.7 * p.going.before(u) / a.place.scale.x;
        const by = (x: number, y: number, z: number): THREE.Vector3 => a.place.localToWorld(new THREE.Vector3(x, y, z + still));
        const to = (x: number, y: number, z: number): V3 => new THREE.Vector3(x, y, z).applyQuaternion(a.place.getWorldQuaternion(new THREE.Quaternion())).toArray();
        const lift = 0.006 * Math.sin(time * 1.7 + seed);
        const held = by(CANDLE.x + 0.006 * Math.sin(time * 1.3 + seed), CANDLE.y + lift, CANDLE.z);
        a.hands.R.shape('ring');
        hold(a, 'R', { at: held, by: 'palm', palm: to(1, 0, 0.12), along: to(0.1, 0.16, 1) });
        const wrist = a.hands.R.wrist;
        wrist.updateWorldMatrix(true, false);
        p.candle.position.copy(p.candle.parent!.worldToLocal(a.hands.R.at('palm').applyMatrix4(wrist.matrixWorld)));
        p.candle.rotation.set(0.03 + 0.015 * Math.sin(time * 1.1 + seed), a.place.rotation.y, 0.03 * Math.sin(seed));
        p.candle.getObjectByName('flame')?.scale.set(1, 1 + 0.03 * Math.sin(time * 13 + seed * 5), 1);
        if (p.way === 'shields') {
          a.hands.L.shape('cup'); // (round the flame, against the draught they walk in)
          hold(a, 'L', { at: by(CANDLE.x + 0.035, CANDLE.y + 0.175 + lift, CANDLE.z + 0.1), by: 'palm', palm: to(-0.3, -0.05, -1), along: to(-0.85, 0.42, 0.12) });
        }
        shade?.under(i, a);
      });
    },
    light(i, into) {
      const { candle } = all[i % all.length];
      candle.updateWorldMatrix(true, false);
      return kit.root.worldToLocal(into.set(0, TALL - 0.02, 0).applyMatrix4(candle.matrixWorld));
    },
  };
}

/** All who are on it: `who` of them near enough to be seen for who they are, and `more` below them, where they are little but their lights. */
export function procession(cast: Cast, kit: Kit, w: Well, who: readonly Sleeper[], more: number, apart: number, ahead: number, lit: readonly number[] = [], seen: Nearby = {}): Walkers {
  const near = descent(cast, kit, w, who, apart, ahead, lit, seen);
  const far = walkers(kit, w, more, apart, ahead + who.length * apart);
  return {
    tick(time) {
      near.tick(time);
      far.tick(time);
    },
    light: (i, into) => (i < who.length ? near.light(i, into) : far.light(i - who.length, into)),
  };
}
