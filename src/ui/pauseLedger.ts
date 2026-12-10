/**
 * The Investigator Ledger shown beside the asymmetric Pause rail (Obsidian Veil):
 * current realm & night watch, active lead, progression counters, sanity band, and equipped arms/relics.
 */

import { story, t } from '../core/i18n';
import type { Key } from '../data/lang';
import { getRegion } from '../data/regions';
import { RELICS } from '../data/relics';
import { SIM } from '../data/tuning';
import { WEAPONS } from '../data/weapons';
import { hourOf, phaseOf } from '../systems/clock';
import type { Band, Game } from '../systems/components';
import { currentLead } from '../systems/lead';
import { canLevel, LEVEL_IDS, levelsBought } from '../systems/levels';
import { slotsOf } from '../systems/relics';
import { regionAt } from '../world/worldMap';
import { HOUR_LABEL } from './hourCards';
import { GOLD } from './hudKit';
import { ACCENT, BRIGHT, GOOD, INK, el } from './menuParts';

const BAND_COLOURS: Record<Band, string> = { lucid: '#5f94b8', uneasy: '#8690c8', fractured: '#9c66c2', unmoored: '#b04a82' };

export interface PauseLedger {
  place: string;
  watch: string;
  lead: string;
  level: number;
  echoes: number;
  canLevel: boolean;
  insight: number;
  stones: number;
  band: Band;
  sanity: number;
  weapon: string;
  revolver: string;
  relics: string[];
}

/** Reads a live snapshot of the investigator's state for the pause ledger. */
export function readPauseLedger(g: Game): PauseLedger {
  const pos = g.ecs.c.transform.get(g.player.id)?.pos;
  const regId = g.overworld?.region ?? (pos ? regionAt(pos.x, pos.z)?.id : undefined);
  const place = regId ? story(getRegion(regId)?.name ?? regId).toUpperCase() : '';
  const watch = g.overworld ? t(HOUR_LABEL[hourOf(phaseOf(g.frame / SIM.hz))]).toUpperCase() : '';
  const wId = g.player.weapon;
  const wLvl = g.player.reinforced[wId] ?? 0;
  const weapon = `${story(WEAPONS[wId].name)}${wLvl ? ` +${wLvl}` : ''}`;
  const revolver = `${t('sign.revolver')}${g.player.gun ? ` +${g.player.gun}` : ''}`;
  const relics = slotsOf(g).filter((r): r is NonNullable<typeof r> => r !== null).map((id) => story(RELICS[id].name));
  return {
    place,
    watch,
    lead: currentLead(g)?.text ?? '',
    level: levelsBought(g) + 1,
    echoes: g.player.echoes,
    canLevel: LEVEL_IDS.some((id) => canLevel(g, id)),
    insight: g.mind.insight,
    stones: g.player.stones,
    band: g.mind.band,
    sanity: Math.ceil(g.mind.sanity),
    weapon,
    revolver,
    relics,
  };
}

/** Renders the borderless translucent Investigator Ledger column into `parent`. */
export function renderPauseLedger(parent: HTMLElement, d: PauseLedger): HTMLElement {
  const box = el(parent, 'div');
  box.className = 'pause-ledger';
  const header = [d.place, d.watch].filter(Boolean).join('  ·  ');
  if (header) el(box, 'div', header, `font-size:11px;letter-spacing:2.8px;color:${GOLD}`);
  el(box, 'div', '', `height:1px;margin:8px 0 12px 32px;background:linear-gradient(270deg,${GOLD}88,transparent)`);
  if (d.lead) {
    const lead = el(box, 'div', d.lead, `font-size:13px;font-style:italic;line-height:1.45;color:${BRIGHT};opacity:.9;margin-bottom:14px`);
    lead.title = d.lead;
  }
  const stat = (label: string, val: string, colour: string = BRIGHT, extra = ''): void => {
    const row = el(box, 'div', '', 'display:flex;justify-content:flex-end;align-items:baseline;gap:10px;margin:5px 0;font-variant-numeric:lining-nums tabular-nums');
    el(row, 'span', label, `font-size:10px;letter-spacing:2px;color:${INK}88`);
    el(row, 'span', val, `font-size:14px;letter-spacing:.6px;color:${colour}`);
    if (extra) el(row, 'span', extra, `font-size:11px;color:${GOOD}`);
  };
  stat(t('sign.level'), String(d.level));
  stat(t('sign.echoesLabel'), String(d.echoes), BRIGHT, d.canLevel ? '▲' : '');
  stat(t('sign.insightLabel'), String(d.insight), ACCENT);
  if (d.stones > 0) stat(t('sign.stonesLabel'), String(d.stones), GOLD);
  stat(t('sign.mind'), `${t(`mind.${d.band}` as Key)} ${d.sanity}`, BAND_COLOURS[d.band]);
  el(box, 'div', '', `height:1px;margin:13px 0 10px 44px;background:linear-gradient(270deg,${ACCENT}55,transparent)`);
  el(box, 'div', t('arms.title'), `font-size:10px;letter-spacing:2.4px;color:${INK}77;margin-bottom:3px`);
  el(box, 'div', `${d.weapon}  ·  ${d.revolver}`, `font-size:13px;color:${BRIGHT};opacity:.92`);
  if (d.relics.length) el(box, 'div', d.relics.join('  ·  '), `font-size:12px;font-style:italic;color:${INK}99;margin-top:4px;line-height:1.4`);
  return box;
}
