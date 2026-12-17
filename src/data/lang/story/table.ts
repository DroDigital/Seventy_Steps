/**
 * Merges multiple story tables by creature/topic key so a creature appearing in two split translation files keeps all lines from each.
 */

export function mergeStoryTables<T extends Readonly<Record<string, Readonly<Record<string, string>>>>>(...tables: readonly T[]): Record<string, Readonly<Record<string, string>>> {
  const out: Record<string, Record<string, string>> = {};
  for (const table of tables) for (const [key, lines] of Object.entries(table)) out[key] = { ...(out[key] ?? {}), ...lines };
  return out;
}
