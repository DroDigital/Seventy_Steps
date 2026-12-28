/**
 * The words of the talks, of those who wait at the places and of the Tall Man's path (2026-12-28): each file holds the three translations of
 * one person (or one part of the path) side by side, so that whoever translates somebody has one voice before them in all three. `tableIn`
 * makes a language's table of them (story/index.ts).
 */

export type Tongue = 'de' | 'fr' | 'es';

/** The English of each line, and its translation, in each of the three. */
export type ThreeTongues = Readonly<Record<Tongue, Readonly<Record<string, string>>>>;

export const tableIn = (all: Readonly<Record<string, ThreeTongues>>, l: Tongue): Readonly<Record<string, Readonly<Record<string, string>>>> =>
  Object.fromEntries(Object.entries(all).map(([id, t]) => [id, t[l]]));
