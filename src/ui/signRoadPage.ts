/**
 * What has come of it, on the Elder Sign's page (2027-01-02; docs/OUTSIDENESS.md 7.2, 8.2): a line under the levels, its leaf beside it, and the same held open. Every step
 * stands there in one form, whichever road it is of: its name, the tale's sentence under it, and in two columns what is given and what is taken, in one ink, for neither is the
 * better side. What stands there: systems/signRoad.ts.
 */

import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { signRoad, type RoadStep } from '../systems/signRoad';
import { button, footer, heading, title, type Page } from './menuKit';
import { box, el, marked } from './menuParts';
import { bodyInspect, tagInspect, type InspectSpec } from './signInspector';
import { SIGNS } from './signs';

function writeStep(host: HTMLElement, step: RoadStep, named: boolean): void {
  const place = box(host, 'come');
  if (named) el(place, 'h3', step.name);
  box(place, 'said', step.said, 'p');
  const both = box(place, 'both');
  for (const [head, words] of [[t('road.given'), step.gives], [t('road.taken'), step.takes]] as const) {
    if (!words) continue;
    const side = box(both, 'side');
    box(side, 'kicker', head);
    el(side, 'p', words);
  }
}

/** The leaf beside the line, by the investigator himself, for it has come of him: the step that came last; those before it are behind the line itself. */
const roadSpec = (g: Game, steps: readonly RoadStep[]): InspectSpec => ({ kicker: t('sign.elderSign'), title: steps[0]!.name, art: bodyInspect(g, 'vigour', 0, true).art, body: (host) => writeStep(host, steps[0]!, false) });

/** ...and under his level, while no line is chosen: so that whoever rests sees at once what has come of it. Undefined where nothing has. */
export function roadNow(g: Game): ((host: HTMLElement) => void) | undefined {
  const [last] = signRoad(g);
  return last && ((host) => writeStep(host, last, true));
}

/** All of it, held open. */
const roadPage = (steps: readonly RoadStep[], back: () => void): Page => ({
  back,
  wide: 760,
  high: 690,
  build(p) {
    title(p, steps[0]!.name, { kicker: t('sign.elderSign') });
    const all = box(p, 'comes');
    steps.forEach((s, i) => writeStep(all, s, i > 0));
    footer(p, '\u00a0', back);
  },
});

/** The line among the levels, where anything has come of anything. */
export function roadRow(list: HTMLElement, g: Game, show: (page: Page) => void, back: () => void): void {
  const steps = signRoad(g);
  if (!steps.length) return;
  heading(list, t('road.head'));
  const row = button(list, steps[0]!.name, () => show(roadPage(steps, back)), true, t('road.open'));
  marked(row, SIGNS.elder);
  tagInspect(row, roadSpec(g, steps));
}
