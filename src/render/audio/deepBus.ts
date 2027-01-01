/**
 * The way the world's sound goes under with the world (2026-12-30; docs/VEIL.md, "What is heard"). All that is of the world runs through `world`, whose top closes
 * and which sinks to nothing as a journey takes the world apart (`sink`), and comes back with the other place. What is of the journey itself, and what is heard in the head or on a
 * menu while there is no world, joins past that, at the effects' level (`node`).
 */

import { SUNK } from '../../data/journeySounds';
import type { AudioEngine } from './engine';

export interface DeepBus {
  /** The world's sound goes in here, and on to where it went. */
  readonly world: AudioNode;
  /** The journey's own. */
  readonly node: AudioNode;
  /** How far the world is under, 0..1. */
  readonly sunk: number;
  sink(k: number): void;
  level(v: number): void;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** The world's top (Hz) and its level, so far under. */
export const sunkTo = (k: number): { readonly hz: number; readonly gain: number } => ({ hz: SUNK.open * (SUNK.shut / SUNK.open) ** k, gain: 1 - smooth(SUNK.fades[0], SUNK.fades[1], k) });

export function createDeepBus(ctx: AudioContext, out: AudioNode, level: number): DeepBus {
  const top = ctx.createBiquadFilter();
  top.type = 'lowpass';
  top.frequency.value = SUNK.open;
  top.Q.value = 0.5;
  const under = ctx.createGain();
  top.connect(under).connect(out);
  const node = ctx.createGain();
  node.gain.value = level;
  node.connect(out);
  let sunk = 0;
  return {
    world: top,
    node,
    get sunk() {
      return sunk;
    },
    sink(to) {
      const k = Math.min(1, Math.max(0, to));
      if (k === sunk) return; // (told every frame)
      sunk = k;
      const { hz, gain } = sunkTo(k);
      top.frequency.setTargetAtTime(hz, ctx.currentTime, SUNK.tau);
      under.gain.setTargetAtTime(gain, ctx.currentTime, SUNK.tau);
    },
    level: (v) => void node.gain.setTargetAtTime(v, ctx.currentTime, 0.05),
  };
}

/** Where what is heard in the head, or on a menu, joins by now: over the water while the world is under it, else with the world's (undefined: where it always does). */
export const overWater = (e: AudioEngine): AudioNode | undefined => ((e.deep?.sunk ?? 0) > SUNK.over ? e.deep?.node : undefined);
