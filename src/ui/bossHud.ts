/**
 * A horror's fight on the screen (docs/HUD.md; 2026-12-29): its bar at the foot of the middle column (ui/bossBar.ts), two of them where a pair fights together; the gaze and the stone, which a horror lays on the investigator
 * until they break, and the afflictions anything may (ui/ailSigns.ts), over the notices, where the eyes are (the first two stood in the far corner under the vitals); a flash when time skips or the room folds; Hastur's name, which comes of itself; a set piece's
 * titles; and what its hooks and its signature have to say (body theft, a full gaze, stone, the powder, the lamps, what a phase asks).
 */

import type { Entity } from '../core/ecs';
import { story, t } from '../core/i18n';
import type { Key } from '../data/lang';
import { engagedFights } from '../systems/bossFight';
import type { Fight, Game } from '../systems/components';
import { hooksOf } from '../systems/reality';
import { SIGNATURES } from '../systems/signatures';
import type { Banner } from './banner';
import { ailStates, createAilMedals } from './ailSigns';
import { createHorrorBar, type HorrorState } from './bossBar';
import type { Slot } from './centreColumn';
import { createTally } from './damageTally';
import { DISPLAY, el, percent, setStyle, setText } from './hudKit';
import { reducedMotion } from './menuFx';
import type { Say } from './notices';
import { opening } from './openings';
import { SIGNS, type SignName } from './signs';

const BARS = 2; // at once: a pair of horrors fights together at most
const FLASH_MS = 160;
const NAME_MS = 700; // a name's flicker, per time it has come

export interface BossHud {
  /** `seen`: nothing lies over the picture. */
  update(now: number, seen: boolean): void;
}

export interface BossHudParts {
  /** The HUD's own layer: the flash and the name lie over all of it. */
  over: HTMLElement;
  /** Where what builds up in the investigator stands. */
  builds: Slot;
  /** Where the horrors' bars stand. */
  horrors: Slot;
  say: Say;
  great: Pick<Banner, 'show'>;
}

/** What builds up until it breaks: its mark, its words, its colour, how far it has come. */
interface Build {
  mark: SignName;
  words: Key;
  tone: string;
  come(g: Game): number;
}

const BUILDS: readonly Build[] = [
  { mark: 'nightmare', words: 'boss.gazeBar', tone: '#c9a6ee', come: (g) => g.reality.gaze },
  { mark: 'body', words: 'boss.petrified', tone: '#c9d0c6', come: (g) => g.reality.petrify },
];

export function createBossHud(g: Game, { over, builds, horrors, say, great }: BossHudParts): BossHud {
  const bars = Array.from({ length: BARS }, () => ({ bar: createHorrorBar(horrors.root), who: null as Entity | null, left: false }));
  const column = el('', '', builds.root);
  column.className = 'builds';
  const medals = createAilMedals(column); // (over the two that only a horror lays on them)
  const rows = BUILDS.map((b) => {
    const row = el(`--tone:${b.tone}`, '', column);
    row.className = 'build';
    const part = (cls: string, text = '', into: HTMLElement = row, tag = 'div'): HTMLElement => {
      const e = document.createElement(tag);
      e.className = cls;
      e.textContent = text;
      into.append(e);
      return e;
    };
    part('mark', SIGNS[b.mark]);
    const words = part('what');
    return { b, row, words, fill: part('', '', part('run'), 'i') };
  });
  const flash = el('position:absolute;inset:0;background:#e8e0cc;opacity:0', '', over);
  const name = el(`position:absolute;left:0;right:0;top:34%;text-align:center;font:400 86px/1.2 ${DISPLAY};letter-spacing:.24em;padding-left:.24em;color:#efe6c4;opacity:0`, '', over);
  const tally = createTally(g);
  let nameUntil = 0;
  let flashUntil = 0;
  const blink = (): void => void (flashUntil = performance.now() + FLASH_MS);

  const folds = (e: { entity: Entity }): boolean => {
    const f = g.ecs.c.fight.get(e.entity);
    return !!f && hooksOf(f).includes('arena_reconnect');
  };
  g.events.on('BodyStolen', () => say(t('boss.bodyStolen'), { mark: 'pair', tone: 'mind' }));
  g.events.on('TimeSkipped', blink);
  g.events.on('Rewired', (e) => { // a first public playthrough: "why did they teleport me? ... not fair"
    blink();
    if (folds(e)) say(t('boss.folds'), { mark: 'gate', tone: 'mind' });
  });
  g.events.on('GazeBurst', (e) => say(t('boss.gaze', { loss: t('hud.sanityLoss', { n: e.sanity }) }), { mark: 'nightmare', tone: 'mind' }));
  if (!__DEMO__) g.events.on('Revealed', (e) => say(t('boss.powder', { n: e.doses }), { mark: 'light', tone: 'good' })); // (the Dunwich's powder: not in the demo)
  const asks: { entity: Entity; phase: number }[] = []; // phases whose note waits for the scene of the change to be over: behind it nobody would read it
  g.events.on('BossPhase', (e) => void asks.push(e));
  /** What the fight now asks, said on the screen when its phase begins (round 68: it was said only in the field guide). */
  const ask = (e: { entity: Entity; phase: number }): void => {
    const f = g.ecs.c.fight.get(e.entity);
    const line = f && SIGNATURES[f.id]?.note?.(g, e.entity, f, e.phase);
    if (line) say(line, { mark: 'horror', must: true });
    else if (folds(e)) say(t('boss.joined'), { mark: 'gate', tone: 'mind' }); // said before the first fold, not after it
  };
  g.events.on('LampChanged', (e) => say(t(e.lit ? 'boss.lampOn' : 'boss.lampOut'), { mark: 'lantern', tone: e.lit ? 'good' : 'ill' }));
  g.events.on('Petrified', () => say(t('boss.stone'), { mark: 'body', tone: 'ill' }));
  g.events.on('Title', (e) => great.show(story(e.text).toUpperCase(), 'place')); // a room's words, in the language chosen (1.5.0), as great words are set
  g.events.on('Named', (e) => {
    name.textContent = story(e.name);
    nameUntil = performance.now() + NAME_MS * e.count; // it stays longer each time it comes
  });

  const state = (e: Entity, f: Fight, now: number): HorrorState => {
    const c = g.ecs.c;
    const [h, poise] = [c.health.get(e)!, c.poise.get(e)];
    const [sum, sumShown] = tally.total(e, now);
    return {
      id: f.id,
      name: story(c.combatant.get(e)?.name ?? f.id),
      life: h.hp / (h.max || 1),
      chip: tally.chip(e, h.hp / (h.max || 1), now),
      notches: f.script.phases.slice(1).map((p) => p.hpBelow),
      phase: f.phase,
      worn: poise && !poise.broken ? 1 - poise.value / (poise.max || 1) : 0,
      open: opening(g, e),
      sum,
      sumShown,
      keen: tally.keen(e, now),
      ails: ailStates(g, e),
      status: SIGNATURES[f.id]?.status?.(g, e, f) ?? '',
    };
  };

  return {
    update(now, seen) {
      if (!g.cutscene) for (const e of asks.splice(0)) if (g.ecs.c.fight.get(e.entity)?.engaged) ask(e);
      const fights = new Map(engagedFights(g).slice(0, BARS));
      for (const e of fights.keys()) { // each keeps the bar it has; a new one waits until it can be seen to come
        if (!seen || bars.some((b) => b.who === e)) continue;
        const free = bars.find((b) => b.who === null && !b.left) ?? bars.find((b) => b.who === null);
        if (free) free.who = e;
      }
      let any = false;
      for (const b of bars) {
        const f = b.who === null ? undefined : fights.get(b.who);
        const dead = b.who !== null && !f && (g.ecs.c.dead.has(b.who) || g.ecs.c.health.get(b.who)?.hp === 0);
        b.left = b.bar.update(f ? state(b.who!, f, now) : null, now, dead);
        if (!f) b.who = null;
        any ||= b.left;
      }
      horrors.show(any && seen);

      let grows = medals.show(g, g.player.id);
      for (const { b, row, words, fill } of rows) {
        const come = b.come(g);
        setStyle(row, 'display', come > 0 ? 'flex' : 'none');
        if (come <= 0) continue;
        grows = true;
        setText(words, t(b.words));
        setStyle(fill, 'width', percent(come, 1));
      }
      builds.show(grows && seen);

      const still = reducedMotion();
      setStyle(flash, 'opacity', (Math.max(0, (flashUntil - now) / FLASH_MS) * (still ? 0.3 : 0.85)).toFixed(2));
      const named = now < nameUntil && (still || Math.random() < 0.6); // it flickers, but for one who asked for none of that
      setStyle(name, 'opacity', named ? (still ? 0.8 : 0.35 + 0.6 * Math.random()).toFixed(2) : '0');
    },
  };
}
