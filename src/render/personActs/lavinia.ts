/**
 * Lavinia Whateley on the ridge of the whippoorwills (docs/those_who_wait/lavinia.md). She rocks a big child that is not in her arms, from one bare foot to the other, with her
 * chin down over it; the rocking dies away, her better ear comes round to the hills, and she listens; it was nothing; she heaves it a little higher and begins again. Now and
 * then a long word takes the place of the hum, a syllable to a step, or her free hand strokes hair that is not there.
 *
 * Somebody comes: her head is with them at once; then she is glad of it; then the rest of her comes round. Spoken with, she leans in as over a fence and forgets her arms.
 * When the birds are quiet she is as still as the tree. Told the truth, her arms come down a hand's breadth at a time; she looks at what is in them, wipes them on the apron, and sits,
 * and is found sitting from then on, breathing, who had no breath before. After the kindness she stands turned to the hills, rocks faster, and nods to them.
 *
 * Under it is a recorded body: `rocking` is somebody who shifts their weight from foot to foot (her round deals its swings out in another order each time), `oldStanding` how
 * an old body holds itself up, `listening` a woman who hears something out. The arms, the head, the feet and all that is hers are made here.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { part, shade, type Figure } from '../figures';
import { tint } from '../meshKit';
import { BASE } from '../palette';
import { partWay } from './blend';
import { Company } from './company';
import { Gaze } from './gaze';
import { Hangs } from './hangs';
import type { Measure, Moment, PersonAct } from './index';
import { Track } from './keys';
import { Life } from './life';
import { clamp, ease, Follower, hold, inFigure, mix, ramp, V } from './limbs';
import { listening as listeningTake } from './motion/listening';
import { oldStanding } from './motion/oldStanding';
import { rocking } from './motion/rocking';
import { Rounds } from './rounds';
import { Join, Take, toAndFro } from './takes';
import { chestWay, goes, open, reach, type Hand } from './touch';
import { turnedPrints, Tread, type Stance } from './tread';

const SEED = 1913;
/** Her standings, by their order in data/placePeople/lavinia.ts; in any other she rocks. */
const [SITS, HILLS, QUIET] = [0, 1, 2];

const STANDS: Stance = { R: [-0.135, -0.02, -0.2], L: [0.135, 0.03, 0.26] }; // bare feet, a little turned out
/** The low stone that she has not thought of sitting on for two years. She stands before it, looking to the grave; whoever comes up the ridge comes from behind her, and once she has turned to him it is at the back of her knees. So she sits with her face to the way up, and is found so. */
const STONE = { z: 0.6, high: 0.3 } as const;
const SEAT = Math.PI; // the way she sits, against the way she stands
const SEATED: Stance = { R: [-0.085, -0.06, -0.04], L: [0.08, -0.03, 0.05] }; // (as one stands who faces that way)
const SWAY = 1.35; // how much wider than whoever was recorded she goes
const EAR = 0.95; // radians to her left: where the better ear goes for the hills

/**
 * What is not in her arms, in the chest's own frame: a big child asleep against her, its head on her left shoulder. It sits on the left forearm; the right hand lies on its
 * back. What one sees is the room it takes: the light goes through between her and her arms.
 */
const CHILD = {
  under: V(-0.12, 0.13, 0.35),
  back: V(0.02, 0.38, 0.38),
  hair: V(0.13, 0.55, 0.31),
  elbowL: V(1, -0.12, 0.35), // they stand well off her sides: there is somebody between
  elbowR: V(-1, -0.3, 0.12),
} as const;

type Kind = 'hum' | 'word' | 'hair';

/** When each thing of one round is begun, in seconds from its start. */
interface Round {
  kind: Kind;
  hair: number; // when the hand goes up to the hair, if it does
  dies: number; // the rocking
  listen: number;
  nothing: number; // it was nothing
  settle: number;
  end: number;
  pace: number; // of the rocking, against whoever was recorded
  turned: number; // radians from her own way that she stands: with a child in one's arms one does not stand still, one goes about a little, now to this side and now to that
}

export function roundOf(c: number): Round {
  const some = (i: number, least: number, more: number): number => least + more * hash2(SEED, c, i);
  const dies = some(1, 7.6, 4.2);
  const listen = dies + some(2, 1.5, 0.5);
  const nothing = listen + some(3, 3.1, 1.6);
  const settle = nothing + some(4, 1.5, 0.5);
  const dealt = hash2(SEED, c, 5);
  return {
    kind: c > 0 && dealt > 0.7 ? 'word' : dealt > 0.36 ? 'hum' : 'hair',
    hair: some(6, 2.2, 1.2), dies, listen, nothing, settle, end: settle + some(7, 1.7, 0.4), pace: some(8, 0.88, 0.12),
    turned: c === 0 ? 0 : (c % 2 ? 1 : -1) * some(9, 0.12, 0.42),
  };
}

/** Told the truth, in seconds from the word: each hand's breadth the arms come down; the left palm is looked at, and the right; they are wiped on the apron; she turns until the stone is behind her. */
const TOLD = { lower: [1.3, 2.75, 4.05, 5.6], palms: 6.9, wipes: 10, turns: 12 } as const;
/** And then, in seconds from when her back is to it: she sits, and has sat, and her hands are in her lap. */
const SITTING = { goes: 0.3, sat: 2.5, lap: 4.1 } as const;

/** Out and home again: 0 to 1 and back, quickly and slowly. */
const flick = (u: number, out: number, home: number): number => ramp(u, 0, out) * (1 - ramp(u, out, out + home));

/** Seated, she comes to one of three things: her head sinks and is caught; she smooths the apron over her knee; she looks at the hand once more. */
const doze = (n: number): number => 7.5 + 3.5 * hash2(SEED, n, 60);

function stoneForm(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.19, 0.26, STONE.high + 0.12, 7, 2).toNonIndexed();
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = hash2(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - 0.5;
    p.setXYZ(i, x * (1.25 + 0.2 * n), y + (y > 0 ? 0.02 * n : 0), z * (0.92 + 0.2 * n));
  }
  g.translate(0, STONE.high / 2 - 0.06, 0);
  g.computeVertexNormals();
  return tint(g, shade(BASE.seaGrey, 1.05));
}

export function lavinia(f: Figure): PersonAct {
  const stone = part(f, f.root, stoneForm(), 'stone');
  stone.name = 'own-stone';
  stone.position.set(0.02, 0, STONE.z);

  const [swing, old, hears] = [new Take(rocking), new Take(oldStanding), new Take(listeningTake)];
  const lefts = swing.turns('hips', 0, 2.2); // where each of the recorded swings is farthest to the left
  const carried = new Join(0.7);
  const life = new Life();
  const company = new Company(SEED);
  const rounds = new Rounds(roundOf, 0.45);
  const tread = new Tread(0.4, 0.055, 0.2);
  const gaze = new Gaze(1.1, 0.85);
  const hangs = new Hangs();
  const [shoulders, chestYaw, facing, hushing, leaning] = [new Follower(0.75, 0.8), new Follower(0.7, 0.9), new Follower(0.75, 1), new Follower(0.35, 1), new Follower(0.8, 0.95)];
  const late = { L: new Follower(0.85, 0.42), R: new Follower(0.62, 0.5) } as const; // the arms come after her: what is in them is heavy
  const sinks = { L: new Follower(1.4, 0.75), R: new Follower(0.85, 0.5) } as const;
  const rolls = new Follower(0.6, 0.6);
  const measure: Measure = { breath: 0, whose: 'theirs', hush: 0 };

  let cycle = 0; // which of the swings is played
  let into = 0; // seconds into it
  let dealt = 0;
  let energy = 0; // how much of the rocking there is
  let toward = 0; // radians her hips are turned from her own way
  let faced = 0; // the same, before it is smoothed
  let told = -1; // seconds since the truth was told; -1: it has not been
  let down = -1; // seconds since she stood with her back to the stone; -1: she does not
  let nap = 0; // which of her small doings she is at, seated, and for how long
  let napped = 0;
  let begun = false;
  let still = 0; // seconds since she last shifted, while the birds are quiet...
  let shifts = 0; // ...and how often she has

  const length = (i: number): number => lefts[i + 1] - lefts[i];

  /** The next picture of the recorded swing; the swings follow one another in an order of their own. */
  function sway(dt: number, pace: number): number[] {
    let changed = false;
    into += dt * pace;
    if (into >= length(cycle)) {
      into -= length(cycle);
      const was = cycle;
      cycle = Math.floor(hash2(SEED, ++dealt, 40) * (lefts.length - 1)) % (lefts.length - 1);
      changed = cycle !== was + 1;
    }
    const at = lefts[cycle] + into;
    return carried.step([...swing.life('hips', at), ...swing.life('lean', at), ...swing.life('chest', at)], dt, changed);
  }

  function pose(m: Moment): void {
    const { dt } = m;
    const w = (seed: number, pace = 1): number => life.w(seed, pace);
    const hills = m.n === HILLS;
    if (!begun && m.n === SITS) [told, down, toward, faced, facing.at] = [99, 99, SEAT, SEAT, SEAT]; // that is how she is found
    begun = true;
    if (m.n === SITS) told = Math.max(0, told) + dt;
    const isTold = told >= 0;
    const seated = isTold ? ramp(down, SITTING.goes, SITTING.sat) : 0;

    company.step(m);
    const { met, seen, bearing, talk } = company;
    const hush = hushing.step(m.n === QUIET ? 1 : 0, dt); // the birds have stopped
    const busy = met && !isTold && (m.spoken || seen < 12) && !hills;
    rounds.step(dt, busy || isTold || hush > 0.3);
    const { t, r, at } = rounds;

    // The rocking comes up of itself and dies away; it is cut off when somebody is suddenly there; and there is a little of it left in her while she talks.
    const goesOn = isTold ? 0 : busy ? (m.spoken ? 0.34 * ramp(seen, 1.5, 4) : 0) : ramp(t, 0.1, 2.4) * (1 - ramp(t, r.dies, r.listen + 0.3)) * (hills ? 1.05 : 1);
    energy += (goesOn * (1 - hush) - energy) * (1 - Math.exp(-dt * (busy ? 5 : 8)));
    const s = sway(dt, r.pace * (hills ? 1.32 : 1));
    const tone = 2 * Math.PI * clamp(into / length(cycle)); // 0: far to the left; half round: to the right

    // What she is at.
    const listens = Math.max(at * hold(t, r.dies + 0.5, r.nothing + 0.35, 1.05, 0.9), hush * (1 - talk));
    const strains = Math.max(at * hold(t, r.listen + 0.9, r.nothing + 0.1, 0.9, 0.6), 0.55 * hush * (1 - talk) * (1 + 0.5 * w(17, 0.12))); // the neck goes out after it
    const no = t - r.nothing;
    const shakes = at * (no > 0 && no < 1.7 ? Math.sin(no * 9.2) * Math.exp(-no * 1.7) * ramp(no, 0, 0.25) : 0);
    const heave = t - r.settle;
    const dips = at * (heave > 0 ? flick(heave, 0.42, 0.34) : 0);
    const lifts = at * (heave > 0.4 ? flick(heave - 0.4, 0.3, 0.95) : 0);
    const hair = at * (r.kind === 'hair' && !hills ? hold(t, r.hair, Math.min(r.dies - 0.3, r.hair + 4.6), 1, 1.05) : 0);
    const says = at * (r.kind === 'word' ? energy * Math.max(0, Math.cos(tone * 2)) ** 3 : 0);
    // What a line does with her: she comes nearer to hear it; or gives a look to the hills, whether they heard; or hitches it higher and is proud.
    const line = m.spoken && !isTold ? company.way(3) : -1;
    const nearer = line === 0 ? hold(m.since, 0.4, 4.2, 1.2, 1.5) : 0;
    const askance = line === 1 ? hold(m.since, 0.9, 2.5, 0.4, 0.5) : 0;
    const proud = line === 2 ? flick(m.since - 0.8, 0.6, 1.3) : 0;

    // Quiet, she is as still as the tree; but what is in her arms is heavy, and she has stood here for two years: now and then her weight goes over, and it is hitched up without a look.
    const holdsOut = 9 + 9 * hash2(SEED, shifts, 61);
    still = hush > 0.6 && talk < 0.3 ? still + dt : 0;
    if (still > holdsOut + 2.2) [still, shifts] = [0, shifts + 1];
    const hitch = still > holdsOut ? flick(still - holdsOut, 0.5, 1.4) : 0;
    const stoodOver = hush * (shifts % 2 ? 1 : -1) * mix(1, -1, ramp(still, holdsOut, holdsOut + 1.6));

    life.follow(tone, dt, energy);
    life.step(dt, isTold ? 1.4 : 1.7, 0.75 * clamp(1.1 * strains));
    const breath = life.breath * (isTold ? 0.35 + 1.9 * ramp(told, 8, 14) : 1);
    [measure.breath, measure.whose, measure.hush] = [life.breath, met ? 'guest' : 'theirs', isTold ? 1 : hush];

    // Turned to whoever came: the head at once, the rest when she has seen that she is glad.
    const glad = met && !hills && !isTold ? flick(seen - 0.75, 0.4, 1.5) : 0;
    const wants = isTold ? (told > TOLD.turns ? SEAT : toward) : hills ? (m.spoken ? clamp(bearing, -0.55, 0.55) : 0) : met && (seen > 1.5 || m.spoken) ? bearing : hush > 0.3 ? 0 : t < 0.5 && rounds.n > 0 ? toward : r.turned;
    faced += clamp(wrapAngle(wants - faced), -1.05 * dt, 1.05 * dt); // no faster than bare feet get round
    toward = facing.step(toward + wrapAngle(faced - toward), dt);
    const legs = tread.plan(f, isTold && told > TOLD.turns ? turnedPrints(SEATED, toward) : turnedPrints(STANDS, toward), dt, seated > 0.9 ? 1.4 : 0.6);
    if (isTold && down < 0 && told > TOLD.turns + 0.6 && Math.abs(wrapAngle(toward - SEAT)) < 0.12 && tread.still) down = 0;
    if (down >= 0) down += dt;

    // The hips: over the foot that carries, as the recorded ones went, and a little beyond.
    const lt = toAndFro(life.time * 0.9, old.seconds);
    const ht = toAndFro(life.time, hears.seconds);
    const [ob, oc, hb, hh] = [old.life('lean', lt), old.life('chest', lt), hears.life('hips', ht), hears.life('head', ht)];
    const quiet = 1 - 0.55 * hush * (1 - talk);
    const across = s[0] * SWAY * energy - 0.055 * listens * (1 - energy) + 1.3 * hb[0] * Math.max(talk, 0.4 * (1 - energy)) * quiet + 0.09 * legs.over - 0.026 * stoodOver * (1 - energy);
    const lean = leaning.step(talk * (1 - 0.6 * askance) + 0.6 * nearer, dt);
    const [sin, cos] = [Math.sin(legs.yaw), Math.cos(legs.yaw)];
    const [hx, hz] = [across, -0.045 + 0.35 * s[2] * energy + 0.02 * lean - 0.02 * lifts + 0.02 * strains];
    const give = 0.018 * energy * Math.cos(tone * 2); // lowest as she passes between her feet
    const stands = V(legs.x + hx * cos + hz * sin, f.hip - 0.028 - give - 0.05 * dips + 0.022 * lifts + 0.01 * listens - 0.03 * Math.abs(legs.over) + 0.002 * breath, legs.z - hx * sin + hz * cos);
    const falls = isTold ? hold(down, SITTING.goes - 0.4, SITTING.sat + 0.4, 1, 1.1) : 0; // bent forward to sit
    const onStone = V(0.01 + 0.012 * w(1, 0.3), STONE.high + 0.105, STONE.z - 0.03 - 0.004 * breath);
    f.body.position.copy(stands).lerp(onStone, seated);
    f.body.position.y += 0.05 * Math.sin(Math.PI * seated) * (1 - seated);
    // The shoulders go where the hips have been a moment ago.
    const lateX = shoulders.step(across, dt);
    const rollAll = clamp(-(1.2 * lateX - across) / 0.6, -0.3, 0.3);
    const bodyRoll = 0.45 * s[5] * energy - 0.05 * legs.over;
    const stoop = f.hunch;
    const pitch = 0.05 + 0.18 * stoop + 0.6 * ob[0] * quiet + 0.05 * energy * s[3] + 0.06 * lean + 0.05 * dips - 0.03 * lifts;
    f.body.rotation.set(mix(pitch, -0.07, seated) + 0.34 * falls, legs.yaw + 0.5 * s[4] * energy, bodyRoll * (1 - seated) + 0.016 * w(3, 0.35) * seated, 'YXZ');

    // Seated: what she comes to, one after the other.
    if (seated > 0.99 && down > SITTING.lap + 2) napped += dt * (m.spoken || (met && seen < 5) ? 0 : 1);
    if (napped > doze(nap)) [napped, nap] = [0, nap + 1];
    const long = doze(nap);
    const alone = 1 - Math.max(talk, met ? hold(seen, 0.3, 5, 0.6, 1.4) : 0);
    const [sinksDown, smooths, regards] = [nap % 3 !== 1 ? ramp(napped, 0.8, long * 0.72) ** 1.5 * (1 - ramp(napped, long * 0.72, long * 0.72 + 0.45)) : 0, nap % 3 === 1 ? hold(napped, 0.6, 6.4, 1, 1.2) : 0, nap % 6 === 3 ? hold(napped, long * 0.72 + 0.4, long, 0.8, 0.7) : 0].map((x) => x * alone);

    const watching = met && !hills ? clamp(wrapAngle(bearing - legs.yaw), -1, 1) * 0.28 * ramp(seen, 0.35, 1) : 0;
    const twist = chestYaw.step(isTold ? 0.4 * watching * (1 - alone) : 0.2 * listens + watching + 0.12 * hair, dt);
    const upright = 0.62 * stoop - 0.05 * hitch + 1.1 * oc[0] * quiet - 0.034 * breath + 0.1 * dips - 0.13 * lifts + 0.08 * lean + 0.03 * nearer - 0.1 * proud - 0.06 * glad - 0.13 * listens - 0.05 * strains - 0.05 * hair + 0.03 * at * hold(no, 0, 2, 0.6, 1) + 0.35 * s[6] * energy;
    f.torso.rotation.set(
      mix(upright, 0.24 - 0.045 * breath + 0.15 * sinksDown + 0.09 * smooths, seated) + 0.22 * falls + (isTold ? 0.08 * ramp(told, 1, 6) * (1 - seated) : 0),
      twist + 0.4 * s[7] * energy + 0.02 * w(6, 0.4) * quiet,
      rollAll - bodyRoll + 0.05 * hair - 0.04 * listens + 0.05 * seated * (0.6 + w(7, 0.22)),
      'YXZ',
    );

    // The head: down over the child; or to the hills with the better ear first; or with whoever is there, and on the birds between.
    const way = legs.yaw + twist;
    let [yaw, look, tilt] = [way + 0.24 + 0.08 * w(9, 0.5), 0.56 + 0.05 * w(10, 0.6) + 0.04 * hair, -0.39 - 0.05 * hair + 0.05 * w(11, 0.5)];
    const glance = seen > 3.4 ? hold((seen + 1.3 * hash2(SEED, Math.floor(seen / 5.2), 9)) % 5.2, 3.2, 4.7, 0.35, 0.4) : 0; // on the birds
    yaw = mix(yaw, EAR + 0.14 * strains + 0.05 * w(12, 0.3) * strains, listens);
    look = mix(look, -0.13 - 0.1 * strains, listens);
    tilt = mix(tilt, 0.2 + 0.06 * strains, listens);
    look += -0.14 * says + 0.05 * Math.max(0, Math.sin(tone * 2)) * energy;
    const eyes = m.me ? Math.atan2(f.body.position.y + 0.72 - m.me.y, Math.max(0.6, company.far)) : 0;
    if (isTold) {
      const own = (x: number, y: number, z: number): THREE.Vector3 => V(x * cos + z * sin, y, -x * sin + z * cos);
      const p = own(0.12, 0.9, 0.42); // what her hands are at
      p.lerp(own(0.12, 1.1, 0.4), hold(told, TOLD.palms, TOLD.palms + 1.9, 0.5)).lerp(own(-0.13, 1.08, 0.4), hold(told, TOLD.palms + 1.4, TOLD.wipes + 0.4, 0.5)).lerp(own(-0.6, 0.35, -0.6), hold(told, TOLD.turns, TOLD.turns + 1.8, 0.5)); // and at the stone
      const lap = own(0, 0.52, -0.2).lerp(own(-0.12, 0.45, -0.05), smooths).lerp(own(0.08, 0.7, -0.2), regards);
      p.lerp(lap, ramp(down, 0.8, 2.6)).lerp(own(0.7 + 0.5 * w(18, 0.13), 0.8, 2.6), 0.75 * ramp(down, SITTING.lap + 1, SITTING.lap + 3) * (1 - clamp(sinksDown + smooths + regards)));
      const e = gaze.eyes(f);
      [yaw, look] = [Math.atan2(p.x - e.x, p.z - e.z), -Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)) + 0.3 * sinksDown];
      if (m.me && down > SITTING.lap) [yaw, look] = [mix(yaw, bearing, 1 - alone), mix(look, eyes, 1 - alone)];
      const asks = m.me ? Math.max(hold(told, 2.1, 2.9, 0.35), 0.8 * hold(told, TOLD.wipes + 0.9, TOLD.turns - 0.1, 0.4)) * (1 - ramp(told, 40, 41)) : 0; // whether it is so; and, wiping them, whether anybody minds
      [yaw, look] = [mix(yaw, bearing, asks), mix(look, eyes, asks)];
      tilt = 0.08 + 0.12 * sinksDown - 0.1 * regards + 0.05 * w(16, 0.3);
    } else if (hills) { // up, and out over the land; and yes, she hears it
      const yes = at * (no > 0 && no < 1.6 ? Math.max(0, Math.sin(no * 5.2)) * Math.exp(-no * 0.9) : 0);
      const round = met ? hold(seen, 0.3, m.spoken ? 1e6 : 3.2, 0.4, 0.9) : 0;
      yaw = mix(mix(way + 0.12 * w(13, 0.4), EAR * 0.6, listens), clamp(bearing, -1.5, 1.5), round);
      look = mix(-0.12 + 0.05 * w(14, 0.5) - 0.06 * listens, -0.02, round) + 0.24 * yes;
      tilt = 0.1 * w(15, 0.45) + 0.12 * listens;
    } else if (met) {
      const withThem = ramp(seen, 0.06, 0.4) * (1 - ramp(company.alone, 0.7, 1.6)) * (busy ? 1 : 0.35 + 0.65 * hold(t % 6.4, 2.4, 4.6, 0.45)) * (m.spoken ? 1 : 1 - 0.85 * hush);
      const birds = Math.max(askance, glance * (1 - talk));
      yaw = mix(yaw, mix(bearing + 0.5 * hh[1] * talk, EAR * 0.7, birds), withThem);
      look = mix(look, mix(eyes + 0.07 * talk + 0.5 * hh[0] * talk, -0.2, birds), withThem) - 0.1 * glad;
      tilt = mix(tilt, (0.16 - 0.3 * nearer) * talk + 0.14 * glad + 0.05 * w(16, 0.5), withThem);
    }
    gaze.angles(f, yaw, look, dt, { tilt, nod: m.spoken ? company.nods() : 0, shake: 0.2 * shakes, quick: seen >= 0 && seen < 0.6 ? 1.7 : isTold ? 0.8 : 1 });

    const rise = 0.026 * lifts;
    const bare = 0.021 * energy * (1 - seated);
    tread.stand(f, m.ground, { R: rise + bare * Math.max(0, Math.cos(tone)) ** 2, L: rise + bare * Math.max(0, -Math.cos(tone)) ** 2 });
    hangs.hang(f, dt, seated);
    f.skirt.forEach((panel, i) => (panel.rotation.x += 0.02 * w(24 + i, 0.8)));

    // The arms, last of all. `under` holds it, `over` lies on its back.
    const lag = (side: 'L' | 'R', much: number): number => much * clamp(late[side].step(across, dt) - across, -0.05, 0.05);
    const [lagL, lagR, tips] = [lag('L', 1), lag('R', 1.2), rolls.step(clamp(across * 0.9, -0.1, 0.1), dt) * energy * 0.35];
    const tires = 0.025 * at * ramp(t, r.dies - 2, r.settle) * (heave < 0 ? 1 : 1 - ramp(heave, 0.35, 0.7)) + (m.spoken ? 0.05 * ramp(m.since, 1.5, 6) : 0);
    const up = 0.012 * breath + 0.09 * proud - 0.05 * dips + 0.13 * lifts - tires + hush * (0.05 * hitch - 0.05 * ramp(still, 2, holdsOut));
    const out = 0.015 * w(20, 0.6) * quiet + 0.02 * lifts;
    const pat = at * energy * (1 - hair) * (1 - listens) * Math.max(0, Math.sin(tone * 2 + 0.5)) ** 2 * (r.kind === 'word' ? 0.4 : 1);
    const under: Hand = {
      at: inFigure(f, f.torso, CHILD.under.clone()).add(V(lagL * cos, sinks.L.step(up > 0 ? up * 0.66 : up, dt) + 0.25 * tips, 0.6 * out)),
      fingers: chestWay(f, -1, 0.02, 0.12), palm: chestWay(f, 0.1, 1, -0.25), elbow: chestWay(f, CHILD.elbowL.x, CHILD.elbowL.y, CHILD.elbowL.z),
    };
    const over: Hand = {
      at: inFigure(f, f.torso, CHILD.back.clone()).add(V(lagR * cos, 0.8 * sinks.R.step(up, dt), out)).add(chestWay(f, 0, 0.01 * pat, 0.045 * pat)),
      fingers: chestWay(f, 0.85, 0.35, 0.1 - 0.25 * pat), palm: chestWay(f, 0.1, 0.05, -1), elbow: chestWay(f, CHILD.elbowR.x, CHILD.elbowR.y, CHILD.elbowR.z),
    };
    if (hair > 0) { // the hand on its back goes up to the hair, and strokes it down from the crown, twice
      const u = (Math.max(0, t - r.hair - 0.7) * 0.58) % 1;
      const along = u < 0.62 ? ease(u / 0.62) : 1 - ease((u - 0.62) / 0.38);
      const off = u < 0.62 ? 0 : Math.sin((Math.PI * (u - 0.62)) / 0.38) * 0.05;
      goes(over, hair, {
        at: inFigure(f, f.torso, CHILD.hair.clone()).add(chestWay(f, mix(-0.02, 0.03, along), mix(0.1, -0.09, along), mix(-0.05, 0.05, along) + off)),
        fingers: chestWay(f, 0.8, 0.35 + 0.3 * along, mix(-0.5, 0, along)), palm: chestWay(f, 0, mix(-0.9, -0.1, along), -1),
      });
    }
    if (isTold) comeDown(under, over, breath, smooths, regards, legs.yaw);
    const slack = isTold ? 0.8 * (ramp(told, TOLD.lower[0], TOLD.lower[3]) - ramp(told, TOLD.palms - 0.4, TOLD.palms + 0.5) + ramp(told, TOLD.wipes, TOLD.wipes + 1)) * (1 - Math.max(smooths, regards)) : 0;
    open(f, 'L', -1.75 + slack - 0.1 * w(51, 0.5));
    open(f, 'R', -1.65 + slack + 0.3 * hair - 0.1 * w(52, 0.55));
    reach(f, 'L', under, dt);
    reach(f, 'R', over, dt);
  }

  /** The arms come down by a hand's breadth, and again, one a little after the other; they are looked at, wiped, and end in her lap. By her own frame: `yaw` is how she is turned. */
  function comeDown(L: Hand, R: Hand, breath: number, smooths: number, regards: number, yaw: number): void {
    const [a, b, c, d] = TOLD.lower;
    const own = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyAxisAngle(V(0, 1, 0), yaw);
    for (const [hand, x, late] of [[L, 1, 0.12], [R, -1, 0]] as const) {
      const u = told - late;
      const steps = 0.24 * ramp(u, a, a + 0.75) + 0.2 * ramp(u, b, b + 0.7) + 0.24 * ramp(u, c, c + 0.75) + 0.32 * ramp(u, d, d + 0.95);
      goes(hand, steps, { at: own(0.27 * x, 0.78, 0.27), fingers: own(-0.12 * x, -0.45, 0.85), palm: own(-0.35 * x, 0.85, 0.35), elbow: own(0.7 * x, -0.6, -0.6) });
      const v = (x > 0 ? LEFT : RIGHT).at(told);
      goes(hand, ramp(told, d + 0.95, d + 1.6), { at: own(v[0], v[1], v[2]), fingers: own(v[3], v[4], v[5]), palm: own(v[6], v[7], v[8]), elbow: own(0.75 * x, -0.75, -0.4) });
      if (down < 0) continue;
      // Down onto the stone with her hands on her thighs, and then together.
      const leg = x > 0 ? f.legL : f.legR;
      const thigh = { at: inFigure(f, leg, V(0.02 * x, -0.4, 0.19)), fingers: own(-0.2 * x, -0.4, 0.8), palm: inFigure(f, leg, V(0, 0, -1), true), elbow: own(0.9 * x, 0.1, -0.35) };
      goes(hand, ramp(down, 0.1 + late, 1.1 + late), thigh);
      const h = (a: number, b: number, c: number): THREE.Vector3 => own(a, b, c).add(f.body.position);
      const lap = x > 0
        ? { at: h(0.035, 0.2 + 0.006 * breath, 0.35), fingers: own(-0.85, 0.05, 0.5), palm: own(0, 1, -0.1), elbow: own(1, -0.5, -0.2) }
        : { at: h(-0.015, 0.238 + 0.006 * breath, 0.35), fingers: own(0.85, -0.1, 0.45), palm: own(0.05, -1, 0), elbow: own(-1, -0.3, -0.1) };
      const lies = ramp(down, SITTING.lap - 1.5 + 0.2 * late, SITTING.lap + 0.2 * late);
      goes(hand, lies, lap);
      hand.at.y += 0.045 * Math.sin(Math.PI * lies);
    }
    if (smooths > 0) { // along the thigh to the knee and back, twice, over the cloth
      const strokes = 0.5 - 0.5 * Math.cos(clamp((napped - 1.5) / 3.8) * Math.PI * 4);
      goes(R, smooths, { at: inFigure(f, f.legR, V(-0.02, -0.36 - 0.12 * strokes, 0.215)), fingers: own(0.35, -0.4, 0.8), palm: inFigure(f, f.legR, V(0, 0, -1), true), elbow: own(-1, 0, -0.2) });
      R.at.y += 0.05 * Math.sin(Math.PI * smooths);
    }
    if (regards > 0) {
      goes(L, regards, { at: own(0.09, 0.3, 0.34).add(f.body.position), fingers: own(-0.5, 0.25, 0.75), palm: own(-0.1, 0.75 + 0.5 * Math.sin(napped * 1.6), -0.6) });
    }
  }

  return {
    measure,
    site: stone,
    pose(m) {
      partWay(f, m.k, () => pose(m));
    },
  };
}

/** Each hand once it hangs, by the seconds since the truth: [x y z of the knuckles, the fingers' way, the palm's]. */
const { palms: P, wipes: S, turns: Q } = TOLD;
const LEFT = new Track([
  [TOLD.lower[3] + 1.1, 0.27, 0.78, 0.27, -0.12, -0.45, 0.85, -0.35, 0.85, 0.35],
  [P + 0.15, 0.13, 1.08, 0.36, -0.45, 0.25, 0.8, -0.2, 0.9, -0.35],
  [P + 0.95, 0.11, 1.14, 0.38, -0.45, 0.3, 0.8, -0.25, 0.7, -0.65],
  [P + 1.45, 0.13, 1.09, 0.39, -0.45, 0.25, 0.8, -0.2, 0.9, -0.35],
  [S - 0.55, 0.17, 1.02, 0.4, -0.35, 0.15, 0.85, -0.15, 0.95, -0.2],
  [S + 0.25, 0.3, 0.86, 0.32, 0.05, -0.6, 0.75, -0.7, 0.3, 0.3],
  [S + 0.85, 0.13, 0.92, 0.33, -0.55, -0.6, 0.35, -0.15, -0.1, -1],
  [S + 1.55, 0.16, 0.74, 0.33, -0.3, -0.9, 0.2, -0.1, 0.1, -1],
  [Q + 0.35, 0.26, 0.76, 0.24, -0.1, -0.95, 0.2, -0.6, 0.1, -0.7],
]);
const RIGHT = new Track([
  [TOLD.lower[3] + 1, -0.27, 0.77, 0.25, 0.12, -0.45, 0.85, 0.35, 0.85, 0.35],
  [P + 0.8, -0.27, 0.8, 0.29, 0.15, -0.35, 0.85, 0.3, 0.88, 0.3],
  [P + 1.55, -0.14, 1.06, 0.37, 0.45, 0.25, 0.8, 0.2, 0.9, -0.35],
  [P + 2.2, -0.12, 1.12, 0.39, 0.45, 0.3, 0.8, 0.25, 0.7, -0.65],
  [S - 0.35, -0.16, 1.01, 0.4, 0.35, 0.15, 0.85, 0.15, 0.95, -0.2],
  [S + 0.4, -0.31, 0.85, 0.3, -0.05, -0.6, 0.75, 0.7, 0.3, 0.3],
  [S + 1.05, -0.14, 0.9, 0.33, 0.55, -0.6, 0.35, 0.15, -0.1, -1],
  [S + 1.75, -0.17, 0.73, 0.33, 0.3, -0.9, 0.2, 0.1, 0.1, -1],
  [Q + 0.5, -0.27, 0.76, 0.23, 0.1, -0.95, 0.2, 0.6, 0.1, -0.7],
]);
