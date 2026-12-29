/**
 * The HUD, a DOM overlay: health and stamina bars, the mind's sanity bar with its band and Laudanum
 * (mindHud.ts), carried Echoes and insight, the lock-on reticle with the target's name and health, short notices
 * (combat, bands, first sights, insight, Elder Signs), titles for regions entered, places reached and
 * bosses vanquished, the interact prompt near an Elder Sign or gate (or for a boss fight's
 * action), the death banner, the boss fights' half (bossHud.ts) and the minimap (minimap.ts). 2026-12-23: a press that cannot be met is
 * answered (the bar or the row that wanted flinches), the Reagent and the reload are called for with their keys as Laudanum is
 * (hudCalls.ts), what a run of kills pays adds up beside the Echoes, and a line under them says how near the next level is. Round 80: a realm's first card with its epigraph
 * (realmCards.ts), the night's hours (hourCards.ts), and the quiet walk, when nothing threatens: the bars, map and quest line sink to a third (calm.ts).
 * 2026-12-28: what is seen where something was set down or done for somebody who waits is written on the low line (seenLine.ts), and a prompt
 * for the hand (systems/laying.ts) is the thing's own words.
 */

import { CAPTION_BAND } from './captions';
import { grouped, story, t as tr } from '../core/i18n';
import type { Key } from '../data/lang';
import { Vector3, type Camera } from 'three';
import { GUN, HEARD, HURT } from '../data/tuning';
import type { Game, HitOutcome } from '../systems/components';
import { interactable } from '../systems/checkpoints';
import { gateGrade, gateNear } from '../systems/gateWalk';
import { landLine } from '../systems/guidance';
import { laidWords } from '../systems/laying';
import { fogThreat } from '../systems/fogGates';
import { aimPoint } from '../systems/lockOn';
import { fightAction, fightPrompt } from '../systems/fightActions';
import { canLevel, LEVEL_IDS } from '../systems/levels';
import { createBossHud } from './bossHud';
import { createFoeBars } from './foeBars';
import { createQuestMarks } from './questMarks';
import { createQuestTracker } from './questTracker';
import { fill, glyph } from './glyphs';
import { EPITAPHS } from '../data/epitaphs';
import { QUESTS } from '../data/quests';
import { getEntity } from '../data/registry';
import { getRegion, REGIONS } from '../data/regions';
import { creatureOf } from '../systems/creatures';
import { createBanner } from './banner';
import { createCalm } from './calm';
import { createHourCards } from './hourCards';
import { createPartCards } from './partCards';
import { createRealmCards } from './realmCards';
import { nameWithin } from './nameWithin';
import { createSeenLines } from './seenLine';
import { threatWords } from './threatWords';
import { QUIET } from '../data/uiMood';
import { DYING_MS } from './journeys';
import { BONE, createHudCounters, createHudRibbons, el, flinch, GOLD, PAPER, percent, SERIF, setStyle, setText } from './hudKit';
import { createLootFeed } from './lootFeed';
import { bleeding } from '../systems/sanity';
import { oilCarry } from '../systems/keepsakes';
import { saltColour, saltName } from '../systems/salts';
import { createRun } from './damageTally';
import { callsForReagent, callsForReload, levelShare } from './hudCalls';
import { HEART } from '../render/feel';
import type { MapPainter } from './mapPainter';
import { reducedMotion } from './menuFx';
import { menuOpen } from './menuKit';
import { createHints } from './hints';
import { createSteps, stepTips, tipWaiting } from './firstSteps';
import { createTipCard, HUD_KEYCAP_CSS } from './tipCard';
import { createAside, createNoticeBoard, createNoticeClock, createQuestNews } from './noticeFade';
import { createMindHud, mendingInLight } from './mindHud';
import { createMinimap, minimapYaw } from './minimap';
import { PICTURE_LAYER, uiScale } from './uiScale';
import { mountUnlocked } from '../systems/mounts';
import { signCalls, type SignCall } from '../systems/signCalls';
import { createVitalsCluster, HP_CALM, HP_HOT } from './vitals';

const GAIN_MS = { hold: 2600, fade: 700 }; // what a run of kills has paid stands beside the count this long after the last
const ASKED_MS = 1600; // an empty oil row, asked for, is seen this long
const CALLED = '#f0a894'; // a row whose key is called for
const LABEL = '#d6cdb6';
const SILVERED = '#cfe0f2'; // silver rounds
const MOUNT_TIP_MS = 5000; // the summon and ride lines leave; they are not a permanent prompt
const cap = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Notices for outcomes involving the player: [when the player dealt it, when the player took it]. */
const NOTICES: Partial<Record<HitOutcome, readonly [dealt: Key | '', taken: Key | '']>> = {
  parried: ['', 'hud.parry'],
  riposte: ['hud.riposte', ''],
  interrupted: ['hud.interrupted', ''],
  guardBreak: ['hud.guardBroken', 'hud.guardBroken'],
};

const sign = (n: number): string => (n > 0 ? '+' : '−');

export interface Hud {
  update(camera: Camera): void;
  /** The bars and counters fade away (a cutscene has the screen) or come back. */
  hide(on: boolean): void;
  /** The quiet walk's drawing back of the camera, 0..1 (read by render/followCamera.ts). */
  readonly calm: number;
}

/** Round 80: what the HUD asks of the screen besides the world: `held`, the veil, a cutscene or a journey has it (the cards wait); `quiet`, Settings › Play › Quiet walk. */
export interface HudOptions {
  held?: () => boolean;
  quiet?: () => boolean;
  /** Settings › Play › Minimap: north kept up. */
  northUp?: () => boolean;
  tips?: () => boolean; // round 102: Settings › Play › Control tips (ui/firstSteps.ts)
}

/** `held`: Echoes earned but still on their way to the investigator (render/echoFx.ts): the count rises as they land. */
/** `tracker`: whether the quest tracker is asked for (Settings › Play). */
export function createHud(g: Game, canvas: HTMLCanvasElement, painter: MapPainter, held: () => number = () => 0, tracker: () => boolean = () => true, opts: HudOptions = {}): Hud {
  const root = el(`${PICTURE_LAYER};pointer-events:none;font:400 13.5px/1.45 ${SERIF};font-synthesis:none;font-variant-numeric:lining-nums tabular-nums;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-kerning:normal;color:${BONE};text-shadow:0 1px 2px #000,0 1px 4px rgba(0,0,0,.95),0 0 10px rgba(0,0,0,.78);z-index:1`); // drawn at the UI scale, in the period face (round 14); a dark halo on all of its words (round 38: INSIGHT and ECHOES vanished into a pale floor)
  const dim = el('position:absolute;inset:0;transition:opacity .22s', '', root); // the quiet walk's layer: the bars, counters and map sink together (and fade behind open menus)
  const questLayer = el('position:absolute;inset:0', '', root); // the objective stays readable when the other HUD recedes
  const northUp = opts.northUp ?? (() => false);
  const minimap = createMinimap(g, dim, painter, northUp);
  const steps = createSteps(g); // before the hints: what a save loaded had been told already
  const hints = createHints(g);
  const vitals = createVitalsCluster(dim, tr('hud.reagent'), tr('hud.revolver'), tr('hud.oil'));
  const initH = g.ecs.c.health.get(g.player.id);
  let chipPct = initH ? (100 * initH.hp) / (initH.max || 1) : 100;
  let chipHold = 0;
  g.events.on('Hit', (e) => e.target === g.player.id && e.damage > 0 && !e.lingering && vitals.pulseHit()); // a blow, each one; never a bleed's or a pool's tick
  const mind = createMindHud(g, vitals.barsHost, (text: string) => say(text), { fill: vitals.sanity, frame: vitals.sanityFrame, chip: vitals.sanityChip, line: vitals.mindLine });
  const { insight: insightRow, echoes: echoesRow } = createHudCounters(dim);
  const reticle = el('position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;display:none', '', root);
  el(`position:absolute;inset:1px;border:1.5px solid ${BONE};transform:rotate(45deg);box-shadow:0 0 0 1px #000e,inset 0 0 0 1px #000b,0 0 7px #000d`, '', reticle);
  el(`position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px 0 0 -1.5px;border-radius:50%;background:${PAPER};box-shadow:0 0 0 1px #000e`, '', reticle);
  const { notice, noticeText, prompt, promptKey, promptMain, promptCall } = createHudRibbons(root, HUD_KEYCAP_CSS);
  const heard = el('position:absolute;left:0;right:0;bottom:98px;padding:0 14%;text-align:center;font-style:italic;line-height:1.55;font-size:calc(var(--caption, 1) * 1.04em);letter-spacing:.5px;opacity:0;text-shadow:0 0 6px #000,0 1px 3px #000', '', root); // what someone near says to themselves (round 34)
  let heardAt = -Infinity;
  const seen = createSeenLines(); // ...and what was seen where the investigator set something down, or did what he was sent to do (2026-12-28)
  document.body.append(root);

  let mountTip = '';
  let mountTipUntil = 0;
  let dying = false; // from UNMADE until the next waking: nothing else is written on the screen (round 54)
  const board = createNoticeBoard((text) => (noticeText.textContent = fill(text, true))); // a notice may name a button: {pause}
  const clock = createNoticeClock(performance.now());
  const aside = createAside();
  const say = (text: string, must = false): void => {
    if (must) board.say(text, clock.now, true);
    else if (menuOpen() && !g.sheltered) aside.keep(text, performance.now()); // the world is held, so it is the screen itself that says it: the map, a find's card
    else if (!dying) board.say(text, clock.now);
  };
  const banner = createBanner(); // a death, a horror's fall, a place: the great words (banner.ts)
  const great = { ...banner, show: ((...a: Parameters<typeof banner.show>) => void (dying || banner.show(...a))) as typeof banner.show };
  const show = (text: string): void => great.show(text, 'place');
  const bosses = createBossHud(g, root, say, show, vitals.root);
  let screenHeld = false; // a cutscene has the screen (hide)
  const cardsHeld = (): boolean => screenHeld || menuOpen() || !!opts.held?.();
  const realms = createRealmCards(g, great, cardsHeld); // a realm's name inked in, with its epigraph the first time (round 80)
  const partCards = createPartCards(g, great, cardsHeld); // a part of the journey begun (2026-11-28): after the realm's card, which the banner ranks over it
  const hours = createHourCards(g, (title, note) => great.show(title, 'hour', undefined, note), () => !dying && !cardsHeld());
  const calm = createCalm(g, () => !dying && !screenHeld && !menuOpen() && !opts.held?.() && (opts.quiet?.() ?? true));
  let calmNow = { hud: 0, camera: 0 };
  const lootFeed = createLootFeed(g, dim, () => calm.poke(), () => clock.now); // what is picked up from the slain (2026-12-28), over the counts at the lower right
  const foes = createFoeBars(g, root);
  const tipCard = createTipCard(root); // the first steps' controls, as each is first needed (round 102)
  const tipsOn = (): boolean => opts.tips?.() ?? true;
  const questSigns = createQuestMarks(g, root); // the sign over someone with a quest for the investigator (round 39)
  const quest = createQuestTracker(g, questLayer, () => !dying && !menuOpen() && tracker(), () => minimapYaw(g, northUp())); // what the quest followed asks, at the right under the minimap
  const me = g.player.id;
  const gains = createRun(GAIN_MS.hold, GAIN_MS.fade);
  let oilAsked = -Infinity;
  let counts = ''; // what is carried, as it was last written: a change of it ends the quiet walk's dimness, so it is seen
  let calls = { at: -Infinity, of: new Map<string, SignCall[]>() };
  /** Subtle single-glyph cue when an Elder Sign has pending levels, star-stones, or relics, keeping the interact prompt clean and uncluttered. */
  const restMark = (signId: string): string => {
    if (g.frame - calls.at >= 20) calls = { at: g.frame, of: signCalls(g) };
    return calls.of.get(signId)?.length ? '◆' : '';
  };
  g.events.on('Hit', (e) => {
    const n = NOTICES[e.outcome];
    if (n && e.attacker === me) say(n[0] && tr(n[0]));
    else if (n && e.target === me) say(n[1] && tr(n[1]));
  });
  g.events.on('Echoes', (e) => {
    if (e.change === 'recovered') say(tr('hud.echoesRecovered', { n: grouped(e.amount) }));
    else if (e.change === 'earned' && e.on !== 'foe') say(tr('hud.echoesEarned', { n: grouped(e.amount) })); // (a kill's is told beside the count alone: 2026-12-23, three kills' lines stood in the way of a guard broken)
    if (e.change === 'recovered' || e.change === 'earned') gains.add(e.amount, performance.now());
  });
  const askOil = (): void => {
    oilAsked = performance.now();
    setStyle(vitals.oil.row, 'display', 'flex');
  };
  g.events.on('Refused', (e) => {
    if (e.entity !== me) return;
    calm.poke();
    if (e.want === 'stamina') vitals.refuseBreath();
    else if (e.want === 'reagent') flinch(vitals.reagent.row);
    else if (e.want === 'laudanum') mind.refuse();
    else {
      askOil();
      flinch(vitals.oil.row);
    }
  });
  g.events.on('SaltChosen', () => (calm.poke(), askOil())); // (a salt chosen with no flask to put it in is still seen)
  g.events.on('DryFire', (e) => e.entity === me && (calm.poke(), flinch(vitals.gun.row)));
  g.events.on('Died', (e) => {
    if (e.entity !== me) return;
    lootFeed.clear();
    dying = true; // UNMADE alone: the bars, notices and plates fade, and no other great words are shown over it
    board.clear(clock.now); // (and the notice that is up goes, not to be seen again at the waking)
    seen.clear();
    banner.show(tr('hud.unmade'), 'death');
    setTimeout(() => banner.hide(), DYING_MS); // it fades as the veil falls (journeys.ts), which says what the last blow teaches
  });
  g.events.on('Fell', () => void ((dying = true), board.clear(clock.now), seen.clear())); // over an edge: the screen is already giving way to the dark, and nothing else is written on it
  g.events.on('Respawned', () => {
    dying = false;
    banner.hide();
  });
  g.events.on('FirstSight', (e) => {
    if (e.sanity || e.insight) say([story(e.name).toUpperCase(), e.sanity && tr('hud.sanityLoss', { n: e.sanity }), e.insight && tr('hud.insightGain', { sign: sign(e.insight), n: Math.abs(e.insight) })].filter(Boolean).join('  '));
  });
  g.events.on('InsightChanged', (e) => { // (what an upgrade costs is seen as it is bought, in the sign's menu)
    if (e.cause === 'tome') say(`${story(e.source).toUpperCase()}  ${tr('hud.insightGain', { sign: sign(e.change), n: Math.abs(e.change) })}`);
  });
  g.events.on('Vanquished', (e) => {
    const tell = (): void => {
      if (e.aside && g.sheltered) return void setTimeout(tell, 200); // (he is still saying so)
      great.show(tr(e.aside ? 'hud.aside' : 'hud.vanquished'), 'victory', story(e.name).toUpperCase(), story(EPITAPHS[creatureOf(g, e.entity)?.id ?? ''] ?? '') || undefined);
    };
    tell();
  });
  g.events.on('Exhaled', (e) => setTimeout(() => great.show(tr('hud.breathes'), 'place', story(e.name).toUpperCase(), tr('hud.breathesNote')), 7500)); // after the fall's own words (round 26)
  g.events.on('Foreboding', (e) => setTimeout(() => great.show(tr('hud.stirs'), 'place', e.words, ''), 2500)); // after the sound has reached them (round 26)
  g.events.on('WayOmen', (e) => say(story(e.words))); // a line said on a trail to a horror (round 62)
  g.events.on('HouseSeen', (e) => great.show(story(e.name), 'place', story(e.line).toUpperCase())); // a horror's house come within sight (round 63)
  g.events.on('Wandered', (e) => void (e.words && say(e.words))); // the first time one is seen (round 26)
  g.events.on('Discovered', (e) => say(tr('hud.signFound', { name: story(e.name).toUpperCase() })));
  g.events.on('PlaceFound', (e) => great.show(story(e.name).toUpperCase(), 'place', tr('hud.places', { found: e.found, of: e.of, region: story(REGIONS.find((r) => r.id === e.region)?.name ?? '').toUpperCase() }))); // round 18
  const questNews = createQuestNews();
  g.events.on('QuestChanged', (e) => {
    const news = questNews(e, g.frame);
    if (news && !e.lost) say(tr(`hud.quest${news}`, { title: story(e.title).toUpperCase() }), news !== 'Updated'); // (one done and one begun must be read: they are the last of all that a horror's fall has to say)
  });
  g.events.on('Hunted', (e) => { // (the tracker counts the hunt it follows, and the last of any closes its stage, which has a line of its own)
    const goal = QUESTS[e.quest]?.stages[g.overworld!.quests.get(e.quest) ?? -1]?.goal;
    if (goal?.kind !== 'hunt' || e.n >= e.of || (tracker() && g.overworld!.tracked === e.quest)) return;
    say(tr('hud.hunted', { name: story(getEntity(goal.kinds[0]!)?.name ?? '').toUpperCase(), n: e.n, of: e.of }));
  });
  g.events.on('RestRefused', () => say(tr('hud.noRest')));
  g.events.on('TalkRefused', () => say(tr('hud.noTalk'))); // (somebody at a place, while one is hunted: npcs.ts)
  g.events.on('Notice', ({ text, must }) => say(text, must));
  const mutter = (name: string, text: string): void => {
    if (seen.opacity(clock.now) > 0) return; // (what was seen is still being read: it is longer, and is said once)
    const band = el(`display:inline;${CAPTION_BAND}`); // (the band, where asked for, follows each wrapped line)
    heard.replaceChildren(band);
    band.append(el('display:inline;font-style:normal;font-size:.8em;letter-spacing:3px;color:#b9a577;margin-right:10px', name.toUpperCase()), text);
    heardAt = performance.now();
  };
  g.events.on('Overheard', (e) => mutter(story(e.name), tr('hud.quoted', { text: story(e.text) })));
  // A secret found, or come back to, is a quiet line low on the screen, not great words (they were long, and the place's own words came with them: asked in a later round)
  g.events.on('PoiFound', (e) => mutter(story(e.name), story(e.line)));
  g.events.on('PoiAgain', (e) => mutter(story(e.name), story(e.line)));
  const see = (words: string | undefined): void => {
    if (!words) return;
    seen.say(story(words));
    lowLine(clock.now, performance.now());
    board.step(clock.now, false); // (what the same press has brought about is said after it: the errand done, and its pay)
  };
  g.events.on('Laid', (e) => see(laidWords(e.thing, e.spot)));
  g.events.on('Visited', (e) => see(e.seen));
  g.events.on('CareSeen', (e) => see(e.words)); // (while somebody is in his care: systems/careWords.ts)
  g.events.on('SaidAloud', (e) => { // (he has no voice: his words are read, and then what comes of them)
    seen.say(tr('hud.quoted', { text: story(e.words) }));
    if (e.then) seen.say(story(e.then));
    lowLine(clock.now, performance.now());
    board.step(clock.now, false);
  });

  /** The low line: what was seen stands there once nothing else is being read, on it or in the middle of the screen; else what somebody mutters, or a place says. */
  function lowLine(now: number, page: number): void {
    const free = page - heardAt >= HEARD.shown * 1000 && board.opacity(now) < 0.05 && !dying && !cardsHeld();
    const words = seen.step(now, free);
    if (words) {
      const band = el(`display:inline;${CAPTION_BAND}`, words);
      heard.replaceChildren(band);
    }
    const [age, left] = [page - heardAt, HEARD.shown * 1000 - (page - heardAt)]; // in over half a second, out over the last second and a half
    const mutters = Math.min(1, Math.max(0, Math.min(age / 500, left / 1500)));
    setStyle(heard, 'opacity', Math.max(mutters, seen.opacity(now)).toFixed(2));
  }

  const v = new Vector3();
  root.style.transition = 'opacity .6s';
  return {
    hide: (on) => void ((screenHeld = on), (root.style.opacity = on || dying ? '0' : '1')),
    get calm() {
      return calmNow.camera;
    },
    update(camera) {
      minimap.update();
      realms.update();
      partCards.update();
      hours.update();
      calmNow = calm.update();
      const open = menuOpen();
      banner.suppress(open);
      setStyle(dim, 'opacity', open ? '0' : calmNow.hud > 0 ? (1 - (1 - QUIET.hudTo) * calmNow.hud).toFixed(2) : '1');
      setStyle(questLayer, 'opacity', open ? '0' : calmNow.hud > 0 ? (1 - 0.15 * calmNow.hud).toFixed(2) : '1');
      if (!open) hints.update();
      tipCard.show(tipsOn() && !dying && !screenHeld && !open && !opts.held?.() ? stepTips(g, steps) : null);
      const busy = open ? 'hidden' : 'visible'; // a dialogue or menu has the screen
      setStyle(prompt, 'visibility', busy);
      setStyle(notice, 'visibility', busy);
      setStyle(heard, 'visibility', busy);
      const c = g.ecs.c;
      const h = c.health.get(me)!;
      const s = c.stamina.get(me)!;
      const hpRatio = h.hp / (h.max || 1);
      const stRatio = s.value / (s.max || 1);
      const isBleeding = bleeding(g);
      vitals.setStates(hpRatio, stRatio, g.mind.band, isBleeding, mendingInLight(g));
      setStyle(vitals.hp, 'width', percent(h.hp, h.max));
      const swell = HEART.swell > 0.02 ? Math.min(1, HEART.swell * (0.4 + 0.6 * HEART.need)) : 0;
      setStyle(vitals.hp, 'background', swell > 0.45 ? HP_HOT : HP_CALM);
      vitals.setHeart(swell);
      const now0 = performance.now();
      const pct = (100 * h.hp) / h.max;
      if (pct >= chipPct) chipPct = pct;
      else if (chipHold === 0) chipHold = now0 + HURT.chipDelay * 1000;
      else if (now0 > chipHold) chipPct = Math.max(pct, chipPct - HURT.chipRate / 60);
      if (chipPct <= pct) chipHold = 0;
      setStyle(vitals.hpChip, 'width', `${chipPct.toFixed(1)}%`);
      setStyle(vitals.stamina, 'width', percent(s.value, s.max));
      mind.update(now0);
      setText(vitals.reagent.label, tr('hud.reagent'));
      vitals.reagent.set(g.player.reagent, g.player.reagentMax);
      const hurt = callsForReagent(g);
      vitals.reagent.call(hurt ? glyph('heal').toUpperCase() : '');
      setStyle(vitals.reagent.label, 'color', hurt ? CALLED : LABEL);
      setText(vitals.oil.label, tr('hud.oil'));
      vitals.oil.set(g.player.oil, Math.max(g.player.oil, oilCarry(g)));
      const salt = g.player.salt; // what goes in the next flask (2026-12-23): the drops take its colour, and its name and its papers follow them
      vitals.oil.tint(salt ? saltColour(g, salt) : '');
      setText(vitals.oil.after, salt ? `· ${saltName(g, salt)} ×${g.player.salts[salt]}` : '');
      setStyle(vitals.oil.after, 'color', salt ? saltColour(g, salt) : BONE);
      setStyle(vitals.oil.row, 'display', g.player.oil > 0 || now0 - oilAsked < ASKED_MS ? 'flex' : 'none'); // flasks once any are carried (round 12), or asked for
      setText(vitals.gun.label, tr('hud.revolver'));
      vitals.gun.call(callsForReload(g) ? glyph('reload').toUpperCase() : '');
      const { silver, silvered } = g.player; // silver in the cylinder: the pips and what is spare are silver too (2026-12-27)
      vitals.gun.tint(silvered ? SILVERED : '');
      vitals.gun.set(g.player.ammo, GUN.chamber);
      const [spareLead, spareSilver] = [String(g.player.rounds), tr('hud.silver', { n: silver })];
      const other = silvered ? g.player.rounds > 0 && spareLead : silver > 0 && spareSilver; // after the kind in the cylinder, the other where any of it is carried: with one spent, the reload takes it
      setText(vitals.gun.after, `· ${silvered ? spareSilver : spareLead}${other ? ` · ${other}` : ''}`);
      setStyle(vitals.gun.after, 'color', g.player.ammo === 0 ? '#d86e5c' : silvered ? SILVERED : BONE); // dry: it reddens
      setText(insightRow.label, tr('hud.insight', { n: '' }).trim());
      setText(insightRow.value, String(g.mind.insight));
      const ready = LEVEL_IDS.some((id) => canLevel(g, id)); // a level within reach: rest at an Elder Sign
      setText(echoesRow.label, tr('hud.echoes', { n: '' }).trim());
      const echoes = Math.max(0, g.player.echoes - held());
      setText(echoesRow.value, grouped(echoes));
      const [gained, gainShown] = gains.total(now0);
      if (gained > 0) setText(echoesRow.gain, `+${grouped(gained)}`);
      setStyle(echoesRow.gain, 'opacity', gainShown.toFixed(2));
      const share = levelShare(g, echoes);
      setStyle(echoesRow.level.track, 'visibility', share === null ? 'hidden' : 'inherit');
      setStyle(echoesRow.level.fill, 'width', percent(share ?? 0, 1));
      setStyle(echoesRow.level.fill, 'background', ready ? '#9cd8a9' : GOLD);
      const { reagent, laudanum, oil, ammo, rounds, salts } = g.player;
      const carried = [reagent, laudanum, oil, salt, ...Object.values(salts), ammo, rounds, silver, silvered, echoes, g.mind.insight].join();
      if (carried !== counts) {
        if (counts) calm.poke();
        counts = carried;
      }
      setText(echoesRow.extra, ready ? '▲' : '');
      setStyle(echoesRow.extra, 'display', ready ? 'inline' : 'none');
      const now = performance.now();
      clock.set(now, open);
      lootFeed.update(clock.now);
      if (!open) say(aside.take(now));
      board.step(clock.now, !dying && !cardsHeld() && !seen.busy); // (nor over what is being read on the low line)
      const mot = board.motion(clock.now);
      setStyle(notice, 'opacity', (mot.opacity * 0.9).toFixed(2));
      if (mot.opacity > 0.005) {
        const still = reducedMotion();
        notice.style.filter = still || mot.blur < 0.1 ? 'none' : `blur(${mot.blur.toFixed(1)}px)`;
        notice.style.transform = still ? 'translate(-50%,0)' : `translate(-50%,${mot.y.toFixed(1)}px)`;
      }
      setStyle(heard, 'padding', lootFeed.up ? '0 21%' : '0 14%'); // (a long line of it would run into the names of what was picked up, at the right)
      lowLine(clock.now, now);
      const act = fightAction(g);
      const near = interactable(g);
      const verb = cap(tr(near?.door ? (near.door === 'strange' ? 'hud.knockAt' : 'hud.callOn') : near?.kind === 'npc' ? 'hud.talkTo' : near?.kind === 'sign' ? 'hud.restAt' : 'hud.passThrough'));
      const whole = near?.greet ?? (near?.kind === 'lay' || near?.kind === 'visit' ? near.name : undefined); // (2026-12-28: what has words of its own for it: "Knock back", "Put the letter through the door")
      const nearWords = !near ? '' : whole ? story(whole) : near.unnamed ? cap(tr('hud.speakTo', { name: near.name })) : `${verb} ${nameWithin(story(near.name))}`;
      const e = glyph('interact');
      const mounted = g.player.mount.active;
      const mountKey = mounted ? mounted : mountUnlocked(g) && !(tipsOn() && tipWaiting(steps, 'mount')) ? `summon:${g.player.mount.selected}` : ''; // the first steps' card teaches the summons first
      if (mountKey !== mountTip) { mountTip = mountKey; mountTipUntil = 0; }
      const mountLine = fill(tr(mounted ? 'hud.mountRide' : 'hud.mountSummon', { name: tr(`mounts.name.${mounted ?? g.player.mount.selected}`) }));
      const gate = !act && !near ? gateNear(g) : null; // a gate has no key to press: nearing it says where it leads (round 60)
      const ahead = !act && !near && !gate && !seen.busy ? landLine(g) : null; // a border has no key either: headed for a realm past their strength, the line says which it is (2026-12-27); never under what is being read of what was just done
      const aheadName = ahead ? story(getRegion(ahead.region)!.name) : '';
      const land = mot.opacity > 0.3 && noticeText.textContent!.includes(aheadName) ? null : ahead; // (while the warning of it is up, that says it: the line takes over from it)
      const hands = fightPrompt(g); // (a fight that has its own keys says them: the Alert's helm)
      const mountTurn = mountKey !== '' && !hands && !gate && !land && (!!mounted || (!act && !near)); // nothing that stands before it has the line
      if (mountTurn && busy === 'visible' && mountTipUntil === 0) mountTipUntil = now + MOUNT_TIP_MS; // its time runs from when it is first seen
      const mountShown = mountTurn && now < mountTipUntil;
      const [keyText, mainText, callText] = hands
        ? ['', fill(hands), '']
        : gate
        ? ['', `${tr('hud.gateLeads', { name: story(gate.leads) })}${threatWords(gateGrade(g, gate.id))}`, '']
        : land
        ? ['', `${tr('hud.landAhead', { name: aheadName })}${threatWords(land.grade)}`, '']
        : mountShown
          ? ['', mountLine, '']
          : act
            ? [e, cap(act.label), '']
            : near
              ? [e, `${nearWords}${near.kind === 'fog' ? threatWords(fogThreat(g, near.id)) : ''}`, near.kind === 'sign' ? restMark(near.id) : '']
              : ['', '', ''];
      setText(promptKey, keyText);
      setStyle(promptKey, 'display', keyText ? 'inline-flex' : 'none');
      setText(promptMain, mainText);
      setText(promptCall, callText);
      setStyle(promptCall, 'display', callText ? 'inline-block' : 'none');
      if (callText) setStyle(promptCall, 'opacity', (0.68 + 0.28 * Math.sin(now / 520)).toFixed(2));
      const showPrompt = mainText !== '';
      setStyle(prompt, 'opacity', showPrompt ? '0.92' : '0');
      prompt.style.transform = showPrompt ? 'translate(-50%,0)' : 'translate(-50%,4px)';
      bosses.update();
      foes.update(camera, canvas);
      questSigns.update(camera, canvas);
      quest.update();

      const t = g.lock.target;
      const aim = open || t === null ? null : aimPoint(g, t);
      if (open || t === null || !aim) return setStyle(reticle, 'display', 'none');
      v.set(aim.x, aim.y, aim.z).project(camera);
      if (v.z >= 1) return setStyle(reticle, 'display', 'none');
      const [r, k] = [canvas.getBoundingClientRect(), uiScale()]; // screen pixels, in the scaled layer's (the picture's box)
      setStyle(reticle, 'left', `${Math.round((((v.x + 1) / 2) * r.width) / k)}px`);
      setStyle(reticle, 'top', `${Math.round((((1 - v.y) / 2) * r.height) / k)}px`);
      setStyle(reticle, 'display', 'block');
    },
  };
}
