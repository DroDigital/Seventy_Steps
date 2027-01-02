/**
 * The magah birds of the Dreamlands (2027-01-01; data/wondersFaunaWing.ts MAGAH; docs/FAUNA_REALMS.md). "The Dream-Quest of Unknown Kadath":
 * "all the magah birds sang blithely as they flashed their seven colours in the sun." In the groves there are a few of them, on the low boughs; one sings with its plumes thrown up and another answers,
 * and they go from tree to tree with their tails behind them (magahLife.ts). The body is a small life's own (models/lentBodies.ts), the tail is made here (magahTail.ts). Whoever comes under one
 * sends it to the next tree. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng, hash2 } from '../../core/rng';
import { LIFE_VIVID } from '../../data/lifeModels';
import { MAGAH } from '../../data/wondersFaunaWing';
import { chunkContent } from '../../world/chunks';
import type { Nest } from '../../world/haunts';
import { inDungeon, surface } from '../../world/terrain';
import { wayClear } from '../../world/wayClear';
import { chunkOf, regionAt } from '../../world/worldMap';
import type { GameAudio } from '../audio/gameAudio';
import { ClipPlay } from '../models/clipPlay';
import { createLentKind, leanPose, type LentBody, type LentKind } from '../models/lentBodies';
import { lifeModel, lifeShown } from '../models/lifeLoad';
import { pointOn } from '../models/modelPose';
import { perchOf } from '../perches';
import { worldUniforms } from '../worldMaterial';
import { createTails } from './magahTail';
import { between, feather, live, singer, trail, type Bough, type Feather, type Grove, type Singer } from './magahLife';
import type { Wonder } from './wonder';

const M = MAGAH;
const T = M.tail;
const MOST = 30;
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Where on each of its bodies a feather of its tail grows, and a place farther along it: of the body as it was made (tools/fauna/magah.py). */
const ROOTS = { still: [[0.096, -0.112], [0.046, -0.172]], wing: [[0.0, -0.13], [0.0, -0.2]] } as const;

interface Worn { still: LentBody; wing: LentBody; stands: ClipPlay; flies: ClipPlay; tail: Feather[]; flew: boolean }
/** A grove that is being looked over: the trees of it still to be asked for a bough. */
interface Sought { grove: Grove; asks: Nest[] }

export function createMagah(scene: THREE.Scene, audio: Pick<GameAudio, 'beast'>): Wonder {
  const rng = createRng(70707);
  const tails = createTails(scene, MOST * T.long.length);
  const groves = new Map<string, Sought | null>(); // (null: nothing there to sing from)
  const worn = new WeakMap<Singer, Worn>();
  let kinds: { still: LentKind; wing: LentKind; bones: readonly [number, number] } | null = null;
  let wait = 0; // frames to the next bough that is looked for
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const [root, tip, way, across, wind] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const none = new THREE.Vector3();

  const made = (): NonNullable<typeof kinds> => {
    const of = (asset: string): LentKind => createLentKind(scene, lifeModel(asset)!, MOST, { tone: { key: `life:${asset}`, share: M.tone, vivid: LIFE_VIVID }, night: [1.5, 1.4] });
    const [still, wing] = [of('magah_perch'), of('magah_fly')];
    return { still, wing, bones: [still.model.bones.findIndex((b) => b.name === 'tail1'), wing.model.bones.findIndex((b) => b.name === 'tail')] };
  };
  const dressed = (b: Singer): Worn => {
    let w = worn.get(b);
    if (!w) {
      w = { still: kinds!.still.raise(b.seed), wing: kinds!.wing.raise(b.seed), stands: new ClipPlay(kinds!.still.model), flies: new ClipPlay(kinds!.wing.model), tail: T.long.map(feather), flew: false };
      worn.set(b, w);
    }
    return w;
  };

  /** The grove in square (i, j), if there is one: its trees, nearest its middle first. */
  const seek = (i: number, j: number): Sought | null => {
    const s = (i * 73856093) ^ (j * 19349663);
    if (hash2(i, j, 8311) > M.share) return null;
    const at = { x: (i + 0.25 + 0.5 * hash2(i, j, 8312)) * M.every, y: 0, z: (j + 0.25 + 0.5 * hash2(i, j, 8313)) * M.every };
    if (regionAt(at.x, at.z)?.id !== M.region || inDungeon(at.x, at.z)) return null;
    at.y = surface(at.x, at.z);
    const own = createRng(s >>> 0);
    const asks: { n: Nest; d: number }[] = [];
    for (let cx = chunkOf(at.x - M.about); cx <= chunkOf(at.x + M.about); cx++) for (let cz = chunkOf(at.z - M.about); cz <= chunkOf(at.z + M.about); cz++) {
      for (const p of chunkContent(cx, cz).props) {
        const d = Math.hypot(p.x - at.x, p.z - at.z);
        if (d > M.about || p.y < surface(p.x, p.z) - 1 || !['tree', 'pine', 'pillar', 'ruin', 'stump', 'rock', 'log'].includes(p.kind)) continue;
        const grown = p.kind === 'tree' || p.kind === 'pine';
        const a = own() * Math.PI * 2;
        const r = grown ? 0.5 + 1.1 * own() : 0;
        const up = grown ? Math.min(p.h * 0.7, between(own, [1.5, M.high[1]])) : p.h;
        asks.push({ n: { critter: 'magah', x: p.x + Math.sin(a) * r, y: p.y + up, z: p.z + Math.cos(a) * r, seed: Math.floor(own() * 1e6), on: p }, d: d + 9 * own() + (grown ? 0 : 8) });
      }
    }
    if (asks.length < 4) return null;
    return { grove: { at, boughs: [], birds: [], next: between(own, M.answers), last: null }, asks: asks.sort((a, b) => a.d - b.d).map(({ n }) => n).slice(0, 24) };
  };

  /** One more bough looked for in one of them: and once it has enough, its birds. */
  const look = (s: Sought): void => {
    const n = s.asks.shift();
    const { grove: g } = s;
    if (n) {
      const seat = perchOf(n, M.region);
      const high = seat ? seat.y - surface(seat.x, seat.z) : 0;
      if (seat && high > M.high[0] && high < M.high[1] + 1.2 && g.boughs.every((b) => Math.hypot(b.x - seat.x, b.z - seat.z) > 2.2)) {
        g.boughs.push({ x: seat.x, y: seat.y, z: seat.z, yaw: Math.atan2(seat.x - n.on!.x, seat.z - n.on!.z) + (rng() - 0.5) });
      }
    }
    if (g.boughs.length >= M.boughs) s.asks.length = 0;
    if (s.asks.length || g.birds.length) return;
    const many = Math.min(g.boughs.length - 2, Math.round(between(rng, M.many)));
    const from = Math.floor(rng() * g.boughs.length);
    for (let k = 0; k < many; k++) g.birds.push(singer(g.boughs[(from + k * 2) % g.boughs.length]!, rng));
  };

  /** How low one may fly from one place to another: over the ground there, and over what is not open as high as it can. */
  const lowAt = (a: V3, b: Bough): number => {
    let ground = -Infinity;
    for (let k = 1; k < 6; k++) ground = Math.max(ground, surface(a.x + ((b.x - a.x) * k) / 6, a.z + ((b.z - a.z) * k) / 6));
    return ground + (wayClear(a.x, a.z, b.x, b.z) ? M.low : M.low + 1.4);
  };

  const draw = (b: Singer, eye: V3, dt: number, time: number): void => {
    const d = Math.hypot(b.x - eye.x, b.z - eye.z);
    const seen = b.seen * (1 - ease(M.near - M.rises, M.near, d));
    const w = dressed(b);
    if (seen <= 0.01) {
      for (const f of w.tail) f.live = false;
      return;
    }
    const air = b.act === 'fly' || b.act === 'away';
    const kind = air ? kinds!.wing : kinds!.still;
    Object.assign(place, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, scale: b.size });
    if (air) {
      if (!w.flew) {
        w.flies.clear();
        w.flies.play('rise', 0.02);
      }
      const left = b.way ? b.way.takes - b.t : Infinity;
      // it beats as it goes up each swing, and lies on the air as it comes down it
      const beats = b.vy > 0.15 || left < 0.7 || b.t < 0.6 || b.act === 'away';
      if (w.flies.name !== 'rise' || w.flies.done) w.flies.play(beats ? 'flap' : 'glide', 0.13, Math.floor(b.seed * 70));
      w.flies.step(dt, w.wing.pace * (left < 0.7 || b.t < 0.5 ? 1.3 : 1), kind.pose);
      leanPose(kind.pose, Math.atan2(b.vy, 4.5) * 0.9 + 0.95 * ease(0.55, 0.05, left), b.bank);
      place.y += 0.16 * b.size;
      kind.put(w.wing, place, seen, dt, time);
    } else {
      if (w.flew) w.stands.clear();
      const fresh = !w.stands.clip;
      if (b.act === 'sing' && b.t < 0.05) w.stands.clear();
      w.stands.play(b.act, b.act === 'spring' ? 0.05 : 0.25, b.act === 'sit' ? Math.floor(b.seed * 600) : 0);
      w.stands.step(fresh ? 0 : dt, b.act === 'sing' || b.act === 'spring' ? 1 : w.still.pace, kind.pose);
      kind.put(w.still, place, seen, dt, time);
    }
    w.flew = air;
    const bone = kinds!.bones[air ? 1 : 0];
    const [[y0, z0], [y1, z1]] = ROOTS[air ? 'wing' : 'still'];
    across.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw));
    T.long.forEach((long, i) => {
      const fan = T.fan[i]!;
      pointOn(kind.mats, 0, bone, [fan * 0.07, y0, z0], root);
      pointOn(kind.mats, 0, bone, [fan * 0.07 + Math.tan(fan) * (z0 - z1), y1, z1], tip);
      way.subVectors(tip, root).normalize();
      trail(w.tail[i]!, root, way, long * b.size * 0.86, wind, dt);
      tails.put(w.tail[i]!, across, b.size * 0.86, b.ran + i * 0.35, seen);
    });
  };

  return {
    names: ['magah', 'magahflight'],
    regions: [M.region],
    heard: ['magah'],
    places: (name) => [...groves.values()].flatMap((s) => s?.grove.birds.filter((b) => b.seen > 0.5 && (name === 'magah' ? b.act !== 'fly' : b.act === 'fly')) ?? []),
    call() {
      for (const s of groves.values()) for (const b of s?.grove.birds ?? []) b.stays = Math.min(b.stays, 0.3 + 3 * b.seed);
    },
    update(f, here) {
      if (!here || !lifeShown('magah')) {
        if (!groves.size) return;
        groves.clear();
        tails.begin();
        tails.end();
        for (const k of kinds ? [kinds.still, kinds.wing] : []) {
          k.begin(none);
          k.finish();
        }
        return;
      }
      kinds ??= made();
      const reach = M.near + M.about;
      const [i0, i1, j0, j1] = [f.eye.x - reach, f.eye.x + reach, f.eye.z - reach, f.eye.z + reach].map((v) => Math.floor(v / M.every)) as [number, number, number, number];
      for (const key of groves.keys()) {
        const [i, j] = key.split(':').map(Number) as [number, number];
        if (i < i0 - 1 || i > i1 + 1 || j < j0 - 1 || j > j1 + 1) groves.delete(key);
      }
      if (--wait <= 0) {
        wait = 5;
        let asked: Sought | null = null;
        let nearest = Infinity;
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const key = `${i}:${j}`;
          if (!groves.has(key)) groves.set(key, seek(i, j));
          const s = groves.get(key);
          const d = s ? Math.hypot(s.grove.at.x - f.eye.x, s.grove.at.z - f.eye.z) : Infinity;
          if (s && d < nearest && (s.asks.length || !s.grove.birds.length) && s.grove.boughs.length + s.asks.length > 2) [asked, nearest] = [s, d];
        }
        if (asked) look(asked);
      }
      const gust = 0.5 + 0.5 * Math.sin(f.time * 0.37) * Math.sin(f.time * 0.91 + 1);
      const strong = worldUniforms.uWind.value as number;
      wind.set(Math.sin(f.time * 0.11) * strong, 0.05, Math.cos(f.time * 0.07) * strong).multiplyScalar(0.5 + 1.4 * gust);
      for (const k of [kinds.still, kinds.wing]) k.begin(f.eye as THREE.Vector3);
      tails.begin();
      for (const s of groves.values()) {
        if (!s?.grove.birds.length) continue;
        live(s.grove, f.dt, f.seen.me, f.seen.peace, Math.max(f.rain, f.storm), rng, lowAt as (a: V3, b: V3) => number);
        for (const b of s.grove.birds) {
          if (b.act === 'sing' && f.dt > 0 && b.t <= f.dt) audio.beast('magah', 'call', b, M.carries); // (it has this moment begun: one song, and another answers it)
          draw(b, f.eye, f.dt, f.time);
        }
      }
      tails.end();
      for (const k of [kinds.still, kinds.wing]) k.finish();
    },
  };
}
