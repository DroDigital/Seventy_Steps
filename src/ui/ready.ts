/**
 * What is made ready before the menu opens (2026-12-28; docs/TITLE.md): in the dark, without a sound, and without a word on the screen. The files are
 * read, the world planned, the land raised about the place where the investigator will wake, every surface's program made, and a look taken each way
 * that nobody sees (render/stage.ts). Only the seventy lights over the water tell how far it is: each comes down as its share is done (ui/deep.ts). A
 * screen reader is told in words. What takes too long (a graphics card that meets the game for the first time, a slow processor) stands still until the
 * menu is there and goes on behind it, a little to a frame; and what is not done when a choice is made, the game makes for itself.
 */

import { atLatest, doJobs, hold, slices, still, turn, type Job } from '../core/jobs';
import { t } from '../core/i18n';
import type { Place } from '../data/arena';
import { REGIONS } from '../data/regions';
import { START_SIGN } from '../data/sites';
import { isWeapon } from '../data/weapons';
import { ASSETS, asset, type Asset } from '../render/assets';
import { bufferTheme } from '../render/audio/music';
import { modelQuality } from '../render/autoQuality';
import { makeAhead } from '../render/madeAhead';
import { MODELS } from '../render/models/modelSwitch';
import { reliefHeld, setRelief } from '../render/reliefAtlas';
import { createStage } from '../render/stage';
import { unaided } from '../render/unaided';
import { signPlace } from '../systems/checkpoints';
import { peekSave } from '../systems/save';
import { gatePlan } from '../world/gatePlan';
import { layoutStep, worldLayout } from '../world/placements';
import { regionPlan } from '../world/regionPlan';
import { note } from './crashLog';
import { showCrash } from './crashScreen';
import { theDeep } from './deep';
import { graphicsBegan, graphicsStage } from './graphicsWatch';
import { warmArt } from './leafArt';
import { nextFrame, spriteAtlas } from './loading';
import { wordmark } from './logo';
import type { Shell } from './shell';

const LIMIT = 45; // seconds: the menu opens then, whatever is left to do
const BEFORE = 36; // ms of work between two breaths in the dark (the water moves on a thread of its own)...
const BEHIND = 8; // ...and behind the menu, where a cursor waits for an answer: so much to a frame

/** About how long each file's reading takes beside the rest of the work. */
const READING: Record<Asset, number> = { models: 2, flora: 2, people: 2, mounts: 3, fires: 1, creatures: 12, eyes: 1, lantern: 1 };

/**
 * What it is at, for a packed build's own check (desktop/main.js `smoke`, which asks for it by `?steps`): each piece as it begins and ends, and whatever
 * held the page for seconds in one go. A page that is held answers no question, and what it said last is all there is to go by (2027-01-02).
 */
const step = new URLSearchParams(location.search).has('steps') ? (what: string): void => console.info(`step: ${what}`) : null;
const HELD = 3000; // ms
if (step) new PerformanceObserver((seen) => {
  for (const { startTime, duration } of seen.getEntries()) if (duration > HELD) step(`held for ${Math.round(duration / 1000)} s from ${Math.round(startTime / 1000)}`);
}).observe({ type: 'longtask', buffered: true });

/** The same piece, telling when it begins and when it is done. */
const told = (job: Job): Job => (!step ? job : {
  ...job,
  async run(say) {
    step(`${job.name} begins`);
    await job.run(say);
    step(`${job.name} is done`);
  },
});

/** Resolves when the menu may open. What it sets up is left in `shell.stage`, for the game to take. */
export function prepare(shell: Shell): Promise<void> {
  const deep = theDeep();
  const { settings, store } = shell;
  const kept = store && peekSave(store); // the slot last played
  let at: Place | null = null; // where the investigator will wake
  const waking = (): Place => (at ??= kept?.at ?? signPlace(START_SIGN)!.rest);

  let broken = false; // there is nothing to play it with
  let behind = false; // whether the menu has opened
  const rest = slices(() => (behind ? BEHIND : BEFORE), () => (behind ? (still() ?? Promise.resolve()).then(nextFrame) : turn()));
  const breathe = async (): Promise<void> => {
    const pause = rest();
    if (pause) await pause;
  };
  const ahead = makeAhead();
  const stage = (shell.stage = createStage(rest, () => behind));
  Object.assign(MODELS, modelQuality(settings.resolution));

  const jobs: Job[] = [
    { name: 'edits', weight: 0, run: async () => {
      if (!__DEMO__ && import.meta.env.DEV) (await import('../editor/editorBoot')).bootEdits(); // the world editor's working set, before the world is planned (a development build's)
    } },
    { name: 'renderer', weight: 1, run: () => {
      try {
        stage.work.renderer();
      } catch (e) { // no WebGL 2: said at once, and no menu opens behind it
        broken = true;
        deep.end();
        return showCrash('webgl', e instanceof Error ? e.message : String(e));
      }
      graphicsBegan();
      graphicsStage('made ready before the menu');
    } },
    { name: 'theme', weight: 0, run: bufferTheme },
    { name: 'name', weight: 1, run: () => wordmark().cut() },
    { name: 'surfaces', weight: 12, run: ahead.surfaces },
    { name: 'thrown', weight: 3, run: ahead.bodies },
    ...ASSETS.map((name): Job => ({ name, weight: READING[name], run: () => asset(name) })),
    { name: 'sprites', weight: 8, run: spriteAtlas },
    { name: 'passes', weight: 2, after: ['renderer'], run: stage.work.passes },
    { name: 'bodies', weight: 20, after: ['passes', 'creatures'], run: stage.work.bodies },
    { name: 'kinds', weight: 20, after: ['edits', 'passes', 'surfaces'], run: stage.work.kinds },
    { name: 'plans', weight: 14, after: ['edits'], run: async (say) => {
      while (!layoutStep()) await breathe();
      for (const [i, region] of REGIONS.entries()) {
        await breathe();
        regionPlan(region);
        say(((i + 1) / REGIONS.length) * 0.9);
      }
      await breathe();
      gatePlan(worldLayout());
    } },
    { name: 'figures', weight: 6, after: ['people', 'lantern', 'renderer', 'surfaces'], run: stage.work.people },
    { name: 'land', weight: 20, after: ['plans', 'flora', 'models', 'fires', 'surfaces'], run: (say) => {
      setRelief(reliefHeld() ?? settings.relief > 0.5); // (before a surface asks for its form)
      return stage.work.land(waking(), say);
    } },
    { name: 'scene', weight: 12, after: ['land', 'bodies', 'kinds', 'figures', 'mounts'], run: stage.work.scene },
    { name: 'forms', weight: 6, after: ['scene'], run: stage.work.forms },
    { name: 'looks', weight: 4, after: ['forms', 'surfaces'], run: (say) => {
      graphicsStage('looked about before the menu');
      return stage.work.looks(waking(), say);
    } },
    { name: 'pictures', weight: 3, after: ['people', 'models', 'lantern', 'renderer'], run: async () => {
      if (!stage.pipeline || unaided(stage.pipeline.renderer.getContext())) return; // (none before the menu, as of every other program: render/stage.ts. This one piece made its own all the same, and held the page for twenty seconds: 2027-01-02)
      const held = kept?.weapon;
      for (const show of warmArt(held !== undefined && isWeapon(held) ? held : 'cane')) {
        await show();
        await breathe();
      }
    } },
  ];
  const status = document.getElementById('startup');
  if (status) status.textContent = t('start.status');
  const { done, times } = doJobs(jobs.map(told), {
    made: deep.kindle,
    failed(name, error) {
      note('making ready', `${name}: ${error instanceof Error ? error.message : String(error)}`);
      console.warn(`${name} could not be made ready ahead`, error);
    },
  });
  if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { stage, readied: times });
  void done.then(() => stage.work.farther(waking()));
  return new Promise((resolve) => {
    const open = (): void => {
      if (broken || behind) return;
      behind = true;
      hold(); // (until the menu stands: ui/titleFlow.ts)
      deep.kindle(1);
      status?.remove();
      step?.('the menu opens');
      resolve();
    };
    void done.then(open);
    atLatest(LIMIT * 1000, open);
  });
}
