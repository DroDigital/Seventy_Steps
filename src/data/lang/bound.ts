/**
 * What never comes apart at the end of a line (2026-12-24): the space that French sets before its double marks and inside its quotation
 * marks, and the one before a percent sign. The tables are written with plain spaces and bound as they are read (index.ts, story/index.ts),
 * so no line on the screen opens with a mark. Pure.
 */

const NBSP = '\u00A0';

export function bound(line: string, lang: string): string {
  const held = line.replace(/ (?=%)/g, NBSP);
  return lang === 'fr' ? held.replace(/ (?=[:;!?»])/g, NBSP).replace(/« /g, `«${NBSP}`) : held;
}

/** A language's whole table, bound. */
export const boundTable = <T extends Readonly<Record<string, string>>>(table: T, lang: string): T => Object.fromEntries(Object.entries(table).map(([key, line]) => [key, bound(line, lang)])) as unknown as T;
