/**
 * The Court's two endings, done in the world (round 98): the silver key seals the Gate, and E on the
 * tall man attends him. The sign's rest is untouched (the key's reach stops short of the rise).
 *
 * 2026-12-29 (docs/OUTSIDENESS.md 9.2, 9.5): the key ends nothing by itself any more. While its road wants something, E tries it: it turns as
 * far as it will go, and one line says why it goes no farther. With the road whole, E holds a hand out to it, and what ends the dream is an
 * answer, held (data/asks/silver_key.ts; answers.ts). Pure.
 */

import { t } from '../core/i18n';
import { yawOf, type V3 } from '../core/geom';
import { KEY } from '../data/asks/silver_key';
import { courtPlaces, KEY_REACH, KEY_TRIAL, MAN_REACH } from '../data/finale';
import { KEY_TRIED } from '../data/outsideKeys';
import { worldLayout } from '../world/placements';
import type { Game } from './components';
import { COURT_SIGN, courtOpen, endGame, ended } from './endings';
import { needs, type Need } from './roads';
import type { FightAction } from './signatures';

/** When the key was last tried, by the game's own frames. */
const tried = new WeakMap<Game, number>();
/** The frame of the last trying of the key, if it was tried: for whoever draws it turn (render/finaleLook.ts). */
export const keyTriedAt = (g: Game): number | undefined => tried.get(g);

/** The one line that says why it does not turn: what stands first of what is wanting. */
const reason = (need: Need): string => t(need.kind === 'hand' ? 'court.hand' : need.kind === 'words' ? 'court.words' : 'court.voices');

/** The key turns a little way, and no farther. From then on the journal has it (roadWords.ts). */
function tryKey(g: Game, need: Need, at: V3): void {
  tried.set(g, g.frame);
  g.overworld!.told.add(KEY_TRIED);
  g.events.emit('KeyTried', { at });
  g.events.emit('Notice', { text: reason(need), must: true });
}

/** A hand is held out to it: what can be said stands on the screen as in any talk, and nobody speaks (ui/dialogue.ts). It is no person: nobody has been met by it, and no camera turns to it. */
const reachForKey = (g: Game): void => g.events.emit('Talked', { npc: KEY.id, name: KEY.name, title: '', lines: [] });

const court = () => worldLayout().signs.find((s) => s.id === COURT_SIGN);

/** What E does at the key or beside the tall man, once Azathoth slumbers and the dream has not ended. */
export function finaleAction(g: Game): FightAction | null {
  if (!courtOpen(g) || ended(g)) return null;
  const sign = court();
  const me = g.ecs.c.transform.get(g.player.id);
  if (!sign || !me) return null;
  const at = courtPlaces(sign);
  const near = (p: { x: number; z: number }, reach: number): boolean => Math.hypot(me.pos.x - p.x, me.pos.z - p.z) <= reach;
  if (near(at.key, KEY_REACH)) {
    const why = needs(g, 'seal')[0];
    if (g.frame - (keyTriedAt(g) ?? -Infinity) < KEY_TRIAL.over * 60) return null; // (it is turning yet)
    return {
      label: t(why ? 'act.keyTry' : 'act.key'),
      run() {
        me.yaw = me.prevYaw = yawOf(sign.x - me.pos.x, sign.z - me.pos.z);
        if (why) tryKey(g, why, { x: at.key.x, y: at.key.y, z: at.key.z });
        else reachForKey(g);
      },
    };
  }
  if (near(at.man, MAN_REACH)) {
    return {
      label: t('act.man'),
      run() {
        me.yaw = me.prevYaw = yawOf(at.man.x - me.pos.x, at.man.z - me.pos.z);
        endGame(g, 'herald');
      },
    };
  }
  return null;
}
