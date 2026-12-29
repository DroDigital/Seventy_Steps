/**
 * A name inside a line of the interface (2026-12-28): in English its article stands small after other words ("Call on the Night Operator",
 * "Slay the Dunwich Horror"), as it does in any sentence. The other languages set a name after a colon, as it is written: their articles and
 * cases would bend with the sentence around them ("Parlez à : Le père Iwanicki"). Pure.
 */

import { localeId } from '../core/i18n';

/** `name`, already in the language chosen, as it stands after other words. */
export const nameWithin = (name: string): string => (localeId() === 'en' ? name.replace(/^(?:The|An?) /, (article) => article.toLowerCase()) : name);
