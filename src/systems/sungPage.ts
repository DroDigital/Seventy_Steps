/**
 * *What is sung*: the leaf of the notebook with the words of the thing in the night sky (2027-01-02; docs/OUTSIDENESS.md 4.6). Ten lines, of which each
 * stands there only when it was heard and understood: two after every seal that is broken, and the last two at the Court. What was not heard is left
 * blank, and as long as it will be. Beside each couplet, in his own hand, once: where he was. Whoever somebody made a noise for, so that the second
 * line was drowned (8.5), has a blank there that he will keep, and beside it what the noise was. And the lead that he goes about with for as long:
 * *Between Hydra and Argo Navis*. How it is drawn is ui/sungPage.ts's. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { CLAIM_LEAD, DROWNED_BY } from '../data/claimPage';
import { RHYME } from '../data/claimSong';
import { CLAIM, CLAIM_PAGE, drownedKey, sungAtKey, sungKey } from '../data/outsideKeys';
import { REGIONS } from '../data/regions';
import type { Game } from './components';
import { COURT_SIGN, courtOpen, ended } from './endings';
import { remeasure } from './outsideness';

type Told = Pick<Game, 'overworld'>;
const COUPLETS = RHYME.length;

/** Whether a couplet was heard, 1 to 5: all of it, or its first line. */
export const heardCouplet = (g: Told, n: number): boolean => !!g.overworld && (g.overworld.told.has(sungKey(n)) || drownedBy(g, n) !== null);

/** What made a noise through its second line, by its name; null where nothing did. */
export function drownedBy(g: Told, n: number): string | null {
  const before = drownedKey(n);
  return [...(g.overworld?.told ?? [])].find((k) => k.startsWith(before))?.slice(before.length) ?? null;
}

/** In which land it was heard, as that is called; '' where that is not known. */
function whereHeard(g: Told, n: number): string {
  const before = sungAtKey(n);
  const realm = [...(g.overworld?.told ?? [])].find((k) => k.startsWith(before))?.slice(before.length);
  return story(REGIONS.find((r) => r.id === realm)?.name ?? '');
}

/** One of the ten. */
export interface SungLine {
  text: string; // as it is sung, in the tale's own words in every language
  own: string; // ...and as it would be sung in the language that is read; '' in English
  heard: boolean;
}

export interface Couplet {
  n: number;
  lines: readonly [SungLine, SungLine];
  note: string; // where he was; '' before it was heard
}

/** The leaf as it stands. Null before the first of it was heard. */
export function sungPage(g: Told): readonly Couplet[] | null {
  if (!g.overworld || !RHYME.some((_, i) => heardCouplet(g, i + 1))) return null;
  return RHYME.map((pair, i) => {
    const n = i + 1;
    const [heard, noise] = [heardCouplet(g, n), drownedBy(g, n)];
    const line = (text: string, is: boolean): SungLine => ({ text, heard: is, own: story(text) === text ? '' : story(text) });
    return { n, lines: [line(pair[0], heard), line(pair[1], heard && noise === null)], note: heard ? noteOf(g, n, noise) : '' };
  });
}

/** Where he was when he heard it; or what it was that he heard instead. */
function noteOf(g: Told, n: number, noise: string | null): string {
  const place = whereHeard(g, n);
  const by = DROWNED_BY.find((x) => x === noise);
  const words = noise === null ? t(`sung.note${n as 1 | 2 | 3 | 4 | 5}`) : t(by ? `sung.by.${by}` : 'sung.by.some');
  return place && n < COUPLETS ? `${place}. ${words}` : words;
}

/** Whether he has stood at the Court. A later journey has its Elder Sign lit from the beginning (cycles.ts), and there it is asked whether he rests by it, or has been through with it. */
const atTheCourt = (g: Game): boolean => courtOpen(g) || g.overworld!.sign === COURT_SIGN || (g.player.cycle === 0 && g.overworld!.discovered.has(COURT_SIGN));

/** Whether he goes about with it: from the entry in the notebook on, and until he stands at the Court. */
export const wonders = (g: Game): boolean => !!g.overworld?.told.has(CLAIM_PAGE) && !heardCouplet(g, COUPLETS) && !atTheCourt(g) && !ended(g);

/** ...as the journal says it: its name, and what he would like to know. */
export const wonderOf = (): { title: string; asks: string } => ({ title: story(CLAIM_LEAD.title), asks: story(CLAIM_LEAD.asks) });

/** At the first rest after that night he has tried to wake, and writes of it. And when a couplet has been sung through (claimSung.ts) a short line says that it is written down. */
export function registerClaimPage(g: Game): void {
  g.events.on('Rested', () => {
    const told = g.overworld?.told;
    if (!told?.has(CLAIM) || told.has(CLAIM_PAGE) || ended(g)) return;
    told.add(CLAIM_PAGE);
    remeasure(g);
    g.events.emit('WroteOfIt', {});
  });
  g.events.on('SungThrough', ({ what, by }) => { // (a step's one line is on the page already, or is not understood)
    if (what === 'step') return;
    const first = RHYME.filter((_, i) => heardCouplet(g, i + 1)).length === 1;
    g.events.emit('Notice', { text: t(first ? 'sung.first' : what === 'court' ? 'sung.last' : by === null ? 'sung.two' : 'sung.one'), mark: 'quill', must: true });
  });
}
