/**
 * Cthulhu (spec §3E): weapons can kill it normally. When the Alert comes (its last phase's arena
 * change), E at her side offers another way: take the helm and she drives straight at it, the
 * investigator riding her deck, untouchable. The bows strike and it bursts; then it reforms, and
 * R'lyeh sinks, taking Cthulhu down with it (its death throes are the sinking). Pure: no Three.js.
 */

import type { Entity } from '../../core/ecs';
import { t } from '../../core/i18n';
import { distXZ, yawOf } from '../../core/geom';
import { CTHULHU, SIM } from '../../data/tuning';
import { startMove } from '../actions';
import type { Fight, Game } from '../components';
import type { Signature } from '../signatures';

const shipOf = (g: Game, f: Fight): Entity | undefined => f.props.find((p) => g.ecs.c.prop.get(p)?.kind === 'ship');

/** One step of the voyage: the Alert and her helmsman close on Cthulhu; near enough, the bows strike. */
function sail(g: Game, e: Entity, f: Fight, ship: Entity): void {
  const c = g.ecs.c;
  const st = c.transform.get(ship)!;
  const at = c.transform.get(e)!.pos;
  const d = distXZ(st.pos, at);
  const step = Math.min(CTHULHU.sail / SIM.hz, Math.max(0, d - 1));
  st.prev = { ...st.pos };
  st.yaw = st.prevYaw = yawOf(at.x - st.pos.x, at.z - st.pos.z);
  st.pos = { x: st.pos.x + Math.sin(st.yaw) * step, y: st.pos.y, z: st.pos.z + Math.cos(st.yaw) * step };
  const pt = c.transform.get(g.player.id)!;
  pt.prev = { ...pt.pos };
  pt.pos = { x: st.pos.x, y: st.pos.y + 1, z: st.pos.z };
  pt.yaw = st.yaw;
  if (d - (c.body.get(e)?.radius ?? 0) > CTHULHU.ram) return;
  f.sig.sailing = 0;
  f.sig.burst = CTHULHU.burst;
  c.health.get(e)!.hp = 1;
  f.stoopUntil = 0;
  startMove(c.actor.get(e)!, 'burst');
  c.actor.get(g.player.id)!.move = null; // off the helm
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
function leaveHelm(g: Game, _e: Entity, f: Fight): void {
  const a = g.ecs.c.actor.get(g.player.id)!;
  if (f.sig.sailing && a.move === 'helm') {
    a.move = null;
    a.frame = 0;
  }
  f.sig.sailing = 0;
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
    const ship = shipOf(g, f);
    if (f.sig.sailing && ship !== undefined) sail(g, e, f, ship);
  },
  status(g, _e, f) {
    if (f.sig.burst > 0) return t('sig.reforms');
    if (f.sig.sailing) return t('sig.rams');
    return shipOf(g, f) !== undefined ? t('sig.alertHelm') : t('sig.wound');
  },
  note: (g, _e, f) => (shipOf(g, f) !== undefined && !f.sig.sailing ? t('sig.alertTake') : null),
  action(g, _e, f) {
    const ship = shipOf(g, f);
    if (ship === undefined || f.sig.sailing || f.sig.burst) return null;
    if (distXZ(g.ecs.c.transform.get(ship)!.pos, g.ecs.c.transform.get(g.player.id)!.pos) > CTHULHU.helm) return null;
    return {
      label: t('act.helm'),
      run() {
        f.sig.sailing = 1;
        startMove(g.ecs.c.actor.get(g.player.id)!, 'helm');
      },
    };
  },
  reset: leaveHelm,
  end: leaveHelm,
};
