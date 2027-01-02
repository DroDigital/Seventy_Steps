/**
 * The afflictions and the holds heard (2026-12-29, docs/AFFLICTIONS.md §3; the recipes: data/ailSounds.ts): on the investigator in the head, on a
 * creature where it stands. Small hurts of one kind are rate-limited, so that a pack that bleeds is a patter. Read-only on the simulation.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { AIL_BEATS, AIL_ENDS, AIL_MIX, AIL_TAKES, BITES, GRIPS, HOLD_CLOSES, HOLD_ENDS, WRENCH } from '../../data/ailSounds';
import type { SampleSetId } from '../../data/samples';
import type { Sound } from '../../data/sounds';
import type { Game } from '../../systems/components';
import { isPilot } from '../../systems/seats';

type Recipe = (key: string, sound: Sound, o?: { at?: V3 | null; gain?: number; pitch?: number; range?: number; vary?: number }) => boolean;
type Recorded = (set: SampleSetId, at: V3 | null, o?: { gain?: number; pitch?: number }) => boolean;

export function createAilAudio(g: Game, play: Recipe, recorded: Recorded): void {
  const last = new Map<string, number>();
  const once = (key: string): boolean => {
    if (g.frame - (last.get(key) ?? -999) < AIL_MIX.gap) return false;
    last.set(key, g.frame);
    return true;
  };
  /** Where `id` is heard: the investigator's own in the head, anybody else's where they are. */
  const where = (id: Entity): V3 | null => (id === g.player.id ? null : g.ecs.c.transform.get(id)?.pos ?? null);
  const own = (id: Entity): string => (isPilot(g, id) ? 'him' : 'foe');

  g.events.on('Afflicted', ({ entity, kind }) => {
    if (once(`takes:${own(entity)}:${kind}`)) play(`ail:takes:${kind}`, AIL_TAKES[kind], { at: where(entity), gain: isPilot(g, entity) ? AIL_MIX.takes : AIL_MIX.foe, range: AIL_MIX.range, vary: 0.7 });
  });
  g.events.on('Ailed', ({ entity, kind }) => {
    const beat = AIL_BEATS[kind];
    if (beat && isPilot(g, entity) && once(`beat:${kind}`)) play(`ail:beat:${kind}`, beat, { at: where(entity), gain: AIL_MIX.beats, range: AIL_MIX.range, vary: 1.6 });
  });
  g.events.on('AfflictionEnded', ({ entity, kind }) => {
    if (isPilot(g, entity) && once(`end:${kind}`)) play(`ail:end:${kind}`, AIL_ENDS[kind], { at: where(entity), gain: AIL_MIX.ends, range: AIL_MIX.range });
  });
  g.events.on('Hit', ({ target, bite, wound }) => {
    if (wound && once('opens')) play('ail:takes:bleed', AIL_TAKES.bleed, { at: g.ecs.c.transform.get(target)?.pos ?? null, gain: AIL_MIX.opens, pitch: 1.22, range: AIL_MIX.range, vary: 1.5 }); // (a wound opened by the edge: the same parting of skin, smaller)
    if (bite && once(`bite:${bite}`)) play(`ail:bite:${bite}`, BITES[bite], { at: g.ecs.c.transform.get(target)?.pos ?? null, gain: AIL_MIX.bite, range: AIL_MIX.range });
  });
  g.events.on('HeldFast', ({ entity, style }) => {
    const { grip, gain, pitch, coat } = HOLD_CLOSES[style];
    const at = where(entity);
    play(`hold:closes:${grip}`, GRIPS[grip], { at, gain, pitch, range: AIL_MIX.range });
    recorded('coatStrain', at, { gain: coat[0], pitch: coat[1] });
  });
  g.events.on('Wrenched', ({ entity, share }) => void play('hold:wrench', WRENCH, { at: where(entity), gain: AIL_MIX.wrench * (0.75 + 0.25 * share), pitch: 0.9 + 0.3 * share, range: AIL_MIX.range, vary: 1.5 }));
  g.events.on('LetGo', ({ entity, how, at }) => void play(`hold:${how}`, HOLD_ENDS[how], { at: entity === g.player.id ? null : at, gain: AIL_MIX.out, range: AIL_MIX.range }));
}
