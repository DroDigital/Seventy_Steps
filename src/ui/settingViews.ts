/**
 * What a setting does, seen (2026-12-23, asked for: every menu made to look better): the picture on the leaf beside the settings, which follows
 * the value as it is moved. What changes the picture of the game is shown on views taken from the game itself (tools/menu_plates.mjs): the
 * camera's two looks, the surface relief, a failing mind's effects, the resolution at the size its pixels have on the screen, the brightness
 * by the game's own curve; what changes the sound as a wave that rises and falls with it; the rest as small drawings. Nothing here flashes,
 * and under reduced motion nothing moves but the shake a moved slider asks for, which is then none.
 */

import { t } from '../core/i18n';
import { CAMERA_MODE_IDS } from '../data/cameraModes';
import { LANGS } from '../data/lang';
import { RENDER, SETTINGS } from '../data/tuning';
import { CAPTION_BAND } from './captions';
import { glyph } from './glyphs';
import { DISPLAY, FACES, PERIOD } from './hudKit';
import { run, sign, type LeafArt } from './leafArt';
import { paintBeast } from './beastView';
import { ACCENT, box, BRASS, BRIGHT, DIM, el, INK, LILAC } from './menuParts';
import { elderAstrolabeSvg, reducedMotion } from './menuFx';
import { plateOf } from './plates';
import type { SettingId, Settings } from './settings';
import { SIGNS } from './signs';
import { shortMouse } from './tipCard';

/** What has a picture: every setting, and the way the game fills the screen. */
export type ViewId = Exclude<SettingId, 'devRevealed' | 'padSwap'> | 'fullscreen';

/** A picture in its place, and what brings it up to the value. */
type View = (host: HTMLElement, s: Readonly<Settings>, own?: number) => readonly [HTMLElement, () => void];

const ROAD = plateOf('hub_dream'); // the road out of the college by night: clear ground, a tree, the stars
const EXAMPLE = 'epigraph.arkham';

/** Runs once a picture until its element is gone; under reduced motion once only, at rest. */
function moving(node: HTMLElement, step: (seconds: number, dt: number) => void): void {
  let last = 0;
  const begun = performance.now();
  const frame = (now: number): void => {
    if (last && !node.isConnected) return;
    const still = reducedMotion();
    step(still ? 0 : (now - begun) / 1000, still || !last ? 0 : Math.min(0.1, (now - last) / 1000));
    last = now;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const layer = (host: HTMLElement, style = '', className = ''): HTMLDivElement => {
  const d = el(host, 'div', '', style);
  d.className = className;
  return d;
};
/** A size drawn for a picture of the full height, less where a small window or large text leaves the picture less, and never under `least`. */
const fit = (px: number, least: number): string => `max(${least}px,min(${px}px,calc(var(--art,232px)*${(px / 190).toFixed(3)})))`;
const photo = (host: HTMLElement, src: string, style = ''): HTMLDivElement => layer(host, `background-image:url("${src}");${style}`, 'plate');
const svg = (host: HTMLElement, box4: string, inner: string, style = ''): SVGSVGElement => {
  const d = layer(host, `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;${style}`);
  d.innerHTML = `<svg viewBox="${box4}" fill="none" aria-hidden="true" style="width:100%;height:100%;overflow:visible">${inner}</svg>`;
  return d.firstElementChild as SVGSVGElement;
};

const pictures = new Map<string, Promise<HTMLImageElement>>();
const loaded = (src: string): Promise<HTMLImageElement> => {
  let p = pictures.get(src);
  if (!p) {
    const img = new Image();
    img.src = src;
    pictures.set(src, (p = img.decode().then(() => img)));
  }
  return p;
};

/** A few of the game's own pixels, at the size they have on a screen 720 lines tall, for the resolution chosen. */
const resolution: View = (host, s, own) => {
  const canvas = box(host, 'plate', '', 'canvas');
  canvas.style.imageRendering = 'pixelated';
  let img: HTMLImageElement | null = null;
  const draw = (): void => {
    if (!img) return;
    const scale = own ?? s.resolution;
    const least = 720 / (RENDER.height * SETTINGS.resolution[3]); // the screen's pixels to one of the default's
    const [w, h] = [canvas.clientWidth / least, canvas.clientHeight / least]; // so much of the picture is seen
    const k = scale / SETTINGS.resolution[3];
    Object.assign(canvas, { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) });
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = k !== 1;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, img.width * 0.56 - w / 2, img.height * 0.52 - h / 2, w, h, 0, 0, canvas.width, canvas.height);
  };
  void loaded(ROAD).then((i) => ((img = i), draw()), () => undefined);
  new ResizeObserver(draw).observe(canvas);
  return [canvas, draw];
};

/** The road by the game's own curve, and under it three Elder Signs out of the dark: the first is to be only just seen. */
const brightness: View = (host, s) => {
  const node = layer(host);
  const canvas = box(node, 'plate', '', 'canvas');
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:76%;object-fit:cover;image-rendering:auto';
  const row = layer(node, `position:absolute;left:0;right:0;bottom:0;height:22%;display:flex;justify-content:center;align-items:center;gap:64px;font-size:min(44px,calc(var(--art,232px)*.21));line-height:1`);
  const marks = [0.052, 0.11, 0.25].map((v) => [el(row, 'span', SIGNS.elder), v] as const);
  let from: ImageData | null = null;
  const update = (): void => {
    const lift = (v: number): number => v ** (1 / s.brightness); // (the plates were taken at the default; main.ts sets the post pass's gamma from the same number)
    for (const [mark, v] of marks) mark.style.color = `rgb(${[1, 0.97, 0.92].map((c) => Math.round(255 * lift(v * c))).join()})`;
    if (!from) return;
    const table = Uint8ClampedArray.from({ length: 256 }, (_, i) => Math.round(255 * lift(i / 255)));
    const to = new ImageData(from.width, from.height);
    for (let i = 0; i < from.data.length; i++) to.data[i] = i % 4 === 3 ? 255 : table[from.data[i]!]!;
    canvas.getContext('2d')!.putImageData(to, 0, 0);
  };
  void loaded(ROAD).then((img) => {
    Object.assign(canvas, { width: img.width, height: img.height });
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    from = ctx.getImageData(0, 0, img.width, img.height);
    update();
  }, () => undefined);
  return [node, update];
};

/** The screen in small, with what stands on it at the size chosen. */
const uiScale: View = (host, s) => {
  const node = layer(host, 'font-size:calc(var(--art,232px)/232)'); // (its parts are measured in shares of the picture, as the HUD's are of the screen)
  photo(node, ROAD, 'position:absolute;inset:0');
  const bars = layer(node, 'position:absolute;left:11%;bottom:13%;transform-origin:0 100%');
  for (const [w, colour] of [[96, '#a83c36'], [78, '#8fa35e'], [64, '#5f94b8']] as const) layer(bars, `width:${w}em;height:5em;margin-top:4em;background:${colour}`);
  const dial = layer(node, `position:absolute;right:11%;top:14%;width:58em;height:58em;border-radius:50%;background:radial-gradient(circle,#2b2a22 30%,#17161a);box-shadow:0 0 0 1px ${BRASS}66;transform-origin:100% 0`);
  layer(dial, `position:absolute;left:50%;top:50%;width:6em;height:6em;margin:-3em;transform:rotate(45deg);background:${BRIGHT}`);
  const words = el(node, 'div', 'Arkham', `position:absolute;left:0;right:0;top:40%;text-align:center;font:400 22em/1.1 ${DISPLAY};letter-spacing:1px;color:${BRIGHT};text-shadow:0 1px 3px #000,0 0 14px #000`);
  return [node, () => {
    for (const e of [bars, dial, words]) e.style.transform = `scale(${s.uiScale.toFixed(2)})`;
  }];
};

/** Two or more photographs in one place, the one of the value over the others, or as far over as the value is. */
const photographs = (id: 'camera' | 'relief' | 'fxCap', srcs: readonly string[]): View => (host, s) => {
  const node = layer(host);
  const shots = srcs.map((src) => photo(node, src, 'position:absolute;inset:0;transition:opacity .28s ease'));
  return [node, () => shots.forEach((p, i) => (p.style.opacity = id === 'fxCap' ? (i ? String(s.fxCap) : '1') : i === s[id] ? '1' : '0'))];
};

const BARS = 76;
/** How a sound of each kind goes, 0 to 1, at `x` along it. */
const WAVES: Readonly<Record<'volume' | 'music' | 'sfx' | 'ambience' | 'speech', (x: number) => number>> = {
  music: (x) => 0.32 + 0.34 * Math.abs(Math.sin(x * 0.17)) * (0.62 + 0.38 * Math.sin(x * 0.047)) + 0.2 * Math.abs(Math.sin(x * 0.61)),
  sfx: (x) => Math.max(...[[17, 1, 5], [31, 0.5, 3], [44, 0.74, 7], [64, 0.42, 3]].map(([at, high, long]) => ((d) => (d < 0 ? 0 : high! * Math.exp(-d / long!)))(((x - at!) % 72 + 72) % 72))) * (0.72 + 0.28 * Math.abs(Math.sin(x * 2.1))) + 0.03,
  ambience: (x) => 0.2 + 0.09 * Math.sin(x * 0.09) + 0.05 * Math.sin(x * 0.23) + 0.09 * Math.abs(Math.sin(x * 1.7) * Math.sin(x * 2.9)),
  speech: (x) => Math.max(0, Math.sin(x * 0.052)) ** 0.4 * (0.2 + 0.72 * Math.abs(Math.sin(x * 0.41)) * Math.abs(Math.sin(x * 0.133 + 1))) + 0.02,
  volume: (x) => Math.min(1, 0.5 * WAVES.music(x) + 0.55 * WAVES.sfx(x) + 0.5 * WAVES.ambience(x) + 0.4 * WAVES.speech(x)),
};
const wave = (id: keyof typeof WAVES): View => (host, s) => {
  const art = svg(host, '0 0 480 232', '<path/><path/>');
  const [body, core] = [...art.children] as SVGPathElement[];
  body!.setAttribute('stroke', ACCENT);
  body!.setAttribute('stroke-width', '3.4');
  core!.setAttribute('stroke', LILAC);
  core!.setAttribute('stroke-width', '1.2');
  for (const p of [body!, core!]) p.setAttribute('stroke-linecap', 'round');
  let high = s[id]; // it rises and falls to the value
  moving(art as unknown as HTMLElement, (now, dt) => {
    high += (s[id] - high) * (dt ? 1 - Math.exp(-dt * 11) : 1);
    let [d, e] = ['', ''];
    for (let i = 0; i < BARS; i++) {
      const edge = Math.sin((Math.PI * (i + 0.5)) / BARS) ** 0.6; // it comes out of nothing and goes into nothing
      const h = 0.6 + 98 * high * edge * WAVES[id](i + now * 9);
      const x = (12 + (456 * i) / (BARS - 1)).toFixed(1);
      d += `M${x} ${(116 - h).toFixed(1)}V${(116 + h).toFixed(1)}`;
      e += `M${x} ${(116 - h * 0.44).toFixed(1)}V${(116 + h * 0.44).toFixed(1)}`;
    }
    body!.setAttribute('d', d);
    core!.setAttribute('d', e);
  });
  return [art.parentElement!, () => undefined];
};

/** The road as one turns about on it, at the speed chosen. */
const sensitivity: View = (host, s) => {
  const node = photo(host, ROAD, 'background-size:178% auto');
  let at = 0;
  moving(node, (_, dt) => {
    at += dt * s.sensitivity * 0.62;
    node.style.backgroundPosition = `${(50 - 50 * Math.cos(at)).toFixed(2)}% 52%`;
  });
  return [node, () => undefined];
};

const MOUSE = `<g data-hand><rect x="-13" y="-20" width="26" height="40" rx="13" stroke="${BRIGHT}" stroke-width="1.8" fill="#14111c"/><path d="M0 -20V-3M-13 -3H13" stroke="${BRIGHT}" stroke-width="1.2" opacity=".7"/><path data-way d="M0 -44l7 9h-14z" fill="${LILAC}"/></g>`;
/** The hand goes up, and the look goes up, or down. */
const invertY: View = (host, s) => {
  const node = layer(host);
  const seen = photo(node, ROAD, 'position:absolute;left:26%;right:0;top:0;bottom:0;background-size:auto 168%');
  const art = svg(node, '0 0 100 232', MOUSE, 'right:auto;width:24%');
  const [hand, way] = [art.querySelector('[data-hand]')!, art.querySelector('[data-way]')!];
  moving(node, (now) => {
    const up = reducedMotion() ? 1 : Math.sin(now * 1.5);
    hand.setAttribute('transform', `translate(56 ${(116 - up * 26).toFixed(1)})`);
    way.setAttribute('transform', up < 0 ? 'rotate(180)' : '');
    way.setAttribute('opacity', Math.min(1, Math.abs(up) * 1.6).toFixed(2));
    seen.style.backgroundPosition = `50% ${(50 - 46 * up * (s.invertY > 0.5 ? -1 : 1)).toFixed(1)}%`;
  });
  return [node, () => undefined];
};

const ROADS = `<path d="M-90 26C-40 18 -30 -8 4 -10S70 -34 96 -30M4 -10C-6 -40 -20 -58 -14 -96M4 -10C16 20 6 52 22 92" stroke="#8d8568" stroke-width="5" opacity=".55"/><path d="M-52 -52l16 -5 5 14-16 6zM34 26l18 4-4 15-17-4zM-46 52l13-7 8 12-13 8zM40 -66l11 3-3 13-11-3z" fill="#a79d7c" opacity=".55"/>`;
/** The compass as one looks about (ui/minimap.ts): the land and the winds' ring turning about the arrow, or the arrow on the land. */
const WINDS = ['N', 'E', 'S', 'W'].map((wind, i) => `<g transform="rotate(${90 * i}) translate(0 -89)"><text y="5" text-anchor="middle" font-size="15" fill="${i ? INK : BRASS}" style="font-family:inherit;font-weight:600" data-wind="${90 * i}">${wind}</text></g>`).join('');
const minimap: View = (host, s) => {
  const art = svg(host, '-116 -116 232 232', `<defs><clipPath id="set-dial"><circle r="76"/></clipPath><radialGradient id="set-ground"><stop offset=".3" stop-color="#2c2b24"/><stop offset="1" stop-color="#121116"/></radialGradient></defs>
    <circle r="101" fill="#17141f"/><circle r="76" fill="url(#set-ground)"/><g data-land><g clip-path="url(#set-dial)">${ROADS}</g>${WINDS}</g>
    <circle r="101" stroke="${BRASS}" stroke-width="2.2"/><circle r="77" stroke="${BRASS}" stroke-opacity=".55"/><path data-arrow d="M0 -13L9 11 0 5.5 -9 11Z" fill="${BRIGHT}" stroke="#0b0a10" stroke-width="1.6"/>`);
  const [land, arrow, winds] = [art.querySelector('[data-land]')!, art.querySelector('[data-arrow]')!, [...art.querySelectorAll<SVGElement>('[data-wind]')]];
  moving(art as unknown as HTMLElement, (now) => {
    const yaw = reducedMotion() ? 38 : 62 * Math.sin(now * 0.62) + 14;
    const north = s.minimap > 0.5;
    land.setAttribute('transform', `rotate(${north ? 0 : -yaw})`);
    for (const w of winds) w.setAttribute('transform', `rotate(${(north ? 0 : yaw) - Number(w.dataset.wind)})`); // (each stands upright wherever it is)
    arrow.setAttribute('transform', `rotate(${north ? yaw : 0})`);
  });
  return [art.parentElement!, () => undefined];
};

/** The card of a first step, as it stands at the lower left, or the place where it would. */
const controlTips: View = (host, s) => {
  const node = layer(host);
  photo(node, ROAD, 'position:absolute;inset:0;opacity:.72');
  const card = layer(node, `position:absolute;left:9%;bottom:13%;padding:2px 0 2px 16px;font-size:16px;color:${BRIGHT};text-shadow:0 1px 3px #000,0 0 12px #000;transition:opacity .3s ease`);
  el(card, 'div', t('tip.head.walk'), `font-weight:600;color:${BRASS}`);
  for (const [act, key] of [['move', 'tip.walk.move'], ['look', 'tip.walk.look']] as const) {
    const row = layer(card, 'display:flex;align-items:center;gap:10px;margin-top:7px');
    box(row, '', shortMouse(glyph(act)), 'kbd');
    el(row, 'span', t(key));
  }
  return [node, () => void (card.style.opacity = s.controlTips > 0.5 ? '1' : '0.06')];
};

/** The button and the run, one under the other, as time goes by. */
const runLatch: View = (host, s) => {
  const node = layer(host, 'display:grid;grid-template-columns:auto minmax(0,1fr);align-content:center;align-items:center;gap:30px 20px;padding:0 9%;box-sizing:border-box');
  const lane = (head: HTMLElement, colour: string): HTMLElement => {
    head.style.justifySelf = 'center';
    const track = layer(node, `position:relative;height:3px;background:linear-gradient(90deg,transparent,${INK}2e 10%,${INK}2e 90%,transparent)`);
    return layer(track, `position:absolute;top:-4px;height:11px;border-radius:6px;background:${colour};transition:left .32s ease,width .32s ease`);
  };
  const press = lane(box(node, '', glyph('dodge'), 'kbd'), `linear-gradient(90deg,${LILAC},${ACCENT})`);
  const going = lane(el(node, 'span', SIGNS.steps, `font-size:30px;line-height:1;color:${BRASS}`), `linear-gradient(90deg,${BRASS},#a8854a)`);
  return [node, () => {
    const latch = s.runLatch > 0.5;
    Object.assign(press.style, { left: '8%', width: latch ? '15%' : '58%' });
    Object.assign(going.style, { left: '18%', width: latch ? '74%' : '48%' });
  }];
};

/** The face chosen, by its name, its figures and a line of the tales. */
const NAMES = ['Vollkorn', 'IM Fell English', 'EB Garamond'] as const;
const font: View = (host, s) => {
  const node = layer(host, 'display:flex;flex-direction:column;justify-content:center;gap:calc(var(--art,232px)*.038);text-align:center;padding:0 6%;box-sizing:border-box');
  const [name, figures, line] = [el(node, 'div', '', `font-size:${fit(40, 24)};line-height:1.1;color:${BRIGHT}`), el(node, 'div', 'Aa Bb Gg Qq & 1928 · 0123456789', `font-size:${fit(19, 14)};line-height:1.3;color:${BRASS}`), el(node, 'div', t(EXAMPLE), `font-size:${fit(17, 13)};line-height:1.42;color:${INK};text-wrap:balance`)];
  return [node, () => {
    name.textContent = NAMES[s.font] ?? NAMES[0];
    for (const e of [name, figures, line]) e.style.fontFamily = FACES[s.font] ?? FACES[0];
  }];
};

/** A line as it is said aloud, over the picture: no more of it than its first clause where the picture is small (menuCss.ts `.sample`). */
const captions: View = (host) => {
  const node = layer(host);
  photo(node, ROAD, 'position:absolute;inset:0;filter:brightness(1.35)');
  const says = layer(node, `position:absolute;left:7%;right:7%;bottom:11%;text-align:center;font-style:italic;font-family:${PERIOD};line-height:1.5;color:${BRIGHT};text-shadow:0 1px 3px #000,0 0 10px #000`, 'sample');
  const [line, words] = [el(says, 'span', '', CAPTION_BAND), t(EXAMPLE)];
  const end = words.includes(',') ? words.indexOf(',') : words.length;
  el(line, 'span', words.slice(0, end));
  el(line, 'span', words.slice(end)).className = 'rest';
  return [node, () => undefined]; // (the size and the band are the page's own variables, set as the setting is)
};

/** A bolt over the college, as bright as it may strike; it stands, and does not flicker. */
const flashes: View = (host, s) => {
  const node = layer(host);
  const land = photo(node, ROAD, 'position:absolute;inset:0;transition:filter .25s ease');
  const bolt = svg(node, '0 0 480 232', `<g stroke-linejoin="round" stroke-linecap="round"><path d="M236 -6L222 20 232 36 206 62 214 78 194 104 199 121" stroke="#b9c6ff" stroke-width="9" opacity=".3"/><path d="M236 -6L222 20 232 36 206 62 214 78 194 104 199 121" stroke="#eef1ff" stroke-width="2.6"/><path d="M206 62L180 71 169 90M222 20L247 38 250 54M214 78L229 90" stroke="#dfe5ff" stroke-width="1.4"/></g>`);
  return [node, () => {
    bolt.style.opacity = String(0.12 + 0.88 * s.flashes);
    land.style.filter = `brightness(${(0.72 + 0.7 * s.flashes).toFixed(2)})`;
  }];
};

/** What a killing cut leaves: a ghoul parted along the blade's path, or whole and going. */
const gore: View = (host, s) => {
  const canvas = box(host, '', '', 'canvas');
  const whole = document.createElement('canvas');
  const again = run(canvas, (ctx, w, h) => {
    Object.assign(whole, { width: w, height: h });
    if (!paintBeast(whole.getContext('2d')!, 'ghoul', w, h, { still: true })) return false;
    ctx.clearRect(0, 0, w, h);
    if (s.gore < 0.5) {
      ctx.globalAlpha = 0.38;
      ctx.drawImage(whole, 0, 0);
      ctx.globalAlpha = 1;
      return true;
    }
    const [left, right, of] = [h * 0.6, h * 0.4, h / 232]; // where the blade went, from its left side to its right; and the picture's own pixels to one of the page's
    const half = (over: boolean, dx: number, dy: number, turn: number): void => {
      ctx.save();
      ctx.translate(w / 2 + dx, h * 0.5 + dy);
      ctx.rotate(turn);
      ctx.translate(-w / 2, -h * 0.5);
      ctx.beginPath();
      const edge = over ? 0 : h;
      ctx.moveTo(0, edge);
      ctx.lineTo(w, edge);
      ctx.lineTo(w, right);
      ctx.lineTo(0, left);
      ctx.clip();
      ctx.drawImage(whole, 0, 0);
      ctx.restore();
    };
    half(false, 0, 0, 0);
    half(true, 15 * of, -11 * of, 0.1);
    for (let i = 0; i < 26; i++) { // what flies from it
      const chance = (n: number): number => ((v) => v - Math.floor(v))(Math.sin(i * 12.9898 + n * 78.233) * 43758.5453);
      const [a, far] = [chance(1) * 2 - 1, chance(2)];
      const size = Math.round((2 + ((i * 7) % 3)) * of);
      ctx.fillStyle = i % 3 ? '#7d1f1c' : '#a4302a';
      ctx.fillRect(Math.round(w / 2 + a * 92 * of), Math.round(h * 0.485 - a * h * 0.1 + (far - 0.4) * 46 * of), size, size);
    }
    return true;
  }, () => true);
  return [canvas, () => void again()];
};

/** The picture jolted as hard as a blow would, whenever the value is moved. */
const shake: View = (host, s) => {
  const node = photo(host, ROAD, 'inset:-7px;width:calc(100% + 14px);height:calc(100% + 14px)');
  let shown = false;
  return [node, () => {
    if (shown && s.shake > 0 && !reducedMotion()) {
      const by = 8 * s.shake;
      node.animate?.([[0, 0], [-1, 0.6], [0.8, -0.7], [-0.55, -0.35], [0.36, 0.3], [-0.16, 0.1], [0, 0]].map(([x, y]) => ({ transform: `translate(${x! * by}px,${y! * by}px)` })), { duration: 420, easing: 'linear' });
    }
    shown = true;
  }];
};

/** A controller, and how strongly it hums. */
const rumble: View = (host, s) => {
  const arcs = [0, 1, 2, 3].map((i) => `<path data-arc d="M${112 + i * 19} ${-34 - i * 9}A${74 + i * 24} ${74 + i * 24} 0 0 1 ${112 + i * 19} ${50 + i * 9}M${-112 - i * 19} ${-34 - i * 9}A${74 + i * 24} ${74 + i * 24} 0 0 0 ${-112 - i * 19} ${50 + i * 9}" stroke="${LILAC}" stroke-width="2.6" stroke-linecap="round"/>`).join('');
  const art = svg(host, '-240 -116 480 232', `${arcs}<g data-pad stroke="${BRIGHT}" stroke-width="2.2" stroke-linejoin="round"><path d="M-52 -46H52C82 -46 92 -26 98 8 104 42 100 62 82 62 62 62 56 34 40 34H-40C-56 34 -62 62 -82 62 -100 62 -104 42 -98 8 -92 -26 -82 -46 -52 -46Z" fill="#14111c"/><path d="M-62 -26v22M-73 -15h22" stroke-width="5" stroke-linecap="round" opacity=".8"/><circle cx="-28" cy="12" r="11"/><circle cx="28" cy="12" r="11"/><g fill="${LILAC}" stroke="none"><circle cx="62" cy="-27" r="4"/><circle cx="62" cy="-3" r="4"/><circle cx="50" cy="-15" r="4"/><circle cx="74" cy="-15" r="4"/></g></g>`);
  const [pad, rings] = [art.querySelector('[data-pad]')!, [...art.querySelectorAll<SVGElement>('[data-arc]')]];
  moving(art as unknown as HTMLElement, (now) => pad.setAttribute('transform', `translate(${(Math.sin(now * 61) * 1.5 * s.rumble).toFixed(2)} ${(Math.cos(now * 53) * 1.1 * s.rumble).toFixed(2)})`));
  return [art.parentElement!, () => rings.forEach((r, i) => (r.style.opacity = s.rumble >= (i + 1) / rings.length - 1e-3 ? String(0.9 - i * 0.16) : '0.09'))];
};

/** The Elder Sign's astrolabe, which turns, or stands. */
const stillness: View = (host) => {
  const node = layer(host, '--ring:.92;opacity:.95', 'sanctuary-astrolabe');
  node.innerHTML = elderAstrolabeSvg(214, LILAC);
  return [node, () => undefined];
};

/** A line of handwriting too small to be read: loops and strokes from `x` on, `wide`, as a pen makes them. */
const scribble = (x: number, y: number, wide: number, seed: number): string => {
  let path = `M${x} ${y}`;
  for (let at = 0, i = seed; at < wide; i++) {
    const step = 5 + (i * 7) % 5;
    const high = (i * 5) % 7 === 0 ? 15 : 5 + (i * 3) % 4;
    const gap = (i * 11) % 6 === 0 ? 7 : 0;
    path += `q${step * 0.2} ${-high} ${step * 0.6} ${-high * 0.8}t${step * 0.4} ${high * 0.8}`;
    if (gap) path += `m${gap} 0`;
    at += step + gap;
  }
  return path;
};
/** A leaf of the notebook with its margin ruled, and what is drawn on it. */
const leafWith = (host: HTMLElement, inner: string): SVGElement => svg(layer(host), '0 0 480 232', `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="92" y="14" width="296" height="240" rx="3" fill="#d8ccb0" opacity=".93"/><path d="M168 14V232" stroke="#9c5a4a" opacity=".5"/><g stroke="#3a3040" stroke-width="1.7">${inner}</g></g>`);
const PAGE_ROWS = [46, 78, 110, 142, 174, 206];

/** How often a short line stands in the margin beside what was written. */
const heSpeaks: View = (host, s) => {
  const art = leafWith(host, `${PAGE_ROWS.map((y, i) => `<path d="${scribble(182, y, 176 - (i * 37) % 60, i + 3)}" opacity=".5"/>`).join('')}${[46, 94, 142, 190].map((y, i) => `<path data-aside d="${scribble(106, y, 46, i * 4 + 2)}" stroke="#6b3d1e" stroke-width="2" style="transition:opacity .25s ease"/>`).join('')}`);
  const asides = [...art.querySelectorAll<SVGPathElement>('[data-aside]')];
  const SHOWN = [[0, 1, 2, 3], [1, 3], [2]];
  return [art as unknown as HTMLElement, () => asides.forEach((a, i) => (a.style.opacity = SHOWN[s.heSpeaks]!.includes(i) ? '1' : '0'))];
};

/** A line among the others that is not what it was: in the same ink, in browner, or as it should be. */
const misleads: View = (host, s) => {
  const art = leafWith(host, `${PAGE_ROWS.map((y, i) => (i === 3 ? '' : `<path d="${scribble(182, y, 176 - (i * 37) % 60, i + 3)}" opacity=".62"/>`)).join('')}<path data-true d="${scribble(182, 142, 150, 6)}" opacity=".62"/><g data-other transform="rotate(-2.2 182 142)" style="transition:stroke .25s ease"><path d="${scribble(182, 145, 168, 23)}" stroke="inherit"/></g>`);
  const [right, other] = [art.querySelector<SVGPathElement>('[data-true]')!, art.querySelector<SVGGElement>('[data-other]')!];
  return [art as unknown as HTMLElement, () => {
    right.style.display = s.misleads === 2 ? '' : 'none';
    other.style.display = s.misleads === 2 ? 'none' : '';
    other.style.stroke = s.misleads === 1 ? '#a04e16' : '#3a3040';
    other.style.strokeWidth = s.misleads === 1 ? '2.3' : '1.7';
  }];
};

/** A window on the desk, or the whole of it. */
const fullscreen: View = (host) => {
  const node = layer(host);
  const desk = layer(node, `position:absolute;left:14%;right:14%;top:7%;bottom:11%;border-radius:5px;background:linear-gradient(160deg,#221f2b,#14121b);box-shadow:0 0 0 2px #35313f,0 14px 40px #000a;overflow:hidden`);
  const game = layer(desk, `position:absolute;background:url("${ROAD}") 50% 50%/cover;transition:inset .32s cubic-bezier(.16,.84,.3,1),box-shadow .3s`);
  return [node, () => {
    const all = Boolean(document.fullscreenElement) || matchMedia('(display-mode: fullscreen)').matches;
    Object.assign(game.style, { inset: all ? '0' : '17% 15% 15%', boxShadow: all ? 'none' : `0 -9px 0 #4a4556,0 0 0 1px #4a4556,0 8px 22px #000b` });
  }];
};

/** The languages by their own names, the one chosen lit. */
const language: View = (host, s) => {
  const node = layer(host, 'display:flex;flex-direction:column;justify-content:center;gap:calc(var(--art,232px)*.026);text-align:center'); // (all of them, however little room a small window leaves the picture)
  const lines = LANGS.map((l) => el(node, 'div', l.name, `font:400 min(27px,calc(var(--art,232px)*.17))/1.3 ${DISPLAY};letter-spacing:1px;transition:color .2s,text-shadow .2s`));
  return [node, () => lines.forEach((l, i) => Object.assign(l.style, i === s.language ? { color: BRIGHT, textShadow: `0 0 22px ${ACCENT}` } : { color: DIM, textShadow: 'none', opacity: '.82' }))];
};

const set = (name: string): string => plateOf(`set_${name}`);
const VIEWS: Readonly<Record<Exclude<ViewId, 'devConsole'>, View>> = {
  language, resolution, brightness, uiScale, fullscreen,
  relief: photographs('relief', [set('relief_0'), set('relief_1')]),
  volume: wave('volume'), music: wave('music'), sfx: wave('sfx'), ambience: wave('ambience'), speech: wave('speech'),
  sensitivity, invertY, minimap, controlTips, runLatch,
  camera: photographs('camera', CAMERA_MODE_IDS.map((_, i) => set(`camera_${i}`))),
  font, captions, captionBack: captions, flashes, gore, shake, rumble,
  fxCap: photographs('fxCap', [set('fx_0'), set('fx_1')]),
  reducedMotion: stillness, heSpeaks, misleads,
};

export interface SettingViews {
  /** The picture of a setting; `own`: of one value of it, whatever it is set to. */
  art(id: ViewId, own?: number): LeafArt;
  /** A value was changed: the picture that stands there follows it. */
  changed(): void;
}

export function createSettingViews(s: Readonly<Settings>): SettingViews {
  let follow: () => void = () => undefined;
  return {
    art: (id, own) =>
      id === 'devConsole'
        ? sign('cog')
        : {
            kind: 'made',
            key: own === undefined ? id : `${id}@${own}`,
            make(host) {
              const [node, update] = VIEWS[id](host, s, own);
              follow = update;
              update();
              return node;
            },
          },
    changed: () => follow(),
  };
}
