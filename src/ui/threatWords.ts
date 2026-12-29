/**
 * How a realm or a horror stands to the investigator, as the interface says it after a name (2026-11-28; systems/threat.ts): nothing
 * for one within their strength, else ` · hard at your strength` or ` · beyond you yet`, on a gate's line, a fog's prompt and the
 * map's card of a lair, the land ahead, a quest's horror under the minimap and the realms' names on the map (2026-12-27); and the colour it is written in.
 */

import { t } from '../core/i18n';
import { grave, type Grade } from '../systems/threat';
import { BRASS, GOOD } from './menuParts';

/** The colour a grade is written in: a quiet green, old brass, rust (no anomaly hue: nothing here is wrong, only deep). */
export const GRADE_COLOUR: Readonly<Record<Grade, string>> = { within: GOOD, hard: BRASS, beyond: '#e0705c' };

export const threatWords = (grade: Grade | null): string => (grave(grade) ? `  ·  ${t(`threat.${grade}`)}` : '');
