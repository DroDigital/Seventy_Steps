/**
 * Somebody in the investigator's care, on the screen (2026-12-29; docs/IN_YOUR_CARE.md 2.3, 2.6; systems/careTrouble.ts), and as little of it as will do. The press that holds
 * out a hand, with how long it has to be held; and in their minute a mark that says where they are: a short upright stroke over them, or at the picture's edge, pointing, when they
 * are out of it, that burns down as the minute does. Whoever plays without sound reads what is heard: a step on the planks, something in the water. Their calls are written for
 * everybody (ui/hud.ts). Not there while nobody is in his care.
 */

import { Vector3, type Camera } from 'three';
import { t } from '../core/i18n';
import { CARE } from '../data/care';
import type { Game } from '../systems/components';
import { canReach, handWords, minuteLeft } from '../systems/careTrouble';
import { standingPilots } from '../systems/seats';
import { glyph } from './glyphs';
import { BONE, el, SERIF, setStyle, setText } from './hudKit';
import { menuOpen } from './menuKit';
import { softShade } from './softShade';
import { PICTURE_LAYER, uiScale } from './uiScale';

const EDGE = { x: 30, y: 44 }; // how far in from the picture's edges the mark stays when it points
const STROKE = 26; // how tall it stands with the whole minute before it
const LAST = 0.25; // the share of the minute from which it is the colour of a wound

export interface CareHud {
  update(camera: Camera, canvas: HTMLCanvasElement, hidden: boolean): void;
}

/** `quiet`: whether nothing can be heard (the sound turned off in the settings). */
export function createCareHud(g: Game, quiet: () => boolean = () => false): CareHud {
  const root = el(`${PICTURE_LAYER};pointer-events:none;font:13px/1.4 ${SERIF};color:${BONE};text-shadow:0 0 3px #000,0 1px 2px #000c;z-index:1;display:none`);
  const mark = el('position:absolute;width:0;height:0;display:none', '', root);
  const stroke = el(`position:absolute;left:-1.5px;top:${-STROKE / 2}px;width:3px;height:${STROKE}px;background:#0009;box-shadow:0 0 0 1px #0007,0 0 9px 3px #0006`, '', mark);
  const burns = el(`position:absolute;left:0;bottom:0;width:100%;height:100%;transform-origin:50% 100%;background:${BONE}`, '', stroke);
  const tip = el(`position:absolute;left:-1.5px;bottom:0;width:6px;height:6px;margin-bottom:-3px;border-radius:50%;background:#fff3d2;box-shadow:0 0 6px 2px #ffd89a99`, '', stroke);
  const arrow = el(`position:absolute;left:0;top:0;width:0;height:0;border:4px solid transparent;border-left:7px solid ${BONE};margin:-4px 0 0 -2px;filter:drop-shadow(0 0 2px #000)`, '', mark);
  const prompt = el('position:absolute;left:50%;transform:translateX(-50%);bottom:84px;padding:4px 30px 8px;white-space:nowrap;letter-spacing:2px;text-align:center;display:none', '', root);
  softShade(prompt, '90px', '40px', 0.5);
  const words = el('', '', prompt);
  const bar = el('height:2px;margin:5px auto 0;width:96px;background:#0009', '', prompt);
  const held = el(`height:100%;width:0;background:${BONE}`, '', bar);
  document.body.append(root);
  const v = new Vector3();

  g.events.on('CareSound', ({ what }) => {
    if (!quiet()) return;
    if (what === 'boards') g.events.emit('CareSeen', { words: t('care.boards') });
    if (what === 'splash') g.events.emit('CareSeen', { words: t('care.splash') });
  });

  return {
    update(camera, canvas, hidden) {
      const care = g.care;
      const left = care && !care.over ? minuteLeft(g) : null;
      const near = !!care && !care.over && standingPilots(g).some((id) => canReach(g, id) || care.held?.by === id);
      const shown = !hidden && !menuOpen() && !g.sheltered && (left !== null || near);
      setStyle(root, 'display', shown ? 'block' : 'none');
      if (!shown || !care) return;

      setStyle(prompt, 'display', near ? 'block' : 'none');
      if (near) {
        setText(words, `${glyph('interact').toUpperCase()}   ${handWords(g) ?? ''}`);
        setStyle(held, 'width', `${Math.min(100, (100 * care.hand) / CARE.hand).toFixed(0)}%`);
      }

      const tr = g.ecs.c.transform.get(care.e);
      if (left === null || !tr) return setStyle(mark, 'display', 'none');
      const [r, k] = [canvas.getBoundingClientRect(), uiScale()];
      const [w, h] = [r.width / k, r.height / k];
      v.set(tr.pos.x, tr.pos.y + 1.15, tr.pos.z).project(camera);
      let [x, y] = [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
      const behind = v.z >= 1;
      if (behind) [x, y] = [w - x, h - EDGE.y];
      const off = behind || x < EDGE.x || x > w - EDGE.x || y < EDGE.y || y > h - EDGE.y;
      if (off) {
        const [cx, cy] = [w / 2, h / 2];
        const a = Math.atan2(y - cy, x - cx);
        const s = Math.min((cx - EDGE.x) / Math.max(1e-3, Math.abs(Math.cos(a))), (cy - EDGE.y) / Math.max(1e-3, Math.abs(Math.sin(a))));
        [x, y] = [cx + Math.cos(a) * s, cy + Math.sin(a) * s];
        arrow.style.transform = `rotate(${a}rad) translateX(${(9 + 9 * Math.abs(Math.sin(a))).toFixed(1)}px)`;
      }
      setStyle(arrow, 'display', off ? 'block' : 'none');
      setStyle(burns, 'transform', `scaleY(${left.toFixed(3)})`);
      setStyle(tip, 'bottom', `${(left * STROKE).toFixed(1)}px`);
      const tone = left <= LAST ? '#d2674f' : BONE;
      setStyle(burns, 'background', tone);
      setStyle(tip, 'opacity', care.held ? '0.35' : '1');
      setStyle(mark, 'left', `${Math.round(x)}px`);
      setStyle(mark, 'top', `${Math.round(y)}px`);
      setStyle(mark, 'display', 'block');
    },
  };
}
