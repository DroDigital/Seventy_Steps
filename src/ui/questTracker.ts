/**
 * The quest tracker (asked: "when a quest is active a concise summary of what you have to do should be visible on the right side of the
 * screen in the HUD, stylized and non cluttering"): under the minimap, right-aligned, the quest being followed (the side quest picked in the
 * journal, else the main line: systems/lead.ts) as its name in small gold capitals, a rule fading to the left, the one line its open stage
 * asks (ui/questBrief.ts) and the way to it: a pointer turned as the minimap's picture is, and the distance. It stands out for a few
 * seconds when it is new, or its stage has moved on, and rests dimmer after. Where it ends in a horror that asks more than the investigator has,
 * a second, quieter entry under it says what is nearer their strength and the way to that (2026-12-28; systems/guidance.ts `turnTo`): a favour
 * begun, someone behind a lit door, a realm. It is not shown in a menu, a fight with a horror, the dying, or
 * when the setting is off (Settings › Play). The lead is read a few times a second; the pointer follows the camera every frame.
 */

import type { XZ } from '../core/geom';
import { story, t as tr } from '../core/i18n';
import type { Goal } from '../data/quests';
import type { Game } from '../systems/components';
import { engagedFights } from '../systems/bossFight';
import { turnTo } from '../systems/guidance';
import { currentLead, goalPlace } from '../systems/lead';
import { grave, horrorGrade } from '../systems/threat';
import { worldLayout } from '../world/placements';
import { BONE, el, GOLD, PAPER, setStyle, setText } from './hudKit';
import { distanceWords, goalLine } from './questBrief';
import { GOOD } from './menuParts';
import { threatWords } from './threatWords';

const READ_MS = 250; // how often the lead is asked for again
const NEW_MS = 9000; // how long a quest or a stage that is new stands out
const HERE = 9; // metres from the place within which the pointer gives way to a word
const RESTING = 0.78; // the opacity of a tracker at rest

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
  const box = el('position:absolute;right:18px;top:198px;width:236px;box-sizing:border-box;text-align:right;opacity:0;transition:opacity .7s', '', root);
  const title = el(`font-size:11px;letter-spacing:2.2px;color:${GOLD};text-transform:uppercase;transition:color 1.2s;-webkit-text-stroke:.18px currentColor`, '', box);
  const ruleWrap = el('display:flex;align-items:center;justify-content:flex-end;gap:5px;margin:4px 0 5px', '', box);
  const rule = el(`flex:1;height:1px;transform-origin:right;transition:transform 1.2s;background:linear-gradient(270deg,${GOLD}ee,${GOLD}00)`, '', ruleWrap);
  el(`width:4px;height:4px;flex:none;transform:rotate(45deg);background:${GOLD}38;border:1px solid ${GOLD}cc`, '', ruleWrap);
  const line = el(`font-size:13.5px;line-height:1.4;letter-spacing:.25px;color:${PAPER}`, '', box);
  const main = createWay(box, GOLD);
  const other = el('margin-top:10px;display:none', '', box); // what to turn to instead
  const heading = el(`font-size:9.5px;letter-spacing:1.7px;color:${GOOD};text-transform:uppercase;opacity:.9`, '', other);
  const name = el(`margin-top:2px;font-size:12.5px;line-height:1.35;letter-spacing:.25px;color:${BONE}`, '', other);
  const second = createWay(other, GOOD);
  let [key, since, readAt, at, instead]: [string, number, number, XZ | null, XZ | null] = ['', 0, -Infinity, null, null];
  let on = false;
  let passing = false; // `at` is only where the way goes on
  let [given, ends] = [Infinity, 0]; // the room it was last given, and how far down it reached then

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
          const turn = grave(grade) ? turnTo(g) : null;
          setStyle(other, 'display', turn ? 'block' : 'none');
          if (turn) {
            setText(heading, tr('hud.track.nearer'));
            setText(name, turn.name.charAt(0).toUpperCase() + turn.name.slice(1));
          }
          instead = turn?.at ?? null;
          if (`${lead.title}|${words}` !== key) {
            [key, since] = [`${lead.title}|${words}`, now]; // a first sight stands out, and so does a stage that moves on
            setText(title, story(lead.title));
            setText(line, words);
          }
          at = lead.at;
          passing = onlyPassing(at, lead.goal);
        }
      }
      const fresh = now - since < NEW_MS;
      if (room !== given || (room < Infinity && readAt === now)) [given, ends] = [room, room < Infinity ? box.offsetTop + box.offsetHeight : 0];
      const aside = ends > room; // (what was just picked up stands for four seconds: in a low window or with a large interface the two would be written over one another, and it goes first)
      setStyle(box, 'transition', aside ? 'opacity .15s' : 'opacity .7s');
      setStyle(box, 'opacity', on && !aside ? (fresh ? '1' : String(RESTING)) : '0');
      if (!on) return;
      title.style.color = fresh ? PAPER : GOLD;
      rule.style.transform = `scaleX(${fresh ? 1 : 0.55})`;
      const p = g.ecs.c.transform.get(g.player.id)!.pos;
      main(p, at, yaw(), passing);
      second(p, instead, yaw(), onlyPassing(instead));
    },
  };
}

/** The way to a place, in a line of its own: a pointer turned as the minimap's picture is, and the distance; or, come to it, a word (not where the way only goes on from there: `passing`). */
function createWay(box: HTMLElement, colour: string): (from: XZ, to: XZ | null, yaw: number, passing?: boolean) => void {
  const where = el(`display:flex;justify-content:flex-end;align-items:center;gap:6px;margin-top:4px;font-size:11.5px;letter-spacing:.5px;color:${BONE};opacity:.86`, '', box);
  const arrow = el(`width:8px;height:9px;background:${colour};clip-path:polygon(100% 50%,0 0,22% 50%,0 100%)`, '', where);
  const away = el('', '', where);
  return (from, to, yaw, passing = false) => {
    const far = to ? Math.hypot(from.x - to.x, from.z - to.z) : 0;
    const come = far <= HERE && !passing;
    setStyle(where, 'display', to ? 'flex' : 'none');
    setStyle(arrow, 'display', to && !come ? 'block' : 'none');
    if (to && !come) arrow.style.transform = `rotate(${pointerAngle(from, to, yaw).toFixed(3)}rad)`;
    setText(away, to ? (come ? tr('hud.track.here') : distanceWords(far)) : '');
  };
}
