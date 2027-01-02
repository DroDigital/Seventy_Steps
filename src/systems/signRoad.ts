/**
 * What has come of it, as the Elder Sign's page says it (2027-01-02; docs/OUTSIDENESS.md 7.2, 8.2): every step that he has taken, or that has been taken for him, on whichever
 * road, in one and the same form: its name, the tale's sentence about it, what it gives and what it takes. The figures are those of the two tables (data/outside.ts `STAGE_ROWS`,
 * data/standing.ts `STANDING_ROWS`) and stand in no sentence, so that neither can be changed there and not here. What does not hold for him does not stand there: the Claim's
 * two are gone once the truth is told and somebody is stood by. Nobody is told that there are two roads, and no step is named before it is there. Pure: no Three.js.
 */

import { localeId, percentSign, t } from '../core/i18n';
import type { Stage } from '../data/asks/types';
import { STAGE_IDS, STAGE_ROWS } from '../data/outside';
import { STANDING_IDS, STANDING_ROWS, type Standing } from '../data/standing';
import type { Game } from './components';
import { outsideStage, taint } from './outsideness';
import { favour, standingAt } from './standing';

export interface RoadStep {
  name: string;
  said: string; // the tale's sentence
  gives: string;
  takes: string;
}

const figure = (n: number): string => new Intl.NumberFormat(localeId(), { maximumFractionDigits: 1 }).format(n);
const percent = (share: number): string => `${figure(share * 100)}${percentSign()}`;
/** How far a factor is from one: 0.8 and 1.2 are both a fifth. */
const off = (factor: number): string => percent(Math.abs(factor - 1));

type Step = Exclude<Stage, 0>;
type Kept = Exclude<Standing, 0>;

/** What a stage of the tall man's path gives and takes, in words, with the figures of its row. */
const STAGE_SAYS: Readonly<Record<Step, () => { gives: string; takes: string }>> = {
  1: () => ({ gives: t('road.claim.gives', { n: figure(STAGE_ROWS[1].knack) }), takes: t('road.claim.takes', { n: figure(STAGE_ROWS[1].rest * 100) }) }),
  2: () => ({ gives: t('road.shadow.gives'), takes: t('road.shadow.takes', { n: off(STAGE_ROWS[2].heard) }) }),
  3: () => ({ gives: t('road.mark.gives'), takes: t('road.mark.takes', { n: off(STAGE_ROWS[3].lamp) }) }),
  4: () => ({ gives: t('road.name.gives', { n: percent(STAGE_ROWS[4].mends) }), takes: t('road.name.takes', { n: off(STAGE_ROWS[4].prices), m: off(STAGE_ROWS[4].dose) }) }),
  5: () => ({ gives: t('road.transfiguration.gives', { n: off(STAGE_ROWS[5].force) }), takes: t('road.transfiguration.takes', { n: off(STAGE_ROWS[5].hurt), m: off(STAGE_ROWS[5].fire) }) }),
};

/** ...and a step of the other. */
const STANDING_SAYS: Readonly<Record<Kept, () => { gives: string; takes: string }>> = {
  1: () => ({ gives: t('road.simply.gives', { n: figure(STANDING_ROWS[1].rest * 100) }), takes: t('road.simply.takes') }),
  2: () => ({ gives: t('road.unmarked.gives'), takes: t('road.unmarked.takes', { n: off(STANDING_ROWS[2].seen) }) }),
  3: () => ({ gives: t('road.guard.gives', { n: off(STANDING_ROWS[3].lamp), m: figure(STANDING_ROWS[3].edge) }), takes: t('road.guard.takes', { n: off(STANDING_ROWS[3].dread) }) }),
  4: () => ({ gives: t('road.known.gives', { n: off(STANDING_ROWS[4].prices) }), takes: t('road.known.takes') }),
  5: () => ({ gives: t('road.midst.gives'), takes: t('road.midst.takes') }),
};

/** All that has come of it, what came last first. Empty for whoever is on neither road. */
export function signRoad(g: Game): readonly RoadStep[] {
  if (!g.overworld) return [];
  const [stage, standing] = [outsideStage(g), standingAt(g)];
  const steps: RoadStep[] = [];
  for (let n = standing; n >= 1; n--) {
    const id = STANDING_IDS[n as Kept];
    steps.push({ name: t(`stood.step${n as Kept}`), said: t(`road.${id as Exclude<typeof id, 'none'>}.said`), ...STANDING_SAYS[n as Kept]() });
  }
  for (let n = stage; n >= 1; n--) {
    const id = STAGE_IDS[n as Step];
    const says = STAGE_SAYS[n as Step]();
    const [gives, takes] = n === 1 ? [favour(g, 'knack') ? says.gives : '', taint(g, 'rest') < 1 ? says.takes : ''] : [says.gives, says.takes];
    if (gives || takes) steps.push({ name: t(`road.${id as Exclude<typeof id, 'none'>}`), said: t(`road.${id as Exclude<typeof id, 'none'>}.said`), gives, takes });
  }
  return steps;
}
