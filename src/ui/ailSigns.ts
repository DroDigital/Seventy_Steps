/**
 * The gauges of the afflictions (2026-12-29; data/afflictions.ts, docs/AFFLICTIONS.md §2; as Elden Ring has them since 2027-01-02, asked: "a filling gauge, similar to the system in Elden Ring, which
 * triggers the effect once full, or depletes beforehand"). In the middle column, where the eyes are (ui/bossHud.ts), one row for each that has touched him, one under another where there are several: its
 * sign in a well of glass, and a glass beside it that each blow fills by a piece and that runs off between them, as long as what it holds (his levels lengthen it). Each is filled by its own matter (ui/phials.ts, 2027-01-02: blood that clots and
 * beats, bile, a paper that chars, frost, a haze with an eye in it). Full, it takes hold as that matter does, its name stands by it for a
 * moment, its sign is lit, and the gauge burns down as the affliction runs its course; bleeding's fills anew meanwhile, over what is left of the wound. Beside a foe's line of life, a horror's name and the
 * companion's instruments, the same small and bare (ui/markArt.ts): the sign, filling from its foot, and a line under it. A gauge comes with the first touch, faint until there is something in
 * it, and goes with the last of it: what is taken from it by a dose of Reagent, a flame or the rain runs out of it before the eyes, and then it fades and those under it close up (2027-01-02, asked: "transitions during
 * reagent-based remediation should also be visually seamless"). Read-only on the simulation.
 */

import type { Entity } from '../core/ecs';
import { t } from '../core/i18n';
import { AFFLICTION_IDS, AIL_COLOUR, AILING, type AfflictionId } from '../data/afflictions';
import { GAUGE_GOES, MARK, PHIAL, PHIAL_MOVES, type PhialMatter } from '../data/gaugeTuning';
import type { Key } from '../data/lang';
import { fullOf } from '../systems/afflictions';
import type { Game } from '../systems/components';
import { blend, el, setStyle, setText } from './hudKit';
import { drawMark, markSide } from './markArt';
import { reducedMotion } from './menuFx';
import { createPhialMotion, faint } from './phialMotion';
import type { Phials } from './phials';
import { SIGNS, type SignName } from './signs';
import { hudSharpness } from './uiScale';

/** How one affliction stands on someone. */
export interface AilState {
  readonly kind: AfflictionId;
  readonly fill: number; // 0..1: how full its gauge is
  readonly left: number; // 0..1: what is left of it, where it holds (0: it does not)
  readonly holds: number; // what the gauge holds, times an ordinary one
}

/** The afflictions to show on `id`, in their order: what holds, and what has begun to load. */
export function ailStates(g: Game, id: Entity): AilState[] {
  const a = g.ecs.c.ail.get(id);
  if (!a) return [];
  return AFFLICTION_IDS.flatMap((kind) => {
    const [h, loaded] = [a.held[kind], a.load[kind] ?? 0];
    if (!h && loaded <= 0) return [];
    const full = fullOf(g, id, kind);
    return [{ kind, fill: Math.min(1, loaded / full), left: h ? Math.max(0, Math.min(1, h.left / h.total)) : 0, holds: full / AILING.full }];
  });
}

const POP: Keyframe[] = [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.22 }, { transform: 'scale(.94)', offset: 0.6 }, { transform: 'scale(1)' }];
const FLASH: Keyframe[] = [{ filter: 'brightness(1)' }, { filter: 'brightness(3.2)', offset: 0.12 }, { filter: 'brightness(1)' }];
const NAMED: Keyframe[] = [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }];
const NAME_MS = 2600; // how long its name stands by it as it takes hold
const { drains: DRAINS, fades: FADES } = GAUGE_GOES;

export interface AilRow {
  readonly row: HTMLDivElement;
  /** Shows what stands on `id` now (null: no one). True while there is anything to show. */
  show(g: Game, id: Entity | null): boolean;
  /** Shows these, of whoever it is that the row is for. True while there is anything to show. */
  set(states: readonly AilState[]): boolean;
}

/** One place in a row: what it is made of, how it takes a state, and what it does as its affliction takes hold. */
interface Slot {
  readonly root: HTMLElement;
  set(s: Omit<AilState, 'kind'>): void;
  takes?(): void;
  leaves?(): void;
}

/**
 * A gauge that comes and goes without a jump: shows `s` in it, or lets it run dry and fade where there is none any more. `known`: it was the same body's before. True while there is anything of it to be seen.
 */
export function passing(slot: Slot): (s: Omit<AilState, 'kind'> | undefined, known?: boolean) => boolean {
  let last: Omit<AilState, 'kind'> | null = null; // what it showed last
  let until = 0; // when it is gone, once it goes
  const gone = (): boolean => {
    last = null;
    setStyle(slot.root, 'display', 'none');
    return false;
  };
  gone();
  return (s, known = true) => {
    if (s) {
      const took = known && s.left > (last?.left ?? 0);
      setStyle(slot.root, 'display', '');
      slot.set(s);
      write(slot.root, '--seen', faint(s).toFixed(2));
      flag(slot.root, 'goes', false);
      if (took) slot.takes?.();
      [last, until] = [s, 0];
      return true;
    }
    if (!last) return false;
    if (!known) return gone();
    const now = performance.now();
    if (!until) {
      const dry = Math.max(last.fill, last.left) < 0.03;
      until = now + FADES + (dry ? 0 : DRAINS);
      write(slot.root, '--dry', dry ? '0ms' : `${DRAINS}ms`);
      slot.set({ fill: 0, left: 0, holds: last.holds });
      flag(slot.root, 'goes', true);
      slot.leaves?.();
    }
    return now < until ? true : gone();
  };
}

function rowOf(row: HTMLDivElement, make: (kind: AfflictionId) => Slot): AilRow {
  const slots = AFFLICTION_IDS.map((kind) => ({ kind, show: passing(make(kind)) }));
  let whose: Entity | null = null;
  const show = (states: readonly AilState[], known: boolean): boolean => {
    let any = false;
    for (const slot of slots) any = slot.show(states.find((x) => x.kind === slot.kind), known) || any;
    setStyle(row, 'display', any ? 'flex' : 'none');
    return any;
  };
  show([], false);
  return {
    row,
    set: (states) => show(states, true),
    show(g, id) {
      const known = id === whose; // (what already held as a plate came to stand over another is no news)
      whose = id;
      return show(id === null ? [] : ailStates(g, id), known);
    },
  };
}

const classed = (cls: string, parent: HTMLElement, text = ''): HTMLDivElement => {
  const it = el('', text, parent);
  it.className = cls;
  return it;
};

const pop = (e: HTMLElement): void => void (!reducedMotion() && e.animate?.(POP, { duration: 460, easing: 'ease-out' }));

/** Writes a number or a share for the style sheet to draw, where it has changed. */
const write = (root: HTMLElement, name: string, value: string): void => {
  if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
};
const flag = (root: HTMLElement, name: string, on: boolean): void => {
  if ((root.dataset[name] === '1') !== on) root.dataset[name] = on ? '1' : '0';
};

/** A gauge of what builds up in the investigator (`.gauge` in ui/hudCss.ts): its sign, the run of it, and its name, which stands beside it always or only as it takes hold. */
export interface Gauge {
  readonly root: HTMLElement;
  /** `fill` and `left` of 0..1, `holds` times an ordinary gauge. */
  set(s: Omit<AilState, 'kind'>): void;
  takes(): void;
  leaves(): void;
}

export interface GaugeLook {
  readonly sign: SignName;
  readonly matter: PhialMatter;
  readonly colour: string;
  readonly name: Key;
  /** Its name stands beside it always. */
  readonly named?: boolean;
}

export function createGauge(parent: HTMLElement, phials: Phials, { sign, matter, colour, name, named = false }: GaugeLook): Gauge {
  const root = classed('gauge', parent);
  root.dataset['matter'] = matter;
  const phial = phials.add(root, matter);
  root.style.setProperty('--tone', colour);
  root.style.setProperty('--dull', blend(colour, '#8a8272', 0.5));
  root.style.setProperty('--lit', blend(colour, '#fff4dc', 0.42));
  root.style.setProperty('--dark', blend(colour, '#08070b', 0.6));
  root.style.setProperty('--etched', blend(colour, '#f3ead8', 0.72)); // (the sign as it is cut in the glass, over what fills it)
  const medal = classed('medal', root);
  classed('sign', medal, SIGNS[sign]);
  const run = classed('run', root);
  const [rest, fill] = [classed('rest', run), classed('fill', run)];
  const words = classed('what', root);
  flag(words, 'always', named);
  let [filled, lasts] = [0, 0]; // what was last shown
  let said: Animation | undefined; // its name, as it is shown beside it
  return {
    root,
    set({ fill: full, left, holds }) {
      setText(words, t(name));
      setStyle(run, 'width', `${Math.round(PHIAL.long * holds)}px`);
      phial.long(Math.round(PHIAL.long * holds));
      phial.set({ fill: full, left });
      if (left > 0 && lasts <= 0 && filled > 0) { // it takes hold: what burns down from here on goes on from where the gauge stood, up to its end
        setStyle(rest, 'transition', 'none');
        setStyle(rest, 'width', `${(filled * 100).toFixed(1)}%`);
        void rest.offsetWidth;
        setStyle(rest, 'transition', '');
      }
      [filled, lasts] = [full, left];
      setStyle(rest, 'width', `${(left * 100).toFixed(1)}%`);
      setStyle(fill, 'width', `${(full * 100).toFixed(1)}%`);
      flag(root, 'lit', left > 0);
      flag(root, 'over', full > 0 && left > 0);
    },
    takes() {
      phial.takes();
      pop(medal);
      if (!reducedMotion()) run.animate?.(FLASH, { duration: 520, easing: 'ease-out' });
      if (!named) said = words.animate?.(NAMED, { duration: NAME_MS, easing: 'linear' });
    },
    leaves() { // (the name goes first: what runs out of the gauge has hold of nobody any more)
      phial.leaves();
      if (said?.playState !== 'running') return;
      const was = getComputedStyle(words).opacity;
      said.cancel();
      words.animate([{ opacity: was }, { opacity: 0 }], { duration: 250, easing: 'ease-out' });
    },
  };
}

/** The investigator's own, a row for each (`.gauges`). */
export function createAilGauges(parent: HTMLElement, phials: Phials): AilRow {
  return rowOf(classed('gauges', parent), (kind) => createGauge(parent.lastElementChild as HTMLElement, phials, { sign: kind, matter: kind, colour: AIL_COLOUR[kind], name: `ail.${kind}` }));
}

/** A foe's: small signs, `size` pixels, each with its line under it (`.marks`, ui/markArt.ts). */
export function createAilMarks(parent: HTMLElement, size: number): AilRow {
  const row = classed('marks', parent);
  row.style.setProperty('--size', `${size}px`);
  const marks: { root: HTMLElement; paint(dt: number, time: number, sharp: number): void; rest(): void }[] = [];
  const all = rowOf(row, (kind) => {
    const root = classed('ail', row);
    root.style.setProperty('--bright', blend(AIL_COLOUR[kind], '#ffffff', 0.14)); // (on the picture itself, with no dark glass under it, its own colour is too deep to read)
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `position:absolute;left:${1 - MARK.pad}px;top:${-MARK.pad}px;width:${markSide(size)}px;height:${markSide(size)}px;pointer-events:none`;
    const ctx = canvas.getContext?.('2d');
    root.append(canvas);
    classed('runs', root);
    const motion = createPhialMotion();
    marks.push({
      root,
      paint(dt, time, sharp) {
        const side = Math.round(markSide(size) * sharp);
        if (canvas.width !== side) [canvas.width, canvas.height] = [side, side];
        const s = motion.step(dt, reducedMotion());
        if (ctx) drawMark(ctx, kind, s, time, size, sharp);
      },
      rest: () => motion.gone(),
    });
    return {
      root,
      set({ fill, left }) {
        motion.set({ fill, left });
        write(root, '--runs', (fill > 0 ? fill : left).toFixed(2));
        flag(root, 'lit', left > 0);
      },
      takes() {
        motion.takes();
        pop(root);
      },
      leaves: () => motion.leaves(),
    };
  });
  let painted = -Infinity;
  const paint = (any: boolean): boolean => {
    const now = performance.now();
    if (any && now - painted < 1000 / MARK.fps - 2 && now >= painted) return any;
    const dt = Number.isFinite(painted) ? (now - painted) / 1000 : 0;
    painted = now;
    for (const m of marks) {
      if (m.root.style.display === 'none') m.rest();
      else m.paint(dt, reducedMotion() ? PHIAL_MOVES.still : now / 1000, hudSharpness());
    }
    return any;
  };
  return { row, show: (g, id) => paint(all.show(g, id)), set: (states) => paint(all.set(states)) };
}
