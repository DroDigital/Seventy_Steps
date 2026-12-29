/**
 * The companion on the screen (2026-11-30, local co-op): its vitals at the lower right (health, stamina, the weapon in its hand, its Reagent
 * and its revolver), a small "II" over its head (at the screen's edge, pointing, when it is out of the picture), and, struck down, how long
 * it has, with the host's prompt to kneel and raise it and the kneeling's progress. Hidden while no companion is called, and faded once the
 * investigator is dead: UNMADE stands alone on the screen, as it does over their own bars (hud.ts).
 */

import { Vector3, type Camera } from 'three';
import { story, t } from '../core/i18n';
import { COOP, GUN, PLAYER, SIM } from '../data/tuning';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../systems/components';
import { canRaise } from '../systems/coopLife';
import { aimPoint } from '../systems/lockOn';
import { hostId } from '../systems/seats';
import { gauge, pipRow } from './gauges';
import { glyph } from './glyphs';
import { BLOOD, BONE, el, flinch, GOLD, LEAF, percent, SERIF, setStyle, setText } from './hudKit';
import { menuOpen } from './menuKit';
import { softShade } from './softShade';
import { PICTURE_LAYER, uiScale } from './uiScale';

const EDGE = 26; // how far in from the screen's edge the tag stays when it points

export interface CoopHud {
  update(camera: Camera, canvas: HTMLCanvasElement, hidden: boolean): void;
}

export function createCoopHud(g: Game): CoopHud {
  const root = el(`${PICTURE_LAYER};pointer-events:none;font:13px/1.4 ${SERIF};color:${BONE};text-shadow:0 0 3px #000,0 1px 2px #000c;z-index:1;display:none;transition:opacity .22s`);
  const box = el('position:absolute;right:18px;bottom:74px;width:188px;transition:opacity .3s', '', root); // (at the lower right, over the counters: the lower left is the first steps' card)
  const head = el('display:flex;gap:8px;align-items:baseline;font-size:10px;letter-spacing:2px', '', box);
  el(`color:${GOLD};font-size:12px;letter-spacing:3px`, t('coop.tag'), head);
  const weapon = el('opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '', head);
  const state = el('flex:none;margin-left:auto;white-space:nowrap;color:#d2674f', '', head); // (the weapon's name gives way to it: how long one bleeds stood on two rows)
  const hp = gauge(box, BLOOD, 7);
  const st = gauge(box, LEAF, 4);
  const reagent = pipRow(box, t('hud.reagent'), 'diamond', '#8a8678');
  const gun = pipRow(box, t('hud.revolver'), 'round', '#8a8678');
  const tag = el('position:absolute;margin:-9px 0 0 -14px;width:28px;text-align:center;font-size:11px;letter-spacing:2px;line-height:18px', '', root);
  const mark = el(`color:${GOLD}`, t('coop.tag'), tag);
  const arrow = el(`position:absolute;left:50%;top:50%;width:0;height:0;border:5px solid transparent;border-left:8px solid ${GOLD};margin:-5px 0 0 -2px;display:none`, '', tag);
  const ring = el('position:absolute;left:50%;top:22px;width:64px;margin-left:-32px;height:3px;background:#0008;display:none', '', tag);
  const fillRing = el(`height:100%;width:0;background:${BONE}`, '', ring);
  const reticle = el(`position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border:1.5px solid ${GOLD};transform:rotate(45deg);box-shadow:0 0 0 1px #000d;display:none`, '', root); // the companion's lock, beside the host's
  const prompt = el('position:absolute;left:50%;transform:translateX(-50%);bottom:84px;padding:4px 30px;white-space:nowrap;letter-spacing:2px;display:none', '', root);
  softShade(prompt, '90px', '40px', 0.5);
  const promptText = el('', '', prompt);
  document.body.append(root);
  const v = new Vector3();
  const theirs = (id: number): boolean => id === g.coop?.seat.id;
  g.events.on('Refused', (e) => theirs(e.entity) && (e.want === 'stamina' ? flinch(st.parentElement!) : e.want === 'reagent' && flinch(reagent.row))); // as the host's do (ui/hud.ts)
  g.events.on('DryFire', (e) => theirs(e.entity) && flinch(gun.row));
  let unmade = false; // from the investigator's death until they rise
  for (const event of ['Died', 'Fell'] as const) g.events.on(event, (e) => void (e.entity === hostId(g) && (unmade = true)));
  g.events.on('Respawned', () => void (unmade = false));

  return {
    update(camera, canvas, hidden) {
      const c = g.coop;
      setStyle(root, 'display', c && !hidden ? 'block' : 'none');
      if (!c || hidden) return;
      const open = menuOpen();
      setStyle(root, 'opacity', open || unmade ? '0' : '1');
      const id = c.seat.id;
      const h = g.ecs.c.health.get(id);
      const s = g.ecs.c.stamina.get(id);
      setText(weapon, story(WEAPONS[c.seat.weapon].name));
      setText(state, c.away > 0 ? t('coop.away', { n: Math.ceil(c.away / SIM.hz) }) : c.downed > 0 ? t('coop.bleeding', { n: Math.ceil(c.downed / SIM.hz) }) : c.aboard ? t('coop.aboard') : '');
      setStyle(state, 'color', c.aboard ? BONE : '#d2674f');
      if (h) setStyle(hp, 'width', percent(c.away > 0 ? 0 : h.hp, h.max));
      if (s) setStyle(st, 'width', percent(s.value, s.max));
      reagent.set(c.seat.reagent, c.seat.reagentMax);
      gun.set(c.seat.ammo, GUN.chamber);
      setText(gun.after, `· ${c.seat.rounds}`);
      setStyle(box, 'opacity', c.away > 0 ? '0.55' : '1');

      const raising = canRaise(g);
      setText(promptText, raising ? t('coop.raise', { key: glyph('interact').toUpperCase() }) : '');
      setStyle(prompt, 'display', raising && !open ? 'block' : 'none');
      setStyle(ring, 'display', c.downed > 0 ? 'block' : 'none');
      setStyle(fillRing, 'width', `${Math.min(100, (100 * c.reviving) / (COOP.revive * SIM.hz)).toFixed(0)}%`);
      setStyle(fillRing, 'background', c.reviving > 0 ? BONE : '#d2674f');
      if (c.downed > 0 && c.reviving === 0) setStyle(fillRing, 'width', `${((100 * c.downed) / (COOP.bleed * SIM.hz)).toFixed(0)}%`); // the time it has left, draining

      const [r, k] = [canvas.getBoundingClientRect(), uiScale()];
      const [w, hgt] = [r.width / k, r.height / k];
      const aim = c.lock.target === null || open ? null : aimPoint(g, c.lock.target);
      if (aim) v.set(aim.x, aim.y + 0.35, aim.z).project(camera);
      const seen = !!aim && v.z < 1;
      setStyle(reticle, 'display', seen ? 'block' : 'none');
      if (seen) (setStyle(reticle, 'left', `${Math.round(((v.x + 1) / 2) * w)}px`), setStyle(reticle, 'top', `${Math.round(((1 - v.y) / 2) * hgt)}px`));

      const tr = g.ecs.c.transform.get(id);
      if (!tr || c.away > 0 || c.aboard || open) return setStyle(tag, 'display', 'none');
      const top = c.downed > 0 ? 0.9 : PLAYER.height + 0.45;
      v.set(tr.pos.x, tr.pos.y + top, tr.pos.z).project(camera);
      const behind = v.z >= 1;
      let [x, y] = [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * hgt];
      if (behind) [x, y] = [w - x, hgt - EDGE]; // behind the lens: the far edge, low
      const off = behind || x < EDGE || x > w - EDGE || y < EDGE || y > hgt - EDGE;
      if (off) {
        const [cx, cy] = [w / 2, hgt / 2];
        const a = Math.atan2(y - cy, x - cx);
        const s2 = Math.min((w / 2 - EDGE) / Math.max(1e-3, Math.abs(Math.cos(a))), (hgt / 2 - EDGE) / Math.max(1e-3, Math.abs(Math.sin(a))));
        [x, y] = [cx + Math.cos(a) * s2, cy + Math.sin(a) * s2];
        arrow.style.transform = `rotate(${a}rad) translateX(14px)`;
      }
      setStyle(arrow, 'display', off ? 'block' : 'none');
      setStyle(mark, 'color', c.downed > 0 ? '#d2674f' : GOLD);
      setStyle(tag, 'left', `${Math.round(x)}px`);
      setStyle(tag, 'top', `${Math.round(y)}px`);
      setStyle(tag, 'display', 'block');
    },
  };
}
