/**
 * The vitals, top left (docs/HUD.md; 2026-12-29): one instrument (ui/instrument.ts), with the eye of the mind in its dial (ui/mindHud.ts) and the body's two vessels let into its case (ui/bodyVessels.ts), and
 * under it the belt of what is carried (ui/belt.ts), for the investigator. It was three bars alike under a small eye and five rows of words; the author's corner is kept (round 52).
 *
 * What cannot be done is answered here (2026-12-23): a press for breath there is not starts the breath's vessel, one for a dose, a draught, a flask or a shot that is not there starts the thing itself,
 * which says so. In the quiet walk (ui/calm.ts) the vessels slide back into the case, and what is carried goes, but for what wants looking after.
 */

import { t } from '../core/i18n';
import { LINES } from '../data/hudTuning';
import { GUN, LAUDANUM, REAGENT, SIM, STAMINA } from '../data/tuning';
import { HEART } from '../render/feel';
import type { Game } from '../systems/components';
import type { GameEvents } from '../systems/gameEvents';
import { laudanumMax } from '../systems/levels';
import { saltColour, saltName } from '../systems/salts';
import { burning } from '../systems/lanternLight';
import { bleeding } from '../systems/sanity';
import { createBelt, type Belt } from './belt';
import { createBodyVessels } from './bodyVessels';
import { callsForReagent, callsForReload } from './hudCalls';
import { el } from './hudKit';
import { createInstrument } from './instrument';
import { callsForLaudanum, createMindHud } from './mindHud';
import type { Say } from './notices';
import { layerSize } from './onPicture';
import { shadeGround } from './softShade';

const ASKED_MS = 1700; // a can of oil that is not there, asked for, is seen this long
const HOLDS = { reagent: '#9fe6b0', laudanum: '#f0b47e' }; // the line that runs out under a thing with what it did

export interface Vitals {
  readonly root: HTMLElement;
  readonly belt: Belt;
  /** `calm`: how far the quiet walk has set in; `at`: what holds the eye's look. */
  update(now: number, calm: number, at: { x: number; y: number } | null): void;
  /** What was asked for in vain, or with nothing to show for it. */
  refuse(want: Exclude<GameEvents['Refused']['want'], 'lantern' | 'limb'> | 'shot'): void;
}

export function createVitals(g: Game, parent: HTMLElement, say: Say): Vitals {
  const me = g.player.id;
  const root = el('', '', parent);
  root.className = 'vitals';
  const shade = el(`background:${shadeGround(0.5)}`, '', root);
  shade.className = 'shade';
  const instrument = createInstrument(root, true);
  const body = createBodyVessels();
  const mind = createMindHud(g, root, say);
  const belt = createBelt(root);
  let oilAsked = -Infinity;
  const wants = (): void => void (oilAsked = performance.now());

  /** Where a thing stands from where the investigator looks: right and left, and before (up) and behind (down). */
  const side = (x: number, z: number): { x: number; y: number } => {
    const at = g.ecs.c.transform.get(me)!.pos;
    const [dx, dz, yaw] = [x - at.x, z - at.z, g.camera.yaw];
    const far = Math.hypot(dx, dz) || 1;
    return { x: (-dx * Math.cos(yaw) + dz * Math.sin(yaw)) / far, y: -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) / far };
  };
  g.events.on('Hit', (e) => { // a blow, each one; never a bleed's or a pool's tick
    if (e.target !== me || e.damage <= 0 || e.lingering) return;
    const from = g.ecs.c.transform.get(e.attacker)?.pos;
    const way = from && e.attacker !== me ? side(from.x, from.z) : { x: 0, y: -1 };
    const now = performance.now();
    body.struck(-way.x, (e.damage / (g.ecs.c.health.get(me)?.max || 1)) * 3, now); // (a third of what one can bear throws it as far as it goes)
    instrument.knocked(-way.x, -way.y);
    mind.glance(way.x * 0.9, way.y * 0.7, now);
  });
  g.events.on('SaltChosen', wants); // (a salt chosen with no flask to put it in is still seen)

  const quiet = (on: boolean): void => {
    if ((root.dataset.quiet === '1') !== on) root.dataset.quiet = on ? '1' : '0';
  };

  return {
    root,
    belt,
    refuse(want) {
      if (want === 'stamina') return body.outOfBreath(performance.now());
      if (want === 'reagent') return belt.syringe.refuse(t('hud.noneLeft'));
      if (want === 'laudanum') return belt.flask.refuse(t('hud.noneLeft'));
      if (want === 'shot') return belt.cylinder.refuse(t('hud.noneLeft'));
      wants();
      belt.oil.refuse(t('hud.noneLeft'));
    },
    update(now, calm, at) {
      const p = g.player;
      const c = g.ecs.c;
      const [h, s] = [c.health.get(me)!, c.stamina.get(me)!];
      const swell = HEART.swell > 0.02 ? Math.min(1, HEART.swell * (0.4 + 0.6 * HEART.need)) : 0;
      quiet(calm > 0.12);
      const flesh = body.update(
        {
          hp: h.hp,
          most: h.max,
          breath: s.value,
          breathMost: s.max,
          winded: !!p.winded,
          again: Math.min(s.max, STAMINA.sprintResume),
          dose: p.reagent > 0 ? REAGENT.heal : 0,
          mends: p.mended / (REAGENT.mend * SIM.hz),
          balm: !!burning(g)?.mend && h.hp > 0 && h.hp < h.max,
          heart: HEART,
          bleeds: bleeding(g),
          quiet: calm > 0.12,
          room: layerSize().w - LINES.clear,
        },
        now,
      );
      const seen = mind.update(now, { calm, beat: swell, at });
      instrument.draw({ time: seen.eye.time, eye: seen.eye, mind: seen.mind, blood: flesh.blood, breath: flesh.breath }, now, flesh.lively || seen.lively);

      const { syringe, flask, cylinder, oil } = belt;
      syringe.many(p.reagent, t('hud.reagent'));
      syringe.left(p.reagent / (p.reagentMax || 1));
      syringe.call(callsForReagent(g) ? 'heal' : null);
      syringe.lasts(p.mended / (REAGENT.mend * SIM.hz), HOLDS.reagent);
      syringe.wants(p.reagent === 0);
      flask.many(p.laudanum, t('hud.laudanum'));
      flask.left(p.laudanum / (laudanumMax(g) || 1));
      flask.call(callsForLaudanum(g) ? 'item' : null);
      flask.lasts(p.steady / (LAUDANUM.steady * SIM.hz), HOLDS.laudanum);
      flask.wants(p.laudanum === 0);
      cylinder.rounds(p.ammo, p.silvered); // silver in the cylinder: its heads and what is spare of its kind are silver too (2026-12-27)
      cylinder.many(p.silvered ? p.silver : p.rounds);
      cylinder.other(p.silvered ? p.rounds : p.silver, !p.silvered); // after the kind in the cylinder, the other where any of it is carried: with one spent, the reload takes it
      cylinder.call(callsForReload(g) ? 'reload' : null);
      cylinder.wants(p.ammo < GUN.chamber / 2 && p.rounds + p.silver > 0);
      oil.show(p.oil > 0 || now - oilAsked < ASKED_MS); // once any is carried (round 12), or asked for
      oil.many(p.oil, t('hud.oil'));
      const salt = p.salt; // what goes in the next flask (2026-12-23): the drop takes its colour, and its name and its papers stand under it
      oil.tint(salt ? saltColour(g, salt) : '');
      oil.keep(salt ? `${saltName(g, salt)} ×${p.salts[salt]}` : '', salt ? saltColour(g, salt) : '');
      belt.update(now);
    },
  };
}
