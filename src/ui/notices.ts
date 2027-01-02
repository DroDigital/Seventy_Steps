/**
 * A notice as it stands on the screen (docs/HUD.md; 2026-12-29): a mark for what it is about, what it says, and under that, smaller, what there is to know or to do besides; the line's first ` · ` parts
 * the two. A button named in it (`{map}`) is drawn as the key it is. A line of the tale's, an omen on the way to a horror, has no mark and is set in italics. It was one line of wide capitals for all of
 * them alike. How long it stands, and what waits for it, is ui/noticeFade.ts.
 */

import { fill } from './glyphs';
import { el, setStyle } from './hudKit';
import { keyed } from './keyCaps';
import { reducedMotion } from './menuFx';
import { createAside, createNoticeBoard, createNoticeClock } from './noticeFade';
import { SIGNS, type SignName } from './signs';
import { shadeGround } from './softShade';
import { sentencesOf } from './typeset';
import type { Slot } from './centreColumn';

/** `mind`: what the mind does; `good`, `ill`: what came of it; `tale`: the tale speaks, and not the game. */
export type Tone = 'mind' | 'good' | 'ill' | 'tale';

export interface Look {
  mark?: SignName;
  tone?: Tone;
  /** The mark's own colour, where it is not the tone's. */
  colour?: string;
  /** It waits its turn, however many wait before it. */
  must?: boolean;
  /** It answers a press, at once, in the place of the last answer of this name (ui/noticeFade.ts). */
  stead?: string;
}

export type Say = (text: string, look?: Look) => void;

const TONES: Readonly<Record<Tone, string>> = { mind: '#c3b3ec', good: '#9bdba9', ill: '#f0998a', tale: '#c3b3ec' };

/** A line's two parts: what it says, and what there is besides. */
export function parted(text: string): readonly [main: string, more: string] {
  const at = text.indexOf(' · ');
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 3)];
}

/** Writes `text` with its keys drawn, each sentence whole on a row where the rows are wide enough for it (2026-12-29: the last word of a border's warning stood alone on a second). */
function write(host: HTMLElement, text: string): void {
  host.replaceChildren();
  const sentences = sentencesOf(text);
  if (sentences.length < 2) return void keyed(host, text);
  sentences.forEach((words, i) => {
    if (i) host.append(' ');
    keyed(el('display:inline-block', '', host), words);
  });
}

export interface Notices {
  readonly say: Say;
  /** Whether the notice that is up now names `what`. */
  readonly tells: (what: string) => boolean;
  /** One stands there now, to be read. */
  readonly up: boolean;
  /** What must be read waits from now on (and the one that is up, if it must be, comes up again later): something else is read first (ui/whispers.ts). */
  wait(): void;
  /** `held`: the notices' clock stands (a screen is open, a cutscene is on); `seen`: they can be read now; `after`: something else is being read, and what must be read waits for it. */
  update(page: number, held: boolean, seen: boolean, after?: boolean): void;
  clear(): void;
}

/**
 * `mute`: nothing more is written on the screen (a death), but what must be read is kept for after it. `screen`: a screen holds the world, so it is the screen itself that says what is said now
 * (a find's card, of the weapon taken up): only the last of it is shown, and only if the screen is put away at once.
 */
export function createNotices(slot: Slot, mute: () => boolean, screen: () => boolean = () => false): Notices {
  const it = el('', '', slot.root);
  it.className = 'said';
  const ground = el(`background:${shadeGround(0.5)}`, '', it);
  ground.className = 'ground';
  const mark = el('', '', it);
  mark.className = 'mark';
  const words = el('', '', it);
  words.className = 'words';
  const line = (name: string): HTMLElement => {
    const it = el('', '', words);
    it.className = name;
    return it;
  };
  const [main, more] = [line('main'), line('more')];

  let up = ''; // the words of the notice on the screen
  const board = createNoticeBoard<Look>((text, look) => {
    if (!text) return (up = '');
    const [first, rest] = parted(text);
    const colour = look?.colour ?? (look?.tone && TONES[look.tone]) ?? '';
    if (colour) it.style.setProperty('--tone', colour);
    else it.style.removeProperty('--tone');
    Object.assign(it.dataset, { tone: look?.tone ?? '', marked: look?.mark ? '1' : '0', more: rest ? '1' : '0' });
    mark.textContent = look?.mark ? SIGNS[look.mark] : '';
    write(main, first);
    write(more, rest);
    return (up = fill(text));
  });
  const clock = createNoticeClock(performance.now());
  const aside = createAside<Look>();
  const say: Say = (text, look) => void ((look?.must || !mute()) && board.say(text, clock.now, look?.must, look, look?.stead));

  return {
    say: (text, look) => (!look?.must && screen() ? aside.keep(text, performance.now(), look) : say(text, look)),
    tells: (what) => what !== '' && board.opacity(clock.now) > 0.3 && up.includes(what),
    get up() {
      return board.opacity(clock.now) >= 0.05;
    },
    wait: () => board.step(clock.now, false),
    clear: () => board.clear(clock.now),
    update(page, held, seen, after = false) {
      clock.set(page, held);
      const last = screen() ? null : aside.take(page);
      if (last) say(last.text, last.look);
      board.step(clock.now, seen && !after);
      const at = board.motion(clock.now);
      slot.show(at.opacity > 0.005 && seen);
      if (at.opacity <= 0.005) return;
      const still = reducedMotion();
      setStyle(it, 'opacity', at.opacity.toFixed(2));
      const blur = still || at.blur < 0.1 ? 'none' : `blur(${at.blur.toFixed(1)}px)`;
      if (it.style.filter !== blur) it.style.filter = blur;
      setStyle(it, 'transform', still || Math.abs(at.y) < 0.05 ? 'none' : `translateY(${at.y.toFixed(1)}px)`);
    },
  };
}
