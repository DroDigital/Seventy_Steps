/**
 * The dungeons' traps heard (2026-11-27; data/trapSounds.ts the recipes, systems/dungeonTraps.ts the events): each mechanism's warning at
 * the place it comes from (the slot in the wall, the far end of a boulder's lane, the nozzle), and its stroke. Darts in a volley and a
 * blade's passes are rate-limited, so a room of blades is a rhythm and not a din. 2026-12-31: each at the pitch of what it is built of, and a plate
 * trodden on is heard under the foot as well. Render only.
 */

import type { V3 } from '../../core/geom';
import { DUNGEON_TRAPS, type TrapKind } from '../../data/dungeonTraps';
import type { SampleSetId } from '../../data/samples';
import { TRAP_MIX, TRAP_PITCH, TRAP_SPRUNG, TRAP_TREAD, TRAP_WARN, TREAD, TREAD_SETS, treadOver } from '../../data/trapSounds';
import type { Game } from '../../systems/components';
import { trapRun } from '../../systems/dungeonTraps';
import { isTrodden } from '../../world/plateBeds';
import type { GameAudio } from './gameAudio';

/** The pitch of each, by its kind and its matter: no two dungeons' share both. */
const PITCH = new Map<string, number>(Object.values(DUNGEON_TRAPS).flatMap(({ traps }) => traps.map((t) => [`${t.kind}:${t.look}`, TRAP_PITCH[t.form] ?? 1] as const)));
const pitchOf = (kind: string, look: string): number => PITCH.get(`${kind}:${look}`) ?? 1;

const GAP = 5; // frames: two of one kind's sounds this close are one

export function createTrapAudio(g: Game, play: GameAudio['recipe'], recorded: (set: SampleSetId, at: V3, range: number, o: { gain: number; pitch: number }) => boolean): void {
  const last = new Map<string, number>();
  const once = (key: string): boolean => {
    if (g.frame - (last.get(key) ?? -99) < GAP) return false;
    last.set(key, g.frame);
    return true;
  };
  g.events.on('TrapWarned', ({ kind, at, look }) => {
    const l = isTrodden(kind as TrapKind) ? trapRun(g)?.live.find((q) => q.p.kind === kind && q.state === 'warn' && q.t === 0 && (q.p.from ?? q.p.at).x === at.x && (q.p.from ?? q.p.at).z === at.z) : null; // (its warning comes from the mouth in the wall, or the far end of the lane)
    if (l?.p.bed) {
      const under = TREAD_SETS[treadOver(l.p.bed.floor)];
      if (!recorded(under.set, l.p.at, TREAD.range, under)) play('trap:tread', TRAP_TREAD, { at: l.p.at, gain: TREAD.gain, pitch: TREAD.pitch, range: TREAD.range, vary: 0.5 });
    }
    const s = TRAP_WARN[kind as TrapKind];
    if (s && once(`w:${kind}`)) play(`trap:warn:${kind}`, s, { at, gain: TRAP_MIX.gain, range: TRAP_MIX.range, pitch: pitchOf(kind, look), vary: 0.6 });
  });
  g.events.on('TrapSprung', ({ kind, at, look }) => {
    const s = TRAP_SPRUNG[kind as TrapKind];
    if (s && once(`s:${kind}`)) play(`trap:sprung:${kind}`, s, { at, gain: kind === 'blades' ? TRAP_MIX.blades : TRAP_MIX.gain, range: TRAP_MIX.range, pitch: pitchOf(kind, look), vary: 0.6 });
  });
}
