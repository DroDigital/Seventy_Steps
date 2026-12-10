/**
 * The Investigator Dossier shown on the right third of the full-viewport Pause Menu (Obsidian Veil):
 * clean two-line realm & night watch, active lead, live survival condition (Health, Sanity, Reagent,
 * Laudanum, Revolver), progression counters, and equipped arms & relics.
 */

import { story, t } from '../core/i18n';
import type { Key } from '../data/lang';
import { getRegion } from '../data/regions';
import { RELICS } from '../data/relics';
import { GUN, SANITY, SIM } from '../data/tuning';
import { WEAPONS } from '../data/weapons';
import { hourOf, phaseOf } from '../systems/clock';
import type { Band, Game } from '../systems/components';
import { currentLead } from '../systems/lead';
import { canLevel, LEVEL_IDS, levelsBought } from '../systems/levels';
import { slotsOf } from '../systems/relics';
import { regionAt } from '../world/worldMap';
import { HOUR_LABEL } from './hourCards';
import { BLOOD, GOLD } from './hudKit';
import { ACCENT, BRIGHT, GOOD, INK, el } from './menuParts';

const BAND_COLOURS: Record<Band, string> = { lucid: '#5f94b8', uneasy: '#8690c8', fractured: '#9c66c2', unmoored: '#b04a82' };

export interface PauseLedger {
  place: string;
  watch: string;
  lead: string;
  hp: number;
  hpMax: number;
  reagent: number;
  reagentMax: number;
  laudanum: number;
  ammo: number;
  rounds: number;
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

/** Reads a live snapshot of the investigator's survival & progression state for the pause dossier. */
export function readPauseLedger(g: Game): PauseLedger {
  const pos = g.ecs.c.transform.get(g.player.id)?.pos;
  const h = g.ecs.c.health.get(g.player.id);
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
    hp: Math.max(0, Math.round(h?.hp ?? 0)),
    hpMax: Math.max(1, Math.round(h?.max ?? 1)),
    reagent: g.player.reagent,
    reagentMax: g.player.reagentMax,
    laudanum: g.player.laudanum,
    ammo: g.player.ammo,
    rounds: g.player.rounds,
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

/** Renders the right-anchored borderless Investigator Dossier into `parent`. */
export function renderPauseLedger(parent: HTMLElement, d: PauseLedger): HTMLElement {
  const box = el(parent, 'div');
  box.className = 'pause-ledger';

  // Deliberately stacked Realm + Watch so long place names never orphan a word
  if (d.place) el(box, 'div', d.place, `font-size:13px;font-weight:600;letter-spacing:2.8px;color:${GOLD};text-shadow:0 1px 3px #000c`);
  if (d.watch) el(box, 'div', d.watch, `font-size:11px;font-weight:600;letter-spacing:2.8px;color:${INK}a8;margin-top:3px`);
  el(box, 'div', '', `height:1px;margin:10px 0 12px 48px;background:linear-gradient(270deg,${GOLD}77,transparent)`);

  if (d.lead) {
    const lead = el(box, 'div', d.lead, `font-size:14px;font-style:italic;line-height:1.5;color:${BRIGHT}f2;margin-bottom:16px;text-shadow:0 1px 3px #000b`);
    lead.title = d.lead;
  }

  // Live Survival Condition (Health + Sanity mini bars & consumables)
  const miniBar = (label: string, text: string, pct: number, colour: string): void => {
    const wrap = el(box, 'div', '', 'margin:8px 0');
    const row = el(wrap, 'div', '', 'display:flex;justify-content:flex-end;align-items:baseline;gap:10px;font-variant-numeric:lining-nums tabular-nums');
    el(row, 'span', label, `font-size:11px;font-weight:600;letter-spacing:1.8px;color:${INK}a6`);
    el(row, 'span', text, `font-size:12.5px;font-weight:600;letter-spacing:.8px;color:${colour}`);
    const track = el(wrap, 'div', '', 'margin-left:auto;width:168px;height:4px;margin-top:3px;background:rgba(255,255,255,.09);clip-path:polygon(4px 0,100% 0,100% 100%,0 100%)');
    el(track, 'div', '', `margin-left:auto;height:100%;width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%;background:${colour}`);
  };
  miniBar(t('sign.body'), `${d.hp} / ${d.hpMax}`, (100 * d.hp) / d.hpMax, d.hp / d.hpMax < 0.35 ? '#e06955' : BLOOD);
  miniBar(t('sign.mind'), `${t(`mind.${d.band}` as Key)} ${d.sanity}`, (100 * d.sanity) / SANITY.max, BAND_COLOURS[d.band]);
  const supplies = `font-size:11px;font-weight:600;letter-spacing:1.2px;color:${INK}b0;font-variant-numeric:lining-nums tabular-nums`;
  el(box, 'div', `${t('hud.reagent')} ${d.reagent}/${d.reagentMax}  ·  ${t('mind.laudanum', { n: d.laudanum })}`, `${supplies};margin-top:8px`);
  el(box, 'div', t('arms.gun', { level: '', ammo: d.ammo, chamber: GUN.chamber, spare: d.rounds }), `${supplies};margin-top:3px`);

  el(box, 'div', '', `height:1px;margin:14px 0 11px 64px;background:linear-gradient(270deg,${ACCENT}48,transparent)`);

  // Progression & currencies
  const stat = (label: string, val: string, colour: string = BRIGHT, extra = ''): void => {
    const row = el(box, 'div', '', 'display:flex;justify-content:flex-end;align-items:baseline;gap:10px;margin:4px 0;font-variant-numeric:lining-nums tabular-nums');
    el(row, 'span', label, `font-size:11px;font-weight:600;letter-spacing:1.8px;color:${INK}a8`);
    el(row, 'span', val, `font-size:14.5px;font-weight:600;letter-spacing:.5px;color:${colour}`);
    if (extra) el(row, 'span', extra, `font-size:11px;font-weight:600;color:${GOOD}`);
  };
  stat(t('sign.level'), String(d.level));
  stat(t('sign.echoesLabel'), String(d.echoes), BRIGHT, d.canLevel ? '▲' : '');
  stat(t('sign.insightLabel'), String(d.insight), ACCENT);
  if (d.stones > 0) stat(t('sign.stonesLabel'), String(d.stones), GOLD);

  el(box, 'div', '', `height:1px;margin:14px 0 10px 72px;background:linear-gradient(270deg,${ACCENT}38,transparent)`);
  el(box, 'div', t('arms.title'), `font-size:11px;font-weight:600;letter-spacing:2.2px;color:${INK}9c;margin-bottom:3px`);
  el(box, 'div', `${d.weapon}  ·  ${d.revolver}`, `font-size:13.5px;color:${BRIGHT}f0`);
  if (d.relics.length) el(box, 'div', d.relics.join('  ·  '), `font-size:12.5px;font-style:italic;color:${INK}b0;margin-top:4px;line-height:1.45`);
  return box;
}
