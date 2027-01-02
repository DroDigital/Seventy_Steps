/**
 * West's Reagent, the investigator's healing: a luminous solution in a syringe. Its move's `item`
 * frame spends a dose and closes wounds (a share of full health) and holds them closed for REAGENT.mend seconds, in
 * which lingering hurts (pools, the void) do no harm; the doses refill on resting and on rising again, and
 * Silver Vials found in the world let it hold more. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { MEASURE, REAGENT, SIM } from '../data/tuning';
import { moveDef } from './actions';
import { doseHelps } from './bothRoads';
import { caseHolds } from './coatDose';
import type { Game } from './components';
import { doseShare } from './measure';

export function reagentSystem(g: Game): void {
  const id = g.player.id;
  if (g.player.mended > 0) g.player.mended--;
  const a = g.ecs.c.actor.get(id)!;
  const def = moveDef(a);
  if (a.frozen || def?.use !== 'reagent' || a.frame !== def.item || g.player.reagent <= 0) return;
  g.player.reagent--; // spent as it takes: a dose cut short by a blow before its item frame is kept
  const h = g.ecs.c.health.get(id)!;
  const share = doseShare(g);
  const amount = Math.min(h.max - h.hp, Math.round(h.max * REAGENT.heal * share * doseHelps(g, h.hp, h.max)));
  h.hp += amount;
  g.player.mended = Math.round(REAGENT.mend * SIM.hz); // and holds: lingering hurts do no harm for a while (combat.ts)
  g.events.emit('Healed', { entity: id, amount });
  if (share === MEASURE.dose) g.events.emit('Notice', { text: t('n.doseWanes'), mark: 'reagent' }); // the first that heals less says so
}

/** Rising again refills the Reagent (resting does too: checkpoints.ts). */
export function registerReagent(g: Game): void {
  g.events.on('Respawned', ({ entity }) => {
    if (entity === g.player.id) g.player.reagent = caseHolds(g);
  });
}

/** A Silver Vial: one more dose held, and filled. Past the most, it is sold to the next who will have it: Echoes (round 68). */
export function addVial(g: Game): boolean {
  if (g.player.reagentMax >= REAGENT.maxDoses) {
    g.player.echoes += REAGENT.surplus;
    g.events.emit('Echoes', { change: 'earned', amount: REAGENT.surplus, total: g.player.echoes });
    return false;
  }
  g.player.reagentMax++;
  g.player.reagent = Math.max(g.player.reagent, Math.min(caseHolds(g), g.player.reagent + 1));
  return true;
}
