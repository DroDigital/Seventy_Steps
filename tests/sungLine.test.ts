/**
 * The words of what is sung in the sky, as they stand on the screen (ui/sungLine.ts; docs/OUTSIDENESS.md 4.6): each comes as it is sung and stays until the last of them is out; somebody's noise drives
 * them away with the voices, and what had not been sung by then never comes. Which words they are, and on which note each falls: tests/claimSong.test.ts. Without a page: as much of one as it is written on.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale, story } from '../src/core/i18n';
import { NOTES_OF, type ClaimAgain } from '../src/data/claimNights';
import { RHYME } from '../src/data/claimSong';
import { CRICKETS_STOP, FLUTE_AGAIN, SUNG_NEARER } from '../src/data/cutscenesClaim';
import type { Singing } from '../src/systems/claimSung';
import type { CentreColumn } from '../src/ui/centreColumn';
import { createSungLine, sungWords } from '../src/ui/sungLine';

class Node {
  style: Record<string, string> = { cssText: '' };
  className = '';
  kids: (Node | string)[] = [];
  get textContent(): string {
    return this.kids.map((k) => (typeof k === 'string' ? k : k.textContent)).join('');
  }
  set textContent(text: string) {
    this.kids = text ? [text] : [];
  }
  append(...kids: (Node | string)[]): void {
    this.kids.push(...kids);
  }
  replaceChildren(...kids: (Node | string)[]): void {
    this.kids = kids;
  }
}

const nodes = (n: Node): Node[] => n.kids.filter((k): k is Node => typeof k !== 'string');
const shows = (n: Node): number => Number(n.style.opacity ?? 1);

/** The line in its slot, and the page's clock. `at(song, t)`: a picture is drawn `t` seconds into it; what comes back is what can be read then, row by row. */
function put() {
  const root = new Node();
  let on = false;
  const column = { root: new Node(), slot: () => ({ root, show: (is: boolean) => void (on = is) }) } as unknown as CentreColumn;
  const line = createSungLine(column);
  let page = 1000;
  const read = (): string[] => {
    const all = root.kids[0] as Node;
    if (!on || shows(all) <= 0.5) return [];
    return nodes(all).filter((row) => shows(row) > 0.5).map((row) => nodes(nodes(row)[0]!).filter((w) => shows(w) > 0.5).map((w) => w.textContent).join(' ')).filter(Boolean);
  };
  return {
    line,
    read,
    /** Draws for `seconds` at thirty a second, with what is sung (its own time goes on), and something over the picture or not. */
    draws(seconds: number, song: Singing | undefined, held = false): void {
      for (let i = 0; i < Math.round(seconds * 30); i++) {
        page += 1000 / 30;
        if (song) song.t += 1 / 30;
        line.update(page, song, held);
      }
    },
    get on() {
      return on;
    },
  };
}

const sings = (what: ClaimAgain, n: number): Singing => ({ what, n, t: 0, drowned: null });
/** Draws on until the song has come to its second `t`. */
const until = (at: ReturnType<typeof put>, song: Singing, t: number, held = false): void => at.draws(t - song.t, song, held);
beforeEach(() => {
  setLocale(0);
  vi.stubGlobal('document', { createElement: () => new Node() });
});

describe('what is sung in the sky, on the screen', () => {
  it('begins with the crickets; then word after word comes as it is sung, and both lines stand until the last is out', () => {
    const [at, song] = [put(), sings('seal', 2)];
    const [, first, second] = sungWords('seal', 2);
    at.draws(0.1, song);
    expect([at.line.busy, at.on], 'nothing else is said beside it, from the first picture on').toEqual([true, true]);
    until(at, song, 1);
    expect(at.read()).toEqual([story(CRICKETS_STOP)]);
    for (const row of [first!, second!]) {
      row.words.forEach((w, i) => {
        const upTo = (n: number): string => row.words.slice(0, n).map((x) => x.text).join(' ');
        until(at, song, w.at - 0.2);
        expect(at.read()[row.line] ?? '', `not before it is sung: ${w.text}`).toBe(upTo(i));
        until(at, song, w.at + 0.4);
        expect(at.read()[row.line], `as it is sung: ${w.text}`).toBe(upTo(i + 1));
      });
    }
    expect(at.read(), 'the two of them together').toEqual(RHYME[1]!.map(story));
    const last = NOTES_OF.seal.at(-1)!;
    until(at, song, last.at + last.held + 1);
    expect(at.read(), 'and for a while after the last note').toHaveLength(2);
    until(at, song, last.at + last.held + 1.9);
    expect(at.read()).toEqual([]);
  });

  it('lets the HUD have its place back once the song is over', () => {
    const [at, song] = [put(), sings('seal', 1)];
    until(at, song, 12);
    at.draws(0.2, undefined);
    expect([at.line.busy, at.on], 'not all at once').toEqual([true, true]);
    at.draws(0.5, undefined);
    expect([at.line.busy, at.on]).toEqual([false, false]);
    at.draws(1, undefined);
    expect([at.line.busy, at.on]).toEqual([false, false]);
  });

  it('is driven away with the voices by whoever makes a noise over them, and what had not been sung never comes', () => {
    const [at, song] = [put(), sings('seal', 3)];
    const [, first, second] = sungWords('seal', 3);
    until(at, song, first!.words[2]!.at + 0.5);
    expect(at.read()).toHaveLength(1);
    song.drowned = 'mazurewicz';
    at.draws(0.6, song);
    expect([at.read(), at.line.busy, at.on]).toEqual([[], false, false]);
    until(at, song, second!.words.at(-1)!.at + 1);
    expect([at.read(), at.line.busy], 'though it goes on under the noise').toEqual([[], false]);
  });

  it('stands under nothing that lies over the picture, and is there again in its place', () => {
    const [at, song] = [put(), sings('seal', 4)];
    const [, first] = sungWords('seal', 4);
    until(at, song, first!.words[1]!.at + 0.5);
    expect(at.on).toBe(true);
    at.draws(0.1, song, true);
    expect([at.on, at.line.busy]).toEqual([false, true]);
    until(at, song, first!.words.at(-1)!.at + 0.5, true);
    at.draws(0.1, song);
    expect(at.read()[0], 'with what has been sung meanwhile').toBe(story(RHYME[3]![0]!));
  });

  it('begins anew with the next one', () => {
    const at = put();
    const [one, two] = [sings('step', 1), sings('step', 2)];
    until(at, one, NOTES_OF.step[0]!.at + 1);
    expect(at.read()).toEqual([story(SUNG_NEARER[0]!)]);
    at.draws(1, undefined);
    until(at, two, 0.5);
    expect(at.read()).toEqual([story(CRICKETS_STOP)]);
    until(at, two, NOTES_OF.step[0]!.at + 1);
    expect(at.read()).toEqual([story(SUNG_NEARER[1]!)]);
  });

  it('says at the Court that a flute has begun again once it has been heard, and then the two lines that were wanting', () => {
    const [at, song] = [put(), sings('court', 5)];
    until(at, song, 0.5);
    expect(at.read(), 'its first note comes before any word').toEqual([]);
    until(at, song, 2);
    expect(at.read()).toEqual([story(FLUTE_AGAIN)]);
    until(at, song, NOTES_OF.court[0]!.at + 0.4);
    expect(at.read()[0], 'which makes room for them').toBe(sungWords('court', 5)[1]!.words[0]!.text);
    until(at, song, NOTES_OF.court.at(-1)!.at + 0.6);
    expect(at.read()).toEqual(RHYME[4]!.map(story));
  });

  it.each([1, 2, 3])('keeps time in language %i as well', (locale) => {
    setLocale(locale);
    const [at, song] = [put(), sings('seal', 1)];
    const rows = sungWords('seal', 1).slice(1);
    for (const row of rows) for (const [i, w] of row.words.entries()) {
      until(at, song, w.at + 0.4);
      expect(at.read()[row.line]).toBe(row.words.slice(0, i + 1).map((x) => x.text).join(' '));
    }
  });
});
