/**
 * The full map (playtest round 1): M, the pad's Select, or Map in the pause menu opens it, and the
 * world stands still while it is open (main.ts). It opens on the realm the investigator stands in, and turns to any other where
 * they have lit an Elder Sign (mapRealms.ts, 2026-11-24: a click on its name, Q and E or PageUp and PageDown, the pad's L3) — every
 * ground seen, the places marked there (mapMarks.ts, mapIcons.ts), region names, the Elder Signs lit — with
 * how much of the realm is charted, opening on what has been seen (mapFit.ts), a key of its figures and a hover
 * card for any mark (mapChrome.ts; round 60). The wheel or + and − (pad triggers) zoom. Dragging,
 * the arrows, WASD or the right stick pan. The left stick moves the cursor, and A travels to a lit
 * Elder Sign under it, in whichever realm is on show, or finds the investigator on empty ground (C). The shoulders, D-pad and R3 can
 * jump to signs. Click a sign twice or choose with Tab and press Enter to travel. Right-click,
 * F or pad Y toggles a marker, and Delete or Backspace clears all, asked for twice. L (pad X) toggles the key. M or Esc (pad B) closes.
 */

import { PAD_BUTTON } from '../core/padMap';
import { activePad } from '../core/pads';
import { story, t } from '../core/i18n';
import type { XZ } from '../core/geom';
import type { RegionDef } from '../data/regions';
import { MARKER } from '../data/tuning';
import { signBeyondDemo, travel, travelBar } from '../systems/checkpoints';
import type { Game } from '../systems/components';
import { currentLead } from '../systems/lead';
import { openMap } from '../systems/wrongThings';
import { addMarker, clearMarkers, removeMarker } from '../systems/marker';
import type { MapPlace } from '../world/mapData';
import { realmAt } from '../world/worldMap';
import { drawBeacon } from './leadMark';
import { workArt } from './mapArt';
import { buildCard, buildHints, buildKey, buildWord, drawCompass, drawCrosshair, drawScale, drawTip, keyOpenPref, rememberKeyOpen, type KeyPanel, type SignCard } from './mapChrome';
import { realmOpening } from './mapFit';
import { markAt, type Mark } from './mapMarks';
import { buildRealmBar, knownRealms, realmAnchor, realmHeading, realmHere, realmTurn, type RealmBar } from './mapRealms';
import { UNIT, type MapPainter } from './mapPainter';
import { drawRing, litSigns, signAt, steerPad, triggerHeld, type BarWord, type PadMapView } from './mapTravel';
import { screenX, screenY, worldX, worldZ } from './mapView';
import { SCALED_LAYER, uiScale } from './uiScale';
import { createScreen, menuOpen, onPadSelect, type Page } from './menuKit';
import { box } from './menuParts';
import { keyLayout, keyName } from '../core/bindings';
import { deviceInUse, useDevice } from '../core/device';
const ZOOM = [1, 10] as const;
const PAN = 0.6; // screen widths a second, held
const ART_MS = 11; // milliseconds a frame for drawing the map's art while the map is open: the world behind it is not drawn meanwhile (render/heldPicture.ts)
const CLEAR_AGAIN = 3000; // ms between the two presses that clear every marker
const WORD_MS = 2600; // how long what is said of the markers stands over the keys
/** UI pixels from the right and from the top that a sign's card lies over, and what it lies over in a window lower than `LOW` (ui/menuCss.ts, `@container chart`). */
const [CARD, CARD_LOW, LOW] = [[390, 430], [300, 270], 620] as const;
const CLICK_PX = 5; // a press that moves less than this is a click, not a drag
const FINEST = 2; // canvas pixels to one of the page's, at most
let px = 1; // on this screen
const grain = (): number => uiScale() * px; // canvas pixels to one of the interface's
const pickRadius = (): number => Math.max(14 * px, 9 * grain());
export interface MapScreen {
  readonly open: boolean;
  show(): void;
}

/** `go` makes a long jump under the veil (journeys.ts). */
export function createMapScreen(g: Game, painter: MapPainter, go: (words: string, jump: () => void, line?: string, region?: string) => void): MapScreen {
  const screen = createScreen(7, '#050506', 'inset:0', false); // its own canvas, the screen's size
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:grab;image-rendering:auto';
  const ctx = canvas.getContext('2d')!;
  let view: PadMapView = { cx: 0, cz: 0, scale: 1, w: 1, h: 1, aim: { x: 0, y: 0 }, locked: false, armed: true };
  let fit = 1;
  let zoom = 1;
  let card: SignCard | null = null;
  let key: KeyPanel | null = null;
  let head: HTMLElement | null = null; // its title, in the corner
  let bar: RealmBar | null = null; // the row of the known realms' names
  let say: (words: string, ms: number) => void = () => undefined; // over the row of keys
  let keyOpen = keyOpenPref(); // the key is a tab, shut until asked for (L, the pad's X or a click) and left as it was last (2026-10-25)
  let heading = ['', '']; // the realm, and how much of it is charted
  let pointer: { x: number; y: number } | null = null; // the mouse, in canvas pixels
  let onKey = false; // the mouse is on the key, not on the map beneath it
  let drag: { x: number; y: number; moved: number } | null = null;
  let onShow: readonly Mark[] = []; // the marks on show, as last painted
  const held = new Set<string>();
  const padWas = new Set<number>();
  let padAt = 0; // when the pad was last read, so a zoom and a pan take the time and not the frame rate
  let realms: RegionDef[][] = []; // the realms it can show (mapRealms.ts): the one stood in, and each with a sign lit
  let shown: RegionDef[] = []; // the one on show
  let lit: MapPlace[] = []; // its lit signs, nearest the investigator (or where it opened) first: the world stands still while the map is open
  let chosen: MapPlace | null = null;
  let padHover: MapPlace | null = null; // the sign highlighted in the last frame
  let prompted: MapPlace | null = null;
  /** Why no journey may be made to `p` now, or null: the state of things (travelBar), or, in the demo, a sign beyond its realms. */
  const barOf = (p: MapPlace): BarWord | null => travelBar(g) ?? (signBeyondDemo(g, p.id) ? 'demo' : null);
  const signAtPoint = (p: { x: number; y: number }): MapPlace | null => signAt(lit, view, p.x, p.y, pickRadius());

  const here = (): RegionDef[] => realmHere(g); // one of `allRealms()`'s arrays, as `realms` holds them: found there by identity
  const centreOn = (p: XZ): void => {
    [view.cx, view.cz] = [p.x, p.z];
    view.aim = { x: view.w / 2, y: view.h / 2 };
  };
  /** Shows realm `i` of those known, opening on what is seen of it (mapFit.ts): about the investigator in theirs, about its last sign in another. */
  const showRealm = (i: number): void => {
    shown = realms[(i + realms.length) % realms.length];
    const at = realmAnchor(g, shown); // the investigator in their own realm; its last sign in another
    const open = realmOpening(shown, g.overworld!.explored, at, canvas.width, canvas.height); // on what has been seen (round 60)
    [fit, zoom] = [open.fit, open.scale / open.fit];
    view = { cx: open.cx, cz: open.cz, scale: open.scale, w: canvas.width, h: canvas.height, px, aim: { x: canvas.width / 2, y: canvas.height / 2 }, locked: false, armed: true };
    lit = litSigns(g, shown, at);
    [chosen, padHover] = [null, null];
    heading = realmHeading(g, shown, shown === here());
    if (screen.open) page.redraw?.();
  };
  const turnRealm = (by: -1 | 0 | 1): void => void (by && realms.length > 1 && showRealm(realms.indexOf(shown) + by));
  const centreOnPlayer = (): void => {
    const i = realms.indexOf(here());
    if (i >= 0 && realms[i] !== shown) showRealm(i); // back to their own realm first
    view.locked = false;
    centreOn(g.ecs.c.transform.get(g.player.id)!.pos);
  };
  /** Adds a marker at a point of the screen, or removes the one that point is on (round 60; round 68: any number, each its own). */
  const markAtPoint = (x0: number, y0: number): void => {
    const on = markAt(onShow, x0, y0, 4 * grain());
    if (on?.kind === 'marker') return void (on.at && removeMarker(g, on.at));
    const [x, z] = [worldX(view, x0), worldZ(view, y0)];
    if (!shown.some((r) => r.id === realmAt(x, z)?.id)) return; // on the shown realm's own ground
    if (addMarker(g, { x, z }) === 'full') say(t('n.markersFull', { n: MARKER.most }), WORD_MS);
  };
  /** Clears every marker, asked for twice: the first press says how many there are, a second within CLEAR_AGAIN ms clears them (round 68; a stray Backspace had lost them all, with nothing said). */
  let clearArmed = 0;
  const clearAll = (): void => {
    const n = g.overworld?.markers.length ?? 0;
    if (!n) return;
    const now = performance.now();
    if (now - clearArmed > CLEAR_AGAIN) {
      clearArmed = now;
      say(t('n.markersClear', { n }), CLEAR_AGAIN); // (as long as the second press counts)
      return;
    }
    clearArmed = 0;
    clearMarkers(g);
    say(t('n.markersCleared', { n }), WORD_MS);
  };
  const zoomBy = (k: number): void => {
    zoom = Math.min(ZOOM[1], Math.max(ZOOM[0], zoom * k));
    view.scale = fit * zoom;
  };

  let last = 0;
  const frame = (now: number): void => {
    if (!screen.open) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    const step = (PAN * view.w * dt) / view.scale;
    if (held.has('ArrowLeft') || held.has('KeyA')) view.cx += step; // +x is drawn on the left (mapPainter.ts)
    if (held.has('ArrowRight') || held.has('KeyD')) view.cx -= step;
    if (held.has('ArrowUp') || held.has('KeyW')) view.cz += step;
    if (held.has('ArrowDown') || held.has('KeyS')) view.cz -= step;
    workArt(ART_MS);
    const k = grain();
    const title = head && { w: head.offsetWidth * k * 0.8, h: head.offsetHeight * k * 0.62 }; // (its dark goes on a little past its words)
    const marks = (onShow = painter.paint(ctx, { ...view, ...(title && { title }) }, shown, true, shown === here())); // the investigator's arrow only on their own realm
    drawBeacon(ctx, view, currentLead(g)?.at ?? null, shown, 'screen', UNIT.full * k, 'lead');
    for (const m of g.overworld?.markers ?? []) drawBeacon(ctx, view, m, shown, 'screen', UNIT.full * k, 'marker', 0, true); // the shown realm's (drawBeacon keeps to it); the pins are among the marks (gatherMarks: the shown realm's), only their pointers, off screen
    const pad = deviceInUse() === 'pad';
    const aim = pad ? view.aim : pointer;
    const hover = aim && (pad || !drag) ? signAtPoint(aim) : null;
    padHover = pad ? hover : null;
    const target = pad ? hover : chosen;
    if (target !== prompted) showPrompt(target);
    canvas.style.cursor = drag ? 'grabbing' : hover ? 'pointer' : 'grab';
    if (hover && hover !== target) drawRing(ctx, view, hover, false, false, now, k);
    if (target) drawRing(ctx, view, target, true, !!barOf(target), now, k);
    const [reach, deep] = view.h / k > LOW ? CARD : CARD_LOW;
    if (target) card?.aside(screenX(view, target.x) > view.w - reach * k && screenY(view, target.z) < deep * k); // (never over the sign it is of)
    drawCompass(ctx, view.w - 62 * k, 74 * k, 30 * k);
    drawScale(ctx, view.w - 62 * k, 122 * k, view.scale, k);
    if (pad) drawCrosshair(ctx, view.aim.x, view.aim.y, 9 * k);
    const tip = !pad && pointer && !drag ? markAt(marks, pointer.x, pointer.y, 4 * k) : null;
    if (tip) drawTip(ctx, tip, view.w, view.h, k);
    requestAnimationFrame(frame);
  };

  const close = (): void => {
    screen.close();
    held.clear();
  };
  const showPrompt = (p: MapPlace | null): void => {
    prompted = p;
    card?.show(p, p && barOf(p), deviceInUse() === 'pad');
  };
  const journey = (p: MapPlace | null): void => {
    if (!p || barOf(p)) return; // (refused before the map closes and any veil falls)
    close();
    go(story(p.name).toUpperCase(), () => travel(g, p.id), undefined, p.region);
  };
  const cycle = (by: 1 | -1, from = chosen): void => {
    if (!lit.length) return;
    const i = from ? lit.indexOf(from) : -1;
    chosen = lit[i < 0 ? (by > 0 ? 0 : lit.length - 1) : (i + by + lit.length) % lit.length];
    centreOn(chosen);
  };
  const page: Page = {
    back: close,
    get backKeys() {
      return [keyLayout.map]; // as the player has bound it
    },
    build(panel) {
      panel.append(canvas);
      const layer = box(panel, 'chart');
      layer.style.cssText = SCALED_LAYER;
      head = box(layer, 'chart-head');
      box(head, '', heading[0], 'h1');
      box(head, 'count', heading[1]);
      bar = realms.length > 1 ? buildRealmBar(head, realms, realms.indexOf(shown), showRealm, deviceInUse() === 'pad') : null;
      card = buildCard(layer);
      const foot = box(layer, 'chart-foot');
      key = buildKey(foot, keyOpen, (open) => rememberKeyOpen((keyOpen = open)), deviceInUse() === 'pad');
      showPrompt(deviceInUse() === 'pad' ? signAtPoint(view.aim) : chosen);
      buildHints(foot, deviceInUse() === 'pad', keyName(keyLayout.map), realms.length > 1);
      say = buildWord(foot);
    },
    keys(e) {
      if (e.type !== 'keydown') return;
      if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomBy(1.25);
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomBy(0.8);
      if (e.code === 'KeyC') centreOnPlayer();
      if (e.code === 'KeyF' && !onKey) markAtPoint(pointer?.x ?? view.w / 2, pointer?.y ?? view.h / 2);
      if ((e.code === 'Delete' || e.code === 'Backspace') && !e.repeat) clearAll(); // every marker at once, asked for twice (a key held down does not answer itself)
      if (e.code === 'KeyL' && !e.repeat) key?.toggle();
      if (e.code === 'Tab') cycle(e.shiftKey ? -1 : 1);
      if (e.code === 'Enter' || e.code === 'NumpadEnter') journey(chosen);
      turnRealm(realmTurn(e, keyLayout.map)); // Q and E, PageUp and PageDown: the realms known
      if (/^(Arrow|Key[WASD])/.test(e.code)) held.add(e.code);
    },
    pad(p) {
      if (!screen.open) return;
      const now = performance.now();
      const dt = padAt ? Math.min(0.05, (now - padAt) / 1000) : 1 / 60;
      padAt = now;
      const edge = (i: number): boolean => !!p.buttons[i]?.pressed && !padWas.has(i);
      const dir = edge(PAD_BUTTON.left) ? { x: -1, y: 0 } : edge(PAD_BUTTON.right) ? { x: 1, y: 0 } : edge(PAD_BUTTON.up) ? { x: 0, y: -1 } : edge(PAD_BUTTON.down) ? { x: 0, y: 1 } : null;
      const steered = steerPad(view, {
        stick: { x: p.axes[0] ?? 0, y: p.axes[1] ?? 0 },
        pan: { x: p.axes[2] ?? 0, y: p.axes[3] ?? 0 },
        lock: edge(PAD_BUTTON.r3), dpad: dir,
        zoomIn: triggerHeld(p.buttons[PAD_BUTTON.rt]), zoomOut: triggerHeld(p.buttons[PAD_BUTTON.lt]),
      }, dt, lit, pickRadius());
      const moved = steered.view.aim !== view.aim || steered.view.cx !== view.cx || steered.view.cz !== view.cz;
      view = steered.view;
      if (steered.zoom !== 1) zoomBy(steered.zoom);
      if (steered.focus) chosen = steered.focus;
      if (moved) useDevice('pad');
      const shoulder = edge(PAD_BUTTON.lb) ? -1 : edge(PAD_BUTTON.rb) ? 1 : 0;
      if (shoulder) cycle(shoulder, padHover ?? chosen);
      const confirm = edge(PAD_BUTTON.a);
      const turn = edge(PAD_BUTTON.l3);
      if (edge(PAD_BUTTON.y)) markAtPoint(view.aim.x, view.aim.y);
      if (edge(PAD_BUTTON.x)) key?.toggle();
      padWas.clear();
      p.buttons.forEach((b, i) => b.pressed && padWas.add(i));
      if (turn) return turnRealm(1); // the next realm known, opened afresh
      if (confirm) {
        // Confirm the highlighted sign even when the stick moves again in this poll.
        const under = shoulder ? signAtPoint(view.aim) : steered.focus ?? padHover;
        if (under) journey(under);
        else centreOnPlayer();
      }
    },
  };
  addEventListener('keyup', (e) => held.delete(e.code));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.15 : 0.87);
  });
  const at = (e: MouseEvent): { x: number; y: number } => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * canvas.width) / r.width, y: ((e.clientY - r.top) * canvas.height) / r.height };
  };
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const q = at(e);
    markAtPoint(q.x, q.y);
  });
  canvas.addEventListener('pointerdown', (e) => void (e.button === 0 && (drag = { x: e.clientX, y: e.clientY, moved: 0 }))); // the primary button chooses and drags: the secondary sets the marker (contextmenu), and its pointer events are not a choice of where to travel
  addEventListener('pointerup', (e) => {
    if (e.button !== 0) return;
    const click = !!drag && drag.moved < CLICK_PX && screen.open;
    drag = null;
    if (!click) return;
    const q = at(e);
    const p = signAtPoint(q);
    if (p && p === chosen) journey(p);
    else chosen = p;
  });
  addEventListener('pointermove', (e) => {
    if (!screen.open) return;
    if (e.movementX || e.movementY) useDevice('keys');
    onKey = !!key?.holds(e.target) || !!bar?.holds(e.target); // the key, or the row of realms
    pointer = onKey ? null : at(e);
    if (!drag) return;
    const k = canvas.width / canvas.clientWidth / view.scale;
    view.cx += (e.clientX - drag.x) * k;
    view.cz += (e.clientY - drag.y) * k;
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.hypot(e.clientX - drag.x, e.clientY - drag.y) };
  });

  const show = (): void => {
    if (!g.overworld || menuOpen()) return;
    const mine = here();
    realms = knownRealms(g, mine);
    if (!realms.length) return;
    openMap(g); // (once, as it is opened: systems/wrongThings.ts)
    px = Math.min(FINEST, Math.max(1, globalThis.devicePixelRatio || 1));
    [canvas.width, canvas.height] = [Math.round(innerWidth * px), Math.round(innerHeight * px)];
    padAt = 0;
    padWas.clear();
    activePad()?.buttons.forEach((b, i) => b.pressed && padWas.add(i));
    onKey = false;
    showRealm(Math.max(0, realms.indexOf(mine))); // their own realm; where they stand in none, the first known
    screen.show(page);
    last = 0;
    requestAnimationFrame(frame);
  };
  addEventListener('keydown', (e) => e.code === keyLayout.map && !e.repeat && show());
  onPadSelect(show);
  return {
    get open() {
      return screen.open;
    },
    show,
  };
}
