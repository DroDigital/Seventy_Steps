/**
 * What comes down and what breaks, heard (2026-12-28; docs/IMPACT.md §6): the knocks of the one physics (render/physics/knocks.ts), each by
 * what it is, what it weighs, how fast it came and what it fell on, a few of a heap at once and no more; and the things that crack and come
 * apart. A slain foe the physics has taken up is heard only through its knocks; one it has not falls as it did before (`old`). Read-only.
 */

import type { V3 } from '../../core/geom';
import { BREAK_MIX, BREAK_VOICE, FALL_GROUND, FALL_MIX as MIX, FALL_VOICE, type FallGround } from '../../data/fallSounds';
import type { Matter } from '../../data/impact';
import type { SampleSetId } from '../../data/samples';
import type { Game } from '../../systems/components';
import { isPilot } from '../../systems/seats';
import { groundAt, type GroundKind } from '../../world/groundKind';
import type { Fallen } from '../physics/fallen';
import { knockReader, type Knock } from '../physics/knocks';
import type { BlowLayer } from './blows';
import type { ImpactEar } from './impactEar';

const HARD: ReadonlySet<GroundKind> = new Set<GroundKind>(['stone', 'slab', 'cobble', 'road']);
const LOOSE: ReadonlySet<GroundKind> = new Set<GroundKind>(['leaves', 'gravel', 'grass']);
const FLESHLY: ReadonlySet<string> = new Set<Matter>(['flesh', 'hide', 'wet', 'bone', 'chitin', 'dry', 'slime']);

export function fallGround(k: GroundKind): FallGround {
  if (k === 'water') return 'water';
  if (k === 'boards') return 'boards';
  if (HARD.has(k)) return 'hard';
  return LOOSE.has(k) ? 'loose' : 'soft';
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** The sounds of a thing coming down on `ground`, and the top its own keeps (Hz). */
export function fallLayers(k: Pick<Knock, 'speed' | 'mass' | 'matter' | 'whole'>, ground: FallGround): { layers: BlowLayer[]; top: number } {
  const voice = FALL_VOICE[k.matter];
  const on = FALL_GROUND[ground];
  const body = FLESHLY.has(k.matter) && (k.mass >= MIX.body || (k.whole && k.mass >= MIX.trunk));
  const usual = body ? MIX.man : voice.kg;
  const heft = Math.max(0.01, k.mass) / usual;
  const gain = clamp((k.speed / MIX.fast) * heft ** MIX.heavy * (body ? 1 : voice.gain), ...MIX.gain);
  const pitch = clamp(heft ** -MIX.deep, 0.62, 1.4);
  const out: BlowLayer[] = [];
  const lay = (set: SampleSetId, level: number, at: number, delay = 0): void => {
    if (level >= MIX.least) out.push({ set, gain: level, pitch: at, delay, carry: body ? 'body' : 'matter' });
  };
  if (ground === 'water') {
    const great = k.mass * k.speed >= MIX.splash;
    lay(great ? 'splashBig' : 'splashSmall', clamp(gain * 1.1, 0, 1), clamp(pitch, 0.7, 1.25));
  }
  if (body) {
    lay('fallBody', gain * on.own, pitch);
    if (voice.shell) lay(voice.shell, gain * on.own * 0.55, pitch * 0.92, 0.012);
  } else lay(voice.piece, gain * on.own, pitch);
  if (on.answer) lay(on.answer, gain * on.level * (body ? 1 : 0.7), on.pitch * pitch, 0.004);
  return { layers: out, top: on.top };
}

/** What a crack or a breakage sounds: how hard it was struck, and what it held. */
export function breakLayers(kind: 'crack' | 'broke', matter: keyof typeof BREAK_VOICE, force: number, loot = false): BlowLayer[] {
  const v = BREAK_VOICE[matter];
  const k = clamp(force, 0, 1);
  const level = BREAK_MIX[kind][0] + (BREAK_MIX[kind][1] - BREAK_MIX[kind][0]) * k;
  const out: BlowLayer[] = [{ set: kind === 'crack' ? v.crack : v.broke, gain: level, pitch: 1.04 - 0.08 * k, delay: 0, carry: 'matter' }];
  if (kind === 'broke') out.push({ set: 'blowBody', gain: v.body * (0.6 + 0.4 * k), pitch: 1.1, delay: 0, carry: 'body' });
  if (kind === 'broke' && loot) out.push({ set: 'spillLoot', gain: BREAK_MIX.loot.gain, pitch: 1, delay: BREAK_MIX.loot.delay, carry: 'matter' });
  return out;
}

export interface FallAudio {
  /** Whether the physics has a body lying or falling by `at`, whose knocks are its fall. */
  carried(at: V3): boolean;
  update(seconds: number): void;
}

export function createFallAudio(d: { g: Game; ear: ImpactEar; fallen: () => Fallen | undefined; old: (at: V3) => void }): FallAudio {
  const { g, ear, fallen, old } = d;
  const fresh = knockReader();
  const slain: { at: V3; frame: number }[] = []; // foes his blows have ended, whose fall is not yet known to be the physics'
  let recent: { set: SampleSetId; at: number }[] = [];
  let brokeAt = -1e9;
  let breaking = 0;

  g.events.on('Hit', (e) => {
    if (e.outcome !== 'kill' || e.lingering || isPilot(g, e.target)) return;
    const p = g.ecs.c.transform.get(e.target)?.pos;
    if (p) slain.push({ at: { ...p }, frame: g.frame });
  });
  const breaks = (kind: 'crack' | 'broke') => (e: { matter: keyof typeof BREAK_VOICE; at: V3; force: number; loot?: boolean }): void => {
    const now = g.frame / 60;
    breaking = now - brokeAt < 0.12 ? breaking + 1 : 0;
    brokeAt = now;
    ear.lay(breakLayers(kind, e.matter, e.force, !!e.loot), e.at, { delay: breaking * BREAK_MIX.together, gain: 1 / (1 + 0.35 * breaking) });
  };
  g.events.on('Cracked', breaks('crack'));
  g.events.on('Broke', breaks('broke'));

  const carried = (at: V3): boolean => {
    for (const t of fallen()?.things ?? []) {
      if (t.trunk === undefined) continue;
      const b = t.bodies[t.trunk];
      if (!b?.isValid()) continue;
      const p = b.translation();
      if (Math.hypot(p.x - at.x, p.z - at.z) < MIX.near && Math.abs(p.y - at.y) < MIX.near * 1.5) return true;
    }
    return false;
  };

  return {
    carried,
    update(seconds) {
      for (let i = slain.length - 1; i >= 0; i--) {
        const s = slain[i]!;
        const age = (g.frame - s.frame) / 60;
        const taken = carried(s.at);
        if (!taken && age >= 0 && age < MIX.wait) continue;
        slain.splice(i, 1);
        if (!taken && age >= 0) old(s.at); // (a clock gone back is another game)
      }
      const knocks = fresh(seconds);
      if (!knocks.length) return;
      recent = recent.filter((r) => seconds - r.at >= 0 && seconds - r.at < 0.4);
      knocks.sort((a, b) => Number(b.whole) - Number(a.whole) || b.mass * b.speed - a.mass * a.speed); // (the heaviest first: it is what is heard of a heap)
      for (const k of knocks) {
        if (recent.length >= MIX.most || recent.filter((r) => seconds - r.at < MIX.gap).length >= MIX.at) break;
        const { layers, top } = fallLayers(k, fallGround(groundAt(g, k.at.x, k.at.y, k.at.z)));
        const first = layers[0];
        if (!first || recent.some((r) => r.set === first.set && seconds - r.at < MIX.alike)) continue;
        if (ear.lay(layers, k.at, { lowpass: top })) recent.push({ set: first.set, at: seconds });
      }
    },
  };
}
