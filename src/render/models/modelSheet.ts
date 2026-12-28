/**
 * The pictures a creature's model wears as its generator made them (2026-12-27, the author: "Please apply the original Tripo textures to
 * all in-game enemies without baking them"; docs/CREATURE_MODELS.md §6, tools/creatures/wear.py): each lies whole on the sheet of the body's
 * unwrap, with the few patches over them that are none of the generator's. A sheet is made when a body that wears it is first drawn: its
 * pictures are fetched and decoded off the main thread, then handed to the graphics card some rows a frame, so that no frame waits for one;
 * till it is whole the body wears the small page its file holds. The sheets nobody has worn for longest are let go when room is short.
 */

import * as THREE from 'three';
import type { CreatureModel, ModelSheet } from './modelFormat';

export const SHEETS = {
  room: 32 * 2048 * 2048, // texels kept on the graphics card at once (four bytes each, and a third over for the smaller copies)
  rest: 30, // seconds since it was last worn, under which a sheet is kept however short room is
  share: 2048 * 512, // texels handed to the graphics card a frame
  anisotropy: 4, // how much finer a face turned from the eye is read along its length
  making: 0, // the sheets asked for and not yet whole (tools/creature_shots.mjs waits for them)
};

/** What of a sheet is in a skin: what names it, and what names none. */
const inSkin = <T extends { skins?: readonly string[] }>(all: readonly T[], skin: string): T[] => all.filter((p) => !p.skins || p.skins.includes(skin));

/** Whether a skin's sheet is another skin's, texel for texel: the first of `skins` it is alike to, itself if none. */
export function sheetSkin(sheet: ModelSheet, skins: readonly string[], skin: string): string {
  const parts = (s: string): unknown[] => [...inSkin(sheet.pieces, s), ...inSkin(sheet.patches, s)];
  const mine = parts(skin);
  return skins.find((s) => {
    const theirs = parts(s);
    return theirs.length === mine.length && theirs.every((p, i) => p === mine[i]);
  }) ?? skin;
}

interface Copy { from: THREE.Texture; region: THREE.Box2; to: THREE.Vector2; last?: ImageBitmap }
interface Kept { texture: THREE.DataTexture; texels: number; worn: number; copies: Copy[]; stands: 'fetched' | 'handed' | 'whole' | 'none' } // (being fetched, being handed over, whole, or not to be had)

async function pictureOf(texture: string, size: readonly [number, number]): Promise<ImageBitmap> {
  const response = await fetch(`${import.meta.env.BASE_URL}creatures/textures/${texture}.jpg`);
  if (!response.ok) throw new Error(`${texture}.jpg: ${response.status}`);
  const image = await createImageBitmap(await response.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  if (image.width !== size[0] || image.height !== size[1]) throw new Error(`${texture}.jpg is ${image.width} x ${image.height}, not ${size.join(' x ')}`);
  return image;
}

/** The sheets one graphics card holds. */
export class SheetStore {
  private readonly kept = new Map<string, Kept>();
  private stepped = -1;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    renderer.domElement.addEventListener('webglcontextrestored', () => this.forget()); // (what was on the card is gone: they are made again as they are asked for)
  }

  /** The sheet `model` wears in `skin` once it is whole, asked for each frame a body in it is drawn; null while it is being made. */
  take(model: CreatureModel, skin: string): THREE.Texture | null {
    const key = `${model.id}:${skin}`;
    let k = this.kept.get(key);
    if (!k) this.kept.set(key, (k = this.begin(model, skin)));
    k.worn = performance.now();
    this.step();
    return k.stands === 'whole' ? k.texture : null;
  }

  private begin(model: CreatureModel, skin: string): Kept {
    const sheet = model.sheet!;
    const [w, h] = sheet.size;
    this.clear(w * h);
    const texture = new THREE.DataTexture(null, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    texture.name = `creature:${model.id}:${skin}:sheet`;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = Math.min(SHEETS.anisotropy, this.renderer.capabilities.getMaxAnisotropy());
    texture.generateMipmaps = true; // (its smaller copies' room is taken as it is made)
    texture.source.dataReady = false; // (and its texels come by `step`)
    texture.needsUpdate = true;
    const kept: Kept = { texture, texels: w * h, worn: 0, copies: [], stands: 'fetched' };
    SHEETS.making++;
    const pieces = inSkin(sheet.pieces, skin);
    Promise.all(pieces.map((p) => pictureOf(p.texture, p.size))).then((images) => {
      images.forEach((image, i) => {
        const [from, { at }] = [new THREE.Texture(image), pieces[i]];
        const rows = Math.max(1, Math.floor(SHEETS.share / image.width));
        for (let y = 0; y < image.height; y += rows) {
          const top = Math.min(y + rows, image.height);
          kept.copies.push({ from, region: new THREE.Box2(new THREE.Vector2(0, y), new THREE.Vector2(image.width, top)), to: new THREE.Vector2(at[0], at[1] + y), ...(top === image.height && { last: image }) });
        }
      });
      for (const p of inSkin(sheet.patches, skin)) {
        const from = new THREE.DataTexture(p.rgba, p.size[0], p.size[1], THREE.RGBAFormat, THREE.UnsignedByteType);
        kept.copies.push({ from, region: new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(...p.size)), to: new THREE.Vector2(...p.at) });
      }
      kept.stands = 'handed';
    }).catch((error) => {
      kept.stands = 'none';
      kept.texels = 0;
      SHEETS.making--;
      console.warn(`creature ${model.id}: its pictures could not be read, and it wears its small page`, error);
    });
    return kept;
  }

  /** A frame's share of what is waiting handed over, however many bodies ask in it. */
  private step(): void {
    const frame = this.renderer.info.render.frame;
    if (frame === this.stepped) return;
    this.stepped = frame;
    let left = SHEETS.share;
    for (const k of this.kept.values()) {
      if (k.stands !== 'handed') continue;
      while (left > 0 && k.copies.length) {
        const c = k.copies.shift()!;
        k.texture.generateMipmaps = k.copies.length === 0; // (the smaller copies are made once, of the whole)
        this.renderer.copyTextureToTexture(c.from, k.texture, c.region, c.to);
        left -= (c.region.max.x - c.region.min.x) * (c.region.max.y - c.region.min.y);
        c.last?.close();
      }
      if (k.copies.length) return;
      k.stands = 'whole';
      SHEETS.making--;
    }
  }

  /** Room made for so many texels more: what was worn longest ago goes first, and nothing worn lately. */
  private clear(texels: number): void {
    let held = texels;
    for (const k of this.kept.values()) held += k.texels;
    const now = performance.now();
    for (const [key, k] of [...this.kept].sort((a, b) => a[1].worn - b[1].worn)) {
      if (held <= SHEETS.room || now - k.worn < SHEETS.rest * 1000) return;
      if (k.stands !== 'whole') continue;
      k.texture.dispose();
      this.kept.delete(key);
      held -= k.texels;
    }
  }

  private forget(): void {
    for (const [key, k] of [...this.kept]) {
      if (k.stands !== 'whole') continue; // (what is being made goes on)
      k.texture.dispose();
      this.kept.delete(key);
    }
  }
}

const stores = new WeakMap<THREE.WebGLRenderer, SheetStore>();

/** The sheets of the renderer that draws a body. */
export function sheetsOf(renderer: THREE.WebGLRenderer): SheetStore {
  let store = stores.get(renderer);
  if (!store) stores.set(renderer, (store = new SheetStore(renderer)));
  return store;
}
