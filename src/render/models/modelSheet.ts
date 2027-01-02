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
import { morphTurn } from './modelMorphs';
import { pictureAt } from './pictures';

/** How much a renderer keeps of them: texels on the graphics card at once (four bytes each, and a third over for the smaller copies), the seconds since it was last worn under which a sheet is kept however short room is, and how many are made at a time. */
export interface Room { texels: number; rest: number; atOnce: number }

export const SHEETS = {
  game: { texels: 20 * 2048 * 2048, rest: 30, atOnce: Infinity } as Room, // (447 MB. What lives about one place of the world wears 169 MB of them in the middle, 347 in nineteen places of twenty, 568 at the most, all of which it keeps)
  menus: { texels: 6 * 2048 * 2048, rest: 1, atOnce: 2 } as Room, // (one creature or person on a page, and a list of faces drawn one after another)
  share: 2048 * 512, // texels handed to the graphics card a frame, while there is a game to be seen
  ahead: 0.5, // the seconds between two askings for what is about and not to be seen (shorter than any veil, so that a loading waits for all there is where it ends),
  about: 45, // and how near the investigator, in metres, a person has theirs made whichever way the eye looks
  patience: 6, // the seconds a loading waits for them at the most
  fresh: 4, // the seconds one that has just been made is kept for the body it was made for, however short room is
  again: 5, // the seconds after which one whose pictures could not be read is asked for again, and twice as many each time after,
  tries: 6, // so often in all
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

/** The skins `model` wears in `skin`, each a sheet of its own: that skin, and the page one of its morphs turns it to (render/models/modelMorphs.ts). */
export function skinsWorn(model: CreatureModel, skin: string): string[] {
  const turn = morphTurn(model);
  return [sheetSkin(model.sheet!, Object.keys(model.skins), skin), ...(turn ? [model.pages[turn.page].name] : [])];
}

interface Copy { from: THREE.Texture; region: THREE.Box2; to: THREE.Vector2; last?: ImageBitmap }
interface Kept {
  target: THREE.WebGLRenderTarget | null; // (made as the first of it is handed over)
  name: string;
  size: readonly [number, number];
  ground: THREE.Color; // what lies on it where no picture does
  texels: number;
  worn: number; // when a body in it was last drawn, or it became whole
  fresh: boolean; // whole, and not worn yet
  copies: Copy[];
  glow: THREE.DataTexture | null;
  stands: 'fetched' | 'handed' | 'whole' | 'none'; // being fetched, being handed over, whole, or not to be had
  tries: number; // how often its pictures have been asked for,
  again: number; // and when they are asked for again, if they could not be read
}

const bodyOf = (model: CreatureModel): string => `${model.sheet!.from}:${model.id}:`;
const keyOf = (model: CreatureModel, skin: string): string => bodyOf(model) + skin;

/** The pictures of a sheet, all of them or none: one alone is of no use. */
async function picturesOf(from: string, pieces: ModelSheet['pieces']): Promise<ImageBitmap[]> {
  const read = await Promise.allSettled(pieces.map((p) => pictureAt(`${import.meta.env.BASE_URL}${from}/textures/${p.texture}.jpg`, p.size)));
  const failed = read.find((r) => r.status === 'rejected');
  const images = read.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  if (!failed) return images;
  for (const image of images) image.close();
  throw failed.reason;
}

/** The colour of a body's small page, in the mean: what lies on its sheet where no picture does. The smaller copies of the sheet have a little of that along
 * the pictures' edges, where black would show as a dark seam. */
function groundOf(model: CreatureModel, skin: string): THREE.Color {
  const { rgba } = model.pages.find((p) => p.name === skin) ?? model.pages[0];
  const step = 28; // (every seventh texel)
  const sum = [0, 0, 0];
  for (let i = 0; i < rgba.length; i += step) for (let c = 0; c < 3; c++) sum[c] += rgba[i + c];
  const n = 255 * Math.ceil(rgba.length / step);
  return new THREE.Color().setRGB(sum[0] / n, sum[1] / n, sum[2] / n);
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
  /** Whether a body drawn since `reckon` had to do without its sheet, which is being made: a picture that is drawn once is then drawn again. */
  lacking = false;
  /** When a sheet is asked for again that a body drawn since then had to do without because a picture of it could not be read. */
  due = Infinity;
  /** While a body is drawn for its outline alone, in which nothing of a picture is seen: none is asked for. */
  outline = false;
  /** While the one body a page is about is drawn: its sheet need not wait for those of a list, and is handed over before them. */
  first = false;
  private show = ''; // (whose it is: how the names of its sheets begin, for a body may wear two, one turning to the other)
  private readonly kept = new Map<string, Kept>();
  private readonly settling: (() => void)[] = [];
  private readonly nexts: (() => void)[] = [];
  private going = false;
  private veiled = 0; // how many wait for them behind a veil

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly room: Room) {
    renderer.domElement.addEventListener('webglcontextrestored', () => this.forget()); // (what was on the card is gone: they are made again as they are asked for)
  }

  /** The sheet `model` wears in `skin` once it is whole, asked for each frame a body in it is drawn; null while it is being made. */
  take(model: CreatureModel, skin: string): THREE.Texture | null {
    const k = this.outline ? this.kept.get(keyOf(model, skin)) : this.asked(model, skin);
    if (k?.stands === 'whole') {
      k.fresh = false;
      return k.target!.texture;
    }
    if (this.outline) return null;
    if (k?.stands === 'none') this.due = Math.min(this.due, k.again);
    else this.lacking = true;
    return null;
  }

  /** Before a picture that is drawn once: what it has to do without is told from here on. */
  reckon(): void {
    [this.lacking, this.due] = [false, Infinity];
  }

  /** Whether anything drawn since `reckon` had to do without a sheet that is still to come. */
  get bare(): boolean {
    return this.lacking || this.due < Infinity;
  }

  /** When what was drawn since `reckon` can be drawn anew in the whole of its pictures; null where it was, or has none to wait for. */
  anew(): Promise<void> | null {
    if (this.lacking) return this.settled();
    const { due } = this;
    return due < Infinity ? new Promise((done) => setTimeout(done, Math.max(0, due - performance.now()))) : null;
  }

  /** Has the sheets made of a body that is not to be seen yet, but may be at any moment; and holds them, asked every SHEETS.ahead seconds. */
  ahead(model: CreatureModel, skin: string): void {
    if (!model.sheet || this.room.atOnce < Infinity) return; // (a page of the menus' shows what it shows)
    for (const worn of skinsWorn(model, skin)) this.asked(model, worn);
  }

  private asked(model: CreatureModel, skin: string): Kept | undefined {
    const key = keyOf(model, skin);
    const now = performance.now();
    let k = this.kept.get(key);
    const again = k?.stands === 'none' && now >= k.again;
    if (this.first) this.show = bodyOf(model);
    if ((!k || again) && this.begun < this.room.atOnce + Number(this.first)) this.kept.set(key, (k = this.begin(model, skin, k?.tries)));
    if (k) k.worn = now;
    return k;
  }

  /** When every sheet that has been asked for is whole, or is known not to be had. */
  settled(): Promise<void> {
    return this.begun ? new Promise((done) => this.settling.push(done)) : Promise.resolve();
  }

  /** When the next of the sheets being made is whole, or is known not to be had; at once where none is being made. */
  next(): Promise<void> {
    return this.begun ? new Promise((done) => this.nexts.push(done)) : Promise.resolve();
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
  private begin(model: CreatureModel, skin: string, tries = 0): Kept {
    const sheet = model.sheet!;
    const lit = glowMap(sheet, skin);
    const glow = lit && new THREE.DataTexture(lit.data, ...lit.size, THREE.RedFormat, THREE.UnsignedByteType);
    if (glow) {
      glow.magFilter = glow.minFilter = THREE.LinearFilter;
      glow.unpackAlignment = 1;
      glow.needsUpdate = true;
    }
    const kept: Kept = {
      target: null, name: keyOf(model, skin), size: sheet.size, ground: groundOf(model, skin), texels: sheet.size[0] * sheet.size[1], worn: 0, fresh: false, copies: [], glow,
      stands: 'fetched', tries: tries + 1, again: Infinity,
    };
    SHEETS.making++;
    const pieces = inSkin(sheet.pieces, skin);
    picturesOf(sheet.from, pieces).then((images) => {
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
      if (kept.tries < SHEETS.tries) kept.again = performance.now() + SHEETS.again * 1000 * 2 ** tries;
      this.done(kept, 'none');
      console.warn(`creature ${model.id}: its pictures could not be read, and it wears its small page`, error);
    });
    return kept;
  }

  /** The room of a sheet on the graphics card, and its smaller copies'. It is left bound: `hand` puts back what was. */
  private made({ name, size, ground }: Kept): THREE.WebGLRenderTarget {
    const target = new THREE.WebGLRenderTarget(size[0], size[1], {
      magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false,
      anisotropy: Math.min(SHEETS.anisotropy, this.renderer.capabilities.getMaxAnisotropy()),
    });
    target.texture.name = `${name}:sheet`;
    const { renderer } = this;
    const [colour, alpha] = [renderer.getClearColor(new THREE.Color()), renderer.getClearAlpha()];
    renderer.setRenderTarget(target);
    renderer.setClearColor(ground, 1); // (a sheet's alpha is how far a place is not lit of itself)
    renderer.clear(true, false, false);
    renderer.setClearColor(colour, alpha);
    return target;
  }

  /** A frame's share of what is waiting handed over, and so each frame till nothing waits. */
  private readonly hand = (): void => {
    const { renderer } = this;
    const [was, face, level] = [renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel()];
    let left = this.veiled ? Infinity : SHEETS.share;
    for (const k of [...this.kept].sort((a, b) => Number(b[0].startsWith(this.show)) - Number(a[0].startsWith(this.show))).map(([, k]) => k)) {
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
    if (stands === 'whole') Object.assign(k, { worn: performance.now(), fresh: true });
    SHEETS.making--;
    for (const next of this.nexts.splice(0)) next();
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

  /** Room made for what is begun: what was worn longest ago goes first, and nothing worn lately, nor what has only just been made. */
  private clear(): void {
    let held = 0;
    for (const k of this.kept.values()) held += k.texels;
    const now = performance.now();
    for (const [key, k] of [...this.kept].sort((a, b) => a[1].worn - b[1].worn)) {
      if (held <= this.room.texels || now - k.worn < this.room.rest * 1000) return;
      if (k.stands !== 'whole' || (k.fresh && now - k.worn < SHEETS.fresh * 1000)) continue;
      this.drop(key, k);
      held -= k.texels;
    }
  }

  /** What was on the graphics card is gone: what is only being read goes on. */
  private forget(): void {
    for (const [key, k] of [...this.kept]) {
      if (!k.target) continue;
      if (k.stands === 'handed') {
        for (const c of k.copies.splice(0)) c.last?.close();
        this.done(k, 'none');
      }
      this.drop(key, k);
    }
  }
}

const stores = new WeakMap<THREE.WebGLRenderer, SheetStore>();

/** The sheets of the renderer that draws a body; `room`: how much it keeps of them, said the first time it is asked. */
export function sheetsOf(renderer: THREE.WebGLRenderer, room = SHEETS.game): SheetStore {
  let store = stores.get(renderer);
  if (!store) stores.set(renderer, (store = new SheetStore(renderer, room)));
  return store;
}
