/**
 * What has been put by for him (docs/OUTSIDENESS.md 8.3, IV): once in every land, at the first Elder Sign he rests at there, something in brown paper is leaning against the stone as he gets
 * up, with a card. It is what he is shortest of: a flask of lamp oil, six rounds, or a dose of the Reagent over the count, for that life. It is in his hand a moment after he is on his feet.
 * Where it leans: parcel.ts; how it looks: render/company/parcel.ts. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { PUT_BY, putByKey } from '../data/roadsFelt';
import { SIM } from '../data/tuning';
import { realmAt } from '../world/worldMap';
import { signPlace } from './checkpoints';
import type { Game } from './components';
import { roundsRoom } from './gun';
import { oilCarry } from './keepsakes';
import { leaveParcel, parcelNow, takeParcel } from './parcel';
import { hostId } from './seats';
import { favour } from './standing';

export type PutBy = 'oil' | 'rounds' | 'dose';
const wants = new WeakMap<Game, { land: string; what: PutBy; up: number }>();

/** What he is shortest of: of oil and rounds he may have none left; else, or if there is no room for them, a dose. */
export function shortestOf(g: Game): PutBy {
  const p = g.player;
  const oil = p.oil / Math.max(1, oilCarry(g));
  const room = roundsRoom(g);
  const rounds = (p.rounds + (p.silvered ? 0 : p.ammo)) / Math.max(1, p.rounds + (p.silvered ? 0 : p.ammo) + room);
  if (room >= PUT_BY.rounds && rounds <= 0.5 && rounds <= oil) return 'rounds';
  return oil <= 0.5 && p.oil < oilCarry(g) ? 'oil' : 'dose';
}

function give(g: Game, what: PutBy): string {
  const p = g.player;
  if (what === 'oil') p.oil++;
  else if (what === 'rounds') p.rounds += PUT_BY.rounds;
  else p.reagent++; // (over the count: the case holds no more the next time it is filled)
  return t(`putby.${what}`);
}

/** Each step: he has got up, and has it in his hand. */
export function putBy(g: Game): void {
  const w = wants.get(g);
  if (!w || g.player.kneeling || g.sheltered || g.cutscene) return;
  if (!parcelNow(g)) return void wants.delete(g);
  if (++w.up < PUT_BY.takes * SIM.hz) return;
  wants.delete(g);
  takeParcel(g);
  g.overworld!.told.add(putByKey(w.land));
  g.events.emit('Notice', { text: `${t('putby.card')} · ${give(g, w.what)}`, must: true, mark: w.what === 'dose' ? 'reagent' : w.what });
  g.events.emit('RoadSound', { what: 'paper', at: null });
}

/** Call once per game, after the step of the morning has been taken on (standing.ts). */
export function registerPutBy(g: Game): void {
  if (!g.overworld) return;
  g.events.on('Rested', ({ sign }) => {
    const s = signPlace(sign);
    const { pos } = g.ecs.c.transform.get(hostId(g))!;
    const land = realmAt(pos.x, pos.z)?.id;
    if (!s || !land || !favour(g, 'putBy') || g.overworld!.told.has(putByKey(land))) return;
    leaveParcel(g, s);
    wants.set(g, { land, what: shortestOf(g), up: 0 });
  });
  for (const gone of ['Travelled', 'Died'] as const) g.events.on(gone, () => {
    if (wants.delete(g)) takeParcel(g); // (it was not taken: it is put by still)
  });
}
