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
import { DEFAULT_DIFFICULTY, GUN, LEVELS, UPGRADES, type UpgradeId } from '../data/tuning';
import { WEAPONS } from '../data/weapons';
import { canReinforce, edgeAt, reinforce, reinforceCost, STONE_LEVELS } from '../systems/arms';
import { descentOpen, dream, signBeyondDemo, signPlace, travel } from '../systems/checkpoints';
import { COURT_SIGN, courtOpen, ended } from '../systems/endings';
import { signBook } from '../systems/bookWords';
import { sayName } from '../systems/byHand';
import { roadLead } from '../systems/roadLead';
import { courtEndings, noWayYet } from '../systems/roads';
import { canUpgradeGun, gunCost, gunEdge, upgradeGun } from '../systems/gun';
import type { Game } from '../systems/components';
import { buyUpgrade, upgradeName } from '../systems/insight';
import { closedBy, heldOpen, listed, nextNeed } from '../systems/veil';
import { currentLead } from '../systems/lead';
import { buyLevel, canLevel, LEVEL_IDS, levelName, levelsBought, might, nameHurt, nextLevelCost } from '../systems/levels';
import { boon } from '../systems/relicLoadout';
import { slotsOf } from '../systems/relics';
import { levelGain } from './levelGains';
import { worldLayout, type SignPlace } from '../world/placements';
import { epigraphKey } from '../data/regionEpigraphs';
import { button, createScreen, footer, heading, option, tabs, title, type Page } from './menuKit';
import { box, columns, marked, pictured } from './menuParts';
import { chips, count, meter, price, resources, type Chip } from './menuChips';
import { igniteRow } from './menuFx';
import { icon } from './leafArt';
import { plateIcon, plateOf, regionPlate } from './plates';
import type { ReadFirst } from './readEntry';
import { SIGNS, type SignName } from './signs';
import { keyLayout } from '../core/bindings';
import { bodyInspect, createInspector, gunInspect, mindInspect, tagInspect, weaponInspect, type InspectSpec } from './signInspector';
import { loreSection } from './signLore';
import { moveSection, movePage } from './signMove';
import { roadNow, roadRow } from './signRoadPage';
import { relicSpec, relicsTab, slotPage } from './signRelics';
import { mountSpec, mountsTab, refreshMountEntitlement } from './mounts';
import { grouped, story, t } from '../core/i18n';

/** Each level's own sign, before its name. */
const LEVEL_SIGN: Readonly<Record<(typeof LEVEL_IDS)[number] | UpgradeId, SignName>> = { vigour: 'body', endurance: 'breath', might: 'might', resolve: 'lantern', draught: 'laudanum' };

/** A choice with its picture or its sign, and what it says of itself beside that. */
const withSign = (b: HTMLButtonElement, name: SignName): HTMLButtonElement => (marked(b, SIGNS[name]), b);

/** What one more level of each of the mind's gives, in words (the body's are in levelGains.ts). */
const GAINS = (): Record<UpgradeId, string> => ({
  resolve: t('gain.resolve', { n: Math.round(UPGRADES.resolve.resist! * 100) }),
  draught: t('gain.draught', { n: UPGRADES.draught.doses ?? 0 }),
});

export interface SignMenu {
  readonly open: boolean;
}

/** `go` makes a long jump under the veil (journeys.ts); `first`: what is read before the menu opens, if there is anything (ui/readEntry.ts). */
export function createSignMenu(g: Game, go: (words: string, jump: () => void, line?: string, region?: string) => void, first: ReadFirst = () => false): SignMenu {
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
  let pulseKey = ''; // row key to ignite after a purchase redraw

  const afterPurchase = (key: string): void => {
    pulseKey = key;
    screen.pulse?.();
    main.redraw?.();
  };

  /** Levels and the mind's upgrades: each row a name and how far it has come, what one more gives (green; a passage it would shut, red) and what it costs, at the right. */
  function grow(panel: HTMLElement): void {
    heading(panel, t('sign.body'));
    for (const id of LEVEL_IDS) {
      const [bought, full] = [g.player.levels[id], g.player.levels[id] >= LEVELS[id].max];
      const b = option(panel, levelName(id), () => (buyLevel(g, id), afterPurchase(`lvl:${id}`)), canLevel(g, id), full ? t('sign.grown', { name: levelName(id) }) : t('sign.noEchoesLevel', { cost: grouped(nextLevelCost(g, id)), have: grouped(g.player.echoes) }));
      b.dataset.ignite = `lvl:${id}`;
      count(b, bought, LEVELS[id].max);
      withSign(b, LEVEL_SIGN[id]);
      if (!full) chips(b, [{ text: levelGain(id, bought, boon(g, 'health') * nameHurt(g), boon(g, 'stamina')), tone: 'good' }]);
      meter(b, bought / LEVELS[id].max);
      price(b, full ? t('sign.max') : t('sign.echoes', { n: grouped(nextLevelCost(g, id)) }), full ? 'max' : canLevel(g, id) ? 'ok' : 'no');
      tagInspect(b, bodyInspect(g, id, bought, full));
    }
    heading(panel, t('sign.mind'));
    const read = g.overworld?.read;
    const open = heldOpen(g.mind.insight, read);
    const next = nextNeed(g.mind.insight, read);
    const holds = [open.length ? (open.length === 1 ? t('sign.held1') : t('sign.heldN', { n: open.length })) : '', next !== undefined && g.mind.insight > 0 ? t('sign.wants', { need: next, n: g.mind.insight }) : ''].filter(Boolean).join(' '); // what insight does by being held: said on the leaf of whatever would spend it
    for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
      const u = UPGRADES[id];
      const level = g.mind.upgrades[id];
      const full = level >= u.max;
      const can = !full && g.mind.insight >= u.cost;
      const shut = can ? closedBy(g.mind.insight, u.cost, read) : [];
      const costs = shut.length ? t(shut.length === 1 ? 'sign.shuts1' : 'sign.shutsN', { cost: u.cost, list: listed(shut, 3) }) : '';
      const b = option(panel, upgradeName(id), () => (buyUpgrade(g, id), afterPurchase(`mind:${id}`)), can, full ? t('sign.grown', { name: upgradeName(id) }) : t('sign.noInsight', { cost: u.cost, have: g.mind.insight }));
      b.dataset.ignite = `mind:${id}`;
      count(b, level, u.max);
      withSign(b, LEVEL_SIGN[id]);
      const list: Chip[] = full ? [] : [{ text: GAINS()[id], tone: 'good' }];
      if (shut.length) list.push({ text: shut.length === 1 ? t('sign.shutsChip1') : t('sign.shutsChipN', { n: shut.length }), tone: 'bad' });
      chips(b, list);
      meter(b, level / u.max);
      price(b, full ? t('sign.max') : t('sign.insight', { n: u.cost }), full ? 'max' : can ? 'ok' : 'no');
      tagInspect(b, mindInspect(g, id, level, full, can, holds, costs));
    }
    loreSection(panel, g, () => afterPurchase('lore')); // what insight is for once the Mind is grown (round 61)
  }

  /** Star-stones set into the weapons owned, and the revolver, a level at a time. */
  function arms(panel: HTMLElement): void {
    const [level, cost] = [g.player.gun, gunCost(g)];
    const shot = (n: number): number => Math.round(PLAYER_MOVES.shoot.shot.damage * might(g, g.player.id) * gunEdge(n));
    const whole = (n: number): number => GUN.reach.near + n * GUN.level.reach;
    const [lacks, stones] = [(n: number): string => t('sign.noStones', { cost: n, have: g.player.stones }), (n: number): string => `${n} ★`];
    const set = (b: HTMLElement, now: number, more: boolean): void => count(b, more ? `+${now} → +${now + 1}` : `+${now}`);
    const gun = option(panel, t('sign.revolver'), () => (upgradeGun(g), afterPurchase('arm:gun')), canUpgradeGun(g), cost === undefined ? t('sign.gunFull') : lacks(cost));
    gun.dataset.ignite = 'arm:gun';
    set(gun, level, cost !== undefined);
    pictured(gun, icon('gun'));
    if (cost !== undefined) chips(gun, [{ text: t('sign.shot', { a: shot(level), b: shot(level + 1) }), tone: 'good' }, { text: t('sign.reach', { a: grouped(whole(level)), b: grouped(whole(level + 1)) }), tone: 'good' }]);
    price(gun, cost === undefined ? t('sign.max') : stones(cost), cost === undefined ? 'max' : canUpgradeGun(g) ? 'ok' : 'no');
    tagInspect(gun, gunInspect(g, level, cost !== undefined));
    for (const id of g.player.arms) {
      const w = WEAPONS[id];
      const wLvl = g.player.reinforced[id];
      const wCost = reinforceCost(g, id);
      const light = (n: number): number => Math.round((w.moves.light1?.hit?.damage ?? 0) * might(g, g.player.id) * edgeAt(n));
      const want = wCost === undefined ? t('sign.reinforced', { name: story(w.name) }) : wCost.shards ? t('sign.noShards', { have: g.player.shards }) : lacks(wCost.stones);
      const b = option(panel, story(w.name), () => (reinforce(g, id), afterPurchase(`arm:${id}`)), canReinforce(g, id), want);
      b.dataset.ignite = `arm:${id}`;
      set(b, wLvl, wCost !== undefined);
      pictured(b, icon(id));
      if (wCost !== undefined) chips(b, [{ text: t('sign.light', { a: light(wLvl), b: light(wLvl + 1) }), tone: 'good' }]);
      price(b, wCost === undefined ? t('sign.max') : wCost.shards ? t('sign.shardPrice', { n: wCost.shards }) : stones(wCost.stones), wCost === undefined ? 'max' : canReinforce(g, id) ? 'ok' : 'no');
      tagInspect(b, weaponInspect(g, id, wLvl, wCost !== undefined));
    }
    moveSection(panel, g, (from) => screen.show(movePage(g, from, () => screen.show(main))));
  }

  /** The regions with signs found: one line each rather than every sign in one long list (round 12). */
  function travelTab(panel: HTMLElement): void {
    const regions = found();
    if (!regions.size) return void box(panel, 'prose', t('sign.noSigns'));
    for (const [region, signs] of regions) {
      const only = signs.length === 1 ? signs[0]! : undefined;
      const b = only ? button(panel, regionName(region), () => journey(only), true, '', story(only.name)) : button(panel, regionName(region), () => screen.show(regionPage(region)), true, '', t('sign.signs', { n: signs.length }));
      pictured(b, plateIcon(signs[0]!.id));
      if (!only) box(b, 'go', '›', 'span');
      const line = epigraphKey(region);
      tagInspect(b, {
        kicker: only ? t('sign.elderSign') : t('sign.signs', { n: signs.length }),
        title: regionName(region),
        subtitle: only ? story(only.name) : undefined,
        art: { kind: 'plate', src: only ? plateOf(only.id) : regionPlate(region) },
        note: only ? undefined : signs.map((s) => story(s.name)).join('  ·  '),
        quote: line ? t(line) : undefined,
      });
    }
  }

  /** What stands over the tabs, whichever is open: a stone that does more than its fellows. */
  const pinned = (panel: HTMLElement, name = ''): HTMLElement => {
    const place = box(panel, 'call');
    place.dataset.pin = '';
    if (name) heading(place, name);
    return place;
  };

  /** What the Court's own sign says of the ways out: while Azathoth is awake, that nothing is ready for afterwards (if nothing is); then which of the Court's two can be had, and how; or that the key does not turn yet, and what comes first of what is wanting, unless the foot of the page says that already. */
  const courtLine = (): string | null => {
    if (g.overworld?.sign !== COURT_SIGN || ended(g)) return null;
    if (!courtOpen(g)) return noWayYet(g) ? t('sign.courtBefore') : null;
    const open = courtEndings(g, COURT_SIGN);
    if (open.length) return open.map((id) => t(id === 'herald' ? 'sign.courtHerald' : 'sign.courtSeal')).join(' ');
    const first = roadLead(g).text;
    if (first === currentLead(g)?.text) return t('sign.courtNone');
    const here = ` ${story(signPlace(COURT_SIGN)?.name ?? '')}.`; // (what is to be done at the Court itself needs no word of where)
    return `${t('sign.courtNone')} ${first.endsWith(here) ? first.slice(0, -here.length) : first}`;
  };

  /**
   * The foot of the page in his own hand (docs/OUTSIDENESS.md 3.4), for whoever never opens a journal: what let go in the dark of this rest, or what is held and by how
   * much, and how much room there is (which a small window leaves to the page itself).
   */
  const page = (panel: HTMLElement): void => {
    const { lines } = signBook(g);
    if (!lines.length && !said) return;
    const place = pinned(panel);
    if (said) box(place, 'fine', t('book.said'));
    if (!lines.length) return;
    const foot = box(place, 'fine', lines[0]);
    if (lines[1]) box(foot, 'room', ` ${lines[1]}`, 'span');
  };
  /** Where he has another name: his own, said three times. It stands at the head of the levels, and scrolls away with them; the light begins on the tab above it, so that nobody says it by hammering E. */
  const ownName = (list: HTMLElement): void => {
    if (!signBook(g).canSay || said) return; // (one step at a rest)
    marked(button(list, t('book.sayName'), () => {
      said = sayName(g);
      screen.pulse?.();
      main.redraw?.();
    }, true, '', t('book.sayNote')), SIGNS.elder);
  };
  let said = false; // he has said his name at this rest

  function build(panel: HTMLElement): void {
    const ow = g.overworld!;
    const here = signPlace(ow.sign);
    const kicker = [here ? regionName(here.region) : t('sign.elderSign'), g.player.cycle ? t('sign.journey', { n: g.player.cycle + 1 }) : '', g.player.difficulty === DEFAULT_DIFFICULTY ? '' : t(`diff.${g.player.difficulty}.name`)].filter(Boolean).join('  ·  ');
    title(panel, here ? story(here.name) : t('sign.elderSign'), { kicker });
    resources(panel, [
      { label: t('sign.level'), value: levelsBought(g) + 1 },
      { label: t('sign.echoesLabel'), value: g.player.echoes, hot: tab === 0, mark: 'echo' },
      { label: t('sign.insightLabel'), value: g.mind.insight, hot: tab === 0, mark: 'insight' },
      { label: t('sign.stonesLabel'), value: g.player.stones, hot: tab === 1, mark: 'stone' },
      ...(g.player.shards || Object.values(g.player.reinforced).some((n) => n >= STONE_LEVELS) ? [{ label: t('sign.shardsLabel'), value: g.player.shards, hot: tab === 1, mark: 'shard' as const }] : []),
    ]);
    const court = __DEMO__ ? null : courtLine();
    if (court) box(pinned(panel), 'fine', court); // (the page bears the Court's name already)
    page(panel);
    if (here?.dream) {
      const place = pinned(panel); // (the page bears the stone's own name already)
      if (descentOpen(g) && g.demo) box(place, 'fine', t('demo.closed'));
      else if (descentOpen(g)) withSign(button(place, t('sign.descend'), () => (close(), go(t('sign.descendCard'), () => dream(g), story(DESCENT_LINE)))), 'steps');
      else box(place, 'fine', t('sign.stairShut'));
    }
    tabs(panel, TABS(), tab, (i) => ((tab = i), main.redraw?.()), main);
    const { split, list } = columns(panel);
    if (tab === 0) {
      ownName(list);
      grow(list);
      roadRow(list, g, (page) => screen.show(page), () => screen.show(main)); // what has come of it, on whichever road (docs/OUTSIDENESS.md 7.2, 8.2)
    }
    else if (tab === 1) arms(list);
    else if (tab === 2) relicsTab(list, g, (slot, on) => screen.show(slotPage(g, slot, () => (screen.pulse(), screen.show(main)), on)));
    else if (tab === 3) travelTab(list);
    else mountsTab(list, g, () => (screen.pulse(), main.redraw?.()));
    // While the tab itself is the chosen line, the leaf is of what the tab is about: the investigator as they are, the weapon in hand, the first relic worn, this place.
    const worn = slotsOf(g).find((id) => id !== null);
    const place: InspectSpec = { kicker: here ? regionName(here.region) : '', title: here ? story(here.name) : t('sign.elderSign'), art: here ? { kind: 'plate', src: plateOf(here.id) } : { kind: 'sign', sign: 'elder' } };
    const fallback: InspectSpec = tab === 0 ? { ...bodyInspect(g, 'vigour', g.player.levels.vigour, true), kicker: t('sign.body'), title: t('menu.level', { n: levelsBought(g) + 1 }), subtitle: undefined, note: undefined, body: roadNow(g) }
      : tab === 1 ? weaponInspect(g, g.player.weapon, g.player.reinforced[g.player.weapon], false)
        : tab === 2 && worn ? relicSpec(t('relic.worn', { n: slotsOf(g).filter(Boolean).length, of: slotsOf(g).length }), worn)
          : tab === 4 ? mountSpec(g.player.mount.selected) : place;
    createInspector(split, list, fallback, tab === 0, true);
    if (pulseKey) {
      const hit = list.querySelector<HTMLElement>(`[data-ignite="${pulseKey}"]`);
      igniteRow(hit, pulseKey.startsWith('arm:') ? 'gold' : 'violet');
      pulseKey = '';
    }
    const said = g.overworld?.sign === COURT_SIGN && !ended(g) && courtEndings(g, COURT_SIGN).length > 0; // (the Court's own line over the tabs says it already, and the two together left no room for the list between them in a small window)
    const next = said ? '' : currentLead(g)?.text; // what the story asks next: a resting place is where it is thought of (round 38)
    footer(panel, next ? t('menu.next', { what: next }) : '', close);
  }

  // E and Esc leave without reaching the game (E would rest again at once).
  const main: Page = {
    wide: 1120,
    high: 690,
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
        wide: 1120,
        high: 690,
        back: () => screen.show(main),
        build(panel) {
          title(panel, regionName(region), { kicker: t('sign.tab.travel') });
          const { split, list } = columns(panel);
          const signs = found().get(region) ?? [];
          const line = epigraphKey(region);
          const spec = (s: SignPlace): InspectSpec => ({ kicker: regionName(region), title: story(s.name), art: { kind: 'plate', src: plateOf(s.id) }, quote: line ? t(line) : undefined });
          for (const s of signs) {
            const b = button(list, story(s.name), () => journey(s));
            pictured(b, plateIcon(s.id));
            tagInspect(b, spec(s));
          }
          if (signs[0]) createInspector(split, list, spec(signs[0]));
          footer(panel, '', page.back);
        },
      };
      regionPages.set(region, (p = page));
    }
    return p;
  };

  let reads = false; // his own page is read first: he kneels here already, and is as safe as he will be under the menu
  const show = (): void => {
    reads = false;
    screen.show(main);
    screen.pulse?.();
    void refreshMountEntitlement(g).then(() => { if (screen.open) main.redraw?.(); });
  };
  g.events.on('Rested', () => {
    g.sheltered = true; // at once: this menu opens within the step that rests here, so the rest of that step holds the investigator safe too
    tab = 0;
    said = false;
    reads = true;
    if (!first(show)) show();
  });
  return {
    get open() {
      return reads || screen.open;
    },
  };
}
