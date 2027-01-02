/**
 * What the prompt says (2026-12-29, out of ui/hud.ts): of all that could be done where the investigator stands, the one line that comes first, and how it is drawn. The order, as it has been: a fight that puts something else
 * in the hands; a companion struck down, to be raised; a hand held out to somebody in the investigator's care; a gate or a border neared (they have no key: one walks on, round 60); the mount, for a few seconds; what a fight offers; someone to speak with, a sign to rest at, a fog to pass.
 */

import { deviceInUse } from '../core/device';
import { story, t } from '../core/i18n';
import { CARE } from '../data/care';
import type { Key } from '../data/lang';
import { getRegion } from '../data/regions';
import { handOut, handWords } from '../systems/careTrouble';
import { interactable, type Interactable } from '../systems/checkpoints';
import type { Game } from '../systems/components';
import { canRaise } from '../systems/coopLife';
import { fightAction, fightPrompt } from '../systems/fightActions';
import { fogThreat } from '../systems/fogGates';
import { gateGrade, gateNear } from '../systems/gateWalk';
import { landLine } from '../systems/guidance';
import { mountUnlocked } from '../systems/mounts';
import { signCalls, type SignCall } from '../systems/signCalls';
import { grave, type Grade } from '../systems/threat';
import type { CentreColumn } from './centreColumn';
import { fill, type Act } from './glyphs';
import { BAD, BRASS, GOOD } from './hudCss';
import { el, setStyle, setText } from './hudKit';
import { keyed } from './keyCaps';
import { reducedMotion } from './menuFx';
import { nameWithin } from './nameWithin';
import { shadeGround } from './softShade';

const MOUNT_TIP_MS = 5000; // the summon and ride lines leave; they are not a permanent prompt
const GRADES: Readonly<Record<Grade, string>> = { within: GOOD, hard: BRASS, beyond: BAD };

export interface PromptLine {
  /** The key it is done with. */
  act?: Act;
  /** A line that names its own keys (`{act}`): it is all there is. */
  keys?: string;
  before?: string;
  name?: string;
  after?: string;
  grade?: Grade | null;
  /** A sign with something to spend there. */
  waits?: boolean;
  /** The key has to be held: how far that has gone, 0 to 1. */
  runs?: number;
}

const cap = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** A line about a name, in the parts before and after it. */
function about(key: Key, name: string): Pick<PromptLine, 'before' | 'name' | 'after'> {
  const [before = '', after = ''] = t(key, { name: '\uFFFC' }).split('\uFFFC');
  return { before: before.trim(), name, after: after.trim() };
}

const verbOf = (near: Interactable): Key =>
  near.door ? (near.door === 'strange' ? 'hud.knockAt' : 'hud.callOn') : near.kind === 'npc' ? 'hud.talkTo' : near.kind === 'sign' ? 'hud.restAt' : 'hud.passThrough';

/** What a press does to what stands nearest: a thing with words of its own for it ("Knock back", "Put the letter through the door": 2026-12-28), someone whose name has not been told, or the verb and the name. */
function press(near: Interactable): Pick<PromptLine, 'before' | 'name' | 'after'> {
  const whole = near.greet ?? (near.kind === 'lay' || near.kind === 'visit' ? near.name : undefined);
  if (whole) return { before: cap(story(whole)) };
  if (!near.unnamed) return { before: cap(t(verbOf(near))), name: nameWithin(story(near.name)) };
  const { before, name, after } = about('hud.speakTo', near.name);
  return before ? { before: cap(before), name, after } : { name: cap(name!), after };
}

/** `taught`: the first steps' card has done with the summons, so that this may say it (ui/firstSteps.ts). `told`: whether the notice that is up names this already (ui/notices.ts). */
export function createPrompts(g: Game, taught: () => boolean, told: (what: string) => boolean = () => false): { pick(now: number, seen: boolean): PromptLine | null } {
  let calls = { at: -Infinity, of: new Map<string, SignCall[]>() };
  /** Whether a sign has levels, star-stones or relics waiting to be spent there. */
  const waits = (sign: string): boolean => {
    if (g.frame - calls.at >= 20) calls = { at: g.frame, of: signCalls(g) };
    return !!calls.of.get(sign)?.length;
  };
  let mount = '';
  let mountUntil = 0;
  return {
    pick(now, seen) {
      const hands = fightPrompt(g); // (a fight that has its own keys says them: the Alert's helm)
      if (hands) return { keys: hands };
      if (canRaise(g)) return { keys: t('coop.raise') }; // (the button is spent on them, whatever else stands near: systems/coopLife.ts)
      if (!g.sheltered && handOut(g)) return { act: 'interact', before: handWords(g) ?? '', runs: g.care!.hand / CARE.hand }; // (nor does a sign or a door behind them take it: systems/careTrouble.ts)
      const act = fightAction(g);
      const near = interactable(g);
      const gate = !act && !near ? gateNear(g) : null; // a gate has no key to press: nearing it says where it leads (round 60)
      if (gate) return { ...about('hud.gateLeads', story(gate.leads)), grade: gateGrade(g, gate.id) };
      const land = !act && !near ? landLine(g) : null; // a border has no key either: headed for a realm past their strength, the line says which it is (2026-12-27)
      const ahead = land ? story(getRegion(land.region)!.name) : '';
      if (land && !told(ahead)) return { ...about('hud.landAhead', ahead), grade: land.grade }; // (while the warning of it is up, that says it: the line takes over from it)
      const mounted = g.player.mount.active;
      const key = mounted ? mounted : mountUnlocked(g) && taught() ? `summon:${g.player.mount.selected}` : '';
      if (key !== mount) [mount, mountUntil] = [key, 0];
      if (key && (mounted || (!act && !near))) { // nothing that stands before it has the line
        if (seen && mountUntil === 0) mountUntil = now + MOUNT_TIP_MS; // its time runs from when it is first seen
        if (now < mountUntil) return { keys: t(mounted ? 'hud.mountRide' : 'hud.mountSummon', { name: t(`mounts.name.${mounted ?? g.player.mount.selected}`) }) };
      }
      if (act) return { act: 'interact', before: cap(act.label) };
      if (!near) return null;
      return { act: 'interact', ...press(near), grade: near.kind === 'fog' ? fogThreat(g, near.id) : null, waits: near.kind === 'sign' && waits(near.id) };
    },
  };
}

/** The line at the foot of the picture. `null` takes it away; its words stay while it goes. */
export function createPromptLine(column: CentreColumn): { show(line: PromptLine | null): void } {
  const slot = column.slot();
  const it = el('', '', slot.root);
  it.className = 'prompt';
  const ground = el(`background:${shadeGround(0.46)}`, '', it);
  ground.className = 'ground';
  const key = el('display:contents', '', it);
  const words = el('', '', it);
  words.className = 'words';
  const waits = el('', '◆', it);
  waits.className = 'waits';
  const runs = el('', '', it);
  runs.className = 'runs';
  const run = el('', '', runs);
  let shown = '';
  return {
    show(line) {
      slot.show(line !== null);
      if (!line) return;
      const { runs: share, ...want } = line;
      setStyle(runs, 'display', share === undefined ? 'none' : 'block');
      if (share !== undefined) setStyle(run, 'transform', `scaleX(${Math.min(1, share).toFixed(3)})`);
      const as = JSON.stringify([want, fill(want.act ? `{${want.act}}` : want.keys ?? ''), deviceInUse()]); // (the same line is drawn anew when the device in hand changes, and with it the keys)
      if (as !== shown) {
        shown = as;
        key.replaceChildren();
        if (want.act) keyed(key, `{${want.act}}`);
        words.replaceChildren();
        if (want.keys) keyed(words, want.keys);
        else {
          words.append(want.before ?? '');
          if (want.name) {
            const name = document.createElement('span');
            name.className = 'name';
            name.textContent = want.name;
            words.append(want.before ? ' ' : '', name);
          }
          if (want.after) words.append(' ', want.after);
          if (grave(want.grade ?? null)) {
            const grade = document.createElement('span');
            grade.className = 'grade';
            grade.style.color = GRADES[want.grade!];
            grade.textContent = t(`threat.${want.grade!}`);
            words.append('  ·  ', grade);
          }
        }
      }
      setStyle(waits, 'display', want.waits ? 'block' : 'none');
      if (want.waits) setStyle(waits, 'opacity', reducedMotion() ? '1' : (0.72 + 0.28 * Math.sin(performance.now() / 520)).toFixed(2));
      setText(waits, '◆');
    },
  };
}
