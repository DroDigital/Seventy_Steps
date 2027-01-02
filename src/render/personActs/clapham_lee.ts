/**
 * Major Sir Eric Moreland Clapham-Lee (docs/those_who_wait/clapham_lee.md §3): THE CASE DOES THE LOOKING, AND THE BODY GOES WITH IT. His head is in the case, and what stands on his
 * shoulders is wax: so the case comes round to whoever is there first, then the shoulders, and the face last of all, and wrong by a hand's breadth. It never blinks, its mouth never moves,
 * and it looks at nothing. About twenty seconds a round, never twice the same: the case listens to its left and to its right; the left hand takes it, and the right, which has held it for
 * thirteen years, opens and closes twice; it is brought up to his chest and says something low, and his man comes half a step nearer (majors_man.ts); he sets his cuff right as a surgeon does.
 *
 * While somebody else carries the case he stands with both hands held out. When it is over he sits down on his man's upturned box, which stood behind him all the while: with the case on his
 * knees, both hands on its lid; or his hands lie open, and one goes up to the cap and finds it at the second try; or one arm hangs out from his side about a handle that is not there.
 * What he has about him: blackCase.ts. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { REGIONS } from '../../data/regions';
import { SHUT_INS } from '../../data/shutIns';
import { caseLevel, CASE_VOICE } from '../caseVoice';
import { standFire } from '../looseFires';
import { toWorld } from '../../world/worldMap';
import type { Figure } from '../figures';
import { partWay } from './blend';
import { BlackCase, CANDLE, candleForm, CASE, coatForm, CRATE, crateForm, hung, PAPER, paperForm, pencilForm, SAID } from './blackCase';
import { Company } from './company';
import { Gaze } from './gaze';
import type { Moment, PersonAct, Struck } from './index';
import { Life } from './life';
import { clamp, ease, Follower, hold, inFigure, mix, ramp, V } from './limbs';
import { oldStanding } from './motion/oldStanding';
import { Rounds } from './rounds';
import { Take, toAndFro } from './takes';
import { goes, handOf, open, reach, type Hand } from './touch';
import { Tread, turnedPrints, type Stance } from './tread';

const SEED = 905;

/** His standings, by the order of his data (data/placePeople/clapham_lee.ts `at`). */
const [CARRIED, LETTER, KNEES, COATED, FURNACE, WATCHES, STEP] = [0, 1, 2, 3, 4, 5, 6];
const HANDS = { round: 17, out: 9, rise: 1.7, sink: 2.8 } as const; // seconds: while another carries the case
const ON_KNEES: readonly number[] = [LETTER, KNEES];
const EMPTY: readonly number[] = [COATED, FURNACE];
const GONE: readonly number[] = [WATCHES, STEP];
/** What he comes to later, and how he is found until then: nobody sees a coat come upon him, or a sheet of paper. It is so when one has been away. */
const UNTIL: Readonly<Record<number, number>> = { [LETTER]: KNEES, [COATED]: FURNACE, [WATCHES]: STEP };
const AWAY = 15; // metres of the figure's

const DOOR = ((who) => toWorld(REGIONS.find((r) => r.id === who.region)!, who.at))(SHUT_INS.find((one) => one.id === 'assistant')!); // the lit door he never can find

const STANDS: Stance = { R: [-0.135, 0.005, -0.17], L: [0.135, 0.02, 0.19] };
const SITS: Stance = { R: [-0.17, 0.07, -0.2], L: [0.17, 0.085, 0.22] };
const FIRE = [-1.25, -4.2, 0.62] as const; // before the iron door of the furnace, in his place's own metres (world/scenes/university.ts)
const BOX_AT = -0.43; // metres behind him that it stands
const GRIP = [0.016, 0.01] as const; // from his knuckles to the rod in his fist: up, and before him where the arm is bent

interface Round {
  left: number; // the case begins to turn to its left...
  right: number; // ...to its right...
  ahead: number; // ...and back
  how: readonly [number, number]; // how far it turns each way, radians
  beats: readonly (readonly [is: 'change' | 'low' | 'cuff', at: number])[];
  end: number;
}
const LASTS = { change: 6.2, low: 5.6, cuff: 4.4 } as const;

export function roundOf(c: number): Round {
  let [i, t] = [0, 0];
  const some = (least: number, more: number): number => (t += least + more * hash2(SEED, c, i++));
  const left = some(1.6, 1.5);
  const right = some(2.6, 1.6);
  const ahead = some(2.5, 1.7);
  const all = ['change', 'low', 'cuff'] as const;
  const first = Math.floor(hash2(SEED, c, 20) * 3);
  const back = hash2(SEED, c, 21) < 0.5 ? 1 : 2;
  const order = [all[first]!, all[(first + back) % 3]!, all[(first + 2 * back) % 3]!].slice(0, hash2(SEED, c, 22) < 0.35 ? 3 : 2);
  const beats = order.map((is) => {
    const at = some(0.9, 1.7);
    t += LASTS[is];
    return [is, at] as const;
  });
  return { left, right, ahead, how: [0.95 + 0.4 * hash2(SEED, c, 23), -0.42 - 0.3 * hash2(SEED, c, 24)], beats, end: some(1.2, 1.6) };
}

/** With the case on his knees: what his fingers go to, one thing after the other. */
interface Found {
  what: 'dent' | 'catch' | 'seam';
  at: number;
  until: number;
  end: number;
}
function foundOf(c: number): Found {
  const at = 1.8 + 2.6 * hash2(SEED, c, 40);
  const until = at + 3.4 + 2 * hash2(SEED, c, 41);
  return { what: (['dent', 'catch', 'seam'] as const)[(c + (hash2(SEED, Math.floor(c / 3), 42) < 0.5 ? 0 : 1)) % 3]!, at, until, end: until + 1.2 + 1.4 * hash2(SEED, c, 43) };
}

/** A line of the letter to Lieutenant Hill's mother. */
interface Line {
  from: number;
  stops: number; // for a word...
  part: number; // ...so far along it
  to: number;
  long: number; // 0 to 1: how much of the sheet's breadth it takes
  thinks: number;
  end: number;
}
function lineOf(c: number): Line {
  const from = 0.7 + 0.5 * hash2(SEED, c, 80);
  const long = 0.55 + 0.45 * hash2(SEED, c, 81);
  const part = 0.3 + 0.4 * hash2(SEED, c, 82);
  const stops = from + 5 * long * part;
  const to = stops + 0.9 + 5 * long * (1 - part);
  const thinks = c % 3 === 2 ? 1 : hash2(SEED, c, 83) < 0.25 ? 0.6 : 0;
  return { from, stops, part, to, long, thinks, end: to + 1.8 + thinks * (1.5 + 3 * hash2(SEED, c, 84)) };
}

/** The arm that is still at its post: when it turns to the left and to the right, each time otherwise. */
interface Post {
  left: number;
  right: number;
  ahead: number;
  how: readonly [number, number];
  end: number;
}
function postOf(c: number): Post {
  const left = 2 + 5 * hash2(SEED, c, 90);
  const right = left + 2.6 + 2 * hash2(SEED, c, 91);
  const ahead = right + 2.6 + 2 * hash2(SEED, c, 92);
  return { left, right, ahead, how: [0.6 + 0.6 * hash2(SEED, c, 93), -0.3 - 0.5 * hash2(SEED, c, 94)], end: ahead + 4 + 7 * hash2(SEED, c, 95) };
}

/** Where his hand goes up to the cap, seconds after somebody has stopped before him. */
const CAP = { up: 0.9, misses: 1.95, tries: 2.5, finds: 3.1, down: 4.6, end: 5.6 } as const;

export function claphamLee(f: Figure): PersonAct {
  const k = 1 / f.root.scale.y;
  const crate = hung(f, f.root, crateForm(), 'wood');
  crate.scale.setScalar(k);
  crate.position.set(0.01, 0, BOX_AT);
  crate.rotation.y = 0.07;
  const held = new BlackCase(f);
  const paper = hung(f, held.object, paperForm(), 'cloth');
  paper.position.set(0.012, -CASE.lid + 0.004, -0.09);
  paper.rotation.y = Math.PI + 0.05;
  const pencil = hung(f, f.root, pencilForm(), 'wood');
  const candle = hung(f, held.object, candleForm(), 'cloth'); // he has no use for it; one lights a candle to write a letter
  candle.position.set(CANDLE.at[0], -CASE.lid, CANDLE.at[1]);
  const SEAT = CRATE.high * k + 0.088; // his hips over the ground, once he sits
  const coat = hung(f, f.torso, coatForm(0.02, SEAT), 'cloth');
  coat.visible = false;

  const life = new Life();
  const company = new Company(SEED, 5.2, 2.4);
  const rounds = new Rounds(roundOf, 0.7);
  const finds = new Rounds(foundOf, 0.6);
  const letters = new Rounds(lineOf);
  const posts = new Rounds(postOf);
  const [nibX, nibY, nibZ] = [new Follower(2.6), new Follower(1.6), new Follower(1.3)];
  const tread = new Tread(0.5, 0.05, 0.3);
  const gaze = new Gaze(0.42, 0.95); // (wax on a neck that is not its own: nothing about it is quick)
  const stands = new Take(oldStanding);
  const struck: Struck[] = [];
  const looks = new Follower(0.95, 0.82);
  const [twistWay, rollWay, leanWay] = [new Follower(0.55, 0.95), new Follower(0.6, 0.9), new Follower(0.6, 0.95)];
  const reachWay = new Follower(0.8, 0.9);
  const [caseX, caseY, caseZ] = [new Follower(1.15, 0.95), new Follower(1.05, 0.95), new Follower(1.15, 0.95)];
  let faced = 0; // the way his feet are to point, radians to the left of his own front
  let sat = -1; // 0 to 1: how far he has sat down
  let has = 1; // 0 to 1: how far the case is in his hands, and no longer in the investigator's
  let begun = false;
  let wrong = 1; // to which side of whoever is there the face looks
  let said = false;
  let creaks = 0; // seconds since the leather was last heard
  let caught = false;
  const fire = { at: new THREE.Vector3(), power: 0, hue: 'sickly' as const }; // in the furnace, once his head is in it
  const flame = { at: new THREE.Vector3(), power: 0, candle: true as const };
  let found = -1; // the standing he is seen in
  let stroke = 0; // seconds of writing
  let settled = true;
  let kept = 0; // seconds into what his hands do while another carries it: held out, sunk, and out again
  const filled = { R: 1, L: 1 }; // how far each is out
  let reaches = 0; // -1 to 1: how far his right (-1) or his left hand (1) is out along the case, and the shoulder after it
  const loud = new Follower(3.4, 0.6); // how loud the case is, as it is seen

  const sounds = (what: Struck['what'], at: THREE.Vector3, force: number): void => {
    struck.push({ what, at: f.root.localToWorld(at.clone()), force });
  };

  function pose(m: Moment): void {
    const { dt } = m;
    if (found !== m.n && (found < 0 || UNTIL[m.n] === undefined || !m.me || Math.hypot(m.me.x, m.me.z) > AWAY)) found = m.n;
    const n = found === m.n ? m.n : UNTIL[m.n]!;
    struck.length = 0;
    company.step(m);
    const { met, seen, bearing, talk } = company;
    const w = (seed: number, pace = 1): number => life.w(seed, pace);
    const sits = n >= LETTER && n <= STEP;
    const sleeps = n === COATED;
    if (!begun) [sat, has, begun] = [sits ? 1 : 0, n === CARRIED ? 0 : 1, true];
    sat = clamp(sat + ((sits ? 1 : -1) * dt) / 2.1);
    const down = ease(sat);
    const withCase = n !== CARRIED && !EMPTY.includes(n) && !GONE.includes(n);
    has = withCase ? Math.min(1, has + dt / 0.9) : 0;
    kept = n !== CARRIED || (met && seen < dt * 2) ? 0 : kept + dt; // (whoever comes may be bringing it: they are out at once)
    for (const [h, after] of [['R', 0], ['L', 0.45]] as const) {
      const out = n !== CARRIED || Math.max(0, kept - after) % HANDS.round < HANDS.out;
      filled[h] = clamp(filled[h] + (out ? dt / HANDS.rise : -dt / HANDS.sink));
    }
    if (met && seen < dt * 2) wrong = hash2(SEED, rounds.n, 60) < 0.5 ? 1 : -1;
    creaks += dt;
    const voice = loud.step(caseLevel(m.time), dt);
    const seat = THREE.MathUtils.smoothstep(sat, 0.15, 1);

    life.step(dt, sleeps ? 0.95 : 1.35 + 0.2 * talk);
    const breath = life.breath;
    const lt = toAndFro(life.time * 0.8, stands.seconds);
    const [lh, ll, lc] = [stands.life('hips', lt), stands.life('lean', lt), stands.life('chest', lt)];

    // Somebody is there, or something fights close by: the case first, a third of a second after; the feet and the shoulders when it has found them; the face when all that is done.
    const foe = m.foe ? Math.atan2(m.foe.x, m.foe.z) : null;
    const toward = foe ?? bearing;
    const heeds = sits ? 0 : foe !== null ? 1 : met ? ramp(seen, 0.2, 0.7) : 0;
    rounds.step(dt, heeds > 0 || sits || n === CARRIED);
    const { t, r, at } = rounds;
    const comes = !sits && (m.spoken || foe !== null || (met && seen > 0.85)) && Math.abs(wrapAngle(toward - faced)) > (m.spoken ? 0.22 : 0.5);
    const goal = comes ? clamp(toward, -2.6, 2.6) : !met && company.alone > 3.5 && !foe ? 0 : faced;
    faced += clamp(wrapAngle(goal - faced), -1.5 * dt, 1.5 * dt);
    const stance = turnedPrints({ R: lerped(STANDS.R, SITS.R, seat), L: lerped(STANDS.L, SITS.L, seat) }, sits ? faced * (1 - seat) : faced);
    const legs = tread.plan(f, stance, dt, 0.5);

    // What the case does in a round: it looks to its left, stops, looks to its right, as a head does that listens; and never quite stands still where it has stopped.
    const beat = (is: Round['beats'][number][0]): number => {
      const one = r.beats.find(([what]) => what === is);
      return one && at > 0 ? t - one[1] : -1;
    };
    const [change, low, cuff] = [beat('change'), beat('low'), beat('cuff')];
    const turnL = at * ramp(t, r.left, r.left + 1.2) * (1 - ramp(t, r.right, r.right + 1.5));
    const turnR = at * ramp(t, r.right, r.right + 1.5) * (1 - ramp(t, r.ahead, r.ahead + 1.1));
    const again = 0.16 * at * (hold(t, r.left + 1.7, r.right, 0.35) - hold(t, r.right + 2, r.ahead, 0.35)); // (a little farther, when it has heard something)
    const fore = { change: at * hold(change, 0, 5.9, 0.85, 1), low: at * hold(low, 0, 5.2, 0.95, 1.15), cuff: at * hold(cuff, 0.1, 4, 0.8, 0.9) };
    const rest = 0.28 + 0.07 * w(31, 0.35);
    const scan = mix(rest, r.how[0], turnL) + (r.how[1] - rest) * turnR + again - rest * Math.max(fore.change, fore.low);
    const own = wrapAngle(toward - legs.yaw);
    const wants = mix(legs.yaw + scan, legs.yaw + clamp(own, -0.75, 1.65) + 0.05 * w(33, 0.6), heeds);
    const look = looks.step(wants, dt * (foe !== null ? 1.6 : 1));

    // The hips. He was told to stand at ease, and has not: both feet, very straight, and his right shoulder an inch lower than the other.
    const heavy = withCase && !sits ? 1 : n === CARRIED ? 0 : GONE.includes(n) ? 0.8 : 0;
    const lifted = Math.max(fore.change * 0.7, fore.low, talk * (withCase && !sits ? 1 : 0), foe !== null ? 0.6 : 0);
    const going = Math.sin(Math.PI * sat); // on his way down, or up
    f.body.position.set(
      legs.x + 0.06 * legs.over * (1 - seat) + 0.02 * heavy + 0.45 * lh[0] * (1 - seat) + 0.008 * w(74, 0.7) * (0.45 + 0.9 * seat),
      mix(0.895 - 0.018 * Math.abs(legs.swing) + 0.3 * lh[1], SEAT, down) + 0.001 * breath,
      mix(legs.z - 0.012 * lifted, BOX_AT + 0.025, down) + 0.4 * lh[2] * (1 - seat),
    );
    f.body.rotation.set(0.3 * going + 0.4 * ll[0] * (1 - seat) - 0.02 * lifted - 0.05 * seat + 0.01 * w(75, 0.6) * (0.3 + seat), legs.yaw + 0.008 * w(76, 0.45), -0.025 * heavy + 0.5 * ll[2] * (1 - seat) + 0.02 * legs.over, 'YXZ');
    const shoulders = twistWay.step(clamp(wrapAngle(look - legs.yaw) * 0.16, -0.14, 0.22) + heeds * clamp(own, -0.4, 0.4) * ramp(seen, 0.7, 1.6) + (sits ? 0.03 * w(6, 0.2) : 0), dt);
    const roll = rollWay.step(heavy * (0.075 - 0.03 * lifted) + 0.05 * hold(cuff, 0.3, 3.8, 0.6) * at, dt);
    const lean = leanWay.step(-0.035 * lifted + 0.05 * hold(cuff, 0.5, 3.6, 0.6) * at + (sleeps ? 0.2 : n === LETTER ? 0.1 : n === KNEES ? 0.07 : EMPTY.includes(n) ? 0.06 : 0), dt);
    const goesAlong = reachWay.step(reaches, dt);
    f.torso.rotation.set(
      0.45 * lc[0] + lean + 0.34 * going - 0.016 * breath * (sleeps ? 2 : 1) - (sits ? 0 : 0.02),
      shoulders - 0.06 * goesAlong + 0.4 * lc[1],
      roll - 0.1 * goesAlong + 0.5 * lc[2] + 0.008 * w(3, 0.3),
      'YXZ',
    );
    tread.stand(f, m.ground);

    // The face. It is carried along, and that is all; but for whoever is there it is turned at last, by hands that cannot see where.
    const chest = legs.yaw + shoulders;
    let face = legs.yaw + 0.5 * shoulders;
    if (met && !sits) face = mix(face, chest + clamp(wrapAngle(bearing - chest), -0.7, 0.7) + 0.27 * wrong, ramp(seen, 1.7, 2.3));
    if (n === WATCHES) face = clamp(wrapAngle(Math.atan2(DOOR.x - f.root.position.x, DOOR.z - f.root.position.z) - f.root.rotation.y), chest - 1.12, chest + 1.12);
    gaze.angles(f, face, (sleeps ? 0.42 + 0.02 * breath : 0.02) + 0.2 * going, dt, { tilt: sleeps ? 0.12 : 0.02 });

    // The hands.
    const dir = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyAxisAngle(V(0, 1, 0), chest);
    const from = (x: number, y: number, z: number): THREE.Vector3 => V(x, 0, z).applyAxisAngle(V(0, 1, 0), chest).add(V(f.body.position.x, y, f.body.position.z));
    const b = 0.004 * breath;
    const R: Hand = { at: from(-0.3, 0.83 + b, 0.05), fingers: dir(0.02, -1, 0.1), thumb: dir(-0.5, 0, 0.85), elbow: dir(-0.45, -0.1, -1) };
    const L: Hand = { at: from(0.3, 0.83 + b, 0.05), fingers: dir(-0.02, -1, 0.1), thumb: dir(0.5, 0, 0.85), elbow: dir(0.45, -0.1, -1) };
    let [curlR, curlL] = [-0.35, -0.5 + 0.1 * w(41, 0.4)];
    let hangs: (() => void) | null = null; // from the hand it is in, once that is where it is
    const lap = f.body.position.y + 0.078; // the top of his thighs

    if (withCase && !sits) {
      // Where the handle is: at the end of his arm; before him; at his chest; or held out toward whoever speaks, as one holds up a lamp.
      const aside = clamp(wrapAngle(bearing - chest), -0.6, 0.6);
      const line = m.spoken ? m.since : 99;
      const nods = 0.024 * hold(line, 0.1, 0.9, 0.25, 0.5) + 0.03 * voice; // (it is the only thing of him that speaks)
      const p = V(-0.415, 0.8, 0.09);
      p.lerp(V(0.03, 0.97, 0.37), fore.change);
      p.lerp(V(0.0, 1.37, 0.35), fore.low);
      p.lerp(V(-0.395, 0.89, 0.27), fore.cuff);
      if (foe !== null) p.lerp(V(-0.1, 1.08, 0.38), 0.8);
      p.lerp(V(-0.14 + 0.4 * Math.sin(aside), 1.03 + nods - 0.02 * ramp(line, 2, 7), 0.3 + 0.17 * Math.cos(aside)), ease(talk) * (1 - 0.15 * hold(line, 4, 12, 1.5)));
      const wanted = from(caseX.step(p.x, dt), caseY.step(p.y, dt) + b, caseZ.step(p.z, dt));
      const yaw = look;
      const along = V(-Math.cos(yaw), 0, Math.sin(yaw)); // the handle, toward the thumb of a right hand
      const slant = clamp((wanted.y - 0.8) / 0.4);
      const onL = at * hold(change, 1.0, 4.9, 0.55, 0.6);
      const offR = at * hold(change, 1.55, 4.35, 0.5, 0.6);
      const grip: Partial<Hand> = { at: wanted.clone().addScaledVector(along, 0.03 * onL), fingers: dir(0.05, -1, 0.15 + 0.75 * slant), thumb: along.clone().add(V(0, 0.1, 0)), elbow: dir(-0.8, -0.6, -0.45) };
      goes(R, 1 - offR, grip);
      R.thumb = along.clone().lerp(dir(-0.3, 0.75, 0.6), offR);
      goes(L, onL, { at: wanted.clone().addScaledVector(along, -0.03), fingers: dir(-0.05, -1, 0.15 + 0.75 * slant), thumb: along.clone().negate(), elbow: dir(0.55, -0.75, -0.6) });
      curlR = mix(0.3, -0.4, offR);
      curlL = mix(curlL, 0.3, onL);
      // Free, for as long as it takes to open it and close it twice.
      const u = change - 2.0;
      const opens = at * (hold(u, 0, 1.0, 0.4, 0.45) + hold(u, 1.15, 2.3, 0.4, 0.5));
      goes(R, offR, { at: from(-0.25, 1.0 + 0.03 * opens + b, 0.36), fingers: dir(0.12, 0.12 + 0.25 * opens, 1), elbow: dir(-0.5, -0.85, -0.3) });
      curlR = mix(curlR, mix(0.25, -2.2, opens), offR);

      // Something low: his left hand lies against the leather, as one holds a friend by the sleeve.
      const side = from(0.215, wanted.y - 0.16, 0.36);
      const leans = at * hold(low, 0.55, 4.6, 0.7, 0.8);
      goes(L, leans, { at: side, fingers: dir(-0.3, 0.45, 0.85), thumb: dir(-0.2, 1, -0.3), elbow: dir(0.7, -0.7, -0.2) });
      curlL = mix(curlL, -1.5, leans);
      if (low > 1.7 && low < 4 && at > 0.5 && !said) {
        said = true;
        SAID.n += 1;
        sounds('leather', wanted, 0.55);
      }
      if (low < 0) said = false;

      // His cuff: taken between finger and thumb, drawn down, drawn down again, and let be.
      const tug = at * (hold(cuff, 1.5, 2.1, 0.22, 0.2) + hold(cuff, 2.3, 2.95, 0.25, 0.3));
      const atCuff = at * hold(cuff, 0.45, 3.7, 0.75, 0.75);
      goes(L, atCuff, { at: R.at.clone().add(dir(0.05 + 0.05 * detour(atCuff), 0.1 - 0.03 * tug, 0.05 + 0.33 * detour(atCuff))), fingers: dir(-0.9, -0.2 - 0.2 * tug, 0.15), thumb: dir(0.1, 0.35, 0.95), elbow: dir(0.6, -0.85, 0.12) });
      curlL = mix(curlL, mix(-1.1, -0.2, clamp(3 * tug)), atCuff);

      // Spoken with: what a face would say, the free hand says.
      const way = company.way(5);
      const says = (a: number, z: number, up = 0.45, out = 0.7): number => ease(talk) * hold(line, a, z, up, out);
      if (way === 0) { // laid open: there it is
        const s = says(0.35, 2.3);
        goes(L, s, { at: from(0.33, 1.1, 0.36), fingers: dir(0.35, 0.1, 0.95), thumb: dir(0.9, 0.25, -0.3), elbow: dir(0.5, -0.9, -0.2) });
        curlL = mix(curlL, -1.7, s);
      } else if (way === 1) { // on the lid, as one lays a hand to one's breast
        const s = says(0.5, 2.9, 0.6);
        goes(L, s, { at: wanted.clone().add(dir(0.1, -0.035, 0.02)), fingers: dir(-0.75, -0.25, 0.5), thumb: dir(-0.55, 0.1, -0.8), elbow: dir(0.7, -0.6, -0.1) });
        curlL = mix(curlL, -1.5, s);
      } else if (way === 2) { // never mind that
        const s = says(0.3, 1.7, 0.4, 0.6);
        const wave = hold(line, 0.75, 1.15, 0.2, 0.25);
        goes(L, s, { at: from(0.3 + 0.13 * wave, 1.26, 0.34), fingers: dir(-0.35 + 0.8 * wave, 0.75, 0.5), thumb: dir(-0.55, 0.5, -0.5), elbow: dir(0.6, -0.8, -0.2) });
        curlL = mix(curlL, -1.5, s);
      } else if (way === 3) { // that way, somewhere
        const s = says(0.6, 2.4, 0.55);
        goes(L, s, { at: from(0.5, 1.12, 0.22), fingers: dir(0.75, 0.15, 0.55), thumb: dir(-0.2, 0.95, 0.2), elbow: dir(0.5, -0.9, -0.3) });
        curlL = mix(curlL, -0.9, s);
      } // (and at some it only hangs there, and listens)

      // The case is where his hand is, and lies as it lies in it.
      const hand = wanted;
      hangs = (): void => {
        const rod = along.multiplyScalar(0.03);
        const [inR, inL] = [handOf(f, 'R').at.addScaledVector(rod, -onL), handOf(f, 'L').at.add(rod)];
        held.hang(inR.lerp(inL, offR).add(V(0, GRIP[0], GRIP[1] * slant)), yaw, dt);
      };
      if (creaks > 1.1 && ((change > 0.35 && change < 0.45) || (change > 4.9 && change < 5) || (talk > 0.3 && talk < 0.4 && m.spoken))) {
        creaks = 0;
        sounds('leather', hand, 0.4);
      }
    } else if (n === CARRIED || (sat < 1 && ON_KNEES.includes(n))) {
      // Both his hands held out before him, to be filled. Nothing comes, and they sink; and a while after, with nobody's bidding, they are out again.
      const waits = 0.5 + 0.5 * w(44, 0.5);
      const rise = ease(clamp(1 - sat * 1.6));
      for (const [h, s] of [[R, -1], [L, 1]] as const) {
        const late = s * 0.012 * w(45 + s, 0.45);
        goes(h, rise * ease(s < 0 ? filled.R : filled.L), { at: from(s * 0.165, 1.03 + late + b + 0.01 * waits, 0.45), fingers: dir(-s * 0.12, 0.06, 1), thumb: dir(s, 0.16, 0.05), elbow: dir(s * 0.45, -0.95, -0.15) });
      }
      const feels = 0.5 * hold(life.time % 6.7, 2.2, 4, 0.5, 0.8);
      [curlR, curlL] = [mix(curlR, -2.4 + feels, rise * ease(filled.R)), mix(curlL, -2.4 + 0.7 * hold(life.time % 6.7, 2.45, 4.1, 0.5, 0.8), rise * ease(filled.L))];
    }

    if (ON_KNEES.includes(n)) {
      // The case on his knees; before that, for as long as he takes to sit down, upon his hands.
      const foot = V(0, mix(1.055, lap + 0.012, ramp(sat, 0.35, 0.95)), mix(0.45 + f.body.position.z, f.body.position.z + (n === LETTER ? 0.425 : 0.365), ramp(sat, 0.2, 0.95)));
      const handle = foot.clone().add(V(0.0, CASE.foot * k, 0)).applyAxisAngle(V(0, 1, 0), faced * (1 - seat));
      const yaw = legs.yaw + 0.05 * w(51, 0.16);
      held.hang(handle, yaw, dt, 0);
      if (sat < 0.5) settled = false;
      if (sat > 0.9 && !settled) {
        settled = true;
        sounds('leather', handle, 0.5);
      }
      const on = ramp(sat, 0.8, 1);
      const lid = (x: number, y: number, z: number): THREE.Vector3 => held.point(V(x, -CASE.lid + y, z));
      finds.step(dt, sat < 1 || n === LETTER);
      const u = finds.t;
      const now = finds.r;
      const at2 = finds.at;
      const gone = at2 * hold(u, now.at, now.until, 1, 1.1);
      reaches = n === KNEES ? (now.what === 'dent' ? 1 : -1) * at2 * hold(u, now.at - 0.25, now.until - 0.2, 0.8, 0.9) : 0;
      const s = (seed: number, size: number): number => size * w(seed, 1.1);
      const shifts = at2 * hold(u, now.at + 0.55, now.until + 0.5, 1.1, 1.2); // the other hand, which lets it, comes along a little behind
      goes(L, on, { at: lid(0.125 - (now.what === 'dent' ? 0 : 0.045 * shifts), 0.026, -0.035 + (now.what === 'dent' ? 0 : 0.05 * shifts)), fingers: dir(-0.35, -0.12, 0.95), thumb: dir(-0.9, 0.1, -0.35), elbow: dir(0.75, -0.6, -0.35) });
      goes(R, on, { at: lid(-0.125 + (now.what === 'dent' ? 0.06 * shifts : 0), 0.028, -0.015 + (now.what === 'dent' ? 0.05 * shifts : 0)), fingers: dir(0.4, -0.12, 0.92), thumb: dir(0.9, 0.1, -0.4), elbow: dir(-0.75, -0.6, -0.35) });
      [curlL, curlR] = [mix(curlL, -1.6 + s(52, 0.12), on), mix(curlR, -1.6 + s(53, 0.12), on)];
      if (n === KNEES && on > 0) {
        if (now.what === 'dent') { // down the corner, into it, and round it
          const g = gone * on;
          goes(L, g, { at: held.point(V(CASE.dent.x + 0.052 + s(54, 0.006), mix(-0.12, CASE.dent.y + 0.035, ramp(u, now.at + 0.5, now.at + 1.6)) + s(55, 0.014), CASE.dent.z - 0.01 + s(56, 0.014))), fingers: dir(-0.25, -0.75, 0.6), thumb: dir(-0.5, 0.4, 0.75), elbow: dir(0.95, -0.2, -0.35) });
          curlL = mix(curlL, -1.1, g);
        } else if (now.what === 'catch') { // over the edge to the brass; his thumb goes to it and it ticks, and is not opened
          const g = gone * on;
          goes(R, g, { at: held.point(V(-0.03 + s(57, 0.005), -0.1, CASE.deep + 0.05)), fingers: dir(0.55, -0.8, -0.1), thumb: dir(0.75, 0.55, -0.2), elbow: dir(-0.95, 0.1, 0.1) });
          curlR = mix(curlR, -0.8, g);
          if (!caught && u > now.at + 1.9 && at2 > 0.9) {
            caught = true;
            sounds('catch', held.point(CASE.catch), 0.7);
          }
        } else { // along the stitching of the lid, from one end to the other
          const g = gone * on;
          const along = ramp(u, now.at + 0.7, now.until - 0.7);
          goes(R, g, { at: lid(mix(-0.14, 0.09, along), 0.022, CASE.deep - 0.03), fingers: dir(0.25, -0.25, 0.95), thumb: dir(0.95, 0.1, -0.25), elbow: dir(-0.85, -0.4, -0.2) });
          curlR = mix(curlR, -1.35, g);
        }
        if (now.what !== 'catch') caught = false;
      }
      if (n === LETTER && on > 0) {
        // Large, careful letters, a line of them and then the next; between two lines his left hand asks where the edge is; and after the third he stops, and the pencil hangs over the paper.
        letters.step(dt);
        const [line, into] = [letters.r, letters.t];
        const writes = hold(into, line.from, line.to, 0.2, 0.25) * (1 - 0.9 * hold(into, line.stops, line.stops + 0.9, 0.2, 0.25));
        if (writes > 0.5) stroke += dt;
        const pen = Math.sin(stroke * 7.3) * 0.5 + Math.sin(stroke * 11.9 + 1) * 0.5;
        const half = PAPER.half - 0.025;
        const done = ramp(into, line.from, line.stops) * line.part + ramp(into, line.stops + 0.9, line.to) * (1 - line.part);
        const back = ramp(into, line.to + 0.5, line.to + 1.5);
        const to = lid(
          nibX.step(0.012 + mix(half, half - 2 * half * line.long, done * (1 - back)), dt),
          0.006 + nibY.step((1 - writes) * (0.022 + 0.03 * line.thinks * hold(into, line.to + 0.3, line.end - 0.4, 0.8, 0.8)), dt) + 0.002 * Math.sin(stroke * 9.1) * writes,
          nibZ.step(-0.042 - (letters.n % 3 + back * (letters.n % 3 === 2 ? -2 : 1)) * 0.021, dt) + 0.006 * pen * writes,
        );
        const point = to;
        const slope = dir(-0.35, 0.8, -0.42).normalize();
        goes(R, on, { at: point.clone().addScaledVector(slope, 0.06).add(dir(-0.022, 0.012, -0.012)), fingers: dir(0.5, -0.45, 0.7), thumb: dir(0.6, -0.1, -0.7), elbow: dir(-0.95, -0.35, -0.1) });
        curlR = mix(curlR, -0.15, on);
        const edge = hold(into, line.to + 0.1, line.end - 0.2, 0.5, 0.5);
        goes(L, on, { at: lid(0.15 - 0.012 * w(58, 0.4), 0.02, -0.085 + 0.05 * edge * Math.sin(into * 2.4)), fingers: dir(-0.85, -0.15, 0.5), thumb: dir(-0.5, 0.1, -0.85), elbow: dir(0.85, -0.4, -0.3) });
        curlL = mix(curlL, -1.5, on);
        pencil.position.copy(point);
        pencil.quaternion.setFromUnitVectors(V(0, 1, 0), slope);
      }
    }

    if (EMPTY.includes(n) || GONE.includes(n)) {
      // Nothing in them.
      const knee = (s: number, out: number): THREE.Vector3 => inFigure(f, s < 0 ? f.legR : f.legL, V(0, -out, 0.1));
      for (const [h, s] of [[R, -1], [L, 1]] as const) {
        goes(h, seat, { at: knee(s, 0.3).add(V(-s * 0.012, 0.022 + b, 0)), fingers: dir(-s * 0.3, 0.02, 0.95), thumb: dir(s * 0.95, 0.12, 0.28), elbow: dir(s * 0.7, -0.6, -0.5) });
      }
      curlR = mix(curlR, -2.2 + 0.1 * w(61, 0.3), seat);
      curlL = mix(curlL, -2.1 + 0.1 * w(62, 0.27), seat);
      if (n === FURNACE && seen >= 0) {
        // Up to where the cap ought to be. It is not there; it is a little higher.
        const brim = inFigure(f, f.head, V(-0.094, 0.262, 0.095));
        const beside = inFigure(f, f.head, V(-0.2, 0.15, 0.1));
        const up = hold(seen, CAP.up, CAP.end, CAP.misses - CAP.up, CAP.end - CAP.down);
        const to = beside.add(V(0.03 * hold(seen, CAP.misses, CAP.tries, 0.2, 0.25), -0.05 * hold(seen, CAP.misses + 0.15, CAP.tries + 0.1, 0.25, 0.3), 0.02)).lerp(brim, ramp(seen, CAP.tries, CAP.finds));
        const swing = V(-0.22, 0.02, 0.16).multiplyScalar(Math.sin(Math.PI * clamp(up)) * 0.8); // out before the breast, not through it
        goes(R, up, { at: to.add(swing), fingers: dir(0.5, 0.82, -0.05), thumb: dir(0.45, -0.4, -0.75), elbow: dir(-0.95, -0.35, 0.25) });
        curlR = mix(curlR, -1.3 + 0.6 * ramp(seen, CAP.finds, CAP.finds + 0.3), up);
      }
      if (GONE.includes(n)) {
        // The right one is still at its post. Now and then it turns, slowly, to the left, and stops, and to the right: as it did for thirteen years.
        posts.step(dt);
        const { left, right, ahead, how } = posts.r;
        const turns = 0.22 + 0.06 * w(63, 0.3) + how[0] * hold(posts.t, left, right, 1.2, 1.5) + how[1] * hold(posts.t, right, ahead, 1.5, 1.2);
        goes(R, seat, { at: from(-0.475 + 0.01 * w(64, 0.33), f.body.position.y + 0.055 + b, 0.07 + 0.016 * w(65, 0.27)), fingers: dir(-0.05, -1, 0.12), thumb: V(-Math.cos(turns), 0.05, Math.sin(turns)), elbow: dir(-0.5, -0.1, -1) });
        curlR = mix(curlR, 0.3, seat);
      }
    }
    reach(f, 'R', R, dt);
    reach(f, 'L', L, dt);
    hangs?.();
    open(f, 'R', curlR);
    open(f, 'L', curlL);

    held.object.visible = withCase;
    CASE_VOICE.carried = n === CARRIED;
    f.root.localToWorld(CASE_VOICE.at.copy(withCase ? held.point(V(0, -0.2, 0)) : f.torso.position));
    paper.visible = n === LETTER && sat > 0.95;
    pencil.visible = paper.visible;
    candle.visible = paper.visible;
    flame.power = paper.visible ? CANDLE.power * (0.93 + 0.05 * w(81, 2.9) + 0.03 * w(82, 6.3)) : 0;
    if (paper.visible) {
      const wick = f.root.localToWorld(held.point(V(CANDLE.at[0], -CASE.lid + CANDLE.high, CANDLE.at[1])));
      standFire(wick.x, wick.y, wick.z, CANDLE.flame, { form: 'wick', full: CANDLE.flame, own: 0.37 });
      flame.at.copy(wick).y += 0.06;
    }
    coat.visible = sleeps;
    // It burns up as the door is shut on it, green as the phials; and afterwards it is only the iron that is warm, and a glow in the joints of it.
    const burns = n === FURNACE ? 1 : sleeps ? 0.45 : 0;
    fire.power += (burns * (0.86 + 0.1 * w(71, 2.3) + 0.06 * w(72, 5.1)) - fire.power) * Math.min(1, dt * 1.4);
    f.root.localToWorld(fire.at.copy(m.at(FIRE[0], FIRE[1], FIRE[2])));
  }

  return {
    pose: (m) => partWay(f, m.k, () => pose(m)),
    struck,
    get lamp() {
      return flame.power > 0 ? flame : fire.power > 0.02 ? fire : undefined;
    },
  };
}

/** Out before him while a hand is on its way, and nowhere once it is there: so that it does not go through him. */
const detour = (k: number): number => Math.sin(Math.PI * clamp(k));
const lerped = (a: readonly [number, number, number], b: readonly [number, number, number], t: number): [number, number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
