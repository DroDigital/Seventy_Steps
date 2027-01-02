/**
 * The Sleeper's breath, heard (round 80, atmosphere): beneath everything, near a colossus that has not yet woken, the dream breathes: a
 * vast low breath, recorded (held.ts: public/audio/made/bed/sleeper), that swells and opens as it is drawn in and closes as it goes; the larger the sleeper the slower and the lower it is, the nearer the ring the louder
 * (to -19 dBFS at the most, on the effects bus: not the bed, which the hush that this same nearness brings would take away). Made when it
 * is first wanted and let go after a while without a sleeper. The picture's half is render/sleeperBreath.ts; the waveform they keep to is
 * render/sleepers.ts. The numbers are data/sleeperBreath.ts. Read-only on the simulation, writes only the sound.
 */

import { BREATH } from '../../data/sleeperBreath';
import { breathAt, breathPeriod, drawing, type Sleeper } from '../sleepers';
import { effectsOf } from './effects';
import type { AudioEngine } from './engine';
import { hold, type Held } from './held';

export interface BreathTargets {
  /** The whole bed's level (a share of full scale on the effects bus): reach x breath x peak. */
  master: number;
  /** How far its top is open: wholly as the breath is drawn in, a third as it lets go. */
  rush: number;
  /** The rate it is read at: the lower the taller the sleeper. */
  rate: number;
}

/** What the bed asks for at `seconds`, for a sleeper with `reach` of the world (0..1) and `height` metres tall: pure. */
export function breathTargets(seconds: number, reach: number, height: number): BreathTargets {
  const period = breathPeriod(height);
  const drop = 1 - BREATH.bed.drop * Math.min(1, Math.max(0, (height - BREATH.minHeight) / (BREATH.bed.span - BREATH.minHeight)));
  return { master: BREATH.bed.peak * reach * breathAt(seconds, period), rush: drawing(seconds, period) ? 1 : 0.33, rate: drop };
}

export interface BreathBed {
  /** Each frame: the sleeper that has the world (null: none), and whether to be silent (a menu, a cutscene). */
  update(seconds: number, sleeper: Sleeper | null, quiet: boolean): void;
}

interface Graph {
  master: GainNode;
  draw: BiquadFilterNode; // opens as the breath is drawn in, closes as it goes
  held: Held;
}

export function createBreathBed(e: AudioEngine): BreathBed {
  let [graph, idle, last, height, reach, set]: [Graph | null, number, number, number, number, number] = [null, 0, -1, 12, 0, -1];
  let held = false; // whether the last look was quiet: a change of it is not throttled (a pause stops the clock, and the silence would never be asked)
  const B = BREATH.bed;
  const build = (ctx: AudioContext, bus: AudioNode): Graph => {
    const [master, draw] = [ctx.createGain(), ctx.createBiquadFilter()];
    master.gain.value = 0;
    draw.type = 'lowpass';
    draw.frequency.value = B.open[0];
    draw.Q.value = 0.5;
    const held = hold(ctx, effectsOf(e), 'bed/sleeper', { tuned: true });
    held.out.connect(draw).connect(master).connect(bus);
    return { master, draw, held };
  };
  const dispose = (): void => {
    if (!graph) return;
    graph.held.stop();
    graph.master.disconnect();
    graph = null;
  };
  return {
    update(seconds, sleeper, quiet) {
      const [ctx, bus] = [e.ctx, e.sfx];
      if (!ctx || !bus) return;
      const dt = last < 0 ? 0 : Math.min(0.2, Math.max(0, seconds - last));
      last = seconds;
      if (sleeper) [height, reach] = [sleeper.height, sleeper.k];
      else reach = Math.max(0, reach - dt / BREATH.ease.down);
      const t = breathTargets(seconds, quiet ? 0 : reach, height);
      if (t.master < 1e-4 && !graph) return;
      idle = t.master < 1e-4 ? idle + dt : 0;
      if (idle > 20) return dispose(); // long without one: the graph is let go
      graph ??= build(ctx, bus);
      const flip = quiet !== held;
      held = quiet;
      if (!flip && seconds - set < 0.12 && seconds >= set) return; // (the levels glide: asked a few times a second)
      set = seconds;
      const now = ctx.currentTime;
      graph.master.gain.setTargetAtTime(t.master, now, B.glide);
      graph.draw.frequency.setTargetAtTime(B.open[0] + (B.open[1] - B.open[0]) * t.rush, now, B.glide);
      graph.held.bend(t.rate, e.detune, 0.5);
    },
  };
}
