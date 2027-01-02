/**
 * The investigator as they stand, at the right of the pause menu (Obsidian Veil; drawn anew on 2026-12-23): where they are and at what hour,
 * the next thing to do, their figure with the weapon in hand, health and sanity, what they carry, and the relics worn; and the quiet
 * figure at the end of each line of the menu itself (how much of the realm is charted, how many quests are open).
 */

import { grouped, story, t } from '../core/i18n';
import { ACHIEVEMENT_IDS } from '../data/achievements';
import type { Key } from '../data/lang';
import { getRegion } from '../data/regions';
import { RELICS, type RelicId } from '../data/relics';
import { GUN, SANITY, SIM } from '../data/tuning';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { hourOf, phaseOf } from '../systems/clock';
import { asItBurns } from '../render/lanternLife';
import type { Band, Game } from '../systems/components';
import { realmShare } from '../systems/exploration';
import { newFinds } from '../systems/finds';
import { currentLead, underway } from '../systems/lead';
import { canLevel, LEVEL_IDS, levelsBought } from '../systems/levels';
import { loadRecords } from '../systems/records';
import { slotsOf } from '../systems/relics';
import type { SaveStore } from '../systems/save';
import { realmOf } from '../world/mapData';
import { realmAt } from '../world/worldMap';
import { HOUR_LABEL } from './hourCards';
import { BLOOD } from './hudKit';
import { icon, picture, warmArt } from './leafArt';
import { box, el, titled } from './menuParts';
import type { PauseFacts } from './pauseMenu';
import { SIGNS, type SignName } from './signs';
import { sharpness } from './uiScale';

const BAND_COLOURS: Record<Band, string> = { lucid: '#5f94b8', uneasy: '#8690c8', fractured: '#9c66c2', unmoored: '#b04a82' };
const HELD_ICON = 34; // the height of what is carried beside its name, in pixels
const WARM_EVERY = 1500; // ms between looks at whether what is held has changed (`keepWarm`)
const LOW = 0.35; // the share of health under which its bar goes to the colour of a warning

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
  silver: number;
  silvered: boolean;
  level: number;
  echoes: number;
  canLevel: boolean;
  insight: number;
  stones: number;
  band: Band;
  sanity: number;
  weaponId: WeaponId;
  weapon: string;
  revolver: string;
  relics: RelicId[];
}

/** Reads a live snapshot of the investigator's survival & progression state for the pause dossier. */
export function readPauseLedger(g: Game): PauseLedger {
  const pos = g.ecs.c.transform.get(g.player.id)?.pos;
  const h = g.ecs.c.health.get(g.player.id);
  const regId = g.overworld?.region ?? (pos ? realmAt(pos.x, pos.z)?.id : undefined);
  const place = regId ? story(getRegion(regId)?.name ?? regId) : '';
  const watch = g.overworld ? t(HOUR_LABEL[hourOf(phaseOf(g.frame / SIM.hz))]) : '';
  const wId = g.player.weapon;
  const wLvl = g.player.reinforced[wId] ?? 0;
  const weapon = `${story(WEAPONS[wId].name)}${wLvl ? ` +${wLvl}` : ''}`;
  const revolver = `${t('sign.revolver')}${g.player.gun ? ` +${g.player.gun}` : ''}`;
  const relics = slotsOf(g).filter((r) => r !== null);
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
    silver: g.player.silver,
    silvered: g.player.silvered,
    level: levelsBought(g) + 1,
    echoes: g.player.echoes,
    canLevel: LEVEL_IDS.some((id) => canLevel(g, id)),
    insight: g.mind.insight,
    stones: g.player.stones,
    band: g.mind.band,
    sanity: Math.ceil(g.mind.sanity),
    weaponId: wId,
    weapon,
    revolver,
    relics,
  };
}

/** Lays the investigator's figure and what is known of them beside the pause menu's lines; returns the two, to come in after them. */
export function pauseDossier(stage: HTMLElement, g: Game): HTMLElement[] {
  const d = readPauseLedger(g);
  const figure = picture(stage, { kind: 'figure', weapon: d.weaponId, burns: asItBurns(g) });
  figure.classList.add('pause-figure');
  const page = box(stage, 'pause-ledger');
  if (d.watch) box(page, 'kicker', d.watch);
  if (d.place) box(page, '', d.place, 'h2');
  if (d.lead) box(page, 'prose', d.lead);

  const bars = box(page, 'stats');
  const bar = (label: string, value: string, share: number, colour: string, said = ''): void => {
    const row = box(bars, '');
    const line = box(row, 'line');
    const name = el(line, 'span', label);
    if (said) el(name, 'i', said, `margin-left:9px;font-style:italic;font-weight:400;color:${colour};filter:brightness(1.35)`);
    el(line, 'b', value);
    el(box(row, 'stat-bar'), 'i', '', `width:${(100 * Math.max(0, Math.min(1, share))).toFixed(1)}%;background:${colour}`);
  };
  bar(t('stat.health'), `${grouped(d.hp)} / ${grouped(d.hpMax)}`, d.hp / d.hpMax, d.hp / d.hpMax < LOW ? '#e06955' : BLOOD);
  bar(t('stat.sanity'), `${d.sanity}`, d.sanity / SANITY.max, BAND_COLOURS[d.band], titled(t(`mind.${d.band}` as Key)));

  const grid = box(page, 'pause-figures');
  const figureOf = (sign: SignName, value: string, name: string, kind = ''): void => {
    const cell = box(grid, kind);
    box(cell, 'mark', SIGNS[sign], 'span');
    el(cell, 'b', value);
    box(cell, 'what', name, 'span');
  };
  figureOf('reagent', `${d.reagent} / ${d.reagentMax}`, titled(t('hud.reagent')));
  figureOf('laudanum', String(d.laudanum), t('carry.laudanum'));
  const spares = { n: d.rounds, s: d.silver };
  figureOf('rounds', `${d.ammo} / ${GUN.chamber}`, d.silvered ? t('carry.silvered', spares) : d.silver > 0 ? t('carry.spareSilver', spares) : t('carry.spare', { n: d.rounds }));
  figureOf('stone', String(d.stones), titled(t('sign.stonesLabel').replace(/^[^\p{L}]+/u, '')));
  figureOf('elder', String(d.level), titled(t('sign.level')));
  figureOf('insight', String(d.insight), titled(t('sign.insightLabel')));
  figureOf('echo', grouped(d.echoes), d.canLevel ? t('carry.canLevel') : titled(t('sign.echoesLabel')), d.canLevel ? 'across hot' : 'across');

  const held = box(page, 'pause-held');
  const line = (id: string, name: string): void => {
    const row = box(held, '');
    row.append(icon(id, false, HELD_ICON));
    el(row, 'span', name);
  };
  line(d.weaponId, d.weapon);
  line('gun', d.revolver);
  for (const id of d.relics) line(id, story(RELICS[id].name));
  return [figure, page];
}

/**
 * Makes the menu's pictures ready before it is opened (2026-12-25): the figure with the weapon in hand and the small pictures of what is
 * carried, each built from its model the first time it is shown, which held the menu's first frame. One in each idle moment, and again
 * whenever another weapon or relic is taken up. Without idle callbacks (Safari) they are made as they are asked for, as before.
 */
export function keepWarm(g: Game): void {
  if (typeof requestIdleCallback !== 'function') return;
  const queue: (() => unknown)[] = [];
  let known = '';
  const next = async (): Promise<void> => {
    try {
      await queue[0]?.(); // (it keeps its place until it is done: `look` begins the next only where none is under way)
    } finally {
      queue.shift();
      if (queue.length) requestIdleCallback(() => void next());
    }
  };
  const look = (): void => {
    const ids = [g.player.weapon, 'gun', ...slotsOf(g).filter((r) => r !== null)];
    const held = `${ids.join()}|${sharpness()}`;
    if (held === known) return;
    known = held;
    const idle = !queue.length;
    queue.push(...warmArt(g.player.weapon).slice(0, 1), ...ids.map((id) => () => void icon(id, false, HELD_ICON)));
    if (idle) requestIdleCallback(() => void next());
  };
  look();
  setInterval(look, WARM_EVERY);
}

/** What stands at the end of the pause menu's lines: how far each thing has come. */
export function pauseFacts(g: Game, store: SaveStore | null, companion: boolean): PauseFacts {
  const ow = g.overworld;
  const seen = ow?.region ? realmShare(ow.explored, realmOf(ow.region)) : null; // (as the map says of it)
  const open = underway(g);
  return {
    map: seen === null ? '' : seen >= 0.005 ? t('pause.charted', { n: Math.round(100 * seen) }) : t('map.surveyBegun'),
    journal: open ? t('pause.open', { n: open }) : '',
    achievements: `${loadRecords(store).achievements.length} / ${ACHIEVEMENT_IDS.length}`,
    coop: companion ? t('pause.withYou') : '',
    news: newFinds(g),
  };
}
