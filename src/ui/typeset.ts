/**
 * A text as a printer sets it (2026-12-24): its straight quotes turned the way they face, as its language prints them, and its apostrophes
 * raised. Half the documents were written with straight quotes and half with curled ones, and the period face draws a straight one curled,
 * the same way round at both ends of a saying. A change of a figure ("+2 → +3") is kept on one line. Pure.
 */

import { localeId } from '../core/i18n';

const QUOTES: Readonly<Record<ReturnType<typeof localeId>, readonly [open: string, close: string]>> = { en: ['“', '”'], de: ['„', '“'], fr: ['«\u00a0', '\u00a0»'], es: ['«', '»'] };

export function typeset(line: string): string {
  const text = line.replace(/ → /g, '\u00a0→\u00a0');
  if (!/["']/.test(text)) return text;
  const [open, close] = QUOTES[localeId()];
  return text.replace(/(^|[\s([—–])"(?=\S)/g, `$1${open}`).replace(/"/g, close).replace(/'/g, '’');
}

/** The sentences of a line that teaches: each stays whole on a row of its own where one row does not hold them all, so that it is read at one glance (2026-12-29). */
export const sentencesOf = (text: string): string[] => text.split(/(?<=[.!?…](?:[)”’“"']|[\u00a0 ]?»)?) +(?=[\p{Lu}\d¡¿“„«"(])/u);
