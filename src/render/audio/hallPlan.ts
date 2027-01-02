/**
 * Which voice a place answers with (2026-12-28; docs/PLACE_SOUND.md): the box a dungeon's room, a horror's hall or an open arena is to a
 * sound, its size from the layout and the roof over it, what its walls, floor and roof drink from what they are made of (the kit in
 * the dungeon's own skin), and what its tale has it do (data/hallVoices.ts). Pure. `createHallVoices` keeps them drawn, a slice a frame.
 */

import { DUNGEON_VOICES, HALL, HALL_VOICES, SOAK_OF, SOAKS, type HallVoice, type SoakId } from '../../data/hallVoices';
import { vaultNamed } from '../../data/hallVaults';
import { DUNGEON } from '../../data/tuning';
import { kitOfRoom, type DungeonLayout, type RoomLayout } from '../../world/dungeonKit';
import { drawHall, type HallSpec } from './hallImpulse';
import type { StageSite } from './placeSites';

export interface PlaceVoice {
  key: string; // two rooms alike to the ear have one key
  spec: HallSpec;
}

const quirksOf = (...from: (HallVoice | undefined)[]): HallSpec['quirks'] => {
  const q: { -readonly [K in keyof HallSpec['quirks']]: HallSpec['quirks'][K] } = {};
  for (const v of from) {
    if (!v) continue;
    if (v.taps) q.taps = v.taps;
    if (v.flutter) q.flutter = v.flutter;
    if (v.chirp) q.chirp = v.chirp;
    if (v.bloom !== undefined) q.bloom = v.bloom;
    if (v.ring) q.ring = v.ring;
  }
  return q;
};

/** The voice of a room of `d`; `boss`: whose hall it is, if one's. */
export function roomVoice(d: DungeonLayout, r: RoomLayout, boss: string | null): PlaceVoice {
  const kit = kitOfRoom(d, r);
  const id = d.def.id;
  const whole = DUNGEON_VOICES[id];
  const own = boss ? HALL_VOICES[boss] : undefined;
  const vault = vaultNamed(boss ? { boss: [boss] } : r.def);
  const open = kit.roof === 'open';
  const sunk = r.def.kind === 'pit' || r.def.kind === 'well' || r.def.kind === 'bridge';
  const [w, l] = [r.rect.x1 - r.rect.x0, r.rect.z1 - r.rect.z0];
  const across = r.def.kind === 'corridor' ? DUNGEON.lane : r.def.kind === 'stair' ? DUNGEON.stairLane : Math.min(w, l);
  const high = vault ? vault.spring + (vault.crown - vault.spring) * HALL.crown : (open ? HALL.ruined : DUNGEON.height) + Math.abs(r.rise) * 0.5 + (r.def.kind === 'pit' || r.def.kind === 'bridge' ? DUNGEON.chasm * 0.7 : 0);
  const walls: SoakId = own?.walls ?? whole?.walls ?? SOAK_OF[kit.wall];
  const floor: SoakId = own?.floor ?? (sunk && r.def.kind !== 'well' ? walls : SOAK_OF[kit.floor]);
  const roof: SoakId = own?.roof ?? (open ? 'sky' : kit.roof === 'beams' ? 'boards' : walls);
  const size = own?.size ?? ([across, Math.max(w, l), high] as const);
  const fill = own?.fill ?? whole?.fill ?? HALL.fill;
  const shaft: HallVoice | undefined = r.def.kind === 'well' ? { flutter: { ms: Math.round((2000 * DUNGEON.chasm) / 343), gain: 0.3, fall: 0.66, hz: 1400 } } : undefined; // (a well claps between its water and its mouth)
  const spec: HallSpec = { size, walls: SOAKS[walls], floor: SOAKS[floor], roof: SOAKS[roof], fill, quirks: quirksOf(boss ? undefined : whole, shaft, own) };
  return { key: boss ? `hall:${boss}` : `${id}:${walls}:${floor}:${roof}:${size.map((m) => m.toFixed(1)).join('x')}${shaft ? ':well' : ''}`, spec };
}

/** The voice of an open arena: its own walls about it, and the sky over it. */
export function ringVoice(s: StageSite, reach: number, tall: number): PlaceVoice {
  const own = HALL_VOICES[s.id];
  return {
    key: `ring:${s.id}`,
    spec: { size: own?.size ?? [reach * 2, reach * 2, tall], walls: SOAKS[own?.walls ?? 'stone'], floor: SOAKS[own?.floor ?? 'earth'], roof: SOAKS.sky, fill: own?.fill ?? 0.04, quirks: quirksOf(own) },
  };
}

export interface HallVoices {
  /** The impulse of `v` if it is drawn (it is asked for if not). */
  of(ctx: BaseAudioContext, v: PlaceVoice): AudioBuffer | null;
  /** Asked for ahead: drawn when nothing nearer is wanted. */
  ahead(v: PlaceVoice): void;
  /** Each frame: a slice or two of what is being drawn. */
  draw(ctx: BaseAudioContext, now: () => number): void;
}

export function createHallVoices(): HallVoices {
  const kept = new Map<string, AudioBuffer>(); // the least lately heard first
  let queue: PlaceVoice[] = [];
  let at: { key: string; gen: Generator<void, AudioBuffer> } | null = null;
  return {
    of(_ctx, v) {
      const had = kept.get(v.key);
      if (had) {
        kept.delete(v.key);
        kept.set(v.key, had);
        return had;
      }
      if (at?.key !== v.key && queue[0]?.key !== v.key) queue = [v, ...queue.filter((q) => q.key !== v.key)];
      return null;
    },
    ahead(v) {
      if (!kept.has(v.key) && at?.key !== v.key && !queue.some((q) => q.key === v.key)) queue.push(v);
    },
    draw(ctx, now) {
      if (!at) {
        const v = queue.shift();
        if (!v) return;
        at = { key: v.key, gen: drawHall(ctx, v.spec) };
      }
      const began = now();
      do {
        const r = at.gen.next();
        if (!r.done) continue;
        kept.set(at.key, r.value);
        while (kept.size > HALL.keep) kept.delete(kept.keys().next().value!);
        at = null;
      } while (at && now() - began < HALL.budget);
    },
  };
}
