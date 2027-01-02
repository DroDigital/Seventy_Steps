/**
 * The HUD, a DOM layer over the picture (docs/HUD.md; built anew 2026-12-29). This puts its parts together, says what each may do now, and hears the few events that concern the whole of it; what the parts are, each
 * tells itself:
 *
 * - top left, the vitals (ui/vitals.ts): the dial of the mind with the eye in it, the body's two lines, the belt of what is carried; under them, bottom left, the first steps' card (ui/tipCard.ts);
 * - top right, the compass with the night's hour (ui/minimap.ts), and under it the quest followed (ui/questTracker.ts); bottom right, what is picked up (ui/lootFeed.ts) and the counts (ui/counters.ts);
 * - down the middle one column (ui/centreColumn.ts): what is overheard, or seen of what was just done (ui/whispers.ts), what builds up, what is said (ui/notices.ts), what can be done here (ui/prompts.ts), the horrors' bars (ui/bossHud.ts);
 * - on the world: the mark on the foe locked on (ui/reticle.ts), the foes' plates (ui/foeBars.ts), a blow from out of sight (ui/threatMarks.ts), what a blow did (ui/callouts.ts), who has a quest (ui/questMarks.ts);
 * - over it all, now and then, the great words (ui/banner.ts): a death, a horror's fall, a realm's card, an hour's.
 *
 * With a menu open all of it goes; in the quiet walk (ui/calm.ts), when nothing threatens, it draws back; from a death until the waking one word stands alone on the screen.
 */

import type { Camera } from 'three';
import { t } from '../core/i18n';
import { QUIET } from '../data/uiMood';
import type { Game } from '../systems/components';
import { createBanner } from './banner';
import { createBossHud } from './bossHud';
import { createCallouts } from './callouts';
import { createCalm } from './calm';
import { createCentreColumn } from './centreColumn';
import { createCounters } from './counters';
import { createSteps, stepTips, tipWaiting } from './firstSteps';
import { createFoeBars } from './foeBars';
import { createHints } from './hints';
import { createHourCards } from './hourCards';
import { hudCss } from './hudCss';
import { el, setStyle } from './hudKit';
import { createHudNews } from './hudNews';
import { UNMADE_MS } from './journeys';
import { createLootFeed } from './lootFeed';
import type { MapPainter } from './mapPainter';
import { menuOpen } from './menuKit';
import { createMinimap, minimapYaw } from './minimap';
import { createNotices } from './notices';
import { createPartCards } from './partCards';
import { createPromptLine, createPrompts } from './prompts';
import { createQuestMarks } from './questMarks';
import { createQuestTracker } from './questTracker';
import { createRealmCards } from './realmCards';
import { createReticle } from './reticle';
import { createThreatMarks } from './threatMarks';
import { createTipCard } from './tipCard';
import { layerSize } from './onPicture';
import { PICTURE_LAYER } from './uiScale';
import { createVitals } from './vitals';
import { createHisLine } from './hisLine';
import { createSungLine } from './sungLine';
import { createWhispers } from './whispers';

const QUIET_FROM = 0.12; // the quiet walk has set in: the bars slide home, the counts go
const EYE = { x: 0.05, y: 0.07 }; // where the dial's eye is in the picture: what it looks at is seen from there

export interface Hud {
  update(camera: Camera): void;
  /** The bars and counters fade away (a cutscene has the screen) or come back. `gone`: the world itself is going from under them, and they are out of it at once, the great words too (ui/veil.ts `bare`). */
  hide(on: boolean, gone?: boolean): void;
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
  /** A line said in the dark on the way here still stands low over the world, to be read (ui/veil.ts `says`): what would be said at its height waits. */
  said?: () => boolean;
}

/**
 * `held`: Echoes earned but still on their way to the investigator (render/echoFx.ts): the count rises as they land. `tracker`: whether the quest tracker is asked for (Settings › Play).
 */
export function createHud(g: Game, painter: MapPainter, held: () => number = () => 0, tracker: () => boolean = () => true, opts: HudOptions = {}): Hud {
  hudCss();
  const root = el(`${PICTURE_LAYER};z-index:1;transition:opacity .6s`);
  root.dataset.hud = '';
  const layer = (): HTMLDivElement => {
    const it = el('', '', root);
    it.className = 'layer';
    return it;
  };
  const [scene, dim, questLayer, own] = [layer(), layer(), layer(), layer()]; // what lies on the world, undermost; what sinks in the quiet walk; the quest followed, which sinks less; the vitals, which draw back by themselves
  const me = g.player.id;
  const northUp = opts.northUp ?? (() => false);
  const tipsOn = (): boolean => opts.tips?.() ?? true;

  let dying = false; // from UNMADE until the next waking: nothing else is written on the screen (round 54)
  let screenHeld = false; // a cutscene has the screen, or a journey the world (hide)
  let inScene = false; // a cutscene has it (hide)
  let worldGone = false; // a journey has the world (hide)
  const cardsHeld = (): boolean => screenHeld || menuOpen() || !!opts.held?.();

  const steps = createSteps(g); // before the hints: what a save loaded had been told already
  const hints = createHints(g);

  const column = createCentreColumn(root); // from the top down
  const whispers = createWhispers(g, column, { free: () => !sung.busy && !his.busy && !notices.up && !dying && !cardsHeld(), wait: () => notices.wait() });
  const sung = createSungLine(column); // (what is sung in the sky, in its later nights: the words come as they are sung)
  const his = createHisLine(g, column); // (what comes from the thing in the sky, in the investigator's own hand)
  const builds = column.slot();
  const notices = createNotices(column.slot(), () => dying, () => menuOpen() && !g.sheltered);
  const prompts = createPrompts(g, () => !(tipsOn() && tipWaiting(steps, 'mount')), (what) => whispers.busy || his.busy || notices.tells(what)); // (the first steps' card teaches the summons first; and where a way leads is not said under what is being read of what was just done)
  const promptLine = createPromptLine(column);
  const horrors = column.slot();

  let wordsUp = false; // the great words are on the screen: in a narrow picture they have its middle to themselves (hudCss.ts), and a notice waits for them
  const banner = createBanner((on) => { // a death, a horror's fall, a place (banner.ts)
    wordsUp = on;
    root.toggleAttribute('data-words', on);
  });
  const great = { show: ((...a: Parameters<typeof banner.show>) => void (dying || banner.show(...a))) as typeof banner.show };
  const vitals = createVitals(g, own, notices.say);
  const bosses = createBossHud(g, { over: root, builds, horrors, say: notices.say, great });
  createHudNews(g, notices.say, great, tracker);
  const realms = createRealmCards(g, great, cardsHeld); // a realm's name inked in, with its epigraph the first time (round 80)
  const partCards = createPartCards(g, great, cardsHeld); // a part of the journey begun (2026-11-28): after the realm's card, which the banner ranks over it
  const hours = createHourCards(g, (title, note) => great.show(title, 'hour', undefined, note), () => !dying && !cardsHeld());
  const calm = createCalm(g, () => !dying && !screenHeld && !menuOpen() && !opts.held?.() && (opts.quiet?.() ?? true));

  const minimap = createMinimap(g, dim, painter, northUp);
  const counters = createCounters(g, dim, held);
  const lootFeed = createLootFeed(g, dim, () => calm.poke()); // what is picked up from the slain (2026-12-28), over the counts at the lower right
  const quest = createQuestTracker(g, questLayer, () => !dying && !menuOpen() && tracker(), () => minimapYaw(g, northUp())); // what the quest followed asks, at the right under the compass
  const foes = createFoeBars(g, scene);
  const questSigns = createQuestMarks(g, scene); // the sign over someone with a quest for the investigator (round 39)
  const threats = createThreatMarks(g, scene);
  const reticle = createReticle(g, scene);
  const callouts = createCallouts(g, scene);
  const tipCard = createTipCard(root); // the first steps' controls, as each is first needed (round 102)
  document.body.append(root);

  g.events.on('Refused', (e) => {
    if (e.entity !== me || e.want === 'lantern') return; // (of the lantern nothing stands on the HUD: it is said, ui/hudNews.ts)
    calm.poke();
    vitals.refuse(e.want);
  });
  g.events.on('SaltChosen', () => calm.poke());
  g.events.on('DryFire', (e) => {
    if (e.entity !== me) return;
    calm.poke();
    vitals.refuse('shot');
  });
  g.events.on('Died', (e) => {
    if (e.entity !== me) return;
    lootFeed.clear();
    dying = true; // UNMADE alone: the bars, notices and plates fade, and no other great words are shown over it
    notices.clear(); // (and the notice that is up goes, not to be seen again at the waking)
    whispers.clear();
    his.clear();
    banner.show(t('hud.unmade'), 'death');
    setTimeout(() => banner.hide(), UNMADE_MS); // it stands while the world is unmade behind it, and goes with the last of that (journeys.ts); what the last blow teaches is said in the dark
  });
  g.events.on('Fell', () => { // over an edge: the screen is already giving way to the dark, and nothing else is written on it
    dying = true;
    notices.clear();
    whispers.clear();
    his.clear();
  });
  g.events.on('Respawned', () => {
    dying = false;
    banner.hide();
  });

  let carried = '';// what is carried, as it was last: a change of it ends the quiet walk's hush, so that it is seen
  const seeCarried = (): void => {
    const { reagent, laudanum, oil, salt, salts, ammo, rounds, silver, silvered } = g.player;
    const now = [reagent, laudanum, oil, salt, ...Object.values(salts), ammo, rounds, silver, silvered, counters.echoes, g.mind.insight].join();
    if (now === carried) return;
    if (carried) calm.poke();
    carried = now;
  };
  /** What holds the eye in the dial: the side a blow is coming from, or the foe locked on, as each is seen from where the dial stands. */
  const looksAt = (): { x: number; y: number } | null => {
    if (threats.from) return threats.from;
    const at = reticle.at;
    const near = (v: number): number => Math.max(-1, Math.min(1, v * 1.1));
    return at && { x: near(at.x - EYE.x), y: near(at.y - EYE.y) };
  };

  let calmNow = { hud: 0, camera: 0 };
  return {
    hide(on, gone = false) {
      screenHeld = on || gone;
      inScene = on;
      worldGone = gone;
      setStyle(root, 'transition', gone ? 'opacity .22s' : 'opacity .6s');
      setStyle(root, 'opacity', screenHeld || dying ? '0' : '1');
    },
    get calm() {
      return calmNow.camera;
    },
    update(camera) {
      const now = performance.now();
      const open = menuOpen();
      const two = g.coop ? '1' : '0'; // (a companion's instruments are on the screen too: ui/hudCss.ts)
      if (root.dataset.two !== two) root.dataset.two = two;
      realms.update();
      partCards.update();
      hours.update();
      banner.suppress(open || worldGone);
      calmNow = calm.update();
      const sunk = (to: number): string => (open ? '0' : calmNow.hud > 0 ? (1 - (1 - to) * calmNow.hud).toFixed(2) : '1');
      setStyle(own, 'opacity', sunk(1));
      setStyle(dim, 'opacity', sunk(QUIET.hudTo));
      setStyle(questLayer, 'opacity', sunk(QUIET.questTo));

      // on the world
      foes.update(camera, now, !open);
      questSigns.update(camera, !open);
      threats.update(camera, now, !open);
      reticle.update(camera, now, !open);
      callouts.update(camera, now, !open);

      // the corners
      vitals.update(now, calmNow.hud, looksAt());
      minimap.update();
      counters.update(now, calmNow.hud > QUIET_FROM);
      seeCarried();
      const narrow = document.documentElement.hasAttribute('data-narrow'); // (uiScale.ts)
      const behind = wordsUp && narrow; // (what lies under the great words there waits for them)
      // What is said is told once it can be read (2026-12-29): not behind a screen, where a favour's pay was said, nor under a cutscene, which hides the HUD: a horror falls into one of seven seconds, and its star-stone,
      // its relic and its Echoes were all told to nobody.
      const unseen = open || inScene || behind;
      lootFeed.update(now, unseen);
      quest.update(lootFeed.reach ? layerSize().h - lootFeed.reach : Infinity);

      // the middle
      const said = !!opts.said?.(); // (the line of the dark stands over the prompt, where a notice would: nothing lies on anything)
      sung.update(now, g.overworld?.singing, unseen || said);
      whispers.update(now, unseen || said);
      his.update(now, !whispers.reading && !sung.busy && !notices.up && !dying && !cardsHeld(), unseen || said);
      notices.update(now, unseen || said, !dying && !cardsHeld() && !said, whispers.busy || sung.busy || his.busy);
      promptLine.show(open ? null : prompts.pick(now, true));
      bosses.update(now, !open && !screenHeld);

      if (!open) hints.update();
      tipCard.show(tipsOn() && !dying && !cardsHeld() && !(said && narrow) ? stepTips(g, steps) : null); // (in a narrow picture that line is as wide as leaves the card no room)
    },
  };
}
