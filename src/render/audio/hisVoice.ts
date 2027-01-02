/**
 * What is heard of the voice (2027-01-02; docs/OUTSIDENESS.md 6.1). At the first two stages nothing: a line stands there as a thought does. From the third on
 * one's breath is held as it comes: the bed of the world gives way for a second, the crickets leave off, and nothing begins. At the third and the fifth
 * he is heard, if the line has its recording (data/speechNear.ts): the tall man's own voice, near the ear and dry, whatever room one is in, while the world stays a
 * little lower. It is begun when the line stands on the screen (ui/hisLine.ts `HisLine`), and is cut off when a blow falls, as the line is. Render only.
 */

import { NEAR } from '../../data/influenceTuning';
import { HIS_VOICE, nearLines, saidNear } from '../../data/speechNear';
import { WHISPERS } from '../../data/whispers';
import type { Game } from '../../systems/components';
import { HELD_BREATH } from '../heldBreath';
import type { AudioEngine } from './engine';
import type { Speech } from './speech';

export interface HisVoice {
  /** Each drawn frame; `seconds` the audio's clock in the game. */
  update(seconds: number): void;
}

export function createHisVoice(g: Game, e: Pick<AudioEngine, 'duck'>, speech: Pick<Speech, 'say' | 'ahead' | 'stop' | 'speaking'>): HisVoice {
  const stageOf = new Map(WHISPERS.map((w) => [w.id, w.stage]));
  const words = new Map(nearLines().map((l) => [l.id, l.text]));
  let now = 0;
  let held = -Infinity; // until when the breath is held
  let due: { text: string; at: number } | null = null;
  let speaks = false;
  let fought = g.mind.fought;

  g.events.on('Whispered', ({ id, where }) => void (where === 'low' && saidNear(id) && speech.ahead(HIS_VOICE, [words.get(id)!])));
  g.events.on('HisLine', ({ id }) => {
    if ((stageOf.get(id) ?? 0) < NEAR.from || speech.speaking) return;
    e.duck(NEAR.dips, { down: NEAR.down, hold: NEAR.breath, up: NEAR.up });
    held = now + NEAR.breath;
    due = saidNear(id) ? { text: words.get(id)!, at: now + NEAR.before } : null;
  });

  return {
    update(seconds) {
      const dt = Math.min(0.1, Math.max(0, seconds - now));
      now = seconds;
      if (held > now + NEAR.breath) held = -Infinity; // (another game: its clock begins again)
      HELD_BREATH.k = now < held ? Math.min(1, HELD_BREATH.k + dt / NEAR.down) : Math.max(0, HELD_BREATH.k - dt / NEAR.up);
      if (g.mind.fought !== fought) {
        fought = g.mind.fought;
        due = null;
        if (speaks) speech.stop();
        speaks = false;
      }
      if (speaks && !speech.speaking) speaks = false;
      if (!due || now < due.at) return;
      speech.say(HIS_VOICE, due.text, (lasts) => {
        speaks = true;
        e.duck(NEAR.under, { down: NEAR.down, hold: lasts + NEAR.after, up: NEAR.up });
      });
      due = null;
    },
  };
}
