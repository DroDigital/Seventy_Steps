/**
 * Father Iwanicki at his wall (docs/those_who_wait/iwanicki.md): on both knees before it, with a light on it, as he has knelt all his life; but he is laying bricks. He sits
 * back on his heels to look, takes a brick from his left, turns it over and butters it with two strokes, rises on his knees, sets it, and knocks it level with the butt of the
 * trowel, twice, and a third time softer. Then one of three things: he takes the lantern down and leans low, his head on one side, to see along the string by it; or he
 * straightens his back, a fist in the small of it, and looks up to where the roof is missing; or he wipes his brow with his arm. And when it is right he says a sentence out of
 * his book under his breath, and corrects one word of it.
 *
 * Somebody comes: he lifts the trowel as another man lifts his hat, and finishes the brick. Spoken with, he finishes it all the same (the mortar does not wait), lays the
 * trowel by, gets up, wipes his hands on the cassock and hears them out; and once he has been given the cross, it lies in his palm, and he looks at its chain. After "the
 * wall" he sits by the church door on the bricks that are left, the lantern under the place where four new ones are. After "the bullets" he goes on with the wall, there are
 * things on it, and a hand goes to his collar, for the cross is under it.
 *
 * The body is a recorded one (motion/): `atTheWall` reaches down to its left, strokes, and leans out over a wall; `onHeels` sits back; `kneelingDown` goes down, and played
 * backward gets up; `hearingOut` stands and listens. What his hands do, where his eyes go, his back, and the bricks are made here.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { part, type Figure } from '../figures';
import { thing } from '../personThings';
import { BARE } from './bareStage';
import { partWay, toward } from './blend';
import { BRICK, brickParts, BUCKET, bucketForm, cartridgeBox, COURSE, crossForm, FILL_FROM, fillForm, FRONT, GIVEN, LAMP, letterBook, loadForm, MORTAR_AT, patchForm, PILE, SEAT, seatForm, SLOTS, STRING, stringForm, TOP, TROWEL, trowelForm, WALL, wallForm } from './brickwork';
import { Company } from './company';
import { Gaze } from './gaze';
import type { Moment, PersonAct, Struck } from './index';
import { armsAsTaken, asTaken, kneelTo } from './kneel';
import { LANTERN, lanternForm } from './lantern';
import { clamp, ease, Follower, hold, inFigure, legTo, mix, ramp, V, wander } from './limbs';
import { atTheWall } from './motion/atTheWall';
import { hearingOut } from './motion/hearingOut';
import { kneelingDown } from './motion/kneelingDown';
import { onHeels } from './motion/onHeels';
import { Join, Take, toAndFro, turnJoint, type Three } from './takes';
import { basis, beyond, goes as moves, handOf, open, reach, type Hand } from './touch';
import { Tread, type Print, type Stance } from './tread';

const SEED = 1931;
const NEAR = 6.5; // metres: somebody has come, and is greeted
/** His standings, by their order in data/placePeople/iwanicki.ts; in any other he is at his wall, as he was found. */
const [SITS, BULLETS, CROSS] = [0, 1, 2];
const AWAY = 32; // metres from which nobody sees that the wall has been begun again
const KNEES = { R: V(-0.2, 0.055, 0.17), L: V(0.135, 0.055, 0.24) } as const; // where the going down leaves them
const ANKLES = { R: V(-0.16, 0.2, -0.2), L: V(0.14, 0.15, -0.13) } as const;
const TUCKED = 1.2;
const FLAME = 0.1; // metres over the lantern's foot
const LAMP_POWER = 1.1; // (1.35 until 2027-01-02: at an arm's length it took the black out of his cassock)

/** When each thing of one round is begun, in seconds from its start. */
interface Round {
  pick: number; // he goes for a brick
  has: number; // his hand is closed on it
  up: number;
  turned: number; // it lies in his palm, its bed up
  dip: number;
  first: number; // the two strokes
  second: number;
  over: number; // it is turned back, and he rises with it
  set: number; // it lies where it belongs
  knock: number;
  beat: number;
  soft: number; // the third
  done: number;
  kind: 'lamp' | 'back' | 'brow'; // what comes after it is laid
  lamp: number; // he takes the lantern (or does the other thing: until `back`)
  along: number; // and goes along the string with it
  back: number; // and it stands again
  says: number;
  wrong: number; // that was not the word
  again: number;
  end: number;
  work: Work;
}
/** A brick from the pile; one that he takes up again, because it does not please him; or none: mortar into the joint between the two sides, and a brick there knocked level. */
type Work = 'lays' | 'again' | 'fills';

export function roundOf(c: number, work: Work = 'lays'): Round {
  let [i, t] = [0, 0];
  const some = (least: number, more = 0): number => (t += least + more * hash2(SEED, c, i++));
  const beat = 0.46 + 0.07 * hash2(SEED, c, 40);
  const dealt = hash2(SEED, c, 41);
  const kind = c === 0 || c % 3 === 0 ? 'lamp' : dealt < 0.55 ? 'back' : 'brow'; // (the string is seen along often enough to be the thing he is known by)
  const after = (): Pick<Round, 'beat' | 'soft' | 'done' | 'lamp' | 'along' | 'back' | 'says' | 'wrong' | 'again' | 'end'> => ({
    beat, soft: some(2 * beat + 0.22), done: some(0.55), lamp: some(0.5, 0.4), along: some(kind === 'lamp' ? 1.35 : 1.1), back: some(kind === 'lamp' ? 3.3 : kind === 'back' ? 3.2 : 1.5, 1.2),
    says: some(kind === 'lamp' ? 1.5 : 0.7, 0.3), wrong: some(1.9, 0.6), again: some(0.85, 0.3),
    end: some(1.7, 0.9),
  });
  if (work === 'fills') {
    const looks = some(0.9, 1.6);
    return { kind, work, pick: looks, has: looks, up: looks, turned: some(0.5), dip: some(0.95, 0.15), first: some(1.05), second: some(1.0, 0.2), over: some(1.05), set: some(0.5), knock: some(0.75, 0.2), ...after() };
  }
  return {
    kind, work,
    pick: some(0.7, 1.1), has: some(1.55), up: some(1.0), turned: some(0.9, 0.3), dip: some(0.95, 0.15), first: some(0.75), second: some(0.85, 0.12), over: some(0.95), set: some(1.75, 0.2),
    knock: some(0.75, 0.2), ...after(),
  };
}

type Way = 'work' | 'rise' | 'stand' | 'kneel';
const RISE = { lays: 1.75, takes: 3.0, turns: 0.6 } as const; // seconds: the trowel is laid by; he gets up; and before he goes down again he collects himself

export function iwanicki(f: Figure): PersonAct {
  const wall = new Take(atTheWall);
  const heels = new Take(onHeels);
  const down = new Take(kneelingDown);
  const hears = new Take(hearingOut);
  const joined = new Join(0.75);
  const tread = new Tread(0.42, 0.06, 0.24);

  // What he works with stands in the world and not on him: it hangs from his root for the drawing's sake, and is set back to its place in every picture.
  const site = new THREE.Group();
  f.root.add(site);
  const wallStands = new THREE.Group(); // (in the church it is the church's: `sc_new_wall`)
  site.add(wallStands);
  part(f, wallStands, wallForm(), 'sand');
  part(f, wallStands, stringForm(), 'cloth');
  wallStands.visible = BARE.on;
  const bucket = thing(f, site, 'mortar_bucket', () => [[bucketForm(), 'stone']]);
  bucket.position.copy(BUCKET.at);
  bucket.rotation.y = BUCKET.yaw;
  const fill = part(f, site, fillForm(), 'sand'); // what he has put into the joint between the two sides
  fill.position.x = FILL_FROM;
  fill.visible = false;
  const bricks = PILE.map((_, i) => brickParts(f, site, i));
  const lies: (number | 'pile' | 'hand')[] = PILE.map(() => 'pile'); // a slot in the wall, or not yet
  // After "the bullets" there are two things more on it.
  const given = new THREE.Group();
  site.add(given);
  part(f, given, cartridgeBox(), 'cloth');
  part(f, given, letterBook(), 'cloth');
  // And after "the wall" none of that is there, but the seat and four bricks in the church's own wall.
  const porch = new THREE.Group();
  f.root.add(porch);
  part(f, porch, seatForm(), 'sand');
  const patch = part(f, porch, patchForm(), 'sand');
  const spent = thing(f, porch, 'mortar_bucket', () => [[bucketForm(), 'stone']]); // scraped out, beyond the bricks that are left
  spent.position.set(0.8, BUCKET.at.y, -0.06);
  spent.rotation.y = 0.9;
  const cross = part(f, f.root, crossForm(), 'stone');
  cross.scale.setScalar(1.35); // (at the size it has it is a grey dot, and it is what he looks at)
  const trowel = new THREE.Group();
  f.root.add(trowel);
  thing(f, trowel, 'trowel', () => {
    const { handle, steel } = trowelForm();
    return [[handle, 'wood'], [steel, 'stone']];
  });
  const load = part(f, trowel, loadForm(), 'sand'); // the mortar on it
  load.visible = false;
  const lantern = new THREE.Group();
  f.root.add(lantern);
  const { iron, glass } = lanternForm();
  part(f, lantern, iron, 'wood');
  part(f, lantern, glass, 'cloth', 1);

  let inHisHand = 0; // the lantern: 0 to 1
  const flame = { at: new THREE.Vector3(), power: 1 }; // the lantern's, as the land has it
  const struck: Struck[] = [];
  const gaze = new Gaze(1.25, 0.88);
  const company = new Company(SEED, NEAR, 4);
  const [bowing, reaching, sinking, facingWay, swingX, swingZ] = [new Follower(0.8, 1), new Follower(0.9, 1), new Follower(0.62, 0.95), new Follower(0.7, 1, true), new Follower(1.35, 0.12), new Follower(1.5, 0.12)];
  let way: Way = 'work';
  let u = 0; // seconds into it
  let round = 0;
  let r = roundOf(0);
  let t = 0;
  let base: { x: number; z: number } | null = null;
  let seen = -1; // as `company` has it
  let alone = 99;
  let hail = -1; // seconds since the trowel went up to greet somebody; -1: it is not up
  let hailed = false; // whoever is there has been greeted
  let segment = '';
  let short = 0; // metres that what he reaches for is farther off than an arm is long
  const was: { L?: Hand; R?: Hand } = {}; // what his hands were at when he left off
  let extraWas = 0;
  let alarm = 0; // 0 to 1: something is fought close by, and he has left off for it, the brick in his hand
  let faced = 0;
  let gesture = 0;
  let rubbing = 0;
  let prints: Stance | null = null; // where getting up leaves his feet: he stands on them there
  let holdsIt = 0; // seconds he has had the cross while he stood
  let begun = false;

  const inHand = (): number => lies.indexOf('hand');
  const laid = (): number => lies.filter((x) => typeof x === 'number').length;
  let whence = V(); // where the brick he has in hand was
  let filled = 0; // how often he has gone over the joint: then it is full
  /** What he does next. When all he can reach is laid the wall grows no more tonight: he fills its joint, and every fourth time takes a brick up again. */
  const nextWork = (): Work => (laid() < SLOTS.length ? 'lays' : ++since % 4 === 0 ? 'again' : 'fills');
  let since = 0;
  const REACHES = 0.72; // as much of the joint as the trowel comes to from where he kneels: the rest is for another night
  const NEAR_TOP = SLOTS.length - 3; // the first of the three on his own side of the upper course
  /** Nothing is in the air: he may leave it as it is. */
  const free = (): boolean => t < r.pick || (r.work === 'fills' && t < r.turned - 0.4) || (t > r.done && t < r.lamp) || t > r.back + 0.8;

  /** The recorded body for this moment of the round: hips (x, z), lean, chest, head; carried over from one stretch of the recording to another. */
  function body(m: Moment): { hips: Three; lean: Three; chest: Three; head: Three } {
    let now: { name: string; take: Take; at: number };
    const quick = (from: number, to: number, a: number, b: number): number => mix(a, b, clamp((t - from) / (to - from)));
    if (t < r.pick) now = { name: 'heels', take: heels, at: toAndFro(m.time * 0.7, 2.6) };
    else if (r.work === 'fills' && t < r.dip) now = { name: 'butter', take: wall, at: quick(r.pick, r.dip, 4.95, 6.2) };
    else if (r.work === 'fills' && t < r.done) now = { name: 'set', take: wall, at: t < r.first ? quick(r.dip, r.first, 8.3, 9.25) : 9.25 + 0.14 * (t - r.first) };
    else if (r.work === 'again' && t < r.up + 0.3) now = { name: 'set', take: wall, at: quick(r.pick, r.up, 8.6, 9.6) };
    else if (t < r.up + 0.7) now = { name: 'pick', take: wall, at: t < r.has ? quick(r.pick, r.has, 0.45, 2.0) : quick(r.has, r.up + 0.7, 2.0, 3.65) };
    else if (t < r.over) now = { name: 'butter', take: wall, at: quick(r.up + 0.7, r.over, 4.95, 7.6) };
    else if (t < r.done) now = { name: 'set', take: wall, at: t < r.set ? quick(r.over, r.set, 7.75, 9.25) : 9.25 + 0.8 * (t - r.set) };
    else if (t < r.back + 0.5 && r.kind === 'lamp') now = { name: 'sight', take: wall, at: 10.4 + 0.45 * (t - r.done) };
    else now = { name: 'heels', take: heels, at: toAndFro(m.time * 0.7, 2.6) };
    const { take, at } = now;
    const v = joined.step([...take.at('hips', at), ...take.at('lean', at), ...take.at('chest', at), ...take.at('head', at)], m.dt, now.name !== segment);
    segment = now.name;
    return { hips: v.slice(0, 3) as Three, lean: v.slice(3, 6) as Three, chest: v.slice(6, 9) as Three, head: v.slice(9, 12) as Three };
  }

  /** The head, by where it looks in the figure's frame; ahead and a little down, where there is nothing to look at. */
  const looks = (at: THREE.Vector3 | null, tilt: number, dt: number, nod = 0, shake = 0): void => gaze.look(f, at ?? gaze.eyes(f).add(inFigure(f, f.torso, V(0, -0.5, 1), true)), dt, { tilt, nod, shake });

  /** A point of his place in the figure's frame, and the other way about. */
  const here = (p: THREE.Vector3): THREE.Vector3 => p.clone().applyQuaternion(site.quaternion).add(site.position);

  /** Puts trowel and lantern where they are: `held` 0 (it lies, or stands) to 1 (in the hand). */
  function tools(m: Moment, trowelHeld: number, lanternHeld: number, stands: THREE.Vector3): void {
    const right = handOf(f, 'R');
    const inFist = basis(V().crossVectors(right.thumb, right.palm), right.thumb); // the blade's flat as the palm goes
    const lying = here(laidBy());
    const tips = Math.atan2(over(-0.2) - over(LAID_BY), 0.2); // (on two bricks of two heights it lies askew)
    const laidDown = site.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - tips, Math.PI / 2 - 0.25, 0, 'YXZ')));
    trowel.position.copy(lying).lerp(right.at, trowelHeld);
    trowel.quaternion.copy(laidDown).slerp(inFist, trowelHeld);
    const left = handOf(f, 'L');
    const foot = here(stands).add(V(0, LANTERN.hangs, 0));
    const hung = left.at.clone().add(V(0, 0.005, 0));
    inHisHand = lanternHeld;
    lantern.position.copy(foot).lerp(hung, lanternHeld);
    const [sx, sz] = [swingX.step(lantern.position.x, m.dt) - lantern.position.x, swingZ.step(lantern.position.z, m.dt) - lantern.position.z];
    lantern.rotation.set(clamp(-sz * 2.2, -0.35, 0.35) * lanternHeld, 0, clamp(sx * 2.2, -0.35, 0.35) * lanternHeld);
  }

  /** At the wall, on his knees. */
  function works(m: Moment, trowelHeld = 1): void {
    const { dt, time } = m;
    const w = (seed: number, pace = 1): number => wander(time * pace, seed);
    const b = body(m);
    const taking = inHand();
    const slot = SLOTS[goes];
    const source = taking >= 0 ? whence : fetches();
    const [fills, again] = [r.work === 'fills', r.work === 'again'];
    const breath = Math.sin(time * 1.55 + 0.5 * w(1, 0.3));

    // How high he is on his knees: back on the heels to look, to butter and to speak; up to reach.
    const wants = alarm > 0.3 ? Math.max(0.6, sinking.at) : way === 'kneel' ? (u < RISE.turns + RISE.takes - 0.5 ? 1 : 0.45) : way !== 'work' ? 0 : t < r.pick + 0.2 ? 1 : t < r.up ? (again ? 0 : 0.55) : fills && t > r.dip && t < r.done ? 0 : t < r.over ? 0.92 : t < r.done ? 0 : t < r.back ? (r.kind === 'lamp' ? 0.5 : r.kind === 'back' ? 0.12 : 1) : 1;
    const sit = clamp(sinking.step(wants, dt), -0.05, 1.05);
    const sights = r.kind === 'lamp' ? hold(t, r.lamp + 0.7, r.back - 0.5, 1.2, 1.0) : 0;
    const spine = way === 'work' && r.kind === 'back' ? hold(t, r.lamp + 0.5, r.back, 1.1, 0.9) : 0; // the back is straightened
    const brow = way === 'work' && r.kind === 'brow' && m.n !== BULLETS ? hold(t, r.lamp + 0.3, r.back - 0.1, 0.75, 0.75) : 0;
    const collar = way === 'work' && r.kind === 'brow' && m.n === BULLETS ? hold(t, r.lamp + 0.3, r.back + 0.4, 0.9, 0.9) : 0;
    const go = ease(clamp((t - r.along) / (r.back - 1.1 - r.along)));
    const lets = way === 'work' ? 1 : way === 'rise' ? 1 - ramp(u, 0, 0.8) : 0; // what he was turned to he turns back from, and does not drop
    const bent = fills ? r.dip : r.over; // from when he is over the wall
    const right = clamp(-slot.x - 0.05, 0, 0.3) * hold(t, bent + 0.3, r.done + 1, 1.2, 1.2) * lets; // for a place far to his right he turns to it, and makes room for the arm
    const leftward = clamp((slot.x - 0.1) / 0.11) * hold(t, bent + 0.5, r.done + 0.9, 1.2, 1.1) * lets; // and for one at his left he brings the right shoulder round
    const middle = (KNEES.R.z + KNEES.L.z) / 2;
    const ahead = mix(b.hips[2] - 0.345 + 0.02, -0.29, sit); // of the knees
    const reaching0 = short > 0 ? Math.max(0, extraWas - 0.004) : 0;
    const extra = reaching.step(way === 'work' || stoops() ? clamp(reaching0 + short * 1.1, 0, 0.4) : 0, dt);
    extraWas = extra;
    const bow = bowing.step(segment === 'set' ? 0.22 : segment === 'sight' ? 0.3 : segment === 'pick' ? 0.8 : 1, dt); // whoever was recorded had a lower wall before them
    f.body.position.set(b.hips[0] - 0.03 * spine + mix(-0.03, 0, sit) + (0.13 - 0.12 * go) * sights + 0.12 * right + 0.07 * leftward + 0.006 * w(2, 0.4), 0.055 + Math.sqrt(Math.max(0.03, f.thigh * f.thigh - ahead * ahead)) - 0.004, middle + ahead + 0.05 * spine);
    f.body.rotation.set(-0.13 * spine + mix(b.lean[0] * bow, 0.03, 0.75 * sit) + 0.25 * extra + 0.22 * sights, b.lean[1] - 0.12 * sights - 0.6 * right + 0.14 * leftward, b.lean[2] + 0.04 * sights, 'YXZ');
    f.torso.rotation.set(-0.3 * spine * (0.85 + 0.15 * Math.sin((t - r.lamp) * 1.7)) + 0.12 * brow + b.chest[0] * bow * (1 - 0.55 * sit) + extra * (1 - 0.8 * sights) + 0.04 * sit + 0.27 * sights - 0.4 * right - 0.018 * breath + 0.03 * bump(t, r.knock) + 0.025 * bump(t, r.knock + r.beat) - 0.05 * hold(t, r.knock - 0.42, r.knock, 0.22, 0.14), b.chest[1] + 0.1 * spine * Math.sin((t - r.lamp) * 1.7 + 0.8) - 0.12 * brow - 0.34 * sights - 0.9 * right + 0.24 * leftward + 0.45 * ease(alarm) * clamp(foeWay, -1, 1) + 0.02 * w(3, 0.5), b.chest[2] + 0.05 * sights, 'YXZ');
    kneelTo(f, 'R', KNEES.R, ANKLES.R, -0.12, TUCKED);
    kneelTo(f, 'L', KNEES.L, ANKLES.L, 0.12, TUCKED);
    f.skirt.forEach((panel, i) => turnJoint(panel, mix(-0.15, -1.1, sit), 0, (i ? 1 : -1) * 0.06));

    // The left hand: the brick, and the lantern.
    const fig = (x: number, y: number, z: number): THREE.Vector3 => here(V(x, y, z));
    const chest = (x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z));
    const knee = (side: 'R' | 'L'): THREE.Vector3 => V(side === 'R' ? -0.235 : 0.23, mix(0.442, 0.332, sit), mix(side === 'R' ? 0.33 : 0.38, 0.15, sit));
    const GRIP = 0.052; // from the knuckles to the middle of the brick they are over
    const take = here(source).add(V(0, GRIP, 0));
    const lay = here(slot).add(V(0, GRIP, 0));
    const palmUp = ramp(t, r.up - 0.1, r.turned) * (1 - ramp(t, r.over + 0.05, r.over + 0.95));
    const lampAt = here(LAMP).add(V(0, LANTERN.hangs, 0));
    const drift = mix(0.36, 0.12, go) + 0.012 * w(6, 1.1);
    const alongAt = fig(drift, TOP + 0.03 + LANTERN.hangs + 0.012 * w(7, 0.9), SLOTS[0].z + 0.05);
    const L: Hand & { palm: THREE.Vector3 } = { at: knee('L'), fingers: V(-0.35, -0.45, 1), palm: V(0, -1, -0.3), elbow: V(1, 0.1, -0.5) };
    const goTo = (k: number, at: THREE.Vector3, fingers: THREE.Vector3, palm: THREE.Vector3, elbow: THREE.Vector3): void => moves(L, k, { at, fingers, palm, elbow });
    const [flat, ahead2] = [V(0, -1, 0.05), V(-0.15 - 0.8 * right, -0.15, 1)];
    if (way === 'work' && fills) goTo(hold(t, r.dip - 0.1, r.done + 0.9, 0.9, 0.9), fig(slot.x + 0.27, over(slot.x + 0.27) + 0.03, WALL_LEAN - 0.05), V(-0.35, -0.1, 1), V(-0.1, -1, 0), V(1, 0.1, -0.4)); // that hand on the wall, and his weight on it
    if (way === 'work') {
      if (!fills) goTo(ramp(t, r.pick + 0.1, r.has - 0.25), take.clone().add(V(0, 0.09 * (1 - ramp(t, r.has - 0.6, r.has - 0.12)), 0)), V(-0.25, -0.3, 1), flat, V(1, 0.3, -0.35));
      const holds = chest(0.1, 0.26, 0.47);
      if (!fills) goTo(ramp(t, r.has + 0.08, r.up + 0.35), holds.clone().add(V(0.02 * w(8, 0.7), 0.012 * w(9, 0.8) - 0.012 * strokes().press, 0)), mixed(V(-0.3, -0.1, 1), V(-0.95, 0.1, 0.45), palmUp), mixed(flat, V(-0.3, 1, -0.1), palmUp), V(1, -0.55, -0.2));
      if (!fills) goTo(ramp(t, r.over + 0.3, r.set - 0.3), lay.clone().add(V(0, 0.1 * (1 - ramp(t, r.set - 0.55, r.set)), -0.03 * (1 - ramp(t, r.set - 0.6, r.set)))), ahead2, V(-1.8 * right, -1, 0.05), V(1, -0.25 + right, -0.2 + 1.5 * right));
      // It is worked down into the mortar, and held while it is knocked; then let go.
      const rubs = fills ? 0 : hold(t, r.set, r.knock - 0.1, 0.2, 0.2);
      L.at.x += 0.007 * rubs * Math.sin((t - r.set) * 15);
      const lamp = r.kind === 'lamp' ? 1 : 0;
      goTo(lamp * ramp(t, r.done, r.lamp + 0.95), lampAt.clone().add(V(0.02, 0.05 * (1 - ramp(t, r.lamp + 0.6, r.lamp + 0.95)), -0.02)), V(-0.4, -0.2, 0.9), V(-0.2, -1, -0.1), V(1, 0.2, -0.3));
      goTo(lamp * ramp(t, r.lamp + 1.0, r.along + 0.35), alongAt, V(-0.4, -0.2, 0.9), V(-0.2, -1, -0.2), V(0.8, -1, 0.3));
      goTo(lamp * ramp(t, r.back - 1.1, r.back - 0.05), lampAt.clone().add(V(0, 0.03 * (1 - ramp(t, r.back - 0.3, r.back)), 0)), V(-0.4, -0.2, 0.9), V(-0.2, -1, -0.1), V(1, 0.2, -0.3));
      if (!lamp && !fills) goTo(ramp(t, r.done, r.done + 1.1), knee('L'), V(-0.35, -0.45, 1), V(0, -1, -0.3), V(1, 0.1, -0.5));
      const spineAt = (x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z), true);
      goTo(hold(t, r.lamp - 0.1, r.back + 0.3, 0.55, 0.9) * (r.kind === 'back' ? 1 : 0), chest(0.4, 0.08, 0.02), spineAt(-0.1, -0.7, -0.3), spineAt(-1, 0, 0), spineAt(1, 0, -0.6)); // round by his side
      goTo(spine, chest(0.1, 0.03, -0.2), spineAt(-0.95, 0.15, 0.1), spineAt(0, 0.1, -1), spineAt(1, -0.1, -0.45)); // the fist's back in the small of his own
      goTo(collar, chest(0.02, 0.4 + 0.012 * Math.sin(t * 2.1), 0.19), spineAt(-0.75, 0.6, 0.1), spineAt(-0.1, 0, -1), spineAt(1, -0.9, 0.2));
      goTo(lamp * ramp(t, r.back + 0.15, r.back + 1.25), knee('L'), V(-0.35, -0.45, 1), V(0, -1, -0.3), V(1, 0.1, -0.5));
    }
    if (way === 'work') was.L = { ...L, at: L.at.clone() };
    else if (way === 'rise' && was.L) moves(L, 1 - ramp(u, 0, 1.1), was.L); // (whatever it was at)
    reach(f, 'L', L, both ? undefined : dt);
    open(f, 'L', taking >= 0 ? -1.2 : lanternHeld() > 0.5 ? 0.3 : -0.7 - 0.7 * ramp(t, r.pick, r.pick + 0.6) * (t < r.has ? 1 : 0));
    open(f, 'R', trowelHeld > 0.5 ? 0.3 : -0.6);

    // The brick, in it or where it lies.
    const left = handOf(f, 'L');
    if (taking >= 0) {
      const { brick, mortar } = bricks[taking];
      const back = site.quaternion.clone().invert();
      const held = left.at.clone().addScaledVector(left.palm, GRIP).sub(site.position).applyQuaternion(back);
      const turn = back.clone().multiply(basis(left.thumb.clone().negate(), left.palm.clone().negate()));
      const from = ramp(t, r.has, r.has + 0.3);
      const to = ramp(t, r.set - 0.22, r.set);
      brick.position.copy(source).lerp(held, from).lerp(V(slot.x, slot.y + 0.012 * (1 - settled()), slot.z), to);
      if (to >= 1) brick.position.x += 0.007 * Math.sin((t - r.set) * 15) * hold(t, r.set, r.knock - 0.1, 0.2, 0.2);
      brick.quaternion.setFromEuler(new THREE.Euler(0, again ? 0 : PILE[taking].yaw, 0)).slerp(turn, from).slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05 * (1 - settled()), 0, 0.045 * (1 - settled()))), to);
      const spread = strokes();
      mortar.visible = spread.covered > 0.02;
      mortar.scale.set(Math.max(0.05, spread.covered), 1, 1);
      mortar.position.x = (BRICK.long / 2) * 0.94 * (1 - spread.covered);
    }

    // The right hand: the trowel. On the knee, in the mortar, over the brick, and its butt on it.
    const R: Hand & { thumb: THREE.Vector3 } = { at: knee('R').add(V(0, 0.035, 0)), fingers: V(0.55, -0.5, 0.7), thumb: V(0.5, 0.25, 0.8), elbow: V(-1, 0.1, -0.5) };
    const goesTo = (k: number, at: THREE.Vector3, fingers: THREE.Vector3, thumb: THREE.Vector3, elbow: THREE.Vector3): void => moves(R, k, { at, fingers, thumb, elbow });
    const aside = V(-1, -0.3, -0.3);
    if (way === 'work') {
      // Into the mortar: the blade goes under it, and comes up with some.
      const dips = (t - r.turned) / (r.dip - r.turned);
      const scoop = V(mix(0.02, 0.1, ramp(dips, 0.45, 0.85)), 0.05 * ramp(dips, 0.6, 1), 0);
      const dipThumb = mixed(V(0.05, -0.32, 0.95), V(0.2, -0.08, 0.97), ramp(dips, 0.45, 0.95));
      goesTo(ramp(t, r.turned - 0.45, r.turned + 0.3) * (1 - ramp(t, r.dip, r.first - 0.1)), here(MORTAR_AT).add(scoop).addScaledVector(dipThumb.clone().normalize(), -TROWEL.blade), V(0.12, -0.92, 0.2), dipThumb, V(-1, 0.4, -0.5));
      // Along the brick, from him outward, twice, the blade tilted into its way.
      const s = strokes();
      if (fills) { // into the joint and along it, from his right to his left, the flat of the blade after the mortar
        const blade = V(0.72, -0.34, 0.6).normalize();
        const joint = here(V(slot.x + mix(-0.13, 0.13, s.along), TOP + 2 * COURSE + 0.012 + s.lift, WALL.z));
        goesTo(ramp(t, r.dip + 0.05, r.first) * (t < r.knock ? 1 : 0), joint.addScaledVector(blade, -TROWEL.blade), V(0.35, -0.55, 0.75), blade, V(-1, 0.15, -0.45));
      } else {
        const brickAt = left.at.clone().addScaledVector(left.palm, GRIP + BRICK.high / 2 + 0.016);
        const long = left.thumb.clone().negate();
        const blade = V(0.95, -0.06, 0.12).normalize();
        goesTo(ramp(t, r.dip + 0.05, r.first) * (t < r.set ? 1 : 0), brickAt.clone().addScaledVector(long, mix(0.1, -0.1, s.along)).add(V(0, s.lift, 0)).addScaledVector(blade, -TROWEL.blade), V(0.3, 0.12, 0.95), blade, V(-1, -0.15, -0.4));
      }
      // Then it is carried clear of him, out on his right, while the other hand sets the brick.
      if (!fills) goesTo(ramp(t, r.over - 0.1, r.over + 0.6) * (1 - ramp(t, r.done, r.done + 0.9)), chest(-0.3, 0.14, 0.4), V(0.2, -0.25, 0.95), V(0.35, 0.75, 0.4), aside);
      // Turned in the fist: the handle down, and knocks.
      const k = knocks();
      const top = here(slot).add(V(0.03 - 0.08 * leftward, BRICK.high / 2 + TROWEL.butt + k.up, 0.0));
      goesTo(ramp(t, r.over + 0.7, r.knock - 0.25) * (1 - ramp(t, r.done, r.done + 0.9)), top, V(0.35, -0.35 - 0.6 * k.up, 0.85), V(-0.05, 0.95, 0.3 - 0.8 * k.up), V(-1, 0.2, 0.1));
      // While he sees along the string that hand is on the wall, and has his weight.
      goesTo(sights, fig(-0.4, over(-0.4) + 0.055, WALL_LEAN), V(0.15, -0.1, 1), V(0.6, 0.25, 0.4), V(-1, 0.2, -0.3));
      // His brow, with the sleeve: the hand with the trowel goes by over it.
      const past = Math.sin(Math.PI * clamp((t - r.lamp - 0.9) / Math.max(0.5, r.back - r.lamp - 1)));
      goesTo(r.kind === 'brow' ? hold(t, r.lamp - 0.1, r.back + 0.35, 0.6, 0.6) : 0, chest(-0.35, 0.3, 0.6), V(0.4, 0.2, 0.9), V(0, 0.9, 0.3), V(-1, -0.3, -0.2)); // (it goes up, and comes down, before him and not through him)
      goesTo(brow, inFigure(f, f.head, V(0.06 + 0.06 * past, 0.2, 0.29)), inFigure(f, f.torso, V(0.9, 0.35, -0.1), true), V(-0.2, 0.9, -0.2), V(-1, 0.2, 0.6));
      // The words, beaten with the trowel; and what was wrong is waved off.
      const word = Math.max(0, Math.sin((t - r.says) * 4.4)) * hold(t, r.says, r.wrong, 0.4, 0.3) + 1.2 * Math.max(0, Math.sin((t - r.again) * 3.6)) * hold(t, r.again, r.again + 1.2, 0.2, 0.3);
      goesTo(0.75 * hold(t, r.says - 0.2, r.end - 0.2, 0.9, 0.9), chest(-0.2, 0.25, 0.4).add(V(-0.08 * wave(), 0.055 * word, 0.03 * word)), V(0.35, 0.05, 0.9), V(0.45, 0.6, 0.55), V(-1, -0.7, -0.3));
    } else {
      if (way === 'rise' && was.R) moves(R, 1 - ramp(u, 0.05, 1.0), was.R);
      if (way === 'rise') goesTo(0.85 * hold(u, 0.05, 1.3, 0.5, 0.6), V(-0.42, 0.5, 0.38), V(0.1, -0.4, 0.9), V(0.4, 0.5, 0.7), V(-1, 0, -0.4)); // round by his right, not through him
      goesTo((way === 'rise' ? ramp(u, 0.5, 1.35) : ramp(u, RISE.turns + RISE.takes - 0.4, RISE.turns + RISE.takes + 0.35) * (1 - ramp(u, RISE.turns + RISE.takes + 0.55, RISE.turns + RISE.takes + RISE.lays))) , here(laidBy()).add(V(0, 0.028, 0)), V(0.12, -0.3, 1), V(1, 0.05, 0.25), V(-1, 0.2, -0.4));
    }
    // What is on the trowel: as much as it comes up with, and less with every stroke.
    const spread = strokes();
    const carries = way === 'work' ? ramp((t - r.turned) / (r.dip - r.turned), 0.5, 0.9) * (1 - spread.covered) : 0;
    load.visible = carries > 0.03;
    load.scale.set(0.6 + 0.4 * carries, 0.55 + 0.45 * carries, Math.max(0.05, carries));
    fill.visible = filled + (fills ? spread.covered : 0) > 0.05 && way !== 'stand';
    fill.scale.x = Math.max(0.02, Math.min(1, (filled + (fills && t < r.done ? spread.covered : 0)) / 4) * REACHES);
    if (way === 'work') was.R = { ...R, at: R.at.clone() };
    // Something is fought close by: the trowel before his breast, whatever the other hand has.
    goesTo(0.9 * ease(alarm), chest(-0.12, 0.27, 0.36), V(0.5, 0.35, 0.8), V(0.2, 0.95, 0.35), V(-1, -0.7, -0.2));
    // As another man lifts his hat.
    const greets = hail >= 0 ? hold(hail, 0.25, 2.65, 0.55, 1.1) : 0;
    const mine = inFigure(f, f.head, V(-0.2, 0.17, 0.1));
    goesTo(greets, mine.add(V(-0.03, 0.05 * Math.sin(Math.PI * clamp((hail - 0.6) / 1)), 0)), V(0.4, 0.75, 0.3), V(-0.1, 0.95, 0.2), V(-1, -0.6, 0.1));
    reach(f, 'R', R, both ? undefined : dt);
    tools(m, trowelHeld, lanternHeld(), LAMP);

    // His eyes: on what his hands are at, and a little before them; along the string; up, for a word; or on whoever has come.
    let at = fig(0.05, TOP, WALL_LEAN);
    const sees = (from: number, to: number, p: THREE.Vector3): void => {
      if (t >= from && t < to) at = p;
    };
    if (!fills) sees(r.pick - 0.25, r.has + 0.25, here(source));
    if (!fills) sees(r.has + 0.25, r.turned - 0.1, left.at);
    sees(r.turned - 0.1, r.dip - 0.05, here(MORTAR_AT));
    sees(r.dip - 0.05, r.over + 0.1, fills ? here(slot) : left.at.clone().addScaledVector(left.palm, 0.08));
    sees(r.over + 0.1, r.done + 0.1, here(slot));
    if (r.kind === 'lamp') {
      sees(r.done + 0.1, r.along - 0.1, lampAt);
      sees(r.along - 0.1, r.back - 0.9, fig(drift - 0.45, STRING - 0.03, FRONT));
      sees(r.back - 0.9, r.back + 0.3, lampAt);
    } else if (r.kind === 'back') sees(r.lamp + 0.4, r.back + 0.1, fig(0.5 - 0.4 * ramp(t, r.along + 0.8, r.back), 3.4, 2.2)); // where a roof was
    else sees(r.lamp, r.back + 0.3, m.n === BULLETS ? here(GIVEN) : fig(-0.1, 0.25, 0.5));
    sees(r.back + 0.3, r.says + 0.4, m.n === BULLETS && round % 2 ? here(GIVEN) : here(slot));
    sees(r.says + 0.4, r.wrong, fig(0.3, 1.25, 1.6));
    sees(r.wrong, r.wrong + 0.7, fig(-0.4, 0.5, 0.9));
    sees(r.wrong + 0.7, r.end - 0.3, fig(0.2, 1.3, 1.6));
    const shake = 0.16 * wave();
    if (m.me && (greets > 0.05 || (m.spoken && way === 'work') || glances(m))) at = m.me;
    if (alarm > 0.15 && foeOf(m)) at = foeOf(m)!;
    const nods = 0.09 * hold(t, r.again + 0.1, r.again + 1.1, 0.25, 0.4) + (hail >= 0 ? 0.2 * hold(hail, 0.75, 1.6, 0.35, 0.45) : 0) + 0.05 * bump(t, r.knock) + 0.05 * bump(t, r.knock + r.beat);
    looks(at, 0.12 * sights + 0.09 * wave() + 0.05 * w(12, 0.4) - 0.12 * brow, dt, nods + 0.05 * company.nods(), shake);

    // What is out of reach of an arm: the body goes after it.
    short = way === 'work' && t > r.pick && t < (r.kind === 'lamp' ? r.back + 0.4 : r.done) ? Math.max(beyond(f, 'L', L.at), beyond(f, 'R', R.at)) : stoops() ? beyond(f, 'R', R.at) : 0;
  }

  /** How high the wall stands at `x`, with what he has laid. */
  const over = (x: number): number => Math.max(TOP, ...SLOTS.filter((slot, i) => lies.includes(i) && Math.abs(slot.x - x) < BRICK.long / 2).map((slot) => slot.y + BRICK.high / 2), x > SLOTS[SLOTS.length - 3].x + BRICK.long / 2 ? TOP + 2 * COURSE : x > SLOTS[0].x + BRICK.long / 2 ? TOP + COURSE : TOP);
  /** Where the trowel is laid while he talks: on the wall, at his right hand. */
  const LAID_BY = -0.42;
  const laidBy = (): THREE.Vector3 => V(LAID_BY, over(LAID_BY) + 0.022, SLOTS[0].z - 0.015);
  /** Over to the wall, where the trowel is laid by, or taken up again. */
  const stoops = (): boolean => (way === 'rise' ? u > 0.4 && u < 1.45 : way === 'kneel' && u > RISE.turns + RISE.takes - 0.3 && u < RISE.turns + RISE.takes + 0.7);
  const WALL_LEAN = SLOTS[0].z - 0.02;
  const mixed = (a: THREE.Vector3, b: THREE.Vector3, k: number): THREE.Vector3 => a.clone().lerp(b, k);
  const bump = (x: number, at: number): number => (x > at && x < at + 0.4 ? Math.exp(-(x - at) * 14) : 0);
  const wave = (): number => hold(t, r.wrong, r.wrong + 0.85, 0.15, 0.25) * Math.sin((t - r.wrong) * 9.5);
  const settled = (): number => 0.35 * ramp(t, r.set, r.knock - 0.05) + 0.3 * ramp(t, r.knock, r.knock + 0.03) + 0.25 * ramp(t, r.knock + r.beat, r.knock + r.beat + 0.03) + 0.1 * ramp(t, r.soft, r.soft + 0.03);
  const lanternHeld = (): number => (r.kind === 'lamp' ? 1 : 0) * ramp(t, r.lamp + 0.93, r.lamp + 1.0) * (1 - ramp(t, r.back - 0.04, r.back + 0.03));
  /** With somebody there he looks over now and then, when a brick is laid. */
  const glances = (m: Moment): boolean => seen > 3 && !!m.me && ((t > r.done && t < r.done + 0.7) || (t > r.back + 0.5 && t < r.back + 1.6) || (t > r.up && t < r.up + 0.8 && round % 2 === 0));

  /** The two strokes: how far along the brick, how high over it, how much of it is covered, and how hard he bears on it. */
  function strokes(): { along: number; lift: number; covered: number; press: number } {
    const [a, b] = [(t - r.first) / (r.second - r.first), (t - r.second) / (r.over - 0.12 - r.second)];
    const one = b < 0 ? a : b;
    const along = ramp(one, 0.02, 0.62) * (1 - ramp(one, 0.7, 1) * (b < 0 ? 1 : 0));
    const lift = 0.05 * (1 - ramp(one, -0.12, 0.04)) + 0.055 * (b < 0 ? Math.sin(Math.PI * clamp((one - 0.62) / 0.38)) : ramp(one, 0.62, 1));
    return { along, lift, covered: 0.62 * ramp(a, 0.05, 0.6) + 0.38 * ramp(b, 0.05, 0.6), press: hold(one, 0.02, 0.64, 0.1, 0.1) };
  }

  /** The trowel's butt over the brick: up before each knock, and down on it at once. */
  function knocks(): { up: number } {
    const one = (at: number, high: number, wind: number): number => {
      const x = t - at;
      if (x < -wind || x > 0.22) return 0;
      const p = (x + wind) / wind; // up at leisure, and down on it quicker and quicker
      if (x < 0) return high * (p < 0.58 ? ease(p / 0.58) : 1 - ((p - 0.58) / 0.42) ** 2);
      return 0.018 * Math.sin((Math.PI * x) / 0.22);
    };
    const before = 0.09 * (1 - ramp(t, r.knock - 0.7, r.knock - 0.36));
    return { up: before + one(r.knock, 0.16, 0.4) + one(r.knock + r.beat, 0.135, 0.32) + one(r.soft, 0.06, 0.3) + 0.06 * ramp(t, r.soft + 0.2, r.done + 0.1) };
  }

  /** The slot he is at. */
  let goes = 0;
  /** The brick he takes next: from the pile, or the one that he has at last thought better of. */
  const next = (): number => (r.work === 'again' ? lies.indexOf(goes) : lies.indexOf('pile'));
  /** And where that lies. */
  const fetches = (): THREE.Vector3 => (r.work === 'again' ? SLOTS[goes] : PILE[Math.max(0, next())].at);
  /** The next round, and which slot it is for. */
  function begins(): void {
    [t, r] = [0, roundOf(++round, nextWork())];
    goes = r.work === 'lays' ? laid() : NEAR_TOP + (r.work === 'again' ? 0 : 1) + Math.floor(2 * hash2(SEED, round, 90)); // (the last is behind his right hand, where the left takes none up; the first is so far to his left that the right would go through him)
  }

  /** Where the recorded one stood when he was up. */
  function footprints(): Stance {
    asTaken(f, down, 0);
    f.root.updateMatrixWorld(true);
    const one = (foot: THREE.Object3D, turn: number): Print => {
      const p = f.root.worldToLocal(foot.getWorldPosition(V()));
      const toes = f.root.worldToLocal(foot.localToWorld(V(0, 0, 0.1))).sub(p);
      return [p.x, p.z, clamp(Math.atan2(toes.x, toes.z), turn - 0.25, turn + 0.25)];
    };
    return { R: one(f.footR, -0.12), L: one(f.footL, 0.12) };
  }

  /** On his feet, turned to whoever speaks with him. */
  let [belt, beltLate] = [0, 0]; // how far he stands with his left hand at his belt, and his right arm comes after
  function stands(m: Moment): void {
    const { dt, time } = m;
    const lt = toAndFro(time * 0.95, hears.seconds);
    const [h, lean, chest, hd] = [hears.at('hips', lt), hears.life('lean', lt), hears.life('chest', lt), hears.life('head', lt)];
    const bearing = m.me ? wrapAngle(Math.atan2(m.me.x, m.me.z)) : 0;
    const wants = way !== 'rise' && (m.spoken || alone < 1.6) ? bearing : 0;
    faced += clamp(wrapAngle(wants - faced), -1.15 * dt, 1.15 * dt);
    const yaw = facingWay.step(faced, dt);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const print = (x: number, z: number, turn: number): Print => [c * x + s * z, -s * x + c * z, yaw + turn];
    const legs = tread.plan(f, { R: print(...prints!.R), L: print(...prints!.L) }, dt, way === 'stand' && !m.spoken && alone > 1.2 ? 0.1 : 0.6); // (exactly where he knelt, before he kneels again)
    const across = 0.9 * h[0] + 0.08 * legs.over;
    f.body.position.set(legs.x + across * c, f.hip - 0.02 - 0.025 * Math.abs(legs.over) - 0.02 * Math.abs(across) / 0.07 * 0.4, legs.z - across * s);
    f.body.rotation.set(0.02 + lean[0], legs.yaw + lean[1], 0.8 * lean[2] - 0.04 * legs.over, 'YXZ');
    const breath = Math.sin(time * 1.5);
    // What he does while he hears it: wipes his hands first; then has them together before him; opens one to a line of his own.
    const been = way === 'stand' ? u : way === 'rise' ? 0 : stood + u;
    rubbing += ((m.spoken && been > 6 && company.way(5, 3) > 2 ? 0.55 * hold(m.since, 0.4, 2.6, 0.6, 0.7) : 0) - rubbing) * (1 - Math.exp(-dt * 9));
    const rubs = rubbing; // there is still some on them
    const wipes = Math.max(rubs, hold(been, 1.0, 5.2, 1.0, 0.9));
    gesture += ((m.spoken && m.since > 0.35 && m.since < 2.1 && hash2(SEED, m.lines, 77) > 0.45 ? 1 : 0) - gesture) * (1 - Math.exp(-dt * 3.2));
    f.torso.rotation.set(0.05 + chest[0] - 0.016 * breath + 0.1 * wipes, chest[1] + 0.06 * gesture, 0.8 * chest[2] + 0.03 * Math.sin(been * 5.2) * wipes, 'YXZ');
    tread.stand(f, m.ground);
    f.skirt.forEach((panel) => turnJoint(panel, 0, 0, 0));
    // The cross, out of the pocket he has put it into: in his open hand, once he has been given it.
    holdsIt = m.n === CROSS && been > 5 && way === 'stand' ? holdsIt + dt : 0;
    const pocket = hold(holdsIt, 0.2, 1.5, 0.7, 0.8);
    const shows = ramp(holdsIt, 1.1, 2.2);
    const front = (x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z));
    const dir = (x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z), true);
    const rub = (side: 1 | -1): number => 0.5 + 0.5 * Math.sin(been * 5.2 + (side > 0 ? 0 : 2.4));
    const folds = been < 2.4 ? 0 : 1 - wipes; // (from the stand they go to his thighs, not by way of his belt)
    const other = (ago: number): number => (holdsIt > 0 ? 0 : hold((been - ago) % 23, 13, 21.4, 1.1, 1.3)); // now and then he stands otherwise
    belt += (other(0) - belt) * (1 - Math.exp(-dt * 7));
    beltLate += (other(0.25) - beltLate) * (1 - Math.exp(-dt * 6));
    for (const [side, x] of [['R', -1], ['L', 1]] as const) {
      const wiped = f.body.position.clone().add(V(0.15 * x, mix(0.06, -0.16, rub(x)), 0.29).applyAxisAngle(V(0, 1, 0), legs.yaw));
      // The left hangs before him and the right has it by the wrist; or the left is at his belt, and the right arm hangs (never the same on both sides: he is no doorkeeper).
      const at = wiped.lerp(
        (side === 'L'
          ? front(0.005 + 0.014 * wander(time * 0.6, 31), -0.075 - 0.005 * breath + 0.016 * wander(time * 0.45, 33), 0.235)
          : front(0.03 + 0.014 * wander(time * 0.6 - 0.12, 31), -0.01 - 0.005 * breath + 0.016 * wander(time * 0.45 - 0.12, 33), 0.285 + 0.006 * wander(time * 1.4, 35))
        ).lerp(side === 'L' ? front(0.15, 0.02 - 0.004 * breath, 0.205) : f.body.position.clone().add(V(-0.29, -0.2 + 0.01 * wander(time * 0.7, 36), 0.06 + 0.02 * wander(time * 0.5, 37)).applyAxisAngle(V(0, 1, 0), legs.yaw)), side === 'L' ? belt : beltLate),
        folds,
      );
      const fingers = dir(-0.1 * x, -1, 0.25).lerp((side === 'L' ? dir(-0.5, -0.85, 0.1) : dir(0.85, -0.5, 0.1)).lerp(side === 'L' ? dir(-0.7, -0.7, 0.15) : dir(0.05, -1, 0.15), side === 'L' ? belt : beltLate), folds);
      const palm = dir(0, 0.05, -1).lerp((side === 'L' ? dir(0.1, -0.1, -1) : dir(0.1, -0.2, -1)).lerp(side === 'L' ? dir(-0.1, -0.1, -1) : dir(1, 0, -0.25), side === 'L' ? belt : beltLate), folds);
      const elbow = dir(x, -0.35, -0.55).lerp(dir(0.55 * x, -1, -0.5), folds);
      if (side === 'R') {
        at.lerp(front(-0.24, 0.17, 0.36), gesture);
        fingers.lerp(dir(0.15, 0.2, 1), gesture);
        palm.lerp(dir(0.4, 0.9, 0), gesture);
      }
      if (side === 'L') {
        moves({ at, fingers, palm, elbow }, shows, { at: front(0.07, 0.13 + 0.01 * breath, 0.36), fingers: dir(-0.55, 0.05, 0.85), palm: dir(-0.15, 1, -0.25) });
        moves({ at, fingers, palm, elbow }, pocket, { at: V(0.2, 0.02, 0.12).applyAxisAngle(V(0, 1, 0), legs.yaw).add(f.body.position), fingers: dir(-0.2, -1, 0.1), palm: dir(-1, 0, -0.1) });
      }
      reach(f, side, { at, fingers, palm, elbow }, both ? undefined : dt);
      open(f, side, -0.7 - (side === 'L' ? 0.6 * shows : 0) - 0.5 * wipes * (1 - folds) - (side === 'R' ? 0.5 * gesture : 0));
    }
    const eyes = m.me && (m.spoken || alone < 1.2) ? m.me : V(Math.sin(yaw), 1.2, Math.cos(yaw)).multiplyScalar(1);
    const down2 = (been > 1.2 && been < 3.0) || rubs > 0.3 ? inFigure(f, f.body, V(0, -0.1, 0.4)) : m.n === CROSS && (holdsIt > 0.8 && holdsIt < 6 || (holdsIt > 6 && company.way(2, 9) === 1 && m.since > 0.8 && m.since < 2.6)) ? handOf(f, 'L').at.add(V(0, -0.12, 0)) : eyes; // on his hands, a moment
    looks(down2, hd[2] * 0.7, dt, company.nods() + 0.4 * hd[0], 0.35 * hd[1]);
    const palmed = handOf(f, 'L');
    cross.visible = shows > 0.15 && pocket < 0.6;
    cross.position.copy(palmed.at).addScaledVector(palmed.palm, 0.052);
    cross.quaternion.copy(basis(palmed.thumb, palmed.palm));
    tools(m, 0, 0, LAMP);
  }

  /** The four new bricks beside the church door, at the height of a hand, in the face of the buttress that stands there; and what he lays his palm on. In the place's frame. */
  const PATCH = { out: 11.395, left: -2.49, up: 0.98 } as const;

  /** By the door, on the bricks that are left. Nobody has to carry it now. */
  function sits(m: Moment): void {
    const { dt, time } = m;
    const w = (seed: number, pace = 1): number => wander(time * pace, seed);
    const at0 = m.at(PATCH.out, PATCH.left, PATCH.up);
    const wayOut = m.at(PATCH.out + 1, PATCH.left, PATCH.up).sub(at0).normalize();
    patch.position.copy(at0);
    patch.rotation.set(0, Math.atan2(wayOut.x, wayOut.z), 0);
    const lamp = at0.clone().addScaledVector(wayOut, 0.2).setY(0);
    // His round: he sits; hears whether anything goes about inside; lays his hand on the bricks, whether they hold; is content with it; and wipes it.
    const long = 21 + 5 * hash2(SEED, round, 70);
    if ((t += dt) > long) [t, round] = [0, round + 1];
    const hark = m.spoken ? 0 : hold(t, 4.2, 8.6, 0.9, 1.1);
    const feels = m.spoken ? 0 : hold(t, 8.8, 15.1, 2.2, 2.2);
    const toWall = ramp(feels, 0, 0.7); // the shoulders are round before the hand is there
    const presses = feels * (hold(t, 10.9, 11.7, 0.3) + hold(t, 11.9, 12.7, 0.3));
    const content = m.spoken ? 0 : hold(t, 12.9, 14.4, 0.4, 0.8);
    const wipes = m.spoken ? 0 : hold(t, 14.9, 17.8, 0.7, 0.9);
    settle += ((seen >= 0 && (m.spoken || seen < 6) ? 1 : 0) - settle) * (1 - Math.exp(-dt * 2.4));
    const bids = seen >= 0 ? hold(seen, 0.9, 3.4, 0.8, 0.9) : 0; // sit down, if you are tired
    gesture += ((m.spoken && m.since > 0.35 && m.since < 2.1 && hash2(SEED, m.lines, 77) > 0.45 ? 1 : 0) - gesture) * (1 - Math.exp(-dt * 3.2));
    const lt = toAndFro(time * 0.9, hears.seconds);
    const [h, lean, chest, hd] = [hears.life('hips', lt), hears.life('lean', lt), hears.life('chest', lt), hears.life('head', lt)];
    const breath = Math.sin(time * 1.35 + 0.6 * w(1, 0.25));
    const bow = 0.42 * (1 - 0.55 * Math.max(settle, hark, 0.8 * feels));
    f.body.position.set(0.35 * h[0] - 0.02 * feels + 0.02 * bids, SEAT.high + 0.1, -0.13 + 0.01 * w(2, 0.4));
    f.body.rotation.set(-0.05 + 0.3 * bow + 0.5 * lean[0], 0.4 * lean[1] - 0.3 * toWall, 0.5 * lean[2] - 0.03 * feels - 0.05 * bids, 'YXZ');
    f.torso.rotation.set(0.75 * bow + 0.08 + 0.6 * chest[0] - 0.02 * breath, 0.7 * chest[1] - 0.55 * toWall - 0.16 * hark + 0.25 * bids, 0.5 * chest[2] - 0.04 * feels - 0.09 * bids, 'YXZ');
    legTo(f, 'R', V(-0.17, 0, 0.3), -0.2, 0);
    legTo(f, 'L', V(0.16, 0, 0.37), 0.18, 0);
    f.skirt.forEach((panel, i) => turnJoint(panel, -1.15, 0, (i ? 1 : -1) * 0.05));
    // The forearms on the thighs, and the hands hanging together between the knees.
    const L = { at: V(0.05, 0.47 + 0.006 * breath, 0.36), fingers: V(-0.35, -0.75, 0.5), palm: V(-0.8, 0.1, -0.5), elbow: V(1, -0.2, -0.4) };
    const R = { at: V(-0.02, 0.44 + 0.006 * breath, 0.38), fingers: V(0.45, -0.75, 0.45), palm: V(0.6, 0.5, -0.5), elbow: V(-1, -0.2, -0.4) };
    const put = (h: Hand, k: number, at: THREE.Vector3, fingers: THREE.Vector3, palm: THREE.Vector3, elbow: THREE.Vector3): void => moves(h, k, { at, fingers, palm, elbow });
    put(R, 0.5 * settle, V(-0.17, 0.53, 0.24), V(0.3, -0.35, 0.9), V(0, -1, -0.1), V(-1, 0, -0.5));
    put(L, 0.5 * settle, V(0.18, 0.53, 0.27), V(-0.3, -0.35, 0.9), V(0, -1, -0.1), V(1, 0, -0.5));
    put(R, ramp(feels, 0, 0.5), V(-0.5, 0.75, 0.32), V(-0.3, 0.3, 0.9), V(0.8, 0.3, -0.2), V(-0.7, -0.7, 0)); // out past his own side first
    put(R, ramp(feels, 0.42, 1), at0.clone().addScaledVector(wayOut, 0.062 - 0.01 * presses + 0.1 * (1 - ramp(feels, 0.7, 1))), V(-0.35, 0.93, 0.06), wayOut.clone().negate(), V(-0.7, -0.9, 0.05));
    put(R, wipes, V(-0.19, 0.56, 0.31 + 0.085 * Math.sin(t * 6)), V(0.15, -0.25, 1), V(0.15, -1, -0.4), V(-1, 0, -0.5));
    put(R, gesture, V(-0.26, 0.72, 0.36), V(0.1, 0.25, 1), V(0.35, 0.95, 0), V(-1, -0.6, -0.3));
    // The place beside him, patted twice.
    put(L, bids, V(0.42, SEAT.high + 0.035 + 0.07 * Math.abs(Math.sin((seen - 1.7) * 5.2)) * hold(seen, 1.7, 2.95, 0.15), 0.02), V(0.35, -0.2, 0.9), V(0, -1, 0), V(1, 0.3, -0.4));
    reach(f, 'L', L, dt);
    reach(f, 'R', R, dt);
    open(f, 'L', -0.6 - 0.7 * bids);
    open(f, 'R', -0.6 - 0.8 * Math.max(feels, wipes, gesture));
    const door = m.at(10.6, 0, 1.2);
    let to = V(0.3 + 0.5 * w(11, 0.15), 0.3, 2.2);
    if (hark > 0.3) to = door;
    else if (feels > 0.6) to = at0;
    else if (wipes > 0.3) to = V(0, 0.45, 0.7); // on the hand, without his head going after it
    else if (t > 18.2) to = V(0.4, 1.5, 3);
    if (m.me && settle > 0.4) to = bids > 0.55 && seen > 1.6 && seen < 2.3 ? L.at : m.me;
    if (alarm > 0.2 && foeOf(m)) to = foeOf(m)!;
    looks(to, 0.14 * hark + 0.6 * hd[2], dt, 0.12 * content * Math.max(0, Math.sin((t - 12.9) * 4.6)) + 0.3 * hd[0] + company.nods(), 0.25 * hd[1]);
    trowel.position.set(0.3, 0.02, 0.18);
    trowel.rotation.set(Math.PI / 2, 0, 0.7);
    lantern.position.copy(lamp).add(V(0, LANTERN.hangs, 0));
    lantern.rotation.set(0, 0.5, 0);
  }
  let settle = 0;
  let stood = 0; // seconds he has stood when he goes down again
  let both = false; // two ways of holding his arms are played over each other (kneel.ts armsAsTaken)
  let foeWay = 0;
  /** Where the nearest that fights close by is, in the figure's frame (he is `calm`, for nobody gets up from his knees with a brick in his hand). */
  const foeOf = (m: Moment): THREE.Vector3 | null => m.foe;

  /** Where the flame is now. In his hand, a forearm from his face, it is turned down: he looks along the string by it, and not into it. */
  function burns(): void {
    lantern.updateWorldMatrix(true, false);
    lantern.localToWorld(flame.at.set(0, FLAME - LANTERN.hangs, 0));
    flame.power = mix(LAMP_POWER, LAMP_POWER * 0.55, inHisHand);
  }

  /** The rats in the nave behind him: a few steps, and a few more. They hold still for a while at every knock; and once the hole by the door is walled there are none. */
  let quietFor = 3;
  let runs = 0;
  function rats(m: Moment): void {
    if (struck.some((x) => x.what === 'brick')) quietFor = Math.max(quietFor, 2.5 + 2 * hash2(SEED, runs, 95));
    if (m.n === SITS || (quietFor -= m.dt) > 0) return;
    const [a, b] = [hash2(SEED, ++runs, 96), hash2(SEED, runs, 97)];
    quietFor = hash2(SEED, runs, 98) < 0.35 ? 0.7 : 3 + 7 * hash2(SEED, runs, 99);
    struck.push({ what: 'rats', at: f.root.localToWorld(m.at(9 - 9 * a, 7 * (b - 0.5), 0.2)), force: 0.35 + 0.4 * hash2(SEED, runs, 94) });
  }

  function posed(m: Moment): void {
    const { dt } = m;
    const [s, c] = [Math.sin(f.root.rotation.y), Math.cos(f.root.rotation.y)];
    base ??= { x: f.root.position.x, z: f.root.position.z };
    const [dx, dz] = [(base.x - f.root.position.x) / f.root.scale.x, (base.z - f.root.position.z) / f.root.scale.z];
    site.position.set(dx * c - dz * s, 0, dx * s + dz * c);
    site.rotation.y = wrapAngle(m.home - f.root.rotation.y);
    [site.visible, porch.visible] = [m.n !== SITS, m.n === SITS];
    // (what is put on the wall for him is there when one comes back)
    if (m.n !== BULLETS || !begun || (m.me && Math.hypot(m.me.x, m.me.z) > AWAY)) given.visible = m.n === BULLETS;
    begun = true;
    prints ??= footprints();
    cross.visible = false;

    // Who is there.
    company.step(m);
    [seen, alone] = [company.seen, company.alone];
    const [far, about] = [company.far, alone === 0];
    u += dt;
    const foe = foeOf(m);
    if (foe) foeWay = wrapAngle(Math.atan2(foe.x, foe.z));
    alarm = clamp(alarm + (foe ? dt / 0.55 : -dt / 1.3));
    if (m.n === SITS) return partWay(f, m.k, () => sits(m));

    if (way === 'work') {
      // He greets whoever comes, once, as soon as that hand is free of the brick; the work stands still for it.
      if (about && hail < 0 && seen < 3 && !m.spoken && (t < r.turned - 0.6 || (t > r.done && t < r.lamp + 0.2) || t > r.back + 0.2) && !hailed) [hail, hailed] = [0, true];
      if (alone > 12) hailed = false;
      if (hail >= 0 && (hail += dt) > 3.2) hail = -1;
      const before = t;
      t += dt * (hail >= 0 && hail < 2.4 ? 0.12 : m.spoken ? 1.6 : 1) * (1 - ease(alarm * 1.4)) * (m.k < 0.5 ? 0 : 1);
      if (r.work !== 'fills' && before < r.has && t >= r.has) {
        const i = next();
        whence = fetches().clone();
        lies[i] = 'hand';
      }
      const heard = (what: Struck['what'], at: number, where: THREE.Vector3, force: number): void => {
        if (before < at && t >= at) struck.push({ what, at: f.root.localToWorld(here(where)), force });
      };
      const [top, whole] = [SLOTS[goes], r.work !== 'fills'];
      if (whole) heard('lifted', r.has + 0.12, whence, 0.8);
      heard('mortar', r.turned + 0.35, MORTAR_AT, 0.75);
      heard('spread', r.first + 0.05, top, 0.8);
      heard('spread', r.second + 0.05, top, 0.65);
      if (whole) heard('laid', r.set - 0.03, top, 0.8);
      heard('brick', r.knock, top, 0.85);
      heard('brick', r.knock + r.beat, top, 0.8);
      heard('brick', r.soft, top, 0.4);
      if (t >= r.done && inHand() >= 0) {
        const i = inHand();
        lies[i] = goes;
        bricks[i].brick.position.copy(SLOTS[goes]);
        bricks[i].brick.quaternion.identity();
        bricks[i].mortar.visible = true;
      }
      if (r.work === 'fills' && before < r.done && t >= r.done) filled = Math.min(4, filled + 1);
      if (t > r.end) {
        if (far > AWAY && laid() === SLOTS.length) { // tomorrow night's wall
          lies.fill('pile');
          [filled, since] = [0, 0];
        }
        begins();
      }
      if (m.spoken && free()) [way, u] = ['rise', 0];
    } else if (way === 'rise' && u > RISE.lays + RISE.takes) {
      [way, u, faced, facingWay.at] = ['stand', 0, 0, 0];
    } else if (way === 'stand' && !m.spoken && alone > 1.8 && Math.abs(facingWay.at) < 0.012 && tread.still && u > 6.4) {
      [way, u, sinking.at, stood] = ['kneel', 0, 1, u];
      begins(); // (he goes down to the next brick, not to what he left off)
    }
    else if (way === 'kneel' && u > RISE.turns + RISE.takes + RISE.lays) {
      [way, u] = ['work', 0];
    }

    bricks.forEach(({ brick, mortar }, i) => {
      if (lies[i] !== 'pile') return;
      brick.position.copy(PILE[i].at);
      brick.rotation.set(0, PILE[i].yaw, 0);
      mortar.visible = false;
    });

    partWay(f, m.k, () => {
      both = false;
      if (way === 'work') return works(m);
      // Down on his knees, or up from them, as the recorded one went; between the wall, where the trowel is laid by or taken up, and his feet.
      const upright = way === 'stand' ? ramp(u, 0, 0.8) : way === 'kneel' ? 1 - ramp(u, 0, RISE.turns) : 0;
      if (upright >= 1) return stands(m);
      const risen = way === 'rise' ? (u - RISE.lays) / RISE.takes : way === 'stand' ? 1 : 1 - (u - RISE.turns) / RISE.takes;
      const at = clamp(1 - risen) * down.seconds;
      const kneels = RISE.turns + RISE.takes;
      const holdsIt = way === 'rise' ? 1 - ramp(u, 1.38, 1.46) : ramp(u, kneels + 0.42, kneels + 0.5);
      both = risen > 0;
      if (risen < 0.25) works(m, holdsIt);
      else tools(m, 0, 0, LAMP);
      toward(f, risen < 0 ? 0 : ramp(risen, 0, 0.22), () => {
        asTaken(f, down, at);
        armsAsTaken(f, down, at);
        f.skirt.forEach((panel) => turnJoint(panel, -0.5 * (1 - clamp(risen)), 0, 0));
      });
      if (upright > 0.001) {
        toward(f, upright, () => stands(m));
        tread.stand(f, m.ground); // (there is no half way between two ways of standing on one's feet)
      }
      if (risen > 0.25 && risen < 1) gaze.from(f);
    });
  }

  return {
    struck,
    lamp: flame,
    pose(m) {
      struck.length = 0;
      posed(m);
      rats(m);
      burns();
    },
  };
}
