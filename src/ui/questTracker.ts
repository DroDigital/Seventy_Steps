/**
 * The quest tracker (asked: "when a quest is active a concise summary of what you have to do should be visible on the right side of the
 * screen in the HUD, stylized and non cluttering"): under the minimap, right-aligned, the quest being followed (the side quest picked in the
 * journal, else the main line: systems/lead.ts) as its name in brass, a rule fading to the left, the one line its open stage
 * asks (ui/questBrief.ts) and the way to it: a pointer turned as the minimap's picture is, and the distance. It stands out for a few
 * seconds when it is new, or its stage has moved on, and rests dimmer after. What has been done is crossed out before the next line is written in
 * (2026-12-30, docs/HUD.md). Where it ends in a horror that asks more than the investigator has,
 * a second, quieter entry under it says what is nearer their strength and the way to that (2026-12-28; systems/guidance.ts `turnTo`): a favour
 * begun, someone behind a lit door, a realm. While no way out of the dream is ready, a small line under the main step says so
 * (2026-12-28; docs/OUTSIDENESS.md 9.5). Under a favour whose thing is in the bag and is of use in the hand there is a smaller line, from the second stage of
 * what the thing in the sky has left, in browner ink and another hand (2027-01-02; 6.3: systems/keepIt.ts). It is not shown in a menu, a fight with a horror, the dying, or
 * when the setting is off (Settings › Play). The lead is read a few times a second; the pointer follows the camera every frame.
 */

import type { XZ } from '../core/geom';
import { story, t as tr } from '../core/i18n';
import { QUESTS, type Goal } from '../data/quests';
import type { Game } from '../systems/components';
import { engagedFights } from '../systems/bossFight';
import { turnTo } from '../systems/guidance';
import { mayKeep } from '../systems/keepIt';
import { currentLead, goalPlace } from '../systems/lead';
import { noWayYet } from '../systems/roads';
import { grave, horrorGrade } from '../systems/threat';
import { worldLayout } from '../world/placements';
import { el, setStyle, setText } from './hudKit';
import { reducedMotion } from './menuFx';
import { distanceWords, goalLine } from './questBrief';
import { threatWords } from './threatWords';

const READ_MS = 250; // how often the lead is asked for again
const NEW_MS = 9000; // how long a quest or a stage that is new stands out
const HERE = 9; // metres from the place within which the pointer gives way to a word
const RESTING = 0.78; // the opacity of a tracker at rest
const CROSSED_MS = 950; // how long a line that is done stands crossed out before the next is written in

/** Whether the way there goes by `at`, a gate or an Elder Sign to travel from, and does not end at it: what is sought is not there, however close they stand. */
export function onlyPassing(at: XZ | null, goal?: Goal): boolean {
  const same = (p: XZ | null): boolean => !!at && !!p && p.x === at.x && p.z === at.z;
  const { gates, signs } = worldLayout();
  return [...gates, ...signs].some(same) && !(goal && same(goalPlace(goal)));
}

export interface QuestTracker {
  /** `room`: how much of the screen's height, from its upper edge and in the interface's own pixels, is free for it: it is not drawn while it would reach past that (ui/lootFeed.ts). */
  update(room?: number): void;
}

/** The angle, radians clockwise from the right of the screen, of a place seen from `from` by a camera turned to `yaw` (as the minimap turns its picture: ui/leadMark.ts `beaconPlace`). 0 points right, −π/2 straight ahead. */
export function pointerAngle(from: XZ, to: XZ, yaw: number): number {
  const [dx, dz] = [from.x - to.x, from.z - to.z]; // (the world is drawn as the investigator sees it: +x lies on the left)
  return Math.atan2(dx * Math.sin(yaw) + dz * Math.cos(yaw), dx * Math.cos(yaw) - dz * Math.sin(yaw));
}

/** `shown`: whether the HUD has the screen for it (no menu, not dying, the setting on). */
/** `yaw`: how far the minimap's picture is turned (ui/minimap.ts `minimapYaw`), so the pointer agrees with it. */
export function createQuestTracker(g: Game, root: HTMLElement, shown: () => boolean, yaw: () => number = () => g.camera.yaw): QuestTracker {
  const part = (cls: string, into: HTMLElement): HTMLDivElement => {
    const e = el('', '', into);
    e.className = cls;
    return e;
  };
  const box = part('track', root);
  const title = part('title', box);
  part('rule', box);
  const goal = part('goal', box);
  const line = document.createElement('span');
  line.className = 'line';
  goal.append(line);
  const main = createWay(box);
  const keep = part('keep', box); // the other thing that could be done with it
  keep.style.display = 'none';
  const after = part('after', box); // that nothing is ready for the end of it yet, and under it where that is written (a narrow picture has no room for either: hudCss.ts)
  const notYet = document.createElement('span');
  const readIt = document.createElement('span');
  after.append(notYet, readIt);
  after.style.display = 'none';
  const other = part('other', box); // what to turn to instead
  other.style.display = 'none';
  const heading = part('heading', other);
  const name = part('name', other);
  const second = createWay(other);
  let [key, since, readAt, at, instead]: [string, number, number, XZ | null, XZ | null] = ['', 0, -Infinity, null, null];
  let on = false;
  let passing = false; // `at` is only where the way goes on
  let [given, ends] = [Infinity, 0]; // the room it was last given, and how far down it reached then
  let next: { words: string; at: number } | null = null; // the line to be written in once the one before it has been crossed out
  const flag = (e: HTMLElement, of: string, is: boolean): void => {
    if ((e.dataset[of] === '1') !== is) e.dataset[of] = is ? '1' : '0';
  };
  const write = (words: string, now: number): void => {
    const follows = next !== null;
    [next, since] = [null, now];
    flag(goal, 'done', false);
    setText(line, words);
    if (!follows || reducedMotion()) return;
    line.style.transition = 'none'; // (it is another line: it is not the crossed one come back)
    goal.animate?.([{ clipPath: 'inset(-4px 0 -4px 100%)', opacity: 0.2 }, { clipPath: 'inset(-4px 0 -4px 0)', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.3,.6,.3,1)' });
    requestAnimationFrame(() => (line.style.transition = ''));
  };

  return {
    update(room = Infinity) {
      const now = performance.now();
      if (!g.overworld || !shown() || engagedFights(g).length > 0) on = false;
      else if (now - readAt >= READ_MS) {
        readAt = now;
        const lead = currentLead(g);
        on = !!lead;
        if (lead) {
          const horror = lead.goal.kind === 'slay' ? lead.goal.boss : lead.boss;
          const grade = horror ? horrorGrade(g, horror) : null; // (2026-12-27: what a horror asks, where it is more than they have)
          const words = goalLine(g, lead.goal, lead.quest) + threatWords(grade);
          const keeps = mayKeep(g, lead.quest);
          setStyle(keep, 'display', keeps ? 'block' : 'none');
          if (keeps) setText(keep, tr('hud.track.keepIt'));
          const turn = grave(grade) ? turnTo(g) : null;
          setStyle(other, 'display', turn ? 'block' : 'none');
          if (turn) {
            setText(heading, tr('hud.track.nearer'));
            setText(name, turn.name.charAt(0).toUpperCase() + turn.name.slice(1));
          }
          instead = turn?.at ?? null;
          const unready = !lead.road && !!lead.quest && !!QUESTS[lead.quest]?.main && noWayYet(g); // (2026-12-28: from Carter's first talk on; systems/roads.ts)
          setStyle(after, 'display', unready ? 'block' : 'none');
          if (unready) {
            const [said = '', where = ''] = tr('hud.track.noWay').split(' · ');
            setText(notYet, said);
            setText(readIt, where);
          }
          if (`${lead.title}|${words}` !== key) {
            const moves = key.startsWith(`${lead.title}|`) && box.style.opacity !== '0' && line.textContent !== '';
            [key, since] = [`${lead.title}|${words}`, now]; // a first sight stands out, and so does a stage that moves on
            setText(title, story(lead.title));
            if (moves && !reducedMotion()) {
              flag(goal, 'done', true);
              next = { words, at: now + CROSSED_MS };
            } else {
              next = null;
              write(words, now);
            }
          }
          at = lead.at;
          passing = onlyPassing(at, lead.goal);
        }
      }
      if (next && now >= next.at) write(next.words, now);
      const fresh = now - since < NEW_MS;
      if (room !== given || (room < Infinity && readAt === now)) [given, ends] = [room, room < Infinity ? box.offsetTop + box.offsetHeight : 0];
      const aside = ends > room; // (what was just picked up stands for four seconds: in a low window or with a large interface the two would be written over one another, and it goes first)
      setStyle(box, 'transition', aside ? 'opacity .15s' : '');
      setStyle(box, 'opacity', on && !aside ? (fresh ? '1' : String(RESTING)) : '0');
      if (!on) return;
      flag(box, 'new', fresh);
      const p = g.ecs.c.transform.get(g.player.id)!.pos;
      main(p, at, yaw(), passing);
      second(p, instead, yaw(), onlyPassing(instead));
    },
  };
}

/** The way to a place, in a line of its own: a pointer turned as the minimap's picture is, and the distance; or, come to it, a word (not where the way only goes on from there: `passing`). */
function createWay(box: HTMLElement): (from: XZ, to: XZ | null, yaw: number, passing?: boolean) => void {
  const where = el('', '', box);
  where.className = 'way';
  where.innerHTML = '<svg width="13" height="13" viewBox="-6.5 -6.5 13 13" aria-hidden="true"><path d="M6.4 0L-5.2 5.2L-2.6 0L-5.2 -5.2Z"/></svg>';
  const arrow = where.querySelector('svg')!;
  const away = el('', '', where);
  let turned = '';
  return (from, to, yaw, passing = false) => {
    const far = to ? Math.hypot(from.x - to.x, from.z - to.z) : 0;
    const come = far <= HERE && !passing;
    setStyle(where, 'display', to ? 'flex' : 'none');
    const turn = to && !come ? `rotate(${pointerAngle(from, to, yaw).toFixed(2)}rad)` : '';
    if (turn !== turned) {
      turned = turn;
      arrow.style.display = turn ? 'block' : 'none';
      arrow.style.transform = turn;
    }
    setText(away, to ? (come ? tr('hud.track.here') : distanceWords(far)) : '');
  };
}
