/**
 * Whoever speaks is seen to speak (2026-12-29; render only, read-only on the simulation). The recording says how loud it is at every moment (core/pace.ts), and the body goes
 * with it, laid over the pose it has: with a new phrase the head is carried a little otherwise and the chest turns with it; what is stressed is said with the head, and a
 * moment later with a hand, if one is free, its palm toward the one it is said to; and one who is bent over a book or a pen looks up while they talk. Never every stress and
 * never the same way: which it is falls by chance (hash2), so that nobody nods in time like a toy. No hand leaves what it holds, and in a scene all is the scene's.
 * The numbers: data/fxTuning.ts `SPEAKING`.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { voiceLevel } from '../core/pace';
import { hash2 } from '../core/rng';
import { SPEAKING } from '../data/fxTuning';
import type { ActKind } from '../data/npcActs';
import type { Game } from '../systems/components';
import type { Figure } from './figures';
import { gazeAt } from './figureGaze';

interface Beat {
  at: number; // the render second the stress began
  size: number;
  way: 'nod' | 'tilt' | 'shake';
}

/** Something that eases, and does not start or stop with a jerk. */
interface Eased {
  x: number;
  v: number;
}

interface Speaker {
  loud: Float32Array | null; // how loud each stretch of 0.04 s is
  curve: Float32Array;
  rate: number;
  seconds: number;
  start: number | null; // the render second it began to sound (told at the next frame)
  looks: number; // render seconds until which they look up, though nothing sounds
  level: number;
  stressed: boolean; // in a stress now
  last: number; // when the last one began
  quiet: number; // seconds nothing has been said
  phrase: number; // how many they have begun
  count: number;
  beats: Beat[];
  pitch: Eased;
  yaw: Eased;
  roll: Eased;
  chest: Eased;
  hand: Eased;
  aside: Eased; // the hand of this phrase, more to one side than the last
  up: Eased; // how far they look up from what they do
  mark: Record<'pitch' | 'yaw' | 'roll' | 'chest' | 'hand' | 'aside', number>; // where this phrase has them
}

/** Which hand may say something with them, at each of the acts: one that holds nothing or can let go, or a pipe, a pen or a bottle that may be pointed with. The rest hold what takes both. */
const FREE: Readonly<Partial<Record<ActKind, 'R' | 'L'>>> = { write: 'R', read: 'L', lounge: 'R', shoulder: 'R', smoke: 'R', drink: 'R', key: 'L', vial: 'L', watch: 'R', gaze: 'R' };
/** ...and of these, the hands that hold something: they point with it and are not raised. */
const HOLDS: ReadonlySet<ActKind> = new Set(['lounge', 'shoulder', 'smoke', 'drink', 'key', 'watch']);

/** ...and one that is raised like an empty hand, and keeps its pen. */
const PEN: ReadonlySet<ActKind> = new Set(['write']);

const eased = (): Eased => ({ x: 0, v: 0 });

function step(e: Eased, to: number, seconds: number, dt: number): number {
  const w = 2 / seconds;
  const n = Math.max(1, Math.ceil(dt / (1 / 60)));
  for (let i = 0; i < n; i++) {
    e.v += (w * w * (to - e.x) - 2 * w * e.v) * (dt / n);
    e.x += e.v * (dt / n);
  }
  return e.x;
}

/** A stress in the body `t` seconds after it began: quickly down, slowly back. */
function beat(t: number): number {
  if (t <= 0 || t > 1.2) return 0;
  const u = t / SPEAKING.beat;
  return u * u * Math.exp(2 * (1 - u));
}

export interface SpeakingNow {
  /** Moves the figure of the person `who` as they speak, once it is posed. `act`: what they are at, if they keep at it; `own`: whether it is an act made for them alone. */
  move(f: Figure, id: Entity, who: string, act: ActKind | null, own: boolean, time: number, dt: number): void;
  /** 0 to 1: how far the person has turned from what they do to whom they speak with. */
  turned(who: string): number;
}

const [q, e] = [new THREE.Quaternion(), new THREE.Euler()];

export function createSpeakingNow(g: Game): SpeakingNow {
  const speakers = new Map<string, Speaker>();
  const of = (speaker: string): Speaker | null => {
    if (!speaker.startsWith('npc:')) return null;
    const who = speaker.slice(4);
    if (SPEAKING.never.includes(who)) return null;
    let s = speakers.get(who);
    if (!s) {
      s = {
        loud: null, curve: new Float32Array(0), rate: 1, seconds: 0, start: -1e6, looks: 0, level: 0, stressed: false, last: -1e6, quiet: 9, phrase: 0, count: 0, beats: [],
        pitch: eased(), yaw: eased(), roll: eased(), chest: eased(), hand: eased(), aside: eased(), up: eased(), mark: { pitch: 0, yaw: 0, roll: 0, chest: 0, hand: 0, aside: 0 },
      };
      speakers.set(who, s);
    }
    return s;
  };
  g.events.on('Said', ({ speaker }) => {
    const s = of(speaker);
    if (s) s.looks = NaN; // (from the next frame on)
  });
  g.events.on('Speaking', ({ speaker, curve, loud, rate, seconds }) => {
    const s = of(speaker);
    if (s) Object.assign(s, { loud: loud ?? null, curve, rate, seconds, start: null });
  });
  g.events.on('Silenced', () => {
    for (const s of speakers.values()) s.seconds = 0;
  });

  /** The voice heard: stresses found, phrases begun. */
  function hear(s: Speaker, id: Entity, time: number, dt: number): boolean {
    s.start ??= time;
    if (Number.isNaN(s.looks)) s.looks = time + SPEAKING.unheard;
    const since = time - s.start;
    const sounds = since <= s.seconds;
    const raw = !sounds ? 0 : s.loud ? (s.loud[Math.floor((since * s.rate) / 0.04)] ?? 0) : voiceLevel(s.curve, since, s.rate);
    s.level += (raw - s.level) * Math.min(1, dt / (raw > s.level ? SPEAKING.attack : SPEAKING.release));
    if (s.level < 0.12) s.quiet += dt;
    else {
      if (s.quiet > SPEAKING.pause) {
        const chance = (n: number): number => hash2(id * 131 + s.phrase * 977, n * 53 + 11, s.phrase + 5);
        s.phrase++;
        const about = (most: number, n: number): number => most * (2 * chance(n) - 1);
        s.mark = { pitch: about(SPEAKING.head.pitch, 1), yaw: about(SPEAKING.head.yaw, 2), roll: about(SPEAKING.head.roll, 3), chest: about(SPEAKING.chest.turn, 4), hand: s.mark.hand === 0 || chance(5) < SPEAKING.hand.often ? 0.55 + 0.45 * chance(6) : 0, aside: about(SPEAKING.hand.aside, 7) }; // (a hand that rested through one phrase speaks in the next)
      }
      s.quiet = 0;
    }
    if (s.level < SPEAKING.stress[0]) s.stressed = false;
    else if (!s.stressed && s.level > SPEAKING.stress[1] && time - s.last > SPEAKING.apart) {
      s.stressed = true;
      s.last = time;
      const [what, much] = [hash2(id * 173 + s.count * 311, 7, s.count), hash2(id * 57 + s.count * 719, 19, s.count)];
      s.count++;
      if (what > 0.2) s.beats.push({ at: time, size: 0.55 + 0.45 * much, way: what > 0.88 ? 'shake' : what > 0.72 ? 'tilt' : 'nod' });
    }
    while (s.beats.length && time - s.beats[0].at > 1.6) s.beats.shift();
    if (sounds) s.looks = Math.max(s.looks, time + SPEAKING.lingers);
    return sounds;
  }

  const felt = (s: Speaker, late: number, time: number, way?: Beat['way']): number => {
    let sum = 0;
    for (const b of s.beats) if (!way || b.way === way) sum += b.size * beat(time - b.at - late);
    return sum;
  };

  /** An arm that hangs is raised before them, the palm open; one that holds something points with it. */
  function gesture(f: Figure, s: Speaker, side: 'R' | 'L', holds: boolean, pen: boolean, much: number, time: number): void {
    const [arm, elbow, hand] = side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL];
    const out = side === 'R' ? -1 : 1;
    const H = SPEAKING.hand;
    const hit = felt(s, H.late, time) * much;
    const lift = s.hand.x * much;
    if (holds) {
      const [shoulder, bend] = H.points;
      e.set(-shoulder * lift - H.point * hit, s.aside.x * lift, 0, 'YXZ'); // (away from the breast, toward the one it is said to: that is seen at twelve metres, a nod is not)
      arm.quaternion.premultiply(q.setFromEuler(e));
      e.set(bend * lift + H.point * 1.8 * hit, 0, 0, 'YXZ');
      elbow.quaternion.multiply(q.setFromEuler(e));
      return;
    }
    const fingers = f.skin?.hands?.[side];
    if (fingers && !pen) {
      fingers.curl += (SPEAKING.hand.open - fingers.curl) * lift;
      fingers.turn.slerp(q.identity(), lift);
    }
    e.set(-0.4 - 0.1 * hit - 0.25 * Math.max(0, out * s.aside.x), -out * 0.12 + 0.6 * s.aside.x, out * 0.12, 'YXZ');
    arm.quaternion.slerp(q.setFromEuler(e), lift);
    e.set(-1.42 + H.beat * hit, 0, 0, 'YXZ'); // (the forearm falls with the stress)
    elbow.quaternion.slerp(q.setFromEuler(e), lift);
    e.set(-0.18 + 0.3 * hit, out * H.palm, 0, 'YXZ'); // (thumb outward: what is offered, not what is pointed at; the wrist gives a little after it)
    hand.quaternion.slerp(q.setFromEuler(e), lift);
  }

  return {
    turned: (who) => speakers.get(who)?.up.x ?? 0,
    move(f, id, who, act, own, time, dt) {
      const s = speakers.get(who);
      if (!s || dt <= 0) return;
      const sounds = hear(s, id, time, Math.min(dt, 0.1));
      if (g.cutscene) return;
      const talks = sounds && s.quiet < 0.8;
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      const [H, much] = [SPEAKING.head, (SPEAKING.of as Record<string, number>)[who] ?? 1];
      // Up from what they do, toward whom they speak to; one with an act of their own has that in the act.
      const to = me && act && !own ? gazeAt(f.root.rotation.y, me.x - f.root.position.x, me.z - f.root.position.z, me.y - f.root.position.y) : null;
      const up = step(s.up, to && time < s.looks ? to.weight * SPEAKING.up : 0, SPEAKING.turns, dt);
      if (to && up > 0.001) {
        const lean = f.body.rotation.x + f.torso.rotation.x;
        f.torso.rotation.x -= 0.35 * Math.max(0, f.torso.rotation.x) * up;
        f.head.rotation.x += (to.pitch - lean * 0.8 - f.head.rotation.x) * up;
        f.head.rotation.y += (to.yaw - f.head.rotation.y) * up;
        f.head.rotation.z *= 1 - up;
      }
      const m = s.mark;
      const k = talks ? much : 0;
      const [pitch, yaw, roll, chest] = [step(s.pitch, m.pitch * k, H.eases, dt), step(s.yaw, m.yaw * k, H.eases * 1.15, dt), step(s.roll, m.roll * k, H.eases * 1.3, dt), step(s.chest, m.chest * k, H.eases * 0.8, dt)];
      f.torso.rotation.y += chest;
      f.torso.rotation.x += much * (SPEAKING.chest.breath * (s.level - 0.35 * Math.min(1, s.quiet * 3)) * (sounds ? 1 : 0) * 0.5 + SPEAKING.chest.beat * felt(s, 0, time));
      f.head.rotation.x += pitch + much * (H.nod * felt(s, H.late, time, 'nod') - 0.3 * H.nod * felt(s, H.late + 0.3, time, 'nod'));
      f.head.rotation.y += yaw - 0.6 * chest + much * H.shake * (felt(s, H.late, time, 'shake') - felt(s, H.late + 0.2, time, 'shake'));
      f.head.rotation.z += roll + much * H.tilt * felt(s, H.late, time, 'tilt') * (s.count % 2 ? 1 : -1);
      if (own) return; // (their hands are their act's)
      const L = f.loose;
      const side = act ? FREE[act] : L?.bag || L?.staff ? (L.cane ? undefined : 'R') : 'L';
      if (!side || (side === 'L' && L?.bag)) return; // (a bag is not lifted at anybody)
      const near = (side === 'R' ? f.handR : f.handL).getWorldPosition(new THREE.Vector3()).y - f.head.getWorldPosition(new THREE.Vector3()).y; // (a pipe at the lips is left there)
      const holds = !!act && HOLDS.has(act);
      step(s.hand, talks && !(holds && near > -0.12) ? m.hand : 0, SPEAKING.hand.eases, dt);
      step(s.aside, m.aside, SPEAKING.hand.eases, dt);
      if (s.hand.x > 0.002) gesture(f, s, side, holds, !!act && PEN.has(act), Math.min(1, much), time);
    },
  };
}
