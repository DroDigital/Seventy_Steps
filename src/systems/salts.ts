/**
 * The salts carried (2026-12-23; data/salts.ts): which is to go in the next flask of lamp oil, the paper that goes with it as it is
 * thrown, and what has been learnt of each. A salt is known by its look until a flask with it has burnt; from then on it has its name and
 * what it does, kept among what was told (`salt:<id>`: the save holds it, and the next journey). What the fire does is saltedFire.ts's.
 * Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { SALT_IDS, SALT_KNOWN, SALTS, type SaltId } from '../data/salts';
import { WARES } from '../data/wares';
import type { Game } from './components';

export const noSalts = (): Record<SaltId, number> => ({ copper: 0, verdigris: 0, potash: 0 });

/** Whether they have seen it burn. */
export const knowsSalt = (g: Pick<Game, 'overworld'>, id: SaltId): boolean => !!g.overworld?.told.has(SALT_KNOWN + id);

/** What it is called now, and what is to be said of it: by its look, or, once it has burnt, by its name ({action} tokens name buttons). */
export const saltName = (g: Pick<Game, 'overworld'>, id: SaltId): string => (knowsSalt(g, id) ? t(`salt.${id}`) : story(WARES[id].name));
export const saltNote = (g: Pick<Game, 'overworld'>, id: SaltId): string => (knowsSalt(g, id) ? t(`salt.${id}.note`) : story(WARES[id].note));
/** The colour it is told by: the crystals', then the flame's. */
export const saltColour = (g: Pick<Game, 'overworld'>, id: SaltId): string => SALTS[id][knowsSalt(g, id) ? 'flame' : 'crystal'];

/** The next salt carried is chosen for the flask to come, and after the last of them none, which is plain oil. With none carried the press is refused. */
export function nextSalt(g: Game): void {
  const p = g.player;
  const order: (SaltId | null)[] = [null, ...SALT_IDS.filter((id) => p.salts[id] > 0)];
  if (order.length === 1) return g.events.emit('Refused', { entity: p.id, want: 'salt' });
  p.salt = order[(order.indexOf(p.salt) + 1) % order.length];
  g.events.emit('SaltChosen', { salt: p.salt });
}

/** A flask is taken up to be thrown: a paper of the salt chosen goes into it, and with the last of them the choice falls back to plain oil. */
export function saltFlask(g: Game): void {
  const p = g.player;
  p.flask = p.salt !== null && p.salts[p.salt] > 0 ? p.salt : null;
  if (p.flask !== null) p.salts[p.flask]--;
  if (p.salt !== null && p.salts[p.salt] <= 0) p.salt = null;
}

/** A flask with `id` in it has burnt before their eyes: what it is, is known from now on. */
export function learnSalt(g: Game, id: SaltId): void {
  if (!g.overworld || knowsSalt(g, id)) return;
  g.overworld.told.add(SALT_KNOWN + id);
  g.events.emit('Notice', { text: t(`salt.${id}.found`), mark: 'salts' });
}
