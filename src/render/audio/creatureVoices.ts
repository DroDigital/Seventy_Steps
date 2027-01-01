/**
 * What the creatures' throats and bodies give out (taken out of gameAudio.ts on 2026-12-25, when every standard creature was given
 * recordings of its own). A creature calls at random within its voice's interval while it is in the world and not lying hidden, and at
 * once when it turns on the investigator; it cries out as it is struck and as it dies, and now and then with the blow it strikes
 * (`efforts`), the breath a moment before the weight. Each body of a kind has a throat a little higher or lower than the next (`throat`).
 *
 * The nearest few bodies are heard besides (`bodies`): a breath, a slither, a hum, each a loop held at the creature and let go as it
 * falls, hides or is left behind, a little louder and quicker once it hunts. The silent ones of the tales have none.
 *
 * A creature's own recordings (data/creatureSets.ts) are fetched as the first of its kind comes about the investigator and let go when none
 * has been there for a while (`keep`): until they are there a shared one plays, or the voice's recipe. Read-only on the simulation.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { CREATURE_SETS, type CreatureSet, type CreatureSetId } from '../../data/creatureSets';
import { soundOf, type CreatureSound, type SoundPick } from '../../data/creatureSounds';
import { getEntity } from '../../data/registry';
import { creatureSet, fileOf, VOICE_ALERTS, VOICE_SAMPLES } from '../../data/samples';
import type { Sound } from '../../data/sounds';
import { AUDIO, CREATURE_VOICE as V } from '../../data/tuning';
import { voiceIdOf, VOICES, type Voice, type VoiceId } from '../../data/voices';
import { moveDef } from '../../systems/actions';
import { isAbsent, isConcealed, type Game } from '../../systems/components';
import { nextCall } from './cues';
import type { AudioEngine } from './engine';
import { reached, strikeFrame } from './foley';
import type { Sampler } from './sampler';
import { drawn, isOwn } from './soundPick';

/** One of a set's takes where `at` is; false when none has loaded: gameAudio's. */
type Recorded = (id: string, at: V3 | null, range: number, o?: { gain?: number; pitch?: number }) => boolean;
/** A recipe where `at` is: gameAudio's. */
type Recipe = (key: string, sound: Sound, o: { at: V3 | null; range: number; gain?: number; pitch?: number; vary?: number }) => boolean;
type Placed = (at: V3 | null, range: number) => { gain: number; pan: number; lowpass: number };

export interface VoiceParts {
  e: AudioEngine;
  g: Game;
  sampler: Sampler;
  place: Placed;
  recorded: Recorded;
  recipe: Recipe;
  busy: () => boolean; // the voices too taken for what a creature does under its breath
}

export interface CreatureVoices {
  /** A blow has landed on it: it cries out, if it has not just. */
  struck(id: Entity): void;
  /** A light it cannot bear has fallen on it (2026-12-28: systems/lightShy.ts): it cries out as if it were struck. */
  recoils(id: Entity): void;
  died(id: Entity): void;
  /** A small life's cry, or a thing's passing over: `who`'s own if it has one (data/creatureSets.ts), else the voice's. `going`: what it is heard to do as it makes off, if that is another sound. */
  cry(voice: VoiceId, at: V3, gain?: number, who?: string, going?: boolean): void;
  /** A beast's own recording where it is, carrying `range` metres; nothing where it has none, or none is there yet (the animals of the wonders: render/wonders). */
  beast(who: string, what: 'call' | 'go', at: V3, range: number, gain?: number): void;
  /** The small lives that are about, by whose voice each has (data/fauna.ts `says`): their recordings are fetched before one of them is heard. */
  about(who: Iterable<string>): void;
  /** Each frame the world goes on. */
  update(seconds: number): void;
  /** Each frame the world stands still: the bodies are not heard. */
  pause(seconds: number): void;
}

interface Voiced {
  id: VoiceId;
  voice: Voice;
  sound?: CreatureSound; // its own mix (data/creatureSounds.ts), if it has one
}

interface Caller {
  next: number; // seconds of its next call
  last: number; // seconds of its last
  engaged: boolean; // hunting the investigator at the last look
}

interface Held {
  src: AudioBufferSourceNode;
  dull: BiquadFilterNode;
  level: GainNode;
  pan: StereoPannerNode;
  ends: number | null; // the second it is let go of, once it is fading
}

const sets = CREATURE_SETS as Readonly<Record<string, Readonly<Record<string, CreatureSet>>>>;
const files = (id: CreatureSetId): string[] => creatureSet(id).files.map(fileOf);
/** Every file a creature needs: its own, and the body it shares with its kind. */
export function filesOf(who: string): string[] {
  const loop = soundOf(who)?.loop;
  return [...new Set([...Object.keys(sets[who] ?? {}).map((what) => `${who}.${what}` as CreatureSetId), ...(loop ? [loop] : [])].flatMap(files))];
}

/** How much higher or lower than its kind this one's throat is (a rate about 1): the same each time it is heard. */
export const throat = (id: Entity): number => 1 + V.throat * (2 * ((Math.imul(Number(id) + 1, 2654435761) >>> 8) / 2 ** 24) - 1);

export function createCreatureVoices({ e, g, sampler, place, recorded, recipe, busy }: VoiceParts): CreatureVoices {
  const voices = new Map<string, Voiced | null>(); // by roster id
  const voice = (rosterId: string): Voiced | null => {
    let v = voices.get(rosterId);
    if (v === undefined) {
      const def = getEntity(rosterId);
      const id = def ? voiceIdOf(def) : null;
      voices.set(rosterId, (v = id ? { id, voice: VOICES[id], sound: soundOf(rosterId) } : null));
    }
    return v;
  };
  const whereIs = (id: Entity): V3 | null => g.ecs.c.transform.get(id)?.pos ?? null;
  /** The playback rate of a shared recording in one of a creature's cries: drawn from its own range, else nearly 1. */
  const pitchOf = (v: Voiced): number => (v.sound ? v.sound.pitch[0] + (v.sound.pitch[1] - v.sound.pitch[0]) * Math.random() : 0.94 + 0.12 * Math.random());
  /** One of the sounds of `pick` from creature `id`: its own at their own pitch, a shared one at the creature's (or `deep`, for either). */
  const utter = (id: Entity, v: Voiced, pick: SoundPick, o: { gain?: number; deep?: number } = {}): boolean =>
    drawn(pick, Math.random).some((set) => recorded(set, whereIs(id), v.voice.range, { pitch: (o.deep ?? (isOwn(set) ? 1 : pitchOf(v))) * throat(id), gain: o.gain }));

  /** A creature's call where it stands: recorded if it can be, else its recipe. */
  const call = (id: Entity, v: Voiced, o: { alert?: boolean; deep?: number; gain?: number } = {}): boolean => {
    if (v.sound?.mute && !o.alert) return false;
    const pick: SoundPick | undefined = v.sound ? ((o.alert ? v.sound.alert : undefined) ?? v.sound.call ?? VOICE_SAMPLES[v.id]) : ((o.alert ? VOICE_ALERTS[v.id] : undefined) ?? VOICE_SAMPLES[v.id]);
    if (pick && utter(id, v, pick, o)) return true;
    return recipe(`voice:${v.id}`, v.voice.call, { at: whereIs(id), range: v.voice.range, gain: o.gain, pitch: o.deep ?? pitchOf(v), vary: 0.8 });
  };

  const callers = new Map<Entity, Caller>();
  function calls(seconds: number): void {
    const c = g.ecs.c;
    for (const [id, dread] of c.dread) {
      const v = voice(dread.id);
      if (!v) continue;
      let s = callers.get(id);
      if (!s) callers.set(id, (s = { next: nextCall(v.voice, seconds, Math.random), last: -Infinity, engaged: false }));
      if (isAbsent(g, id) || isConcealed(g, id)) {
        s.engaged = false;
        continue;
      }
      const engaged = hunting(id);
      const alert = engaged && !s.engaged && seconds - s.last >= AUDIO.callGap;
      s.engaged = engaged;
      if (!alert && seconds < s.next) continue;
      s.next = nextCall(v.voice, seconds, Math.random);
      if (call(id, v, { alert })) s.last = seconds;
    }
    for (const id of callers.keys()) if (!c.dread.has(id)) callers.delete(id);
  }
  function hunting(id: Entity): boolean {
    const br = g.ecs.c.brain.get(id);
    return br?.state === 'engage' && br.target === g.player.id;
  }

  const cried = new Map<Entity, number>(); // the frame each creature last cried out at a blow, given or taken
  const quietFor = (id: Entity): number => g.frame - (cried.get(id) ?? -1e9);

  const moving = new Map<Entity, { move: string; frame: number }>();
  /** The breath let out with a blow, a moment before it lands: now and then, never over a cry just given, and not where the blow has its own warning. */
  function efforts(): void {
    const { actor, dread } = g.ecs.c;
    for (const [id, a] of actor) {
      const was = moving.get(id);
      if (!a.move) {
        moving.delete(id);
        continue;
      }
      moving.set(id, { move: a.move, frame: a.frame });
      const v = voice(dread.get(id)?.id ?? '');
      const effort = v?.sound?.effort;
      const def = effort && moveDef(a);
      const strike = def && def.hit ? strikeFrame(def) : undefined;
      if (!v || !effort || strike === undefined || v.sound?.tells?.[a.move as keyof typeof v.sound.tells]) continue;
      const before = was && was.move === a.move && was.frame <= a.frame ? was.frame : null;
      if (!reached(Math.max(1, strike - V.effort.lead), a.frame, before) || isAbsent(g, id)) continue;
      if (quietFor(id) < V.effort.gap || Math.random() >= V.effort.chance || busy()) continue;
      if (utter(id, v, effort, { gain: V.effort.gain })) cried.set(id, g.frame);
    }
    for (const id of moving.keys()) if (!actor.has(id)) moving.delete(id);
  }

  const wanted = new Map<string, number>(); // the files fetched, and the second each was last wanted
  let looked = -Infinity;
  let clock = 0;
  const keep = (these: readonly string[]): void => {
    const fresh = these.filter((f) => !wanted.has(f));
    for (const f of these) wanted.set(f, clock);
    if (fresh.length) void sampler.load(fresh);
  };
  /** Every so often: the recordings of the kinds that are about are fetched, those of kinds long gone let go. */
  function stock(seconds: number): void {
    if (seconds - looked < V.look && seconds >= looked) return;
    looked = seconds;
    for (const who of new Set([...g.ecs.c.dread.values()].map((d) => d.id))) keep(filesOf(who));
    const old = [...wanted].filter(([, at]) => seconds - at > V.forget).map(([f]) => f);
    for (const f of old) wanted.delete(f);
    if (old.length) sampler.forget(old);
  }

  const held = new Map<Entity, Held>();
  const letGo = (h: Held, seconds: number): void => {
    if (h.ends !== null || !e.ctx) return;
    h.ends = seconds + V.loop.fade * 4;
    h.level.gain.setTargetAtTime(0, e.ctx.currentTime, V.loop.fade);
  };
  /** A body's loop begun, silent, at a place of its own in the round; null until its recording is there. */
  function begin(loop: CreatureSetId): Held | null {
    const [who, what] = loop.split('.');
    const turn = sets[who][what].loop;
    const buffer = sampler.buffer(files(loop)[0]);
    if (!e.ctx || !e.sfx || !buffer || !turn) return null;
    const src = e.ctx.createBufferSource();
    const [dull, level, pan] = [e.ctx.createBiquadFilter(), e.ctx.createGain(), e.ctx.createStereoPanner()];
    [src.buffer, src.loop, src.loopStart, src.loopEnd] = [buffer, true, turn[0], turn[1]];
    dull.type = 'lowpass';
    level.gain.value = 0;
    src.connect(dull).connect(level).connect(pan).connect(e.sfx);
    src.start(0, turn[0] + (turn[1] - turn[0]) * Math.random());
    return { src, dull, level, pan, ends: null };
  }
  /** The nearest bodies heard where they are. */
  function bodies(seconds: number): void {
    const { dread, body, transform } = g.ecs.c;
    const me = transform.get(g.player.id)?.pos;
    if (!e.ctx || !me) return;
    const near: { id: Entity; at: V3; loop: CreatureSetId; far: number; range: number }[] = [];
    for (const [id, d] of dread) {
      const loop = soundOf(d.id)?.loop;
      const at = loop && whereIs(id);
      if (!loop || !at || isAbsent(g, id) || isConcealed(g, id)) continue;
      const far = Math.hypot(at.x - me.x, at.y - me.y, at.z - me.z);
      const range = Math.min(V.loop.range[1], V.loop.range[0] + V.loop.wider * (body.get(id)?.radius ?? 0.5));
      if (far < range) near.push({ id, at, loop, far, range });
    }
    near.sort((a, b) => a.far - b.far);
    const kinds = new Map<string, number>();
    const heard = near.filter((n) => {
      const same = kinds.get(n.loop) ?? 0;
      kinds.set(n.loop, same + 1);
      return same < V.loop.alike;
    }).slice(0, V.loop.most);
    for (const n of heard) {
      let h = held.get(n.id);
      if (h && h.ends !== null) continue; // (it is fading: it is begun again once it has gone)
      if (!h) {
        const made = begin(n.loop);
        if (!made) continue;
        held.set(n.id, (h = made));
      }
      const { gain, pan, lowpass } = place(n.at, n.range);
      const roused = hunting(n.id);
      const now = e.ctx.currentTime;
      h.level.gain.setTargetAtTime(creatureSet(n.loop).gain * gain * (roused ? V.loop.roused.gain : 1), now, V.loop.follow);
      h.src.playbackRate.setTargetAtTime(throat(n.id) * (roused ? V.loop.roused.rate : 1), now, V.loop.follow * 4);
      h.dull.frequency.setTargetAtTime(Math.min(18000, lowpass), now, V.loop.follow);
      h.pan.pan.setTargetAtTime(pan, now, V.loop.follow);
      h.src.detune.value = e.detune;
    }
    const now = new Set(heard.map((n) => n.id));
    for (const [id, h] of held) if (!now.has(id)) letGo(h, seconds);
    sweep(seconds);
  }
  const sweep = (seconds: number): void => {
    for (const [id, h] of held) {
      if (h.ends === null || seconds < h.ends) continue;
      h.src.stop();
      h.pan.disconnect();
      held.delete(id);
    }
  };

  return {
    struck(id) {
      const v = voice(g.ecs.c.dread.get(id)?.id ?? '');
      const pick = v?.sound?.hurt;
      if (!v || !pick || quietFor(id) < V.hurt.gap || Math.random() >= V.hurt.chance) return;
      cried.set(id, g.frame);
      utter(id, v, pick, { gain: V.hurt.gain });
    },
    recoils(id) {
      const v = voice(g.ecs.c.dread.get(id)?.id ?? '');
      if (!v || quietFor(id) < V.hurt.gap) return;
      cried.set(id, g.frame);
      if (v.sound?.hurt && utter(id, v, v.sound.hurt, { gain: V.hurt.gain })) return;
      call(id, v, { alert: true, gain: V.hurt.gain });
    },
    died(id) {
      const v = voice(g.ecs.c.dread.get(id)?.id ?? '');
      if (!v) return;
      cried.delete(id);
      if (v.sound?.die && utter(id, v, v.sound.die, { gain: 0.95 })) return; // its own dying, if it has one (round 20)
      call(id, v, { deep: 0.78 + 0.1 * Math.random(), gain: 0.9 }); // else its call, deeper
    },
    cry(id, at, gain = 1, who, going = false) {
      const [v, shared, pitch] = [VOICES[id], VOICE_SAMPLES[id], 0.94 + 0.12 * Math.random()];
      const what = going && who && sets[who]?.go ? 'go' : 'call';
      const mine = who && sets[who]?.[what] ? (`${who}.${what}` as CreatureSetId) : undefined;
      if (mine) keep(files(mine)); // (one that cries before its own is there does so in the shared voice)
      if (mine && recorded(mine, at, v.range, { gain })) return;
      if (shared && recorded(shared, at, v.range, { pitch, gain })) return;
      recipe(`voice:${id}`, v.call, { at, range: v.range, gain, pitch, vary: 0.8 });
    },
    beast(who, what, at, range, gain = 1) {
      if (!sets[who]?.[what]) return;
      const mine = `${who}.${what}` as CreatureSetId;
      keep(files(mine));
      recorded(mine, at, range, { gain });
    },
    about(who) {
      for (const w of who) if (sets[w]) keep(filesOf(w));
    },
    update(seconds) {
      clock = seconds;
      stock(seconds);
      calls(seconds);
      efforts();
      bodies(seconds);
    },
    pause(seconds) {
      for (const h of held.values()) letGo(h, seconds);
      sweep(seconds);
    },
  };
}
