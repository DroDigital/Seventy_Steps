/**
 * The horrors whose blows, warnings and change of phase are drawn from their own bodies (docs/FX_FIDELITY.md, "The order of the work"), and
 * what each throws: the pilot first, the rest in batches, each once its author has judged the one before. `?fx=old` draws them as they
 * were, to compare. The list, the flag and the old drawing go when the last batch is done. Data only.
 */

/** What a horror's blows stand up out of the ground and draw through the air (data/fxMatter.ts). */
export type FxMatter = 'water';

const REWORKED: Readonly<Record<string, FxMatter>> = {
  father_dagon: 'water',
};

/** `old`: every horror drawn as before (`?fx=old`: main.ts). */
export const FX = { old: false };

/** What the blows of roster id `id` are made of, if it has been brought over: undefined for one still drawn as before. */
export const reworkedMatter = (id: string | undefined): FxMatter | undefined => (FX.old || !id || !Object.hasOwn(REWORKED, id) ? undefined : REWORKED[id]);

/** The horrors brought over so far. */
export const reworkedIds = (): readonly string[] => Object.keys(REWORKED);
