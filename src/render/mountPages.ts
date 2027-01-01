/**
 * The pages of a mount that wears its pictures whole (docs/MOUNTS.md "The surface"; tools/mounts/relief.py `pages`): its colours, every one of them as it was
 * painted, and a page of its forms: for each texel how it leans from the skin it lies on, right and up the page (rg: tangents, `MOUNT_LEAN` of them to the
 * byte's end), and how glossy it is (a). The investigator's page has each texel's own way in the bind (playerBody.ts); a wheel and its twin are one
 * place of a mount's page and look different ways, and what leans on them is the same (shaders/playerShade.ts `mountForm`).
 * In the file each lies deflated, a row as what it differs by from the row above it, and is opened once as the model is read.
 */
import * as THREE from 'three';
import { still } from '../core/jobs';
import type { CreatureModel } from './models/modelFormat';

interface Shelf { at: number; bytes: number }
interface Maps { width: number; height: number; colour: Shelf; lean: Shelf; sheen: Shelf }

/** Four bytes to a texel, rows from v = 0 up, as a texture has them. */
export interface MountPages { width: number; height: number; colour: Uint8Array; form: Uint8Array }

interface MountTextures { colour: THREE.DataTexture; form: THREE.DataTexture }

const opened = new WeakMap<CreatureModel, MountPages>();
const made = new WeakMap<CreatureModel, MountTextures>();

async function taken(model: CreatureModel, { at, bytes }: Shelf, across: number, rows: number): Promise<Uint8Array> {
  const stream = new Blob([model.slice(at, bytes)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const page = new Uint8Array(await new Response(stream).arrayBuffer());
  await still();
  if (page.length !== across * rows) throw new Error('a page of it is not whole');
  for (let i = across; i < page.length; i++) page[i] += page[i - across]; // (a byte: it goes round)
  return page;
}

/** Opens a mount's pages. */
export async function openMountPages(model: CreatureModel): Promise<void> {
  const maps = model.meta.maps as Maps;
  const { width, height } = maps;
  const [rgb, lean, sheen] = await Promise.all([taken(model, maps.colour, width * 3, height), taken(model, maps.lean, width * 2, height), taken(model, maps.sheen, width / 2, height / 2)]);
  await still();
  const colour = new Uint8Array(width * height * 4), form = new Uint8Array(width * height * 4);
  for (let row = 0, from = 0; row < height; row++) {
    const shine = (row >> 1) * (width >> 1);
    for (let c = 0, to = (height - 1 - row) * width * 4; c < width; c++, from++, to += 4) { // (the file's rows run top first)
      colour[to] = rgb[from * 3];
      colour[to + 1] = rgb[from * 3 + 1];
      colour[to + 2] = rgb[from * 3 + 2];
      colour[to + 3] = 255;
      form[to] = lean[from * 2];
      form[to + 1] = lean[from * 2 + 1];
      form[to + 3] = sheen[shine + (c >> 1)];
    }
  }
  opened.set(model, { width, height, colour, form });
}

export const mountPages = (model: CreatureModel): MountPages | undefined => opened.get(model);

/** One of them as a texture, smooth between its texels: the picture's own filter makes the pixels. */
function texture(name: string, data: Uint8Array, { width, height }: MountPages): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = name;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** The two as every mount of the model wears them, made once: another rider's, or the menu's, takes no more of the graphics card. (One let go while another is
 * worn is laid there again by itself.) */
export function mountTextures(model: CreatureModel): MountTextures {
  const pages = opened.get(model);
  if (!pages) throw new Error(`the pages of ${model.id} are not open`);
  let both = made.get(model);
  if (!both) made.set(model, (both = { colour: texture(`mount:${model.id}`, pages.colour, pages), form: texture(`mount:${model.id}:form`, pages.form, pages) }));
  return both;
}
