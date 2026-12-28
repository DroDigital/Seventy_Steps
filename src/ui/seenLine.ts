/**
 * What the investigator sees of what he has just done (2026-12-28; data/quests.ts `seen`): a few sentences, written and never spoken, on the low
 * line of the screen where a place found says its words (ui/hud.ts). They are longer than anything else that is read while the game goes on,
 * so they stand for as long as they take to read, and one waits until what is already being read has been. Pure: no DOM.
 */

export const SEEN_LINE = Object.freeze({
  base: 3000, // ms any of them stands
  word: 250, // and for each of its words
  fadeIn: 500,
  fadeOut: 1200,
});

/** The ms these words stand for, their coming and going with them. */
export const seenFor = (text: string): number => SEEN_LINE.base + SEEN_LINE.word * text.split(/\s+/).filter(Boolean).length;

export interface SeenLines {
  /** Something was seen. */
  say(text: string): void;
  /** Once a frame, on the notices' own clock: `free`, whether nothing else is being read now. What is to be written on the screen now, once each time, else null. */
  step(now: number, free: boolean): string | null;
  /** Whether one stands, or waits to: nothing that must be read is said over it meanwhile. */
  readonly busy: boolean;
  /** Of the one that stands. */
  opacity(now: number): number;
  /** All of it goes: a death, a fall. */
  clear(): void;
}

export function createSeenLines(): SeenLines {
  let waiting: string[] = [];
  let [at, stands] = [0, 0]; // when the one that stands was put up, and for how long (0: none does)
  return {
    say: (text) => void (text && waiting.push(text)),
    step(now, free) {
      if (stands && now - at >= stands) stands = 0;
      if (stands || !free || !waiting.length) return null;
      const text = waiting.shift()!;
      [at, stands] = [now, seenFor(text)];
      return text;
    },
    get busy() {
      return stands > 0 || waiting.length > 0;
    },
    opacity(now) {
      const [age, left] = [now - at, at + stands - now];
      return stands ? Math.min(1, Math.max(0, Math.min(age / SEEN_LINE.fadeIn, left / SEEN_LINE.fadeOut))) : 0;
    },
    clear() {
      waiting = [];
      stands = 0;
    },
  };
}
