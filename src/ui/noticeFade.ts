/**
 * How long a notice stands (round 58): the line in the middle of the screen that says a door is sealed, a place is closed, a parry landed.
 * It was up for 1.1 s and gone in the last 0.3, too brief to read the longer ones; then it stood too long, and now it stands half as long as it first did. It comes in quickly, stands in full for as long as its
 * words take to read, and then fades out slowly. Pure numbers; ui/hud.ts holds the clock.
 */

export const NOTICE = Object.freeze({
  base: 800, // ms a notice stands in full, however short (round 58, asked: half as long as it was, 1600)
  read: 27.5, // and each character's worth of reading beyond that (55)
  max: 4000, // the longest it stands in full (8000)
  fadeIn: 180, // ms to appear
  fadeOut: 850, // ms to fade away after it has stood (1700)
  queued: 3, // notices kept waiting while one stands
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

/** The line in the middle of the screen as a clock: what is up, what waits, and when each is to go. `put` writes the words on the screen (a button named in them filled in) and says what it wrote. */
export interface NoticeBoard {
  /** A notice said at `now` ms: shown at once if nothing stands in full, else kept waiting; said again while it is up, it stands afresh and is not shown twice. */
  say(text: string, now: number): void;
  /** Takes the next that waits, once the one up has stood in full. */
  step(now: number): void;
  /** 0..1 at `now`. */
  opacity(now: number): number;
  /** Smooth fade-in/out opacity, blur, and vertical drift at `now`. */
  motion(now: number): NoticeMotion;
  /** What is up goes at once, and what waits is dropped (a death, a fall: round 58: a long notice outlasts the fall and came back after the waking). */
  clear(): void;
}

export function createNoticeBoard(put: (text: string) => string): NoticeBoard {
  const waiting: string[] = [];
  let at = -Infinity;
  let holds = 0;
  let up = '';
  const show = (text: string, now: number): void => {
    up = text;
    at = now;
    holds = noticeHold(put(text));
  };
  return {
    say(text, now) {
      if (!text || waiting.includes(text)) return;
      const age = now - at;
      if (text === up && !noticeGone(age, holds)) return void (at = now - NOTICE.fadeIn); // said again while it is up: it stands afresh at once, not twice
      if (age < holds) void (waiting.length < NOTICE.queued && waiting.push(text)); // it stands in full before the next takes its place (round 19: two at once, the first was lost)
      else show(text, now);
    },
    step(now) {
      if (waiting.length && now - at >= holds) show(waiting.shift()!, now);
    },
    opacity: (now) => noticeOpacity(now - at, holds),
    motion: (now) => noticeMotion(now - at, holds),
    clear() {
      waiting.length = 0;
      [up, at, holds] = ['', -Infinity, 0];
      put('');
    },
  };
}
