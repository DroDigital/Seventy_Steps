/**
 * What stands about the full map (round 60): its key, drawn with the very figures the map draws (it was a list of type glyphs that
 * were not the ones on the map), its row of keys (each key in a box, each word beside it), the compass, and the hover card that says
 * what a mark is, what it is called and what can be done with it. The map's picture and its choices are mapScreen.ts's.
 * 2026-10-25 ("the large box clutters the view heavily"): the key is a small tab in the lower left, shut until it is asked for (L, the pad's
 * X or a click) and remembered; open, it is two short columns of figure and name, the longer word of what to do with one on a card beside it
 * while the pointer is over it. 2026-12-24 (every menu redrawn): nothing here has a box; what is read stands in a dark that thins to nothing,
 * its keys are the menus' key-caps, and a sign chosen shows a view of its own ground (`buildCard`). What is to be said of the markers is said over the keys (`buildWord`).
 */

import { keyName } from '../core/bindings';
import { story, t } from '../core/i18n';
import { padButton } from './glyphs';
import { canvasSerif } from './hudKit';
import { drawMark, type MarkKind, type MarkState } from './mapIcons';
import type { MapPlace } from '../world/mapData';
import type { Mark } from './mapMarks';
import { barWord, type BarWord } from './mapTravel';
import { box } from './menuParts';
import { plateOf } from './plates';
import { uiScale } from './uiScale';

/** The key's rows: a figure and its name (the second line, dim, says what to do with it, on a card while the pointer is on the row). Read down the first column, then the second. */
type MapWord = Parameters<typeof t>[0];
/** A row whose words are read in the language chosen each time they are drawn (1.5.0). */
const row = (kind: MarkKind, words: MapWord, hint?: MapWord, state?: MarkState): { kind: MarkKind; state?: MarkState; readonly words: string; readonly hint?: string } => ({
  kind,
  ...(state && { state }),
  get words() {
    return t(words);
  },
  get hint() {
    return hint && t(hint);
  },
});

export const KEY_ROWS: readonly { kind: MarkKind; state?: MarkState; readonly words: string; readonly hint?: string }[] = [
  row('you', 'mapkey.you'),
  row('sign', 'mapkey.sign', 'mapkey.signHint', { lit: true }),
  row('sign', 'mapkey.unlit', 'mapkey.unlitHint'),
  row('gate', 'mapkey.gate', 'mapkey.gateHint'),
  row('dungeon', 'mapkey.dungeon'),
  row('boss', 'mapkey.boss', 'mapkey.bossHint'),
  row('person', 'mapkey.person', undefined, { met: true }),
  row('person', 'mapkey.door', 'mark.doorNote', { door: true }),
  row('place', 'mapkey.place'),
  row('echo', 'mapkey.echo', 'mapkey.echoHint'),
  row('secret', 'mapkey.strange', 'mapkey.strangeHint', { rumour: true }),
  row('secret', 'mapkey.secret', 'mapkey.secretHint', { poi: 'tale' }),
  row('lead', 'mapkey.lead', 'mapkey.leadHint', { now: 0 }),
  row('marker', 'mapkey.marker', 'mapkey.markerHint'),
];

const ICON = 26; // CSS pixels a key's figure is drawn in (at the UI's scale)
const OPEN_KEY = 'lovecraft-souls-like/map-key';

/** Whether the key was left open the last time the map was used (shut where nothing was kept). */
export function keyOpenPref(): boolean {
  try {
    return localStorage.getItem(OPEN_KEY) === '1';
  } catch {
    return false; // a profile that refuses storage: the key stays shut, as it does at the first opening
  }
}

export function rememberKeyOpen(open: boolean): void {
  try {
    localStorage.setItem(OPEN_KEY, open ? '1' : '0');
  } catch {
    // (kept for this opening only)
  }
}

export interface KeyPanel {
  toggle(): void;
  /** Whether `target` is part of the key: the pointer there is on the key, not on the map beneath it. */
  holds(target: EventTarget | null): boolean;
}

/** A key-cap in the menus' look, the pad's rounded. */
const cap = (parent: HTMLElement, text: string, pad: boolean): HTMLElement => box(parent, pad ? 'pad' : '', text, 'kbd');

/**
 * The key, in the panel's lower left: its tab (always shown) and, open, its two columns. `remember` is told each time it is opened or shut;
 * `pad` names the pad's button on the tab, not the key's.
 */
export function buildKey(panel: HTMLElement, startOpen: boolean, remember: (open: boolean) => void, pad: boolean): KeyPanel {
  const root = box(panel, 'chart-key');
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  const body = box(root, 'rows');
  const tip = box(root, 'tip');
  const dpr = Math.min(3, Math.max(1, globalThis.devicePixelRatio || 1)) * uiScale();
  for (const row of KEY_ROWS) {
    const line = box(body, 'row');
    const c = document.createElement('canvas');
    [c.width, c.height] = [ICON * 2 * dpr, ICON * 2 * dpr];
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.scale(2 * dpr, 2 * dpr);
      const pin = row.kind === 'marker'; // the pin's point, not its head, is its place: set the head high so the whole stands in the box
      drawMark(ctx, row.kind, ICON / 2, pin ? ICON / 2 - 2.5 : ICON / 2, pin ? 6.5 : row.kind === 'person' ? 9.2 : row.kind === 'place' || row.kind === 'secret' ? 9.7 : 8.1, row.state);
    }
    line.append(c);
    const words = box(line, '', row.words);
    if (pad && row.hint) box(words, 'note', row.hint); // a pad has no pointer to ask with
    line.addEventListener('mouseenter', () => {
      tip.textContent = row.hint ?? '';
      tip.style.top = `${body.offsetTop + line.offsetTop + line.offsetHeight / 2}px`; // beside its row
      tip.classList.toggle('on', !!row.hint);
    });
    line.addEventListener('mouseleave', () => tip.classList.remove('on'));
  }
  const tab = box(root, 'tab');
  tab.setAttribute('role', 'button');
  cap(tab, pad ? padButton('x') : keyName('KeyL'), pad);
  box(tab, '', t('maphint.key'), 'span');
  let open = false;
  const set = (value: boolean): void => {
    open = value;
    root.classList.toggle('open', open);
    tab.setAttribute('aria-expanded', String(open));
    if (!open) tip.classList.remove('on');
  };
  const toggle = (): void => {
    set(!open);
    remember(open);
  };
  tab.addEventListener('click', toggle);
  set(startOpen);
  return { toggle, holds: (target) => target instanceof Node && root.contains(target) };
}

export interface SignCard {
  /** Shows the sign chosen, `bar` why no journey may be made to it; `left`: on the other side, where the sign itself is under it. */
  show(p: MapPlace | null, bar: BarWord | null, pad: boolean): void;
  aside(left: boolean): void;
}

/** The sign one would travel to: a view of its own ground, its name, and the key that goes there or what bars the way. */
export function buildCard(panel: HTMLElement): SignCard {
  const card = box(panel, 'chart-card');
  const view = box(card, 'view');
  const name = box(card, 'name');
  const go = box(card, 'go');
  return {
    show(p, bar, pad) {
      card.classList.toggle('on', !!p);
      if (!p) return;
      view.style.backgroundImage = `url("${plateOf(p.id)}")`;
      name.textContent = story(p.name);
      go.replaceChildren();
      go.classList.toggle('barred', !!bar);
      if (bar) return void (go.textContent = barWord(bar));
      cap(go, pad ? padButton('a') : keyName('Enter'), pad);
      box(go, '', t('map.travelHere'), 'span');
      if (!pad) box(card.querySelector('.go')!, 'or', t('map.orClick'), 'span');
    },
    aside: (left) => void card.classList.toggle('left', left),
  };
}

/** What each key does, for the keyboard or for the pad: groups of keys and the words beside them. `realms`: more than one realm is known (mapRealms.ts), and a key turns between them. */
export function hintsFor(pad: boolean, mapKey: string, realms = false): readonly (readonly [readonly string[], string])[] {
  const turn: readonly (readonly [readonly string[], string])[] = realms ? [[pad ? [padButton('l3')] : [keyName('KeyQ'), keyName('KeyE')], t('maphint.realm')]] : [];
  return pad
    ? [[[padButton('lt'), padButton('rt')], t('maphint.zoom')], [[t('keyname.leftStick')], t('maphint.aim')], [[t('keyname.rightStick')], t('maphint.pan')], [[padButton('r3')], t('maphint.lock')], [[t('keyname.dpad')], t('maphint.pick')], [[padButton('a')], t('maphint.travel')], [[padButton('lb'), padButton('rb')], t('maphint.next')], ...turn, [[padButton('y')], t('maphint.marker')], [[padButton('x')], t('maphint.key')], [[padButton('b')], t('maphint.close')]]
    : [[[t('keyname.wheel'), '+', '−'], t('maphint.zoom')], [[t('keyname.drag'), ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyName).join('')], t('maphint.pan')], [[keyName('KeyC')], t('maphint.findMe')], [[t('keyname.click'), 'Tab'], t('maphint.pick')], ...turn, [[t('keyname.rightClick'), keyName('KeyF')], t('maphint.marker')], [[t('keyname.del'), t('keyname.backspace')], t('maphint.clear')], [[keyName('KeyL')], t('maphint.key')], [[mapKey], t('maphint.close')]];
}

/** The row of keys along the bottom edge (the key's own stands on its tab, and the realms' beside their names). */
export function buildHints(panel: HTMLElement, pad: boolean, mapKey: string, realms = false): void {
  const bar = box(panel, 'chart-hints');
  for (const [keys, words] of hintsFor(pad, mapKey, realms)) {
    if (words === t('maphint.key') || words === t('maphint.realm')) continue;
    const item = box(bar, 'hint-item');
    for (const k of keys) cap(item, k, pad);
    box(item, '', words, 'span');
  }
}

/** What the map has to say of its markers, for a moment, over the row of keys (2026-12-28: as notices the words lay unseen behind the map and came up once it was shut, "press again" among them). */
export function buildWord(panel: HTMLElement): (words: string, ms: number) => void {
  const line = box(panel, 'chart-word'); // (over all of the foot, however many rows its keys take and whether the key is open: never on the tab)
  line.setAttribute('role', 'status');
  const text = document.createElement('span');
  line.append(text);
  let fading: ReturnType<typeof setTimeout> | undefined;
  return (words, ms) => {
    text.textContent = words;
    line.classList.add('on');
    clearTimeout(fading);
    fading = setTimeout(() => line.classList.remove('on'), ms);
  };
}

/** A compass at (x, y): north is up on this map, and the needle says so. */
export function drawCompass(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const ray = (turn: number, long: number, wide: number, light: string, dark: string): void => { // one arm of the rose, its two faces lit from the left
    ctx.save();
    ctx.rotate(turn);
    for (const [side, fill] of [[-1, light], [1, dark]] as const) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * wide, -wide);
      ctx.lineTo(0, -long);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.restore();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = '#000c';
  ctx.shadowBlur = r * 0.5;
  ctx.strokeStyle = 'rgba(210,182,126,0.5)';
  ctx.lineWidth = Math.max(1, r / 26);
  for (const ring of [r * 0.66, r * 0.72]) {
    ctx.beginPath();
    ctx.arc(0, 0, ring, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) ray(((i + 0.5) * Math.PI) / 2, r * 0.6, r * 0.1, 'rgba(210,182,126,0.55)', 'rgba(92,78,54,0.7)');
  for (let i = 1; i < 4; i++) ray((i * Math.PI) / 2, r * 0.95, r * 0.15, '#b9a680', '#5f5139');
  ray(0, r * 1.12, r * 0.17, '#f3eee2', '#9a83cc');
  ctx.font = `600 ${Math.round(r * 0.52)}px ${canvasSerif()}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = '#f3eee2';
  ctx.fillText('N', 0, -r * 1.2);
  ctx.restore();
}

const LENGTHS = [20, 50, 100, 200, 500, 1000] as const; // metres a scale bar may stand for
/** The chart's scale about (x, y), under the compass: a bar in four parts, black and brass by turns, and what it is long in the world. */
export function drawScale(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, k: number): void {
  const metres = LENGTHS.find((m) => m * scale >= 56 * k) ?? LENGTHS[LENGTHS.length - 1];
  const long = metres * scale;
  const [left, high] = [Math.min(x - long / 2, x + 44 * k - long), 4 * k];
  ctx.save();
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 5 * k;
  ctx.fillStyle = '#0d0a08';
  ctx.fillRect(left - k, y - k, long + 2 * k, high + 2 * k);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(210,182,126,0.9)';
  for (let i = 0; i < 4; i += 2) ctx.fillRect(left + (long * i) / 4, y, long / 4, high);
  ctx.strokeStyle = 'rgba(210,182,126,0.7)';
  ctx.lineWidth = Math.max(1, 0.8 * k);
  ctx.strokeRect(left, y, long, high);
  ctx.shadowBlur = 4 * k;
  ctx.font = `500 ${13 * k}px ${canvasSerif()}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#d8cdb4';
  ctx.fillText(`${metres} m`, left + long / 2, y + high + 5 * k);
  ctx.restore();
}

/** A small cross at (x, y): where the pad sets a marker, and where a lit sign under it is chosen. */
export function drawCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(217,208,184,0.7)';
  ctx.lineWidth = Math.max(1.5, r / 6);
  ctx.shadowColor = '#000';
  ctx.shadowBlur = r / 3;
  ctx.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    ctx.moveTo(x + dx * r * 0.35, y + dy * r * 0.35);
    ctx.lineTo(x + dx * r, y + dy * r);
  }
  ctx.stroke();
  ctx.restore();
}

/** What a hovered mark is, what it is called, what can be done with it: words in a dark with no edge, at the mark, kept on the screen. */
export function drawTip(ctx: CanvasRenderingContext2D, m: Mark, w: number, h: number, k: number): void {
  const face = canvasSerif();
  const lines: { text: string; font: string; colour: string; step: number; gap: number }[] = [{ text: m.title.toUpperCase(), font: `600 ${12.5 * k}px ${face}`, colour: '#d2b67e', step: 18 * k, gap: 1.7 * k }];
  if (m.name) lines.push({ text: m.name, font: `${20 * k}px 'Seventy Titling',${face}`, colour: '#f3eee2', step: 26 * k, gap: 0.6 * k });
  if (m.note) lines.push({ text: m.note, font: `${14.5 * k}px ${face}`, colour: '#c4beb2', step: 20 * k, gap: 0 });
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  let wide = 0;
  for (const l of lines) {
    ctx.font = l.font;
    ctx.letterSpacing = `${l.gap}px`;
    wide = Math.max(wide, ctx.measureText(l.text).width);
  }
  const high = lines.reduce((a, l) => a + l.step, 0);
  let x = m.x + m.r * 1.2 + 16 * k;
  if (x + wide > w - 20 * k) x = m.x - m.r * 1.2 - 16 * k - wide;
  const y = Math.min(h - high - 22 * k, Math.max(18 * k, m.y - high / 2));
  const far = w + h; // the dark behind is the shadow of a shape drawn off the canvas, so nothing of the shape itself is seen
  ctx.shadowColor = 'rgba(6,5,10,0.96)';
  ctx.shadowBlur = 26 * k;
  ctx.shadowOffsetX = far;
  ctx.fillStyle = '#000';
  for (let i = 0; i < 2; i++) ctx.fillRect(x - far - 12 * k, y - 8 * k, wide + 24 * k, high + 14 * k);
  ctx.shadowOffsetX = 0;
  ctx.shadowBlur = 4 * k;
  let at = y;
  for (const l of lines) {
    ctx.font = l.font;
    ctx.letterSpacing = `${l.gap}px`;
    ctx.fillStyle = l.colour;
    ctx.fillText(l.text, x, at);
    at += l.step;
  }
  ctx.restore();
}
