/**
 * The creatures on the menus' pages (2026-12-23, asked for: every menu made to look better), for the bestiary, the journal and the
 * achievements. A creature is its 3D model (2026-12-24, asked for: the models in place of the drawn frames; render/beastStage.ts): on its page
 * it stands, walks and strikes, and is turned with the mouse; beside its name in a list it is its head and shoulders, still, or while it has
 * not been met the shape of all of it. One that has no model here is shown as it was drawn: the author's own frames, unchanged, at a whole
 * number of the screen's pixels to one of theirs.
 */

import { modelled, paintModel } from '../render/beastStage';
import type { ReviewedArt, ReviewedEntity } from '../render/sprites/reviewed';
import { reviewedClips } from '../render/sprites/reviewed';
import type { SpriteAction, SpriteDirection } from '../render/sprites/directional';
import { whenInSight } from './inSight';
import { creatureArt } from './loading';
import { sharpness } from './uiScale';

let art: ReviewedArt | null = null;
const waiting = new Set<() => void>();
let asked = false;

/** The art once it is there: at once in a game, else when it has been read. */
function whenDrawn(then: () => void): void {
  if (art) return then();
  waiting.add(then);
  if (asked) return;
  asked = true;
  void creatureArt().then((a) => {
    art = a;
    waiting.forEach((fn) => fn());
    waiting.clear();
  }, () => void (asked = false));
}

/** What it does, one thing after another: its way of standing, coming on, and going by. */
const TURN: readonly (readonly [SpriteDirection, SpriteAction, seconds: number])[] = [['front', 'idle', 2.6], ['front', 'move', 2.8], ['left', 'move', 3.2], ['back', 'move', 2.4], ['right', 'move', 3.2]];
const LAP = TURN.reduce((s, [, , t]) => s + t, 0);

interface Shown {
  frame: number;
  mirror: boolean;
}

function shownAt(entity: ReviewedEntity, key: string, time: number): Shown {
  const clips = reviewedClips(entity, key);
  let t = ((time % LAP) + LAP) % LAP;
  let [side, action] = [TURN[0]![0], TURN[0]![1]];
  for (const [d, a, seconds] of TURN) {
    [side, action] = [d, a];
    if (t < seconds) break;
    t -= seconds;
  }
  const view = clips[side] ?? clips.front!;
  const clip = view[action] ?? view.move ?? view.idle ?? clips.front!.idle!;
  const rate = action === 'idle' ? 2.1 : clip.frames.length >= 6 ? 8 : 5;
  return { frame: clip.frames[Math.floor(t * rate) % clip.frames.length]!, mirror: clip.mirror_horizontal };
}

/** The box about what is painted in every frame it is shown by here, so nothing of it moves the picture. */
const boxes = new Map<string, readonly [number, number, number, number]>();
function boxOf(a: ReviewedArt, entity: ReviewedEntity, key: string): readonly [number, number, number, number] {
  let b = boxes.get(key);
  if (!b) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0];
    const clips = reviewedClips(entity, key);
    for (const [side, action] of TURN) for (const f of (clips[side]?.[action] ?? clips.front!.idle!).frames) {
      const { bounds, width } = a.manifest.frames[f]!;
      const flip = clips[side]?.[action]?.mirror_horizontal;
      [x0, x1] = [Math.min(x0, flip ? width - bounds[2] : bounds[0]), Math.max(x1, flip ? width - bounds[0] : bounds[2])];
      [y0, y1] = [Math.min(y0, bounds[1]), Math.max(y1, bounds[3])];
    }
    boxes.set(key, (b = [x0, y0, x1, y1]));
  }
  return b;
}

/** Whether there is a picture of a creature by this key (a horror that is a voice alone has none). */
export const isPictured = (key: string): boolean => modelled(key) || !art || key in art.manifest.entities;

export interface BeastShot {
  readonly time?: number; // seconds into its round
  readonly turned?: number; // radians it has been turned by hand, where it is in the round
  readonly still?: boolean;
  readonly dark?: boolean; // for its shape alone: no shadow under it
}

/** Draws a creature into a canvas `w` by `h` of the screen's pixels; false while it is still being read, or where there is no picture of it. */
export function paintBeast(ctx: CanvasRenderingContext2D, key: string, w: number, h: number, { time = 0, turned = 0, still = false, dark = false }: BeastShot = {}): boolean {
  if (modelled(key)) return paintModel(ctx, key, w, h, { time, turned, still, shape: dark });
  return paintDrawn(ctx, key, w, h, time, dark);
}

/** The same as it was drawn. */
function paintDrawn(ctx: CanvasRenderingContext2D, key: string, w: number, h: number, time: number, dark: boolean): boolean {
  if (!art) {
    whenDrawn(() => undefined);
    return false;
  }
  const entity = art.manifest.entities[key];
  if (!entity) return false;
  const [x0, y0, x1, y1] = boxOf(art, entity, key);
  const fit = Math.min((w * 0.98) / (x1 - x0), (h * 0.94) / (y1 - y0));
  const k = fit >= 1 ? Math.floor(fit) : fit; // whole pixels only: its own stay square
  const { frame, mirror } = shownAt(entity, key, time);
  const f = art.manifest.frames[frame]!;
  const [ox, oy] = [Math.round(w / 2 - ((x0 + x1) / 2) * k), Math.round(h * 0.97 - y1 * k)];
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.fillStyle = dark ? 'transparent' : 'rgba(0,0,0,.5)';
  ctx.filter = `blur(${Math.max(1, h * 0.012)}px)`;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.965, Math.min(w * 0.46, (x1 - x0) * k * 0.42), Math.max(3, (x1 - x0) * k * 0.055), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.filter = 'none';
  ctx.imageSmoothingEnabled = false;
  if (mirror) {
    ctx.translate(ox + f.width * k, oy);
    ctx.scale(-1, 1);
  } else ctx.translate(ox, oy);
  ctx.drawImage(art.pages[f.page]!, f.x, f.y, f.width, f.height, 0, 0, f.width * k, f.height * k);
  ctx.restore();
  return true;
}

const faces = new Map<string, HTMLCanvasElement>(); // each painted once, as it first comes into sight

/** A creature's head and shoulders as a small still picture beside its name; `dark`: a shape only, of one not yet met, and of the whole of it (a head alone is a spot like any other). */
export function beastIcon(key: string, size = 40, dark = false): HTMLCanvasElement {
  const n = Math.round(size * sharpness());
  const canvas = Object.assign(document.createElement('canvas'), { width: n, height: n, className: dark ? 'icon shape' : 'icon face' });
  const kept = `${key}|${n}|${dark}`; // (a shape has no light behind it)
  const stamp = (face: HTMLCanvasElement): void => {
    faces.set(kept, face);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(face, 0, 0);
    if (!dark) return;
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#4b4459';
    ctx.fillRect(0, 0, n, n);
  };
  const drawn = (): void => whenDrawn(() => stamp(faces.get(kept) ?? drawnStill(key, n, dark)));
  if (faces.has(kept)) stamp(faces.get(kept)!);
  else if (!modelled(key)) drawn();
  else whenInSight(canvas, () => {
    if (!faces.has(kept) && !modelled(key)) return drawn(), true; // (its model could not be read)
    const face = faces.get(kept) ?? Object.assign(document.createElement('canvas'), { width: n, height: n });
    if (!faces.has(kept) && !paintModel(face.getContext('2d')!, key, n, n, { small: dark ? 'whole' : 'face', shape: dark })) return false;
    stamp(face);
    return true;
  });
  return canvas;
}

/** A creature as it was drawn, square, `n` pixels to its side: the upper part of it, or the `whole`. */
function drawnStill(key: string, n: number, whole: boolean): HTMLCanvasElement {
  const face = Object.assign(document.createElement('canvas'), { width: n, height: n });
  const entity = art!.manifest.entities[key];
  const ctx = face.getContext('2d');
  if (!entity || !ctx) return face;
  const f = art!.manifest.frames[entity.directions.front.actions.idle![0]!]!;
  const [x0, y0, x1, y1] = f.bounds;
  const [wide, tall] = [x1 - x0, y1 - y0];
  const side = whole ? Math.max(wide, tall) : Math.min(Math.max(16, Math.min(wide, tall * 0.62)), Math.max(wide, tall)); // of a square of it
  ctx.imageSmoothingEnabled = side > n;
  ctx.imageSmoothingQuality = 'high';
  const k = (n * 0.96) / side;
  if (whole) ctx.drawImage(art!.pages[f.page]!, f.x + x0, f.y + y0, wide, tall, (n - wide * k) / 2, (n - tall * k) / 2, wide * k, tall * k);
  else ctx.drawImage(art!.pages[f.page]!, f.x + (x0 + x1) / 2 - side / 2, f.y + y0 - side * 0.04, side, side, 0, 0, n, n);
  return face;
}
