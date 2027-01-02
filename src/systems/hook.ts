/**
 * The first hour's hook (round 26: nothing in it told a new investigator that the dream held anything too
 * large to fight): a few minutes in, out of doors in the waking world and with nothing hunting them,
 * something vast calls from very far off, the ground answers, and a line says where. It comes once.
 * A second, later, says that it is nearer than it was. Saved (`told`), so it is not heard again. Pure:
 * no Three.js.
 */

import { t } from '../core/i18n';
import type { SampleSetId } from '../data/samples';
import { HOOK, SIM } from '../data/tuning';
import { dungeonRoomAt } from '../world/terrain';
import { engagedFights } from './bossFight';
import type { Game } from './components';

/** The waking realms the omens are heard in (the demo's are the university and Arkham). */
export const WAKING_REALMS: readonly string[] = __DEMO__ ? ['hub', 'arkham'] : ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont'];

export interface Omen {
  id: string;
  after: number; // seconds of play
  words: string;
  sound: SampleSetId;
  shake: number; // metres the ground trembles
  pitch: number;
}

/** What is heard, and when (seconds of play outside a fight), in the order it comes. */
export const OMENS: readonly Omen[] = [
  { id: 'call', after: HOOK.first, words: 'Something vast calls from the south-east, very far off.', sound: 'whale', shake: 0.05, pitch: 0.62 },
  { id: 'nearer', after: HOOK.second, words: 'It calls again, and the ground answers. It is not as far as it was.', sound: 'bellow', shake: 0.09, pitch: 0.55 },
];

/** The next omen to be heard, or undefined. */
export const nextOmen = (g: Game): Omen | undefined => OMENS.find((o) => !g.overworld?.told.has(`omen:${o.id}`));

/** Every step: when the time is come, out of doors and at peace in the waking world, the next of them is heard. */
export function hookSystem(g: Game): void {
  const ow = g.overworld;
  if (!ow || g.frame % 60 !== 0) return;
  if (g.player.cycle > 0 && g.frame / SIM.hz > 20 && !ow.told.has('ng:hint')) { // a second journey: what is changed, said once
    ow.told.add('ng:hint');
    g.events.emit('Notice', { text: t('n.journey', { n: g.player.cycle + 1 }), mark: 'moon' });
  }
  const o = nextOmen(g);
  if (!o || g.frame / SIM.hz < o.after || !WAKING_REALMS.includes(ow.region ?? '')) return;
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  if (engagedFights(g).length || dungeonRoomAt(me.x, me.z) || g.player.listening !== null || (g.ecs.c.health.get(g.player.id)?.hp ?? 0) <= 0) return;
  ow.told.add(`omen:${o.id}`);
  g.events.emit('Foreboding', { words: t(`omen.${o.id as 'call' | 'nearer'}`), sound: o.sound, shake: o.shake, pitch: o.pitch });
}
