/**
 * The HUD's boss half (spec §3E): a bar for each boss fighting the investigator (its name, its
 * health, ticks where its later phases begin, and its signature's line), the gaze and petrification buildups above the
 * vitals while they grow, a flash when time skips or the room rewires, Hastur's name flickering
 * across the screen, a set piece's titles, and notices for what the hooks and signatures do (body
 * theft, a full gaze, stone, the powder, the lamps).
 */

import { story, t } from '../core/i18n';
import { engagedFights } from '../systems/bossFight';
import type { Game } from '../systems/components';
import { hooksOf } from '../systems/reality';
import { SIGNATURES } from '../systems/signatures';
import { bar, BONE, el, GOLD, percent, setStyle, setText } from './hudKit';
import { gauge } from './gauges';
import { createTally } from './damageTally';
import { fill as buttons } from './glyphs';

const BARS = 2; // at once: a pair of bosses fights together at most
const FLASH_MS = 160;
const NAME_MS = 700; // a name's flicker, per time it has come

export interface BossHud {
  update(): void;
}

export function createBossHud(g: Game, root: HTMLElement, say: (text: string) => void, show: (title: string) => void): BossHud {
  const box = el('position:absolute;left:50%;bottom:24px;width:44%;margin-left:-22%;padding:8px 24px 6px;background:radial-gradient(ellipse 88% 92% at 50% 60%,rgba(5,4,9,.64) 0%,rgba(5,4,9,.22) 60%,rgba(5,4,9,0) 100%);opacity:.95;display:flex;flex-direction:column-reverse', '', root);
  const slots = Array.from({ length: BARS }, () => {
    const slot = el('margin-bottom:6px', '', box);
    const head = el('display:flex;justify-content:space-between;align-items:baseline;margin-bottom:3px', '', slot);
    const name = el('letter-spacing:2.6px;font-size:12px;color:#eee6d4;-webkit-text-stroke:.2px currentColor', '', head);
    const sum = el(`font-size:12px;letter-spacing:.5px;color:${GOLD};-webkit-text-stroke:.18px currentColor`, '', head); // the run of blows, as soulslikes show it (round 14)
    const fill = gauge(slot, 'linear-gradient(180deg,#d15748 0%,#9b2d28 54%,#5c1614 100%)', 9, true);
    const chip = el('position:absolute;left:0;top:0;height:100%;background:rgba(226,184,158,.46)', '', fill.parentElement!);
    fill.parentElement!.insertBefore(chip, fill);
    fill.style.position = 'relative';
    const status = el('letter-spacing:1.6px;font-size:10.5px;opacity:.82;margin-top:3px', '', slot);
    return { slot, name, sum, chip, fill, status, ticks: [] as HTMLDivElement[] };
  });
  const gaze = el('position:absolute;left:56px;top:140px;width:214px;display:none;font-size:10.5px;letter-spacing:1.6px', '', root);
  const gazeLabel = el('', '', gaze); // its words set as it shows, so a language chosen mid-game is followed
  const gazeFill = bar(gaze, 'linear-gradient(180deg,#b582dc 0%,#8250a8 56%,#4c2b66 100%)', 7);
  const stone = el('position:absolute;left:56px;top:172px;width:214px;display:none;font-size:10.5px;letter-spacing:1.6px', '', root);
  const stoneLabel = el('', '', stone);
  const stoneFill = bar(stone, 'linear-gradient(180deg,#bcc2ba 0%,#8d948b 56%,#555a53 100%)', 7);
  const flash = el('position:absolute;inset:0;background:#e8e0cc;opacity:0', '', root);
  const name = el(`position:absolute;left:0;right:0;top:36%;text-align:center;font-size:72px;letter-spacing:28px;color:${BONE};opacity:0`, '', root);
  const tally = createTally(g);
  let nameUntil = 0;
  let flashUntil = 0;
  const blink = (): void => void (flashUntil = performance.now() + FLASH_MS);

  g.events.on('BodyStolen', () => say(t('boss.bodyStolen')));
  g.events.on('TimeSkipped', blink);
  const joined = (e: { entity: number }): boolean => { const f = g.ecs.c.fight.get(e.entity); return !!f && hooksOf(f).includes('arena_reconnect'); };
  g.events.on('Rewired', (e) => (blink(), joined(e) && say(t('boss.folds')))); // a first public playthrough: "why did they teleport me? ... not fair"
  g.events.on('GazeBurst', (e) => say(t('boss.gaze', { loss: t('hud.sanityLoss', { n: e.sanity }) })));
  if (!__DEMO__) g.events.on('Revealed', (e) => say(t('boss.powder', { n: e.doses }))); // (the Dunwich's powder: not in the demo)
  g.events.on('BossPhase', (e) => { // what the fight now asks, said on the screen when its phase begins (round 68: it was said only in the field guide)
    const f = g.ecs.c.fight.get(e.entity);
    const line = f && SIGNATURES[f.id]?.note?.(g, e.entity, f, e.phase);
    if (line) say(line); // the notice board fills any {button} as it shows
    else if (joined(e)) say(t('boss.joined')); // said before the first fold, not after it
  });
  g.events.on('LampChanged', (e) => say(t(e.lit ? 'boss.lampOn' : 'boss.lampOut')));
  g.events.on('Petrified', () => say(t('boss.stone')));
  g.events.on('Title', (e) => show(story(e.text))); // a room's words, in the language chosen (1.5.0)
  g.events.on('Named', (e) => {
    name.textContent = story(e.name);
    nameUntil = performance.now() + NAME_MS * e.count; // it stays longer each time it comes
  });

  return {
    update() {
      const fights = engagedFights(g).slice(0, BARS);
      slots.forEach((s, i) => {
        const fight = fights[i];
        setStyle(s.slot, 'display', fight ? 'block' : 'none');
        if (!fight) return;
        const [e, f] = fight;
        const h = g.ecs.c.health.get(e)!;
        setText(s.name, story(g.ecs.c.combatant.get(e)?.name ?? f.id).toUpperCase());
        setStyle(s.fill, 'width', percent(h.hp, h.max));
        const now = performance.now();
        setStyle(s.chip, 'width', `${(tally.chip(e, h.hp / h.max, now) * 100).toFixed(1)}%`);
        const [sum, shown] = tally.total(e, now);
        setText(s.sum, sum);
        setStyle(s.sum, 'opacity', shown.toFixed(2));
        setText(s.status, buttons(SIGNATURES[f.id]?.status?.(g, e, f) ?? '', true)); // a button named in it ({interact}) is the device in hand's
        const marks = f.script.phases.slice(1).map((p) => p.hpBelow);
        while (s.ticks.length < marks.length) s.ticks.push(el(`position:absolute;top:-2px;bottom:-2px;width:1px;background:${BONE}aa`, '', s.fill.parentElement!));
        s.ticks.forEach((t, k) => {
          setStyle(t, 'display', k < marks.length ? 'block' : 'none');
          if (k < marks.length) setStyle(t, 'left', percent(marks[k], 1));
        });
      });
      setStyle(gaze, 'display', g.reality.gaze > 0 ? 'block' : 'none');
      if (g.reality.gaze > 0) setText(gazeLabel, t('boss.gazeBar'));
      setStyle(gazeFill, 'width', percent(g.reality.gaze, 1));
      setStyle(stone, 'display', g.reality.petrify > 0 ? 'block' : 'none');
      if (g.reality.petrify > 0) setText(stoneLabel, t('boss.petrified'));
      setStyle(stoneFill, 'width', percent(g.reality.petrify, 1));
      const now = performance.now();
      setStyle(flash, 'opacity', Math.max(0, ((flashUntil - now) / FLASH_MS) * 0.85).toFixed(2));
      name.style.opacity = now < nameUntil && Math.random() < 0.6 ? String(0.35 + 0.6 * Math.random()) : '0'; // it flickers
    },
  };
}
