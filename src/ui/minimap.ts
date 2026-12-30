/**
 * The minimap (playtest round 1): top right, round and centred on the investigator, showing the
 * ground they have seen within EXPLORE.minimap metres and what is marked on it, and where the story
 * leads and the marker they set on the map (each on the rim, in a pointer of its own, when it lies beyond). It turns with the camera, what lies ahead of it up (playtest
 * round 7), an N on the rim marking north; or north up, the investigator's arrow turning instead (Settings › Play › Minimap). It also drives the map art's slow drawing, a little each
 * frame. Absent in the arena.
 */

import { EXPLORE, SIM } from '../data/tuning';
import { t } from '../core/i18n';
import { isRare } from '../data/foeLoot';
import { LOOT_HUES } from '../data/foeLootTuning';
import { hourOf, phaseOf } from '../systems/clock';
import type { Game } from '../systems/components';
import { currentLead } from '../systems/lead';
import { markersHere } from '../systems/marker';
import { realmOf } from '../world/mapData';
import { realmAt } from '../world/worldMap';
import { BONE, el, GOLD, setText } from './hudKit';
import { HOUR_LABEL } from './hourCards';
import { beaconPlace, drawBeacon } from './leadMark';
import type { MapView } from './mapView';
import { workArt } from './mapArt';
import { UNIT, type MapPainter } from './mapPainter';
import { sharpness } from './uiScale';

const SIZE = 128; // pixels across
const ART_MS = 1.5; // milliseconds a frame for drawing the map's art
const FINEST = 3; // canvas pixels to one of the page's, at most

export interface Minimap {
  update(): void;
}

/** How far the minimap's picture is turned: the camera's yaw, or 0 when north is kept up. The quest tracker's pointer turns with it. */
export const minimapYaw = (g: Game, northUp: boolean): number => (northUp ? 0 : g.camera.yaw);

const BEZEL = 5; // how broad the brass about the glass is, pixels

/** The brass about the map and the glass over it (2026-12-25: a hairline and a few ticks): a bezel lit from the upper left, engraved about like a compass, its marks turning with the map. */
function drawDial(ctx: CanvasRenderingContext2D, yaw: number): void {
  const half = SIZE / 2;
  const ring = (r: number, wide: number, colour: string | CanvasGradient): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ctx.save();
  ctx.translate(half, half);
  const deep = ctx.createRadialGradient(0, 0, half * 0.62, 0, 0, half - BEZEL); // the map lies under the bezel's edge, in its shade
  deep.addColorStop(0, 'rgba(6,4,6,0)');
  deep.addColorStop(0.8, 'rgba(6,4,6,0.3)');
  deep.addColorStop(1, 'rgba(6,4,6,0.78)');
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.arc(0, 0, half, 0, Math.PI * 2);
  ctx.fill();
  const brass = ctx.createLinearGradient(-half * 0.7, -half * 0.7, half * 0.7, half * 0.7);
  brass.addColorStop(0, '#a98c53');
  brass.addColorStop(0.35, '#5d4a2a');
  brass.addColorStop(0.7, '#2e2416');
  brass.addColorStop(1, '#6b5631');
  ring(half - BEZEL / 2, BEZEL, brass);
  ring(half - 0.6, 1.2, '#120d08');
  ring(half - 1.5, 0.7, 'rgba(238,214,154,0.5)');
  ring(half - BEZEL + 0.4, 0.8, 'rgba(238,214,154,0.62)');
  ring(half - BEZEL - 0.5, 1, 'rgba(8,5,4,0.85)');
  ctx.rotate(yaw);
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36;
    const [major, some] = [i % 18 === 0, i % 6 === 0];
    ctx.strokeStyle = i === 0 ? '#fff0c4' : major ? 'rgba(250,228,172,0.95)' : some ? 'rgba(244,220,160,0.7)' : 'rgba(12,8,5,0.6)';
    ctx.lineWidth = major ? 1.4 : some ? 0.9 : 0.6;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * (half - (major ? BEZEL + 2.4 : BEZEL - 1)), -Math.cos(a) * (half - (major ? BEZEL + 2.4 : BEZEL - 1)));
    ctx.lineTo(Math.sin(a) * (half - 1.8), -Math.cos(a) * (half - 1.8));
    ctx.stroke();
  }
  ctx.restore();
}

/** `northUp`: whether Settings › Play › Minimap keeps north at the top. */
export function createMinimap(g: Game, root: HTMLElement, painter: MapPainter, northUp: () => boolean = () => false): Minimap {
  const frame = el(`position:absolute;right:18px;top:16px;width:${SIZE}px;height:${SIZE}px`, '', root);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [SIZE, SIZE];
  canvas.style.cssText = `width:100%;height:100%;border-radius:50%;box-shadow:0 0 0 1px #050408e6,0 0 0 2px ${GOLD}30,0 6px 20px #000d`;
  frame.append(canvas);
  // N sits cleanly on the inner compass ring so it NEVER collides with the outer lunar watch arc below
  const north = el(`position:absolute;left:50%;top:11px;width:15px;height:15px;line-height:15px;text-align:center;border-radius:50%;background:rgba(7,6,11,.78);transform:translate(-50%,-50%);font-size:10px;color:#e5cf94;text-shadow:0 0 4px #000,0 1px 2px #000;-webkit-text-stroke:.2px currentColor;pointer-events:none`, 'N', frame);
  // The night's clock integrated as a delicate lunar arc clearly separated below the outer brass bezel
  const arcPad = 18;
  const arcSize = SIZE + arcPad * 2;
  const arcR = SIZE / 2 + 10.5;
  const [a0, a1] = [Math.PI * 0.78, Math.PI * 0.22];
  const arcWrap = el(`position:absolute;left:${-arcPad}px;top:${-arcPad}px;width:${arcSize}px;height:${arcSize}px;pointer-events:none`, '', frame);
  const [c0, sx, sy, ex, ey] = [arcSize / 2, arcSize / 2 + Math.cos(a0) * arcR, arcSize / 2 + Math.sin(a0) * arcR, arcSize / 2 + Math.cos(a1) * arcR, arcSize / 2 + Math.sin(a1) * arcR];
  arcWrap.innerHTML = `<svg width="${arcSize}" height="${arcSize}" viewBox="0 0 ${arcSize} ${arcSize}" fill="none">
    <path d="M${sx.toFixed(1)},${sy.toFixed(1)} A${arcR},${arcR} 0 0,0 ${ex.toFixed(1)},${ey.toFixed(1)}" stroke="${GOLD}" stroke-opacity=".46" stroke-width="1" stroke-linecap="round"/>
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="1.5" fill="${GOLD}" fill-opacity=".6"/>
    <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="1.5" fill="${GOLD}" fill-opacity=".6"/>
  </svg>`;
  const moon = el('position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#f2ebda;box-shadow:inset -3px -1px 0 0 #0a0910,0 0 8px rgba(242,235,218,.7);opacity:.94', '', arcWrap);
  const hour = el(`position:absolute;left:-14px;right:-14px;top:${SIZE + 18}px;padding:2px 0;text-align:center;font-size:10.5px;letter-spacing:2px;color:${BONE};opacity:.9;-webkit-text-stroke:.16px currentColor`, '', frame);
  const ctx = canvas.getContext('2d')!;
  let tick = 0;
  if (!g.overworld) frame.style.display = 'none';
  return {
    update() {
      if (!g.overworld) return;
      const phase = phaseOf(g.frame / SIM.hz);
      const ang = a0 + (a1 - a0) * phase;
      moon.style.left = `${(c0 + Math.cos(ang) * arcR).toFixed(1)}px`;
      moon.style.top = `${(c0 + Math.sin(ang) * arcR).toFixed(1)}px`;
      setText(hour, t(HOUR_LABEL[hourOf(phase)])); // (round 80: in the language chosen)
      workArt(ART_MS);
      if (tick++ % 2) return; // thirty times a second is plenty
      const p = g.ecs.c.transform.get(g.player.id)!.pos;
      const region = g.overworld.region ?? realmAt(p.x, p.z)?.id;
      if (!region) return;
      const view = { cx: p.x, cz: p.z, scale: SIZE / 2 / EXPLORE.minimap, w: SIZE, h: SIZE };
      const yaw = minimapYaw(g, northUp()); // yaw 0 looks north; turning right lessens it
      const fine = Math.min(FINEST, Math.max(1, sharpness())); // as sharp as the screen (2026-12-25)
      const across = Math.round(SIZE * fine);
      if (canvas.width !== across) canvas.width = canvas.height = across;
      ctx.setTransform(across / SIZE, 0, 0, across / SIZE, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.save();
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.rotate(yaw); // what the camera looks at, up (the round face hides the square's turned corners)
      ctx.translate(-SIZE / 2, -SIZE / 2);
      painter.paint(ctx, view, realmOf(region), false);
      ctx.restore();
      drawDial(ctx, yaw);
      drawBeacon(ctx, view, currentLead(g)?.at ?? null, realmOf(region), 'round', UNIT.mini, 'lead', yaw); // upright, set where the turned picture puts them (round 60)
      for (const m of markersHere(g)) drawBeacon(ctx, view, m, realmOf(region), 'round', UNIT.mini, 'marker', yaw); // the investigator's own markers, each with its arrow
      drawLeft(ctx, g, view, yaw);
      drawMate(ctx, g, view, yaw);
      const r = SIZE / 2 - 11;
      north.style.left = `${SIZE / 2 + Math.sin(yaw) * r}px`;
      north.style.top = `${SIZE / 2 - Math.cos(yaw) * r}px`;
    },
  };
}

/** A star-stone or a shard a foe has left and nobody has taken, in its own light on the map until it is (2026-12-28). What is common lies too near to be worth a mark at this scale: its flame shows it. */
function drawLeft(ctx: CanvasRenderingContext2D, g: Game, view: MapView, yaw: number): void {
  for (const [e, l] of g.ecs.c.loot) {
    const at = isRare(l.id) && g.frame >= l.land ? g.ecs.c.transform.get(e)?.pos : undefined;
    const p = at && beaconPlace(view, at, 'round', yaw);
    if (!p || p.beyond) continue;
    const reach = 4.6 + 0.9 * Math.sin(performance.now() / 260);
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

/** A companion (local co-op, systems/coop.ts) as a small lozenge of brass on the minimap, at its rim when it is further off; red while struck down. */
function drawMate(ctx: CanvasRenderingContext2D, g: Game, view: MapView, yaw: number): void {
  const c = g.coop;
  const at = c && !c.aboard && c.away <= 0 ? g.ecs.c.transform.get(c.seat.id)?.pos : undefined;
  const p = at && beaconPlace(view, at, 'round', yaw);
  if (!p) return;
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = c!.downed > 0 ? '#d2674f' : '#a8935f';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.fillRect(-2.5, -2.5, 5, 5);
  ctx.strokeRect(-2.5, -2.5, 5, 5);
  ctx.restore();
}
