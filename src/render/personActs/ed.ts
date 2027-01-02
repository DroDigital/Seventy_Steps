/**
 * The Thing on the Doorstep at its door (docs/those_who_wait/ed.md). With its back to whoever comes it lifts the whole arm from the shoulder and
 * knocks three, rests with its hat against the wood, knocks two, and listens. It draws back, takes the pencil to the sheet and writes; it loses the
 * pencil, goes on writing without it, sees that it has gone, stoops, feels about for it and finds it. The coat settles by an inch of its own
 * accord, and it pulls the front together quickly. Twenty seconds or so, and never twice the same.
 *
 * Spoken with, it comes round by stages, the feet, then the coat, then the hat, and holds the sheet out on the end of the pencil, a little too
 * high; for each new sheet it takes it down, writes, and lifts it again. In its second standing it sits against the door and moves only as cloth
 * moves.
 *
 * "Clumping mechanically": the will starts, the coat follows a moment late. So every part is posed for a moment of its own: the hips for now, the
 * coat for a tenth of a second ago, the hat for a fifth. The knuckles meet the wood where the door's leaf truly is, and nothing is ever quite still.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wrapAngle } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { cylinder, part, shade, type Figure } from '../figures';
import { against } from '../gown';
import { box, tint } from '../meshKit';
import { BASE, type Rgb } from '../palette';
import type { Moment, PersonAct, Struck } from './index';
import { armTo, clamp, ease, Feet, Follower, hold, inFigure, knucklesOf, legTo, mix, ramp, V, wander } from './limbs';

const SEED = 1933;

/** The door that stands in no wall (world/scenes/arkham.ts, render/scenes/doors.ts): its leaf hangs from here, open by so much. In the place's frame: metres to the left and out. */
const LEAF = { left: 0.62, open: 0.5, half: 0.03 } as const;
const WAY = { left: -Math.cos(LEAF.open), out: Math.sin(LEAF.open) } as const; // along the leaf, from its hinges
const FACE = { left: Math.sin(LEAF.open), out: Math.cos(LEAF.open) } as const; // out of its face
const KNOCK = { along: 0.545, up: 1.13 } as const; // where on the leaf the cuff meets it, with whatever is in it
const HEAP = { every: 19, deep: 0.04 } as const; // seated: the seconds (about) the coat takes to fill and to sink together again, and how far, metres

const PENCIL = { long: 0.56, thick: 0.01, held: 0.08, writes: 0.27 } as const; // metres; how far from its end it is held out, and from its point it writes. It comes out of the dark of the sleeve, and by nothing that holds it
const SHEET = { w: 0.34, h: 0.44, over: 0.09 } as const; // and how far below its top edge it is run through

/** A line of its writing: how long it takes, and what share of that the words do before the hand goes back. */
const LINE = { takes: 0.74, done: 0.7 } as const;

/** When each thing of one round is begun, in seconds from the round's start. */
interface Round {
  raise: number;
  three: number;
  beat: number; // from one knock to the next
  rest: number;
  two: number;
  listen: number;
  back: number;
  write: number;
  scrawl: number;
  lose: number; // (where it does not lose the pencil: when it leaves off writing, as every mark up to `lift`)
  miss: number;
  stoop: number;
  feel: number;
  find: number;
  up: number;
  lift: number;
  settle: number;
  end: number;
  loses: boolean;
}

/** The marks of round `c`: the same things in the same order, each as long as it takes that time. */
export function roundOf(c: number): Round {
  let i = 0;
  let t = 0;
  const some = (least: number, more = 0): number => (t += least + more * hash2(SEED, c, i++));
  const beat = 0.45 + 0.07 * hash2(SEED, c, 90);
  const loses = c % 2 === 0 || hash2(SEED, c, 91) > 0.6;
  const raise = some(0.5, 1);
  const three = some(0.95);
  const rest = some(3 * beat);
  const two = some(1.7, 1.1);
  const listen = some(2 * beat + 0.15);
  const back = some(2.8, 1.7);
  const write = some(1.4, 1.5);
  const scrawl = some(1.05);
  const lose = some(1.9, 1.1);
  const miss = loses ? some(0.95, 0.3) : lose;
  const stoop = loses ? some(0.8, 0.3) : lose;
  const feel = loses ? some(0.95) : lose;
  const find = loses ? some(1.1, 0.8) : lose;
  const up = loses ? some(0.25) : lose;
  const lift = loses ? some(1) : lose;
  const settle = some(1.3, 0.8);
  const end = some(2.7, 0.7);
  return { raise, three, beat, rest, two, listen, back, write, scrawl, lose, miss, stoop, feel, find, up, lift, settle, end, loses };
}

/** What each part of it is at, `t` seconds into a round. */
interface At {
  wood: number; // the arm is up at the door
  away: number; // how far the knuckles are drawn back from the wood: 0 on it
  lean: number; // the hat against the wood
  ear: number; // listening: turned, the hand flat on the door
  desk: number; // both hands together at the sheet
  taken: number; // the sheet is in the hand that knocked, not on the pencil
  low: number; // stooped to the ground
  look: number; // the empty hand before the hat
  slump: number; // the coat, an inch down
  pull: number; // its front pulled together
}

const none: At = { wood: 0, away: 0, lean: 0, ear: 0, desk: 0, taken: 0, low: 0, look: 0, slump: 0, pull: 0 };

/** The knuckles' way from the wood, `n` knocks of `beat` seconds begun `u` seconds ago: they fall, meet it, give a little, and are lifted again for the next. */
function knocks(u: number, n: number, beat: number): number {
  if (u <= 0) return 1;
  const i = Math.floor(u / beat);
  if (i >= n) return 0;
  const x = u / beat - i;
  if (x < 0.24) return 1 - (x / 0.24) ** 2; // let fall, not pushed
  if (x < 0.42) return 0.09 * Math.sin((Math.PI * (x - 0.24)) / 0.18);
  return i === n - 1 ? 0 : ease((x - 0.42) / 0.55);
}

function atMoment(r: Round, t: number): At {
  if (t < 0 || t > r.end) return none;
  const drawn = ramp(t, r.two - 0.55, r.two - 0.05); // lifted off the wood again, for the two
  const settled = t - r.settle;
  return {
    wood: hold(t, r.raise, r.back + 1.1, 0.95, 1.1),
    away: t < r.rest ? knocks(t - r.three, 3, r.beat) : t < r.two ? drawn : Math.min(1, knocks(t - r.two, 2, r.beat) + ramp(t, r.back, r.back + 0.4)),
    lean: Math.max(hold(t, r.rest - 0.1, r.two - 0.05, 0.75, 0.7), hold(t, r.listen - 0.2, r.back + 0.9, 0.9)),
    ear: hold(t, r.listen, r.back + 0.7, 0.85, 0.75),
    desk: hold(t, r.write, r.lift + 1.05, 1.05),
    taken: ramp(t, r.write + 0.5, r.write + 1) * (1 - ramp(t, r.lift + 0.1, r.lift + 0.65)),
    low: r.loses ? hold(t, r.stoop, r.lift + 0.1, 1.05, 1.15) : 0,
    look: r.loses ? hold(t, r.miss, r.stoop + 0.6, 0.45, 0.6) : 0,
    slump: settled < 0 ? 0 : (1 - Math.exp(-settled * 11) * Math.cos(settled * 9)) * (1 - ramp(settled, 1.2, 2.4)),
    pull: hold(t, r.settle + 0.35, r.settle + 2.35, 0.4, 0.85),
  };
}

/** The sheet: a large leaf, bent by its own weight, written close from edge to edge. It hangs from where the pencil goes through it. */
function sheetForm(): THREE.BufferGeometry {
  const pale: Rgb = shade(BASE.bone, 1.9);
  const ink: Rgb = [0.2, 0.18, 0.2];
  const { w, h, over } = SHEET;
  const bent = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 1.1 * p.getX(i) ** 2 + 0.014 * Math.sin((p.getY(i) + 0.05) * 13) - 0.16 * (p.getY(i) < 0 ? p.getY(i) ** 2 : 0));
    geo.computeVertexNormals();
    return geo;
  };
  const leaf = box(w, h, 0.004, 0, over - h / 2, 0, pale, 0.045);
  const words: THREE.BufferGeometry[] = [];
  for (let row = 0; row < 13; row++) {
    const y = over - 0.035 - row * 0.03;
    for (let x = -w / 2 + 0.02, i = 0; x < w / 2 - 0.03; i++) {
      const long = 0.018 + 0.04 * hash2(SEED, row, i);
      const end = Math.min(w / 2 - 0.014, x + long);
      if (Math.hypot((x + end) / 2, y) > 0.03) words.push(box(end - x, 0.009, 0.0015, (x + end) / 2, y + 0.004 * (hash2(SEED, i, row) - 0.5) + 0.03 * ((x + end) / 2) * (hash2(SEED, row, 7) - 0.3), 0.0032, ink, 0.03));
      x = end + 0.012;
    }
  }
  return bent(mergeGeometries([leaf, ...words]));
}

/** The pencil from its butt (0) to its point, along +y. */
function pencilForm(): THREE.BufferGeometry {
  const { long, thick } = PENCIL;
  return mergeGeometries([
    cylinder(thick, thick, long - 0.05, (long - 0.05) / 2, [0.62, 0.42, 0.16]),
    cylinder(0.0025, thick, 0.035, long - 0.0325, shade(BASE.bone, 1.5)),
    tint(new THREE.ConeGeometry(0.0035, 0.018, 6).translate(0, long - 0.009, 0), [0.12, 0.12, 0.13]),
  ]);
}

/** A direction by how far it is raised and how far it is turned to its left. */
const toward = (up: number, left: number): THREE.Vector3 => V(Math.sin(left) * Math.cos(up), Math.sin(up), Math.cos(left) * Math.cos(up));
const UP = V(0, 1, 0);

/** Its pencil: where the hand has it, which way its point is, and how far from its butt it is held. */
interface Hold {
  hand: THREE.Vector3;
  up: number;
  left: number;
  grip: number;
}
const between = (a: Hold, b: Hold, k: number): Hold => ({ hand: a.hand.clone().lerp(b.hand, k), up: mix(a.up, b.up, k), left: mix(a.left, b.left, k), grip: mix(a.grip, b.grip, k) });

export function ed(f: Figure): PersonAct {
  const pencil = part(f, f.root, pencilForm(), 'cloth');
  const sheet = part(f, f.root, sheetForm(), 'cloth', 0.24); // (the one pale thing in the figure: it takes what light there is, and is seen from the way)
  pencil.name = 'own-pencil';
  sheet.name = 'own-sheet';
  const feet = new Feet({ R: [-0.13, -0.02, 0.22], L: [0.14, 0.03, 0.34] }, 0.4); // (a man's shoes, the toes a little wrong: both to one side)
  const hips = new Follower(1.5, 1, true);
  const coat = new Follower(0.95, 0.75, true);
  const hat = new Follower(0.8, 0.8, true);
  const swing = [new Follower(1.3, 0.28), new Follower(1.45, 0.24)] as const; // the sheet on the pencil: to and fro, and round
  const struck: Struck[] = [];
  let round = 0;
  let r = roundOf(0);
  let t = 0; // into the round
  let away = 0; // 0 to 1: turned from the door
  let out = 0; // 0 to 1: the sheet held out to somebody
  let shown = 0; // seconds it has been held out since it was last lifted
  let fallen: { at: THREE.Vector3; turn: THREE.Quaternion; spin: THREE.Vector3; for: number } | null = null; // the pencil, let slip
  let lay = V(-0.2, 0.02, 0.4); // and where it last lay
  let lifted = true; // the knuckles have been off the wood since they last met it
  let drawnAt = V();
  const joints = [f.torso, f.head, f.armR, f.armL, f.elbowR, f.elbowL, f.handR, f.handL, f.legR, f.legL, f.kneeR, f.kneeL, f.footR, f.footL, ...f.skirt];

  /** The door in its own frame: the spot on the leaf that is knocked on, and out of its face. */
  const leafAt = (m: Moment, along: number, up: number): THREE.Vector3 => m.at(WAY.out * along + FACE.out * LEAF.half, LEAF.left + WAY.left * along + FACE.left * LEAF.half, up);

  /**
   * How full the coat is as it sits there, 0 to 1, `ago` seconds since: it fills by an inch, so slowly that nobody sees it begin, and sinks together again all at once, as a heap of
   * wet cloth does; never after the same time. Nobody can say whether that is a breath.
   */
  const filled = (time: number, ago: number): number => {
    const at = Math.max(0, time - ago) / HEAP.every;
    const n = Math.floor(at);
    const falls = 0.72 + 0.22 * hash2(SEED, n, 61); // (the share of its round at which it goes)
    const u = at - n;
    const since = (u - falls) * HEAP.every;
    const most = 0.7 + 0.3 * hash2(SEED, n, 67);
    return most * (since < 0 ? ease(u / falls) : Math.exp(-since * 5) * Math.cos(since * 7));
  };

  /** Seated on the step, its back against the door: what was in the coat has gone, or sleeps. The breeze is in it (personLife.ts) and in the sheet, and now and then it settles. */
  function sit(m: Moment): void {
    const [full, fullLate, fullLast] = [0, 0.16, 0.34].map((ago) => filled(m.time, ago)) as [number, number, number]; // (hips, then the shoulders, then the hat and the cuffs)
    const air = (seed: number): number => wander(m.time * 0.45, seed);
    against(f, leafAt(m, 0.4, 0), m.at(1 + FACE.out, FACE.left, 0).sub(m.at(1, 0, 0)));
    const breeze = wander(m.time * 0.8, 3);
    const back = -0.2 / f.root.scale.z; // (it stands clear of the door, as far as a body in the world must; what sits is behind that, its back to the wood)
    f.body.position.set(0, (0.17 + HEAP.deep * (full - 0.5)) / f.root.scale.y, back - 0.22);
    f.body.rotation.set(-0.12, 0, 0.05 + 0.012 * air(41), 'YXZ');
    f.torso.rotation.set(0.46 - 0.1 * fullLate, 0.06 + 0.025 * air(43), 0.07 + 0.03 * air(44), 'YXZ');
    f.head.rotation.set(0.3 + 0.1 * fullLate - 0.13 * fullLast + 0.02 * air(45), 0.16 + 0.04 * air(46), 0.24 + 0.035 * air(47), 'YXZ'); // (as far down as hides what is not there, and no farther: from above, a hat hung lower is a ring)
    legTo(f, 'R', V(-0.19, 0, back + 0.44), 0.1, -0.12);
    legTo(f, 'L', V(0.17, 0, back + 0.5), 0.62, -0.2);
    f.skirt.forEach((panel, i) => panel.rotation.set(-0.95, 0, (i ? 1 : -1) * 0.22, 'YXZ'));
    armTo(f, 'L', { at: V(0.23, 0.2 + 0.022 * fullLast, back + 0.3 - 0.012 * fullLate), fingers: V(0.05, -0.5, 1), palm: V(0, -1, 0) });
    armTo(f, 'R', { at: V(-0.3, 0.13 + 0.016 * fullLast, back + 0.33 + 0.006 * air(48)), fingers: V(-0.2, -0.45, 1), palm: V(0.4, -1, 0) });
    const hand = knucklesOf(f, 'R');
    const way = V(-0.5, 0.1, 0.86).normalize();
    pencil.position.copy(hand).addScaledVector(way, -0.12);
    pencil.quaternion.setFromUnitVectors(UP, way);
    const through = pencil.position.clone().addScaledVector(way, PENCIL.long - 0.05);
    sheet.position.copy(through);
    sheet.quaternion.setFromEuler(new THREE.Euler(-0.95 + 0.05 * breeze, -0.5, 0.1 + 0.03 * wander(m.time * 1.3, 5), 'YXZ')); // it lies over the toe of the shoe, and lifts at an edge
  }

  function stand(m: Moment): void {
    const { time, dt } = m;
    const yaw = f.root.rotation.y;
    const turned = Math.abs(wrapAngle(yaw - m.home));
    // What it is about: at the door; or, for as long as somebody speaks with it and until it has come round again, with them. What has slipped is found first.
    const lost = r.loses && t > r.lose && t < r.lift;
    const gone = m.spoken || turned > 0.25;
    away += (clamp(gone && !lost ? 1 : 0) - away) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(away - Math.round(away)) < 0.004) away = Math.round(away);
    out += ((m.spoken && !lost && turned > 0.6 ? 1 : 0) - out) * (1 - Math.exp(-dt * 2.6));
    if (away >= 1) [t, r] = [0, roundOf((round = round + (t > 0 ? 1 : 0)))]; // it begins anew when it is back at the door
    else if (away < 0.5 || lost) t += dt * (lost && m.spoken ? 1.5 : 1);
    if (t > r.end) [t, r] = [t - r.end, roundOf(++round)];
    const at = 1 - away;
    const now = atMoment(r, t);
    const late = atMoment(r, t - 0.11);
    const later = atMoment(r, t - 0.21);
    // A new sheet, while it is spoken with: down, a few words, and up again.
    const line = m.lines > 0 && out > 0.05 ? m.since : 99;
    const again = hold(line, 0, 2.15, 0.5, 0.95) * out;
    const desk = Math.max(now.desk * at, again);
    const taken = Math.max(now.taken * at, hold(line, 0.32, 1.72, 0.2, 0.25) * out);
    const low = now.low * at;
    const w = (seed: number, pace = 1): number => wander(time * pace, seed);
    // Held out for long the arm sinks, and the coat with it, and comes open; then the sheet is jerked up again, too high, and the front pulled shut.
    shown = out > 0.9 && again < 0.05 ? shown + dt : 0;
    const every = 5.2;
    const tires = (ago: number): number => {
      const s = Math.max(0, shown - ago);
      const u = (s % every) / every;
      return u < 0.8 ? (u / 0.8) ** 1.7 : 1 - ramp(u, 0.8, 0.88) * 1.25 + 0.25 * ramp(u, 0.88, 1);
    };
    const [sinks, sinksLate, sinksLater] = [tires(0), tires(0.12), tires(0.22)];
    const bubble = Math.sin(time * 1.9 + 0.9 * Math.sin(time * 0.71)); // it does not breathe: something in it shifts
    const shiver = line < 1.1 ? Math.sin(time * 27) * (1 - line / 1.1) * 0.012 : 0;
    const drop = 0.028 * now.slump * at;
    const wood = now.wood * at;

    // The feet first, then what stands on them, then the hat.
    const way = hips.step(feet.way(f.root), dt);
    const coatWay = coat.step(way, dt);
    const seen = m.me && out > 0.3 ? yaw + clamp(Math.atan2(m.me.x, m.me.z), -0.7, 0.7) : coatWay;
    const hatWay = hat.step(seen, dt);
    const [hipTurn, coatTurn, hatTurn] = [clamp(wrapAngle(way - yaw), -1.1, 1.1), clamp(wrapAngle(coatWay - way), -0.75, 0.75), clamp(wrapAngle(hatWay - coatWay), -0.8, 0.8)];

    const h = f.hunch;
    const pitch = 0.1 * h + 0.05 * now.lean * at + 0.26 * low - 0.04 * out;
    const shifts = 0.035 * out * w(30, 0.42); // its weight, from one shoe to the other
    f.body.position.set(0.02 * w(1, 0.7) + 0.05 * now.ear * at + shifts, f.hip - 0.135 - drop - 0.02 * sinks - 0.29 * low - 0.006 * Math.abs(w(2, 1.3)) - 0.014 * Math.abs(feet.swing), -0.1 + 0.12 * now.lean * at - 0.06 * low - 0.025 * now.away * wood);
    f.body.rotation.set(pitch, hipTurn, 0.022 * w(4, 0.6) - 0.9 * shifts + 0.05 * feet.swing, 'YXZ');
    f.torso.rotation.set(
      0.27 * h + 0.12 * late.lean * at + 0.3 * low + 0.1 * late.desk * at + 0.09 * again - 0.1 * out - 0.08 * late.away * late.wood * at + 0.05 * late.pull * at + 0.012 * bubble + shiver + 0.03 * late.slump * at + 0.085 * sinksLate,
      coatTurn + 0.04 * w(6, 0.5) - 0.16 * late.wood * at * (1 - 0.6 * late.ear) - 0.09 * late.away * late.wood * at,
      0.026 * w(7, 0.55) + 0.035 * sinksLate - 0.05 * late.wood * at + 0.05 * Math.sin(t * 21) * now.slump * (1 - now.pull) * 0.4 * at,
      'YXZ',
    );
    const chest = pitch + f.torso.rotation.x;
    const listening = later.ear * at;
    f.head.rotation.set(
      -chest + 0.06 + 0.2 * later.lean * at * (1 - listening) + 0.3 * later.desk * at + 0.28 * again + 0.45 * low + 0.12 * later.look * at - 0.2 * out * (1 - again) + 0.03 * w(9, 0.8) - 0.04 * later.away * later.wood * at,
      hatTurn + 0.05 * w(10, 0.45) - 0.95 * listening + 0.12 * later.look * at,
      0.035 * w(11, 0.5) + 0.09 * sinksLater + 0.3 * listening + 0.1 * later.look * at,
      'YXZ',
    );
    // The hat comes to the wood, and no farther: the hips give or take the rest.
    const wall = leafAt(m, KNOCK.along, 1.2);
    const face = m.at(1 + FACE.out, FACE.left, 0).sub(m.at(1, 0, 0)).normalize();
    if (late.lean * at > 0.001) {
      const crown = inFigure(f, f.head, V(0, 0.27, 0));
      const brim = 0.26 - 0.05 * listening;
      const gap = crown.sub(wall).dot(face) - brim;
      f.body.position.z += clamp(gap / Math.max(0.4, -face.z), -0.24, 0.24) * late.lean * at;
    }
    feet.stand(f, dt, m.ground, 1 + 0.5 * low);
    for (const [i, panel] of f.skirt.entries()) {
      const side = i ? 1 : -1;
      panel.rotation.set(-pitch * 0.94 + 0.05 * later.lean * at + 0.03 * w(13 + i, 0.9) - 0.5 * low, 0, side * (0.05 + 0.1 * later.slump * (1 - later.pull) * at + 0.16 * low) + 0.02 * w(15 + i, 0.6), 'YXZ'); // it hangs straight, whatever leans in it
    }

    // The hand that knocks, and later holds the sheet.
    const chestAt = (x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z));
    const chestWay = (x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z), true);
    const hang = V(0.44, 0.74 - drop, 0.16 + 0.02 * w(17, 0.8));
    const closed = chestAt(0.05, 0.3, 0.33); // the coat's front, held together
    const page = chestAt(0.03, 0.2, 0.44).lerp(chestAt(0.04, 0.3, 0.36), low); // the sheet's middle; pressed to the coat while it stoops
    const look = V(0, 0.8, -0.6).lerp(chestWay(0, 0.15, -1), low).normalize(); // the way the sheet looks as it is written on: up, to the hat; its face to the coat while it stoops, and the palm behind it
    const top = V(0.12, 0, 1).addScaledVector(look, -V(0.12, 0, 1).dot(look)).normalize();
    const knuckles = leafAt(m, KNOCK.along, KNOCK.up).addScaledVector(face, 0.052 + 0.25 * now.away).add(V(0, 0.09 * now.away, 0));
    const flat = leafAt(m, KNOCK.along - 0.06, KNOCK.up - 0.03).addScaledVector(face, 0.07);
    const pull = Math.max(now.pull * at, 0.75 * out * (1 - again) * (1 - 0.45 * Math.max(0, sinksLater))); // (and while it is looked at, it keeps the coat shut)
    const holds = page.clone().addScaledVector(top, -0.07).addScaledVector(look, -0.15).add(V(0.2, 0, 0)); // (the whole sleeve lies under it, and does not come up through it)
    const left = hang.clone().lerp(knuckles.lerp(flat, now.ear), wood).lerp(closed, pull).lerp(holds, desk);
    const fingers = V(0.1, -1, 0.25)
      .lerp(V(0, 0.8, 0).addScaledVector(face, -0.75 + 0.5 * now.away).lerp(V(0, 1, 0).addScaledVector(face, -0.12), now.ear), wood) // (the sleeve stands up from the elbow, and falls on the door with its cuff: nobody looks for knuckles in it)
      .lerp(chestWay(-0.9, -0.25, 0.25), pull)
      .lerp(V(-0.75, -0.1, 0.65), desk);
    const palm = V(-1, 0, 0.3)
      .lerp(face.clone().negate().add(V(-0.6, 0, 0)), wood)
      .lerp(chestWay(0, 0.1, -1), pull)
      .lerp(look, desk);
    armTo(f, 'L', { at: left, fingers, palm, elbow: V(0.75, -1, -0.3).lerp(V(0.55, -1, 0.05), wood), soft: 0.05 }, dt);

    // The hand that writes. The pencil stands up from it with the sheet on its end; is held out; is at the sheet; or is not there.
    const waits: Hold = { hand: V(-0.34 + 0.012 * w(19, 0.6), 1.27 - drop + 0.014 * w(20, 0.9) - 0.03 * later.away * wood, 0.26), up: 1.2 + 0.03 * w(21, 0.7), left: 0.25 + 0.05 * w(22, 0.5), grip: PENCIL.held };
    const aim = m.me ? Math.atan2(m.me.x + 0.14, m.me.z - 0.5) : 0;
    const shows: Hold = { hand: V(-0.15 + 0.014 * w(23, 0.7), 1.4 + 0.022 * w(24, 0.8) - 0.17 * sinks, 0.56 - 0.03 * sinks), up: 0.56 + 0.035 * w(25, 0.9) - 0.24 * sinksLate, left: clamp(aim, -0.5, 0.5), grip: PENCIL.held };
    const gathers: Hold = { hand: chestAt(-0.14, 0.24, 0.36), up: 1.15, left: -0.75, grip: PENCIL.held };
    const held = between(between(waits, shows, out), gathers, now.pull * at);
    // At the sheet: words from its left edge to its right, line under line; while there is nothing in the hand it writes on just the same.
    const wrote = again > desk - 1e-6 && again > 0 ? line - 0.55 : t - r.scrawl;
    const row = Math.floor(Math.max(0, wrote) / LINE.takes);
    const along = clamp(wrote / LINE.takes - row);
    const side = V().crossVectors(top, look).normalize(); // toward the reader's right, which is its own
    const back = along < LINE.done ? 0 : (along - LINE.done) / (1 - LINE.done); // the hand goes back, and down to the next line, or up again to the first
    const strokes = wrote > 0 && desk > 0.9 && t < r.miss + 0.05 ? 1 : 0;
    const nib = page
      .clone()
      .addScaledVector(side, mix(-0.09, 0.09, along < LINE.done ? along / LINE.done : 1 - ease(back)))
      .addScaledVector(top, 0.09 - 0.03 * mix(row % 5, (row + 1) % 5, ease(back)) + 0.007 * Math.sin(time * 23) * strokes)
      .addScaledVector(look, 0.004 + 0.03 * Math.sin(Math.PI * back) * strokes + 0.05 * (1 - strokes));
    const slant = { up: -0.5, left: 0.75 }; // (low and across: the hand well before the shoulder, not folded up against it)
    const grip = PENCIL.long - PENCIL.writes;
    const writes: Hold = { hand: nib.addScaledVector(toward(slant.up, slant.left), -PENCIL.writes), ...slant, grip };
    let has = between(held, writes, desk);
    // Lost: it looks at its hand, goes down, and feels about on the ground, nearer each time.
    if (fallen) lay = fallen.at.clone();
    if (now.look * at > 0) has = between(has, { hand: chestAt(-0.24, 0.36, 0.42), up: 0.4, left: 0.3, grip }, now.look * at);
    if (low > 0) {
      const near = 1 - ramp(t, r.feel, r.find);
      const pats = t > r.feel && t < r.find ? Math.abs(Math.sin((t - r.feel) * 7.5)) : 0;
      const feels = lay.clone().add(V((0.2 * Math.cos((t - r.feel) * 3.1) + 0.05) * near, 0.035 + 0.05 * pats * near, -0.13 * near * Math.sin((t - r.feel) * 2.3)));
      const down = r.loses ? ramp(t, r.stoop, r.feel + 0.2) * (1 - ramp(t, r.up, r.up + 0.98)) : 0;
      has = between(has, { hand: feels, up: 0.05, left: 1.1, grip }, down * at);
    }
    const pointing = toward(has.up, has.left);
    // The empty hand is looked at, then feels about; and closes on the pencil it has found. The fingers open and come round in their time.
    const empty = lost ? 1 - ramp(t, r.find - 0.05, r.find + 0.3) : 0;
    const down = ramp(low, 0.2, 0.6);
    const [sees, feels] = [empty * ramp(now.look * at, 0.1, 0.7) * (1 - down), empty * down];
    const open = clamp(sees + feels);
    armTo(f, 'R', {
      at: has.hand,
      fingers: pointing.clone().multiplyScalar(1 - open).addScaledVector(V(0.35, 0.35, 0.8), sees).addScaledVector(V(0.15, -0.75, 0.6), feels), // (the pencil comes straight out of the sleeve's end, which goes wherever it points)
      palm: V(1, 0.3, 0).multiplyScalar(1 - open).addScaledVector(V(0.1, 0.75, -0.65), sees).addScaledVector(V(0, -0.6, -0.8), feels),
      elbow: V(-0.75, -1, -0.35),
      soft: 0.05,
    }, dt);

    // The pencil and the sheet, in what truly holds them.
    const inHand = knucklesOf(f, 'R');
    const heldAt = inHand.clone().addScaledVector(pointing, -has.grip);
    const heldTurn = new THREE.Quaternion().setFromUnitVectors(UP, pointing);
    if (lost && t < r.find + 0.12) {
      if (!fallen) fallen = { at: heldAt.clone(), turn: heldTurn.clone(), spin: V(2.2, 1.1, 3.4), for: 0 };
      fallen.for += dt;
      const lie = 0.012 + (m.ground?.(fallen.at.x * f.root.scale.x, fallen.at.z * f.root.scale.z) ?? 0) / f.root.scale.y;
      if (fallen.at.y > lie) {
        const speed = 9.8 * fallen.for;
        fallen.at.add(V(-0.35 * dt, -speed * dt, 0.3 * dt));
        fallen.turn.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(fallen.spin.x * dt, fallen.spin.y * dt, fallen.spin.z * dt)));
        if (fallen.at.y <= lie) {
          fallen.at.y = lie;
          const lies = UP.clone().applyQuaternion(fallen.turn).setY(0);
          fallen.turn.setFromUnitVectors(UP, (lies.lengthSq() < 0.01 ? V(1, 0, 0.3) : lies).normalize());
        }
      }
      const taking = ramp(t, r.find - 0.06, r.find + 0.12);
      pencil.position.copy(fallen.at).lerp(heldAt, taking);
      pencil.quaternion.copy(fallen.turn).slerp(heldTurn, taking);
    } else {
      fallen = null;
      pencil.position.copy(heldAt);
      pencil.quaternion.copy(heldTurn);
    }
    // On the pencil the sheet hangs from the hole and swings; off it, it is in the other hand.
    const through = inHand.clone().addScaledVector(pointing, PENCIL.long - has.grip - 0.045);
    const moved = through.clone().sub(drawnAt).divideScalar(Math.max(dt, 1 / 240));
    drawnAt = through.clone();
    const flatWay = Math.atan2(pointing.x, pointing.z);
    const slow = dt > 0 ? 1 : 0;
    const toAndFro = swing[0].step(clamp(-(moved.x * Math.sin(flatWay) + moved.z * Math.cos(flatWay)) * 0.5 * slow, -0.7, 0.7) + 0.07 * w(27, 1.4), dt);
    const askew = swing[1].step(clamp((moved.x * Math.cos(flatWay) - moved.z * Math.sin(flatWay)) * 0.4 * slow, -0.5, 0.5) + 0.05 * w(28, 1.1), dt);
    const hung = new THREE.Quaternion().setFromEuler(new THREE.Euler(toAndFro - 0.14 * Math.max(0, pointing.y), flatWay, askew, 'YXZ'));
    const read = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, top, look));
    const middle = page.clone().addScaledVector(top, SHEET.h / 2 - SHEET.over);
    sheet.position.copy(through).lerp(middle, taken);
    sheet.quaternion.copy(hung).slerp(read, taken);

    struck.length = 0;
    if (now.away > 0.3) lifted = true;
    else if (lifted && now.away < 0.1 && wood > 0.9 && t < r.listen) {
      lifted = false;
      f.root.updateMatrixWorld(true);
      struck.push({ what: 'wood', at: f.root.localToWorld(leafAt(m, KNOCK.along, KNOCK.up)), force: 0.8 + 0.2 * hash2(SEED, round, Math.floor(t * 4)) });
    }
  }

  return {
    struck,
    pose(m) {
      const was = m.k < 0.999 ? joints.map((j) => j.quaternion.clone()) : null;
      const [bodyAt, bodyTurn] = [f.body.position.clone(), f.body.quaternion.clone()];
      if (m.n > 0) sit(m);
      else stand(m);
      if (!was) return;
      // Part of the way into it: from how anybody stands.
      const k = ease(m.k);
      f.body.position.lerpVectors(bodyAt, f.body.position.clone(), k);
      f.body.quaternion.copy(bodyTurn.slerp(f.body.quaternion, k));
      joints.forEach((j, i) => j.quaternion.copy(was[i].slerp(j.quaternion, k)));
    },
  };
}
