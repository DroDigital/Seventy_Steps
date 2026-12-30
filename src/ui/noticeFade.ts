/**
 * How long a notice stands (round 58): the line in the middle of the screen that says a door is sealed, a place is closed, a parry landed.
 * It was up for 1.1 s and gone in the last 0.3, too brief to read the longer ones; then it stood too long, and now it stands half as long as it first did. It comes in quickly, stands in full for as long as its
 * words take to read, and then fades out slowly. Pure numbers and words; ui/hud.ts sets the clock on and draws it.
 */

export const NOTICE = Object.freeze({
  base: 800, // ms a notice stands in full, however short (round 58, asked: half as long as it was, 1600)
  read: 27.5, // and each character's worth of reading beyond that (55)
  max: 4000, // the longest it stands in full (8000)
  fadeIn: 180, // ms to appear
  fadeOut: 850, // ms to fade away after it has stood (1700)
  queued: 3, // notices kept waiting while one stands (those that must be read wait beside them: `say`)
  frame: 1000, // the most ms that one frame takes of a notice's time: a window out of sight draws none, and the notice that stood as it was left is still to be read
  aside: 500, // ms from what a screen says behind itself to its being put away, for that to be shown after it (`createAside`)
});

const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
const smooth = (t: number): number => { const c = clamp(t); return c * c * (3 - 2 * c); };

/** The ms a notice of these words stands in full. */
export const noticeHold = (text: string): number => Math.min(NOTICE.max, NOTICE.base + NOTICE.read * text.length);

/** Its opacity `age` ms after it was put up, having stood `hold` ms in full: in over a moment, out slowly after. */
export function noticeOpacity(age: number, hold: number): number {
  if (!(age >= 0)) return 0;
  if (age < hold) return smooth(age / NOTICE.fadeIn);
  return 1 - smooth((age - hold) / NOTICE.fadeOut);
}

/** Whether it has gone from the screen altogether. */
export const noticeGone = (age: number, hold: number): boolean => age >= hold + NOTICE.fadeOut;

/** Visual motion state for a world/combat notice: subtle opacity, ink-blur dissolve, and vertical drift. */
export interface NoticeMotion {
  opacity: number;
  blur: number; // px
  y: number; // px offset
}

/** Smooth ink-dissolve motion `age` ms after appearance over `hold` ms. */
export function noticeMotion(age: number, hold: number): NoticeMotion {
  if (!(age >= 0) || age >= hold + NOTICE.fadeOut) return { opacity: 0, blur: 4, y: -4 };
  if (age < NOTICE.fadeIn) {
    const p = smooth(age / NOTICE.fadeIn);
    return { opacity: p, blur: (1 - p) * 4.5, y: (1 - p) * 5 };
  }
  if (age < hold) return { opacity: 1, blur: 0, y: 0 };
  const out = smooth((age - hold) / NOTICE.fadeOut);
  return { opacity: 1 - out, blur: out * 5, y: -out * 4.5 };
}

/** The line in the middle of the screen as a clock: what is up, what waits, and when each is to go. `put` writes the words on the screen (a button named in them filled in), as they are to `look`, and says what it wrote. */
export interface NoticeBoard<Look = unknown> {
  /**
   * A notice said at `now` ms: shown at once if nothing stands in full, else kept waiting; said again while it is up, it stands afresh and is not shown twice.
   * With `NOTICE.queued` waiting already it is dropped, unless it is one that `must` be read: such a one always waits its turn, and for a screen it can
   * be read on (2026-12-28: a horror's fall says its star-stone, its relic, its Echoes and the favour done before the one line that names the next
   * favour, and that was the one lost; and at a lit door the talk opened over it).
   * `stead`: it answers a press of the hand (2026-12-30, the oil chosen for the lantern), and so waits for nothing: it takes the place of the last such
   * answer, however fast they are pressed; and what it finds up besides, that has not stood its time, comes up again after it.
   */
  say(text: string, now: number, must?: boolean, look?: Look, stead?: string): void;
  /**
   * Takes the next that waits, once the one up has stood in full. `seen`: whether a notice can be read on the screen now. While it cannot (a talk, a
   * menu, a veil, a death), one that must be read is laid aside until it can; the rest run their course unread.
   */
  step(now: number, seen?: boolean): void;
  /** 0..1 at `now`. */
  opacity(now: number): number;
  /** Smooth fade-in/out opacity, blur, and vertical drift at `now`. */
  motion(now: number): NoticeMotion;
  /** What is up goes at once, and what waits is dropped, but for what must be read and has not been (a death, a fall: round 58: a long notice outlasts the fall and came back after the waking). */
  clear(now: number): void;
}

/**
 * The notices' own clock, in ms, set on once a frame by the page's. It stands while any screen is open over the world (`stands`), so that what was said
 * is read after it: a favour's pay is handed over in the talk at the door, and was said behind it; and a relic's card opens by itself within seconds of a
 * horror's fall, over the star-stone that the same fall had just named (2026-12-28). It stands under a cutscene as well, which hides the HUD (2026-12-29).
 */
export function createNoticeClock(page: number): { readonly now: number; set(page: number, stands: boolean): void } {
  let [now, last] = [0, page];
  return {
    get now() {
      return now;
    },
    set(at, stands) {
      if (!stands) now += Math.min(at - last, NOTICE.frame);
      last = at;
    },
  };
}

/**
 * The last thing that a screen holding the world has said behind itself: the map of its markers, a find's card of the weapon taken up. It is shown as the
 * screen is put away if that was the last thing done there; said any longer ago it is stale ("press again to clear them"), and is not kept.
 */
export function createAside<Look = unknown>(): { keep(text: string, page: number, look?: Look): void; take(page: number): { readonly text: string; readonly look?: Look } | null } {
  let said: { text: string; look?: Look } | null = null;
  let at = -Infinity;
  return {
    keep(text, page, look) {
      [said, at] = [{ text, look }, page];
    },
    take(page) {
      const last = page - at <= NOTICE.aside ? said : null;
      [said, at] = [null, -Infinity];
      return last;
    },
  };
}

/**
 * What a change to a quest is said as (`hud.quest*`). Someone behind a door asks and is spoken with in one breath, and the word with them is the
 * favour's first stage: that it is new says both, and its second stage, come in the same frame, is null.
 */
export function createQuestNews(): (e: { id: string; stage: number; done: boolean }, frame: number) => 'New' | 'Updated' | 'Done' | null {
  let begun = ''; // the quest last begun, and the frame of it
  return (e, frame) => {
    if (e.done) return 'Done';
    const at = `${e.id}@${frame}`;
    if (e.stage === 0) begun = at;
    return e.stage === 0 ? 'New' : begun === at ? null : 'Updated';
  };
}

interface Said<Look> {
  text: string;
  must: boolean;
  look?: Look;
  stead?: string;
}

export function createNoticeBoard<Look = unknown>(put: (text: string, look?: Look) => string): NoticeBoard<Look> {
  const NOTHING: Said<Look> = { text: '', must: false };
  let waiting: Said<Look>[] = [];
  let up = NOTHING;
  let at = -Infinity;
  let holds = 0;
  let readable = true; // whether a notice could be read at the last step
  const show = (said: Said<Look>, now: number): void => {
    up = said;
    at = now;
    holds = noticeHold(put(said.text, said.look));
  };
  const takeDown = (now: number): void => {
    if (up.must && now - at < holds) waiting.unshift(up); // it has not stood its time: it is the first to come up again
    [up, at, holds] = [NOTHING, -Infinity, 0];
    put('');
  };
  /** The next that waits, and can be read or need not be, once the one up has stood in full. */
  const advance = (now: number): void => {
    if (now - at < holds) return;
    const next = waiting.findIndex((w) => readable || !w.must);
    if (next >= 0) show(waiting.splice(next, 1)[0]!, now);
  };
  return {
    say(text, now, must = false, look, stead) {
      if (!text) return;
      advance(now); // (what has waited goes before it, though the frame that would have taken it is still to come)
      const same = waiting.find((w) => w.text === text);
      if (same) return void (same.must ||= must);
      const age = now - at;
      if (text === up.text && !noticeGone(age, holds)) { // said again while it is up: it stands afresh at once, not twice
        up.must ||= must;
        at = now - NOTICE.fadeIn;
        return;
      }
      if (stead) {
        const again = up.stead === stead && !noticeGone(age, holds);
        if (!again && age < holds) waiting.unshift(up);
        return show({ text, must, look, stead }, again ? now - NOTICE.fadeIn : now); // (one answer gives way to the next with no fade between)
      }
      if (age >= holds && (readable || !must)) return show({ text, must, look }, now);
      if (must || waiting.filter((w) => !w.must).length < NOTICE.queued) waiting.push({ text, must, look }); // it stands in full before the next takes its place (round 19: two at once, the first was lost)
    },
    step(now, seen = true) {
      readable = seen;
      if (!seen && up.must) takeDown(now);
      advance(now);
    },
    opacity: (now) => noticeOpacity(now - at, holds),
    motion: (now) => noticeMotion(now - at, holds),
    clear(now) {
      takeDown(now);
      waiting = waiting.filter((w) => w.must);
    },
  };
}
