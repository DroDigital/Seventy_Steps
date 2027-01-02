/**
 * A landed blow, put together from what it was (2026-12-28; docs/IMPACT.md §6): the arm's crack, the weight behind it, and what it did to
 * the matter it met, by how hard, on which part and by how it ended (data/blowSounds.ts). What several struck in one swing keep of it, what
 * is left of it far off, and how no two are alike. Pure: blowAudio.ts plays them.
 */

import { ARM_VOICE, BLOW_MIX as MIX, GUARD_MIX, MATTER_VOICE, TURNS, type Striker } from '../../data/blowSounds';
import type { Matter } from '../../data/impact';
import { AIR, CARRY, STRAY, type Carry } from '../../data/impactMix';
import type { SampleSetId } from '../../data/samples';
import type { HitOutcome } from '../../systems/components';
import { blowWeight, impactLayers, type Landed } from './impact';

/** Which part of a body was struck, by how high the blow landed on it. */
export type Part = 'head' | 'trunk' | 'limb';

export interface Blow extends Landed {
  striker: Striker;
  matter: Matter;
  part: Part;
  silver?: boolean; // a silver round, in what silver hurts
}

export interface BlowLayer {
  set: SampleSetId;
  gain: number;
  pitch: number;
  delay: number; // seconds after the blow
  carry: Carry;
  whole?: true; // it tells something (a critical strike, silver): it is as loud whichever way the blow falls (TURNS), and on every one of those struck in one swing
}

/** The outcomes that open or bruise a body. */
export const STRUCK: readonly HitOutcome[] = ['hit', 'stagger', 'interrupted', 'riposte', 'kill'];
const SOFT: readonly Matter[] = ['flesh', 'hide', 'wet'];

/** The part a blow at `height` metres up a body `tall` metres high found. */
export function partAt(height: number, tall: number): Part {
  const share = height / Math.max(0.1, tall);
  if (share > 0.82) return 'head';
  return share < 0.42 ? 'limb' : 'trunk';
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** The rate of a body `radius` metres broad: the broader the lower. */
export const depthOf = (radius: number): number => clamp(MIX.pitch.small - MIX.pitch.metre * radius, MIX.pitch.least, MIX.pitch.most);

/** The layers of a blow that landed, whole, as it is heard close to; none for one that met no body. */
export function blowLayers(b: Blow): BlowLayer[] {
  if (!STRUCK.includes(b.outcome)) return [];
  const [arm, met] = [ARM_VOICE[b.striker], MATTER_VOICE[b.matter]];
  const w = blowWeight(b);
  const k = MIX.base + MIX.weight * w;
  const low = depthOf(b.size);
  const limb = b.part === 'limb';
  const pitch = low * (limb ? MIX.limb.pitch : 1);
  const crisp = 1 + (pitch - 1) * 0.35; // (the crack is the arm's more than the body's)
  const out: BlowLayer[] = [];
  const lay = (set: SampleSetId, gain: number, at: number, delay: number, carry: Carry, whole?: true): void => {
    if (gain > 0.03) out.push({ set, gain: Math.min(MIX.most, gain), pitch: clamp(at, 0.55, 1.45), delay, carry, ...(whole && { whole }) });
  };
  lay(arm.strike, k * arm.level * met.strike, crisp, 0, 'crack');
  lay('blowBody', k * arm.body * met.body * (limb ? MIX.limb.body : 1) * (b.great ? 1.12 : 1), pitch * met.deep, 0, 'body');
  lay(met.opens, k * arm.level * arm.opens * met.lead, pitch, MIX.matter, 'matter');
  lay(met.crushes, k * arm.level * met.lead * Math.max(arm.crushes, b.heavy && arm.opens > 0 ? MIX.second : 0), pitch, MIX.matter, 'matter');
  if (b.part === 'head' && SOFT.includes(b.matter)) lay(arm.opens > arm.crushes ? 'boneCut' : 'boneCrush', k * MIX.head, pitch, MIX.matter * 2, 'matter');
  if (b.outcome === 'riposte') lay(arm.opens > arm.crushes || arm.crushes === 0 ? met.opens : met.crushes, MIX.deep.gain * met.lead, pitch * 0.86, MIX.deep.delay, 'matter');
  if (b.outcome === 'kill' || b.outcome === 'riposte') lay(met.last, MIX.last.gain * (b.outcome === 'kill' ? 1 : MIX.deep.last), pitch, MIX.last.delay, 'matter');
  if (b.keen) {
    lay('chop', MIX.keen.bite, crisp * MIX.keen.high, 0, 'crack', true);
    lay(met.also[0], MIX.keen.hard * met.lead, pitch, MIX.keen.delay, 'matter', true);
  }
  if (b.silver) lay('silverSear', MIX.sear.gain, 1, MIX.sear.delay, 'matter', true);
  const old = impactLayers({ ...b, keen: false, outcome: b.outcome === 'interrupted' ? 'hit' : b.outcome }); // (its critical sign has been laid already)
  for (const l of old) if (met.under.includes(l.set)) lay(l.set, l.gain * (l.set === 'boom' ? 1 : MIX.under), l.pitch, l.delay, l.set === 'boom' ? 'body' : 'matter');
  return out;
}

/** The next of the ways a blow can fall (data/blowSounds.ts TURNS): never one of `last`, the last two taken. */
export function nextTurn(last: readonly number[], rand: () => number): number {
  const free = TURNS.map((_, i) => i).filter((i) => !last.includes(i));
  return free[Math.min(free.length - 1, Math.floor(rand() * free.length))]!;
}

/** A blow's layers as this one falls: `turn` says which of them leads, and what else of the matter is heard. The last blow's own sound is whole at every turn. */
export function turned(layers: readonly BlowLayer[], matter: Matter, turn: number): BlowLayer[] {
  const t = TURNS[turn]!;
  const met = MATTER_VOICE[matter];
  const lead = layers.find((l) => l.carry === 'matter' && !l.whole);
  const out = layers.map((l) => (l.whole || l.set === met.last ? l : { ...l, gain: Math.min(MIX.most, l.gain * t[l.carry]), pitch: clamp(l.pitch * t.pitch, 0.55, 1.45) }));
  if (lead) out.push({ set: met.also[t.also], gain: lead.gain * t.share, pitch: clamp(lead.pitch * t.pitch, 0.55, 1.45), delay: lead.delay, carry: 'matter' });
  return out;
}

/** What the `nth` body struck in one swing (0: the first) keeps of its layers: the first all of them, the second no weight of its own, the rest what is done to them; a last blow is heard on every one. */
export function crowded(layers: readonly BlowLayer[], nth: number, last?: SampleSetId): BlowLayer[] {
  if (nth <= 0) return [...layers];
  const share = MIX.crowd[Math.min(nth, MIX.crowd.length - 1)]!;
  const crack = layers.find((l) => l.carry === 'crack' && !l.whole);
  const matter = layers.find((l) => l.carry === 'matter' && l.set !== last && !l.whole);
  const end = layers.find((l) => l.set === last);
  const kept = [nth === 1 ? crack : undefined, matter, ...layers.filter((l) => l.whole), end].filter((l) => l !== undefined);
  return kept.map((l) => ({ ...l, gain: l.gain * share, delay: l.delay + nth * MIX.apart }));
}

/** How much of a sound that carries so far is left at `metres`. */
export function carried(carry: Carry, metres: number): number {
  const [whole, gone] = CARRY[carry];
  const k = clamp(1 - (metres - whole) / (gone - whole), 0, 1);
  return k * k;
}

/** The low-pass of `metres` of air. */
export const airAt = (metres: number): number => clamp(AIR.top * 2 ** (-Math.max(0, metres - AIR.from) / AIR.octave), AIR.least, AIR.top);

/** The layers as they are heard `metres` off: the crack goes first, then what it did, and the weight of it is the last to be lost. */
export const heardAt = (layers: readonly BlowLayer[], metres: number): BlowLayer[] => layers.map((l) => ({ ...l, gain: l.gain * carried(l.carry, metres) })).filter((l) => l.gain > 0.02);

/** The layers a little otherwise each time: the lean of the whole from crack to body or back, and each one's level, rate and (but the first's) instant. */
export function strayed(layers: readonly BlowLayer[], rand: () => number): BlowLayer[] {
  const lean = layers.length > 1 ? STRAY.lean * (2 * rand() - 1) : 0;
  const share: Readonly<Record<Carry, number>> = { crack: -lean, matter: lean / 2, body: lean };
  return layers.map((l, i) => ({
    ...l,
    gain: l.gain * 10 ** ((STRAY.db * (2 * rand() - 1) + share[l.carry]) / 20),
    pitch: l.pitch * (1 + STRAY.rate * (2 * rand() - 1)),
    delay: l.delay + (i ? STRAY.late * rand() : 0),
  }));
}

/** A blow taken on a guard, turned by a parry, or that broke one: the arm that held (`of` its wood or its steel), the weight behind the blow (`heft` 0..1) and what came through. */
export function guardLayers(outcome: HitOutcome, of: 'wood' | 'steel', heft: number, size: number): BlowLayer[] {
  const pitch = depthOf(size);
  const crisp = 1 + (pitch - 1) * 0.3;
  if (outcome === 'parried') {
    const ring: BlowLayer = { set: of === 'wood' ? 'parryWood' : 'parrySteel', gain: GUARD_MIX.turned.ring, pitch: crisp, delay: 0, carry: 'crack' };
    return [ring, { set: 'parry', gain: GUARD_MIX.turned.bell, pitch: 1, delay: 0.004, carry: 'crack' }];
  }
  const ring: BlowLayer = { set: of === 'wood' ? 'guardWood' : 'guardSteel', gain: GUARD_MIX.held.ring * (0.7 + 0.3 * heft), pitch: crisp, delay: 0, carry: 'crack' };
  if (outcome === 'blocked') return [ring, { set: 'blowBody', gain: GUARD_MIX.held.body * (0.55 + 0.45 * heft), pitch, delay: 0.003, carry: 'body' }];
  if (outcome === 'guardBreak') {
    return [
      { set: 'guardBreak', gain: GUARD_MIX.broken.ring, pitch: crisp, delay: 0, carry: 'matter' },
      { ...ring, gain: ring.gain * 0.6 },
      { set: 'blowBody', gain: GUARD_MIX.broken.body, pitch: pitch * 0.92, delay: 0.002, carry: 'body' },
    ];
  }
  return [];
}
