import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBanner, type Banner } from '../src/ui/banner';
import { createCinemaUi, type CinemaUi } from '../src/ui/cinemaUi';
import { SHADE_STOPS, shadeAt, shadeGround } from '../src/ui/softShade';

/** Asked (2026-12-23): the dark behind the great words was a box with hard edges, and UNMADE stood off the middle of the screen. */
interface Stub {
  style: Record<string, string> & { cssText: string; setProperty(k: string, v: string): void };
  textContent: string;
  children: Stub[];
  frames: Record<string, string | number>[][];
  live: Playing[];
}
interface Playing {
  frames: Record<string, string | number>[];
  cancel(): void;
  onfinish: (() => void) | null;
  effect: { getComputedTiming(): { endTime: number } };
  readonly currentTime: number;
  pause(): void;
  play(): void;
}

function page(): Stub[] {
  const made: Stub[] = [];
  const make = (): Stub => {
    const style = { cssText: '' } as Stub['style'];
    style.setProperty = (k, v) => void (style[k] = v);
    const node = {
      style,
      textContent: '',
      children: [] as Stub[],
      frames: [] as Stub['frames'],
      append: (...kids: Stub[]) => void node.children.push(...kids.filter((k) => typeof k === 'object')),
      replaceChildren: () => void (node.children.length = 0),
      setAttribute: () => undefined,
      live: [] as Playing[],
      animate(f: Stub['frames'][number], o: { duration: number; delay?: number }) {
        node.frames.push(f);
        const began = performance.now();
        const a: Playing = { frames: f, cancel: () => void (node.live = node.live.filter((x) => x !== a)), onfinish: null, effect: { getComputedTiming: () => ({ endTime: o.duration }) }, get currentTime() { return Math.min(o.duration, performance.now() - began); }, pause: () => undefined, play: () => undefined };
        setTimeout(() => a.onfinish?.(), o.duration);
        node.live.push(a);
        return a;
      },
      getAnimations: () => [...node.live],
    };
    made.push(node);
    return node;
  };
  vi.stubGlobal('document', { createElement: make, body: make() });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('getComputedStyle', (n: Stub) => ({ opacity: n.live.some((a) => a.frames.length === 4) ? '1' : '0', transform: 'none' }));
  return made;
}

const shown = (...args: Parameters<Banner['show']>): { made: Stub[]; words: Stub } => {
  const made = page();
  createBanner().show(...args);
  return { made, words: made.find((n) => n.frames.some((f) => 'letterSpacing' in f[0]))! };
};

const css = (n: Stub): string => `${n.style.cssText};${n.style.background ?? ''}`;

describe('the great words', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('stand in a dark that has gone, and gone gently, before its own edge', () => {
    expect(shadeAt(0)).toBe(1);
    expect(shadeAt(1)).toBe(0);
    expect(shadeAt(0.9)).toBeLessThan(0.05); // (no slope left at the edge, so no line is seen there)
    for (let r = 0.1; r <= 1; r += 0.1) expect(shadeAt(r)).toBeLessThan(shadeAt(r - 0.1));
    const ground = shadeGround(0.5);
    expect(ground).toContain('closest-side'); // the ellipse touches the box's four sides: nothing of it is cut off
    expect(ground.match(/rgba/g)).toHaveLength(SHADE_STOPS + 1);
    expect(ground).toMatch(/rgba\(6,5,10,0\.500\) 0%.*rgba\(6,5,10,0\.000\) 100%/);
  });

  it('carry no box: every dark ground on the banner and a horror\'s card is a soft shade', () => {
    vi.useFakeTimers();
    const banner = shown('THE SLEEPERS', 'part', 'PART I', 'Miskatonic University and the road west.').made;
    const cinema = page();
    createCinemaUi().title('BROWN JENKIN', 'It had a human hand.', 4);
    for (const made of [banner, cinema]) {
      expect(made.some((n) => css(n).includes('closest-side'))).toBe(true);
      for (const n of made) {
        const ground = css(n);
        if (/radial-gradient/.test(ground)) expect(ground).toContain('closest-side');
        if (/linear-gradient/.test(ground)) expect(ground).toContain('height:1px'); // a hairline, never a band
      }
    }
  });

  it('set UNMADE on the middle of the screen', () => {
    vi.useFakeTimers();
    const { made, words } = shown('UNMADE', 'death');
    expect(made.find((n) => n.style.top)!.style.top).toBe('50%');
    expect(words.style['text-box']).toBe('trim-both cap alphabetic'); // the capitals are what is centred, not the line they stand in
  });

  it('stand in the picture and between the HUD\'s columns, whatever the window\'s shape', () => {
    vi.useFakeTimers();
    for (const tone of ['victory', 'realm', 'part', 'place', 'hour'] as const) {
      const { made, words } = shown('LA MAISON DE LA SORCIÈRE', tone, 'PARTIE II', 'Arkham.');
      expect(made.find((n) => n.style.top)!.style.top, tone).toMatch(/var\(--view-t.*var\(--view-h/); // (a window of 4:3 is taller than its picture, and the bars hang from the picture's edge)
      if (tone !== 'victory') expect(words.style.fontSize, tone).toMatch(/var\(--view-w/); // (that one stands below the bars)
    }
    // the room the title takes: between the columns on a picture 1024 wide, and as large as ever on one of 1280
    const size = (view: number, ui: number, letters: number): number => {
      const css = shown('x'.repeat(letters), 'part').words.style.fontSize.replaceAll('var(--ui, 1)', String(ui)).replaceAll('var(--view-w, 100vw)', `${view}px`).replaceAll('calc', '').replaceAll('px', '');
      return Number(new Function('max', 'min', `return ${css}`)(Math.max, Math.min));
    };
    expect(size(1280, 1, 24)).toBeCloseTo(27.5, 1);
    expect(size(1024, 1, 24) * 24 * 0.77).toBeLessThanOrEqual(1024 - 600); // (0.77 em a letter: as measured of LA MAISON DE LA SORCIÈRE at the end of its spacing)
    expect(size(1024, 1, 24)).toBeGreaterThan(21);
    expect(size(640, 1, 24)).toBe(20); // (never smaller than this)
  });

  it('leave as much room before the first letter as the spacing leaves after the last, so the ink is centred', () => {
    vi.useFakeTimers();
    for (const tone of ['death', 'victory', 'realm', 'part', 'place', 'hour'] as const) {
      const spaced = shown('HORROR VANQUISHED', tone).words.frames.filter((f) => 'letterSpacing' in f[0]).flat();
      expect(spaced.length, tone).toBeGreaterThan(1);
      for (const f of spaced) expect(f.paddingLeft, tone).toBe(f.letterSpacing);
    }
    const made = page();
    createCinemaUi().title('BROWN JENKIN', undefined, 4);
    const card = made.flatMap((n) => n.frames).filter((f) => 'letterSpacing' in f[0]).flat();
    expect(card.length).toBeGreaterThan(1);
    for (const f of card) expect(f.paddingLeft).toBe(f.letterSpacing);
  });

  it('that no picture was drawn of have their time again, and none stays behind it', () => { // (a tab in the background, a land being built: the card came in after its end, and never went)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const { made } = shown('ARKHAM', 'realm', '', 'West of Arkham the hills rise wild.');
    const live = (): Playing[] => made.flatMap((n) => n.live);
    const rising = live() as (Playing & { pending?: boolean })[];
    for (const a of rising) a.pending = true;
    vi.advanceTimersByTime(30_000);
    expect(live()).toHaveLength(rising.length); // nobody has seen it yet
    for (const a of rising) a.pending = false;
    vi.advanceTimersByTime(8_000);
    expect(live()).toHaveLength(0);
  });

  it('are bound by no width that the interface\'s scale leaves behind', () => {
    vi.useFakeTimers();
    for (const n of shown('HORROR VANQUISHED', 'victory', 'KEZIAH MASON', 'She went out by the angles.').made)
      for (const [, most] of n.style.cssText.matchAll(/max-width:([^;]+)/g)) expect(most).not.toMatch(/\d{3}px(?! \* var\(--ui)/); // (a title at 1440p was drawn twice as large in a box that stayed 780 px, and ran out of its right side)
  });
});

/** Asked (2026-12-23): "the boss name card disappears prematurely after appearing": the scene's end took it at once, 2.4 to 5.2 s after it began to rise, where it is written to be up for 5.7 and more. */
describe("a horror's name", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const scene = (): { ui: CinemaUi; root: Stub; card: Stub } => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const made = page();
    const ui = createCinemaUi();
    const root = made.find((n) => n.style.cssText.includes('z-index:5'))!;
    ui.bars(true);
    ui.title('BROWN JENKIN', 'It had a human hand.', 3.4);
    const card = made.find((n) => n.live.some((a) => a.frames.length === 4))!; // in, held, out
    return { ui, root, card };
  };
  const rising = (n: Stub): Playing | undefined => n.live.find((a) => a.frames.length === 4);

  it('stays its own time when the scene ends under it, and the layer waits for it', () => {
    const { ui, root, card } = scene();
    vi.advanceTimersByTime(2600);
    ui.clear(0.8);
    vi.advanceTimersByTime(2500); // 5.1 s: held for 3.4 s after a rise of 1.3, it is only now going
    expect(rising(card)).toBeDefined();
    expect(root.style.display).toBe('block');
    vi.advanceTimersByTime(1500);
    expect(root.style.display).toBe('none');
  });

  it('goes at once, by a short fade, with a scene that is skipped, one that follows and the words of a death', () => {
    for (const end of [(ui: CinemaUi) => ui.clear(0.8, true), (ui: CinemaUi) => ui.bars(true), (ui: CinemaUi) => (ui.clear(0.8), ui.hush!())]) {
      const { ui, card } = scene();
      vi.advanceTimersByTime(2600);
      end(ui);
      expect(rising(card)).toBeUndefined();
      expect(card.live.some((a) => a.frames.at(-1)!.opacity === 0)).toBe(true);
      vi.advanceTimersByTime(400);
      expect(card.style.opacity).toBe(0);
    }
  });
});
