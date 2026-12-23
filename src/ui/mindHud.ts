/**
 * The mind's part of the HUD (playtest round 2): the sanity bar, ticked at the band floors and
 * coloured by band, says plainly when sanity is lost. The lost part lingers in Eldritch Magenta and
 * drains after a moment (as a wound does on health's bar), and a sudden loss (SanityLost) jolts the
 * bar and lights its frame. Once the mind has Fractured, the Laudanum count becomes the call to drink
 * it, and the band's notice says so too (or to rest, when none is left). No new screen effect: the
 * sanity FX say enough already. An arrow appears while the mind is restoring in light.
 */

import { t } from '../core/i18n';
import type { Key } from '../data/lang';
import { MIND_HUD, SANITY } from '../data/tuning';
import type { Band, Game } from '../systems/components';
import { atOrBelow, bandIndex } from '../systems/sanity';
import { glyph } from './glyphs';
import { gauge } from './gauges';
import { BONE, el, flinch, setStyle, setText } from './hudKit';

export const MAGENTA = '#b04a82'; // (the HUD's health bar glows in it while the Unmoored mind wears the body away)
/** The bar and the band's name, from clear water to magenta (round 32: they were bone, bone, purple and magenta, and the bar was one of three of a colour). */
const BAND_COLOURS: Record<Band, string> = { lucid: '#7db2d4', uneasy: '#9ba6dc', fractured: '#b47be0', unmoored: '#de5ea4' };
const BAND_FILLS: Record<Band, string> = {
  lucid: 'linear-gradient(180deg,#7db2d4 0%,#4f82a6 56%,#2d4e68 100%)',
  uneasy: 'linear-gradient(180deg,#a2ade0 0%,#6f7ab4 56%,#404870 100%)',
  fractured: 'linear-gradient(180deg,#bf88ea 0%,#8c53b8 56%,#502c6e 100%)',
  unmoored: 'linear-gradient(180deg,#e46cad 0%,#b0427b 56%,#682147 100%)',
};

export interface MindHud {
  update(now: number): void;
  /** Laudanum was asked for and there is none: its count flinches. */
  refuse(): void;
}

/** Whether the investigator should be told to drink: the mind has Fractured, a dose is left, and none is being drunk. */
export const callsForLaudanum = (g: Game): boolean =>
  atOrBelow(g.mind, 'fractured') && g.player.laudanum > 0 && g.ecs.c.actor.get(g.player.id)?.move !== 'drink';

/** The indicator represents ongoing recovery at a real light source, not passive recovery in darkness. */
export function mendingInLight(g: Game): boolean {
  const pos = g.ecs.c.transform.get(g.player.id)?.pos;
  return g.mind.mending > 0 && g.mind.sanity < SANITY.max && !!pos && (g.lit?.(pos) ?? 0) > 0;
}

export interface MindSlot {
  fill: HTMLDivElement;
  frame: HTMLDivElement;
  chip: HTMLDivElement;
  line: HTMLDivElement;
}

/** Builds the sanity bar and the band line into `vitals` (or attaches to a prebuilt stylized `slot`); `say` shows a short notice. */
export function createMindHud(g: Game, vitals: HTMLElement, say: (text: string) => void, slot?: MindSlot): MindHud {
  const fill = slot?.fill ?? gauge(vitals, BAND_COLOURS.lucid, 6, false, '82%');
  const frame = slot?.frame ?? fill.parentElement!;
  const ticksHost = slot ? fill.parentElement! : frame;
  const chip = slot?.chip ?? el('position:absolute;left:0;top:0;height:100%;width:100%;background:rgba(196,86,146,.5)', '', frame);
  if (!slot) {
    frame.insertBefore(chip, fill);
    fill.style.position = 'relative';
  }
  for (const floor of SANITY.bands) {
    const mark = el(`left:${floor}%`, '', ticksHost);
    if (slot) mark.className = 'v-san-mark';
    else mark.style.cssText = `position:absolute;left:${floor}%;top:0;bottom:0;width:1px;background:${BONE}7a;z-index:2;pointer-events:none`;
  }
  const line = slot?.line ?? el('display:flex;justify-content:space-between;width:82%;letter-spacing:1.2px;font-size:11px;margin-top:3px', '', vitals);
  const bandWrap = el('display:inline-flex;align-items:baseline', '', line);
  const bandName = document.createElement('span');
  const bandNum = document.createElement('span');
  bandNum.className = 'v-num';
  const mendMark = document.createElement('span');
  mendMark.className = 'v-mend-mark';
  mendMark.textContent = '▲';
  mendMark.style.display = 'none';
  bandWrap.append(bandName, bandNum, mendMark);

  const laudWrap = el('display:inline-flex;align-items:baseline;opacity:.88', '', line);
  const laudKey = document.createElement('span');
  laudKey.className = 'v-key';
  laudKey.style.display = 'none';
  const laudName = document.createElement('span');
  const laudNum = document.createElement('span');
  laudNum.className = 'v-num';
  laudWrap.append(laudKey, laudName, laudNum);

  let chipPct = (100 * g.mind.sanity) / SANITY.max;
  let chipHold = 0;
  let joltAt = -Infinity;
  let jolted = false; // the frame shows a jolt that has not been cleared yet
  /** What a failing mind costs, said on the screen once a save (a first public playthrough asked "Unmoored, what does that mean?" and "what's hurting me?"; the Field Guide keeps the whole of it). */
  const once = (id: string, key: Key): void => {
    const told = g.overworld?.told;
    if (!told || told.has(`said:${id}`)) return;
    told.add(`said:${id}`);
    say(t(key));
  };

  g.events.on('SanityLost', () => (joltAt = performance.now()));
  g.events.on('SanityBandChanged', (e) => {
    const worse = bandIndex(e.to) > bandIndex(e.from);
    const call = !worse || bandIndex(e.to) < bandIndex('fractured') ? '' : g.player.laudanum > 0 ? `  ·  ${t('mind.laudanumCall', { key: glyph('item').toUpperCase() })}` : `  ·  ${t('mind.restCall')}`;
    say(`${worse ? '▼' : '▲'} ${t(`mind.${e.to}` as Key)}${call}`);
    if (e.to === 'unmoored') once('unmoored', 'mind.unmooredWhat');
  });
  g.events.on('Vanished', (e) => e.struck && once('phantom', 'mind.phantomWhat'));
  g.events.on('Hit', (e) => e.target === g.player.id && g.ecs.c.phantom.has(e.attacker) && once('phantom', 'mind.phantomWhat'));

  return {
    refuse: () => flinch(laudWrap),
    update(now) {
      const m = g.mind;
      const pct = (100 * m.sanity) / SANITY.max;
      if (pct >= chipPct) chipPct = pct;
      else if (chipHold === 0) chipHold = now + MIND_HUD.chipDelay * 1000;
      else if (now > chipHold) chipPct = Math.max(pct, chipPct - MIND_HUD.chipRate / 60);
      if (chipPct <= pct) chipHold = 0;
      setStyle(fill, 'width', `${pct.toFixed(1)}%`);
      setStyle(fill, 'background', BAND_FILLS[m.band]);
      setStyle(chip, 'width', `${chipPct.toFixed(1)}%`);
      setStyle(chip, 'background', m.band === 'unmoored' ? 'linear-gradient(180deg,rgba(232,220,196,.52),rgba(182,166,144,.4))' : 'linear-gradient(180deg,rgba(218,112,172,.58),rgba(154,58,112,.48))');
      const jolt = Math.max(0, 1 - (now - joltAt) / (MIND_HUD.joltSeconds * 1000));
      const strained = m.band === 'fractured' || m.band === 'unmoored';
      if (slot) {
        if (jolt > 0) {
          frame.style.transform = `translateX(${(Math.sin(now / 11) * 2.6 * jolt).toFixed(1)}px)`;
          frame.dataset.jolt = '1';
          jolted = true;
        } else if (jolted) {
          frame.style.transform = '';
          frame.dataset.jolt = '0';
          jolted = false;
        }
      } else if (jolt > 0 || jolted || strained) {
        frame.style.transform = jolt > 0 ? `translateX(${Math.round(Math.sin(now / 11) * 3 * jolt)}px)` : '';
        frame.style.borderColor = jolt > 0 ? MAGENTA : strained ? `${BAND_COLOURS[m.band]}cc` : `${BONE}55`;
        frame.style.boxShadow = jolt > 0 ? `0 0 ${Math.round(9 * jolt)}px ${MAGENTA}` : strained ? `0 0 7px ${BAND_COLOURS[m.band]}55` : '';
        jolted = jolt > 0 || strained;
      }
      setText(bandName, t(`mind.${m.band}` as Key));
      setText(bandNum, String(Math.ceil(m.sanity)));
      setStyle(mendMark, 'display', mendingInLight(g) ? 'inline' : 'none');
      setStyle(bandWrap, 'color', BAND_COLOURS[m.band]);
      const call = callsForLaudanum(g);
      setText(laudKey, call ? glyph('item').toUpperCase() : '');
      setStyle(laudKey, 'display', call ? 'inline-flex' : 'none');
      const fullLaud = t('mind.laudanum', { n: g.player.laudanum });
      const idx = fullLaud.indexOf('×');
      setText(laudName, idx > 0 ? fullLaud.slice(0, idx).trim() : fullLaud);
      setText(laudNum, idx > 0 ? fullLaud.slice(idx) : '');
      setStyle(laudWrap, 'color', call ? '#eb92c0' : BONE);
      setStyle(laudWrap, 'opacity', call ? (0.86 + 0.14 * Math.sin(now / 280)).toFixed(2) : g.player.laudanum > 0 ? '0.86' : '0.5'); // (none left: it rests dimmer, as a spent dose is hollow)
    },
  };
}
