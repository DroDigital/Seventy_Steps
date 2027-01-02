/**
 * What has happened, and how the HUD says it (2026-12-29, out of ui/hud.ts): which of the game's events are a notice (ui/notices.ts), with which mark, and which are great words in the middle of the picture
 * (ui/banner.ts). A death and what follows it is ui/hud.ts's own; what a blow did is said at the foe (ui/callouts.ts), and what the mind does by the mind's own part (ui/mindHud.ts).
 */

import { grouped, story, t } from '../core/i18n';
import { AIL_COLOUR, type AfflictionId } from '../data/afflictions';
import { EPITAPHS } from '../data/epitaphs';
import { QUESTS } from '../data/quests';
import { getEntity } from '../data/registry';
import { REGIONS } from '../data/regions';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { inRain } from '../systems/wet';
import type { Banner } from './banner';
import { coatChosen, coatTurns, type CoatLine } from './coatWords';
import { oilChosen, oilRefused, oilTurns, type LanternLine } from './lanternWords';
import { asInk } from './hudKit';
import { createQuestNews } from './noticeFade';
import { parted, type Say } from './notices';

const AFTER_FALL = 7500; // ms: a realm breathes out once the fall's own words have gone (round 26)
const AFTER_SOUND = 2500; // ms: that something stirs is said once its sound has reached them (round 26)

const TOLD_ANSWER = 3; // times an affliction is told with what answers it; after that, its gauge says enough
const TOLD_PLACE = 2; // ...and times what the place does in one: the cold of the snow, the rain on a fire

const AGAIN = 1200; // frames without one after which fire refused by the rain is a new matter

const signed = (n: number): string => (n > 0 ? '+' : '−');

/** `tracked`: whether the quest line under the compass is shown: it counts the hunt it follows by itself. */
export function createHudNews(g: Game, say: Say, great: Pick<Banner, 'show'>, tracked: () => boolean): void {
  const on = g.events.on.bind(g.events);
  const loud = (id: string): string => story(id).toUpperCase(); // (great words are set in capitals)
  const insight = (n: number): string => t('hud.insightGain', { sign: signed(n), n: Math.abs(n) });

  on('Echoes', (e) => {
    if (e.change === 'recovered') say(t('hud.echoesRecovered', { n: grouped(e.amount) }), { mark: 'echo' });
    else if (e.change === 'earned' && e.on !== 'foe') say(t('hud.echoesEarned', { n: grouped(e.amount) }), { mark: 'echo' }); // (a kill's is told beside the count alone: 2026-12-23, three kills' lines stood in the way of a guard broken)
  });
  on('FirstSight', (e) => {
    const cost = [e.sanity && t('hud.sanityLoss', { n: e.sanity }), e.insight && insight(e.insight)].filter(Boolean).join(', ');
    if (cost) say(`${story(e.name)} · ${cost}`, { mark: 'horror', tone: 'mind' });
  });
  on('InsightChanged', (e) => { // (what an upgrade costs is seen as it is bought, in the sign's menu)
    if (e.cause === 'tome') say(`${story(e.source)} · ${insight(e.change)}`, { mark: 'book' });
  });
  on('Vanquished', (e) => great.show(t('hud.vanquished'), 'victory', loud(e.name), story(EPITAPHS[creatureOf(g, e.entity)?.id ?? ''] ?? '') || undefined));
  on('Exhaled', (e) => setTimeout(() => great.show(t('hud.breathes'), 'place', loud(e.name), t('hud.breathesNote')), AFTER_FALL));
  on('Foreboding', (e) => setTimeout(() => great.show(t('hud.stirs'), 'place', e.words, ''), AFTER_SOUND));
  on('WayOmen', (e) => say(story(e.words), { tone: 'tale' })); // a line said on a trail to a horror (round 62)
  on('HouseSeen', (e) => great.show(story(e.name), 'place', loud(e.line))); // a horror's house come within sight (round 63)
  on('Wandered', (e) => void (e.words && say(story(e.words), { tone: 'tale' }))); // the first time one is seen (round 26)
  on('Discovered', (e) => say(t('hud.signFound', { name: story(e.name) }), { mark: 'elder' }));
  on('PlaceFound', (e) => great.show(loud(e.name), 'place', t('hud.places', { found: e.found, of: e.of, region: loud(REGIONS.find((r) => r.id === e.region)?.name ?? '') }))); // round 18
  const questNews = createQuestNews();
  on('QuestChanged', (e) => {
    const news = questNews(e, g.frame);
    if (news) say(t(`hud.quest${news}`, { title: story(e.title) }), { mark: news === 'Done' ? 'laurel' : 'quill', must: news !== 'Updated' }); // (one done and one begun must be read: they are the last of all that a horror's fall has to say)
  });
  on('Hunted', (e) => { // (the tracker counts the hunt it follows, and the last of any closes its stage, which has a line of its own)
    const goal = QUESTS[e.quest]?.stages[g.overworld!.quests.get(e.quest) ?? -1]?.goal;
    if (goal?.kind !== 'hunt' || e.n >= e.of || (tracked() && g.overworld!.tracked === e.quest)) return;
    say(t('hud.hunted', { name: story(getEntity(goal.kinds[0]!)?.name ?? ''), n: e.n, of: e.of }), { mark: 'skull' });
  });
  const ofLantern = (line: LanternLine | null): void => void (line && say(line.text, { mark: 'lantern', colour: line.colour, stead: 'lantern' })); // (2026-12-30: said as it is chosen, and nothing of it stands on the HUD: what burns is seen in the lantern)
  on('LanternOilChosen', () => ofLantern(oilChosen(g)));
  on('LanternFed', (e) => ofLantern(oilTurns(g, e.oil)));
  on('Refused', (e) => void (e.entity === g.player.id && e.want === 'lantern' && ofLantern(oilRefused(g))));
  const ofCoat = (line: CoatLine | null): void => void (line && say(line.text, { mark: 'oiled', colour: line.colour, stead: 'coat' })); // (the weapon oils, 2026-12-29: said as the lantern's are)
  on('OilChosen', () => ofCoat(coatChosen(g)));
  on('OilLaid', (e) => e.entity === g.player.id && ofCoat(coatTurns(g, e.oil)));
  on('Refused', (e) => void (e.entity === g.player.id && e.want === 'bladeOil' && ofCoat(coatChosen(g))));
  const ailed = new Map<AfflictionId, number>();
  on('Afflicted', (e) => { // what answers what has taken hold of them, while it is new to them (its name stands by its gauge: ui/ailSigns.ts)
    if (e.entity !== g.player.id) return;
    const times = (ailed.get(e.kind) ?? 0) + 1;
    ailed.set(e.kind, times);
    if (times <= TOLD_ANSWER) say(parted(t(`ail.on.${e.kind}`))[1], { mark: e.kind, colour: asInk(AIL_COLOUR[e.kind]), stead: 'ail' });
  });
  const placed = new Map<string, number>();
  const ofPlace = (key: 'ail.cold' | 'ail.rain', kind: AfflictionId): void => {
    const times = (placed.get(key) ?? 0) + 1;
    placed.set(key, times);
    if (times <= TOLD_PLACE) say(t(key), { mark: kind, colour: asInk(AIL_COLOUR[kind]), stead: 'ail' });
  };
  on('Chilled', (e) => e.entity === g.player.id && ofPlace('ail.cold', 'frost'));
  let rained = -Infinity;
  on('Doused', (e) => { // (their own fire, or one upon them, in the rain: every tick of it says so, and it is told once in a fight)
    if ((e.entity !== g.player.id && e.by !== g.player.id) || !inRain(g, e.entity)) return;
    if (g.frame - rained > AGAIN) ofPlace('ail.rain', 'burn');
    rained = g.frame;
  });
  on('RestRefused', () => say(t('hud.noRest'), { mark: 'elder', tone: 'ill' }));
  on('Notice', ({ text, must, mark, tale }) => say(text, { must, mark, ...(tale && { tone: 'tale' as const }) }));
}
