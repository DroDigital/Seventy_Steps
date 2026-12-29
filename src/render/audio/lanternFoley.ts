/**
 * His hands at the lantern, heard (2026-12-28; docs/LANTERN.md): a flask opened, the oil out of its neck and into the tank, the last drops, and the
 * shutter under his hand, each on the frame at which the picture has it (data/lanternSounds.ts LANTERN_FRAMES). One of the foley's parts (foley.ts).
 */

import { LANTERN_FRAMES, LANTERN_VOICE, OIL_SOUNDS } from '../../data/lanternSounds';
import type { SampleSetId } from '../../data/samples';
import type { Game } from '../../systems/components';
import { lanternOf } from '../../systems/lanternLight';

type Play = (set: SampleSetId, gain: number, pan: number, pitch: number) => unknown;

/** What is heard as his move `id` runs from the frame `was` (null: it has just begun) to `frame`. */
export function lanternHands(g: Pick<Game, 'player' | 'coop'>, id: string, frame: number, was: number | null, play: Play): void {
  const now = (at: number): boolean => frame >= at && (was === null || was < at);
  const V = LANTERN_VOICE;
  if (id === 'hood') {
    if (now(LANTERN_FRAMES.hood.slides)) play('lanternShutter', 1, V.pan, 1);
    return;
  }
  if (id !== 'pour') return;
  const F = LANTERN_FRAMES.pour;
  const l = lanternOf(g);
  const oil = l.next ?? l.oil; // (chosen before he began; the choice may move on once the last flask of it is poured)
  if (!oil) return;
  const { opens } = OIL_SOUNDS[oil];
  if (now(F.opens)) play(opens.set, opens.gain, V.pan, opens.pitch);
  if (now(F.glugs)) play('oilPour', V.pours, V.pan, 1);
  if (now(F.lands)) play('oilDrop', V.lands, V.pan, 0.86);
  if (l.hooded && now(F.lifts)) play('lanternShutter', 1, V.pan, 1);
  F.drops.forEach((at, k) => now(at) && play('oilDrop', V.drips[k]!, V.pan, 1));
}
