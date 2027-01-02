/**
 * Somebody in the investigator's care, on the screen (2026-12-29; docs/IN_YOUR_CARE.md 2.3, 2.6; systems/careTrouble.ts), and as little of it as will do. In their minute a mark
 * says where they are: a short upright stroke over them, or at the picture's edge, pointing, when they are out of it, that burns down as the minute does. The press that holds out a
 * hand stands where every prompt does, with how long it has been held (ui/prompts.ts), and their calls are written for everybody on the low line (ui/whispers.ts). Whoever plays without
 * sound reads what is heard as well: a step on the planks, something in the water. Nothing of it is there while nobody is in his care.
 */

import type { Camera } from 'three';
import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { minuteLeft } from '../systems/careTrouble';
import { BAD, BRIGHT, hudCss } from './hudCss';
import { el, setStyle } from './hudKit';
import { menuOpen } from './menuKit';
import { layerSize, onPicture } from './onPicture';
import { PICTURE_LAYER } from './uiScale';

const EDGE = { x: 30, y: 44 }; // how far in from the picture's edges the mark stays when it points
const STROKE = 28; // how tall it stands with the whole minute before it
const LAST = 0.25; // the share of the minute from which it is the colour of a wound

export interface CareHud {
  update(camera: Camera, hidden: boolean): void;
}

/** `quiet`: whether nothing can be heard (the sound turned off in the settings). */
export function createCareHud(g: Game, quiet: () => boolean = () => false): CareHud {
  hudCss();
  const root = el(`${PICTURE_LAYER};z-index:1;display:none`);
  root.dataset.hud = '';
  const mark = el('position:absolute;left:0;top:0;width:0;height:0;display:none', '', root);
  const stroke = el(`position:absolute;left:-1.5px;top:${-STROKE / 2}px;width:3px;height:${STROKE}px;background:rgba(6,4,8,.78);box-shadow:0 0 0 1px rgba(6,4,8,.7),0 0 9px 3px rgba(0,0,0,.45)`, '', mark);
  const burns = el(`position:absolute;left:0;bottom:0;width:100%;height:100%;transform-origin:50% 100%;background:${BRIGHT}`, '', stroke);
  const tip = el('position:absolute;left:-1.5px;bottom:0;width:6px;height:6px;margin-bottom:-3px;border-radius:50%;background:#fff3d2;box-shadow:0 0 6px 2px rgba(255,216,154,.6)', '', stroke);
  const arrow = el(`position:absolute;left:0;top:0;width:0;height:0;border:4px solid transparent;border-left:7px solid ${BRIGHT};margin:-4px 0 0 -2px;filter:drop-shadow(0 0 2px #000)`, '', mark);
  document.body.append(root);

  g.events.on('CareSound', ({ what }) => {
    if (!quiet()) return;
    if (what === 'boards') g.events.emit('CareSeen', { words: t('care.boards') });
    if (what === 'splash') g.events.emit('CareSeen', { words: t('care.splash') });
  });

  return {
    update(camera, hidden) {
      const care = g.care;
      const left = care && !care.over ? minuteLeft(g) : null;
      const at = care && g.ecs.c.transform.get(care.e)?.pos;
      const shown = !hidden && !menuOpen() && !g.sheltered && left !== null && !!at;
      setStyle(root, 'display', shown ? 'block' : 'none');
      if (!shown || !care || !at || left === null) return;

      const { w, h } = layerSize();
      const spot = onPicture({ x: at.x, y: at.y + 1.15, z: at.z }, camera);
      let [x, y] = spot.ahead ? [spot.x * w, spot.y * h] : [w - spot.x * w, h - EDGE.y]; // behind the lens: the far edge, low
      const off = !spot.ahead || x < EDGE.x || x > w - EDGE.x || y < EDGE.y || y > h - EDGE.y;
      if (off) {
        const a = Math.atan2(y - h / 2, x - w / 2);
        const reach = Math.min((w / 2 - EDGE.x) / Math.max(1e-3, Math.abs(Math.cos(a))), (h / 2 - EDGE.y) / Math.max(1e-3, Math.abs(Math.sin(a))));
        [x, y] = [w / 2 + Math.cos(a) * reach, h / 2 + Math.sin(a) * reach];
        setStyle(arrow, 'transform', `rotate(${a.toFixed(3)}rad) translateX(${(9 + 9 * Math.abs(Math.sin(a))).toFixed(1)}px)`);
      }
      setStyle(arrow, 'display', off ? 'block' : 'none');
      setStyle(burns, 'transform', `scaleY(${left.toFixed(3)})`);
      setStyle(tip, 'bottom', `${(left * STROKE).toFixed(1)}px`);
      setStyle(burns, 'background', left <= LAST ? BAD : BRIGHT);
      setStyle(tip, 'opacity', care.held ? '0.35' : '1');
      setStyle(mark, 'transform', `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`);
      setStyle(mark, 'display', 'block');
    },
  };
}
