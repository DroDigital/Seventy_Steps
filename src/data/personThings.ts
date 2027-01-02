/**
 * The small things somebody who waits at a place works with that have a model of their own (2026-12-29; tools/people/thing.py makes them, render/personThings.ts
 * reads them): whose each is, by the person's id. They are sent for with the person's body, and go into the demo with whoever stands in it. Data only.
 */

export const PERSON_THINGS: Readonly<Record<string, readonly string[]>> = {
  iwanicki: ['trowel', 'mortar_bucket'],
  clapham_lee: ['black_case'],
};

export const thingsOf = (who: string): readonly string[] => PERSON_THINGS[who] ?? [];
