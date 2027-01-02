/**
 * The page *Ways Out* of the journal (2026-12-28; docs/OUTSIDENESS.md 9.5): what is wanting for each way out of the dream, on a leaf out of the
 * investigator's own notebook, in his hand. It is a page to be read and no table: sentences with names and places in them. What stands on it is
 * systems/roadWords.ts's; here it is written down, and a name, a place or a whole way that is chosen is followed: the map and the tracker lead
 * there, until the same is chosen again. In the journal's first list it is one line, after the story. How it looks: waysCss.ts.
 */

import { keyLayout } from '../core/bindings';
import { t } from '../core/i18n';
import type { EndingId } from '../data/endings';
import type { Game } from '../systems/components';
import { followedRoad, followRoad, picked } from '../systems/roads';
import { waysOut, type Bit, type Line, type Part } from '../systems/roadWords';
import { captionSize } from './captions';
import { handOf, OWN } from './hands';
import type { Page } from './menuKit';
import { box, button, el, footer, title } from './menuParts';
import { typeset } from './typeset';

/** What is chosen on it: the way, and somebody or something on it (roads.ts `followRoad`). None: it is only to be read. */
type Choose = (part: Part, what?: string) => void;

/** Words that can be followed: underlined; ringed, if they are. */
export function pen(host: HTMLElement, text: string, led: boolean, run: () => void): void {
  const at = led ? box(host, 'ring', '', 'span') : host;
  const b = button(at, text, run, true, t(led ? 'journal.storyAgain' : 'ways.here'));
  b.className = led ? 'pen quiet led' : 'pen quiet';
}

function writeBit(host: HTMLElement, g: Game, part: Part, bit: Bit, choose?: Choose): void {
  if (bit.small) return void el(host, 'small', bit.text);
  if (bit.pick === undefined) return host.append(typeset(bit.text));
  const led = followedRoad(g) === part.id && picked(g) === bit.pick;
  if (choose) pen(host, bit.text, led, () => choose(part, bit.pick));
  else el(host, 'u', bit.text);
}

/**
 * The leaf itself. `choose`: what can be followed is chosen on it; without, it is seen as it lies in the journal, smaller. `first`: the way that
 * stands at the head of it, whichever is followed. Answers with the way that does.
 */
export function writeWays(host: HTMLElement, g: Game, choose?: Choose, first?: EndingId): EndingId | undefined {
  const page = waysOut(g, first);
  if (!page) return undefined;
  const hand = handOf(OWN);
  const leaf = box(host, choose ? 'ways' : 'ways small');
  Object.assign(leaf.style, { fontFamily: hand.face, fontSize: captionSize((choose ? 16 : 13.5) * hand.size) });
  const write = (line: Line, part: Part): void => {
    const p = box(leaf, line.kind, '', 'p');
    for (const bit of line.bits) writeBit(p, g, part, bit, choose);
  };
  for (const line of page.head) write(line, page.parts[0]!);
  for (const part of page.parts) {
    const heading = el(leaf, 'h2');
    const led = followedRoad(g) === part.id && picked(g) === null;
    if (choose) pen(heading, part.heading, led, () => choose(part));
    else heading.textContent = part.heading;
    for (const line of part.lines) write(line, part);
  }
  return page.parts[0]?.id;
}

/** The page held open. */
export function waysPage(g: Game, back: () => void): Page {
  let first: EndingId | undefined; // (the leaf is not written anew under the reader's finger: what stood first when it was opened stays first)
  const page: Page = {
    back,
    wide: 760,
    high: 690,
    get backKeys() { return [keyLayout.journal]; },
    build(p) {
      title(p, t('ways.title'), { kicker: t('journal.title') });
      const choose: Choose = (part, what) => {
        followRoad(g, part.id, what);
        page.redraw?.();
      };
      first = writeWays(p, g, choose, first);
      footer(p, t('ways.hint'), back);
    },
  };
  return page;
}
