/**
 * The Court's two endings, done in the world (round 98): the silver key seals the Gate, and E on the
 * tall man attends him. The sign's rest is untouched (the key's reach stops short of the rise).
 *
 * 2026-12-29 (docs/OUTSIDENESS.md 9.2, 9.5): the key ends nothing by itself any more. While its road wants something, E tries it: it turns as
 * far as it will go, and one line says why it goes no farther. With the road whole, E holds a hand out to it, and what ends the dream is an
 * answer, held (data/asks/silver_key.ts; answers.ts). Pure.
 *
 * 2027-01-02: nor does the tall man. The author: "the current herald/bad ending should only be accessible once the player surpasses a defined corruption
 * threshold". Until nothing is wanting for his end (roads.ts `needs`, the one rule the sign, the journal and the lead go by as well) he only says so,
 * and is looked at; and whoever has people to name reads him the names first. The talk he is to have here (data/asks/tall_man_court.ts) takes the place of `speakToHim`.
 */

import { t } from '../core/i18n';
import { yawOf, type V3 } from '../core/geom';
import { KEY } from '../data/asks/silver_key';
import { COURT_MAN, TALL_MAN_COURT, WANTING } from '../data/asks/tall_man_court';
import { courtPlaces, KEY_DONE, KEY_REACH, KEY_STOPS, KEY_VIEW, MAN_REACH } from '../data/finale';
import { KEY_TRIED } from '../data/outsideKeys';
import { STILL_HUMAN } from '../data/tallMan';
import { worldLayout } from '../world/placements';
import type { Game } from './components';
import { COURT_SIGN, courtOpen, endGame, ended } from './endings';
import { signed } from './outsideness';
import { needs, type Need } from './roads';
import type { FightAction } from './signatures';
import { readNames } from './steps';

/** When the key was last tried, by the game's own frames. */
const tried = new WeakMap<Game, number>();
/** The frame of the last trying of the key, if it was tried: for whoever draws it turn (render/finaleLook.ts). */
export const keyTriedAt = (g: Game): number | undefined => tried.get(g);

/** Whether a hand is held out to it now, and whether the player's own has turned the camera since it was tried or reached for. */
const seen = new WeakMap<Game, { reaching: boolean; from: number; let: boolean; him?: true }>();

/**
 * Where the camera looks while the key is tried or reached for, and while the tall man is spoken to: beside it, or him, so that they are seen past the
 * investigator's shoulder (game.ts, as for whoever talks). Null: it is the player's, as ever. It goes by itself, and only until a hand is on it.
 */
export function keyFocus(g: Game, pivot: V3): V3 | null {
  const view = seen.get(g);
  if (!view) return null;
  if (g.camera.still === 0 && g.frame > view.from + 1) view.let = true;
  const on = view.reaching ? g.sheltered && !ended(g) : g.frame - view.from < (KEY_DONE + KEY_VIEW.after) * 60;
  const sign = on && !view.let ? court() : undefined;
  if (!sign) {
    seen.delete(g);
    return null;
  }
  const { key, man } = courtPlaces(sign);
  const at = view.him ? { x: man.x, y: man.y + KEY_VIEW.face, z: man.z } : key;
  const yaw = yawOf(at.x - pivot.x, at.z - pivot.z) + KEY_VIEW.turn;
  const far = Math.max(1, Math.hypot(at.x - pivot.x, at.z - pivot.z));
  return { x: pivot.x + Math.sin(yaw) * far, y: at.y, z: pivot.z + Math.cos(yaw) * far };
}

/** The one line that says why it does not turn: what stands first of what is wanting. */
const reason = (need: Need): string => t(need.kind === 'hand' ? 'court.hand' : need.kind === 'words' ? 'court.words' : 'court.voices');

/** What is to be said of the last trying, and the frame on which the key is stopped. */
const owed = new WeakMap<Game, { at: number; line: string }>();

/** Says why it goes no farther as it is seen to go no farther, and not before. Once a step (fightActions.ts). */
export function keyStops(g: Game): void {
  const word = owed.get(g);
  if (!word || g.frame < word.at) return;
  owed.delete(g);
  if (!ended(g)) g.events.emit('Notice', { text: word.line, must: true });
}

/** The key turns a little way, and no farther. From then on the journal has it (roadWords.ts). */
function tryKey(g: Game, need: Need, at: V3): void {
  tried.set(g, g.frame);
  seen.set(g, { reaching: false, from: g.frame, let: false });
  g.overworld!.told.add(KEY_TRIED);
  g.events.emit('KeyTried', { at });
  owed.set(g, { at: g.frame + Math.round(KEY_STOPS * 60), line: reason(need) });
}

/** A hand is held out to it: what can be said stands on the screen as in any talk, and nobody speaks (ui/dialogue.ts). It is no person: nobody has been met by it. */
function reachForKey(g: Game): void {
  seen.set(g, { reaching: true, from: g.frame, let: false });
  g.events.emit('Talked', { npc: KEY.id, name: KEY.name, title: '', lines: [] });
}

/** Whom he has asked for the names, this time at the throne: the next E reads them, and not the first. */
const askedNames = new WeakMap<Game, true>();

/** What he asks at the throne, by the question's id. */
const asks = (id: string): readonly string[] => TALL_MAN_COURT.questions.find((q) => q.id === id)?.asks ?? [];

const says = (g: Game, lines: readonly string[]): void => g.events.emit('Talked', { npc: COURT_MAN.id, name: COURT_MAN.name, title: '', voice: COURT_MAN.voice, lines: [...lines] });

/** What of it is wanting, as it is seen. */
function wantingLine(g: Game, need: Need): string {
  if (need.kind !== 'step') return WANTING.sky;
  if (need.n === 1) return WANTING.oath;
  if (need.n === 2) return WANTING.name;
  return signed(g, 3) ? WANTING.page : WANTING.throne;
}

/** He is spoken to while something is wanting: he says that there is, or asks for the names, or hears them. None of it ends anything. */
function speakToHim(g: Game, need: Need): void {
  seen.set(g, { reaching: true, from: g.frame, let: false, him: true });
  if (need.kind !== 'names') return says(g, [STILL_HUMAN, wantingLine(g, need)]);
  if (!askedNames.has(g)) {
    askedNames.set(g, true);
    return says(g, asks('list'));
  }
  askedNames.delete(g);
  if (readNames(g)) says(g, asks('throne'));
}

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
    const turning = g.frame - (keyTriedAt(g) ?? -Infinity) < KEY_DONE * 60;
    return {
      label: t(why ? 'act.keyTry' : 'act.key'),
      run() {
        if (turning) return; // (the line stands while it turns, and E does nothing: with none there, the sign behind it would be offered for a rest, for a second and a half)
        me.yaw = me.prevYaw = yawOf(sign.x - me.pos.x, sign.z - me.pos.z);
        if (why) tryKey(g, why, { x: at.key.x, y: at.key.y, z: at.key.z });
        else reachForKey(g);
      },
    };
  }
  if (near(at.man, MAN_REACH)) {
    const want = needs(g, 'herald')[0];
    return {
      label: t(!want ? 'act.man' : want.kind === 'names' && askedNames.has(g) ? 'act.names' : 'act.manSpeak'),
      run() {
        me.yaw = me.prevYaw = yawOf(at.man.x - me.pos.x, at.man.z - me.pos.z);
        if (want) speakToHim(g, want);
        else endGame(g, 'herald');
      },
    };
  }
  return null;
}
