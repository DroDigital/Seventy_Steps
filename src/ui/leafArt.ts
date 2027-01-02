/**
 * The pictures of the menus (2026-12-23, asked for: every menu made to look better): what a line is about, shown on the leaf beside the list
 * as the thing itself. A weapon, a relic, a flask turning slowly in the light (render/showpieces.ts), the investigator with the weapon in
 * hand, a creature idling (beastView.ts), a view of a realm (plates.ts), or one of the interface's own signs large in
 * its own light. What is in the round is turned with the mouse, and is as sharp as the screen. The same things stand small and still beside their
 * names in the lists (`icon`).
 * Under reduced motion each is a still picture. Where the computer gives the menus no 3D context, the drawn glyphs stand in; and so does one for a
 * thing that is still being made (render/errandCarveAhead.ts), until the thing comes up in its place.
 */

import type { KeepsakeId } from '../data/keepsakes';
import type { LanternOilId } from '../data/lanternOils';
import { KEEPSAKES } from '../data/keepsakes';
import type { RelicId } from '../data/relics';
import { RELICS } from '../data/relics';
import { placePerson } from '../data/placePeople';
import { shutIn } from '../data/shutIns';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { modelled } from '../render/beastStage';
import { canShow, paint } from '../render/showcase';
import type { Exhibit } from '../render/showcase';
import { isShown, lanternAlone, person, personReady, pieceReady, showpiece, standing, whenPerson, whenPiece, type Burns, type ShowId, type Who } from '../render/showpieces';
import { beastIcon, paintBeast } from './beastView';
import { handTurn } from './handTurn';
import { keepsakeGlyph } from './keepsakeGlyphs';
import { reducedMotion } from './menuFx';
import { box, el } from './menuParts';
import { relicGlyph } from './relicGlyphs';
import { SIGNS, type SignName } from './signs';
import { sharpness } from './uiScale';
import { weaponGlyph } from './weaponGlyphs';

export type LeafArt =
  | { readonly kind: 'item'; readonly id: ShowId; readonly dark?: boolean }
  | { readonly kind: 'figure'; readonly weapon: WeaponId; readonly who?: Who; readonly frame?: 'whole' | 'bust'; readonly dark?: boolean; readonly burns?: Burns } // `burns`: how his lantern does (render/lanternLife.ts `asItBurns`)
  | { readonly kind: 'person'; readonly id: string } // someone met in the dream (data/npcs.ts)
  | { readonly kind: 'lantern'; readonly shows: 'oils' | 'hood'; readonly oils?: readonly LanternOilId[] } // his lantern by itself, burning these oils in turn, or being hooded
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

/** A thing of an errand that is not in the round yet, by what it is (without this each of them was a medal on a chain, a letter too). */
const ERRAND_SIGN: Readonly<Record<string, SignName>> = {
  last_letter: 'leaf',
  marsh_note: 'leaf',
  hotel_leaf: 'leaf',
  akeleys_plates: 'leaf',
  left_hand_glove: 'hand',
  price_of_a_cow: 'coins',
  coffin_lead: 'skull',
  black_case: 'keepsake',
  first_tile: 'keepsake',
  khephnes_case: 'keepsake',
  three_feathers: 'keepsake',
  barzais_sandal: 'keepsake',
  slaves_cord: 'keepsake',
  tent_cloth: 'keepsake',
  pinned_paper: 'leaf',
};
const SIGN_OF: Readonly<Partial<Record<string, SignName>>> = {
  gun: 'revolver', laudanum: 'laudanum', reagent: 'reagent', vial: 'reagent', rounds: 'rounds', silver: 'rounds', oil: 'oil', copper: 'salts', verdigris: 'salts', potash: 'salts', olibanum: 'lantern', petrol: 'lantern', sanctuary: 'lantern', river: 'lantern', ghazi: 'lantern', dothur: 'lantern', star_stone: 'stone', shard: 'shard', echo: 'echo',
  ...Object.fromEntries(Object.entries(ERRAND_SIGN).map(([id, name]) => [`errand:${id}`, name])),
};

/** And in place of someone: two heads together, or for one who is shut in, of whom nothing is ever seen, the lantern that burns at their door. */
const signOfPerson = (id: string): SignName => (shutIn(id) ? 'lantern' : 'pair');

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

/** What is in the round, turned by the mouse: `draw` is given how far it has turned after the hand, in radians. */
function turning(host: HTMLElement, draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, turned: number) => boolean): HTMLElement {
  const canvas = box(host, '', '', 'canvas');
  host.classList.add('turns');
  let [turned, held] = [0, false];
  const follow = handTurn();
  const again = run(canvas, (ctx, w, h, t) => draw(ctx, w, h, t, follow(turned, t)), () => reducedMotion() && !held);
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

type InTheRound = Extract<LeafArt, { kind: 'item' | 'figure' | 'person' | 'lantern' }>;

/** What stands in it, and where a lantern burns in that. */
function pieceOf(a: InTheRound): { x: Exhibit; lit?: Parameters<typeof paint>[6] } {
  switch (a.kind) {
    case 'item': return { x: showpiece(a.id) };
    case 'person': return { x: person(a.id) };
    case 'lantern': return { x: lanternAlone(a.shows, a.oils, reducedMotion()) ?? showpiece('sanctuary') }; // (an oil for it, where its model could not be read)
    case 'figure': return standing(a.who ?? 'investigator', a.weapon, a.frame, a.burns);
  }
}

/** A thing or a person in the round; `first` is told when it has first been drawn. */
function round(host: HTMLElement, a: InTheRound, first?: () => void): HTMLElement {
  const { x, lit } = pieceOf(a);
  if (a.kind === 'lantern') host.classList.add('hung');
  return turning(host, (ctx, w, h, t, turned) => {
    const own = x.pose.spin === 'round' ? (t / LAP) * Math.PI * 2 : Math.sin((t / SWAY) * Math.PI * 2) * (a.kind === 'item' || a.kind === 'lantern' ? SWING : SWING * 0.55);
    const drawn = paint(ctx, x, w, h, turned + own, t, lit);
    if (drawn && (a.kind === 'item' || a.kind === 'figure') && a.dark) shade(ctx, w, h);
    if (drawn) first = void first?.();
    return drawn;
  });
}

/** What is drawn in place of a thing or a person in the round. */
function drawnSign(host: HTMLElement, a: InTheRound): HTMLElement {
  const g = a.kind === 'item' ? glyphFor(a.id, 150) : a.kind === 'figure' ? glyphFor(a.weapon, 150) : null;
  if (!g) return box(host, 'sigil', SIGNS[a.kind === 'person' ? signOfPerson(a.id) : a.kind === 'lantern' ? 'lantern' : (a.kind === 'item' && SIGN_OF[a.id]) || 'relic']);
  const s = box(host, 'sigil');
  s.append(g);
  return s;
}

const GIVES_WAY = 260; // ms a sign takes to give way to the thing itself, once that is made

/** A thing that is still in the making, or somebody whose body is still on its way: a sign stands there, and they come up in the sign's place if the leaf still shows them. */
function inTheMaking(host: HTMLElement, a: Extract<LeafArt, { kind: 'item' | 'person' }>): HTMLElement {
  const stand = drawnSign(host, a);
  const comes = (): void => {
    const at = shown.get(host);
    if (at?.now !== stand || !stand.isConnected) return;
    at.now = round(host, a, () => {
      const ms = reducedMotion() ? 0 : GIVES_WAY;
      at.now.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
      Object.assign(stand.style, { transition: `opacity ${ms}ms ease-in`, opacity: '0' });
      setTimeout(() => stand.remove(), ms + 10);
    });
    stand.after(at.now); // (under whatever is drawn over a leaf's picture, as the sign was)
  };
  if (a.kind === 'item') whenPiece(a.id, comes);
  else whenPerson(a.id, () => shown.get(host)?.now === stand, comes);
  return stand;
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
      if (!canShow()) return drawnSign(host, a);
      return (a.kind === 'item' && !pieceReady(a.id)) || (a.kind === 'person' && !personReady(a.id)) ? inTheMaking(host, a) : round(host, a);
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
  host.classList.remove('turns', 'hung');
  host.onpointerdown = host.onpointermove = null;
  host.hidden = !a;
  if (!a) return void shown.delete(host);
  if (!host.querySelector('.pool')) box(host, 'pool');
  const now = build(host, a);
  if (was && !reducedMotion()) now.animate?.([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.16,.84,.3,1)' });
  shown.set(host, { key, now });
}

const stills = new Map<string, HTMLCanvasElement>();
const LONG = new Set<string>([...Object.keys(WEAPONS), 'gun', 'reagent']);
const ICON = 46;

/** A thing small and still, to stand before its name in a list; `dark`: a shape only, of one not yet found; `size`: its height, in pixels. */
export function icon(id: string, dark = false, size = ICON): HTMLElement {
  const [w, h] = [LONG.has(id) ? Math.round(size * 1.6) : size, size];
  if (!isShown(id) || !canShow()) return signIcon(id, size);
  const still = (): HTMLElement => stillOf(`${id}|${dark}`, () => showpiece(id), w, h, dark);
  if (pieceReady(id)) return still();
  const stand = signIcon(id, size); // (it is still being made: its sign, as large, until it is)
  whenPiece(id, () => {
    if (!stand.isConnected) return;
    const thing = still();
    stand.replaceWith(thing);
    if (!reducedMotion()) thing.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: GIVES_WAY, easing: 'ease-out' });
  });
  return stand;
}

/** A thing's drawn sign, small, `size` pixels to its side. */
function signIcon(id: string, size: number): HTMLElement {
  const span = document.createElement('span');
  span.className = 'icon';
  span.style.cssText = `width:${size}px;height:${size}px`;
  const g = glyphFor(id, Math.round(size * 0.66));
  if (g) span.append(g);
  else {
    span.textContent = SIGNS[SIGN_OF[id] ?? 'relic'];
    span.style.fontSize = `${Math.round(size * 0.6)}px`; // (as large as a sign standing there by itself: `mark`)
  }
  return span;
}

/** A picture of a thing in the round, `w` by `h` layout pixels, painted once and stamped wherever it is asked for. */
function stillOf(name: string, of: () => Exhibit, w: number, h: number, dark = false): HTMLCanvasElement {
  const [width, height] = [Math.round(w * sharpness()), Math.round(h * sharpness())];
  const key = `${name}|${width}|${height}`;
  let still = stills.get(key);
  if (!still) {
    still = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = still.getContext('2d')!;
    paint(ctx, of(), width, height, 0, 0);
    if (dark) shade(ctx, width, height);
    stills.set(key, still);
  }
  const copy = document.createElement('canvas');
  Object.assign(copy, { width: still.width, height: still.height, className: 'icon' });
  copy.style.cssText = `width:${w}px;height:${h}px`;
  copy.getContext('2d')?.drawImage(still, 0, 0);
  return copy;
}

/** Someone who can be spoken with, at large: whoever waits at a place in a creature's body is shown in it. */
export const personArt = (id: string): LeafArt => {
  const body = placePerson(id)?.body;
  if (body?.kind === 'creature') return { kind: 'beast', key: body.of };
  return body?.kind === 'none' ? sign('pair') : body?.kind === 'light' ? sign('echo') : { kind: 'person', id };
};

/** Someone's face, small, before what they have asked; of one who is shut in, their door. */
export function personIcon(id: string, size = 42): HTMLElement {
  const body = placePerson(id)?.body.kind;
  if (body === 'none') return mark('pair'); // (who is only heard, and who is only a light: a stranger's face stood for them)
  if (body === 'light') return mark('echo');
  const art = personArt(id);
  if (art.kind === 'beast') return beastIcon(art.key, size);
  if (!canShow()) return mark(signOfPerson(id));
  const still = (): HTMLElement => {
    const face = stillOf(`person|${id}`, () => person(id, 'face'), size, size);
    face.classList.add('face');
    return face;
  };
  if (personReady(id)) return still();
  const stand = mark(signOfPerson(id)); // (their body is on its way)
  const asked = performance.now();
  whenPerson(id, () => stand.isConnected || performance.now() - asked < 2000, () => {
    if (!stand.isConnected) return;
    const face = still();
    stand.replaceWith(face);
    if (!reducedMotion()) face.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: GIVES_WAY, easing: 'ease-out' });
  });
  return stand;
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
