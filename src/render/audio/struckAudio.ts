/**
 * The blows that land on the investigator, heard from inside (2026-12-28; docs/IMPACT.md §4, §6). The fight says that he was struck; where on
 * him it was is found by the picture a moment later (render/struckHim.ts), so a blow waits for it a few hundredths of a second: found, it
 * is his cloth, his ribs, his breath (data/struckSounds.ts), and a head struck rings and dulls the world; not found, it is what was heard
 * before (`before`). He does not cry over his own last cry. Read-only on the simulation.
 */

import type { V3 } from '../../core/geom';
import { STRUCK_EDGE, STRUCK_GUARDED, STRUCK_MIX as MIX, STRUCK_SOUNDS, type StruckSound } from '../../data/struckSounds';
import { as } from '../../data/effectTag';
import { tone, type Sound } from '../../data/sounds';
import type { Game, GameEvents, HitOutcome } from '../../systems/components';
import { struckHimReader, type StruckHim } from '../struckHim';
import type { BlowLayer } from './blows';
import type { ImpactEar } from './impactEar';

export interface StruckAudio {
  /** A blow has landed on him: true when it is heard here (now, or once its place is found). */
  hit(e: GameEvents['Hit']): boolean;
  update(seconds: number): void;
}

const LANDED: readonly HitOutcome[] = ['hit', 'stagger', 'interrupted', 'guardBreak', 'riposte', 'kill'];
const between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * Math.min(1, Math.max(0, k));

/** What a blow on him sounds like: what it knocks and what it draws from him (`voice`), apart, for his voice may be busy. */
export function struckLayers(s: Pick<StruckHim, 'zone' | 'weight' | 'edged' | 'guarded'>): { knock: BlowLayer[]; voice: BlowLayer[] } {
  const of: readonly StruckSound[] = s.guarded ? STRUCK_GUARDED : [...STRUCK_SOUNDS[s.zone], ...(s.edged ? [STRUCK_EDGE] : [])];
  const layer = (x: StruckSound): BlowLayer => ({ set: x.set, gain: between(x.gain, s.weight), pitch: (x.pitch ?? 1) * (1.03 - 0.07 * s.weight), delay: (x.delay ?? 0) + (x.late ?? 0) * s.weight, carry: 'body' });
  const kept = of.filter((x) => between(x.gain, s.weight) > 0.05);
  return { knock: kept.filter((x) => !x.voice).map(layer), voice: kept.filter((x) => x.voice).map((x) => ({ ...layer(x), pitch: x.pitch ?? 1 })) };
}

/** The ring a blow to the head leaves: two thin notes that beat against one another, there at once and long in going; none for a light one. */
export function ringOf(weight: number): Sound | null {
  const r = MIX.ring;
  if (weight < r.from) return null;
  const k = (weight - r.from) / (1 - r.from);
  const [gain, dur] = [between(r.gain, k), between(r.seconds, k)];
  return as([tone('sine', r.hz, dur, gain * 0.65, { attack: 0.05 }), tone('sine', r.hz + r.beat, dur, gain * 0.35, { attack: 0.05 })], 'him/ring', { gain: gain / 0.02, pitch: 1.08 - 0.12 * k });
}

export function createStruckAudio(d: { g: Game; ear: ImpactEar; right: Readonly<V3>; daze: (amount: number) => void; ring: (sound: Sound) => void; before: (e: GameEvents['Hit']) => void; /** The blow that kills him has been heard: his body goes down. */ fell: () => void }): StruckAudio {
  const { g, ear, right, daze, ring, before, fell } = d;
  const fresh = struckHimReader();
  let waiting: { e: GameEvents['Hit']; since: number | null; placed: boolean }[] = []; // (`placed`: where on him it was will be found; it is not for a guard broken, nor for the blow of what is not there: struckRead.ts)
  let spokeAt = -1e9;

  function heard(s: StruckHim, seconds: number): void {
    const { knock, voice } = struckLayers(s);
    const pan = -(s.dir.x * right.x + s.dir.z * right.z) * MIX.side; // (from where it came)
    ear.lay(knock, null, { pan });
    if (voice.length && seconds - spokeAt >= MIX.voice) {
      spokeAt = seconds;
      ear.lay(voice, null, { pan: pan * 0.3 });
    }
    if (s.zone !== 'head' || s.guarded) return;
    daze(between(MIX.daze, s.weight));
    const thin = ringOf(s.weight);
    if (thin) ring(thin);
  }

  return {
    hit(e) {
      if (e.lingering || e.target !== g.player.id || !LANDED.includes(e.outcome) || !ear.ready('himCloth')) return false;
      waiting.push({ e, since: null, placed: e.outcome !== 'guardBreak' && !g.ecs.c.phantom.has(e.attacker) });
      return true;
    },
    update(seconds) {
      for (const s of fresh(seconds)) {
        const k = s.guarded ? -1 : waiting.findIndex((w) => w.placed); // (the feed keeps the fight's order; one taken on his guard was not waited for)
        const its = k < 0 ? undefined : waiting.splice(k, 1)[0];
        heard(s, seconds);
        if (its?.e.outcome === 'kill') fell();
      }
      if (!waiting.length) return;
      for (const w of waiting) w.since ??= seconds;
      const late = waiting.filter((w) => seconds - w.since! >= MIX.wait);
      if (!late.length) return;
      waiting = waiting.filter((w) => !late.includes(w));
      for (const w of late) before(w.e);
    },
  };
}
