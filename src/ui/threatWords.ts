/**
 * How a realm or a horror stands to the investigator, as the interface says it after a name (2026-11-28; systems/threat.ts): nothing
 * for one within their strength, else ` · hard at your strength` or ` · beyond you yet`, on a gate's line, a fog's prompt and the
 * map's card of a lair.
 */

import { t } from '../core/i18n';
import { grave, type Grade } from '../systems/threat';

export const threatWords = (grade: Grade | null): string => (grave(grade) ? `  ·  ${t(`threat.${grade}`)}` : '');
