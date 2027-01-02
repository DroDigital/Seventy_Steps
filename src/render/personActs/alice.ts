/**
 * Alice Keezar, who was Alice Peaslee, on the last chair of the Commencement Theatre (docs/those_who_wait/alice.md). She waits as one waits for somebody else's train: straight,
 * her back not touching the chair, both feet side by side, her head quite still, on the rostrum. She keeps the place beside her: her handbag stands on it. The thumb of her
 * right hand turns something on the ring finger of the left, through the glove; there is nothing there, and she stops it. She begins to look round, to whoever may be coming
 * in, and does not. She takes the bag on her knees, opens the clasp, looks in, shuts it, and puts it back on the chair, square. A rat runs by: she draws her feet in, and
 * does not look at it.
 *
 * Somebody comes: her head first, then her shoulders; she takes the bag off the other chair; and she looks at his eyes, his mouth, his hands. Spoken with, her own lie flat on
 * the bag and do not move. When she gives the glove, she smooths it out on the bag with two fingers first. Afterwards the bag stays on her knees and nobody's place is kept:
 * with the glove gone the clasp stays shut and her hands lie apart; if she has it back, one of them keeps the clasp.
 *
 * All of it is made by hand but the small life under it, which is a seated body's own (motion/lap). Everything she does is small; so all of her does it: an elbow that goes out,
 * a shoulder that sinks, the hat that dips. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { part, type Figure } from '../figures';
import { seated } from '../gown';
import { LAP } from '../lapCloth';
import { partWay } from './blend';
import { Company } from './company';
import { Gaze } from './gaze';
import { Hangs } from './hangs';
import type { Moment, PersonAct, Struck } from './index';
import { LANTERN, lanternForm } from './lantern';
import { Life } from './life';
import { clamp, ease, Follower, hold, inFigure, mix, ramp, V } from './limbs';
import { lap } from './motion/lap';
import { Rounds } from './rounds';
import { Take, toAndFro } from './takes';
import { basis, beyond, goes, handOf, open, reach, type Hand } from './touch';
import { turnedPrints, Tread, type Stance } from './tread';
import { BAG, CHAIR, chairForm, gloveForm, handbag } from './waitingRoom';

const SEED = 1908;
/** Her standings, by their order in data/placePeople/alice.ts; in any other the glove is in her bag still. */
const [HAS_IT, GONE, GIVEN] = [0, 1, 2];

const SIDE_BY_SIDE: Stance = { R: [-0.068, 0.36, -0.03], L: [0.068, 0.36, 0.03] };
const DRAWN_IN: Stance = { R: [-0.075, 0.17, -0.02], L: [0.078, 0.185, 0.02] };
const OTHER = { x: 0.6, z: 0.02, yaw: -0.16 } as const; // the empty chair, at her left

type Kind = 'round' | 'chair' | 'shift'; // she begins to look round; she looks at the empty chair, and sets the bag square; she sits up

/** When each thing of one round is begun, in seconds from its start. */
interface Round {
  ring: number;
  stops: number; // there is nothing there
  lets: number; // and lets go of it
  kind: Kind;
  other: number; // the one of three
  otherEnds: number;
  bag: number; // the bag is taken on her knees (or not, in one round of three)
  clasp: number;
  shuts: number;
  back: number;
  rat: number;
  rests: number; // her feet are put out again
  end: number;
  looks: boolean; // into the bag
}

export function roundOf(c: number): Round {
  let [i, t] = [0, 0];
  const some = (least: number, more: number): number => (t += least + more * hash2(SEED, c, i++));
  const looks = c % 3 !== 2;
  const long = looks ? 1 : 0;
  return {
    ring: some(2.4, 2), stops: some(2.3, 1.5), lets: some(1.4, 0.6),
    kind: (['round', 'chair', 'shift'] as const)[(c + Math.floor(hash2(SEED, c, 30) * 2)) % 3],
    other: some(0.9, 1.3), otherEnds: some(3.1, 1.2),
    bag: some(0.6, 1.1), clasp: some(2.7 * long, 0.3 * long), shuts: some(2.6 * long, 1.6 * long), back: some(1.6 * long, 1 * long),
    rat: some(2.4 * long + 0.7, 2), rests: some(2.4, 1.4), end: some(1, 0.8), looks,
  };
}

/** What she does while nothing is done: seconds from one look away to the next, and in which her back sinks and is drawn up. */
const WAITS = { every: 7.7, back: 23.3 } as const; // (every: longer than the latest begun of them lasts, or she is cut off in it)
const GRASP = 0.04; // how far below its palm a closed hand has the handle
const LIES = 0.275; // how far before her the bag stands on her knees, metres of the figure's
const CARRY = 2.6; // seconds from the hand's going to the bag until it lies on her knees, or stands on the chair

export function alice(f: Figure): PersonAct {
  const small = f.root.scale.y; // (she is not as tall as the rig: chairs are everybody's)
  const k = 1 / small;
  const site = new THREE.Group();
  f.root.add(site);
  const [hers, other] = [part(f, site, chairForm(1), 'wood'), part(f, site, chairForm(2), 'wood')];
  hers.scale.setScalar(k);
  hers.position.set(0, 0, -0.05);
  other.scale.setScalar(k);
  other.position.set(OTHER.x * k, 0, OTHER.z);
  other.rotation.y = OTHER.yaw;
  const lantern = new THREE.Group();
  site.add(lantern);
  const { iron, glass } = lanternForm();
  part(f, lantern, iron, 'wood');
  part(f, lantern, glass, 'cloth', 1);
  lantern.scale.setScalar(k);
  lantern.position.set(0.56, LANTERN.hangs * k, 0.5); // (before the empty chair: that is what it is for, and her lap has its light from the side; `lamp` in data/placePeople/alice.ts)
  lantern.rotation.y = 0.5;
  const bag = handbag(f, f.root);
  bag.group.scale.setScalar(1.12 * k); // (a hand's breadth more than it would be, or it is not seen for what it is)
  const glove = part(f, f.root, gloveForm(), 'cloth');
  glove.scale.setScalar(1.15 * k);

  const life = new Life();
  const company = new Company(SEED, 5, 6);
  const rounds = new Rounds(roundOf, 0.5);
  const tread = new Tread(0.3, 0.035, 0.12);
  const gaze = new Gaze(1.15, 0.92);
  const hangs = new Hangs();
  const seatLife = new Take(lap);
  const struck: Struck[] = [];
  const [turnWay, twistWay, leanWay, tallWay] = [new Follower(0.6, 1), new Follower(0.8, 0.95), new Follower(0.9, 0.95), new Follower(0.7, 1)];

  const SEAT = CHAIR.high * k;
  const chair = { x: 0, y: SEAT, z: -0.05, yaw: 0, half: CHAIR.half * k, ahead: CHAIR.ahead * k } as const; // what her coat lies on, and hangs from
  let place = 0; // the bag: 0 on the chair, 1 on her knees...
  let goal = 0; // ...where it is going...
  let carried = 9; // ...and seconds since a hand went to it for that
  let askew = 0.2; // radians it stands off square, on the chair
  let gapeWas = 0;
  let atIt = 0; // how far she is in the midst of something with a hand: the bag waits for that, when it is only to be put back (2027-01-02: her hand sprang)
  let feet = 0; // seconds since a rat went by, while her feet are drawn in; else 0
  let tiptoe = 0;
  let short = 0; // metres that the bag has been farther off than her arm is long
  let since = -1; // seconds since she gave the glove, or had it back, before one's eyes; -1: long ago
  let was = -1; // the standing she was in
  let faced = 0;
  let begun = false;
  const sinks = new Follower(0.7, 1); // (her back alone: her hips and what lies on her knees stay where they are)
  let free = true;
  let alone = 1; // 0 while she has somebody to attend to; whoever only stands by is not looked at for a quarter of a minute without a blink

  /** A place on her lap, `out` ahead of her hips, on the coat as it lies over her thighs. */
  function onLap(x: number, out: number): THREE.Vector3 {
    const knee = inFigure(f, f.legR, f.kneeR.position.clone()).add(inFigure(f, f.legL, f.kneeL.position.clone())).multiplyScalar(0.5).sub(f.body.position);
    const long = Math.hypot(knee.x, knee.z);
    const at = V(x, 0, out).applyAxisAngle(V(0, 1, 0), Math.atan2(knee.x, knee.z)).add(f.body.position);
    return at.setY(f.body.position.y + (knee.y * out) / long + LAP.thigh / Math.cos(Math.atan2(knee.y, long)));
  }

  /** The bag as it stands: its foot, and the way it is turned. `on`: 0 on the chair to 1 on her knees, by way of the air. */
  function bagAt(on: number): { at: THREE.Vector3; turn: THREE.Quaternion } {
    const knees = onLap(0, LIES);
    const seat = V(OTHER.x * k - 0.045, SEAT, OTHER.z + 0.1);
    const at = seat.lerp(knees, on);
    at.y += 0.07 * Math.sin(Math.PI * on);
    at.z += 0.2 * Math.sin(Math.PI * on); // out before her: no arm goes past its own shoulder with a weight in it
    const yaw = mix(OTHER.yaw + askew, new THREE.Euler().setFromQuaternion(f.body.quaternion, 'YXZ').y, on);
    return { at, turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0.1 * Math.sin(Math.PI * on), 'YXZ')) };
  }

  function pose(m: Moment): void {
    const { dt } = m;
    seated(f, chair);
    struck.length = 0;
    const w = (seed: number, pace = 1): number => life.w(seed, pace);
    if (was >= 0 && was !== m.n) since = m.n === GIVEN || m.n === HAS_IT ? 0 : -1;
    was = m.n;
    if (since >= 0) since += dt;
    const over = m.n === HAS_IT || m.n === GONE; // nobody's place is kept any more
    company.step(m);
    const { met, seen, bearing, talk } = company;
    const gives = m.n === GIVEN && since >= 0 && since < GIVES.end ? since : -1;
    const takes = m.n === HAS_IT && since >= 0 && since < TAKES.end ? since : -1;
    const busy = m.spoken || (met && seen < 14) || gives >= 0 || takes >= 0;
    rounds.step(dt, busy || !!m.foe);
    const { t, r, at, n } = rounds;

    // The bag. On her knees while somebody is there, while she looks into it, and once there is nobody to keep a place for.
    const wants = over || (met && seen > 0.9) || gives >= 0 || takes >= 0 || (r.looks && t > r.bag && t < r.back && at > 0.3) ? 1 : 0;
    if (!begun) [place, goal, begun] = [wants, wants, true];
    if (wants !== goal && carried > CARRY && gapeWas < 0.02 && (wants || atIt < 0.02)) {
      if (!wants && t < r.back - 1) rounds.next(); // (whoever it was for has gone: she begins again)
      [goal, carried] = [wants, 0];
    }
    carried += dt;
    const moving = carried < CARRY;
    if (moving) place = goal ? ramp(carried, 0.95, 2.05) : 1 - ramp(carried, 0.85, 1.95);
    else place = goal;
    const holds = moving ? hold(carried, 0.25, 2.5, 0.5, 0.4) : 0; // her left hand has it by the handle
    if (!moving && goal === 0 && carried < CARRY + dt * 1.5) askew = 0.1 + 0.16 * hash2(SEED, n, 50);
    const onKnees = goal ? ramp(carried, 1.8, 2.7) : 1 - ramp(carried, 0.1, 0.7);
    const onKneesR = goal ? ramp(carried, 2.05, 3) : 1 - ramp(carried, 0, 0.5); // (one hand after the other)

    // The clasp: open while she looks in.
    const u = t - r.clasp;
    const looksIn = r.looks && !over && place === 1 ? at * hold(u, 0.35, r.shuts - r.clasp, 0.55, 0.28) : 0;
    const forGlove = gives >= 0 ? hold(gives, GIVES.opens, GIVES.shuts, 0.5, 0.28) : takes >= 0 ? hold(takes, TAKES.opens, TAKES.shuts, 0.5, 0.28) : 0;
    const gape = Math.max(looksIn, forGlove);
    const atClasp = Math.max(r.looks && !over && place === 1 ? at * hold(u, 0, r.shuts - r.clasp + 1.1, 0.5, 0.8) : 0, gives >= 0 ? hold(gives, 0.1, GIVES.shuts + 0.5, 0.5, 0.5) : 0, takes >= 0 ? hold(takes, TAKES.opens - 0.5, TAKES.shuts + 0.5, 0.45, 0.5) : 0);

    // The rat, and whatever is fought close by: her feet are drawn in, and she does not look at it.
    const ratBy = !!m.foe || (at > 0.5 && t > r.rat && t < r.rests);
    feet = ratBy ? feet + dt : 0;
    tiptoe += ((ratBy && feet > 0.85 ? 1 : 0) - tiptoe) * (1 - Math.exp(-dt * 6)); // (under a chair one's heels do not come down)
    const flinch = ratBy ? Math.exp(-feet * 1.6) * ramp(feet, 0, 0.16) : 0;

    // Turned to whoever is there: her head, then her shoulders, and to one behind her she turns on the chair.
    const heeds = m.foe ? 0 : met ? ramp(seen, 0.25, 0.9) * (m.spoken ? 1 : 1 - 0.75 * ramp(seen, 9, 12)) : 0;
    const near = bearing > 2.1 ? -2.85 : clamp(bearing, -2.85, 2.85); // (to one behind her she turns by her right: at her left there is a chair)
    const wantsTurn = heeds > 0.4 && place > 0.9 && Math.abs(near) > 0.75 && (m.spoken || seen < 9) && seen > 0.7 ? clamp(near - Math.sign(near) * 0.75, -1.2, 0.85) : 0;
    faced += clamp(wantsTurn - faced, -1.1 * dt, 1.1 * dt); // (first the bag, then she turns on the chair)
    const turned = turnWay.step(faced, dt);
    const legs = tread.plan(f, turnedPrints(ratBy ? DRAWN_IN : SIDE_BY_SIDE, turned), dt, ratBy && feet < 0.8 ? 0.15 : 0.5);

    // What else there is in a round.
    const toRing = (u: number): number => (m.n === GONE ? 0.6 * at * hold(u, r.ring, r.ring + 2, 0.9, 0.9) : at * hold(u, r.ring, r.lets, 0.8, 0.9));
    const [ringing, offered] = [toRing(t), toRing(t - 0.24)]; // the thumb goes to it, and the left hand comes up a little after; with the glove gone it does not get there
    const turning = at * hold(t, r.ring + 0.75, r.stops, 0.25, 0.12) * (m.n === GONE ? 0 : 1);
    const stopped = at * hold(t, r.stops, r.lets, 0.15, 0.8) * (m.n === GONE ? 0 : 1);
    const kind = over && r.kind === 'chair' ? 'shift' : r.kind;
    const during = (from: number, to: number, a: number, b: number): number => at * hold(t, r.other + from, r.otherEnds + to, a, b);
    const round = kind === 'round' ? during(0, -1.2, 0.8, 1.1) : 0;
    const beside = kind === 'chair' ? during(0, 0, 0.7, 0.8) : 0;
    const squares = kind === 'chair' && place === 0 ? during(0.6, -0.3, 0.75, 0.7) : 0;
    const situp = kind === 'shift' ? during(0, -1, 0.8, 1.2) : 0;
    // With nobody's place to keep: she smooths the coat over her knee, or her hand lies a while on the empty chair; and if she has the glove again, her thumb goes over the clasp.
    const after = over ? at * hold(t, r.bag, r.bag + 3.4, 0.9, 0.9) : 0;
    const thumbs = m.n === HAS_IT ? after : 0;
    const smooths = m.n === GONE && n % 2 ? after : 0;
    const empty = m.n === GONE && n % 2 === 0 ? after : 0;
    const stroking = 0.5 - 0.5 * Math.cos(clamp(t - r.bag - 0.5, 0, 3) * ((2 * Math.PI) / 1.5)); // there and back, twice
    const other0 = situp * (n % 2 ? 1 : -1);
    atIt = Math.max(ringing, offered, beside, squares, situp);
    const line = m.spoken ? company.way(4) : -1; // she looks at his hands again; lifts her chin; nods, once and drily; looks to the rostrum
    const handsAgain = line === 0 ? hold(m.since, 0.5, 2.1, 0.35, 0.4) : 0;
    const chin = line === 1 ? hold(m.since, 0.3, 2.4, 0.5, 0.8) : 0;
    const away = line === 3 ? hold(m.since, 1, 2.7, 0.4, 0.5) : 0;

    life.step(dt, 1.3 + 0.25 * talk, clamp(flinch + 0.7 * stopped));
    const breath = life.breath * (m.n === HAS_IT ? 1.25 : 1);
    const lt = toAndFro(life.time * 0.7, seatLife.seconds);
    const [lh, ll, lc] = [seatLife.life('hips', lt), seatLife.life('lean', lt), seatLife.life('chest', lt)];

    // 2027-01-02: what is between those, for she sat ten and twenty seconds like a picture of herself. Somebody may have come in at the doorway behind her; the chair beside her is
    // as empty as it was; her own two hands. And her back, which has been straight since the lights went down, sinks by a finger's breadth in a third of a minute, and is drawn up.
    const turn = Math.floor(life.time / WAITS.every);
    const into = life.time - turn * WAITS.every - 1.9 * hash2(SEED, turn, 70);
    alone += ((m.foe || gives >= 0 || takes >= 0 || (met && seen < 3.5) ? 0 : m.spoken ? 0.75 * ramp(m.since, 3.2, 4.4) : 1) - alone) * (1 - Math.exp(-dt * 4));
    const waits = alone * (1 - ease(clamp(2 * ringing))) * hold(into, 0.3, 3.1 + 1.5 * hash2(SEED, turn, 71), 0.75, 0.95);
    const where = [2, 1, 4, 3, 1, 4, 2, 3, 4, 1, 3][turn % 11]!; // (and every time between: the rostrum)
    if (into < 0.3) free = !m.spoken && ![r.ring, r.bag, r.other].some((x) => t > x - 4.6 && t < x + 4); // (a hand that is wanted elsewhere in a moment does not set out for her collar)
    const [door, chairAgain, lapAgain, along] = [1, 2, 3, 4].map((i) => ((where === 4 && !free ? 3 : where) === i ? waits : 0)) as [number, number, number, number];
    const says = [0.055 * w(21, 0.42), 0.07 * w(22, 0.3), 0.045 * w(23, 0.36), 0.09 * w(24, 0.5)].map((x) => x * talk) as [number, number, number, number]; // her hands lie still while she speaks, and the rest of her does not: toward him, round, to a side, and her head
    const tired = life.time % WAITS.back;
    const sunk = alone * (1 - 0.7 * heeds) * (1 - 0.9 * ease(clamp(ringing))) * (1 - atClasp) * ramp(tired, 1.5, WAITS.back - 3) * (1 - ramp(tired, WAITS.back - 2.2, WAITS.back - 0.8));

    // The hips on the chair; the back straight over them. It is the whole of her that reaches: over to the chair at her left, down to the clasp.
    const toChair = Math.max(holds * (1 - ease(place)), 0.75 * squares);
    const lean = leanWay.step(Math.max(toChair, 0.7 * empty) * (1 + clamp(short * 9, 0, 1.6)), dt); // (as far as an arm asks for)
    const tall = tallWay.step(1 + 0.7 * situp + 0.5 * chin - 0.5 * looksIn - 0.25 * stopped + (m.n === GONE ? -0.35 : 0) - 0.3 * lapAgain, dt);
    f.body.position.set(0.3 * lh[0] + 0.035 * lean + 0.03 * other0, SEAT + 0.085 + 0.018 * situp * Math.sin(Math.PI * clamp((t - r.other) / 1.6)) + 0.0015 * breath, 0.02 + 0.3 * lh[2]);
    f.body.rotation.set(0.02 - 0.03 * tall + 0.4 * ll[0], legs.yaw + 0.05 * lean, -0.13 * lean + 0.05 * other0 + 0.4 * ll[2], 'YXZ');
    const shoulders = twistWay.step(clamp(wrapAngle(near - legs.yaw), -0.5, 0.5) * heeds * ramp(seen, 0.5, 1.3) * (1 - 0.7 * holds) + 0.42 * round * (n % 2 ? -1 : 1) + 0.2 * beside + 0.3 * lean - 0.34 * door + 0.16 * chairAgain + 0.2 * along * (hash2(SEED, turn, 73) < 0.5 ? -1 : 1), dt);
    f.torso.rotation.set(
      0.1 - 0.06 * tall + 0.1 * sinks.step(sunk, dt) - 0.022 * breath + 0.17 * gape + 0.05 * atClasp + 0.1 * ringing * (1 - 0.8 * stopped) + 0.1 * lean + 0.13 * smooths + 0.05 * along + 0.09 * thumbs - 0.05 * flinch + 0.5 * lc[0] + 0.03 * talk + says[0],
      shoulders + 0.4 * lc[1] + says[1],
      -0.2 * lean - 0.04 * other0 + 0.5 * lc[2] + 0.012 * w(3, 0.3) + says[2],
      'YXZ',
    );
    tread.stand(f, m.ground, { R: 0.045 * tiptoe, L: 0.04 * tiptoe });
    hangs.hang(f, dt, 1, -1.28);

    // Where she looks: at the rostrum, and that quite still.
    const rostrum = m.at(5, 0, 1.7);
    const eyes = gaze.eyes(f);
    const look = rostrum.clone();
    const sees = (much: number, p: THREE.Vector3): void => {
      if (much > 0) look.lerp(p, clamp(much));
    };
    const stands = bagAt(place);
    /** Where the ring is turned: over her lap, or over the bag when that is on her knees. */
    const ringAt = (x: number, y: number, z: number): THREE.Vector3 =>
      inFigure(f, f.body, V(x, 0.105 + y, 0.315 + z)).lerp(V(x, BAG.high + 0.015 + y, z).multiplyScalar(1.12 * k).applyQuaternion(stands.turn).add(stands.at), onKneesR);
    const mouth = V(0, BAG.high * 1.12 * k, 0).applyQuaternion(stands.turn).add(stands.at); // of the bag
    const spun = n % 2 ? -1 : 1;
    sees(0.9 * door, eyes.clone().add(V(Math.sin(legs.yaw - 1.75), 0.02, Math.cos(1.75)).multiplyScalar(3))); // (by her right: at her left there is the chair)
    sees(0.85 * chairAgain, V(OTHER.x * k, SEAT + 0.12, 0.05));
    sees(0.9 * lapAgain, mouth);
    sees(0.8 * along, m.at(2.4, 3.2 * (hash2(SEED, turn, 73) < 0.5 ? -1 : 1), 0.7)); // the empty rows, and she is cold
    sees(round, eyes.clone().add(V(Math.sin(legs.yaw + 1.5 * spun), 0.03, Math.cos(1.5)).multiplyScalar(3)));
    sees(beside, V(OTHER.x * k, SEAT + 0.1, 0.1));
    sees(0.9 * hold(carried, 0.15, 1.5, 0.4, 0.5) * (moving ? 1 : 0) * (1 - heeds), V(OTHER.x * k, SEAT + 0.15, 0.05).lerp(mouth, ease(place)));
    sees(Math.max(gape, 0.6 * atClasp), mouth);
    sees(0.95 * thumbs, mouth);
    sees(0.9 * smooths, inFigure(f, f.body, V(-0.14, 0.09, 0.45)));
    sees(0.9 * empty, V(OTHER.x * k, SEAT, 0.02));
    sees(0.97 * Math.min(1, 1.6 * ringing) * (1 - stopped), ringAt(0, 0.13, 0.03)); // she sees what her hand is doing; then she stops it, and looks up
    sees(0.35 * stopped, inFigure(f, f.body, V(0, 0.2, 0.9)));
    if (m.me && heeds > 0) {
      // His eyes, his mouth, his hands; and then his eyes.
      const hands = Math.max(hold(seen, 2.0, 3.6, 0.35, 0.4), handsAgain);
      const theirs = m.me.clone().add(V(0, -0.13 * hold(seen, 1.2, 2.0, 0.25) - 0.72 * hands, 0));
      sees(heeds * (1 - away) * (1 - 0.95 * waits) * (1 - 0.9 * Math.max(gape, atClasp * 0.7)), theirs);
    }
    if (gives >= 0) sees(hold(gives, GIVES.lays, GIVES.offers, 0.4, 0.5), mouth);
    gaze.look(f, look, dt, { tilt: says[3] + 0.1 * chin - 0.07 * talk * (1 - chin) + 0.05 * beside, nod: (line === 2 ? 1.2 * company.nods() : 0) - 0.07 * chin - 0.03 * tall + 0.05 * flinch, quick: heeds && seen < 1 ? 1.35 : 1 });

    // The bag, and the glove.
    bag.group.position.copy(stands.at);
    if (squares > 0) askew += (0 - askew) * (1 - Math.exp(-dt * 2.2 * squares));
    bag.group.quaternion.copy(stands.turn);
    bag.set(gape, moving ? holds : 0);
    if (gapeWas > 0.15 && gape <= 0.15) struck.push({ what: 'clasp', at: f.root.localToWorld(mouth.clone()), force: 0.6 });
    gapeWas = gape;

    // The hands. In her lap, the left under the right; on the bag, flat; or at what they are at.
    const own = (x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.body, V(x, y, z));
    const dir = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyAxisAngle(V(0, 1, 0), legs.yaw);
    const onBag = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).multiplyScalar(1.12 * k).applyQuaternion(stands.turn).add(stands.at);
    const b = 0.003 * breath;
    const L: Hand = { at: own(0.03, 0.092 + b, 0.285), fingers: dir(-0.85, -0.15, 0.55), palm: dir(-0.1, -1, 0), elbow: dir(0.5, -0.8, -0.5) };
    const R: Hand = { at: own(-0.012, 0.131 + b, 0.29), fingers: dir(0.85, -0.2, 0.5), palm: dir(0.05, -1, 0.05), elbow: dir(-0.5, -0.8, -0.5) };
    // The ring that is not there: the left hand comes up a little, the thumb and two fingers of the right go about its fourth finger, and turn.
    const twirl = Math.sin(life.time * 6.4) * turning;
    const ringL: Partial<Hand> & { at: THREE.Vector3 } = { at: ringAt(0.03, 0.07 + b, 0), fingers: dir(-0.75, 0.1, 0.65), palm: dir(-0.25, -0.95, -0.1) };
    goes(L, offered, ringL);
    goes(R, ringing, { at: ringAt(-0.022 + 0.008 * twirl, 0.098 + b - 0.012 * stopped, 0.022), fingers: dir(0.8, -0.35, 0.3), palm: dir(0.15 + 0.4 * twirl, -0.85, -0.5), elbow: dir(-0.65, -0.6 + 0.2 * twirl, -0.45) });
    goes(R, stopped, { at: ringAt(-0.012, 0.055 + b, -0.015), fingers: dir(0.85, -0.2, 0.5), palm: dir(0.05, -1, 0.05), elbow: dir(-0.5, -0.8, -0.5) });
    // On the bag.
    const flat = (ring: number): number => (1 - Math.max(atClasp, 0)) * (1 - ease(clamp(1.7 * ring))); // (with the bag on her knees it is done over the bag: until 2027-01-02 it was not seen in the standings where she has it there)
    const [topL, topR] = m.n === GONE
      ? [{ at: own(0.19, 0.1 + b, 0.35), fingers: dir(-0.12, -0.3, 0.95) }, { at: own(-0.19, 0.1 + b, 0.33), fingers: dir(0.16, -0.3, 0.95) }] // apart, on her knees either side of it
      : [{ at: onBag(0.075, BAG.high + 0.03, 0.012), fingers: dir(-0.45, -0.25, 0.85) }, { at: onBag(m.n === HAS_IT ? -0.02 : -0.075, BAG.high + 0.03, m.n === HAS_IT ? 0.02 : 0.012), fingers: dir(m.n === HAS_IT ? 0.55 : 0.45, -0.25, 0.85) }];
    goes(L, onKnees * flat(offered), { ...topL, palm: dir(-0.05, -1, -0.15), elbow: dir(0.45, -0.8, -0.5) });
    goes(R, onKneesR * flat(ringing), { ...topR, palm: dir(0.05, -1, -0.15), elbow: dir(-0.45, -0.8, -0.5) });
    if (smooths > 0) goes(R, smooths, { at: own(-0.17, mix(0.145, 0.1, stroking), mix(0.24, 0.47, stroking)), fingers: dir(0.1, -0.35, 0.95), palm: dir(0.1, -1, -0.25), elbow: dir(-1, -0.2, -0.5) });
    if (empty > 0) goes(L, empty, { at: V(OTHER.x * k - 0.03, SEAT + 0.028, 0.04 + 0.03 * stroking), fingers: dir(0.45, -0.3, 0.85), palm: dir(0, -1, -0.15), elbow: dir(0.7, 0.2, -0.7) });
    if (thumbs > 0) goes(R, thumbs, { at: onBag(-0.03 + 0.05 * stroking, BAG.high + 0.032, BAG.deep * 0.5 - 0.005), fingers: dir(0.7, -0.45, 0.4), palm: dir(0.15, -0.8, -0.6), elbow: dir(-1, -0.2, -0.3) });
    // Its handle, on the way.
    if (holds > 0) goes(L, holds, { at: onBag(0, BAG.high + BAG.handle - GRASP, 0), fingers: dir(mix(0.3, -0.5, place), -0.75, 0.55), palm: dir(-0.8, -0.35, mix(0.1, -0.35, place)), elbow: dir(mix(0.75, 0.6, place), mix(-0.1, -0.7, place), mix(-0.6, -0.5, place)) });
    if (squares > 0) goes(L, squares, { at: V(-0.06, BAG.high + 0.035, 0.02).multiplyScalar(1.12 * k).applyQuaternion(stands.turn).add(stands.at), fingers: dir(0.75, -0.45, 0.45), palm: dir(0.25, -0.95, -0.15), elbow: dir(0.4, 0.35, -0.9) });
    // The clasp: the thumb on it, and the left hand has the frame.
    if (atClasp > 0) {
      goes(R, atClasp, { at: onBag(-0.03, BAG.high + 0.026, BAG.deep * 0.5 + 0.05 * gape + 0.012), fingers: dir(0.75, -0.55, 0.15), palm: dir(0.3, -0.45, -0.85), elbow: dir(-0.75, -0.5, -0.4) });
      goes(L, atClasp, { at: onBag(0.095, BAG.high + 0.04 - 0.01 * gape, 0.02), fingers: dir(-0.5, -0.35, 0.75), palm: dir(-0.35, -0.9, 0.1), elbow: dir(0.7, -0.55, -0.4) });
    }
    if (situp > 0) { // both hands bear on her knees as she comes up
      goes(L, situp * (1 - place), { at: own(0.13, 0.1, 0.33), fingers: dir(-0.15, -0.3, 0.95), palm: dir(-0.05, -1, -0.2), elbow: dir(1, -0.1, -0.5) });
      goes(R, situp * (1 - place), { at: own(-0.13, 0.1, 0.33), fingers: dir(0.15, -0.3, 0.95), palm: dir(0.05, -1, -0.2), elbow: dir(-1, -0.1, -0.5) });
    }
    // October, and she has sat here since before the lamps were lit: her right hand goes up and draws the collar together at her throat.
    const cold = along * (1 - Math.max(atClasp, holds * (1 - place), ease(clamp(ringing * 2)), thumbs, smooths, clamp(situp * 2)));
    if (cold > 0) goes(R, ease(clamp(cold)), { at: inFigure(f, f.torso, V(-0.015 + 0.012 * Math.sin(into * 2.1), f.armR.position.y + 0.005, 0.195)), fingers: dir(0.75, 0.6, -0.05), palm: dir(0.2, -0.25, -0.95), elbow: dir(-0.7, -0.75, 0.15) });
    theGlove(m, gives, takes, L, R, onBag, dir);
    open(f, 'L', -1.6 + 1.75 * holds + 0.4 * ringing * (1 - stopped));
    open(f, 'R', -1.6 + 1.1 * ringing * (1 - stopped) + 1.1 * atClasp);
    short = Math.max(short - dt * 0.05, holds > 0.3 || squares > 0.3 || empty > 0.3 ? beyond(f, 'L', L.at, 0.56) : 0);
    reach(f, 'L', L, dt);
    reach(f, 'R', R, dt);
    const aloft = holds * Math.min(1, 14 * place, 14 * (1 - place)); // in the air it hangs from the hand itself
    if (aloft > 0) bag.group.position.addScaledVector(handOf(f, 'L').at.sub(onBag(0, BAG.high + BAG.handle - GRASP, 0)), aloft);
    if (glove.visible && gloveInHand > 0) { // it goes where the hand is, once that is set
      const palm = handOf(f, 'R');
      glove.position.lerp(palm.at.clone().addScaledVector(palm.palm, 0.03), gloveInHand);
      glove.quaternion.slerp(basis(palm.fingers, palm.palm.clone().negate()), gloveInHand);
    }
  }

  let gloveInHand = 0;

  /** She gives it: out of the bag, laid along the top of it, smoothed with two fingers from the cuff to the tips, twice, and held out. Or has it back, and puts it away. */
  function theGlove(m: Moment, gives: number, takes: number, L: Hand, R: Hand, onBag: (x: number, y: number, z: number) => THREE.Vector3, dir: (x: number, y: number, z: number) => THREE.Vector3): void {
    glove.visible = false;
    gloveInHand = 0;
    if (gives < 0 && takes < 0) return;
    const way = m.me ? Math.atan2(m.me.x, m.me.z) : 0;
    const to = way > 2.1 ? -1.3 : clamp(way, -1.3, 0.3); // (to one at her left it is held out before her: her right arm does not go across her; to one behind her she has turned by her right)
    const out = V(-0.08, f.body.position.y + 0.46, 0.55).applyAxisAngle(V(0, 1, 0), to); // over the bag, and past it
    const offers = { at: out, fingers: V(Math.sin(to), 0.05, Math.cos(to)), palm: V(0.25, 0.95, 0).applyAxisAngle(V(0, 1, 0), to), elbow: dir(-0.8, -0.8, -0.2) };
    const inside = { at: onBag(-0.02, BAG.high - 0.012, 0.005), fingers: dir(0.35, -0.9, 0.1), palm: dir(0.2, -0.1, -0.95), elbow: dir(-1, 0.45, -0.1) };
    const lies = onBag(0, BAG.high + 0.012, 0);
    if (gives >= 0) {
      const G = GIVES;
      goes(R, hold(gives, G.opens + 0.45, G.has + 0.5, 0.4, 0.45), inside);
      goes(R, ramp(gives, G.has, G.lays) * (1 - ramp(gives, G.lays + 0.1, G.lays + 0.5)), { at: onBag(-0.06, BAG.high + 0.06, 0.02), fingers: dir(0.9, -0.2, 0.2), palm: dir(0, -1, -0.1), elbow: dir(-1, 0.1, -0.2) });
      const stroke = clamp((gives - G.smooths) / (G.offers - G.smooths - 0.2)) * 1.999; // (the second one ends at the tips, and stays there)
      const along = ease(clamp((stroke % 1) / 0.72)) * (1 - ease(clamp(((stroke % 1) - 0.72) / 0.28)) * (stroke < 1 ? 1 : 0));
      const lifted = 0.03 * Math.sin(Math.PI * clamp(((stroke % 1) - 0.72) / 0.28));
      goes(R, hold(gives, G.smooths - 0.4, G.offers + 0.6, 0.4, 0.6), { at: onBag(mix(-0.1, 0.09, along), BAG.high + 0.045 + lifted, 0.012), fingers: dir(0.75, -0.55, 0.3), palm: dir(0.1, -0.95, -0.25), elbow: dir(-1, -0.25, -0.3) });
      goes(L, hold(gives, G.lays - 0.2, G.offers + 0.3, 0.5, 0.5), { at: onBag(0.12, BAG.high + 0.015, -0.035), fingers: dir(-0.7, -0.2, 0.6), palm: dir(-0.1, -1, 0), elbow: dir(1, -0.3, -0.3) });
      goes(R, hold(gives, G.offers + 0.25, G.end - 0.6, 0.8, 0.6), offers);
      glove.visible = gives > G.has - 0.1 && gives < G.gone;
      gloveInHand = 1 - hold(gives, G.lays + 0.1, G.offers + 0.3, 0.3, 0.3);
    } else {
      const T = TAKES;
      goes(R, hold(takes, 0, T.has + 0.15, 0.55, 0.6), offers);
      const over = 0.16 * (1 - ramp(takes, T.opens + 0.75, T.in - 0.05)); // over the mouth of the bag first, and then down into it: the fingers of it are long
      goes(R, hold(takes, T.opens - 0.15, T.in + 0.2, 0.55, 0.35), { ...inside, at: inside.at.clone().add(dir(0, over, 0.05)) });
      glove.visible = takes > T.has && takes < T.in;
      gloveInHand = 1;
      goes(L, hold(takes, 0, T.opens, 0.5, 0.5), { at: onBag(0.095, BAG.high + 0.016, -0.02), fingers: dir(-0.5, -0.35, 0.75), palm: dir(-0.35, -0.9, 0.1), elbow: dir(1, 0.05, -0.3) });
    }
    glove.position.copy(lies);
    glove.quaternion.copy(bag.group.quaternion);
  }

  return {
    struck,
    site,
    pose(m) {
      partWay(f, m.k, () => pose(m));
    },
  };
}

/** Seconds from the word: she opens the bag, has the glove, shuts it, lays it down, smooths it, holds it out, and it is taken. */
const GIVES = { opens: 0.6, has: 1.7, shuts: 2.2, lays: 2.9, smooths: 3.5, offers: 6.7, gone: 8.6, end: 9.6 } as const;
/** And back: it is put into her hand; the bag is opened, it goes in, and the bag is shut. */
const TAKES = { has: 0.55, opens: 1.6, in: 2.9, shuts: 3.6, end: 4.6 } as const;
