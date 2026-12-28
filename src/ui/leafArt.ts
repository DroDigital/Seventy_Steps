/**
 * The pictures of the menus (2026-12-23, asked for: every menu made to look better): what a line is about, shown on the leaf beside the list
 * as the thing itself. A weapon, a relic, a flask turning slowly in the light (render/showpieces.ts), the investigator with the weapon in
 * hand, a creature idling (beastView.ts), a view of a realm (plates.ts), or one of the interface's own signs large in
 * its own light. What is in the round is turned with the mouse, and is as sharp as the screen. The same things stand small and still beside their
 * names in the lists (`icon`).
 * Under reduced motion each is a still picture. Where the computer gives the menus no 3D context, the drawn glyphs stand in.
 */

import type { KeepsakeId } from '../data/keepsakes';
import { KEEPSAKES } from '../data/keepsakes';
import type { RelicId } from '../data/relics';
import { RELICS } from '../data/relics';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { modelled } from '../render/beastStage';
import { canShow, dressed, paint, undressed } from '../render/showcase';
import type { Exhibit } from '../render/showcase';
import { isShown, person, showpiece, standing, type ShowId, type Who } from '../render/showpieces';
import { paintBeast } from './beastView';
import { keepsakeGlyph } from './keepsakeGlyphs';
import { reducedMotion } from './menuFx';
import { box, el } from './menuParts';
import { relicGlyph } from './relicGlyphs';
import { SIGNS, type SignName } from './signs';
import { sharpness } from './uiScale';
import { weaponGlyph } from './weaponGlyphs';

export type LeafArt =
  | { readonly kind: 'item'; readonly id: ShowId; readonly dark?: boolean }
  | { readonly kind: 'figure'; readonly weapon: WeaponId; readonly who?: Who; readonly frame?: 'whole' | 'bust'; readonly dark?: boolean }
  | { readonly kind: 'person'; readonly id: string } // someone met in the dream (data/npcs.ts)
  | { readonly kind: 'beast'; readonly key: string; readonly dark?: boolean }
  | { readonly kind: 'plate'; readonly src: string }
  | { readonly kind: 'sign'; readonly sign: SignName; readonly won?: boolean } // `won`: in brass, one the investigator has earned
  | { readonly kind: 'made'; readonly key: string; readonly make: (host: HTMLElement) => HTMLElement }; // one a page makes for itself (ui/settingViews.ts)

export const item = (id: ShowId, dark = false): LeafArt => ({ kind: 'item', id, dark });
export const sign = (name: SignName): LeafArt => ({ kind: 'sign', sign: name });

/** The same picture, by its words: a leaf keeps what it shows while the list moves among lines about one thing. */
const keyOf = (a: LeafArt): string => (a.kind === 'made' ? `made|${a.key}` : Object.values(a).join('|'));

const FPS = 30;
const [LAP, SWAY, SWING] = [14, 9, 0.62]; // a slow turn (s), or a sway to and fro (s, radians)

/** A thing's drawn sign, `size` pixels to its side, in place of the thing in the round. */
function glyphFor(id: string, size: number): SVGSVGElement | null {
  const g = id in WEAPONS ? weaponGlyph(id as WeaponId) : id in RELICS ? relicGlyph(id as RelicId) : id in KEEPSAKES ? keepsakeGlyph(id as KeepsakeId) : null;
  if (g) Object.assign(g.style, { width: `${size}px`, height: `${size}px`, margin: '0' }); // (they are made to stand before a name)
  return g;
}

const SIGN_OF: Readonly<Partial<Record<string, SignName>>> = { gun: 'revolver', laudanum: 'laudanum', reagent: 'reagent', vial: 'reagent', rounds: 'rounds', oil: 'oil', copper: 'salts', verdigris: 'salts', potash: 'salts', star_stone: 'stone', shard: 'shard', echo: 'echo' };

/** What is drawn there as a shape only: a thing not found yet. */
function shade(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#37323f';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}

/** What moves in a leaf's picture, frame by frame, until the leaf is gone; `w` and `h` are the screen's own pixels. */
export function run(canvas: HTMLCanvasElement, draw: (ctx: CanvasRenderingContext2D, w: number, h: number, seconds: number) => boolean, still: () => boolean): () => void {
  const ctx = canvas.getContext('2d')!;
  const begun = performance.now();
  let [last, done] = [-1e9, false];
  const frame = (now: number): void => {
    if (!canvas.isConnected) return;
    requestAnimationFrame(frame);
    if ((done && still()) || now - last < 1000 / FPS - 4) return;
    const [w, h] = [Math.round(canvas.clientWidth * sharpness()), Math.round(canvas.clientHeight * sharpness())];
    if (w < 8 || h < 8) return;
    last = now;
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    ctx.imageSmoothingEnabled = false;
    done = draw(ctx, w, h, reducedMotion() ? 0 : (now - begun) / 1000);
  };
  requestAnimationFrame(frame);
  return () => void (done = false);
}

/** What is in the round, turned by the mouse: `draw` is given how far it has been turned by hand, in radians. */
function turning(host: HTMLElement, draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, turned: number) => boolean): HTMLElement {
  const canvas = box(host, '', '', 'canvas');
  host.classList.add('turns');
  let [turned, held] = [0, false];
  const again = run(canvas, (ctx, w, h, t) => draw(ctx, w, h, t, turned), () => reducedMotion() && !held);
  host.onpointerdown = (e) => {
    e.preventDefault(); // (the chosen line keeps the focus)
    held = true;
    host.setPointerCapture(e.pointerId);
  };
  host.onpointermove = (e) => {
    if (!held) return;
    turned += e.movementX * 0.013;
    again();
  };
  host.onpointerup = host.onpointercancel = () => void (held = false);
  return canvas;
}

/** A thing or a person in the round. */
function round(host: HTMLElement, a: Extract<LeafArt, { kind: 'item' | 'figure' | 'person' }>): HTMLElement {
  const [x, lit] = a.kind === 'item' ? [showpiece(a.id), undefined] : a.kind === 'person' ? [person(a.id), undefined] : ((s) => [s.x, s.lit] as const)(standing(a.who ?? 'investigator', a.weapon, a.frame));
  return turning(host, (ctx, w, h, t, turned) => {
    const own = x.pose.spin === 'round' ? (t / LAP) * Math.PI * 2 : Math.sin((t / SWAY) * Math.PI * 2) * (a.kind === 'item' ? SWING : SWING * 0.55);
    const drawn = paint(ctx, x, w, h, turned + own, t, lit);
    if (drawn && a.kind !== 'person' && a.dark) shade(ctx, w, h);
    return drawn && !undressed(); // (one that is held still is drawn till it wears its pictures)
  });
}

function build(host: HTMLElement, a: LeafArt): HTMLElement {
  switch (a.kind) {
    case 'plate': {
      const p = box(host, 'plate');
      p.style.backgroundImage = `url("${a.src}")`;
      return p;
    }
    case 'sign': return box(host, a.won ? 'sigil won' : 'sigil', SIGNS[a.sign]);
    case 'made': return a.make(host);
    case 'beast': {
      let seen = false;
      const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, time: number, turned = 0): boolean => {
        const drawn = paintBeast(ctx, a.key, w, h, { time, turned, still: reducedMotion(), dark: a.dark });
        if (drawn && a.dark) shade(ctx, w, h);
        if (drawn && !seen && !reducedMotion()) ctx.canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); // (it had to be read first)
        seen ||= drawn;
        return drawn;
      };
      if (modelled(a.key)) return turning(host, draw);
      const canvas = box(host, '', '', 'canvas');
      run(canvas, draw, reducedMotion);
      return canvas;
    }
    default: {
      if (canShow()) return round(host, a);
      const g = a.kind === 'person' ? null : glyphFor(a.kind === 'item' ? a.id : a.weapon, 150);
      if (!g) return box(host, 'sigil', SIGNS[a.kind === 'person' ? 'pair' : (a.kind === 'item' && SIGN_OF[a.id]) || 'relic']);
      const s = box(host, 'sigil');
      s.append(g);
      return s;
    }
  }
}

const shown = new WeakMap<HTMLElement, { key: string; now: HTMLElement }>();

/** Shows a picture in its place on a leaf (`.art`): the one that stood there gives way to it. */
export function showArt(host: HTMLElement, a: LeafArt | undefined): void {
  const was = shown.get(host);
  const key = a ? keyOf(a) : '';
  if (was?.key === key) return;
  if (was) {
    was.now.style.transition = 'opacity .16s ease';
    was.now.style.opacity = '0';
    setTimeout(() => was.now.remove(), reducedMotion() ? 0 : 170);
  }
  host.classList.remove('turns');
  host.onpointerdown = host.onpointermove = null;
  host.hidden = !a;
  if (!a) return void shown.delete(host);
  if (!host.querySelector('.pool')) box(host, 'pool');
  const now = build(host, a);
  if (was && !reducedMotion()) now.animate?.([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.16,.84,.3,1)' });
  shown.set(host, { key, now });
}

interface Still { canvas: HTMLCanvasElement; copies: HTMLCanvasElement[] | null } // its copies so far, while it is to be painted anew
const stills = new Map<string, Still>();
const LONG = new Set<string>([...Object.keys(WEAPONS), 'gun', 'reagent']);
const ICON = 46;

/** A thing small and still, to stand before its name in a list; `dark`: a shape only, of one not yet found; `size`: its height, in pixels. */
export function icon(id: string, dark = false, size = ICON): HTMLElement {
  const [w, h] = [LONG.has(id) ? Math.round(size * 1.6) : size, size];
  if (!isShown(id) || !canShow()) {
    const span = document.createElement('span');
    span.className = 'icon';
    span.style.cssText = `width:${size}px;height:${size}px`;
    const g = glyphFor(id, Math.round(size * 0.66));
    if (g) span.append(g);
    else span.textContent = SIGNS[SIGN_OF[id] ?? 'relic'];
    return span;
  }
  return stillOf(`${id}|${dark}`, () => showpiece(id), w, h, dark);
}

/** A picture of a thing in the round, `w` by `h` layout pixels, painted once and stamped wherever it is asked for: someone first in the small picture of them that is at hand, and anew when their whole one is. */
function stillOf(name: string, of: () => Exhibit, w: number, h: number, dark = false): HTMLCanvasElement {
  const [width, height] = [Math.round(w * sharpness()), Math.round(h * sharpness())];
  const key = `${name}|${width}|${height}`;
  let still = stills.get(key);
  if (!still) {
    stills.set(key, (still = { canvas: Object.assign(document.createElement('canvas'), { width, height }), copies: [] }));
    paintStill(still, of(), dark);
  }
  const copy = document.createElement('canvas');
  Object.assign(copy, { width, height, className: 'icon' });
  copy.style.cssText = `width:${w}px;height:${h}px`;
  copy.getContext('2d')?.drawImage(still.canvas, 0, 0);
  still.copies?.push(copy);
  return copy;
}

function paintStill(still: Still, x: Exhibit, dark: boolean): void {
  const { width, height } = still.canvas;
  const ctx = still.canvas.getContext('2d')!;
  paint(ctx, x, width, height, 0, 0);
  const whole = dressed();
  if (dark) shade(ctx, width, height);
  for (const copy of still.copies!) {
    const on = copy.getContext('2d');
    on?.clearRect(0, 0, width, height);
    on?.drawImage(still.canvas, 0, 0);
  }
  if (whole) void whole.then(() => paintStill(still, x, dark));
  else still.copies = null;
}

/** Someone's face, small, before what they have asked. */
export function personIcon(id: string): HTMLElement {
  if (!canShow()) return mark('pair');
  const face = stillOf(`person|${id}`, () => person(id, 'face'), 42, 42);
  face.classList.add('face');
  return face;
}

/** One of the interface's own signs, to stand before a line's name. */
export function mark(name: SignName): HTMLElement {
  const m = document.createElement('span');
  m.className = 'mark';
  m.textContent = SIGNS[name];
  return m;
}

/** A picture's place on a page of its own, and what it shows. */
export function picture(parent: HTMLElement, a: LeafArt, style = ''): HTMLElement {
  const host = el(parent, 'div', '', style);
  host.className = 'art';
  showArt(host, a);
  return host;
}

/**
 * What the menus show first, made ready while the world loads (main.ts), a picture to a step: the investigator with the weapon in hand (the
 * pause menu), a thing with glass in it (the wares, the relics) and someone met (the journal). Each is kept once it is built, and so are the
 * shaders it needs; without this the first page to show one stood still until they were made (2026-12-24).
 */
export function warmArt(weapon: WeaponId): readonly (() => void)[] {
  const ctx = canShow() ? document.createElement('canvas').getContext('2d') : null;
  if (!ctx) return [];
  const once = (x: Exhibit, lit?: Parameters<typeof paint>[6]): void => void paint(ctx, x, 16, 16, 0, 0, lit);
  return [
    () => {
      const { x, lit } = standing('investigator', weapon);
      once(x, lit);
    },
    () => once(showpiece('vial')),
    () => once(person('peaslee')),
  ];
}

export type { ShowId } from '../render/showpieces';
