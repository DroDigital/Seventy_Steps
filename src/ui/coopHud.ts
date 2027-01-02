/**
 * The companion on the screen (2026-11-30, local co-op; docs/HUD.md "The companion"): the investigator's own instruments a size smaller, at the lower right over the counts. The dial has their number where
 * the eye lies; its ring is whole while they stand, and struck down it is the time they have left, or how far they have been raised. Under it, in the same glass, their blood and their breath, what is in their
 * hand, and their Reagent and their revolver. Over their head is a small "II" (at the picture's edge, pointing, when they are out of it), with the same ring about it when they are down, and on the foe they
 * have locked on to a mark in their colour. The words to kneel and raise them stand where every prompt does (ui/prompts.ts). Nothing of it is there while no companion is called,
 * and it goes with the investigator's death: UNMADE stands alone on the screen, as it does over their own (ui/hud.ts).
 */

import type { Camera } from 'three';
import { story, t } from '../core/i18n';
import { LINES } from '../data/hudTuning';
import { COOP, PLAYER, REAGENT, SIM, STAMINA } from '../data/tuning';
import { WEAPONS } from '../data/weapons';
import type { MindFrame } from '../render/instrument/frames';
import type { Game } from '../systems/components';
import { aimPoint } from '../systems/lockOn';
import { hostId } from '../systems/seats';
import { createAilMarks } from './ailSigns';
import { createBelt } from './belt';
import { createBodyVessels } from './bodyVessels';
import { INSTRUMENT } from '../data/instrumentTuning';
import { ALLY, BAD, GOOD, hudCss } from './hudCss';
import { el, setStyle, setText } from './hudKit';
import { createInstrument } from './instrument';
import { reducedMotion } from './menuFx';
import { menuOpen } from './menuKit';
import { tint } from './mindHud';
import { layerSize, onPicture } from './onPicture';
import { PICTURE_LAYER } from './uiScale';

const SIZE = 0.8; // of the investigator's
const EDGE = 30; // how far in from the picture's edge the mark over their head stays when it points
const RING = 17; // px, the radius of the ring about it
const RING_LONG = 2 * Math.PI * RING;
const [STANDS, FALLS, RISES] = [tint(ALLY), tint(BAD), tint(GOOD)];

export interface CoopHud {
  update(camera: Camera, hidden: boolean): void;
}

export function createCoopHud(g: Game): CoopHud {
  hudCss();
  const root = el(`${PICTURE_LAYER};z-index:1;display:none;transition:opacity .22s`);
  root.dataset.hud = '';
  const part = (cls: string, into: HTMLElement, text = ''): HTMLDivElement => {
    const e = el('', text, into);
    e.className = cls;
    return e;
  };
  const flag = (e: HTMLElement | SVGElement, name: string, on: boolean): void => {
    if ((e.dataset[name] === '1') !== on) e.dataset[name] = on ? '1' : '0';
  };

  const box = part('second', root); // (at the lower right, over the counts: the lower left is the first steps' card)
  const instrument = createInstrument(box, false, SIZE);
  const body = createBodyVessels();
  const says = part('says', box);
  const [arm, state] = [part('arm', says), part('state', says)];
  const ails = createAilMarks(box, 17);
  const belt = createBelt(box);
  belt.flask.show(false); // (Laudanum and oil are the investigator's to carry)
  belt.oil.show(false);

  const tag = part('tag', root);
  tag.innerHTML = `<svg width="44" height="44" viewBox="-22 -22 44 44" aria-hidden="true"><circle class="bed" r="${RING}"/><circle class="time" r="${RING}" stroke-dasharray="${RING_LONG.toFixed(2)}"/></svg><div class="points"><svg width="1" height="1" aria-hidden="true"><path d="M27 0L18 5.5L18 -5.5Z"/></svg></div>`;
  const [ring, time] = [tag.querySelector('svg')!, tag.querySelector<SVGElement>('.time')!];
  const points = tag.querySelector<HTMLElement>('.points')!;
  part('two', tag, t('coop.tag'));

  const theirs = part('theirs', root); // the companion's lock, beside the investigator's
  theirs.innerHTML = `<svg width="24" height="24" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 -8L8 0L0 8L-8 0Z" stroke="rgba(4,3,6,.8)" stroke-width="4.2"/><path d="M0 -8L8 0L0 8L-8 0Z" stroke="${ALLY}" stroke-width="1.8"/></svg>`;
  document.body.append(root);

  const isTheirs = (id: number): boolean => id === g.coop?.seat.id;
  g.events.on('Refused', (e) => {
    if (!isTheirs(e.entity)) return;
    if (e.want === 'stamina') body.outOfBreath(performance.now());
    else if (e.want === 'reagent') belt.syringe.refuse(t('hud.noneLeft'));
  });
  g.events.on('DryFire', (e) => isTheirs(e.entity) && belt.cylinder.refuse(t('hud.noneLeft')));
  g.events.on('Hit', (e) => {
    if (!isTheirs(e.target) || e.damage <= 0 || e.lingering) return;
    body.struck(-1, (e.damage / (g.ecs.c.health.get(e.target)?.max || 1)) * 3, performance.now());
    instrument.knocked(-1, 0);
  });
  let unmade = false; // from the investigator's death until they rise
  for (const event of ['Died', 'Fell'] as const) g.events.on(event, (e) => void (e.entity === hostId(g) && (unmade = true)));
  g.events.on('Respawned', () => void (unmade = false));

  return {
    update(camera, hidden) {
      const c = g.coop;
      setStyle(root, 'display', c && !hidden ? 'block' : 'none');
      if (!c || hidden) return;
      const open = menuOpen();
      setStyle(root, 'opacity', open || unmade ? '0' : '1');
      const now = performance.now();
      const { seat } = c;
      const [h, s] = [g.ecs.c.health.get(seat.id), g.ecs.c.stamina.get(seat.id)];
      const [down, away] = [c.downed > 0, c.away > 0];

      // their instruments
      const raised = Math.min(1, c.reviving / (COOP.revive * SIM.hz));
      const left = Math.min(1, c.downed / (COOP.bleed * SIM.hz));
      const flesh = body.update(
        {
          hp: away ? 0 : h?.hp ?? 0,
          most: h?.max ?? 1,
          breath: s?.value ?? 0,
          breathMost: s?.max ?? 1,
          winded: !!seat.winded,
          again: Math.min(s?.max ?? 1, STAMINA.sprintResume),
          dose: seat.reagent > 0 && !down ? REAGENT.heal : 0,
          mends: seat.mended / (REAGENT.mend * SIM.hz),
          heart: { beats: 0, need: 0 },
          bleeds: false,
          quiet: false,
          room: layerSize().w - LINES.clear,
        },
        now,
      );
      const mind: MindFrame = { full: away ? 0 : down ? (raised > 0 ? raised : left) : 1, ghost: 0, colour: down ? (raised > 0 ? RISES : FALLS) : STANDS, unrest: down && raised === 0 && !reducedMotion() ? 1 : 0, cracks: down || away ? 1 : 0, beat: 0, lamp: 0 };
      instrument.draw({ time: reducedMotion() ? 1.3 : now / 1000, eye: null, mind, blood: flesh.blood, breath: flesh.breath }, now, flesh.lively || down);
      setStyle(box, 'width', `${Math.round((INSTRUMENT.blood.from + flesh.blood.length + 5) * SIZE)}px`);
      setStyle(box, 'opacity', away ? '0.6' : '1');
      const word = away ? t('coop.away', { n: Math.ceil(c.away / SIM.hz) }) : down ? t('coop.bleeding', { n: Math.ceil(c.downed / SIM.hz) }) : c.seat.held ? t('hold.break') : c.aboard ? t('coop.aboard') : '';
      setText(state, word);
      flag(state, 'calm', !!c.aboard);
      setText(arm, word ? '' : story(WEAPONS[seat.weapon].name));
      ails.show(g, away || down ? null : seat.id);
      belt.syringe.many(seat.reagent);
      belt.syringe.left(seat.reagent / (seat.reagentMax || 1));
      belt.cylinder.rounds(seat.ammo, false);
      belt.cylinder.many(seat.rounds);
      belt.update(now);

      // on the world: the foe they have locked on to, and they themselves
      const { w, h: high } = layerSize();
      const aim = c.lock.target === null || open ? null : aimPoint(g, c.lock.target);
      const on = aim && onPicture({ x: aim.x, y: aim.y + 0.35, z: aim.z }, camera);
      setStyle(theirs, 'display', on?.ahead ? 'block' : 'none');
      if (on?.ahead) setStyle(theirs, 'transform', `translate(${(on.x * w).toFixed(1)}px,${(on.y * high).toFixed(1)}px)`);

      const tr = g.ecs.c.transform.get(seat.id);
      if (!tr || away || c.aboard || open) return setStyle(tag, 'display', 'none');
      const spot = onPicture({ x: tr.pos.x, y: tr.pos.y + (down ? 0.9 : PLAYER.height + 0.45), z: tr.pos.z }, camera);
      let [x, y] = spot.ahead ? [spot.x * w, spot.y * high] : [w - spot.x * w, high - EDGE]; // behind the lens: the far edge, low
      const off = !spot.ahead || x < EDGE || x > w - EDGE || y < EDGE || y > high - EDGE;
      if (off) {
        const a = Math.atan2(y - high / 2, x - w / 2);
        const reach = Math.min((w / 2 - EDGE) / Math.max(1e-3, Math.abs(Math.cos(a))), (high / 2 - EDGE) / Math.max(1e-3, Math.abs(Math.sin(a))));
        [x, y] = [w / 2 + Math.cos(a) * reach, high / 2 + Math.sin(a) * reach];
        setStyle(points, 'transform', `rotate(${a.toFixed(3)}rad)`);
      }
      setStyle(points, 'display', off ? 'block' : 'none');
      flag(tag, 'down', down);
      ring.style.display = down ? 'block' : 'none';
      if (down) {
        time.style.strokeDashoffset = (RING_LONG * (1 - (raised > 0 ? raised : left))).toFixed(2);
        flag(time, 'raised', raised > 0);
      }
      setStyle(tag, 'transform', `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`);
      setStyle(tag, 'display', 'block');
    },
  };
}
