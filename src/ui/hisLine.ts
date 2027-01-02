/**
 * The low line that is his (2027-01-02; docs/OUTSIDENESS.md 6.1; what it says and when: systems/voice.ts). Where the investigator mutters, in the
 * investigator's own hand (ui/hisHand.ts): a thought, as far as anybody can tell. It waits until nothing else is being read there, but not long: what it
 * says was so when it was said, and if the moment has gone the line goes unread. It is gone at once when a blow falls or somebody dies.
 * Here too stand the one quiet line when something is first seen not to be what it was (wrongThings.ts), and what is read when one has walked in
 * one's sleep (sleepwalk.ts): what there is to be seen, and then what one thinks.
 */

import { story } from '../core/i18n';
import { WALKS } from '../data/influenceTuning';
import { SLEEPWALKS } from '../data/sleepwalks';
import type { Game } from '../systems/components';
import { CAPTION_BAND } from './captions';
import type { CentreColumn } from './centreColumn';
import { HIS_INK, lookOf, type HisLook } from './hisHand';
import { el, setStyle } from './hudKit';
import { createNoticeClock } from './noticeFade';
import { SEEN_LINE, seenFor } from './seenLine';

const TIMES = {
  waits: 5000, // ms a line of his waits for its turn before it is let go
  goes: 350, // in which it is gone when a blow falls
  rest: 450, // in which the words after the first come, where that one is there at once
} as const;

interface Said extends HisLook {
  id?: string; // a line of the voice: it is told when it stands there (render/audio/hisVoice.ts)
  words: string;
  from: number; // on the clock: not before
  until: number; // and if it has not been read by then, it is not
}

const OWN_THOUGHT: HisLook = { ink: HIS_INK.own, sudden: false };

export interface HisLine {
  /** `free`: nothing else is being read there; `held`: something lies over the picture, and the time of it stands still. */
  update(page: number, free: boolean, held: boolean): void;
  readonly busy: boolean;
  clear(): void;
}

export function createHisLine(g: Game, column: CentreColumn): HisLine {
  const slot = column.slot();
  const it = el('', '', slot.root);
  it.className = 'his';
  const band = document.createElement('span');
  band.style.cssText = CAPTION_BAND;
  const [first, rest] = [document.createElement('span'), document.createElement('span')];
  band.append(first, rest);
  it.append(band);
  const clock = createNoticeClock(performance.now());
  let waiting: Said[] = [];
  let now: Said | null = null;
  let [at, ends] = [0, 0];
  let fought = g.mind.fought;

  const write = (s: Said): void => {
    const cut = s.sudden ? s.words.indexOf(' ') : -1;
    first.textContent = cut > 0 ? s.words.slice(0, cut) : s.words;
    rest.textContent = cut > 0 ? s.words.slice(cut) : '';
    it.style.color = s.ink;
  };
  const say = (english: string, look: HisLook, after = 0, waits: number = TIMES.waits, id?: string): void => {
    waiting.push({ ...look, id, words: story(english), from: clock.now + after, until: clock.now + after + waits });
  };
  const leave = (): void => {
    waiting = [];
    if (now) ends = Math.min(ends, clock.now + TIMES.goes);
  };

  g.events.on('Whispered', ({ id, text, where }) => void (where === 'low' && say(text, lookOf(id), 0, TIMES.waits, id)));
  g.events.on('SeenThrough', ({ words }) => void (words && say(words, OWN_THOUGHT, 0, 30000)));
  g.events.on('Woke', ({ stage }) => {
    const walk = SLEEPWALKS.find((w) => w.stage === stage);
    if (!walk) return;
    say(walk.seen, OWN_THOUGHT, (WALKS.dark + WALKS.seen) * 1000, 30000);
    say(walk.thinks, OWN_THOUGHT, (WALKS.dark + WALKS.thinks) * 1000, 30000);
  });

  return {
    get busy() {
      return !!now || waiting.some((s) => s.from <= clock.now);
    },
    clear() {
      waiting = [];
      now = null;
    },
    update(page, free, held) {
      clock.set(page, held);
      const t = clock.now;
      if (g.mind.fought !== fought) {
        fought = g.mind.fought;
        leave();
      }
      if (now && t >= ends) now = null;
      waiting = waiting.filter((s) => t < s.until);
      if (!now && free && !held && waiting.length && waiting[0]!.from <= t) {
        now = waiting.shift()!;
        [at, ends] = [t, t + seenFor(now.words)];
        write(now);
        if (now.id) g.events.emit('HisLine', { id: now.id });
      }
      slot.show(!!now && !held);
      if (!now) return;
      const out = Math.min(1, (ends - t) / SEEN_LINE.fadeOut);
      const come = Math.min(1, (t - at) / SEEN_LINE.fadeIn);
      setStyle(it, 'opacity', Math.max(0, now.sudden ? out : Math.min(out, come)).toFixed(2));
      setStyle(rest, 'opacity', now.sudden ? Math.min(1, (t - at) / TIMES.rest).toFixed(2) : '1');
    },
  };
}
