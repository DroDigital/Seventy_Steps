/**
 * The pictures a creature's model wears as its generator made them (2026-12-27, the author: "Please apply the original Tripo textures to
 * all in-game enemies without baking them"; docs/CREATURE_MODELS.md §6, tools/creatures/wear.py): each lies whole on the sheet of the body's
 * unwrap, with the few patches over them that are none of the generator's, and its alpha says how far a place is lit of itself. A sheet is made
 * when a body that wears it is first drawn: its pictures are fetched and decoded off the main thread, then handed to the graphics card some
 * rows a frame, between one picture and the next, so that no frame waits for one; till it is whole the body wears the small page its file holds.
 * The sheets nobody has worn for longest are let go when room is short. The menus have a renderer of their own, and sheets of their own on it.
 */

import * as THREE from 'three';
import type { CreatureModel, ModelSheet } from './modelFormat';

/** How much a renderer keeps of them: texels on the graphics card at once (four bytes each, and a third over for the smaller copies), the seconds since it was last worn under which a sheet is kept however short room is, and how many are made at a time. */
export interface Room { texels: number; rest: number; atOnce: number }

export const SHEETS = {
  game: { texels: 32 * 2048 * 2048, rest: 30, atOnce: Infinity } as Room,
  menus: { texels: 6 * 2048 * 2048, rest: 1, atOnce: 2 } as Room, // (one creature or person on a page, and a list of faces drawn one after another)
  share: 2048 * 512, // texels handed to the graphics card a frame, while there is a game to be seen
  patience: 6, // the seconds a loading waits for them at the most
  anisotropy: 4, // how much finer a face turned from the eye is read along its length
  making: 0, // the sheets begun and not yet whole (tools/creature_shots.mjs waits for them)
};

/** What of a sheet is in a skin: what names it, and what names none. */
const inSkin = <T extends { skins?: readonly string[] }>(all: readonly T[], skin: string): T[] => all.filter((p) => !p.skins || p.skins.includes(skin));

/** Whether a skin's sheet is another skin's, texel for texel: the first of `skins` it is alike to, itself if none. */
export function sheetSkin(sheet: ModelSheet, skins: readonly string[], skin: string): string {
  const parts = (s: string): unknown[] => [...inSkin(sheet.pieces, s), ...inSkin(sheet.patches, s), ...inSkin(sheet.glows, s)];
  const mine = parts(skin);
  return skins.find((s) => {
    const theirs = parts(s);
    return theirs.length === mine.length && theirs.every((p, i) => p === mine[i]);
  }) ?? skin;
}

interface Copy { from: THREE.Texture; region: THREE.Box2; to: THREE.Vector2; last?: ImageBitmap }
interface Kept {
  target: THREE.WebGLRenderTarget | null; // (made as the first of it is handed over)
  name: string;
  size: readonly [number, number];
  texels: number;
  worn: number;
  copies: Copy[];
  glow: THREE.DataTexture | null;
  stands: 'fetched' | 'handed' | 'whole' | 'none'; // being fetched, being handed over, whole, or not to be had
}

const keyOf = (model: CreatureModel, skin: string): string => `${model.sheet!.from}:${model.id}:${skin}`;

async function pictureOf(from: string, texture: string, size: readonly [number, number]): Promise<ImageBitmap> {
  const response = await fetch(`${import.meta.env.BASE_URL}${from}/textures/${texture}.jpg`);
  if (!response.ok) throw new Error(`${texture}.jpg: ${response.status}`);
  const image = await createImageBitmap(await response.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  if (image.width !== size[0] || image.height !== size[1]) throw new Error(`${texture}.jpg is ${image.width} x ${image.height}, not ${size.join(' x ')}`);
  return image;
}

/** A sheet's maps of what is lit of itself, as one of the whole of it (a quarter of its size each way, or as its maps are): how much of a place is not. Null if it has none. */
export function glowMap(sheet: ModelSheet, skin: string): { data: Uint8Array; size: [number, number] } | null {
  const glows = inSkin(sheet.glows, skin);
  if (!glows.length) return null;
  const cell = glows[0].size[0] / glows[0].cells[0]; // (one for all of a sheet: tools/creatures/wear_sheet.py GLOW)
  const [w, h] = [Math.ceil(sheet.size[0] / cell), Math.ceil(sheet.size[1] / cell)];
  const data = new Uint8Array(w * h).fill(255);
  for (const g of glows) {
    const [x, y] = [Math.round(g.at[0] / cell), Math.round(g.at[1] / cell)];
    for (let i = 0; i < g.lit.length; i++) data[(y + Math.floor(i / g.cells[0])) * w + x + (i % g.cells[0])] = 255 - g.lit[i];
  }
  return { data, size: [w, h] };
}

/** Lays a map over a sheet's alpha, and leaves the least of the two there: the colours under it stay as they are. */
const glowPass = {
  scene: new THREE.Scene(),
  camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  material: new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: null } }, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor,
    blendEquationAlpha: THREE.MinEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D uGlow; varying vec2 vUv; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, texture2D(uGlow, vUv).r); }',
  }),
};
const glowQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowPass.material);
glowQuad.frustumCulled = false;
glowPass.scene.add(glowQuad);

/** The sheets one graphics card holds. */
export class SheetStore {
  /** Whether a body drawn since this was last put to false had to do without its sheet: a picture that is drawn once is then drawn again. */
  lacking = false;
  private readonly kept = new Map<string, Kept>();
  private readonly settling: (() => void)[] = [];
  private going = false;
  private veiled = 0; // how many wait for them behind a veil

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly room: Room) {
    renderer.domElement.addEventListener('webglcontextrestored', () => this.forget()); // (what was on the card is gone: they are made again as they are asked for)
  }

  /** The sheet `model` wears in `skin` once it is whole, asked for each frame a body in it is drawn; null while it is being made. */
  take(model: CreatureModel, skin: string): THREE.Texture | null {
    const key = keyOf(model, skin);
    let k = this.kept.get(key);
    if (!k && this.begun < this.room.atOnce) this.kept.set(key, (k = this.begin(model, skin)));
    if (k) k.worn = performance.now();
    if (k?.stands === 'whole') return k.target!.texture;
    if (k?.stands !== 'none') this.lacking = true;
    return null;
  }

  /** When every sheet that has been asked for is whole, or is known not to be had. */
  settled(): Promise<void> {
    return this.begun ? new Promise((done) => this.settling.push(done)) : Promise.resolve();
  }

  /** The same behind a veil, which waits for no more than SHEETS.patience: with no frame to keep smooth, what has been read is handed over at once. */
  async behindVeil(): Promise<void> {
    this.veiled++;
    await Promise.race([this.settled(), new Promise((done) => setTimeout(done, SHEETS.patience * 1000))]);
    this.veiled--;
  }

  private get begun(): number {
    let n = 0;
    for (const k of this.kept.values()) if (k.stands === 'fetched' || k.stands === 'handed') n++;
    return n;
  }

  /** A sheet asked for: its pictures are sent for. The graphics card is not touched here, for a body may ask in the midst of being drawn: `hand` does that, between two frames. */
  private begin(model: CreatureModel, skin: string): Kept {
    const sheet = model.sheet!;
    const lit = glowMap(sheet, skin);
    const glow = lit && new THREE.DataTexture(lit.data, ...lit.size, THREE.RedFormat, THREE.UnsignedByteType);
    if (glow) {
      glow.magFilter = glow.minFilter = THREE.LinearFilter;
      glow.unpackAlignment = 1;
      glow.needsUpdate = true;
    }
    const kept: Kept = { target: null, name: keyOf(model, skin), size: sheet.size, texels: sheet.size[0] * sheet.size[1], worn: 0, copies: [], glow, stands: 'fetched' };
    SHEETS.making++;
    const pieces = inSkin(sheet.pieces, skin);
    Promise.all(pieces.map((p) => pictureOf(sheet.from, p.texture, p.size))).then((images) => {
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
      if (this.going) return;
      this.going = true;
      requestAnimationFrame(this.hand);
    }).catch((error) => {
      glow?.dispose();
      kept.texels = 0;
      this.done(kept, 'none');
      console.warn(`creature ${model.id}: its pictures could not be read, and it wears its small page`, error);
    });
    return kept;
  }

  /** The room of a sheet on the graphics card, and its smaller copies'. */
  private made({ name, size }: Kept): THREE.WebGLRenderTarget {
    const target = new THREE.WebGLRenderTarget(size[0], size[1], {
      magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false,
      anisotropy: Math.min(SHEETS.anisotropy, this.renderer.capabilities.getMaxAnisotropy()),
    });
    target.texture.name = `${name}:sheet`;
    this.renderer.initRenderTarget(target);
    return target;
  }

  /** A frame's share of what is waiting handed over, and so each frame till nothing waits. */
  private readonly hand = (): void => {
    const { renderer } = this;
    const [was, face, level] = [renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel()];
    let left = this.veiled ? Infinity : SHEETS.share;
    for (const k of this.kept.values()) {
      if (k.stands !== 'handed') continue;
      if (!k.target) this.clear();
      const target = (k.target ??= this.made(k));
      while (left > 0 && k.copies.length) {
        const c = k.copies.shift()!;
        target.texture.generateMipmaps = k.copies.length === 0; // (the smaller copies are made once, of the whole)
        renderer.copyTextureToTexture(c.from, target.texture, c.region, c.to);
        left -= (c.region.max.x - c.region.min.x) * (c.region.max.y - c.region.min.y);
        c.last?.close();
      }
      if (k.copies.length) break;
      if (k.glow) this.light(target, k.glow);
      k.glow = null;
      this.done(k, 'whole');
    }
    renderer.setRenderTarget(was, face, level); // (a new target leaves none bound)
    this.going = [...this.kept.values()].some((k) => k.stands === 'handed');
    if (this.going) requestAnimationFrame(this.hand);
  };

  private done(k: Kept, stands: 'whole' | 'none'): void {
    k.stands = stands;
    SHEETS.making--;
    if (!this.begun) for (const settled of this.settling.splice(0)) settled();
  }

  /** What of the sheet is lit of itself, laid into its alpha. */
  private light(target: THREE.WebGLRenderTarget, glow: THREE.DataTexture): void {
    const { renderer } = this;
    const clears = renderer.autoClear;
    glowPass.material.uniforms.uGlow.value = glow;
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    renderer.render(glowPass.scene, glowPass.camera);
    renderer.autoClear = clears;
    glow.dispose();
  }

  private drop(key: string, k: Kept): void {
    k.target?.dispose();
    this.kept.delete(key);
  }

  /** Room made for what is begun: what was worn longest ago goes first, and nothing worn lately. */
  private clear(): void {
    let held = 0;
    for (const k of this.kept.values()) held += k.texels;
    const now = performance.now();
    for (const [key, k] of [...this.kept].sort((a, b) => a[1].worn - b[1].worn)) {
      if (held <= this.room.texels || now - k.worn < this.room.rest * 1000) return;
      if (k.stands !== 'whole') continue;
      this.drop(key, k);
      held -= k.texels;
    }
  }

  private forget(): void {
    for (const [key, k] of [...this.kept]) if (k.stands === 'whole') this.drop(key, k); // (what is being made goes on)
  }
}

const stores = new WeakMap<THREE.WebGLRenderer, SheetStore>();

/** The sheets of the renderer that draws a body; `room`: how much it keeps of them, said the first time it is asked. */
export function sheetsOf(renderer: THREE.WebGLRenderer, room = SHEETS.game): SheetStore {
  let store = stores.get(renderer);
  if (!store) stores.set(renderer, (store = new SheetStore(renderer, room)));
  return store;
}
