/**
 * The creatures as they were drawn (2026-12-23, asked for: every menu made to look better), for the bestiary, the journal and the
 * achievements: the author's own frames, unchanged, at a whole number of the page's pixels to one of theirs. A creature on its page stands,
 * comes on, turns and goes, as it does in the dream; beside its name in a list it is its head and shoulders, still.
 */

import type { ReviewedArt, ReviewedEntity } from '../render/sprites/reviewed';
import { reviewedClips } from '../render/sprites/reviewed';
import type { SpriteAction, SpriteDirection } from '../render/sprites/directional';
import { creatureArt } from './loading';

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

/** Whether there is a drawn creature by this key (a horror that is a voice alone has none). */
export const isDrawn = (key: string): boolean => !art || key in art.manifest.entities;

/** Draws a creature into a canvas `w` by `h` of the page's pixels, `time` into its round, over its shadow if it `casts` one; false while its art is still being read, or where it has none. */
export function paintBeast(ctx: CanvasRenderingContext2D, key: string, w: number, h: number, time: number, casts = true): boolean {
  if (!art) {
    whenDrawn(() => undefined);
    return false;
  }
  const entity = art.manifest.entities[key];
  if (!entity) return false;
  const [x0, y0, x1, y1] = boxOf(art, entity, key);
  const fit = Math.min((w * 0.98) / (x1 - x0), (h * 0.94) / (y1 - y0));
  const k = fit >= 1 ? Math.max(1, Math.floor(fit * 2) / 2) : fit; // whole and half pixels only: its own pixels stay square
  const { frame, mirror } = shownAt(entity, key, time);
  const f = art.manifest.frames[frame]!;
  const [ox, oy] = [Math.round(w / 2 - ((x0 + x1) / 2) * k), Math.round(h * 0.97 - y1 * k)];
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.fillStyle = casts ? 'rgba(0,0,0,.5)' : 'transparent';
  ctx.filter = 'blur(3px)';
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

/** A creature's head and shoulders as a small still picture beside its name; `dark`: a shape only, of one not yet met. */
export function beastIcon(key: string, size = 40, dark = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const n = size * 2; // (drawn at twice its size: its own pixels stay whole on a larger screen, and a great horror keeps more of its own)
  Object.assign(canvas, { width: n, height: n, className: 'icon face' });
  whenDrawn(() => {
    const entity = art!.manifest.entities[key];
    const ctx = canvas.getContext('2d');
    if (!entity || !ctx) return;
    const f = art!.manifest.frames[entity.directions.front.actions.idle![0]!]!;
    const [x0, y0, x1, y1] = f.bounds;
    const side = Math.min(Math.max(16, Math.min(x1 - x0, (y1 - y0) * 0.62)), Math.max(x1 - x0, y1 - y0)); // the upper part of it, square
    ctx.imageSmoothingEnabled = side > n;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(art!.pages[f.page]!, f.x + (x0 + x1) / 2 - side / 2, f.y + y0 - side * 0.04, side, side, 0, 0, n, n);
    if (dark) {
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = '#4b4459';
      ctx.fillRect(0, 0, n, n);
    }
  });
  return canvas;
}
