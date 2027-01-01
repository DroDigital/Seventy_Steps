/**
 * The penguins of the Mountains of Madness (2027-01-01; data/wondersFaunaWing.ts PENGUINS; docs/FAUNA_REALMS.md). "At the Mountains of Madness": "On the barren shore, and on the lofty ice barrier in
 * the background, myriads of grotesque penguins squawked and flapped their fins". They go over the snow in files, on their feet and on their breasts, stand about, stand with their backs to a
 * squall, and come up to look at whoever comes (penguinLife.ts); to the way into the city under the ice they do not go (penguinWays.ts). Each presses its own feet and its own trough into the
 * snow (render/snowPrints.ts), so that a file leaves its path behind it. They are drawn in the small lives' way (models/lentBodies.ts). Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { LIFE_MODELS, LIFE_VIVID } from '../../data/lifeModels';
import { SNOW } from '../../data/snowTuning';
import { PENGUINS } from '../../data/wondersFaunaWing';
import type { Game } from '../../systems/components';
import { surface } from '../../world/terrain';
import { wayClear } from '../../world/wayClear';
import type { GameAudio } from '../audio/gameAudio';
import { ClipPlay } from '../models/clipPlay';
import { createLentKind, leanPose, type LentBody, type LentKind } from '../models/lentBodies';
import { createGaze, follow, lookPose, neckOf, type Gaze, type Neck } from '../models/lifeGaze';
import { lifeModel, lifeShown } from '../models/lifeLoad';
import { pressBoot, pressLane, snowAt } from '../snowPrints';
import { windDir } from '../windField';
import { worldUniforms } from '../worldMaterial';
import { bears, gapAt } from './footing';
import { goes, newFile, type About, type Act, type File, type Penguin } from './penguinLife';
import { mayGo, offDoors, roundAt, seekRound, shunnedDoors, type OnRound, type Round } from './penguinWays';
import type { Wonder, WonderFrame } from './wonder';

const P = PENGUINS;
const MOST = 48; // of one coat at once
const LYING: ReadonlySet<Act> = new Set<Act>(['drop', 'coast', 'sled']);
const ONCE: ReadonlySet<Act> = new Set<Act>(['drop', 'rise', 'call']);
const FOOT = { size: 0.44, apart: 0.06, deep: 0.03, near: SNOW.look.prints[1] + 1, far: SNOW.look.far[1] } as const; // a print's, against a boot's; metres
const TROUGH = { half: 0.095, deep: 0.05, wall: 0.06, lip: 0.016, spill: 0.07, firm: 0.7, rough: 0.012, every: 0.14 } as const;
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

interface Worn { kind: LentKind; body: LentBody; clips: ClipPlay; gaze: Gaze; roll: number; lane: { x: number; z: number } | null; act: Act | '' }
/** A square of the land: its file, or the search for one, or none. */
type Square = { file: File } | { seeks: Generator<undefined, Round | null>; i: number; j: number } | null;

export function createPenguins(scene: THREE.Scene, g: Game, audio: Pick<GameAudio, 'beast'>): Wonder {
  const rng = createRng(1931);
  const squares = new Map<string, Square>();
  const worn = new WeakMap<Penguin, Worn>();
  let kinds: { all: LentKind[]; coats: readonly string[]; neck: Neck } | null = null;
  let doors: ReturnType<typeof shunnedDoors> | null = null;
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const none = new THREE.Vector3();
  const on: OnRound = { x: 0, y: 0, z: 0, yaw: 0, grade: 0 };
  const about: About = {
    me: { x: 0, y: 0, z: 0 }, peace: 1, gale: 0, wind: windDir, blows: 1,
    may: (x, z) => bears(P.region, x, z, P.court) && mayGo(doors!, x, z),
    room: (x, z) => gapAt(g.world, x, z, 0.9),
    clear: (a, b) => wayClear(a.x, a.z, b.x, b.z, 0.22),
    height: surface,
    doors: (x, z) => offDoors(doors!, x, z),
  };

  const made = (): NonNullable<typeof kinds> => {
    const L = LIFE_MODELS.penguin!;
    const model = lifeModel(L.still!)!;
    const coats = Object.entries(L.plumages!).flatMap(([name, many]) => Array.from({ length: many }, () => name));
    const names = Object.keys(L.plumages!);
    const all = names.map((skin) => createLentKind(scene, model, MOST, { skin, tone: { key: `life:penguin:${skin}`, share: L.tone, vivid: LIFE_VIVID }, night: L.night }));
    return { all, coats: coats.map((c) => String(names.indexOf(c))), neck: neckOf(model) };
  };
  const dressed = (b: Penguin): Worn => {
    let w = worn.get(b);
    if (!w) {
      const kind = kinds!.all[Number(kinds!.coats[Math.floor(b.seed * 9973) % kinds!.coats.length])]!;
      w = { kind, body: kind.raise(b.seed), clips: new ClipPlay(kind.model), gaze: createGaze(), roll: 0, lane: null, act: '' };
      worn.set(b, w);
    }
    return w;
  };

  /** What it leaves in the snow: its feet as each comes down, and the trough its breast makes. */
  const prints = (b: Penguin, w: Worn, off: number): void => {
    if (off > FOOT.far || b.seen < 0.5) return;
    if (w.act === 'coast' || w.act === 'sled') {
      const was = w.lane;
      const gone = was ? Math.hypot(b.x - was.x, b.z - was.z) : 0;
      if (was && gone < TROUGH.every) return;
      if (was && gone < 1) {
        const share = snowAt(g, b.x, b.z);
        if (share) pressLane(was, b, TROUGH.half * b.size, TROUGH.deep * share, TROUGH);
      }
      w.lane = { x: b.x, z: b.z };
      return;
    }
    w.lane = null;
    if (off > FOOT.near || (w.act !== 'walk' && w.act !== 'run')) return;
    for (const [mark, side] of [['stepL', 1], ['stepR', -1]] as const) {
      if (!w.clips.passed(mark)) continue;
      const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
      const ahead = 0.3 * (w.clips.clip?.stride ?? 0.3) * b.size + 0.03; // (it comes down before it)
      const [x, z] = [b.x + c * FOOT.apart * b.size * side + s * ahead, b.z - s * FOOT.apart * b.size * side + c * ahead];
      const deep = FOOT.deep * snowAt(g, x, z);
      if (deep > 0) pressBoot(x, z, b.yaw + 0.12 * side, deep * 0.9, deep, FOOT.size * b.size, false);
    }
  };

  const draw = (b: Penguin, f: WonderFrame): void => {
    const off = Math.hypot(b.x - f.eye.x, b.z - f.eye.z);
    const seen = b.seen * (1 - ease(P.near - P.rises, P.near, off));
    if (seen <= 0.01) return;
    const w = dressed(b);
    const { kind, clips } = w;
    const fresh = !clips.clip;
    if (b.act !== w.act && ONCE.has(b.act) && clips.name === b.act) clips.clear();
    const over = b.act === 'drop' ? 0.12 : w.act === 'drop' || w.act === 'rise' ? 0.16 : LYING.has(b.act) ? 0.3 : 0.32;
    clips.play(b.act, over, b.act === 'sit' || b.act === 'huddle' || b.act === 'alert' || b.act === 'coast' ? Math.floor(b.seed * 700) : 0);
    w.act = b.act;
    const { stride = 0, frames = 1 } = clips.clip ?? {};
    const by = b.act === 'shuffle' ? w.body.pace * 1.1 : stride ? Math.max(0.15, b.v / ((stride * b.size * 60) / frames)) : ONCE.has(b.act) ? 1 : w.body.pace;
    clips.step(fresh ? 0 : f.dt, by, kind.pose);
    // it looks at him, with one eye and then the other, in jerks
    const at = b.heeds > 0.3 ? { yaw: Math.atan2(f.seen.me.x - b.x, f.seen.me.z - b.z) - b.yaw, pitch: Math.min(0.5, 0.9 / Math.max(1, off)) } : undefined;
    if (at) at.yaw -= Math.PI * 2 * Math.round(at.yaw / (Math.PI * 2));
    follow(w.gaze, at, { most: 1.5, jerks: true }, f.dt, f.time, b.seed);
    lookPose(kind.model, kinds!.neck, kind.pose, w.gaze, b.act);
    // on its breast it lies as the snow does; on its feet it leans into a slope a little, and into the wind
    const flat = LYING.has(b.act) ? (b.act === 'drop' ? ease(10, 24, clips.frame) : 1) : b.act === 'rise' ? 1 - ease(8, 30, clips.frame) : 0;
    const aside = (surface(b.x + Math.cos(b.yaw) * 0.25, b.z - Math.sin(b.yaw) * 0.25) - surface(b.x - Math.cos(b.yaw) * 0.25, b.z + Math.sin(b.yaw) * 0.25)) / 0.5;
    w.roll += ((flat > 0.5 ? Math.atan(aside) : 0) - w.roll) * Math.min(1, f.dt * 6);
    leanPose(kind.pose, flat * Math.atan(b.grade) - (1 - flat) * (b.lean + 0.22 * Math.atan(b.grade)), w.roll);
    const sunk = 0.012 * snowAt(g, b.x, b.z);
    Object.assign(place, { x: b.x, y: b.y - sunk, z: b.z, yaw: b.yaw, scale: b.size });
    kind.put(w.body, place, seen, f.dt, f.time);
    prints(b, w, Math.hypot(b.x - f.seen.me.x, b.z - f.seen.me.z));
  };

  /** The squares within reach: one of them is looked over a little each frame, the nearest first; those left behind are let go. */
  const keep = (x: number, z: number): void => {
    const reach = P.near + P.ring[1];
    const [i0, i1, j0, j1] = [x - reach, x + reach, z - reach, z + reach].map((v) => Math.floor(v / P.every)) as [number, number, number, number];
    for (const key of squares.keys()) {
      const [i, j] = key.split(':').map(Number) as [number, number];
      if (i < i0 - 1 || i > i1 + 1 || j < j0 - 1 || j > j1 + 1) squares.delete(key);
    }
    let asked: [string, Extract<Square, { seeks: unknown }>] | null = null;
    let nearest = Infinity;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const key = `${i}:${j}`;
      if (!squares.has(key)) squares.set(key, { seeks: seekRound(doors!, i, j), i, j });
      const q = squares.get(key);
      if (!q || !('seeks' in q)) continue;
      const d = Math.hypot((i + 0.5) * P.every - x, (j + 0.5) * P.every - z);
      if (d < nearest) [asked, nearest] = [[key, q], d];
    }
    if (!asked) return;
    const r = asked[1].seeks.next();
    if (r.done) squares.set(asked[0], r.value ? { file: newFile(r.value, rng) } : null);
  };

  const files = (): File[] => [...squares.values()].flatMap((q) => (q && 'file' in q ? [q.file] : []));
  const empty = (): void => {
    squares.clear();
    for (const k of kinds?.all ?? []) {
      k.begin(none);
      k.finish();
    }
  };

  return {
    names: ['penguins', 'sledging', 'peering'],
    regions: [P.region],
    heard: ['penguin'],
    places(name) {
      const birds = files().flatMap((f) => f.birds.filter((b) => b.seen > 0.5));
      if (name === 'sledging') return birds.filter((b) => b.act === 'coast' || b.act === 'sled');
      if (name === 'peering') return birds.filter((b) => b.mode === 'comes');
      return files().flatMap((f) => (f.birds.some((b) => b.seen > 0.5) ? [f.birds[Math.floor(f.birds.length / 2)]!] : []));
    },
    call(name) {
      if (name !== 'sledging' || files().some((f) => f.birds.some((b) => b.act === 'coast' || b.act === 'sled'))) return;
      for (const f of files()) { // (a file brought to just before the first place on its round where it lies down)
        const down = f.round.lies.find((l) => l.down) ?? f.round.lies[0];
        if (!down || f.mode !== 'goes') continue;
        f.lead = down.from - 0.5;
        f.wait = 60;
        for (const b of f.birds) {
          b.s = f.lead - b.gap;
          [b.act, b.mode, b.to] = ['walk', 'file', null];
          const p = roundAt(f.round, b.s, b.aside, on);
          [b.x, b.z, b.yaw, b.off.x, b.off.z] = [p.x, p.z, p.yaw, 0, 0];
        }
      }
    },
    update(f, here) {
      if (!here || !lifeShown('penguin')) {
        if (squares.size) empty();
        return;
      }
      kinds ??= made();
      doors ??= shunnedDoors();
      keep(f.seen.me.x, f.seen.me.z);
      Object.assign(about, { me: f.seen.me, peace: f.seen.peace, gale: f.gale, blows: worldUniforms.uWind.value as number });
      for (const k of kinds.all) k.begin(f.eye as THREE.Vector3);
      for (const file of files()) {
        if (Math.hypot(file.round.at.x - f.eye.x, file.round.at.z - f.eye.z) > P.near + P.ring[1] + 20) continue;
        if (f.dt > 0) goes(file, f.dt, about, rng);
        for (const b of file.birds) {
          if (b.act === 'call' && f.dt > 0 && b.t <= f.dt) audio.beast('penguin', 'call', b, P.carries);
          draw(b, f);
        }
      }
      for (const k of kinds.all) k.finish();
    },
  };
}
