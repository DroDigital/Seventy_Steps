/**
 * What goes by unseen (2026-12-28; docs/PLACE_SOUND.md): a tread crossing the floor above in Whateley's farmhouse, rats keeping pace in the
 * wall, something swimming past beyond the drowned city's vault. Seldom, never in a fight, never two together, and never in a hall whose
 * horror waits. A tread is so many takes set down one after another along the way; anything else is one recording carried along it, its
 * level and its side following where it has come to. `pathOf` is pure.
 */

import type { V3 } from '../../core/geom';
import { PLACE, type HauntWay, type PlaceHaunt, type Range } from '../../data/placeSound';
import { fileOf, setOf } from '../../data/samples';
import type { RoomLayout } from '../../world/dungeonKit';
import type { AtmAudioContext } from './atmosphereAudio';
import { dullness, placeSound } from './cues';
import type { ZoneSite } from './placeSites';

const H = PLACE.haunt;
const between = ([lo, hi]: Range): number => lo + (hi - lo) * Math.random();

/** Where a haunt of `way` is at `k` (0..1) of its going, about `me` in a room of `half` metres to its walls; `turn` which way it goes (radians). */
export function pathOf(way: HauntWay, k: number, me: V3, turn: number, half = 8): V3 {
  const [cx, cz] = [Math.cos(turn), Math.sin(turn)];
  const along = (2 * k - 1) * (way === 'past' ? H.far : Math.min(14, half + 5));
  if (way === 'over') return { x: me.x + cx * along - cz * 1.5, y: me.y + H.over + 1.6, z: me.z + cz * along + cx * 1.5 };
  if (way === 'wall') return { x: me.x + cx * along * 0.7 - cz * Math.min(half, 6), y: me.y + 0.5, z: me.z + cz * along * 0.7 + cx * Math.min(half, 6) };
  if (way === 'past') return { x: me.x + cx * along - cz * H.far * 0.55, y: me.y + 2, z: me.z + cz * along + cx * H.far * 0.55 };
  if (way === 'up') return { x: me.x + cx * 2, y: me.y - 16 * (1 - k) - 1, z: me.z + cz * 2 };
  const a = turn + k * Math.PI * 1.4;
  return { x: me.x + Math.cos(a) * H.round, y: me.y + 1.2, z: me.z + Math.sin(a) * H.round };
}

interface Carried {
  haunt: PlaceHaunt;
  from: V3; // where the investigator stood as it began: what goes by does not follow
  turn: number;
  half: number;
  began: number;
  lasts: number;
  steps: number[]; // seconds after it began at which each step falls, still to come
  gain?: GainNode;
  pan?: StereoPannerNode;
  dull?: BiquadFilterNode;
}

export interface Haunts {
  /** Where the investigator is, and whether the dungeon's horror is dead. */
  at(zone: ZoneSite | null, room: RoomLayout | null, fighting: boolean, dead: boolean, seconds: number): void;
  update(seconds: number, me: V3): void;
}

export function createHaunts(ctx: AtmAudioContext): Haunts {
  const { e, sampler } = ctx;
  let zone: ZoneSite | null = null;
  let half = 8;
  let due: { haunt: PlaceHaunt; next: number }[] = [];
  let going: Carried | null = null;
  let last = -Infinity;
  let calm = true;
  let slain = false;

  function begin(haunt: PlaceHaunt, seconds: number, me: V3): boolean {
    const set = setOf(haunt.id);
    const c: Carried = { haunt, from: { ...me }, turn: Math.random() * Math.PI * 2, half, began: seconds, lasts: 0, steps: [] };
    if (haunt.steps) {
      const n = Math.round(between(haunt.steps.n));
      const gap = between(haunt.steps.gap);
      for (let i = 0; i < n; i++) c.steps.push(Math.max(0, i + 0.24 * (Math.random() - 0.5)) * gap);
      c.lasts = n * gap;
      going = c;
      return true;
    }
    const { ctx: audio } = e;
    const out = e.placed ?? e.bed;
    const loaded = set.files.map((f) => sampler.buffer(fileOf(f))).filter((b): b is AudioBuffer => !!b);
    const buf = loaded[Math.floor(Math.random() * loaded.length)];
    if (!audio || !out || !buf) return false;
    const src = audio.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.94 + 0.12 * Math.random();
    c.lasts = buf.duration / src.playbackRate.value;
    [c.gain, c.pan, c.dull] = [audio.createGain(), audio.createStereoPanner(), audio.createBiquadFilter()];
    c.dull.type = 'lowpass';
    c.gain.gain.value = 0;
    src.connect(c.dull).connect(c.gain).connect(c.pan).connect(out);
    src.onended = () => c.pan!.disconnect();
    src.start();
    going = c;
    return true;
  }

  return {
    at(z, room, fighting, dead, seconds) {
      calm = !fighting;
      slain = dead;
      half = room?.def.kind === 'corridor' ? 2.5 : room?.half ?? 8;
      if (z?.key === zone?.key) return;
      zone = z;
      due = (z?.sound.haunts ?? []).map((haunt) => ({ haunt, next: seconds + between(H.first) }));
    },
    update(seconds, me) {
      if (going) {
        const c = going;
        const k = (seconds - c.began) / Math.max(0.1, c.lasts);
        const audio = e.ctx;
        if (!calm) c.steps = []; // (a fight begins: whatever walks above stands still)
        while (c.steps.length && seconds - c.began >= c.steps[0]!) {
          const at = pathOf(c.haunt.way, c.steps.shift()! / Math.max(0.1, c.lasts), c.from, c.turn, c.half);
          ctx.recorded(c.haunt.id, at, H.far * 1.6, { gain: (c.haunt.gain ?? 1) * H.gain * PLACE.still, lowpass: c.haunt.lowpass, bus: e.placed ?? undefined });
        }
        if (c.gain && audio) {
          const p = placeSound(ctx.listener, ctx.right, pathOf(c.haunt.way, Math.min(1, k), c.from, c.turn, c.half), H.far * 1.6);
          const edge = Math.min(1, k / 0.12, (1 - k) / 0.12); // it comes out of nothing, and goes into it
          const now = audio.currentTime;
          c.gain.gain.setTargetAtTime(Math.max(0, edge) * p.gain * (c.haunt.gain ?? 1) * setOf(c.haunt.id).gain * H.gain * PLACE.still * (calm ? 1 : 0.2), now, 0.08);
          c.pan!.pan.setTargetAtTime(p.pan, now, 0.08);
          c.dull!.frequency.setTargetAtTime(Math.min(c.haunt.lowpass ?? 18000, dullness(p.gain)), now, 0.1);
        }
        if (k >= 1 || seconds < c.began) {
          going = null;
          last = seconds;
        }
        return;
      }
      for (const d of due) {
        if (seconds < d.next) continue;
        const now = !d.haunt.when || (d.haunt.when === 'after') === slain;
        if (!calm || !now || seconds - last < H.gap || !begin(d.haunt, seconds, me)) {
          d.next = seconds + 8 + 12 * Math.random();
          continue;
        }
        d.next = seconds + between(d.haunt.every);
        return;
      }
    },
  };
}
