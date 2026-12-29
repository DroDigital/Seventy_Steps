/**
 * The lantern's own voice (2026-12-28; docs/LANTERN.md, docs/SOUND.md): each oil as it catches, its burning at his hip for as long as it lasts
 * (a loop that follows the flame drawn, dulled under the shutter), the flutter as it fails and the sigh as the last of it goes; what Ibn Ghazi's light
 * lays bare, and the skin of a foe as petrol's sears it. What the mind does to the flame is heard beside it (mindEars.ts). The numbers are data/lanternSounds.ts. The loops are fetched as an
 * oil is first poured. Silent in a menu and a cutscene. Read-only on the simulation.
 */

import type { LanternOilId } from '../../data/lanternOils';
import { LANTERN_WORK } from '../../data/lanternOils';
import { BARED, LANTERN_VOICE as V, OIL_SOUNDS } from '../../data/lanternSounds';
import { SAMPLE_SETS } from '../../data/samples';
import { SIM } from '../../data/tuning';
import { lanternLit, lanternOf } from '../../systems/lanternLight';
import { LANTERN_NOW } from '../lantern';
import { lanternLifeGain } from '../lanternLife';
import type { AtmAudioContext, AtmAudioPart } from './atmosphereAudio';
import { flameTexture } from './hearthTexture';

interface Loop {
  oil: LanternOilId;
  src: AudioBufferSourceNode;
  dull: BiquadFilterNode;
  flick: GainNode;
  level: GainNode;
  ends: number | null; // the second it is let go of, once it is fading
}

export function createLanternVoice({ e, g, sampler, recipe, recorded }: Pick<AtmAudioContext, 'e' | 'g' | 'sampler' | 'recipe' | 'recorded'>): AtmAudioPart {
  const loops: Loop[] = []; // the one that burns, and any that is fading
  const asked = new Set<string>();
  const drawn = new Map<LanternOilId, AudioBuffer>();
  let [quiet, flutterAt, clock, searsAt] = [false, 0, 0, 0];

  /** Fetches an oil's burning, so that it is there as the oil catches. */
  function ready(oil: LanternOilId | null): void {
    const burns = oil && OIL_SOUNDS[oil].burns;
    if (!burns || !('loop' in burns) || asked.has(burns.loop)) return;
    asked.add(burns.loop);
    void sampler.load([burns.loop]);
  }

  function noiseOf(ctx: AudioContext, oil: LanternOilId): AudioBuffer | null {
    const { burns } = OIL_SOUNDS[oil];
    if (!burns) return null;
    if ('loop' in burns) return sampler.buffer(burns.loop);
    let buf = drawn.get(oil);
    if (!buf) {
      const { rate, seconds, level } = V.texture;
      buf = ctx.createBuffer(1, Math.round(rate * seconds), rate);
      buf.getChannelData(0).set(flameTexture(burns.drawn, rate, seconds, level));
      drawn.set(oil, buf);
    }
    return buf;
  }

  function begin(ctx: AudioContext, bed: AudioNode, oil: LanternOilId): Loop | null {
    const buffer = noiseOf(ctx, oil);
    if (!buffer) return null;
    const src = ctx.createBufferSource();
    [src.buffer, src.loop] = [buffer, true];
    const dull = ctx.createBiquadFilter();
    [dull.type, dull.frequency.value] = ['lowpass', V.open];
    const [flick, level, pan] = [ctx.createGain(), ctx.createGain(), ctx.createStereoPanner()];
    level.gain.value = 0;
    pan.pan.value = V.pan;
    src.connect(dull).connect(flick).connect(level).connect(pan).connect(bed);
    src.start(ctx.currentTime, Math.random() * buffer.duration);
    return { oil, src, dull, flick, level, ends: null };
  }

  /** The loop of the oil that burns at the level it has now; every other fades, and is let go once it has. */
  function burn(ctx: AudioContext, bed: AudioNode, seconds: number): void {
    const { oil, hooded } = lanternOf(g);
    const now = ctx.currentTime;
    let mine = loops.find((l) => l.oil === oil && l.ends === null);
    if (!mine && oil && !quiet) {
      const made = begin(ctx, bed, oil);
      if (made) loops.push((mine = made));
    }
    for (const l of loops) {
      if (l === mine || l.ends !== null) continue;
      l.level.gain.setTargetAtTime(0, now, V.ease);
      l.ends = seconds + V.fades;
    }
    for (let i = loops.length - 1; i >= 0; i--) {
      if (loops[i]!.ends === null || seconds < loops[i]!.ends!) continue;
      loops[i]!.src.stop();
      loops.splice(i, 1);
    }
    if (!mine || !oil) return;
    const gain = OIL_SOUNDS[oil].burns!.gain * (hooded ? V.hooded.level : 1);
    mine.level.gain.setTargetAtTime(quiet ? 0 : gain, now, V.ease);
    mine.flick.gain.setTargetAtTime(lanternLifeGain(g) * (V.flick[0] + V.flick[1] * Math.min(1.4, LANTERN_NOW.light)), now, V.quick);
    mine.dull.frequency.setTargetAtTime(hooded ? V.hooded.cutoff : V.open, now, 0.08);
    mine.src.detune.value = e.detune;
  }

  /** Its last seconds: the flame shakes, more and more often. */
  function fail(seconds: number): void {
    const l = lanternOf(g);
    const spent = 1 - l.left / (LANTERN_WORK.wanes * SIM.hz);
    if (l.oil === null || spent <= 0 || quiet || !lanternLit(g)) return void (flutterAt = seconds);
    if (seconds < flutterAt) return;
    const [{ every, gain }, k] = [V.fails, Math.min(1, spent)];
    flutterAt = seconds + (every[0] + (every[1] - every[0]) * k) * (0.7 + 0.6 * Math.random());
    sampler.play(SAMPLE_SETS.lanternFlutter, { gain: gain[0] + (gain[1] - gain[0]) * k, pan: V.pan });
  }

  g.events.on('LanternFed', ({ oil }) => {
    if (quiet) return;
    const { set, gain, pitch } = oil ? OIL_SOUNDS[oil].catches : { set: 'lanternSigh' as const, gain: 1, pitch: 1 };
    sampler.play(SAMPLE_SETS[set], { gain, pitch, pan: V.pan });
  });
  g.events.on('Bared', ({ entity }) => {
    const at = g.ecs.c.transform.get(entity)?.pos;
    if (at && !quiet) recipe('lantern:bared', BARED, { at: { ...at }, gain: V.bared.gain, range: V.bared.range });
  });
  g.events.on('Hit', ({ target, light, damage }) => {
    const at = light && damage > 0 && !quiet && clock >= searsAt ? g.ecs.c.transform.get(target)?.pos : undefined;
    if (at && recorded('lanternSear', { ...at }, V.sears.range, { gain: V.sears.gain })) searsAt = clock + V.sears.every[0] + (V.sears.every[1] - V.sears.every[0]) * Math.random();
  });

  return {
    update(_fx, seconds, _camera, paused) {
      [quiet, clock] = [paused || g.cutscene, seconds];
      const l = lanternOf(g);
      ready(l.oil);
      if (g.ecs.c.actor.get(g.player.id)?.move === 'pour') ready(l.pouring);
      fail(seconds);
      if (e.ctx && e.bed) burn(e.ctx, e.bed, seconds);
    },
  };
}
