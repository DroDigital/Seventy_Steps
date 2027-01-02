/**
 * 'Umr at-Tawil, the Guide (spec §3E): in the last phase of his fight he yields, and strikes no more. In the world that is the end of the
 * fight, for good, and he can be spoken with (guide.ts: the Gate, the ending, his standing aside). In the arena and for a showcase, where nobody
 * goes on anywhere, it is only said, and he is struck down as he stands.
 */

import { t } from '../../core/i18n';
import type { Fight } from '../components';
import { yielded } from '../guide';
import type { Signature } from '../signatures';

const yields = (f: Fight): boolean => f.phase === f.script.phases.length - 1;

export const UMR_SIGNATURE: Signature = {
  step(g, e, f) {
    if (!yields(f)) return;
    g.ecs.c.brain.get(e)!.cooldown = Infinity; // he strikes no more
    if (g.overworld && !g.ecs.c.combatant.get(e)?.showcase) return yielded(g, e);
    if (f.sig.told) return;
    f.sig.told = 1; // round 70: the offer was only a prompt within eight metres, and a blow in the middle of a fight finished it unseen
    g.events.emit('Notice', { text: t('sig.umrYields'), mark: 'gate' });
  },
  status: (_g, _e, f) => (yields(f) ? t('sig.yields') : null),
};
