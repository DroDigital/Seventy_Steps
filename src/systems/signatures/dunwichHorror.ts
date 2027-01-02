/**
 * The Dunwich Horror (spec §3E): invisible (its script is `unseen`). Armitage's sprayer holds three
 * doses of the Powder of Ibn Ghazi: E scatters one at the Horror within reach, and it shows itself
 * for a while, to be seen, locked on to and beheld. Weapons can kill it normally; in its last phase
 * the incantation offers another way to destroy it, chanted to its end (E, and not staggered out
 * of it) within earshot.
 */

import { t } from '../../core/i18n';
import { DUNWICH } from '../../data/tuning';
import { startMove } from '../actions';
import type { Fight, Game } from '../components';
import type { Signature } from '../signatures';
import { planGap } from '../../world/storeys';

const lastPhase = (f: Fight): boolean => f.phase === f.script.phases.length - 1;

const near = (g: Game, e: number, range: number): boolean =>
  planGap(g.world, g.ecs.c.transform.get(e)!.pos, g.ecs.c.transform.get(g.player.id)!.pos, g.ecs.c.body.get(e)?.height) <= range + (g.ecs.c.body.get(e)?.radius ?? 0);

/** The incantation's last word: the Horror is undone. */
function destroy(g: Game, e: number): void {
  const c = g.ecs.c;
  const h = c.health.get(e)!;
  [h.floor, h.hp] = [undefined, 0];
  c.unseen.delete(e); // it is seen as it dies
  startMove(c.actor.get(e)!, 'death');
  g.events.emit('Died', { entity: e, killer: g.player.id, at: { ...c.transform.get(e)!.pos } });
}

export const DUNWICH_SIGNATURE: Signature = {
  engage: (_g, _e, f) => void (f.sig.powder = DUNWICH.powder),
  step(g, e, f) {
    const c = g.ecs.c;
    const u = c.unseen.get(e);
    if (u && u.revealed > 0) u.revealed--;
    const a = c.actor.get(g.player.id)!;
    if (lastPhase(f) && a.move === 'chant' && a.frame >= a.moves.chant.frames - 1 && near(g, e, DUNWICH.chantRange)) destroy(g, e);
  },
  status(g, e, f) {
    const a = g.ecs.c.actor.get(g.player.id)!;
    if (a.move === 'chant') return t('sig.chanting', { n: Math.ceil((a.moves.chant.frames - a.frame) / 60) });
    if (lastPhase(f)) return t('sig.incant');
    const shown = Math.ceil((g.ecs.c.unseen.get(e)?.revealed ?? 0) / 60);
    return t(shown > 0 ? 'sig.seenFor' : 'sig.unseen', { n: shown, p: f.sig.powder ?? 0 });
  },
  note: (_g, _e, f, phase) => (phase === f.script.phases.length - 1 ? t('sig.incant') : null),
  reset(g, e) {
    const c = g.ecs.c;
    c.health.get(e)!.floor = undefined;
    if (c.unseen.has(e)) c.unseen.set(e, { revealed: 0 });
  },
  end: (g, e) => void g.ecs.c.unseen.delete(e), // a finishing blow reveals it just as the incantation does
  action(g, e, f) {
    const c = g.ecs.c;
    const player = c.actor.get(g.player.id)!;
    if (lastPhase(f) && near(g, e, DUNWICH.chantRange)) return { label: t('act.chant'), run: () => startMove(player, 'chant') };
    if ((f.sig.powder ?? 0) <= 0 || !near(g, e, DUNWICH.reach)) return null;
    if ((c.unseen.get(e)?.revealed ?? 0) > DUNWICH.redust) return null; // still seen: E would only waste a dose
    return {
      label: t('act.powder', { n: f.sig.powder }),
      run() {
        f.sig.powder--;
        c.unseen.set(e, { revealed: DUNWICH.reveal });
        startMove(player, 'scatter');
        g.events.emit('Revealed', { entity: e, doses: f.sig.powder });
      },
    };
  },
};
