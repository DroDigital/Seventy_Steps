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

export interface Notices {
  readonly say: Say;
  /** Whether what is up speaks of `name`: nothing else need say it meanwhile (ui/prompts.ts). */
  tells(name: string): boolean;
  /** `held`: the notices' clock stands (a screen, a cutscene); `seen`: they can be read now. */
  update(page: number, held: boolean, seen: boolean): void;
  clear(): void;
}

/**
 * `mute`: nothing more is written on the screen (a death), but what must be read is kept for after it. `behind`: a screen holds the world (the map, a find's card), so it is the screen itself that says what
 * is said now, and that is shown after it only if it was the last thing done there (ui/noticeFade.ts `createAside`).
 */
export function createNotices(slot: Slot, mute: () => boolean, behind: () => boolean = () => false): Notices {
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

  let up = ''; // the words that are up
  const board = createNoticeBoard<Look>((text, look) => {
    up = text;
    if (!text) return '';
    const [first, rest] = parted(text);
    const colour = look?.colour ?? (look?.tone && TONES[look.tone]) ?? '';
    if (colour) it.style.setProperty('--tone', colour);
    else it.style.removeProperty('--tone');
    Object.assign(it.dataset, { tone: look?.tone ?? '', marked: look?.mark ? '1' : '0', more: rest ? '1' : '0' });
    mark.textContent = look?.mark ? SIGNS[look.mark] : '';
    main.replaceChildren();
    more.replaceChildren();
    keyed(main, first);
    if (rest) keyed(more, rest);
    return fill(text);
  });
  const clock = createNoticeClock(performance.now());
  const aside = createAside<Look>();
  const say: Say = (text, look) => {
    if (!look?.must && behind()) aside.keep(text, performance.now(), look);
    else if (look?.must || !mute()) board.say(text, clock.now, look?.must, look, look?.stead);
  };

  return {
    say,
    tells: (name) => up.includes(name) && board.opacity(clock.now) > 0.3,
    clear: () => board.clear(clock.now),
    update(page, held, seen) {
      clock.set(page, held);
      const last = behind() ? null : aside.take(page);
      if (last) say(last.text, last.look);
      board.step(clock.now, seen);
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
