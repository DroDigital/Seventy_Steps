/**
 * What E does in a boss fight (spec §3E), before resting and gates: relight a snuffed lamp within
 * reach, or whatever the boss's signature offers (the Powder of Ibn Ghazi, the incantation…); and,
 * outside one, lay a gift on an altar of a horror's court (systems/discovery.ts).
 * Only a free investigator acts. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { distXZ } from '../core/geom';
import type { InputFrame } from '../core/input';
import { REALITY } from '../data/tuning';
import { startMove } from './actions';
import { engagedFights } from './bossFight';
import { careAction } from './care';
import type { Game } from './components';
import { discoveryAction } from './discovery';
import { finaleAction, keyStops } from './finale';
import { gateAction } from './guide';
import { lampsOf } from './reality';
import { SIGNATURES, type FightAction } from './signatures';
import { riteAction } from './ways';
import { shortcutAction } from './shortcuts';

export function fightAction(g: Game): FightAction | null {
  const c = g.ecs.c;
  const a = c.actor.get(g.player.id)!;
  if (a.move !== null) return null;
  const finale = finaleAction(g); // the key and the tall man, before a fight's own offer
  if (finale) return finale;
  const gate = gateAction(g); // the Gate the Guide has opened
  if (gate) return gate;
  const pp = c.transform.get(g.player.id)!.pos;
  for (const [e, f] of engagedFights(g)) {
    for (const l of lampsOf(g, f)) {
      const lamp = c.prop.get(l)!;
      if (lamp.lit || distXZ(c.transform.get(l)!.pos, pp) > REALITY.lampReach) continue;
      return {
        label: t('act.relight'),
        run() {
          lamp.lit = true;
          startMove(a, 'kindle');
          g.events.emit('LampChanged', { lamp: l, lit: true });
        },
      };
    }
    const act = SIGNATURES[f.id]?.action?.(g, e, f);
    if (act) return act;
  }
  return discoveryAction(g) ?? riteAction(g) ?? shortcutAction(g) ?? careAction(g); // an altar or a rite's light in a horror's court; a shortcut's bar (round 127); a word to somebody in the investigator's care (2026-12-29)
}

/** What the hands can do now, in a fight that has put something else in them (the Alert's wheel): the prompt's line, its buttons as `{act}`. */
export function fightPrompt(g: Game): string | null {
  for (const [e, f] of engagedFights(g)) {
    const own = SIGNATURES[f.id]?.prompt?.(g, e, f);
    if (own) return own;
  }
  return null;
}

/** Runs the fight action E asks for; true when E was spent on one. */
export function fightActionSystem(g: Game, input: InputFrame): boolean {
  keyStops(g);
  if (!input.pressed.interact) return false;
  const act = fightAction(g);
  act?.run();
  return act !== null;
}
