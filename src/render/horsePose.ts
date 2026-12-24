/**
 * How the modelled draft horse moves (docs/MOUNTS.md; the model: tools/mounts/horse_shape.py, its bones' names there). The shared gait
 * (systems/mountGait.ts) says which foot is down and where it stands, as the hoofbeats are heard; here the whole skeleton answers it:
 *
 *  - a fore leg is a sling: the shoulder blade swings, and while the foot is down the knee is locked and the elbow gives; in the air the
 *    elbow leads and the knee folds. A hind leg is one mechanism: stifle and hock cannot bend but together (the reciprocal apparatus), so
 *    thigh and cannon turn as one;
 *  - a hoof lies flat while it carries, its fetlock sinking under the load, breaks over at the toe, folds back and lands heel first;
 *  - the withers and the croup rise and fall each by its own feet: a walk rocks, a trot springs twice a stride, a canter and a gallop
 *    see-saw once, the loins folding and opening under them; the neck balances it and the head is held level;
 *  - what hangs (tail, mane, forelock) follows on springs, and the rest is a horse's own life: breath, ears, a hind leg rested.
 *
 * Every number of the body's build is read off the model's bones. Turns are about x, in the sagittal plane; a positive one carries what
 * hangs below back and what stands above forward. Render only.
 */
import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { pawAt, tossAt, type HorseToss } from '../systems/horseIdle';
import { gaitAt, legPhase, strideLength, type Gait } from '../systems/mountGait';
import type { HorseCue } from './mountKit';

export interface HorseFrame {
  time: number;
  cycle: number;
  speed: number;
  turn: number;
  /** The land's height at a place in the horse's own frame, over the ground it stands on. */
  ground: (x: number, z: number) => number;
  /** How fast the ground goes by sideways under the horse, m/s (to its left positive): in a turn it steps across. */
  drift: number;
  /** How fast it is stepping round on the spot, radians a second. */
  pivot: number;
  reins: HorseCue;
  idleToss?: HorseToss | null;
}

type Two = readonly [y: number, z: number];
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const smooth = (t: number): number => { const c = clamp(t); return c * c * (3 - 2 * c); };
const wave = (cycle: number, high: number, beats = 1): number => Math.cos(TAU * beats * (cycle - high));
const angle = (v: Two): number => Math.atan2(v[1], v[0]);
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const turned = (v: Two, a: number): Two => { const [c, s] = [Math.cos(a), Math.sin(a)]; return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const less = (a: Two, b: Two): Two => [a[0] - b[0], a[1] - b[1]];
const plus = (a: Two, b: Two): Two => [a[0] + b[0], a[1] + b[1]];

/** Two links of lengths `a`, `b` from the origin to `to`, bent to `side`: the first link's angle. Out of reach, it lies straight. */
function link(to: Two, a: number, b: number, side: number): number {
  const d = clamp(Math.hypot(...to), Math.abs(a - b) + 1e-4, a + b - 1e-4);
  return angle(to) + side * Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
}

/** The numbers of the going, by gait: [walk, trot, canter, gallop]. */
const GO = {
  lift: { fore: [0.12, 0.23, 0.22, 0.27], hind: [0.085, 0.16, 0.18, 0.22] }, // metres a toe clears the ground by
  heave: [0.013, 0.032, 0.06, 0.075], // metres the withers and the croup each rise and fall
  crouch: [0.012, 0.03, 0.055, 0.085], // metres the body is carried lower than it stands
  loin: [0.02, 0.02, 0.13, 0.19], // how far the loins fold and open
  neck: [0.09, 0.02, 0.075, 0.1], // the neck's balance
  carry: [0.06, 0.02, 0.12, 0.3], // the neck's carriage: lower and further out
  fold: [0.85, 1.05, 1.2, 1.35], // how far a hoof folds back as it leaves
} as const;
/** Where in the cycle the withers and the croup are highest, by gait, and how often. */
const HIGH = { fore: [0.07, 0.46, 0.14, 0.17], hind: [0.32, 0.46, 0.78, 0.69], beats: [2, 2, 1, 1] } as const;

const mix = (g: Gait, k: readonly number[]): number => k[0] * g.mix[0] + k[1] * g.mix[1] + k[2] * g.mix[2] + k[3] * g.mix[3];

/** A thing hung on a spring, stepped in slices no longer than a sixtieth. */
class Sprung {
  at = 0;
  private v = 0;
  constructor(private readonly stiff: number, private readonly damp: number) {}
  step(to: number, dt: number, push = 0): number {
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      this.v += (this.stiff * (to - this.at) - this.damp * this.v + push) * h;
      this.at += this.v * h;
    }
    return this.at;
  }
}

interface Leg {
  fore: boolean;
  side: 1 | -1;
  bones: THREE.Object3D[]; // the shoulder blade, arm, forearm, cannon, pastern, hoof; or the thigh, gaskin, cannon, pastern, hoof
  rest: Two[]; // the same joints at rest, and the toe
  x: number;
  top: THREE.Vector3; // the first joint, in the frame of the bone it hangs on
}

export const FORE = ['scap', 'hum', 'rad', 'can', 'pastF', 'hoofF'] as const;
export const HIND = ['fem', 'tib', 'met', 'pastH', 'hoofH'] as const;
const TOE = 0.072; // metres from a hoof's joint ahead to its toe
const HEEL = 0.15; // and from the toe back to the heel

export interface HorsePose { update(f: HorseFrame): void }

export function createHorsePose(bones: Readonly<Record<string, THREE.Object3D>>, at: Readonly<Record<string, readonly [number, number, number]>>): HorsePose {
  const two = (n: string): Two => [at[n][1], at[n][2]];
  // Legs in the gait's order: the left fore, the right fore, the left hind, the right hind.
  const legs: Leg[] = [[true, 1], [true, -1], [false, 1], [false, -1]].map(([fore, side]) => {
    const names = (fore ? FORE : HIND).map((n) => n + (side === 1 ? 'L' : 'R'));
    const hoof = two(names[names.length - 1]);
    const first = at[names[0]], hung = at[fore ? 'chest' : 'pelvis'];
    return {
      fore: fore as boolean, side: side as 1 | -1, bones: names.map((n) => bones[n]), rest: [...names.map(two), [0, hoof[1] + TOE] as Two],
      x: at[names[names.length - 1]][0], top: new THREE.Vector3(first[0] - hung[0], first[1] - hung[1], first[2] - hung[2]),
    };
  });
  const { trunk, chest, pelvis, head, jaw, forelock } = bones;
  const necks = [bones.neck1, bones.neck2, bones.neck3];
  const manes = [bones.mane1, bones.mane2, bones.mane3].map((bone, i) => ({ bone, x: new Sprung(150 - 25 * i, 11), z: new Sprung(120 - 20 * i, 9) }));
  const tail = [1, 2, 3, 4].map((i) => ({ bone: bones[`tail${i}`], x: new Sprung(150 / i, 13 / Math.sqrt(i)), z: new Sprung(120 / i, 11 / Math.sqrt(i)) }));
  const lock = { x: new Sprung(110, 8), z: new Sprung(90, 7) };
  const home = trunk.position.clone();
  const ribs = [bones.ribL, bones.ribR].map((bone) => ({ bone, x: bone.position.x, y: bone.position.y }));
  const [withers, croup] = [at.scapL[2], at.femL[2]];
  const nose = new Sprung(60, 13), poll = new Sprung(70, 14), look = new Sprung(9, 5.5); // the head's carriage does not jump with the reins
  const lean = new Sprung(40, 11);
  const p = new THREE.Vector3();
  let clock = Number.NaN, wind = 0, last = 0, own = 0, breath = 0, high = 0, rising = 0, going = 0, moving = 0, resting = [0, 0];

  return {
    update({ time, cycle: ridden, speed, turn, ground, drift, pivot, reins, idleToss }) {
      const first = Number.isNaN(clock);
      const dt = first ? 0 : clamp(time - clock, 0, 0.1);
      clock = time;
      going += clamp(speed - going, -6 * dt, 12 * dt); // a hard halt goes down through the gaits: it does not fall from a gallop into a walk between two frames
      if (first) going = speed;
      const gait = gaitAt(going);
      const round = clamp(Math.abs(pivot) / 0.5) * (1 - smooth((speed - 0.3) / 1.2)); // stepping round on the spot
      const goes = Math.max(smooth((speed - 0.12) / 1), 0.8 * round);
      moving = first ? goes : Math.max(goes, moving - dt * 3.4); // stopped, it brings its feet under it
      const gathering = 4 * moving * (1 - moving) * (goes < moving ? 1 : 0);
      if (round > 0.02) own += Math.abs(pivot) * 0.42 * dt * round;
      else if (own) own = Math.abs(own - Math.round(own)) < 0.004 ? 0 : own + (Math.round(own) - own) * Math.min(1, dt * 5); // and back into step with the hoofbeats
      const cycle = ridden + own;
      const still = 1 - moving;
      const accel = first || dt < 1e-4 ? 0 : clamp((speed - last) / dt, -14, 9);
      last = speed;
      const push = lean.step(accel, dt); // m/s²: into the collar, or sat back against the breeching
      const [drive, brake] = [clamp(push / 8), clamp(-push / 12)];
      wind += (clamp((speed - 5) / 5.5) - wind) * Math.min(1, dt * (speed > 5 ? 0.12 : 0.05)); // how blown it is: a gallop's breath lasts after it
      breath += dt * TAU * (0.2 + 1.1 * wind + 0.35 * moving);

      // -- the body: the withers and the croup, each by its own pair of feet
      const rise = (k: readonly number[]): number => [0, 1, 2, 3].reduce((s, i) => s + gait.mix[i] * GO.heave[i] * wave(cycle, k[i], HIGH.beats[i]), 0) * moving;
      const crouch = mix(gait, GO.crouch) * moving;
      const land = [ground(0, withers + 0.12), ground(0, croup)];
      const fore = rise(HIGH.fore) - crouch - 0.035 * drive + 0.03 * brake + 0.04 * reins.check;
      const hind = rise(HIGH.hind) - crouch - 0.02 * drive - 0.085 * brake - 0.035 * reins.check;
      const shift = still * Math.sin(time * 0.31) * 0.008;
      const slope = Math.atan2(land[0] - land[1], withers + 0.12 - croup);
      const pitch = -clamp(slope, -0.3, 0.3) - Math.atan2(fore - hind, withers - croup);
      const middle = (withers + croup) / 2;
      const heave = (land[0] + land[1]) / 2 + (fore + hind) / 2;
      const swing = moving * (gait.mix[0] + 0.5 * gait.mix[1]); // the back's own sway, of a walk most of all
      const roll = -0.035 * turn * moving + 0.022 * swing * wave(cycle, 0.57) + shift * 0.8;
      const sway = 0.012 * swing * wave(cycle, 0.52) + shift + 0.012 * turn * moving;
      trunk.rotation.set(pitch, 0.02 * swing * wave(cycle, 0.3), roll);
      trunk.position.set(home.x + sway, heave + home.y * Math.cos(pitch) - (middle - home.z) * -Math.sin(pitch), home.z + (middle - home.z) * (1 - Math.cos(pitch)) - home.y * 0 + 0.045 * drive - 0.05 * brake);
      const fold = mix(gait, GO.loin) * moving; // the loins fold as the hind feet reach under, and open as they drive
      const loin = fold * (-0.75 * wave(cycle, 0.02) - 0.12) - 0.13 * brake - 0.06 * reins.check + 0.03 * drive;
      const tipped = resting[0] - resting[1]; // a hind leg rested: that hip lower
      pelvis.rotation.set(loin, -0.05 * swing * wave(cycle, 0.05) + 0.07 * turn * moving, 0.05 * swing * wave(cycle, 0.82) - 0.045 * tipped);
      chest.rotation.set(-0.25 * loin * (gait.mix[2] + gait.mix[3]), 0.03 * swing * wave(cycle, 0.3) + 0.06 * turn * moving, 0);
      for (const { bone, x, y } of ribs) {
        const full = 0.5 - 0.5 * Math.cos(breath);
        bone.position.x = x + Math.sign(x) * (0.004 + 0.012 * full) * (0.6 + 0.8 * wind);
        bone.position.y = y - 0.004 * full;
      }

      // -- the neck and the head
      const bob = -mix(gait, [GO.neck[0] * wave(cycle, 0.1, 2), GO.neck[1] * wave(cycle, 0.46, 2), GO.neck[2] * wave(cycle, 0.12), GO.neck[3] * wave(cycle, 0.13)]) * moving; // up as the fore feet lift, down as they land
      const toss = speed < 0.5 ? tossAt(time, idleToss) : 0;
      const doze = still * (0.05 + 0.05 * Math.sin(time * 0.21));
      const carriage = nose.step(mix(gait, GO.carry) * moving + doze + 0.14 * drive - 0.2 * brake - 0.24 * reins.check - 0.05 * reins.urge - 0.34 * toss, dt);
      const nod = carriage + bob;
      const about = look.step(still * 0.3 * (hash2(Math.floor(time / 4.3), 7, 41) - 0.5) * (toss ? 0 : 1) + 0.42 * turn * smooth(speed), dt);
      necks.forEach((n, i) => n.rotation.set(nod * [0.42, 0.33, 0.25][i], about * [0.34, 0.33, 0.33][i], -0.06 * about * i));
      const chin = poll.step(0.3 * reins.check + 0.16 * brake - 0.2 * reins.urge - 0.1 * mix(gait, [0, 0, 0.4, 1]) * moving + 0.16 * toss * Math.sin(time * 17), dt); // tucked to a haul, thrown out by a slap
      head.rotation.set(-0.62 * nod - 0.5 * pitch + chin, 0.3 * about, 0.1 * about - 0.5 * roll);
      const champ = Math.max(0, Math.sin(time * 5.2)) * smooth((Math.sin(time * 0.37) - 0.35) * 3) * still;
      jaw.rotation.x = 0.055 * champ + 0.16 * reins.check + 0.05 * wind + 0.05 * toss;
      [bones.earL, bones.earR].forEach((ear, i) => {
        const beat = time * (0.45 + 0.08 * i) + i * 3.1;
        const flick = Math.max(0, Math.sin(beat * TAU * 0.5)) ** 30 + 0.7 * Math.max(0, Math.sin(beat * TAU * 0.5 + 0.55)) ** 40;
        const turnedTo = (hash2(Math.floor(time / 2.9 + i * 0.37), i, 77) - 0.4) * 1.1 * still;
        ear.rotation.set(-0.1 * moving - 0.38 * gait.stretch * moving - 0.5 * reins.urge - 0.28 * reins.check + 0.18 * flick, (i ? -1 : 1) * (turnedTo + 0.5 * flick), (i ? 1 : -1) * 0.3 * flick);
      });

      // -- what hangs: it lags behind the body's rise and fall, streams behind a gallop, swings out in a turn
      const top = trunk.position.y - pitch * (croup - home.z) * -1;
      const now = first || dt < 1e-4 ? rising : (top - high) / dt;
      const jolt = first || dt < 1e-4 ? 0 : clamp((now - rising) / dt, -30, 30);
      [high, rising] = [top, now];
      const stream = smooth((speed - 2) / 9);
      const swish = still * Math.max(0, Math.sin(time * 0.83)) ** 8 * Math.sin(time * 5.1) + 0.12 * still * Math.sin(time * 1.1);
      tail.forEach(({ bone, x, z }, i) => {
        const lifted = i === 0 ? 0.1 * moving + 0.34 * stream + 0.25 * reins.urge + 0.12 * wind : [0, 0.1, 0.12, 0.1][i] * stream;
        const flow = 0.07 * stream * Math.sin(time * 9 - i * 1.2);
        bone.rotation.x = x.step(lifted + flow, dt, -jolt * 0.32 * (i ? 1 : 0.4)) - (i ? 0 : 0.35 * (pitch + loin));
        bone.rotation.z = z.step((0.1 * swish + 0.05 * swing * wave(cycle, 0.05 + 0.1 * i) - 0.16 * turn * moving) * (i ? 1 : 0.7), dt);
      });
      manes.forEach(({ bone, x, z }, i) => {
        bone.rotation.z = z.step(-0.1 * stream * (1 + 0.5 * Math.sin(time * 11 - i * 1.5)) - 0.5 * about * 0.3, dt, -Math.abs(jolt) * 0.18 - bob * 20);
        bone.rotation.x = x.step(-0.09 * stream, dt, jolt * 0.12);
      });
      forelock.rotation.set(lock.x.step(-0.28 * stream + 0.12 * stream * Math.sin(time * 12.3), dt, jolt * 0.35), 0, lock.z.step(0.2 * about, dt));

      // -- the feet
      trunk.updateMatrix(); chest.updateMatrix(); pelvis.updateMatrix();
      const paw = pawAt(time);
      const pawing = paw > 0 && paw < 1 ? still : 0;
      const spell = Math.floor(time / 11), within = (time % 11) / 11;
      const rests = [0, 1].map((i) => (hash2(spell, 5, 23) < 0.36 ? 0 : hash2(spell, 6, 23) < 0.5) === !i ? 0 : 1); // which hind leg, if any, is rested in this spell
      const dozing = hash2(spell, 9, 31) > 0.3 ? smooth((within - 0.1) * 7) * smooth((0.92 - within) * 7) * still * (reins.check > 0.05 ? 0 : 1) : 0;
      resting = resting.map((r, i) => r + ((rests[i] ? dozing : 0) - r) * Math.min(1, dt * 3));
      const sweep = gait.duty * strideLength(speed) * moving;
      const across = clamp(drift * gait.duty * gait.length / Math.max(speed, 1.2), -0.2, 0.2) * moving + 0.1 * Math.sign(pivot) * round;
      legs.forEach((leg, i) => {
        const phase = legPhase(cycle, gait.offsets[i]);
        const down = phase < gait.duty;
        const s = down ? phase / gait.duty : 0; // through the stance
        const u = down ? 0 : (phase - gait.duty) / (1 - gait.duty); // through the swing
        const carry = down ? 0.5 - s : -0.5 + (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)); // ahead of its mean place, in sweeps
        const lift = down ? 0 : Math.sin(Math.PI * u ** (leg.fore ? 0.82 : 0.9));
        let toeZ = leg.rest[leg.rest.length - 1][1] + (leg.fore ? -0.045 : -0.02) * moving + carry * sweep + (leg.fore ? -0.05 : 0.14) * brake * (1 - 0.5 * Math.sin(Math.PI * u)) + (leg.fore ? 0 : -0.06) * drive;
        let toeX = leg.x * (1 - 0.16 * gait.stretch * moving) + (i < 2 ? 1 : -1) * 0 + carry * across;
        let toeUp = lift * mix(gait, leg.fore ? GO.lift.fore : GO.lift.hind) * moving;
        const astray = clamp(Math.abs(carry * sweep) / 0.15) * gathering;
        if (down) toeUp += 0.05 * astray;
        let hoof = moving * mix(gait, GO.fold) * (down ? 0.62 * smooth((s - 0.7) / 0.3) : u < 0.28 ? 0.62 + 0.38 * smooth(u / 0.28) : 1 - 1.13 * smooth((u - 0.28) / 0.6) + 0.13 * smooth((u - 0.9) / 0.1));
        let bent = down ? 0.3 * astray : smooth(Math.sin(Math.PI * u) * 1.4) * moving;
        const load = down ? Math.sin(Math.PI * clamp(s * 1.05)) * moving * (0.35 + 0.65 * gait.stretch) : 0;
        if (i === 0 && pawing) { // two strokes: up and forward, struck down, dragged back, and up into its place
          const up = Math.max(0, Math.sin(paw * Math.PI * 3)) * pawing;
          toeUp += 0.17 * up; bent = Math.max(bent, up); hoof += 0.55 * up;
          toeZ += pawing * (paw < 1 / 3 ? 0.2 * smooth(paw * 3) : paw < 2 / 3 ? 0.2 - 0.34 * smooth(paw * 3 - 1) : -0.14 * (1 - smooth(paw * 3 - 2)));
        }
        if (i > 1 && resting[i - 2] > 0.001) { const r = resting[i - 2]; toeZ += 0.07 * r; hoof += 0.62 * r; toeX -= leg.side * 0.015 * r; }
        const n = leg.rest.length - 1; // the toe's place in `rest`
        const floor = ground(toeX, toeZ);
        const toe: Two = [floor + toeUp + (hoof < 0 ? HEEL * Math.sin(-hoof) : 0), toeZ];
        const pastern = 0.78 * hoof - 0.24 * load;
        const coffin = plus(toe, turned(less(leg.rest[n - 1], leg.rest[n]), hoof));
        const fetlock = plus(coffin, turned(less(leg.rest[n - 2], leg.rest[n - 1]), pastern));

        // where the leg hangs now, in the horse's frame
        const bodyBone = leg.fore ? chest : pelvis;
        p.copy(leg.top).applyMatrix4(bodyBone.matrix).applyMatrix4(trunk.matrix);
        const hangs: Two = [p.y, p.z];
        const tilt = pitch + bodyBone.rotation.x;
        const turns: number[] = [];
        const r = leg.rest;
        if (leg.fore) {
          const reach = clamp((fetlock[1] - hangs[1] - (r[4][1] - r[0][1])) / 0.55, -1.2, 1.2);
          const blade = -0.25 * reach - 0.1 * bent; // the shoulder blade swings with the leg
          const point = plus(hangs, turned(less(r[1], r[0]), blade + 0.4 * tilt));
          const [arm, forearm, cannon] = [Math.hypot(...less(r[2], r[1])), Math.hypot(...less(r[3], r[2])), Math.hypot(...less(r[4], r[3]))];
          const locked = Math.hypot(...less(r[4], r[2]));
          const to = less(fetlock, point);
          const armRest = angle(less(r[2], r[1]));
          const stood = link(to, arm, locked, 1); // the knee locked: the elbow gives
          const flung = armRest - 0.42 * reach + 0.12 * bent - 0.34 * bent * (1 - clamp(reach + 0.4)); // in the air: the arm carried forward and up
          const armAngle = stood + wrap(flung - stood) * bent;
          const elbow = plus(point, turned([arm, 0], armAngle));
          const foreAngle = link(less(fetlock, elbow), forearm, cannon, -1);
          const knee = plus(elbow, turned([forearm, 0], foreAngle));
          turns.push(blade + 0.4 * tilt, armAngle - armRest, foreAngle - angle(less(r[3], r[2])), angle(less(fetlock, knee)) - angle(less(r[4], r[3])));
        } else {
          const both = plus(less(r[1], r[0]), less(r[3], r[2])); // thigh and cannon, which turn as one
          const shank = less(r[2], r[1]);
          const to = less(fetlock, hangs);
          const thigh = link(to, Math.hypot(...both), Math.hypot(...shank), Math.sign(wrap(angle(both) - angle(less(r[3], r[0]))))) ;
          const rest = less(to, turned([Math.hypot(...both), 0], thigh));
          turns.push(thigh - angle(both), angle(rest) - angle(shank), thigh - angle(both));
        }
        turns.push(pastern, hoof);
        let above = tilt;
        const out = Math.atan2(toeX - p.x, Math.max(0.5, p.y - toe[0])); // the leg swung out to where its foot stands
        turns.forEach((t, k) => {
          leg.bones[k].rotation.set(wrap(t - above), 0, k ? 0 : out - Math.atan2(leg.x - (leg.top.x + (leg.fore ? at.chest : at.pelvis)[0]), r[0][0]) - roll - bodyBone.rotation.z);
          above = t;
        });
      });
    },
  };
}
