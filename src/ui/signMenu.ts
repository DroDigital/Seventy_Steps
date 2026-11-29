/**
 * The Elder Sign's menu (spec §3D), opened by resting at one: spend Echoes on a level of Vigour,
 * Endurance or Might (playtest round 4) and insight on Resolve or a Draught; set star-stones into a
 * weapon (round 12) and move them from one weapon to another (signMove.ts); choose the two relics to wear (signRelics.ts); travel to any Elder Sign
 * found, chosen by region and then by name (playtest round 12: one list grew past forty); at the hub's
 * Sleeper's Sign, descend the Seventy Steps into the Dreamlands. At the Court's, once Azathoth
 * slumbers, the menu says where the silver key and the tall man wait: the endings are done in the
 * world (systems/finale.ts). A menu screen (menuKit.ts: mouse, keys or pad; E or Esc leaves); the
 * investigator takes no input while it is open.
 */

import { getRegion } from '../data/regions';
import { DESCENT_LINE } from '../data/loreLines';
import { PLAYER_MOVES } from '../data/moves';
import { DEFAULT_DIFFICULTY, GUN, LEVELS, MEASURE, REINFORCE, UPGRADES, type UpgradeId } from '../data/tuning';
import { WEAPONS } from '../data/weapons';
import { canReinforce, edgeAt, reinforce, reinforceCost, STONE_LEVELS } from '../systems/arms';
import { descentOpen, dream, signBeyondDemo, signPlace, travel } from '../systems/checkpoints';
import { courtEndings } from '../systems/endings';
import { canUpgradeGun, gunCost, gunEdge, upgradeGun } from '../systems/gun';
import type { Game } from '../systems/components';
import { buyUpgrade, upgradeName } from '../systems/insight';
import { closedBy, heldOpen, listed, nextNeed } from '../systems/veil';
import { MEASURE_LEVELS } from '../systems/measure';
import { currentLead } from '../systems/lead';
import { buyLevel, canLevel, LEVEL_IDS, levelName, levelsBought, might, nextLevelCost } from '../systems/levels';
import { boon } from '../systems/relicLoadout';
import { levelGain } from './levelGains';
import { worldLayout, type SignPlace } from '../world/placements';
import { button, createScreen, el, footer, heading, option, tabs, title, type Page } from './menuKit';
import { chips, price, resources, type Chip } from './menuChips';
import { keyLayout } from '../core/bindings';
import { loreSection } from './signLore';
import { moveSection, movePage } from './signMove';
import { relicsTab, slotPage } from './signRelics';
import { relicSlots } from '../systems/keepsakes';
import { mountsTab, refreshMountEntitlement } from './mounts';
import { story, t } from '../core/i18n';
import { MOUNT_TRAVERSAL } from '../data/mounts';

/** What one more level of each of the mind's gives, in words (the body's are in levelGains.ts). */
const GAINS = (): Record<UpgradeId, string> => ({
  resolve: t('gain.resolve', { n: Math.round(UPGRADES.resolve.resist! * 100) }),
  draught: t('gain.draught', { n: UPGRADES.draught.doses ?? 0 }),
});

export interface SignMenu {
  readonly open: boolean;
}

/** `go` makes a long jump under the veil (journeys.ts). */
export function createSignMenu(g: Game, go: (words: string, jump: () => void, line?: string, region?: string) => void): SignMenu {
  const screen = createScreen(3, '#050506cc');
  screen.onClose = () => void (g.player.kneeling = null); // rested at the stone, they rise when the menu is left, not when they next move (round 29)
  const close = (): void => screen.close();
  const journey = (s: SignPlace): void => (close(), go(story(s.name).toUpperCase(), () => travel(g, s.id), undefined, s.region));
  /** The signs found, but the one rested at (and, in the demo, any beyond its realms, from a full game's save), by region in the world's order. */
  const found = (): Map<string, SignPlace[]> => {
    const ow = g.overworld!;
    const regions = new Map<string, SignPlace[]>();
    for (const s of worldLayout().signs) if (ow.discovered.has(s.id) && s.id !== ow.sign && !signBeyondDemo(g, s.id)) regions.set(s.region, [...(regions.get(s.region) ?? []), s]);
    return regions;
  };
  const regionName = (id: string): string => story(getRegion(id)?.name ?? id);

  const TABS = (): string[] => [t('sign.tab.level'), t('sign.tab.weapons'), t('sign.tab.relics'), t('sign.tab.travel'), t('sign.tab.mounts')];
  let tab = 0; // the tab open: Level up again at each rest
  /** What the foot says on each tab until a line is chosen (round 52: one long line about resting stood on all five). */
  const HINTS = (): string[] => [
    // one a tab (2026-11-29: the shards' and the measure's hints stood as entries of their own and moved the Relics, Travel and Mounts tabs' one place on)
    `${t('sign.hint.level')}\n${t('sign.hint.measure', { levels: MEASURE_LEVELS, edge: MEASURE.edge })}`,
    `${t('sign.hint.weapons', { blade: Math.round(REINFORCE.damage * 100), gun: Math.round(GUN.level.damage * 100) })}\n${t('sign.hint.shards', { past: Math.round(REINFORCE.past * 100) })}`,
    t(relicSlots(g) > 2 ? 'sign.hint.relicsThree' : 'sign.hint.relics'),
    found().size ? t('sign.hint.travel') : t('sign.hint.travelNone'),
    `${t('mounts.same')}\n${t('mounts.speeds', { cruise: MOUNT_TRAVERSAL.cruise, gallop: MOUNT_TRAVERSAL.gallop })}`,
  ];

  /** Levels and the mind's upgrades: each row a name and its count, what one more gives (green; a passage it would shut, red) and what it costs, boxed at the right. */
  function grow(panel: HTMLElement): void {
    heading(panel, t('sign.body')).style.margin = '0 0 4px';
    for (const id of LEVEL_IDS) {
      const [bought, full] = [g.player.levels[id], g.player.levels[id] >= LEVELS[id].max];
      const b = option(panel, `${levelName(id)}  ${bought}/${LEVELS[id].max}`, () => (buyLevel(g, id), main.redraw?.()), canLevel(g, id), full ? t('sign.grown', { name: levelName(id) }) : t('sign.noEchoesLevel', { cost: nextLevelCost(g, id), have: g.player.echoes }));
      if (!full) chips(b, [{ text: levelGain(id, bought, boon(g, 'health'), boon(g, 'stamina')), tone: 'good' }]);
      price(b, full ? t('sign.max') : t('sign.echoes', { n: nextLevelCost(g, id) }), full ? 'max' : canLevel(g, id) ? 'ok' : 'no');
    }
    heading(panel, t('sign.mind')).style.margin = '12px 0 4px';
    const read = g.overworld?.read;
    const open = heldOpen(g.mind.insight, read);
    if (open.length) el(panel, 'div', open.length === 1 ? t('sign.held1') : t('sign.heldN', { n: open.length }), 'opacity:.6;font-size:12px;line-height:1.5;padding:0 14px 4px');
    const next = nextNeed(g.mind.insight, read); // what the nearest thing still hidden wants (2026-11-29: the deep passages want much, and it is held, not paid)
    if (next !== undefined && g.mind.insight > 0) el(panel, 'div', t('sign.wants', { need: next, n: g.mind.insight }), 'opacity:.6;font-size:12px;line-height:1.5;padding:0 14px 4px');
    for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
      const u = UPGRADES[id];
      const level = g.mind.upgrades[id];
      const full = level >= u.max;
      const can = !full && g.mind.insight >= u.cost;
      const shut = can ? closedBy(g.mind.insight, u.cost, read) : [];
      const costs = shut.length ? t(shut.length === 1 ? 'sign.shuts1' : 'sign.shutsN', { cost: u.cost, list: listed(shut, 3) }) : '';
      const b = option(panel, `${upgradeName(id)}  ${level}/${u.max}`, () => (buyUpgrade(g, id), main.redraw?.()), can, full ? t('sign.grown', { name: upgradeName(id) }) : t('sign.noInsight', { cost: u.cost, have: g.mind.insight }), costs);
      const list: Chip[] = [{ text: GAINS()[id], tone: 'good' }];
      if (shut.length) list.push({ text: shut.length === 1 ? t('sign.shutsChip1') : t('sign.shutsChipN', { n: shut.length }), tone: 'bad' });
      chips(b, list);
      price(b, full ? t('sign.max') : t('sign.insight', { n: u.cost }), full ? 'max' : can ? 'ok' : 'no');
    }
    loreSection(panel, g, () => main.redraw?.()); // what insight is for once the Mind is grown (round 61)
  }

  /** Star-stones set into the weapons owned, and the revolver, a level at a time (round 12; round 38: a tab, no longer a page of its own). Round 52: each row says what the next level does, in green, and its cost in star-stones, boxed at the right. */
  function arms(panel: HTMLElement): void {
    const [level, cost] = [g.player.gun, gunCost(g)];
    const shot = (n: number): number => Math.round(PLAYER_MOVES.shoot.shot.damage * might(g, g.player.id) * gunEdge(n));
    const whole = (n: number): number => GUN.reach.near + n * GUN.level.reach;
    const [lacks, stones] = [(n: number): string => t('sign.noStones', { cost: n, have: g.player.stones }), (n: number): string => `${n} ★`];
    const gun = option(panel, cost === undefined ? `${t('sign.revolver')}  +${level}` : `${t('sign.revolver')}  +${level} → +${level + 1}`, () => (upgradeGun(g), main.redraw?.()), canUpgradeGun(g), cost === undefined ? t('sign.gunFull') : lacks(cost));
    if (cost !== undefined) chips(gun, [{ text: t('sign.shot', { a: shot(level), b: shot(level + 1) }), tone: 'good' }, { text: t('sign.reach', { a: whole(level), b: whole(level + 1) }), tone: 'good' }]);
    price(gun, cost === undefined ? t('sign.max') : stones(cost), cost === undefined ? 'max' : canUpgradeGun(g) ? 'ok' : 'no');
    for (const id of g.player.arms) {
      const level = g.player.reinforced[id];
      const cost = reinforceCost(g, id);
      const light = (n: number): number => Math.round((WEAPONS[id].moves.light1?.hit?.damage ?? 0) * might(g, g.player.id) * edgeAt(n));
      const want = cost === undefined ? t('sign.reinforced', { name: story(WEAPONS[id].name) }) : cost.shards ? t('sign.noShards', { have: g.player.shards }) : lacks(cost.stones); // (2026-11-29: past the fifth, a shard of the Trapezohedron)
      const b = option(panel, cost === undefined ? `${story(WEAPONS[id].name)}  +${level}` : `${story(WEAPONS[id].name)}  +${level} → +${level + 1}`, () => (reinforce(g, id), main.redraw?.()), canReinforce(g, id), want);
      if (cost !== undefined) chips(b, [{ text: t('sign.light', { a: light(level), b: light(level + 1) }), tone: 'good' }]);
      price(b, cost === undefined ? t('sign.max') : cost.shards ? t('sign.shardPrice', { n: cost.shards }) : stones(cost.stones), cost === undefined ? 'max' : canReinforce(g, id) ? 'ok' : 'no');
    }
    moveSection(panel, g, (from) => screen.show(movePage(g, from, () => screen.show(main))));
  }

  /** The regions with signs found: one line each rather than every sign in one long list (round 12). */
  function travelTab(panel: HTMLElement): void {
    const regions = found();
    if (!regions.size) return void el(panel, 'div', t('sign.noSigns'), 'opacity:.6;line-height:1.5;padding:0 14px');
    for (const [region, signs] of regions) {
      if (signs.length === 1) button(panel, `${regionName(region)}  ·  ${story(signs[0].name)}`, () => journey(signs[0]));
      else button(panel, `${regionName(region)}  ·  ${t('sign.signs', { n: signs.length })}  ›`, () => screen.show(regionPage(region)));
    }
  }

  const pinned = (panel: HTMLElement): HTMLElement => {
    const box = el(panel, 'div');
    box.dataset.pin = ''; // stays above the tabs' body
    return box;
  };

  function build(panel: HTMLElement): void {
    const ow = g.overworld!;
    const here = signPlace(ow.sign);
    panel.dataset.body = '366';
    title(panel, (here ? story(here.name) : t('sign.elderSign')).toUpperCase());
    const lead = [g.player.cycle ? t('sign.journey', { n: g.player.cycle + 1 }) : '', g.player.difficulty === DEFAULT_DIFFICULTY ? '' : t(`diff.${g.player.difficulty}.name`).toUpperCase()].filter(Boolean).join('  ·  ');
    resources(panel, [
      { label: t('sign.level'), value: levelsBought(g) + 1 },
      { label: t('sign.echoesLabel'), value: g.player.echoes, hot: tab === 0 },
      { label: t('sign.insightLabel'), value: g.mind.insight, hot: tab === 0 },
      { label: t('sign.stonesLabel'), value: g.player.stones, hot: tab === 1 },
      ...(g.player.shards || Object.values(g.player.reinforced).some((n) => n >= STONE_LEVELS) ? [{ label: t('sign.shardsLabel'), value: g.player.shards, hot: tab === 1 }] : []), // (2026-11-29: once one is carried, or a weapon has its fifth level)
    ], lead);
    const next = currentLead(g)?.text; // what the story asks next: a resting place is where it is thought of (round 38)
    if (next) {
      const line = el(panel, 'div', t('sign.next', { text: next }), `margin:-6px 14px 10px;text-align:center;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.7`);
      [line.title, line.dataset.pin] = [next, ''];
    }
    if (!__DEMO__ && courtEndings(g, ow.sign).length) {
      const box = pinned(panel);
      heading(box, t('sign.court')).style.marginTop = '0';
      el(box, 'div', t('sign.courtLine'), 'opacity:.75;margin:4px 14px 8px;font-size:13px;line-height:1.45');
    }
    if (here?.dream) {
      const box = pinned(panel);
      heading(box, t('sign.sleeper')).style.marginTop = '0';
      if (descentOpen(g) && g.demo) el(box, 'div', t('demo.closed'), 'opacity:.6;margin:4px 0 8px;font-size:13px'); // the stair leads out of the demo (round 56)
      else if (descentOpen(g)) button(box, t('sign.descend'), () => (close(), go(t('sign.descendCard'), () => dream(g), story(DESCENT_LINE))));
      else el(box, 'div', t('sign.stairShut'), 'opacity:.6;margin:4px 0 8px;font-size:13px');
    }
    tabs(panel, TABS(), tab, (i) => ((tab = i), main.redraw?.()), main);
    if (tab === 0) grow(panel);
    else if (tab === 1) arms(panel);
    else if (tab === 2) relicsTab(panel, g, (slot) => screen.show(slotPage(g, slot, () => screen.show(main))));
    else if (tab === 3) travelTab(panel);
    else mountsTab(panel, g, () => main.redraw?.());
    footer(panel, HINTS()[tab], close);
  }

  // E and Esc leave without reaching the game (E would rest again at once).
  const main: Page = {
    build,
    back: close,
    get backKeys() {
      return [keyLayout.interact];
    },
  };
  const regionPages = new Map<string, Page>(); // one each, so coming back finds the focus where it was
  const regionPage = (region: string): Page => {
    let p = regionPages.get(region);
    if (!p) {
      const page: Page = {
        back: () => screen.show(main),
        build(panel) {
          title(panel, regionName(region).toUpperCase());
          for (const s of found().get(region) ?? []) button(panel, story(s.name), () => journey(s));
          footer(panel, '', page.back);
        },
      };
      regionPages.set(region, (p = page));
    }
    return p;
  };

  g.events.on('Rested', () => {
    g.sheltered = true; // at once: this menu opens within the step that rests here, so the rest of that step holds the investigator safe too
    tab = 0;
    screen.show(main);
    void refreshMountEntitlement(g).then(() => { if (screen.open) main.redraw?.(); });
  });
  return {
    get open() {
      return screen.open;
    },
  };
}
