/**
 * The recorded effects that are held (2026-12-31; docs/SOUND.md "Every made sound recorded"): a flame, the air of a shut room, the wash along a
 * hull, a region's drone. Each is a loop of a dozen seconds or more, read by two heads that start anywhere in it and go at rates a little
 * apart, so they never fall into step and what is heard does not come round; two takes of it, where it is not in tune, one to a head. There is
 * something to connect at once, and the sound joins as it loads, gently. Nothing of it is made in code: until it has come it is not heard.
 * What nobody has held for a while is let go (a drone is some megabytes).
 */

import type { EffectId } from '../../data/effectSets';
import { EFFECT_SETS } from '../../data/effectSets';
import type { Effects } from './effects';

export interface HoldOptions {
  heads?: 1 | 2; // (one for what turns over at a rate of its own, an engine)
  tuned?: boolean; // both heads read one take, a few cents apart: two takes of a chord are two chords
  pan?: number; // how far the heads are panned apart, 0..1
  rate?: number;
}

export interface Held {
  readonly out: GainNode;
  /** The rate it is read at, and `cents` off that (the sanity FX's sag), followed over `tau` seconds. */
  bend(rate: number, cents?: number, tau?: number): void;
  /** Lets go of it `after` seconds from now. */
  stop(after?: number): void;
}

const APART = { matter: 24, tuned: 3 }; // cents between the two heads
const JOINS = 0.4; // seconds it takes to come in, once it has loaded
const KEPT = 45; // seconds it is kept decoded after the last of its holders has let go

const holders = new WeakMap<Effects, Map<EffectId, number>>();

/** Holds `id`: connect `out` where it is to be heard, at the level of what it stands for. */
export function hold(ctx: BaseAudioContext, effects: Pick<Effects, 'load' | 'takes' | 'forget'>, id: EffectId, o: HoldOptions = {}): Held {
  const out = ctx.createGain();
  out.gain.value = EFFECT_SETS[id].gain;
  let [rate, cents, over]: [number, number, boolean] = [o.rate ?? 1, 0, false];
  const heads: { src: AudioBufferSourceNode; off: number }[] = [];
  const count = holders.get(effects as Effects) ?? new Map<EffectId, number>();
  holders.set(effects as Effects, count);
  count.set(id, (count.get(id) ?? 0) + 1);

  const join = (): void => {
    const takes = effects.takes(id);
    if (over || heads.length || !takes.length) return;
    const now = ctx.currentTime;
    const n = o.heads ?? 2;
    const first = Math.floor(Math.random() * takes.length);
    const from = Math.random();
    for (let k = 0; k < n; k++) {
      const { buffer, turn } = takes[(first + (o.tuned ? 0 : k)) % takes.length]!;
      const [a, b] = turn ?? [0, buffer.duration];
      const src = ctx.createBufferSource();
      [src.buffer, src.loop, src.loopStart, src.loopEnd] = [buffer, true, a, b];
      const off = (k - (n - 1) / 2) * (o.tuned ? APART.tuned : APART.matter);
      src.playbackRate.value = rate;
      src.detune.value = cents + off;
      const level = ctx.createGain();
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(n > 1 ? Math.SQRT1_2 : 1, now + JOINS); // (two heads that have nothing to do with one another are as loud as one)
      let node: AudioNode = src.connect(level);
      if (o.pan && n > 1) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = k ? o.pan : -o.pan;
        node = node.connect(pan);
      }
      node.connect(out);
      src.start(now, a + ((from + k * (0.35 + 0.3 * Math.random())) % 1) * (b - a));
      heads.push({ src, off });
    }
  };
  join();
  if (!heads.length) void effects.load([id]).then(join);

  return {
    out,
    bend(r, c = 0, tau = 0.1) {
      const now = ctx.currentTime;
      for (const h of heads) {
        if (r !== rate) h.src.playbackRate.setTargetAtTime(r, now, tau);
        if (c !== cents) h.src.detune.setTargetAtTime(c + h.off, now, tau);
      }
      [rate, cents] = [r, c];
    },
    stop(after = 0) {
      if (over) return;
      over = true;
      for (const h of heads) h.src.stop(ctx.currentTime + after + 0.02);
      const gone = (): void => {
        const left = (count.get(id) ?? 1) - 1;
        count.set(id, left);
        out.disconnect();
        setTimeout(() => void (!count.get(id) && effects.forget([id])), KEPT * 1000);
      };
      if (after > 0) setTimeout(gone, (after + 0.1) * 1000);
      else gone();
    },
  };
}

const IDLE = 20; // seconds unheard before it is let go

/** Holds `id` into `into` for as long as it is wanted: `at` is asked each frame with whether it is heard now, and the rate it is read at. */
export function holdWhile(ctx: BaseAudioContext, effects: Pick<Effects, 'load' | 'takes' | 'forget'>, id: EffectId, into: AudioNode, o: HoldOptions = {}): (heard: boolean, rate?: number, cents?: number, tau?: number) => void {
  let held: Held | null = null;
  let since = 0;
  return (heard, rate = 1, cents = 0, tau = 0.1) => {
    if (heard) {
      since = ctx.currentTime;
      if (!held) (held = hold(ctx, effects, id, { ...o, rate })).out.connect(into);
    }
    if (!held) return;
    if (!heard && ctx.currentTime - since > IDLE) {
      held.stop();
      held = null;
      return;
    }
    held.bend(rate, cents, tau);
  };
}
