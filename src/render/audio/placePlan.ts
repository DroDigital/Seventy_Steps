/**
 * What is heard of a place from where the investigator stands (2026-12-28; docs/PLACE_SOUND.md). Pure: told where they are and how the
 * fight goes, it gives the held sounds to play, each with its level before the distance is reckoned (render/audio/loopVoices.ts does
 * that every frame, as the head turns).
 *
 * The air they stand in surrounds them: a zone's, a hall's, an open arena's by how far within its ring they are. The next room's air is
 * heard at its doorway, dull and from that side, and becomes the air about them as they step through; so is the land's at a dungeon's
 * way in, a dungeon's own from outside, and a horror's hall through the fog at its gate. A hall's second air rises with its horror's
 * phases. The things that sound are heard where they stand, the loudest few.
 */

import type { V3 } from '../../core/geom';
import { PLACE as P, type PlaceBed, type PlaceThing, type Range, type When } from '../../data/placeSound';
import { placeLoop } from '../../data/samples';
import { AUDIO } from '../../data/tuning';
import type { DoorLayout, RoomLayout } from '../../world/dungeonKit';
import type { DungeonSites, EntranceSite, Sited, StageSite } from './placeSites';

/** How it goes with a stage's horror. */
export interface StageState {
  dead: boolean;
  engaged: boolean;
  roused: number; // 0 in its first phase .. 1 in its last
}

/** A held sound to be playing now. */
export interface LoopWant {
  key: string;
  file: string; // under audio/
  turn: readonly [number, number] | null; // seconds between which it is held (null: the whole of it but its ends)
  level: number;
  lowpass: number; // Hz
  at: V3 | null; // null: about the listener
  range: number;
  site?: Sited; // the thing it is, for what stands between
  shut?: number; // how shut off it is, known without looking (a fog, an open doorway)
}

export interface PlaceView {
  me: V3;
  inside: { sites: DungeonSites; room: RoomLayout } | null;
  arenas: readonly StageSite[];
  entrances: readonly EntranceSite[];
  state(s: StageSite): StageState;
  fighting: boolean;
  land: readonly (readonly [file: string, gain: number])[]; // the realm's own air, heard at a dungeon's way in
  held: ReadonlySet<string>; // the keys playing now: a thing already heard is not dropped for one a hair louder
}

const OPEN = 18000;
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** The level of a thing `d` metres off that carries `range` (cues.ts `placeSound`). */
const lawOf = (d: number, range: number): number => {
  const k = 1 - Math.max(0, d - AUDIO.near) / Math.max(1e-6, range - AUDIO.near);
  return k > 0 ? k * k : 0;
};

/** Whether a thing sounds as its stage now is. */
export function sounding(when: When | undefined, s: StageState | null, part?: Range): boolean {
  if (part && s && (s.roused < part[0] || s.roused > part[1])) return false;
  if (!when || !s) return true;
  if (when === 'after') return s.dead;
  if (when === 'living') return !s.dead;
  return !s.dead && s.engaged === (when === 'fight');
}

/** Whether a thing is held (a loop), not one that takes its turn. */
export const held = (t: PlaceThing): boolean => !t.every && !t.beat;

/** How much of an open arena's air is heard `d` metres from its heart. */
export function ringShare(d: number, radius: number): number {
  const [from, to] = [radius * P.ring.inner, radius + P.ring.outer];
  return smooth(Math.min(1, Math.max(0, (to - d) / (to - from))));
}

const about = (key: string, bed: PlaceBed, level: number): LoopWant => {
  const l = placeLoop(bed.id);
  return { key, file: l.file, turn: l.loop, level: l.gain * (bed.gain ?? 1) * level * P.bed * P.still, lowpass: OPEN, at: null, range: 0 };
};

/** A stage's airs, at `share` of their level. */
function airOf(s: StageSite, st: StageState, share: number): LoopWant[] {
  const quiet = st.dead ? P.after : st.engaged ? P.fight.bed : 1;
  const out = [about(`bed:${s.id}`, s.sound.bed, quiet * share)];
  if (st.engaged && !st.dead && st.roused > 0) out.push(about(`roused:${s.id}`, s.sound.roused, P.fight.roused * Math.sqrt(st.roused) * share));
  return out;
}

const at = (d: DoorLayout): V3 => ({ x: d.x, y: d.level + 1.7, z: d.z });

/** The air beyond a doorway, heard at it. Its key says which air: the same doorway gives another from its other side. */
function through(door: DoorLayout, bed: PlaceBed, key: string, fog: boolean, level = 1): LoopWant {
  const how = fog ? P.fog : P.door;
  return { ...about(`${key}:${bed.id}`, bed, level * how.gain), at: at(door), range: how.range, lowpass: how.lowpass, shut: 0 };
}

/** The held sounds of the place, for `v`. */
export function planPlaces(v: PlaceView): LoopWant[] {
  const out: LoopWant[] = [];
  const things: { sited: Sited; state: StageState | null }[] = [];
  if (v.inside) {
    const { sites, room } = v.inside;
    const mine = sites.stageOf(room);
    const zone = sites.zoneOf(room);
    if (mine) out.push(...airOf(mine, v.state(mine), 1));
    else if (zone) out.push(about(`bed:${zone.key}`, zone.sound.bed, v.fighting ? P.fight.bed : 1));
    const leads = (d: DoorLayout): boolean => { // to another air than the one they stand in
      const next = d.a === room ? d.b : d.a;
      return !next || !!sites.stageOf(next) || !!mine || sites.zoneOf(next) !== zone;
    };
    const doors = sites.doorsOf(room).filter(leads).map((d) => ({ d, off: Math.hypot(d.x - v.me.x, d.z - v.me.z) })).filter((x) => x.off < P.door.range).sort((a, b) => a.off - b.off).slice(0, P.door.most);
    for (const { d } of doors) {
      const next = d.a === room ? d.b : d.a;
      const key = `door:${sites.layout.def.id}:${sites.layout.doors.indexOf(d)}`;
      if (!next) {
        v.land.forEach(([file, gain], i) => out.push({ key: `${key}:land:${i}`, file: `amb/${file.replace(/\.\w+$/, '')}`, turn: null, level: gain * P.door.gain * P.still, lowpass: P.door.lowpass, at: at(d), range: P.door.range, shut: 0 }));
        continue;
      }
      const hall = sites.stageOf(next);
      const other = sites.zoneOf(next);
      if (hall) {
        const st = v.state(hall);
        out.push(through(d, hall.sound.bed, key, !st.dead, st.dead ? P.after : 1));
      } else if (other) out.push(through(d, other.sound.bed, key, !!mine && !v.state(mine).dead));
    }
    const last = sites.stages.at(-1);
    for (const z of sites.zones) for (const sited of z.things) things.push({ sited, state: sited.thing.when && last ? v.state(last) : null });
    for (const s of sites.stages) {
      const state = v.state(s);
      for (const sited of s.things) things.push({ sited, state });
    }
  } else {
    for (const s of v.arenas) {
      const share = ringShare(Math.hypot(s.x - v.me.x, s.z - v.me.z), s.radius);
      if (share <= 0.01) continue;
      const state = v.state(s);
      out.push(...airOf(s, state, share));
      for (const sited of s.things) things.push({ sited, state });
    }
    for (const w of v.entrances) {
      if (Math.hypot(w.x - v.me.x, w.z - v.me.z) >= P.door.range) continue;
      const first = w.sites.zoneOf(w.sites.layout.rooms[0]!);
      if (first) out.push({ ...about('', first.sound.bed, P.door.gain), key: `door:${w.sites.layout.def.id}:out`, at: { x: w.x, y: w.y + 1.7, z: w.z }, range: P.door.range, lowpass: P.door.lowpass, shut: 0 });
    }
  }
  const loud = things
    .filter(({ sited, state }) => held(sited.thing) && sounding(sited.thing.when, state, sited.thing.part))
    .map(({ sited }) => {
      const l = placeLoop(sited.thing.id);
      const level = l.gain * (sited.thing.gain ?? 1) * P.thing * P.still * (v.fighting ? P.fight.thing : 1);
      const key = `thing:${sited.key}`;
      const off = lawOf(Math.hypot(sited.at.x - v.me.x, sited.at.y - v.me.y, sited.at.z - v.me.z), sited.thing.range);
      return { want: { key, file: l.file, turn: l.loop, level, lowpass: OPEN, at: sited.at, range: sited.thing.range, site: sited } satisfies LoopWant, heard: off * level * (v.held.has(key) ? 1.25 : 1) };
    })
    .filter((x) => x.heard > 0)
    .sort((a, b) => b.heard - a.heard);
  const like = new Map<string, number>(); // the same recording at a dozen fires is a wash: the two nearest of a kind stand for all
  for (const { want } of loud) {
    const n = like.get(want.file) ?? 0;
    if (n >= P.alike) continue;
    like.set(want.file, n + 1);
    out.push(want);
    if ([...like.values()].reduce((a, b) => a + b, 0) >= P.things) break;
  }
  return out;
}
