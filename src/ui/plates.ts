/**
 * The plates (2026-12-23, asked for: every menu made to look better): a view of each Elder Sign's own ground, taken from the game itself
 * (tools/realm_plates.mjs, packed into public/plates by tools/realm_plates.py), shown beside its name where one travels from it, on a
 * saved dream's row and in the journal. One a sign, named by its id; a realm is shown by the first of its signs.
 */

import { worldLayout } from '../world/placements';

/** The picture of a sign's ground. */
export const plateOf = (sign: string): string => `${import.meta.env.BASE_URL}plates/${sign}.webp`;

/** The picture of a realm: its first sign's. */
export function regionPlate(region: string): string {
  const sign = worldLayout().signs.find((s) => s.region === region);
  return sign ? plateOf(sign.id) : '';
}

/** The picture of a mount, as it stands before the coach house. */
export const mountPlate = (id: string): string => `${import.meta.env.BASE_URL}plates/mount_${id}.webp`;

/** A view small, to stand before a name in a list. */
export function viewIcon(src: string): HTMLElement {
  const i = document.createElement('i');
  i.className = 'icon view';
  i.style.backgroundImage = `url("${src}")`;
  return i;
}

/** A sign's ground small. */
export const plateIcon = (sign: string): HTMLElement => viewIcon(plateOf(sign));
