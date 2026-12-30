/**
 * The mind's part of the HUD: what the dial shows (ui/mindEye.ts), whose ring is the sanity left and whose eye shows how the mind stands, and beside it the band's name and the figure
 * (2026-12-29; it was a bar under two others). What is lost lingers on the ring in Eldritch Magenta and drains after a moment, as a wound does on the blood's glass, and a sudden loss
 * (SanityLost) startles the eye. A change of band is said, with what helps: Laudanum once the mind has Fractured, or rest where none is left. No new screen effect: the sanity FX
 * say enough already.
 */

import { t } from '../core/i18n';
import type { Key } from '../data/lang';
import { MIND_HUD, SANITY } from '../data/tuning';
import type { Tint } from '../render/instrument/frames';
import type { Band, Game } from '../systems/components';
import { atOrBelow, bandIndex } from '../systems/sanity';
import { el, setStyle, setText } from './hudKit';
import { titled } from './menuParts';
import { createMindEye, type MindEye } from './mindEye';
import type { Say } from './notices';

export const MAGENTA = '#b04a82'; // (what the mind loses, and the health's edge while the Unmoored mind wears the body away)
/** The ring and the band's name, from clear water to magenta (round 32: they were bone, bone, purple and magenta). */
export const BAND_COLOURS: Record<Band, string> = { lucid: '#7db2d4', uneasy: '#9ba6dc', fractured: '#b47be0', unmoored: '#de5ea4' };
/** The same for its name, light enough to be read over snow and fog. */
const BAND_WORDS: Record<Band, string> = { lucid: '#a5cfe8', uneasy: '#bcc5f0', fractured: '#d0a5f2', unmoored: '#f58fc4' };

/** '#rrggbb' as the graphics card takes it. */
export const tint = (hex: string): Tint => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const GAS: Record<Band, Tint> = { lucid: tint(BAND_COLOURS.lucid), uneasy: tint(BAND_COLOURS.uneasy), fractured: tint(BAND_COLOURS.fractured), unmoored: tint(BAND_COLOURS.unmoored) };

export interface MindHud {
  /** What the dial shows now. `calm`: how far the quiet walk has set in; `beat`: the heart's swell; `at`: what holds the eye's look, -1..1 across the picture and down it. */
  update(now: number, view: { calm: number; beat: number; at: { x: number; y: number } | null }): ReturnType<MindEye['update']>;
  /** A blow came from that side: the eye goes there. */
  glance(x: number, y: number, now: number): void;
}

/** Whether the investigator should be told to drink: the mind has Fractured, a dose is left, and none is being drunk. */
export const callsForLaudanum = (g: Game): boolean =>
  atOrBelow(g.mind, 'fractured') && g.player.laudanum > 0 && g.ecs.c.actor.get(g.player.id)?.move !== 'drink';

/** The indicator represents ongoing recovery at a real light source, not passive recovery in darkness. */
export function mendingInLight(g: Game): boolean {
  const pos = g.ecs.c.transform.get(g.player.id)?.pos;
  return g.mind.mending > 0 && g.mind.sanity < SANITY.max && !!pos && (g.lit?.(pos) ?? 0) > 0;
}

/** Builds the line beside the dial into `parent` (the vitals: ui/vitals.ts, which has the dial drawn); `say` shows a short notice. */
export function createMindHud(g: Game, parent: HTMLElement, say: Say): MindHud {
  const eye = createMindEye();
  const line = el('', '', parent);
  line.className = 'mind';
  const part = (name: string): HTMLSpanElement => {
    const s = document.createElement('span');
    s.className = name;
    line.append(s);
    return s;
  };
  const [band, figure, mends] = [part('band'), part('n'), part('mends')];
  mends.textContent = '▲';

  let ghost = g.mind.sanity / SANITY.max;
  let holds = 0;
  let last = 0;
  const gas: [number, number, number] = [...GAS[g.mind.band]]; // it goes over from one band's colour to the next
  /** What a failing mind costs, said on the screen once a save (a first public playthrough asked "Unmoored, what does that mean?" and "what's hurting me?"; the Field Guide keeps the whole of it). */
  const once = (id: string, key: Key): void => {
    const told = g.overworld?.told;
    if (!told || told.has(`said:${id}`)) return;
    told.add(`said:${id}`);
    say(t(key), { mark: 'insight', tone: 'mind' });
  };

  g.events.on('SanityLost', () => eye.startle(performance.now()));
  g.events.on('SanityBandChanged', (e) => {
    const worse = bandIndex(e.to) > bandIndex(e.from);
    const help = !worse || bandIndex(e.to) < bandIndex('fractured') ? '' : ` · ${t(g.player.laudanum > 0 ? 'mind.laudanumCall' : 'mind.restCall')}`;
    say(`${titled(t(`mind.${e.to}` as Key))}${help}`, { mark: 'insight', colour: BAND_WORDS[e.to] });
    if (e.to === 'unmoored') once('unmoored', 'mind.unmooredWhat');
  });
  g.events.on('Vanished', (e) => e.struck && once('phantom', 'mind.phantomWhat'));
  g.events.on('Hit', (e) => e.target === g.player.id && g.ecs.c.phantom.has(e.attacker) && once('phantom', 'mind.phantomWhat'));

  return {
    glance: eye.glance,
    update(now, view) {
      const m = g.mind;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const share = m.sanity / SANITY.max;
      if (share >= ghost) [ghost, holds] = [share, 0];
      else if (holds === 0) holds = now + MIND_HUD.chipDelay * 1000;
      else if (now > holds) ghost = Math.max(share, ghost - (MIND_HUD.chipRate / 100) * dt);
      const mending = mendingInLight(g);
      const into = 1 - Math.exp(-dt / 0.35);
      GAS[m.band].forEach((c, i) => (gas[i] += (c - gas[i]) * into));
      const shown = eye.update({ band: m.band, sanity: share, ghost, colour: gas, calm: view.calm, beat: view.beat, lamp: mending, at: view.at }, now);
      setText(band, titled(t(`mind.${m.band}` as Key)));
      setText(figure, String(Math.ceil(m.sanity)));
      setStyle(band, 'color', BAND_WORDS[m.band]);
      if ((mends.dataset.on === '1') !== mending) mends.dataset.on = mending ? '1' : '0';
      return shown;
    },
  };
}
