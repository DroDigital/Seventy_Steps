/**
 * The words of the dark (ui/veilWords.ts, docs/VEIL.md): the name of where we are bound and a line under it. The name is written once and by nothing
 * the browser cannot go on drawing while the page is at work; nothing that is said is snatched away; a long wait brings another line; and the water
 * hears where they stand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readSeconds, VEIL } from '../src/data/uiMood';
import { setLocale, story } from '../src/core/i18n';
import { LANGS } from '../src/data/lang';
import { ATTACK_IDS } from '../src/data/schema';
import { tipOf } from '../src/systems/deathNotes';
import { hudScaleFor, pictureBox, scaleFor } from '../src/ui/uiScale';
import { createVeilWords, leftToRead, nameSize, restsAt, type VeilWords } from '../src/ui/veilWords';
import { worldLayout } from '../src/world/placements';

type Frames = Record<string, string | number>[];
interface Node {
  style: Record<string, string>;
  dataset: Record<string, string>;
  textContent: string;
  children: Node[];
  played: { frames: Frames; ms: number; cancelled: boolean }[];
}

let made: Node[];
let clock: number;
const node = (): Node => {
  let text = '';
  const self = {
    style: { cssText: '' } as Record<string, string>, dataset: {}, children: [] as Node[], played: [] as Node['played'],
    get textContent() {
      return text + self.children.map((c) => c.textContent).join('');
    },
    set textContent(t: string) {
      [text, self.children.length] = [t, 0];
    },
    append: (...kids: (Node | string)[]) => void self.children.push(...kids.filter((k): k is Node => typeof k === 'object')),
    replaceChildren: (...kids: Node[]) => void ((self.children.length = 0), (text = ''), self.children.push(...kids)),
    setAttribute: () => undefined,
    getBoundingClientRect: () => ({ left: 100, top: 440, width: 400, height: 36 }),
    animate(frames: Frames, how: { duration: number; delay?: number }) {
      const one = { frames, ms: how.duration + (how.delay ?? 0), cancelled: false };
      self.played.push(one);
      return { cancel: () => void (one.cancelled = true) };
    },
  };
  made.push(self);
  return self;
};

beforeEach(() => {
  [made, clock] = [[], 1000];
  vi.useFakeTimers();
  vi.stubGlobal('document', { createElement: node, body: node() });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('getComputedStyle', () => ({ opacity: '0.9' }));
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const pass = (seconds: number): void => {
  for (let left = seconds * 1000; left > 0; left -= 20) {
    clock += 20;
    vi.advanceTimersByTime(20);
  }
};
const place = vi.fn();
const words = (): VeilWords & { root: Node; letters: () => Node[]; line: () => Node } => {
  place.mockClear();
  const w = createVeilWords(place);
  const root = made.find((n) => 'veilWords' in n.dataset)!;
  const [over, under] = root.children[0]!.children;
  return Object.assign(w, { root, letters: () => over!.children[1]!.children, line: () => under! });
};
const shown = (w: { root: Node }): boolean => w.root.style.display === 'block';
const LINE = 'The most merciful thing in the world is the inability of the human mind to correlate all its contents.';

describe('the words of the dark', () => {
  it('stand on the page, unseen until nothing of the world does', () => {
    const w = words();
    expect((document.body as unknown as Node).children).toContain(w.root);
    w.say('ARKHAM', LINE);
    pass(0.8);
    expect(shown(w)).toBe(false);
    w.come();
    expect(shown(w)).toBe(true);
    expect(w.letters().map((l) => l.textContent).join('')).toBe('ARKHAM');
    expect(w.line().textContent).toBe(LINE);
    expect(place.mock.calls.at(-1)!.every(Boolean)).toBe(true); // the water is quiet behind both
  });

  it('are written once, by what goes on being drawn while the page makes a world', () => {
    const w = words();
    w.say('KADATH', LINE);
    w.come();
    w.come();
    for (const l of w.letters()) {
      expect(l.played).toHaveLength(1);
      expect(l.played[0]!.frames.every((f) => !('filter' in f))).toBe(true); // (a blur is drawn by the page, and stands still with it)
      expect(l.played[0]!.ms).toBeLessThan((VEIL.name.span + VEIL.name.letter + 0.2) * 1000);
    }
    expect(w.line().played[0]!.frames.every((f) => !('filter' in f))).toBe(true);
    expect(w.line().played[0]!.ms).toBeLessThan(1100); // (there to be read within the shortest wait there is)
  });

  it('go as the world comes, but for a line still to be read: that stands on over it as long as it wants', () => {
    const w = words();
    w.say('ARKHAM', LINE);
    w.come();
    pass(1.2);
    expect(w.stays).toBe(false); // (in the dark there is no world for it to stand over)
    w.go();
    expect(place).toHaveBeenLastCalledWith(null, null);
    pass(1);
    expect(shown(w)).toBe(true); // (so soon after, nobody has read it)
    expect(w.stays).toBe(true); // (and the HUD's notices, which come at the same height, are told to wait)
    pass(readSeconds(LINE) - 2.4);
    expect(shown(w)).toBe(true);
    pass(1.6);
    expect(shown(w)).toBe(false);
    expect(w.stays).toBe(false);
  });

  it('what a blow teaches can be read to its end after every death, in every language, however soon the world is there again', () => {
    for (let l = 0; l < LANGS.length; l++) {
      setLocale(l);
      for (const move of ATTACK_IDS) {
        const taught = story(tipOf(move)!);
        made = []; // (a page of its own for each)
        const w = words();
        w.say('ARKHAM', taught, true);
        w.come();
        pass(0.85); // (the shortest dark there is after a death)
        w.go();
        expect(w.stays, `${move} in ${l}`).toBe(true);
        pass(readSeconds(taught) - 1);
        expect(shown(w), `${move} in ${l}`).toBe(true);
        pass(3);
        expect(shown(w), `${move} in ${l}`).toBe(false);
      }
    }
    setLocale(0);
  });

  it.each([[1920, 1080], [1280, 720], [844, 390], [667, 375], [390, 844]])('and it comes to rest over what the HUD asks at the foot of the picture, on a window of %i by %i', (w, h) => {
    const box = pictureBox(w, h);
    const scale = hudScaleFor(box.width, scaleFor(box.height, 1));
    for (const rows of [1, 2, 3]) {
      const tall = rows * 26 * scale;
      const foot = box.height - (restsAt(box.height, tall, scale) + tall / 2);
      expect(foot / scale).toBeGreaterThanOrEqual(74); // (the middle column's foot and the prompt in it: 26 and 48, ui/hudCss.ts)
    }
  });

  it('and one that has been read goes with the name', () => {
    const w = words();
    w.say('ARKHAM', LINE);
    w.come();
    pass(1.2 + readSeconds(LINE));
    w.go();
    pass(VEIL.out + 0.1);
    expect(shown(w)).toBe(false);
  });

  it('a menu over the world hides what stayed on, and never what stands in the dark', () => {
    const w = words();
    w.say('ARKHAM', LINE);
    w.come();
    w.hide(true);
    expect(w.root.style.visibility).toBe('visible');
    pass(1.2);
    w.go();
    w.hide(true);
    expect(w.root.style.visibility).toBe('hidden');
    w.hide(false);
    expect(w.root.style.visibility).toBe('visible');
  });

  it('a line of the journey before makes way for the next, and is gone by the time that is in the dark', () => {
    const w = words();
    w.say('ARKHAM', LINE);
    w.come();
    pass(1.2);
    w.go();
    pass(0.6);
    w.say('KADATH', 'Another.');
    expect(w.line().textContent).toBe(LINE); // (it fades as it stood, and does not turn into the other)
    pass(0.6);
    expect(shown(w)).toBe(false);
    w.come();
    expect([w.letters().map((l) => l.textContent).join(''), w.line().textContent]).toEqual(['KADATH', 'Another.']);
  });

  it('a long wait brings another line once the first has been read, and the name stays', () => {
    const w = words();
    w.say('ARKHAM', LINE);
    w.come();
    pass(1 + readSeconds(LINE) + VEIL.rests - 0.3);
    expect(w.line().textContent).toBe(LINE);
    pass(1.2);
    expect(w.line().textContent).not.toBe(LINE);
    expect(w.line().textContent.length).toBeGreaterThan(20);
    expect(shown(w)).toBe(true);
    expect(w.letters().every((l) => l.played.length === 1)).toBe(true);
  });

  it('nothing is said where there is nowhere to name, and what is named in the dark stands there at once', () => {
    const w = words();
    w.say('');
    w.come();
    pass(1);
    expect(shown(w)).toBe(false);
    w.say('THE QUAD');
    expect(shown(w)).toBe(true);
    w.say('');
    expect(shown(w)).toBe(false);
    expect(place).toHaveBeenLastCalledWith(null, null);
  });
});

describe('their measure', () => {
  it('every sign and gate, in every language, is set on one line within the picture', () => {
    const width = (name: string): number => [...name].length * nameSize([...name].length) * (0.7 + VEIL.name.spacing); // (a capital of the period face is about .7 em wide)
    LANGS.forEach((_, i) => {
      setLocale(i);
      for (const p of [...worldLayout().signs, ...worldLayout().gates]) expect(width(story(p.name).toUpperCase()), story(p.name)).toBeLessThan(960); // (of 1280: the picture's middle three quarters)
    });
    setLocale(0);
    expect(nameSize(8)).toBe(VEIL.name.size);
    expect(nameSize(50)).toBeGreaterThan(14); // (small, and still read)
  });

  it('a line wants as much more as is left of it to read, and nothing for a moment', () => {
    expect(leftToRead(LINE, 0)).toBeCloseTo(readSeconds(LINE));
    expect(leftToRead(LINE, readSeconds(LINE) - 0.3)).toBe(0);
    expect(leftToRead(LINE, 60)).toBe(0);
    expect(leftToRead('', 0)).toBe(0);
  });
});
