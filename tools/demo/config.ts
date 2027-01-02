/**
 * The vite configuration of both editions, shared by `vite.config.ts` and the leak check's own builds (docs/DEMO_BUILD.md). The demo
 * is a build of its own (`vite build --mode demo`, `npm run build:demo`): `__DEMO__` is true in it alone, the rest of the game is
 * pruned out of its bundle (tools/demo/rules) and left out of its dist (tools/demo/assets.ts).
 *
 * What the demo's production build sets besides the pruning: the game's own modules are written without side effects at their top
 * level but for the entry (`main.ts`, `boot.ts`), and a module nothing of the demo reads must not ride along for the sake of a
 * registration it makes: so a module of src/ is dropped when nothing it exports is used. No sourcemaps: a map carries the names of
 * every module. The physics engine's own script is called `physics` here: it bears the name of an arm the demo has not, and the leak
 * check reads the names of files too.
 */

import type { BuildEnvironmentOptions, UserConfig } from 'vite';
import wasm from 'vite-plugin-wasm';
import type { PruneRule } from './prune.ts';
import { figureAssets } from './assets.ts';
import { demoStrip, editionMarker, workerStrip } from './vitePlugin.ts';

export const DEMO_BUILD: BuildEnvironmentOptions = {
  sourcemap: false,
  rolldownOptions: {
    treeshake: {
      moduleSideEffects: [{ test: /\/src\/(?!main\.ts$|boot\.ts$)/, sideEffects: false }],
    },
    output: { chunkFileNames: (chunk) => (chunk.name.startsWith('rapier') ? 'assets/physics-[hash].js' : 'assets/[name]-[hash].js') },
  },
};

/** The same for its workers, each a bundle of its own whose entry (`*Worker.ts`) listens for its work. */
const demoWorkers = (rules?: readonly PruneRule[]): UserConfig['worker'] => ({
  plugins: () => [workerStrip(rules)],
  rolldownOptions: {
    treeshake: {
      moduleSideEffects: [{ test: /\/src\/(?!.*Worker\.ts$)/, sideEffects: false }],
    },
  },
});

/** The config for a mode: `demo` is the demo's, any other the whole game's. `rules` is for the leak check's canary alone. */
export function viteConfig(mode: string, version: string, rules?: readonly PruneRule[]): UserConfig {
  const demo = mode === 'demo';
  const people = figureAssets(process.cwd(), demo);
  return {
    define: { __FIGURE_ASSETS__: JSON.stringify(people), __APP_VERSION__: JSON.stringify(version), __DEMO__: JSON.stringify(demo) },
    optimizeDeps: { exclude: ['@dimforge/rapier3d'] }, // leave the WASM import for the plugin
    plugins: [wasm(), editionMarker(demo), ...(demo ? [demoStrip(rules)] : [])],
    ...(demo ? { build: DEMO_BUILD, worker: demoWorkers(rules) } : {}),
  };
}
