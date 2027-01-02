/**
 * The coats a small life's kind go in (data/lifeModels.ts): the picture its sculpt came with, its fur turned to another colour and every hair, stripe
 * and shadow of it kept; what is not fur (a cat's collar, its eyes, its nose) is left as it is. A page has at most 256 colours, so it is the colours
 * that are turned, not the texels; those of its eyes are apart (lit of themselves: the page's alpha; tools/fauna/bake.py), and never turned. Pure: no Three.js.
 */

import type { Coat } from '../../data/lifeModels';
import type { CreatureModel } from './modelFormat';

/** Whether a colour (0..1) is fur: from red-brown round to straw, or as good as grey and not dark blue; a collar is bluer. */
export function furry(r: number, g: number, b: number): boolean {
  return r >= g * 0.97 && g >= b * 0.93;
}

const luma = (r: number, g: number, b: number): number => 0.3 * r + 0.59 * g + 0.11 * b;

/** A model in one of its kind's coats: the same body, its page's fur turned. */
export function coated(model: CreatureModel, coat: Coat | 'own', name: string): CreatureModel {
  const page = model.pages[model.skins.base[0]];
  const from = page.rgba;
  const rgba = new Uint8Array(from);
  let [sum, n] = [0, 0];
  for (let i = 0; i < from.length; i += 4) {
    const [r, g, b] = [from[i] / 255, from[i + 1] / 255, from[i + 2] / 255];
    if (from[i + 3] === 0 && furry(r, g, b)) [sum, n] = [sum + luma(r, g, b), n + 1];
  }
  const mean = sum / Math.max(1, n);
  const turned = new Map<number, number>(); // a colour, and what it becomes
  for (let i = 0; i < from.length && coat !== 'own'; i += 4) {
    if (from[i + 3] > 0) continue;
    const key = (from[i] << 16) | (from[i + 1] << 8) | from[i + 2];
    let to = turned.get(key);
    if (to === undefined) {
      const [r, g, b] = [from[i] / 255, from[i + 1] / 255, from[i + 2] / 255];
      to = key;
      if (furry(r, g, b)) {
        const lit = Math.max(0.25, 1 + coat.contrast * (luma(r, g, b) / mean - 1));
        const [x, y, z] = coat.colour.map((c) => Math.max(0, Math.min(255, Math.round(c * lit * 255))));
        to = (x << 16) | (y << 8) | z;
      }
      turned.set(key, to);
    }
    rgba[i] = to >> 16;
    rgba[i + 1] = (to >> 8) & 255;
    rgba[i + 2] = to & 255;
  }
  const matter = coat === 'own' ? model.meta.matter : [...coat.colour]; // (what it is toned from)
  return { ...model, id: `${model.id}_${name}`, pages: [{ ...page, rgba }], skins: { base: [0] }, meta: { ...model.meta, matter } };
}
