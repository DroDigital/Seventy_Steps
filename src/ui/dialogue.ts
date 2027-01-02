/**
 * Talking and reading (playtest round 1): what someone says, a line at a time in a box at the
 * bottom of the screen, and the text of a tome or note as it is picked up, on a page of its own.
 * The world goes on while someone talks, the investigator standing to listen, and a blow landing on
 * them ends the talk (playtest round 7); it stands still while a page is read (main.ts). E, Enter or
 * Space (pad A) goes on; Esc (pad B) closes. A merchant's last line goes on to their wares (shopMenu.ts). 2026-12-24: who speaks and
 * what a page is called stand in the titling face, a page is set as it was printed, and the key that goes on is drawn as a key.
 *
 * 2026-12-28 (docs/OUTSIDENESS.md 5.1): when they have finished, what the investigator can say stands below their last line (ui/replies.ts draws
 * it and takes it by hand; systems/answers.ts says what can be said, and does what is). What they say to it is said the same way, and the list
 * stands again, until he leaves; whoever has nothing to ask or be asked ends as they always have. A line may be nobody's voice: what the
 * investigator sees, set as his own words, or a sheet held up, drawn as one, in a hand (data/speech.ts `seen`, `sheet`); and somebody may hand
 * over a page, which opens like the game's other papers and lies in the journal afterwards.
 */

import { deviceInUse } from '../core/device';
import { captionSize } from './captions';
import { story, t } from '../core/i18n';
import { wordMoments } from '../core/pace';
import type { HandedPage } from '../data/asks/types';
import { DOCUMENTS, documentSkin } from '../data/documents';
import { LEAN } from '../data/outside';
import { replyKey } from '../data/outsideKeys';
import { speakerDef } from '../data/speakers';
import { mannerOf, plain, shown, spokenAs, unmarked, type Manner } from '../data/speech';
import { RUN } from '../systems/runSetting';
import { answer, openAsks, type Open, type Row } from '../systems/answers';
import { paper } from './skins/paper';
import { tome } from './skins/tome';
import { spokenFor } from '../data/speechLines';
import type { Interactable } from '../systems/checkpoints';
import { firstPaled } from '../systems/book';
import { palingLine, type PageLine } from '../systems/bookWords';
import type { WrongPage } from '../data/wrongs';
import { isMarked, rowSeen, wrongLetter, wrongPaper, wrongRow } from '../systems/wrongThings';
import type { Game } from '../systems/components';
import { calledNow } from '../systems/known';
import { hisParting } from '../systems/tallManSays';
import { writePaling } from './bookPage';
import { button, createScreen, el, type Page, type Screen } from './menuKit';
import { keyLayout } from '../core/bindings';
import { allPads, handKey } from '../core/pads';
import { PAD_BUTTON } from '../core/padMap';
import { sendToPad } from '../core/rumble';
import { glyph } from './glyphs';
import { createHeldWords } from './heldWords';
import { handOf, loadHands, OWN, stray } from './hands';
import { HIS_INK } from './hisHand';
import { writeParagraph } from './hisPages';
import { reducedMotion } from './menuFx';
import { fades } from './menuParts';
import { createReplies } from './replies';
import { moreAt } from './scrollCue';
import { shadeGround } from './softShade';

export interface Dialogue {
  readonly open: boolean;
  readonly talking: boolean; // someone speaking: the world goes on
  readonly reading: boolean; // a page read: the world stands still
  readonly wordsFrom: number; // where the words of a talk begin on the screen (0 its upper edge, 1: there are none), for the camera (render/talkTilt.ts)
  /** The investigator speaks to whoever stands before them (main.ts, before the step that opens the talk): one whose name nobody has told them is called what one sees of them, until they say it. */
  meets(who: Interactable | null): void;
  readonly struck: boolean; // a blow ended the last talk: whoever was talking has to dodge at once, and no press of theirs is held back (main.ts)
}

/** The words of a line (what a space that never breaks holds together is one). */
const words = (text: string): string[] => text.split(/[^\S\u00A0]+/).filter(Boolean);
/** A style string as an object (for `Object.assign` onto an element's style). */
const parse = (css: string): Record<string, string> => Object.fromEntries(css.split(';').filter(Boolean).map((d) => d.split(':') as [string, string]).map(([k, v]) => [k.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), v]));

/** What stands before a name and is no name: whoever says "Major" has not said who they are. */
const STYLES = new Set(['The', 'Old', 'Major', 'Sir', 'Father', 'Doctor', 'Miss', 'Captain', 'Judge']);
/** Whether `line`, as it is written, says `name` or a part of it that is a name. */
export const saysName = (line: string, name: string): boolean => {
  const parts = new Set(name.split(' ').filter((w) => !STYLES.has(w)));
  return plain(line).split(/[^\p{L}'-]+/u).some((w) => parts.has(w));
};

const advances = (code: string): boolean => code === keyLayout.interact;

/** An element of the look `kind` (ui/menuCss.ts: TALK), added to `parent`. */
const part = (parent: HTMLElement, kind: string, text = '', tag: keyof HTMLElementTagNameMap = 'div', css = ''): HTMLElement => Object.assign(el(parent, tag, text, css), { className: kind });

/** A choice taken by the key that talks and takes, that key drawn before its words. */
function act(parent: HTMLElement, text: string, run: () => void): HTMLButtonElement {
  const b = button(parent, text, run);
  b.className = 'quiet act';
  part(b, deviceInUse() === 'pad' ? 'pad' : '', glyph('interact'), 'kbd');
  return b;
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
export function showDocument(name: string, label = t('talk.putAway'), wrong: WrongPage | null = null): boolean {
  const doc = DOCUMENTS[name];
  const skin = doc ? documentSkin(doc) : 'plain';
  if (skin === 'plain') return false;
  const screen = skin === 'tome' ? bookScreen() : letterScreen();
  screen.show(documentPage(name, () => screen.close(), label, wrong));
  return true;
}

/** What the talk is given of the game around it (main.ts): how strongly a pad shakes (Settings › Vibration, 0..1; 0 where it is not told), and the sound of a pen. */
export interface TalkHands {
  vibration?(): number;
  pen?(): void;
  paler?(): void; // the same, from the other side of the sheet: something was well said, and a line has gone pale
}

/** A line as it is shown: a performed one without its [tags], one that nobody speaks without its mark, any other as it stands. */
const wordsShown = (line: string): string => (mannerOf(line) !== 'said' ? shown(unmarked(line)) : line.includes('[') ? shown(line) : line);

/** The words written on a sheet: in English as they were written, a word in capitals among them, which is drawn underlined; else the translation's. */
function written(line: string): string {
  const words = wordsShown(line);
  const told = story(words);
  return told === words ? plain(unmarked(line)) : told;
}
const LOUD = /\p{Lu}{2,}/u;

const READS = 17; // letters and marks a second somebody reads what is seen, or stands on a sheet
const REST = 900; // ms after the last word before what can be said stands below it by itself
const SHAKE = { every: 60, strong: [0.08, 0.42], weak: [0.2, 0.7], ms: 110 } as const; // the pad under the hardest reply, from its first moment to its last

/** The first of the answers that are remembered: whether none is yet, in this journey. */
const ANSWERS = replyKey('', '', '').split(':')[0] + ':';
const answeredEver = (g: Game): boolean => [...(g.overworld?.told ?? [])].some((k) => k.startsWith(ANSWERS));

/** Which way the companion's stick (or D-pad) is held, while there is one: they may move the light, and take nothing (docs/COOP.md). */
function companionsWay(g: Game): -1 | 0 | 1 {
  if (!g.coop) return 0;
  const pad = allPads().find((p) => p.key !== handKey())?.reading;
  const y = pad?.axes[1] ?? 0;
  if (y < -0.6 || pad?.buttons[PAD_BUTTON.up]?.pressed) return -1;
  return y > 0.6 || pad?.buttons[PAD_BUTTON.down]?.pressed ? 1 : 0;
}

export function createDialogue(g: Game, hands: TalkHands = {}): Dialogue {
  loadHands();
  const talk = createScreen(8, 'transparent', 'left:50%;bottom:15%;transform:translateX(-50%);width:min(calc(720px * clamp(1, var(--caption, 1), 1.4)),92vw);padding:14px 18px;isolation:isolate', true, true); // no box: the words stand on the world (round 30); and larger words have the wider page, not one line more of it
  const read = createScreen(8, '#050506cc'); // borderless Obsidian Veil mist for plain reading sheets

  const held = createHeldWords(g); // what is seen while the answer that ends a road is held (2026-12-29)

  /** Closes the talk, and whoever is speaking is cut off (the voices). */
  const leave = (): void => {
    stopSaying();
    list.close();
    list.attend(false);
    held.clear();
    talk.close();
    g.events.emit('Silenced', {});
  };

  /** The line being said: its words as drawn, how many are said, and what will say the rest. */
  let spans: HTMLSpanElement[] = [];
  let said = 0;
  let from = 1; // where the words begin on the screen
  let timer = 0;
  let resting = 0; // the breath after the last word
  let frame = 0;
  let current = '';
  let whole = 0; // when its last word was said (0: not yet)
  let ended: () => void = () => undefined; // what its last word brings
  const stopSaying = (): void => {
    clearTimeout(timer);
    clearTimeout(resting);
    cancelAnimationFrame(frame);
    [said, spans, current, whole] = [0, [], '', 0];
  };
  /** Says the line's words at `moments` (seconds from now). */
  const begin = (moments: readonly number[]): void => {
    const t0 = performance.now();
    cancelAnimationFrame(frame);
    const tick = (): void => {
      const t = (performance.now() - t0) / 1000;
      while (said < spans.length && (moments[said] ?? 0) <= t) Object.assign(spans[said++].style, parse(SAID));
      if (said < spans.length) frame = requestAnimationFrame(tick);
      else {
        whole = performance.now();
        ended();
      }
    };
    tick();
  };

  g.events.on('Speaking', ({ text, curve, rate }) => {
    if (!talk.open || text !== current) return;
    clearTimeout(timer);
    begin(wordMoments(spans.map((s) => s.textContent ?? ''), curve, rate)); // by where the voice sounds in the recording: as it is said
  });

  let rows: readonly Row[] = []; // the list that stands
  let taken: (row: Row) => void = () => undefined; // what taking a line of it does, in the talk that is open
  let onward: () => void = () => undefined; // the line goes on
  let shaken = 0;
  let struck = false;
  /** What can be said, and the hands that say it. */
  const list = createReplies({
    take: (k) => taken(rows[k]!),
    latch: () => RUN.latch,
    words: () => ({ hold: t('talk.hold'), again: t('talk.again') }),
    onward: () => talk.open && onward(),
    other: () => companionsWay(g),
    runs(k, share) {
      const what = rows[k]?.shows;
      if (!what) return;
      if (what !== 'turnings') held.run(what, share, panelOf(talk));
      g.events.emit('Holding', { what, share });
    },
    tremble(share) { // straight to the pad: the game's own rumble is held off for as long as a talk is open (main.ts)
      const gain = deviceInUse() === 'pad' ? Math.max(0, Math.min(1, hands.vibration?.() ?? 0)) : 0;
      const now = performance.now();
      if (share === null) return void (shaken && ((shaken = 0), sendToPad(0, 0, 0)));
      if (!gain || now - shaken < SHAKE.every) return;
      shaken = now;
      const at = ([from, to]: readonly [number, number]): number => gain * (from + (to - from) * share) * (0.72 + 0.28 * Math.random()); // (a hand that shakes does not shake evenly)
      sendToPad(at(SHAKE.strong), at(SHAKE.weak), SHAKE.ms);
    },
  });

  let before: Interactable | null = null; // who stood there as the investigator spoke
  g.events.on('Talked', ({ npc, name, title, lines, page: handed, voice, rumor, shop }) => {
    g.sheltered = true; // at once: a talk may open within a step, and the rest of that step must hold the investigator safe too (main.ts syncs it again at the next)
    const speaker = spokenAs(npc, voice);
    let telling: readonly string[] = lines; // what is said now, a line at a time, and which of them
    let i = 0;
    let handing: HandedPage | undefined = handed; // handed over when it has been said
    let lists = false; // what can be said stands below the last line
    let over = false; // what was said was the last of it: there is something to go and do now
    let note: 'talk.written' | 'talk.paled' | null = null; // "It is written down." stands with it: the first answer of the journey that is remembered; or that a line of the page has gone pale, the first time one does
    let paling: PageLine | null = null; // ...and the line itself, whenever an answer has taken something out of one: its ink goes while one looks
    let sheetUp = false; // the sheet is up already: drawn again, it does not come up again
    let stranger = before?.unnamed && before.id === npc ? before.name : ''; // what they are called until they have said their name
    before = null;
    const put = new Set<string>(); // what they have asked in this talk: asked once
    const notHis: { row: Row | null; then: readonly string[]; taken: boolean } = { row: null, then: [], taken: false }; // the line that is not his, if there is one
    struck = false;
    hide(false);
    list.close();
    list.attend(true);

    const last = (): boolean => i >= telling.length - 1;
    const manner = (): Manner => mannerOf(telling[i] ?? '');
    /** Whether a voice may still be saying this line: its last word begins a moment before it ends. */
    const speaking = (): boolean => manner() === 'said' && (!whole || performance.now() - whole < 1500);
    /** Whether the talk goes on once these lines are said. */
    const goesOn = (): boolean => !!handing || (!over && openAsks(g, npc).rows.length > 0);
    /** What they ask, if they ask something and have not in this talk: said on after their other lines. */
    const asking = (): readonly string[] => {
      const q = openAsks(g, npc).question;
      if (!q || put.has(q.id)) return [];
      put.add(q.id);
      return q.asks;
    };

    const line = (): void => {
      stopSaying();
      sheetUp = false;
      ended = () => undefined;
      current = manner() === 'said' ? wordsShown(telling[i]!) : '';
      if (stranger && saysName(telling[i]!, name)) stranger = '';
      if (telling[i]) g.events.emit('LineUp', { npc, text: telling[i]! });
    };
    const say = (): void => {
      const text = wordsShown(telling[i]!);
      const reads = 0.5 + text.length / READS;
      if (last() && !handing && goesOn()) ended = () => void (resting = window.setTimeout(next, REST));
      if (manner() === 'said') {
        g.events.emit('Said', { speaker, text });
        timer = window.setTimeout(() => text === current && begin(wordMoments(words(story(text)), null, 1, spokenFor(speaker, text))), LATE); // no voice came: said by the clock (the words shown, in the language chosen; the voice is the English line's)
      } else if (manner() === 'seen') begin(wordMoments(spans.map((s) => s.textContent ?? ''), null, 1, reads * 0.7));
      else timer = window.setTimeout(() => ended(), reads * 1000); // a sheet is all there at once: it is read
    };
    /** Says `more`, or goes on at once where there is nothing to say. */
    const tell = (more: readonly string[]): void => {
      lists = false;
      if (!more.length) return after();
      const voiced = speaking();
      [telling, i] = [more, 0];
      if (voiced && manner() !== 'said') g.events.emit('Silenced', {}); // a voice that has not ended does not go on over what is only seen
      line();
      draw();
      say();
    };
    /** Their lines are said: a page is handed over, or what can be said stands below them, or the talk is over. */
    const after = (): void => {
      if (handing) {
        const page = handing;
        const noted = (!note && !paling) || !!panelOf(talk)?.querySelector?.('.talk-note'); // (an answer with a page and no words: what is written down stands with what they say after it)
        handing = undefined;
        stopSaying();
        hide(true);
        return letterScreen().show(handedPage(page, npc, () => {
          letterScreen().close();
          hide(false);
          if (noted) note = paling = null;
          tell(asking());
        }, t('talk.putAway'), (e) => void list.keys(e)));
      }
      if (over) return finish(false);
      const more = asking();
      if (more.length) return tell(more);
      const open = openAsks(g, npc);
      if (!open.rows.length) return finish(!!shop);
      stand(open);
    };
    /** The line that asks a trader for their wares, if one stands: the light rests there, so that E, E, E still ends at the wares, as it always has. */
    const trades = (): number => rows.findIndex((r) => r.kind === 'trade');
    /** What can be said stands below the last line. */
    /** Among what he could ask there is a line this once that is not his (systems/wrongThings.ts): never the first or the last, and never where they have asked him something. */
    const withAnother = (open: Open): readonly Row[] => {
      const asks = open.rows.filter((r) => r.kind === 'ask').length;
      const reply = open.question || asks < 2 || notHis.taken ? null : wrongRow(g, npc);
      if (!reply) return open.rows;
      rowSeen(g, npc);
      notHis.row = { kind: 'ask', id: reply.id, say: reply.say, asked: false, held: false, hold: 0 };
      notHis.then = reply.then;
      const at = open.rows.findIndex((r) => r.kind === 'ask') + 1;
      return [...open.rows.slice(0, at), notHis.row, ...open.rows.slice(at)];
    };
    const stand = (open: Open): void => {
      clearTimeout(resting);
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      rows = withAnother(open);
      lists = true;
      stranger = ''; // (whoever never says it is known by it from here on, as the journal has it)
      const at = open.leans ? rows.findIndex((r) => r.id === open.leans!.id && r.kind === 'reply') : -1;
      list.open(
        rows.map((r) => ({ say: story(r.say), asked: r.asked, hold: r.hold, trembles: !r.shows && r.hold >= LEAN.last.other, ...(r === notHis.row && isMarked() && { ink: HIS_INK.marked }) })),
        { rest: trades() < 0 ? rows.length - 1 : trades(), lean: at < 0 ? null : { at, after: open.leans!.after * 1000, back: LEAN.after * 1000 } },
      );
      draw();
    };
    taken = (row) => {
      if (row === notHis.row) { // he says it, they look at him, and nothing comes of it
        notHis.taken = true;
        return tell(notHis.then);
      }
      if (row.kind === 'leave' && openAsks(g, npc).question) g.events.emit('RatherNot', { who: npc });
      const parting = row.kind === 'leave' ? hisParting(g, npc) : [];
      if (parting.length) return void ((over = true), tell(parting)); // (the tall man, to whoever goes without an answer the first time)
      if (row.kind === 'trade' || row.kind === 'leave') return finish(row.kind === 'trade' || trades() < 0); // (where they have asked something no line asks for the wares: whoever will not say goes on to them)
      const first = !answeredEver(g);
      const got = answer(g, npc, row);
      if (!talk.open) return; // (it ended the dream: the scene has the screen)
      note = got.eased ? (firstPaled(g) ? 'talk.paled' : null) : first && answeredEver(g) ? 'talk.written' : null; // (what is taken out of a line is not written down)
      paling = got.eased ? palingLine(g) : null;
      if (got.eased) hands.paler?.();
      else if (note) hands.pen?.();
      handing = got.page;
      over = !!got.over;
      if (over) return tell(got.lines);
      tell(handing ? got.lines : [...got.lines, ...asking()]);
    };

    /** The talk's page, drawn as it stands now; what moves to make room goes there and does not jump. */
    const draw = (): void => {
      const was = headsOf(talk);
      talk.show(page);
      from = settle(talk, was);
    };
    const page: Page = {
      back: leave,
      keys(e) {
        if (!list.keys(e) && !lists) fresh(e, next);
      },
      moves: (by) => list.move(by),
      frame(now, pad) {
        if (panelOf(talk)?.style?.getPropertyValue?.('--fit') === '') from = settle(talk, null); // (drawn again: the other device was picked up)
        list.frame(now, pad);
      },
      build(p) {
        const how = manner();
        part(p, 'talk-shade', '', 'div', `background:${shadeGround(0.8)}`);
        part(p, 'talk-shade near', '', 'div', `background:${shadeGround(lists || how === 'seen' ? 0.66 : 0.52)}`); // (whoever speaks, and what every line begins with, stand at the left, where the wide dark has thinned already: a lit wall behind them leaves nothing to read; darkest under thin slanted words)
        part(p, `talk-name${how === 'said' ? '' : ' mute'}`, stranger || story(name));
        part(p, `talk-title${how === 'said' ? '' : ' mute'}`, story(title), 'div', stranger && 'visibility:hidden'); // (its room is kept: the name does not jump as it is learnt)
        const all = said; // a page drawn again keeps what was said, still; and where the list stands, the line above it is said
        if (how === 'sheet') {
          spans = [];
          drawSheet(p, written(telling[i]!), npc, sheetUp || lists);
          sheetUp = true;
        } else {
          const para = part(p, `talk-line${how === 'seen' ? ' seen' : ''}`, '', 'div', `font-size:calc(${captionSize(how === 'seen' ? 20 : 19)} * var(--fit, 1))`);
          spans = words(story(wordsShown(telling[i] ?? ''))).map((w, k) => {
            if (k) para.append(' ');
            const s = el(para, 'span', w, `${UNSAID};${lists || k < all ? SAID : ''}`);
            if (k < all) s.style.transition = 'none';
            return s;
          });
          if (lists) said = spans.length;
        }
        const inHand = `font-family:${handOf(OWN).face};font-size:calc(${captionSize(18 * handOf(OWN).size)} * var(--fit, 1))`;
        if (paling) writePaling(part(p, `talk-note${lists ? ' still' : ''}`, '', 'div', inHand), paling, lists);
        if (note) part(p, `talk-note${lists ? ' still' : ''}`, t(note), 'div', inHand);
        if (lists) return list.draw(p);
        const row = part(p, 'talk-foot');
        part(row, 'talk-count', telling.length > 1 ? `${i + 1} / ${telling.length}` : '');
        act(row, !last() || goesOn() ? t('talk.goOn') : shop ? t('talk.trade') : t('talk.leave'), next);
      },
    };
    const next = (): void => {
      if (lists) return;
      if (last()) return after();
      note = paling = null;
      const voiced = speaking();
      i++;
      if (voiced && manner() !== 'said') g.events.emit('Silenced', {});
      line();
      draw();
      say();
    };
    onward = next;
    /** The talk is over: a rumour is handed over as a note, and at a trader's their wares follow. */
    const finish = (wares: boolean): void => {
      leave();
      const end = (): void => {
        read.close();
        notePaper.screen?.close();
        if (wares && shop) g.events.emit('Trade', { shop, name }); // a merchant's wares follow the optional note
      };
      const fromNobody = rumor || struck ? null : wrongLetter(g); // (they have not said that they had one)
      const says = rumor?.text ?? fromNobody;
      if (!says) return end();
      letterScreen().show({
        back: end,
        keys: (e) => fresh(e, end),
        build(p) {
          part(p, 'page-kind', rumor ? t('talk.from', { name: story(name) }) : '\u00a0');
          part(p, 'page-name', t('talk.rumour'), 'h1');
          const text = el(part(p, 'page-text', '', 'div', `font-size:${captionSize(18.5)}`), 'p', story(says));
          if (!rumor && isMarked()) text.className = 'not-so';
          act(p, t('talk.putAway'), end);
        },
      });
      if (rumor) g.events.emit('RumorRead', { npc, boss: rumor.boss });
    };
    if (!handing) telling = [...lines, ...asking()];
    line();
    talk.show(page);
    from = settle(talk, null);
    say();
  });

  g.events.on('Ending', () => talk.open && leave()); // (2026-12-29: an answer can bring it, and its scene does not begin behind a talk)

  /** The words of the talk out of sight while a page is read over them. */
  const hide = (on: boolean): void => {
    if (talk.root) talk.root.style.visibility = on ? 'hidden' : '';
  };

  g.events.on('Hit', (e) => {
    if (e.target !== g.player.id || e.damage <= 0 || !talk.open) return;
    struck = true;
    leave(); // no one talks on through a blow, and nothing half held is said
  });

  g.events.on('Read', ({ name }) => {
    const doc = DOCUMENTS[name];
    if (!doc) return;
    g.sheltered = true; // at once, as for a talk: a page opened within a step holds the investigator safe for the rest of it
    const wrong = wrongPaper(g, name); // (asked once, as it is opened)
    if (!showDocument(name, undefined, wrong)) read.show(documentPage(name, () => read.close(), t('talk.putAway'), wrong));
  });

  return {
    get open() {
      return talk.open || read.open || !!notePaper.screen?.open || !!tomeBook.screen?.open;
    },
    get talking() {
      return talk.open;
    },
    get wordsFrom() {
      return talk.open ? from : 1;
    },
    get reading() {
      return read.open || !!notePaper.screen?.open || !!tomeBook.screen?.open;
    },
    meets(who) {
      before = who?.unnamed ? { ...who, name: calledNow(g, who.id) ?? who.name } : null;
    },
    get struck() {
      return struck;
    },
  };
}

/**
 * The keys that go on, or put a page away: E, and Space or Enter, which would otherwise press the focused button. A held key is no press:
 * a Space held to sprint as the investigator walks onto a note opens it with Space still down, and the button took that Space on
 * its release, so the note closed the moment the key was let go. Such keys are taken here, and only a fresh press does `run`.
 */
function fresh(e: KeyboardEvent, run: () => void): void {
  if (!advances(e.code) && e.code !== 'Space' && e.code !== 'Enter') return;
  e.preventDefault(); // the focused button must not take the key as its press
  if (!e.repeat) run(); // a repeat is a key still held (one down from before the page opened repeats too)
}

/** Whether a body that scrolls has more below what it shows. */
const moreBelow = (body: HTMLElement): boolean => /below|both/.test(moreAt(body.scrollTop, body.clientHeight, body.scrollHeight));

/**
 * A page somebody handed over (data/asks/types.ts), in their hand; `back` puts it away, and `heard` is told of every key pressed on it. While there
 * is more of it than it shows, the same key reads on and only then puts it away: how a letter ends is what it was written for, and whoever
 * reads by one key would never have seen it.
 */
export function handedPage(page: HandedPage, who: string, back: () => void, label = t('keys.back'), heard?: (e: KeyboardEvent) => void): Page {
  const hand = handOf(who);
  let body: HTMLElement | undefined;
  const on = (): void => {
    if (!body || !moreBelow(body)) return back();
    body.scrollBy({ top: body.clientHeight * 0.8, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };
  return {
    back,
    wide: 720,
    keys: (e) => {
      heard?.(e);
      fresh(e, on);
    },
    build(p) {
      part(p, 'page-kind', t('talk.from', { name: story(speakerDef(who)?.name ?? '') }));
      part(p, 'page-name', story(page.title), 'h1');
      const text = part(p, 'page-text by-hand scroll', '', 'div', `font-family:${hand.face};font-size:${captionSize(17 * hand.size)}`);
      for (const para of page.text) el(text, 'p', story(para));
      fades(text); // (a long letter is read on by the arrows, the wheel or the stick, too)
      body = text;
      const key = act(p, label, on);
      const tell = (): void => {
        const words = key.childNodes?.[0];
        if (words) words.textContent = moreBelow(text) ? t('talk.goOn') : label;
      };
      text.addEventListener('scroll', tell, { passive: true });
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(tell).observe(text); // (it is as long as its hand is large, and the hand may come late)
    },
  };
}

/** The same from the journal, on the burnt paper it lay on. */
export function showHanded(page: HandedPage, who: string, label = t('talk.putAway')): void {
  const screen = letterScreen();
  screen.show(handedPage(page, who, () => screen.close(), label));
}

/** A sheet held up: a leaf of paper a little aslant, and what is written on it, all there at once; `still`: it is up already. A word in capitals is underlined. */
function drawSheet(parent: HTMLElement, text: string, who: string, still: boolean): void {
  const hand = handOf(who);
  const leaf = part(parent, still ? 'talk-sheet still' : 'talk-sheet'); // (what it is seen against; the paper itself is cut out of what is written on)
  const said = part(leaf, 'written', '', 'p', `font-family:${hand.face};font-size:calc(${captionSize(19 * hand.size)} * var(--fit, 1))`);
  words(text).forEach((w, k, all) => {
    if (k) said.append(' ');
    const loud = LOUD.test(w);
    const begins = !k || /[.!?…]["')\]]*$/.test(all[k - 1]!); // (a sentence's first word keeps its capital)
    el(said, loud ? 'u' : 'span', loud ? (begins ? w[0]! + w.slice(1).toLowerCase() : w.toLowerCase()) : w, stray(hand, k));
  });
}

const panelOf = (talk: Screen): HTMLElement | null | undefined => talk.root?.querySelector<HTMLElement>('[data-menu]:not([data-ghost])');
/** Where who speaks, and what they said last, stand on the screen. */
type Heads = { top: number; height: number }[];
const HEADS = '.talk-name,.talk-title,.talk-line,.talk-sheet';
const heads = (talk: Screen): HTMLElement[] => [...(talk.root?.querySelectorAll<HTMLElement>(`[data-menu]:not([data-ghost]) :is(${HEADS})`) ?? [])];
const headsOf = (talk: Screen): Heads => heads(talk).map((h) => h.getBoundingClientRect()).map(({ top, height }) => ({ top, height }));

/** Where the first of them begins, as a part of the screen's height. */
const wordsBegin = (talk: Screen): number => (headsOf(talk)[0]?.top ?? innerHeight) / (innerHeight || 1);

/**
 * The page settles: whatever does not fit is set smaller until it does (the longest answers in the largest captions in a small window), and what
 * stood there before goes to its new place gently, as the list comes in below it. Gives where the words now begin (0 the screen's upper edge, 1: nowhere).
 */
function settle(talk: Screen, was: Heads | null): number {
  const panel = panelOf(talk);
  if (!panel?.style?.setProperty) return 1;
  delete panel.dataset.brief;
  const lists = !!panel.querySelector('.sayings');
  const steps = lists ? ([['', 0.8], ['line', 0.75], ['bare', 0.5]] as const) : ([['', 0.5]] as const); // smaller; then their last line to two lines of it; then the list alone
  const sheet = panel.querySelector<HTMLElement>('.talk-sheet .written');
  if (sheet) sheet.style.width = '';
  fitting: for (const [brief, least] of steps) {
    if (brief) panel.dataset.brief = brief;
    for (let k = 20; k >= least * 20; k--) {
      panel.style.setProperty('--fit', String(k / 20));
      if (panel.offsetTop >= 6) break fitting;
    }
  }
  if (sheet) { // the leaf is as wide as what is written on it, however its lines broke
    const [left, right] = [...sheet.children].map((w) => w as HTMLElement).reduce(([l, r], w) => [Math.min(l, w.offsetLeft), Math.max(r, w.offsetLeft + w.offsetWidth)], [Infinity, 0]);
    const { paddingLeft, paddingRight } = getComputedStyle(sheet);
    sheet.style.width = `${Math.ceil(right - left + parseFloat(paddingLeft) + parseFloat(paddingRight)) + 1}px`;
  }
  const begins = wordsBegin(talk); // (before anything is set moving)
  if (!was?.length || reducedMotion()) return begins;
  const scale = panel.offsetHeight ? panel.getBoundingClientRect().height / panel.offsetHeight : 1;
  heads(talk).forEach((h, k) => {
    const by = was[k] ? (was[k].top - h.getBoundingClientRect().top) / (scale || 1) : 0;
    if (Math.abs(by) > 1) h.animate?.([{ transform: `translateY(${by.toFixed(1)}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,.84,.3,1)' });
  });
  return begins;
}

/** A tome's or note's text on a page; `back` closes it. `wrong`: a sentence of it that is another this once (systems/wrongThings.ts). */
export function documentPage(name: string, back: () => void, label = t('keys.back'), wrong: WrongPage | null = null): Page {
  const doc = DOCUMENTS[name];
  return {
    back,
    keys: (e) => fresh(e, back),
    build(p) {
      const bound = doc?.kind === 'tome';
      part(p, 'page-kind', t(bound ? 'read.tome' : 'read.note'));
      part(p, 'page-name', story(name), 'h1');
      const text = part(p, bound ? 'page-text initial' : 'page-text', '', 'div', `font-size:${captionSize(18.5)}`); // (2026-12-08: a tome or a note ignored the caption size)
      for (const para of doc?.text ?? []) writeParagraph(text, para, wrong);
      act(p, label, back);
    },
  };
}
