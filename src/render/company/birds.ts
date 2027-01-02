/**
 * Where it is birds that keep him company (Dunwich, Vermont; docs/OUTSIDENESS.md 8.5) the whippoorwills stop, all of them at once, and those that are only heard stop with those that sit in
 * the trees: said once a frame by render/company/company.ts, asked by the sounds of the land (audio/ambience.ts) and of its places (audio/atm/places.ts). No imports.
 */

export const BIRDS = { hold: false };

/** Whether a sound of this name is theirs, and they are still. */
export const birdStill = (name: string | undefined): boolean => BIRDS.hold && !!name && name.includes('whippoorwill');
