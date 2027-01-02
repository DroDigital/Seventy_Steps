/**
 * The pigeons of Providence (2027-01-01; data/wondersFaunaWing.ts PIGEONS; docs/FAUNA_REALMS.md). "The Haunter of the Dark", of the black church on Federal Hill: "even the pigeons and swallows
 * shunned its smoky eaves. Around other towers and belfries his glass would reveal great flocks of birds, but they never rested here." So rows of them sit on the ridges, the ledges and the steeples
 * of the town (pigeonRoosts.ts), and now and then a whole roof goes up, turns as one, and comes down on another (pigeonLife.ts); and on the black church there is none, and a flock that comes to
 * it parts before its steeple. They are drawn in the small lives' own bodies (models/lentBodies.ts). A shot sends up every roof about it. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng } from '../../core/rng';
import { LIFE_MODELS, LIFE_VIVID } from '../../data/lifeModels';
import { PIGEONS } from '../../data/wondersFaunaWing';
import type { Game } from '../../systems/components';
import type { Prop } from '../../world/props';
import { chunkOf } from '../../world/worldMap';
import type { GameAudio } from '../audio/gameAudio';
import { ClipPlay } from '../models/clipPlay';
import { createLentKind, leanPose, type LentBody, type LentKind } from '../models/lentBodies';
import { lifeModel, lifeShown } from '../models/lifeLoad';
import { between, bird, crossing, fly, freeSeats, goUp, restAll, type Bird, type Flock, type Roost } from './pigeonLife';
import { chunksNear, roofsIn, roostOn, settle, shunnedChurch } from './pigeonRoosts';
import type { Wonder } from './wonder';

const P = PIGEONS;
const S = P.shunned;
const MOST = 110; // of one coat at once
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** What one is drawn in: its two bodies, and where each is in its clips. */
interface Worn { still: LentBody; wing: LentBody; stands: ClipPlay; flies: ClipPlay; kinds: readonly [LentKind, LentKind]; flew: boolean; beats: number }

export function createPigeons(scene: THREE.Scene, g: Game, audio: Pick<GameAudio, 'beast'>): Wonder {
  const rng = createRng(7207);
  const kinds = new Map<string, LentKind>();
  const worn = new WeakMap<Bird, Worn>();
  const roosts = new Map<Prop, Roost | null>(); // (null: nothing of that roof will bear them)
  const flocks: Flock[] = [];
  let church: ReturnType<typeof shunnedChurch> | undefined; // (undefined: not looked for yet)
  let roofs: Prop[] = [];
  let looked = NaN; // the chunk the roofs about it were last listed from
  let next = between(rng, P.every) * 0.35;
  let over: number = S.first;
  let shot: V3 | null = null;
  const fog = { value: 1 };
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  g.events.on('Shot', ({ from }) => void (shot = { x: from.x, y: from.y, z: from.z }));

  const kindOf = (asset: string, coat: string): LentKind => {
    const key = `${asset}:${coat}`;
    let kind = kinds.get(key);
    if (!kind) {
      kind = createLentKind(scene, lifeModel(asset)!, MOST, { skin: coat, fog, tone: { key: `life:${key}`, share: P.tone, vivid: LIFE_VIVID }, night: LIFE_MODELS.pigeon!.night });
      kinds.set(key, kind);
    }
    return kind;
  };
  const dressed = (b: Bird): Worn => {
    let w = worn.get(b);
    if (!w) {
      const [still, wing] = [kindOf('pigeon_perch', b.coat), kindOf('pigeon_fly', b.coat)];
      w = { still: still.raise(b.seed), wing: wing.raise(b.seed), stands: new ClipPlay(still.model), flies: new ClipPlay(wing.model), kinds: [still, wing], flew: false, beats: 2 };
      worn.set(b, w);
    }
    return w;
  };

  const draw = (b: Bird, eye: V3, dt: number, time: number): void => {
    const seen = b.seen * (1 - ease(P.near - P.rises, P.near, Math.hypot(b.x - eye.x, b.z - eye.z) * (b.act === 'fly' ? 0.66 : 1)));
    if (seen <= 0.01) return;
    const w = dressed(b);
    const air = b.act === 'fly' || (b.act === 'land' && !!b.from) || (b.act === 'land' && b.t < b.late);
    Object.assign(place, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, scale: b.size });
    if (!air) {
      if (w.flew) w.stands.clear();
      w.flew = false;
      const clip = b.act === 'fly' || b.act === 'land' ? 'sit' : b.act;
      const fresh = !w.stands.clip;
      w.stands.play(clip, clip === 'spring' ? 0.05 : 0.28, clip === 'sit' || clip === 'alert' ? Math.floor(b.seed * 800) : 0);
      const [kind] = w.kinds;
      const rate = clip === 'walk' ? P.pace / (((w.stands.clip?.stride ?? 0.17) * b.size * 60) / (w.stands.clip?.frames ?? 26)) : w.still.pace;
      w.stands.step(fresh ? 0 : dt, rate, kind.pose);
      kind.put(w.still, place, seen, dt, time);
      return;
    }
    // on the wing: it beats hard as it climbs, rides with its wings up as all of them turn and as it comes down, and brakes at the last with them spread
    const [, kind] = w.kinds;
    if (!w.flew) {
      w.flies.clear();
      if (b.act === 'fly' && b.t < 0.3) w.flies.play('rise', 0.02);
      w.beats = 1.5 + b.seed;
    }
    w.flew = true;
    w.beats -= dt;
    const left = b.from ? b.from.takes - (b.t - b.late) : Infinity;
    const rides = b.from ? left > 0.75 && left < b.from.takes - 0.2 : b.vy < 1.2 && Math.abs(b.bank) > 0.22 + 0.25 * b.seed;
    if (w.flies.name === 'rise' && !w.flies.done) { /* its first stroke */ } else if (rides) w.flies.play('glide', 0.16, Math.floor(b.seed * 290));
    else if (w.beats > 0 || b.vy > 0.8 || left < 0.75) w.flies.play('flap', 0.1, Math.floor(b.seed * 80));
    else if (w.beats > -0.5 - b.seed) w.flies.play('glide', 0.14, Math.floor(b.seed * 290));
    else w.beats = 1.2 + 3 * b.seed;
    w.flies.step(dt, w.wing.pace * (left < 0.75 || b.vy > 2 ? 1.25 : 1), kind.pose);
    const pace = Math.hypot(b.vx, b.vz);
    const braking = ease(0.9, 0.15, left);
    leanPose(kind.pose, Math.atan2(b.vy, Math.max(2, pace)) * 0.7 + 0.75 * braking, b.bank);
    const out = b.from ? ease(0.1, 1, left / b.from.takes) : b.act === 'fly' ? ease(0, 2, b.t) : 1; // (on its roof it is as large as it is)
    place.scale = b.size * (1 + P.grown * out * ease(P.grows[0], P.grows[1], Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z)));
    place.y += 0.14 * b.size; // (its middle, over where its feet are)
    kind.put(w.wing, place, seen, dt, time);
  };

  /** The roofs within reach, one of them looked over each frame; those that are left behind let go. */
  const keep = (eye: V3): void => {
    const at = chunkOf(eye.x) * 4096 + chunkOf(eye.z);
    if (at !== looked) {
      looked = at;
      roofs = [...chunksNear(eye, P.near + 16)].flatMap(([cx, cz]) => roofsIn(cx, cz, church?.rooms ?? []));
      for (const p of roosts.keys()) if (!roofs.includes(p) && !flocks.some((f) => f.roost === roosts.get(p))) roosts.delete(p);
    }
    const p = roofs.find((q) => !roosts.has(q) && Math.hypot(q.x - eye.x, q.z - eye.z) < P.near + 12);
    if (p) roosts.set(p, roostOn(p));
  };

  /** One roof goes up, for another that has room for them, or to come down again where it was. */
  const rises = (me: V3, from: V3 | null): boolean => {
    const all = [...roosts.values()].filter((r): r is Roost => !!r && r.birds.length >= 4 && !flocks.some((f) => f.roost === r));
    const near = all.filter((r) => Math.hypot(r.at.x - (from ?? me).x, r.at.z - (from ?? me).z) < (from ? P.shot : P.sees));
    const r = near[Math.floor(rng() * near.length)];
    if (!r) return false;
    const others = [...roosts.values()].filter((o): o is Roost => {
      if (!o || o === r || flocks.some((f) => f.roost === o) || freeSeats(o).length < 4) return false;
      const d = Math.hypot(o.at.x - r.at.x, o.at.z - r.at.z);
      return d > P.goes[0] && d < P.goes[1] && (!from || Math.hypot(o.at.x - from.x, o.at.z - from.z) > 30);
    });
    const to = others[Math.floor(rng() * others.length)] ?? null;
    const up = goUp(r, to, to ? Math.min(r.birds.length, freeSeats(to).length) : r.birds.length, rng, from);
    flocks.push(up);
    audio.beast('pigeon', 'go', r.at, P.claps, 0.45 + 0.55 * Math.min(1, up.birds.length / 12)); // (their wings clap as they go up)
    return true;
  };

  /** One comes over the church, toward whoever stands before it, so that he sees it part. */
  const crosses = (me: V3): void => {
    const c = church!.at;
    const yaw = Math.atan2(me.x - c.x, me.z - c.z) + (rng() - 0.5) * 0.9;
    flocks.push(crossing(c, c.y, yaw, Math.round(between(rng, S.of)), rng, () => bird(null, c, rng)));
  };

  const empty = (): void => {
    roosts.clear();
    flocks.length = 0;
    looked = NaN;
    for (const k of kinds.values()) {
      k.begin(new THREE.Vector3());
      k.finish();
    }
  };
  let there = false;

  return {
    names: ['pigeons', 'flight', 'church'],
    regions: [P.region],
    heard: ['pigeon'],
    places(name) {
      if (name === 'church') return church ? [church.at] : [];
      if (name === 'flight' && flocks.length) return flocks.map((f) => f.middle);
      return [...roosts.values()].flatMap((r) => (r && r.birds.length > 3 ? [r.at] : []));
    },
    call() {
      [next, over] = [6, 0]; // (long enough for the rows to be seen first)
    },
    update(f, here) {
      if (!here || !lifeShown('pigeon')) {
        if (there) empty();
        there = false;
        return;
      }
      there = true;
      if (church === undefined) church = shunnedChurch();
      const { me } = f.seen;
      keep(f.eye);
      const wet = Math.max(f.rain, f.storm);
      if (shot) {
        const from = shot;
        for (let k = 0; k < 6 && rises(me, from); k++);
        shot = null;
      }
      next -= f.dt * (wet > 0.4 ? 0.2 : 1) / (1 + (P.asleep - 1) * f.dark);
      if (next <= 0 && flocks.length < 3) next = rises(me, null) ? between(rng, P.every) : 4;
      if (church && Math.hypot(me.x - church.at.x, me.z - church.at.z) < S.within) {
        over -= f.dt * (wet > 0.4 ? 0.2 : 1) / (1 + 0.5 * f.dark);
        if (over <= 0) {
          over = between(rng, S.every);
          crosses(me);
        }
      }
      for (const r of roosts.values()) {
        if (!r) continue;
        const bowed = r.birds.find((b) => b.act === 'bow');
        restAll(r, f.dt, rng);
        const bows = r.birds.find((b) => b.act === 'bow');
        if (bows && bows !== bowed) audio.beast('pigeon', 'call', bows, P.coos); // (he coos as he bows)
      }
      for (const k of flocks) {
        for (const b of k.birds) b.seen = Math.min(1, b.seen + f.dt * 0.8);
        fly(k, f.dt, rng);
      }
      for (let k = flocks.length - 1; k >= 0; k--) if (flocks[k]!.over) flocks.splice(k, 1);
      for (const r of roosts.values()) if (r && !r.birds.length && !flocks.some((k) => k.roost === r) && Math.hypot(r.at.x - f.eye.x, r.at.z - f.eye.z) > P.near) settle(r, Math.round(between(rng, P.row) * 0.7), rng); // (behind him a roof they have left has others on it)
      for (const k of kinds.values()) k.begin(f.eye as THREE.Vector3);
      for (const r of roosts.values()) for (const b of r?.birds ?? []) draw(b, f.eye, f.dt, f.time);
      for (const k of flocks) for (const b of k.birds) draw(b, f.eye, f.dt, f.time);
      for (const k of kinds.values()) k.finish();
    },
  };
}
