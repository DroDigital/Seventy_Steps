/**
 * Talking and reading (playtest round 1): what someone says, a line at a time in a box at the
 * bottom of the screen, and the text of a tome or note as it is picked up, on a page of its own.
 * The world goes on while someone talks, the investigator standing to listen, and a blow landing on
 * them ends the talk (playtest round 7); it stands still while a page is read (main.ts). E, Enter or
 * Space (pad A) goes on; Esc (pad B) closes. A merchant's last line goes on to their wares (shopMenu.ts). 2026-12-24: who speaks and
 * what a page is called stand in the titling face, a page is set as it was printed, and the key that goes on is drawn as a key.
 */

import { deviceInUse } from '../core/device';
import { captionSize } from './captions';
import { story, t } from '../core/i18n';
import { wordMoments } from '../core/pace';
import { DOCUMENTS, documentSkin } from '../data/documents';
import { paper } from './skins/paper';
import { tome } from './skins/tome';
import { spokenFor } from '../data/speechLines';
import type { Game } from '../systems/components';
import { button, createScreen, el, type Page, type Screen } from './menuKit';
import { keyLayout } from '../core/bindings';
import { glyph } from './glyphs';
import { shadeGround } from './softShade';

export interface Dialogue {
  readonly open: boolean;
  readonly talking: boolean; // someone speaking: the world goes on
  readonly reading: boolean; // a page read: the world stands still
}

/** The words of a line (what a space that never breaks holds together is one). */
const words = (text: string): string[] => text.split(/[^\S\u00A0]+/).filter(Boolean);
/** A style string as an object (for `Object.assign` onto an element's style). */
const parse = (css: string): Record<string, string> => Object.fromEntries(css.split(';').filter(Boolean).map((d) => d.split(':') as [string, string]).map(([k, v]) => [k.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), v]));

const advances = (code: string): boolean => code === keyLayout.interact; // Enter and Space press the focused button already

/** An element of the look `kind` (ui/menuCss.ts: TALK), added to `parent`. */
const part = (parent: HTMLElement, kind: string, text = '', tag: keyof HTMLElementTagNameMap = 'div', css = ''): HTMLElement => Object.assign(el(parent, tag, text, css), { className: kind });

/** A choice taken by the key that talks and takes, that key drawn before its words. */
function act(parent: HTMLElement, text: string, run: () => void): void {
  const b = button(parent, text, run);
  b.className = 'quiet act';
  part(b, deviceInUse() === 'pad' ? 'pad' : '', glyph('interact'), 'kbd');
}

/** A word not yet said, and the same said: it comes out of the dark as ink into a page (a faint blur, a breath of space between its letters, a sink of two pixels), and no more. */
const UNSAID = 'display:inline-block;opacity:0;filter:blur(3px);transform:translateY(2px);letter-spacing:.07em;transition:opacity .55s ease-out,filter .7s ease-out,transform .7s ease-out,letter-spacing .8s ease-out';
const SAID = 'opacity:1;filter:blur(0);transform:none;letter-spacing:normal';
const LATE = 600; // ms a line waits for its recording to begin before it is said by the clock instead (no recording, or one still loading)

/** The one burnt-paper screen, shared by notes, letters and rumours. A host that rebuilds its menus clears `screen`. */
export const notePaper: { screen: Screen | null } = { screen: null };
const letterScreen = (): Screen => (notePaper.screen ??= createScreen(8, '#050506cc', undefined, true, false, paper));

/** The one grimoire, shared by every tome (2026-11-29): an open book (skins/tome.ts). Cleared with `notePaper` by a host that rebuilds its menus. */
export const tomeBook: { screen: Screen | null } = { screen: null };
const bookScreen = (): Screen => (tomeBook.screen ??= createScreen(8, '#050506cc', undefined, true, false, tome));

/**
 * A note (a letter, a clipping, a report) on its burnt paper, or a tome in its open book; false for one that asks for the plain page, which its
 * caller shows. `label` is its button: from the world it is put away; from the journal it goes back to the journal (which stays open beneath it).
 */
export function showDocument(name: string, label = t('talk.putAway')): boolean {
  const doc = DOCUMENTS[name];
  const skin = doc ? documentSkin(doc) : 'plain';
  if (skin === 'plain') return false;
  const screen = skin === 'tome' ? bookScreen() : letterScreen();
  screen.show(documentPage(name, () => screen.close(), label));
  return true;
}

export function createDialogue(g: Game): Dialogue {
  const talk = createScreen(8, 'transparent', 'left:50%;bottom:15%;transform:translateX(-50%);width:min(720px,92vw);padding:14px 18px;isolation:isolate', true, true); // no box: the words stand on the world (round 30)
  const read = createScreen(8, '#050506cc'); // borderless Obsidian Veil mist for plain reading sheets

  /** Closes the talk, and whoever is speaking is cut off (the voices). */
  const leave = (): void => {
    stopSaying();
    talk.close();
    g.events.emit('Silenced', {});
  };

  /** The line being said: its words as drawn, how many are said, and what will say the rest. */
  let spans: HTMLSpanElement[] = [];
  let said = 0;
  let timer = 0;
  let frame = 0;
  let current = '';
  const stopSaying = (): void => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    [said, spans, current] = [0, [], ''];
  };
  /** Says the line's words at `moments` (seconds from now). */
  const begin = (moments: readonly number[]): void => {
    const t0 = performance.now();
    cancelAnimationFrame(frame);
    const tick = (): void => {
      const t = (performance.now() - t0) / 1000;
      while (said < spans.length && (moments[said] ?? 0) <= t) Object.assign(spans[said++].style, parse(SAID));
      if (said < spans.length) frame = requestAnimationFrame(tick);
    };
    tick();
  };

  g.events.on('Speaking', ({ text, curve, rate }) => {
    if (!talk.open || text !== current) return;
    clearTimeout(timer);
    begin(wordMoments(spans.map((s) => s.textContent ?? ''), curve, rate)); // by where the voice sounds in the recording: as it is said
  });

  g.events.on('Talked', ({ npc, name, title, lines, voice, rumor, shop }) => {
    g.sheltered = true; // at once: a talk may open within a step, and the rest of that step must hold the investigator safe too (main.ts syncs it again at the next)
    let i = 0;
    const line = (): void => {
      stopSaying();
      current = lines[i];
    };
    const say = (): void => {
      g.events.emit('Said', { speaker: `npc:${voice ?? npc}`, text: lines[i] });
      const text = lines[i];
      timer = window.setTimeout(() => text === current && begin(wordMoments(words(story(text)), null, 1, spokenFor(`npc:${voice ?? npc}`, text))), LATE); // no voice came: said by the clock (the words shown, in the language chosen; the voice is the English line's)
    };
    const page: Page = {
      back: leave,
      keys: (e) => void (advances(e.code) && !e.repeat && next()),
      build(p) {
        part(p, 'talk-shade', '', 'div', `background:${shadeGround(0.8)}`);
        part(p, 'talk-name', story(name));
        part(p, 'talk-title', story(title));
        const para = part(p, 'talk-line', '', 'div', `font-size:${captionSize(19)}`);
        const shown = said;
        spans = words(story(lines[i])).map((w, k) => {
          if (k) para.append(' ');
          const s = el(para, 'span', w, `${UNSAID};${k < shown ? SAID : ''}`);
          if (k < shown) s.style.transition = 'none'; // a page drawn again keeps what was said, still
          return s;
        });
        const last = i >= lines.length - 1;
        const row = part(p, 'talk-foot');
        part(row, 'talk-count', `${i + 1} / ${lines.length}`);
        act(row, last ? (shop ? t('talk.trade') : t('talk.leave')) : t('talk.goOn'), next);
      },
    };
    const next = (): void => {
      if (++i < lines.length) {
        line();
        talk.show(page);
        return say();
      }
      leave();
      const finish = (): void => {
        read.close();
        notePaper.screen?.close();
        if (shop) g.events.emit('Trade', { shop, name }); // a merchant's wares follow the optional note
      };
      if (!rumor) return finish();
      letterScreen().show({
        back: finish,
        keys: (e) => void (advances(e.code) && !e.repeat && finish()),
        build(p) {
          part(p, 'page-kind', t('talk.from', { name: story(name) }));
          part(p, 'page-name', t('talk.rumour'), 'h1');
          el(part(p, 'page-text', '', 'div', `font-size:${captionSize(18.5)}`), 'p', story(rumor.text));
          act(p, t('talk.putAway'), finish);
        },
      });
      g.events.emit('RumorRead', { npc, boss: rumor.boss });
    };
    line();
    talk.show(page);
    say();
  });

  g.events.on('Hit', (e) => {
    if (e.target === g.player.id && e.damage > 0 && talk.open) leave(); // no one talks on through a blow
  });

  g.events.on('Read', ({ name }) => {
    const doc = DOCUMENTS[name];
    if (!doc) return;
    g.sheltered = true; // at once, as for a talk: a page opened within a step holds the investigator safe for the rest of it
    if (!showDocument(name)) read.show(documentPage(name, () => read.close(), t('talk.putAway')));
  });

  return {
    get open() {
      return talk.open || read.open || !!notePaper.screen?.open || !!tomeBook.screen?.open;
    },
    get talking() {
      return talk.open;
    },
    get reading() {
      return read.open || !!notePaper.screen?.open || !!tomeBook.screen?.open;
    },
  };
}

/**
 * The keys that put a page away: E, and Space or Enter, which would otherwise press its focused button. A held key is no press:
 * a Space held to sprint as the investigator walks onto a note opens it with Space still down, and the button took that Space on
 * its release, so the note closed the moment the key was let go. Such keys are taken here, and only a fresh press closes.
 */
const putsAway = (code: string): boolean => advances(code) || code === 'Space' || code === 'Enter';

/** A tome's or note's text on a page; `back` closes it. */
export function documentPage(name: string, back: () => void, label = t('keys.back')): Page {
  const doc = DOCUMENTS[name];
  return {
    back,
    keys: (e) => {
      if (!putsAway(e.code)) return;
      e.preventDefault(); // the focused button must not take the key as its press
      if (!e.repeat) back(); // a repeat is a key still held (one down from before the page opened repeats too): it closes nothing
    },
    build(p) {
      const bound = doc?.kind === 'tome';
      part(p, 'page-kind', t(bound ? 'read.tome' : 'read.note'));
      part(p, 'page-name', story(name), 'h1');
      const text = part(p, bound ? 'page-text initial' : 'page-text', '', 'div', `font-size:${captionSize(18.5)}`); // (2026-12-08: a tome or a note ignored the caption size)
      for (const para of doc?.text ?? []) el(text, 'p', story(para));
      act(p, label, back);
    },
  };
}
