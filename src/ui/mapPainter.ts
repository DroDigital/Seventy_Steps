/**
 * Paints a view of the map (playtest round 1), for the minimap and the full map alike: the bare chart, each region's art where it has been
 * seen (its edge wandering and inked: mapFog.ts), the marks upon it (mapMarks.ts gathers them, mapIcons.ts draws each: Elder Signs, gates,
 * dungeon doors with an eye for a horror met within, an eye over each horror's lair, the people, the places found, the Echoes left
 * behind), the names (sign, then region, gate and dungeon, person, place) and the investigator's arrow. North is up. It hands back the
 * marks it drew, for the screen to pick among (round 60). 2026-12-25: the ground of a view is laid out once, on a canvas of its own, and
 * stamped until the view moves or more of the land is known: the full map stands open while nothing on it changes but a mark or two.
 * 2026-12-26: a region's art and its veil are asked for only once it comes into view, and the ground at the middle of the view is drawn first.
 */

import type { RegionDef } from '../data/regions';
import type { Game } from '../systems/components';
import { rectDistance, regionRect } from '../world/worldMap';
import { artFirst, artOf, type Art } from './mapArt';
import { bareChart, createFog, type MapFog } from './mapFog';
import { sheetOf } from './mapGround';
import { drawMark } from './mapIcons';
import { drawLabels } from './mapLabels';
import { falseSign, gatherMarks, type Mark } from './mapMarks';
import { stampMark } from './markSprites';
import { besideArrow, screenX, screenY, type MapView } from './mapView';
import { slip, SLIDE } from './mapWrong';
import { uiScale } from './uiScale';

/** The radius of a mark, pixels (the full map's grows with the UI). Round 68: 7 and 5.2 were small marks on a large map; the beacons draw at the same size. */
export const UNIT = { full: 10, mini: 7.4 } as const;

export interface MapPainter {
  /** Paints `realm` on `view`; `full`: the full map, with its names; `you`: the investigator's arrow (not on another realm than theirs). The marks drawn, the first underneath. */
  paint(ctx: CanvasRenderingContext2D, view: MapView, realm: readonly RegionDef[], full: boolean, you?: boolean): readonly Mark[];
  /** That arrow alone, on a view turned by `yaw`: the compass lays it over everything else (ui/minimap.ts). */
  arrow(ctx: CanvasRenderingContext2D, view: MapView, yaw: number): void;
}

const BARE = '#1a1614'; // the chart where its skin cannot be painted
const GRATICULE = 256; // metres between the lines a survey is squared with

type Ink = CanvasRenderingContext2D;
/** A region's sheet in view: what is drawn and what is known of it, and where it falls on the view (its pixels). */
interface Sheet {
  r: RegionDef;
  art: Art;
  fog: MapFog;
  at: readonly [x: number, y: number, w: number, h: number];
}
interface Layer {
  canvas: HTMLCanvasElement;
  g: Ink;
}

const layer = (): Layer => {
  const canvas = document.createElement('canvas');
  return { canvas, g: canvas.getContext('2d')! };
};
function sized(l: Layer, w: number, h: number): Ink {
  if (l.canvas.width !== w || l.canvas.height !== h) [l.canvas.width, l.canvas.height] = [w, h];
  else l.g.clearRect(0, 0, w, h);
  l.g.globalCompositeOperation = 'source-over';
  l.g.imageSmoothingEnabled = true;
  return l.g;
}

/** The survey's squares over the whole chart, known and not, with a cross where their lines meet. */
function drawGraticule(g: Ink, view: MapView, px: number): void {
  const [x0, z0] = [view.cx - view.w / 2 / view.scale, view.cz - view.h / 2 / view.scale];
  const [x1, z1] = [view.cx + view.w / 2 / view.scale, view.cz + view.h / 2 / view.scale];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = Math.ceil(x0 / GRATICULE) * GRATICULE; x <= x1; x += GRATICULE) xs.push(screenX(view, x));
  for (let z = Math.ceil(z0 / GRATICULE) * GRATICULE; z <= z1; z += GRATICULE) ys.push(screenY(view, z));
  const rule = (colour: string, wide: number, long: number): void => {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.beginPath();
    for (const x of xs) {
      for (const y of ys) {
        g.moveTo(x - long, y);
        g.lineTo(x + long, y);
        g.moveTo(x, y - long);
        g.lineTo(x, y + long);
      }
    }
    g.stroke();
  };
  g.save();
  rule('rgba(204,180,130,0.07)', px, (GRATICULE * view.scale) / 2);
  rule('rgba(214,190,138,0.3)', px, 6 * px);
  g.restore();
}

/** The chart darkened toward its edges. */
function drawVignette(g: Ink, w: number, h: number): void {
  const v = g.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.32, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.6);
  v.addColorStop(0, 'rgba(4,3,5,0)');
  v.addColorStop(0.7, 'rgba(4,3,5,0.3)');
  v.addColorStop(1, 'rgba(4,3,5,0.78)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
}

export function createMapPainter(g: Game): MapPainter {
  let seen = 0; // how often more of the world has been seen
  g.events.on('Explored', () => void seen++);
  const fogs = new Map<string, { fog: MapFog; seen: number }>();
  let skin: HTMLCanvasElement | null = null;
  const [chart, land, veil] = [layer(), layer(), layer()]; // the full map's ground as it was last laid, and what it and the minimap's are laid out on
  let laid = '';

  /** What is known of a region, up to date; none, where none of it is. */
  function fogOf(r: RegionDef): MapFog | null {
    const ex = g.overworld?.explored;
    if (!ex?.get(r.id)) return null;
    let f = fogs.get(r.id);
    if (!f) fogs.set(r.id, (f = { fog: createFog(r), seen: -1 }));
    if (f.seen !== seen) {
      f.seen = seen;
      f.fog.update(ex);
    }
    return f.fog;
  }

  /** The known land in view, on the `land` layer, `fine` pixels to each of the view's; false where none of it is in sight. */
  function layLand(view: MapView, sheets: readonly Sheet[], fine: number): boolean {
    if (!sheets.length) return false;
    const boxes = sheets.map(({ art, fog, at: [x, y, w, h] }) => ({ art, fog, at: [x * fine, y * fine, w * fine, h * fine] as const }));
    const [w, h] = [Math.ceil(view.w * fine), Math.ceil(view.h * fine)];
    const a = sized(land, w, h);
    const m = sized(veil, w, h);
    for (const { art, fog, at } of boxes) {
      a.drawImage(art.level(1 / (view.scale * fine)), ...at);
      m.drawImage(fog.mask, ...at);
    }
    a.globalCompositeOperation = 'source-atop'; // the ink run along the edge of what is known
    for (const { fog, at } of boxes) a.drawImage(fog.rim, ...at);
    a.globalCompositeOperation = 'destination-in';
    a.drawImage(veil.canvas, 0, 0);
    return true;
  }

  /** The known regions of `realm` that `view` shows, and no others: their art is what is drawn next, the ground at the middle of the view first. */
  function sheetsOf(view: MapView, realm: readonly RegionDef[]): Sheet[] {
    const sheets = realm.flatMap((r): Sheet[] => {
      const rc = sheetOf(r);
      const [x0, y0, x1, y1] = [screenX(view, rc.x1), screenY(view, rc.z1), screenX(view, rc.x0), screenY(view, rc.z0)];
      if (x1 < 0 || y1 < 0 || x0 > view.w || y0 > view.h) return [];
      const fog = fogOf(r);
      return fog ? [{ r, art: artOf(r), fog, at: [x0, y0, x1 - x0, y1 - y0] }] : [];
    });
    const off = (s: Sheet): number => rectDistance(regionRect(s.r), view.cx, view.cz);
    artFirst([...sheets].sort((a, b) => off(a) - off(b)).map((s) => s.art));
    return sheets;
  }

  /** The bare chart, which moves with the land on it. */
  function layChart(to: Ink, view: MapView, px: number): void {
    skin ??= bareChart();
    const paper = to.createPattern(skin, 'repeat');
    if (!paper) {
      to.fillStyle = BARE;
      to.fillRect(0, 0, view.w, view.h);
      return;
    }
    const [ox, oy] = [(screenX(view, 0) / px) % skin.width, (screenY(view, 0) / px) % skin.height];
    to.save();
    to.scale(px, px); // (its grain is of the page's size, however fine the screen)
    to.translate(ox, oy);
    to.fillStyle = paper;
    to.fillRect(-ox, -oy, view.w / px, view.h / px);
    to.restore();
  }

  /** The full map's ground, laid out anew only when it is not as it was. */
  function layFull(view: MapView, realm: readonly RegionDef[], px: number): void {
    const sheets = sheetsOf(view, realm);
    const now = [view.cx, view.cz, view.scale, view.w, view.h, px, realm[0]?.id, ...sheets.map((s) => `${s.r.id}${s.art.version}.${s.fog.version}`)].join();
    if (now === laid) return;
    laid = now;
    const to = sized(chart, view.w, view.h);
    layChart(to, view, px);
    drawGraticule(to, view, px);
    if (layLand(view, sheets, 1)) {
      to.save();
      to.shadowColor = 'rgba(0,0,0,0.85)'; // the known land lies on the dark of the rest
      to.shadowBlur = 16 * px;
      to.drawImage(land.canvas, 0, 0);
      to.restore();
      drawGraticule(to, view, px);
    }
    drawVignette(to, view.w, view.h);
  }

  /** The investigator's arrow; a failing mind's slides about (`slip`). */
  function drawYou(ctx: Ink, view: MapView, unit: number, px: number, yaw = 0): void {
    const tr = g.ecs.c.transform.get(g.player.id)!;
    const s = slip('you', g.mind.sanity, Math.floor(performance.now() / 1000 / SLIDE), px);
    drawMark(ctx, 'you', screenX(view, tr.pos.x) + s.dx, screenY(view, tr.pos.z) + s.dy, unit * 1.05, { turn: yaw - tr.yaw });
  }

  return {
    arrow: (ctx, view, yaw) => drawYou(ctx, view, UNIT.mini, 1, yaw),
    paint(ctx, view, realm, full, you = true) {
      const ow = g.overworld;
      const px = view.px ?? 1;
      const t = full ? null : ctx.getTransform?.();
      const fine = t ? Math.hypot(t.a, t.b) || 1 : 1; // the minimap is drawn as fine as its canvas is
      if (!ow) {
        layChart(ctx, view, px);
        return [];
      }
      if (full) {
        layFull(view, realm, px);
        ctx.drawImage(chart.canvas, 0, 0);
      } else {
        layChart(ctx, view, px);
        if (layLand(view, sheetsOf(view, realm), fine)) ctx.drawImage(land.canvas, 0, 0, land.canvas.width / fine, land.canvas.height / fine);
      }
      const k = uiScale() * px; // the names and the marks of the full map grow with the UI
      const unit = full ? UNIT.full * k : UNIT.mini;
      const { marks, labels } = gatherMarks(g, view, realm, full, unit, k);
      const upright = t ? Math.atan2(-t.b, t.a) : 0; // the minimap turns with the investigator, and its signs do not lie down with it (2026-12-25)
      const stand = (m: Mark, badge: boolean): void => {
        const beside = full ? 1 : besideArrow(view, m.x, m.y);
        if (beside <= 0) return;
        ctx.save();
        if (beside < 1) ctx.globalAlpha = beside;
        ctx.translate(m.x, m.y);
        ctx.rotate(upright);
        if (badge) stampMark(ctx, 'boss', m.r * 0.95, -m.r * 0.95, m.r * 0.55, { slain: m.badge === 'slain' }, fine); // a dungeon's horror
        else stampMark(ctx, m.kind, 0, 0, m.r, m.state, fine);
        ctx.restore();
      };
      for (const m of marks) stand(m, false);
      for (const m of marks) if (m.badge) stand(m, true);
      if (full) drawLabels(ctx, labels, marks.map((m) => ({ x: m.x, y: m.y, r: m.r * 1.2 })), view.title);
      const lie = falseSign(g, view); // a star where there is none, for a moment of each slide
      if (lie) drawMark(ctx, 'sign', lie.x, lie.y, unit, { lit: false });
      if (you) drawYou(ctx, view, unit, px);
      return marks;
    },
  };
}
