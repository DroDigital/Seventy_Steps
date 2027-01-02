/**
 * A horror's bar (docs/HUD.md; 2026-12-29): its name in the engraved capitals, its life in the colour of its own blood, or of its light where it does not bleed, and under that, once heavy blows have begun to wear it down, its
 * stance (data/bossStance.ts), which was told nowhere. It comes as the fight begins: the line is drawn from the middle out, fills, and the name comes up like ink. Where a later phase begins there is a notch; passed,
 * the notch breaks, a light runs down the bar, and it is darker from then on. When the horror is dead the bar has run dry and frays away; when it is only left, it fades.
 */

import { HORROR_BAR as B, VEINS } from '../data/hudTuning';
import { BOSS_ATTACK_THEME } from '../data/bossAttackTheme';
import { goreOf } from '../data/gore';
import { createAilMarks, type AilState } from './ailSigns';
import { blend, el, percent, setStyle, setText } from './hudKit';
import { markKeen } from './damageTally';
import { BRIGHT } from './hudCss';
import { inkLetters, inkSeed, playIn, playOut } from './inkTitle';
import { keyed } from './keyCaps';
import { reducedMotion } from './menuFx';
import { titled } from './menuParts';

/** What the bar is told each frame. */
export interface HorrorState {
  id: string; // whose colours it wears
  name: string;
  life: number; // 0..1
  chip: number; // 0..1: what a run of blows took, still draining
  notches: readonly number[]; // the shares of life its later phases begin at
  phase: number;
  worn: number; // 0..1, how far its stance is worn down
  open: number; // 1..0, how much is left of an opening; 0: none
  sum: string; // what a run of blows adds up to
  sumShown: number;
  keen: number;
  ails: readonly AilState[]; // what has been brought on it, or has begun to be
  status: string; // its signature's line, its buttons as {act}
}

export interface HorrorBar {
  readonly root: HTMLElement;
  /** `null`: it has no fight; `dead`, because the horror is. False once nothing of it is left on the screen. */
  update(s: HorrorState | null, now: number, dead?: boolean): boolean;
}

const hexOf = (c: readonly number[]): string => `#${c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
const luma = (hex: string): number => [1, 3, 5].reduce((sum, i, k) => sum + [0.2126, 0.7152, 0.0722][k] * (parseInt(hex.slice(i, i + 2), 16) / 255), 0);

/**
 * The lit top, the body and the foot of a horror's bar: its blood's, or, where it has none or only the black oil that eight of them share, its light's (that of what it throws: the King's is yellow, the Black
 * Goat's green), never so dark that it sinks into the empty part nor so bright that it is a slab.
 */
export function veinOf(id: string): readonly [hi: string, mid: string, lo: string] {
  const blood = goreOf(id)[1];
  const light = BOSS_ATTACK_THEME[id]?.line;
  if (blood !== 'none' && (blood !== 'black' || !light)) return VEINS[blood];
  if (!light) return VEINS.red;
  let mid = blend(hexOf(light), '#8d8578', 0.1);
  for (let i = 0; i < 4 && luma(mid) < 0.3; i++) mid = blend(mid, '#e6dfce', 0.16);
  for (let i = 0; i < 6 && luma(mid) > 0.54; i++) mid = blend(mid, '#000000', 0.12); // (darker by black, which keeps its hue)
  return [blend(mid, '#ffffff', 0.38), mid, blend(mid, '#07050a', 0.58)];
}

export function createHorrorBar(parent: HTMLElement): HorrorBar {
  const root = el('', '', parent);
  root.className = 'horror';
  root.hidden = true;
  const part = (cls: string, into: HTMLElement = root, tag = 'div'): HTMLElement => {
    const e = document.createElement(tag);
    e.className = cls;
    into.append(e);
    return e;
  };
  const head = part('head');
  const name = part('name', head);
  const sum = part('sum', head);
  const ails = createAilMarks(head, 24);
  const vein = part('vein');
  const [ghost, fill, run] = ['ghost', 'fill', 'run'].map((c) => part(c, vein, 'i'));
  const stance = part('stance');
  const worn = part('worn', stance, 'i');
  const status = part('status');
  const notches: HTMLElement[] = [];
  let letters: HTMLSpanElement[] = [];
  let shown: { id: string; name: string } | null = null;
  let since = 0;
  let goes: { at: number; dead: boolean } | null = null;
  let phase = 0;
  let said = '';
  const flag = (e: HTMLElement, key: string, on: boolean): void => {
    if ((e.dataset[key] === '1') !== on) e.dataset[key] = on ? '1' : '0';
  };

  const begin = (s: HorrorState, now: number): void => {
    [shown, since, goes, phase] = [{ id: s.id, name: s.name }, now, null, s.phase];
    root.hidden = false;
    root.style.opacity = '1';
    vein.style.removeProperty('--fray');
    flag(vein, 'frays', false);
    const [hi, mid, lo] = veinOf(s.id);
    for (const [k, v] of [['--hi', hi], ['--mid', mid], ['--lo', lo]] as const) root.style.setProperty(k, v);
    letters = inkLetters(name, titled(s.name));
    playIn(letters, inkSeed(s.name), B.name, B.after);
    if (!reducedMotion()) for (const e of [vein, stance]) e.animate?.([{ clipPath: 'inset(-12px 50% -12px 50%)' }, { clipPath: 'inset(-12px -12px -12px -12px)' }], { duration: B.draws * 1000, easing: 'cubic-bezier(.3,.7,.2,1)' });
  };
  /** The light that runs down the bar from the notch a phase began at. */
  const passed = (at: number): void => {
    if (reducedMotion()) return;
    run.animate?.([{ left: `${at * 100}%`, opacity: 0.95 }, { left: '0%', opacity: 0 }], { duration: B.runs * 1000, easing: 'cubic-bezier(.4,0,.5,1)' });
    vein.animate?.([{ filter: 'brightness(2.1)' }, { filter: 'none' }], { duration: 520, easing: 'ease-out' });
  };

  return {
    root,
    update(s, now, dead = false) {
      if (!s) {
        if (!shown) return false;
        if (!goes) {
          goes = { at: now, dead };
          if (dead) playOut(letters, inkSeed(shown.name), B.name);
          setStyle(sum, 'opacity', '0');
          setText(status, (said = ''));
          flag(vein, 'frays', dead);
          setStyle(worn, 'width', '0%');
          if (dead) setStyle(fill, 'width', '0%');
          if (dead) setStyle(ghost, 'width', '0%');
        }
        ails.set([]); // (they run dry while it goes)
        const k = (now - goes.at) / ((goes.dead ? B.frays : B.leaves) * 1000);
        if (goes.dead && !reducedMotion()) vein.style.setProperty('--fray', Math.min(1, k * 1.1).toFixed(3));
        root.style.opacity = (goes.dead ? 1 - Math.max(0, k - 0.55) / 0.45 : 1 - k).toFixed(3);
        if (k < 1) return true;
        [shown, goes] = [null, null];
        root.hidden = true;
        return false;
      }
      if (!shown || goes || shown.id !== s.id || shown.name !== s.name) begin(s, now);
      const came = reducedMotion() ? 1 : Math.min(1, Math.max(0, (now - since - B.after * 1000) / (B.fills * 1000)));
      const filled = 1 - (1 - came) ** 3;
      setStyle(fill, 'width', percent(s.life * filled, 1));
      setStyle(ghost, 'width', percent(s.chip * filled, 1));
      setText(sum, s.sum);
      setStyle(sum, 'opacity', s.sumShown.toFixed(2));
      markKeen(sum, s.keen, BRIGHT);
      ails.set(s.ails);

      while (notches.length < s.notches.length) notches.push(part('notch', vein, 'b'));
      notches.forEach((n, i) => {
        setStyle(n, 'display', i < s.notches.length ? 'block' : 'none');
        if (i < s.notches.length) setStyle(n, 'left', percent(s.notches[i], 1));
        flag(n, 'past', i < s.phase);
      });
      if (s.phase > phase) passed(s.notches[s.phase - 1] ?? s.life);
      phase = s.phase;
      const deep = String(Math.min(3, s.phase));
      if (root.dataset.deep !== deep) root.dataset.deep = deep;

      const open = s.open > 0;
      flag(stance, 'open', open);
      setStyle(worn, 'width', percent(open ? s.open : s.worn > 0.02 ? s.worn : 0, 1));
      if (s.status !== said) {
        said = s.status;
        status.replaceChildren();
        keyed(status, said);
      }
      return true;
    },
  };
}
