/**
 * The compass (playtest round 1 as the minimap; made anew 2026-12-29, docs/HUD.md): top right, the ground the investigator has seen within EXPLORE.minimap metres of them in a round glass, with what
 * is marked on it, and about the glass a ring with the four winds. It turns with the camera, what lies ahead of it up (playtest round 7), or north is kept up and the arrow turns instead
 * (Settings › Play › Minimap). What lies beyond the glass has a point on the ring: gold where the story leads (its key stands in the glass there), verdigris for each marker set on the map, bone for the
 * Echoes that lie where one fell. Over it the moon goes through the night, and under it stands the hour. It also drives the map art's slow drawing, a little each frame. Absent in the arena.
 */

import { COMPASS } from '../data/hudTuning';
import { EXPLORE, SIM } from '../data/tuning';
import { localeId, t } from '../core/i18n';
import { isRare } from '../data/foeLoot';
import { LOOT_HUES } from '../data/foeLootTuning';
import { HOUR_FROM, hourOf, phaseOf } from '../systems/clock';
import type { Game } from '../systems/components';
import { currentLead } from '../systems/lead';
import { markersHere } from '../systems/marker';
import { realmOf } from '../world/mapData';
import { realmAt } from '../world/worldMap';
import { circle, type Ctx } from './caseArt';
import { paintBed, paintFace, paintLubber, paintNight, paintPoint, paintRose, paintWinds } from './compassArt';
import { canvasSerif, canvasStroke, el, setText } from './hudKit';
import { HOUR_LABEL } from './hourCards';
import { beaconPlace, glassBeacon } from './leadMark';
import type { MapView } from './mapView';
import { workArt } from './mapArt';
import { UNIT, type MapPainter } from './mapPainter';
import { titled } from './menuParts';
import { hudSharpness } from './uiScale';

export interface Minimap {
  update(): void;
}

/** How far the compass's picture is turned: the camera's yaw, or 0 when north is kept up. The quest tracker's pointer turns with it. */
export const minimapYaw = (g: Game, northUp: boolean): number => (northUp ? 0 : g.camera.yaw);

const { canvas: ROOM, glass: GLASS } = COMPASS;
const [WIDE, HIGH] = [ROOM.left + ROOM.right, ROOM.up + ROOM.down];
/** The points on the ring: where the story leads, a marker, lost Echoes, the companion and the companion struck down. */
const POINTS = { lead: '#f3cf83', marker: '#74d3bf', echo: '#efe6d0', mate: '#c9ab6c', down: '#e4705e' };
const PARTS = [HOUR_FROM.gloaming, HOUR_FROM.deep, HOUR_FROM.waning];

/** Something painted once and laid on again and again, until what it shows has changed. */
interface Sheet {
  canvas: HTMLCanvasElement;
  shows: string;
}
const sheet = (): Sheet => ({ canvas: document.createElement('canvas'), shows: '' });

/** `northUp`: whether Settings › Play › Minimap keeps north at the top. */
export function createMinimap(g: Game, root: HTMLElement, painter: MapPainter, northUp: () => boolean = () => false): Minimap {
  const frame = el('', '', root);
  frame.className = 'compass';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { left: `${-ROOM.left}px`, top: `${-ROOM.up}px`, width: `${WIDE}px`, height: `${HIGH}px` });
  frame.append(canvas);
  const hour = el('', '', frame);
  hour.className = 'hour';
  const ctx = canvas.getContext('2d')!;
  const [bed, face, rose] = [sheet(), sheet(), sheet()];
  let [paintedAt, winds, letters] = [-Infinity, '', [] as string[]];
  if (!g.overworld) frame.style.display = 'none';

  /** Lays `s` on, painted anew if it shows something else than `shows`. */
  const lay = (s: Sheet, shows: string, fine: number, paint: (c: Ctx) => void): void => {
    if (s.shows !== shows) {
      s.shows = shows;
      [s.canvas.width, s.canvas.height] = [canvas.width, canvas.height];
      const c = s.canvas.getContext('2d')!;
      c.setTransform(fine, 0, 0, fine, ROOM.left * fine, ROOM.up * fine);
      paint(c);
    }
    ctx.drawImage(s.canvas, -ROOM.left, -ROOM.up, WIDE, HIGH);
  };

  return {
    update() {
      if (!g.overworld) return;
      const phase = phaseOf(g.frame / SIM.hz);
      setText(hour, titled(t(HOUR_LABEL[hourOf(phase)]))); // (round 80: in the language chosen)
      workArt(COMPASS.art);
      const now = performance.now();
      if (now - paintedAt < 1000 / COMPASS.fps - 2) return; // thirty times a second is plenty
      const p = g.ecs.c.transform.get(g.player.id)!.pos;
      const region = g.overworld.region ?? realmAt(p.x, p.z)?.id;
      if (!region) return;
      paintedAt = now;
      const realm = realmOf(region);
      const view: MapView = { cx: p.x, cz: p.z, scale: GLASS / EXPLORE.minimap, w: GLASS * 2, h: GLASS * 2 };
      const yaw = minimapYaw(g, northUp()); // yaw 0 looks north; turning right lessens it
      const across = Math.round(WIDE * Math.min(COMPASS.finest, Math.max(1, hudSharpness()))); // as sharp as the screen (2026-12-25)
      const fine = across / WIDE;
      if (canvas.width !== across) [canvas.width, canvas.height] = [across, Math.round(HIGH * fine)];
      if (winds !== localeId()) [winds, letters] = [localeId(), t('hud.compass').split(' ')];

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(fine, 0, 0, fine, ROOM.left * fine, ROOM.up * fine); // from here on from the compass's middle
      lay(bed, String(across), fine, paintBed);
      ctx.save();
      circle(ctx, GLASS);
      ctx.clip();
      ctx.rotate(yaw); // what the camera looks at, up
      ctx.translate(-GLASS, -GLASS);
      painter.paint(ctx, view, realm, false, false);
      ctx.restore();
      lay(face, `${across}|${Math.round(phase * 1600)}`, fine, (c) => {
        paintFace(c);
        paintNight(c, phase, PARTS);
      });

      ctx.save();
      circle(ctx, GLASS);
      ctx.clip();
      ctx.translate(-GLASS, -GLASS);
      const points: [angle: number, colour: string][] = [];
      const point = (angle: number | null, colour: string): void => void (angle !== null && points.push([angle, colour]));
      for (const d of g.ecs.query('drop')) point(beyond(view, g.ecs.c.transform.get(d)!.pos, yaw), POINTS.echo); // (in the glass the painter marks them)
      for (const m of markersHere(g)) point(glassBeacon(ctx, view, m, realm, UNIT.mini, 'marker', yaw, fine), POINTS.marker); // the investigator's own markers
      drawLeft(ctx, g, view, yaw, now);
      point(drawMate(ctx, g, view, yaw), g.coop && g.coop.downed > 0 ? POINTS.down : POINTS.mate);
      point(glassBeacon(ctx, view, currentLead(g)?.at ?? null, realm, UNIT.mini, 'lead', yaw), POINTS.lead); // the last of them, over the others
      painter.arrow(ctx, view, yaw);
      ctx.restore();

      ctx.save();
      ctx.rotate(yaw);
      lay(rose, String(across), fine, paintRose);
      ctx.restore();
      const stroke = canvasStroke();
      paintWinds(ctx, letters, yaw, points.map(([a]) => a), { font: `${stroke ? 400 : 600} ${COMPASS.letter}px ${canvasSerif()}`, stroke });
      paintLubber(ctx, yaw - g.camera.yaw);
      for (const [angle, colour] of points) paintPoint(ctx, angle, colour);
    },
  };
}

/** The bearing of a place beyond the glass, or null for one that lies in it. */
function beyond(view: MapView, at: { x: number; z: number }, yaw: number): number | null {
  const p = beaconPlace(view, at, 'round', yaw, -7);
  return p?.beyond ? p.angle + Math.PI / 2 : null;
}

/** A star-stone or a shard a foe has left and nobody has taken, in its own light in the glass until it is (2026-12-28). What is common lies too near to be worth a mark at this scale: its flame shows it. */
function drawLeft(ctx: Ctx, g: Game, view: MapView, yaw: number, now: number): void {
  for (const [e, l] of g.ecs.c.loot) {
    const at = isRare(l.id) && g.frame >= l.land ? g.ecs.c.transform.get(e)?.pos : undefined;
    const p = at && beaconPlace(view, at, 'round', yaw, -7);
    if (!p || p.beyond) continue;
    const reach = 4.6 + 0.9 * Math.sin(now / 260);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.beginPath(); // a glint of four points
    for (let i = 0; i < 8; i++) {
      const [a, r] = [(i * Math.PI) / 4, i % 2 ? 1.5 : reach];
      ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#000';
    ctx.stroke();
    ctx.fillStyle = `rgb(${LOOT_HUES[l.id].map((v) => Math.round(255 * (0.35 + 0.65 * v))).join(',')})`;
    ctx.fill();
    ctx.restore();
  }
}

/** A companion (local co-op, systems/coop.ts) as a small lozenge of brass in the glass, red while struck down; its bearing, where it is further off. */
function drawMate(ctx: Ctx, g: Game, view: MapView, yaw: number): number | null {
  const c = g.coop;
  const at = c && !c.aboard && c.away <= 0 ? g.ecs.c.transform.get(c.seat.id)?.pos : undefined;
  const p = at && beaconPlace(view, at, 'round', yaw, -7);
  if (!p) return null;
  if (p.beyond) return p.angle + Math.PI / 2;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = c!.downed > 0 ? POINTS.down : POINTS.mate;
  ctx.strokeStyle = 'rgba(8,6,10,.95)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-3, -3, 6, 6);
  ctx.fillRect(-3, -3, 6, 6);
  ctx.restore();
  return null;
}
