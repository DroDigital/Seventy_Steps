/**
 * The minimap (playtest round 1): top right, round and centred on the investigator, showing the
 * ground they have seen within EXPLORE.minimap metres and what is marked on it, and where the story
 * leads and the marker they set on the map (each on the rim, in a pointer of its own, when it lies beyond). It turns with the camera, what lies ahead of it up (playtest
 * round 7), an N on the rim marking north; or north up, the investigator's arrow turning instead (Settings › Play › Minimap). It also drives the map art's slow drawing, a little each
 * frame. Absent in the arena.
 */

import { EXPLORE, SIM } from '../data/tuning';
import { t } from '../core/i18n';
import { hourOf, phaseOf } from '../systems/clock';
import type { Game } from '../systems/components';
import { currentLead } from '../systems/lead';
import { markersHere } from '../systems/marker';
import { realmOf } from '../world/mapData';
import { regionAt } from '../world/worldMap';
import { BONE, el, GOLD, setText } from './hudKit';
import { HOUR_LABEL } from './hourCards';
import { beaconPlace, drawBeacon } from './leadMark';
import type { MapView } from './mapView';
import { workArt } from './mapArt';
import { UNIT, type MapPainter } from './mapPainter';

const SIZE = 128; // pixels across
const ART_MS = 1.5; // milliseconds a frame for drawing the map's art

export interface Minimap {
  update(): void;
}

/** How far the minimap's picture is turned: the camera's yaw, or 0 when north is kept up. The quest tracker's pointer turns with it. */
export const minimapYaw = (g: Game, northUp: boolean): number => (northUp ? 0 : g.camera.yaw);

/** Subtle antique brass dial ticks and inner ring etched inside the circular minimap bezel. */
function drawDial(ctx: CanvasRenderingContext2D, yaw: number): void {
  const half = SIZE / 2;
  ctx.save();
  // Soft inner vignette so the circular frame seats cleanly over dark or snowy scenes
  const vig = ctx.createRadialGradient(half, half, half * 0.58, half, half, half);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,4,8,0.58)');
  ctx.fillStyle = vig;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();
  // Inner brass hairline + 12 engraved compass ticks turning with the map
  ctx.translate(half, half);
  ctx.rotate(yaw);
  ctx.strokeStyle = 'rgba(168,147,95,0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, half - 3.5, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const major = i % 3 === 0;
    const r0 = half - (major ? 7.5 : 5);
    const r1 = half - 2;
    ctx.strokeStyle = i === 0 ? 'rgba(218,196,136,0.75)' : major ? 'rgba(217,208,184,0.44)' : 'rgba(168,147,95,0.26)';
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
    ctx.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

/** `northUp`: whether Settings › Play › Minimap keeps north at the top. */
export function createMinimap(g: Game, root: HTMLElement, painter: MapPainter, northUp: () => boolean = () => false): Minimap {
  const frame = el(`position:absolute;right:18px;top:16px;width:${SIZE}px;height:${SIZE}px`, '', root);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [SIZE, SIZE];
  canvas.style.cssText = `width:100%;height:100%;border-radius:50%;border:1px solid ${GOLD}b5;box-shadow:0 0 0 2px #050408e6,0 0 0 3px ${GOLD}36,0 6px 20px #000d;opacity:.96`;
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
  const hour = el(`position:absolute;left:-14px;right:-14px;top:${SIZE + 18}px;padding:2px 0;text-align:center;font-size:10.5px;letter-spacing:2px;color:${BONE};opacity:.88;background:radial-gradient(ellipse 68% 90% at 50% 50%,rgba(6,5,10,.55),transparent);-webkit-text-stroke:.16px currentColor`, '', frame);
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
      const region = g.overworld.region ?? regionAt(p.x, p.z)?.id;
      if (!region) return;
      const view = { cx: p.x, cz: p.z, scale: SIZE / 2 / EXPLORE.minimap, w: SIZE, h: SIZE };
      const yaw = minimapYaw(g, northUp()); // yaw 0 looks north; turning right lessens it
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
      drawMate(ctx, g, view, yaw);
      const r = SIZE / 2 - 11;
      north.style.left = `${SIZE / 2 + Math.sin(yaw) * r}px`;
      north.style.top = `${SIZE / 2 - Math.cos(yaw) * r}px`;
    },
  };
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
