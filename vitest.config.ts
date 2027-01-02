/**
 * Two sets of tests (playtest round 24: `npm run check` took a minute and a half, most of it audits that
 * walk every dungeon and prop, or play every boss): the everyday set (`check`) and the audits (`audit`:
 * the random-play soak, the bots that fight every creature, the walks of every dungeon and prop, the
 * horrors' bands). `check:all` runs both; GitHub runs the same shared out over several machines (tests/shares.ts).
 */
import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';
import wasm from 'vite-plugin-wasm';
import { ByTime } from './tests/shares.ts';
import { figureAssets } from './tools/demo/assets.ts';
import { demoStrip, restStub } from './tools/demo/vitePlugin.ts';

export const AUDITS = [
  'tests/soak.test.ts',
  'tests/bossBot.test.ts',
  'tests/foeBot.test.ts',
  'tests/foeAfar.test.ts', // (2026-12-02, Phase 3: how hard the standard enemies press with blows of their own, measured)
  'tests/bossStand.test.ts',
  'tests/bossFxAudit.test.ts',
  'tests/dungeonView.test.ts',
  'tests/roofView.test.ts',
  'tests/outsideView.test.ts',
  'tests/objectView.test.ts',
  'tests/assetAudit.test.ts', // (2026-12-12: every built thing read as a thing made, and its picture against its colliders: half a minute)
  'tests/roam.test.ts',
  'tests/enclosedAudit.test.ts',
  'tests/houseWalk.test.ts',
  'tests/planeFights.test.ts', // (2026-12-22: every face of every dungeon against those in its plane)
  'tests/afloat.test.ts', // (2026-12-22: every bit of every dungeon followed to what holds it)
  'tests/landFights.test.ts', // (2026-12-22: both, for every boss's court and every monument)
  'tests/sceneFights.test.ts', // (2026-12-25: and for every secret's scene)
  'tests/clipping.test.ts', // (2026-12-22: every two things of every dungeon tried against each other)
  'tests/fireSeats.test.ts', // (2026-12-22: what is under every flame in the game, and what is across it)
  'tests/swallowed.test.ts', // (2026-12-22: every piece of every court, monument and hall asked whether it is seen)
  'tests/coastWays.test.ts', // (2026-12-23: every beach of every realm flooded from the land: none a trap)
  'tests/bandsFirst.test.ts', // (2026-12-25, the rebalance: every horror fought by three players, in place of the balance bot's table; files of their own, side by side)
  'tests/bandsMiddle.test.ts',
  'tests/bandsDeep.test.ts',
  'tests/bandsLast.test.ts',
  'tests/bandsFirstAdept.test.ts', // (the third of the players)
  'tests/bandsMiddleAdept.test.ts',
  'tests/bandsDeepAdept.test.ts',
  'tests/bandsLastAdept.test.ts',
  'tests/bandsFirstLater.test.ts', // (on the later journeys)
  'tests/bandsMiddleLater.test.ts',
  'tests/bandsDeepLater.test.ts',
  'tests/bandsLastLater.test.ts',
  'tests/bandsMiddleLearner.test.ts', // (the longest of the bands, parted once more)
  'tests/bandsMiddleSeventh.test.ts',
  'tests/bandsFirstEarly.test.ts', // (come upon too early)
  'tests/bandsMiddleEarly.test.ts',
  'tests/bandsFoes.test.ts', // (and the ordinary enemies)
  'tests/ngPlus.test.ts',
  'tests/careNights.test.ts', // (2026-12-29: Zadok Allen's night on the wharf, twenty times over by each of four players: docs/IN_YOUR_CARE.md 5)
  'tests/blowHints.test.ts', // (2026-12-29: every blow struck at somebody who does as its hint under UNMADE says)
  'tests/breakableStockAll.test.ts', // (2026-12-28: every dungeon's crates and casks, as drawn and as written down)
  'tests/limbCutAll.test.ts', // (2026-12-30: every limb of every creature cut through, and looked into)
];

// Round 38: several tests build a whole world (npcLife, worldDeath, worldLights, nightWeather, outerGods, wanderers, overheard) and
// took longer than the default five seconds whenever the machine was busy (CI, or a browser open beside it): they failed by the clock, not the code.
// 2026-12-29: what a test sets up first (`beforeEach`, `beforeAll`) has as long: it builds the same worlds, and was left at the default ten seconds,
// which mapPainter's overran in a full run (it takes eight with the machine to itself).
const TIMEOUT = 30_000;

// 2026-12-14: the git worktrees Claude Code's parallel workers keep under .claude/ hold whole copies of tests/: the main checkout runs its own alone.
const WORKTREES = ['.claude/**'];

// `--mode demo` runs the demo's own tests (tests/demo) over the demo's build of the sources: __DEMO__ true and the rest of the game pruned out
// (tools/demo, docs/DEMO_BUILD.md). Every other mode has __DEMO__ false: the sources whole.
export default defineConfig(({ mode }) => ({
  define: { __DEMO__: JSON.stringify(mode === 'demo'), __FIGURE_ASSETS__: JSON.stringify(figureAssets(import.meta.dirname, mode === 'demo')) },
  plugins: [wasm(), ...(mode === 'demo' ? [demoStrip(), restStub()] : [])],
  resolve: { alias: { '@dimforge/rapier3d': fileURLToPath(new URL('node_modules/@dimforge/rapier3d/rapier.js', import.meta.url)) } }, // (its package names only a `module`, which Node's own resolving does not read)
  test: {
    testTimeout: TIMEOUT,
    hookTimeout: TIMEOUT,
    server: { deps: { inline: [/@dimforge\/rapier3d/] } }, // (2026-12-28: the physics of the fallen is tested as it runs; its WebAssembly is read by the plugin)
    sequence: { sequencer: ByTime }, // (the longest first, and shares that take as long as each other: tests/shares.ts)
    ...(mode === 'demo'
      ? { include: ['tests/demo/**/*.test.ts'] }
      : mode === 'audit'
        ? { include: AUDITS }
        : mode === 'all'
          ? { exclude: [...configDefaults.exclude, ...WORKTREES, 'tests/demo/**'] }
          : { exclude: [...configDefaults.exclude, ...WORKTREES, ...AUDITS, 'tests/demo/**'] }),
  },
}));
