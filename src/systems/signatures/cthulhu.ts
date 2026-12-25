/**
 * Cthulhu (spec §3E): weapons can kill it normally. When the Alert comes (its last phase's arena change), E at her side offers another way: her
 * wheel (signatures/alert.ts). Her bows driven into it with way enough, it bursts; then it reforms, and R'lyeh sinks, taking Cthulhu down with it
 * (its death throes are the sinking), while she ploughs on through what it was. Pure: no Three.js.
 */

import type { Entity } from '../../core/ecs';
import { t } from '../../core/i18n';
import { ALERT } from '../../data/alertTuning';
import { CTHULHU } from '../../data/tuning';
import { startMove } from '../actions';
import type { Fight, Game } from '../components';
import type { Signature } from '../signatures';
import { alertOf, boardAlert, canBoard, setDown, shipOf, stepAlert } from './alert';

/** Her bows are in him. */
function burst(g: Game, e: Entity, f: Fight): void {
  const c = g.ecs.c;
  f.sig.burst = CTHULHU.burst;
  c.health.get(e)!.hp = 1;
  f.stoopUntil = 0;
  startMove(c.actor.get(e)!, 'burst');
  g.events.emit('Rammed', { entity: e });
  g.events.emit('Title', { text: t('sig.bursts') });
}

/** It reforms, and R'lyeh sinks. */
function sink(g: Game, e: Entity): void {
  const c = g.ecs.c;
  const h = c.health.get(e)!;
  [h.floor, h.hp] = [undefined, 0];
  startMove(c.actor.get(e)!, 'death');
  g.events.emit('Died', { entity: e, killer: g.player.id, at: { ...c.transform.get(e)!.pos } });
  g.events.emit('Title', { text: t('sig.reforms') });
}

/** A fight ended or reset while sailing releases the investigator before the ship disappears. */
function leaveHelm(g: Game, e: Entity, f: Fight): void {
  if (f.sig.sailing) setDown(g, f, g.ecs.c.transform.get(e)?.pos ?? f.arena);
  f.sig.sailing = 0;
}

/** What she tells the one at her wheel: her engine, and how much of her hull is left. */
function telegraph(g: Game, f: Fight): string {
  const b = alertOf(g, f)!.boat;
  const engine = t(b.engine === 'ahead' ? 'sig.ahead' : b.engine === 'astern' ? 'sig.astern' : 'sig.stopped');
  return t('sig.helm', { engine, hull: b.hull, whole: ALERT.hull });
}

export const CTHULHU_SIGNATURE: Signature = {
  engage(g, e) { // what the ram does to it is a move of its own, which its model's clip of that name plays: it bursts and draws together again
    const a = g.ecs.c.actor.get(e)!;
    a.moves = { ...a.moves, burst: { frames: CTHULHU.burst, hold: true } };
  },
  step(g, e, f) {
    const h = g.ecs.c.health.get(e)!;
    if (f.sig.burst > 0) {
      if (--f.sig.burst === 0) return sink(g, e);
      h.hp = Math.min(h.max, h.hp + h.max / CTHULHU.burst / 3); // reforming
    }
    if (stepAlert(g, e, f)) burst(g, e, f);
  },
  status(g, _e, f) {
    if (f.sig.burst > 0) return t(f.sig.burst > CTHULHU.burst - 70 ? 'sig.rams' : 'sig.reforms');
    if (f.sig.sailing) return telegraph(g, f);
    const boat = alertOf(g, f)?.boat;
    if (boat?.way === 'coming') return t('sig.alertComes');
    if (boat?.way === 'adrift' || boat?.way === 'gone') return t('sig.alertDriven');
    return shipOf(g, f) !== undefined ? t('sig.alertHelm') : t('sig.wound');
  },
  note: (g, _e, f) => (shipOf(g, f) !== undefined && !f.sig.sailing ? t('sig.alertTake') : null),
  prompt: (_g, _e, f) => (f.sig.sailing && !f.sig.burst ? t('sig.helmKeys') : null),
  action(g, _e, f) {
    if (f.sig.sailing || f.sig.burst || !canBoard(g, f)) return null;
    return {
      label: t('act.helm'),
      run() {
        f.sig.sailing = 1;
        boardAlert(g, f);
      },
    };
  },
  reset: leaveHelm,
  end: leaveHelm,
};
