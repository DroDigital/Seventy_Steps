/**
 * The game's own code that moves a body (its player, its life, its chains, its creatures' blows), bundled for Node from the source as it
 * stands (tools/motion_strips.mjs). Of the great adversaries' motion only the files of the bodies asked for are in the bundle, so that
 * another's, half written, stops nothing. `was`: an older file of one, by its name, to hold the new one against.
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

export const ROOT = resolve(import.meta.dirname, '../..');
const MOTION = `${ROOT}/src/data/motion`;
const [ENTRY, WAS] = ['\0motion-entry', '\0motion-was/'];

/** What the tool takes of the game: the module, and the names out of it. */
const TAKEN = {
  'render/models/modelFormat': 'parseModel',
  'render/models/modelPose': 'boneMatrices, createChains, createScratch, pointOn, sampleClip, skinTexels, swells',
  'render/models/modelPlayer': 'createModelPlayer',
  'render/models/skinStray': 'tidied',
  'render/models/modelMorphs': 'morphOffsets',
  'render/models/formRibbons': 'formOf, hasVeils, isForm, veilPage',
  'render/models/modelKnock': 'knockLoose',
  'render/models/modelParts': 'partNear',
  'render/models/modelLiving': 'woundOf',
  'render/models/life/modelLife': 'createLife',
  'render/models/life/rig': 'rigOf',
  'systems/creatures': 'attacksOf, resolveCreature, toCombatant',
  'systems/bossArena': 'EVADE',
  'systems/travel': 'stepAt',
  'data/registry': 'ENTITIES, getEntity',
  'data/modelAssets': 'assetAt, assetsOf',
  'data/motion/casts': 'castOf',
  'data/motion/bossMotion': 'motionOf',
  'data/cameraModes': 'CAMERA_MODES',
  'data/fxTuning': 'BOSS_PRESENCE',
};

const index = (ids) => `${ids.map((id) => `import { MOTION as ${id} } from './bosses/${id}';`).join('\n')}
export const MOTIONS = { ${ids.join(', ')} };
export const motionOf = (model) => MOTIONS[model];`;

const entry = (was) => [
  ...Object.entries(TAKEN).filter(([, names]) => names).map(([path, names]) => `export { ${names} } from '${ROOT}/src/${path}.ts';`),
  ...Object.keys(was).map((id) => `import { MOTION as ${id} } from '${WAS}${id}';`),
  `export const WAS = { ${Object.keys(was).join(', ')} };`,
].join('\n');

export async function gameOf(ids, was = {}) {
  const made = await build({
    root: ROOT, configFile: false, logLevel: 'error', publicDir: false, define: { __DEMO__: 'false' },
    plugins: [{
      name: 'motion', enforce: 'pre',
      resolveId: (id) => (id === 'motion' ? ENTRY : id.startsWith(WAS) ? id : undefined),
      load(id) {
        if (id === ENTRY) return entry(was);
        if (id.startsWith(WAS)) return { code: readFileSync(was[id.slice(WAS.length)], 'utf8').replaceAll("from '../", `from '${MOTION}/`), moduleType: 'ts' };
        return id === `${MOTION}/bossMotion.ts` ? index(ids) : undefined;
      },
    }],
    build: { write: false, minify: false, target: 'esnext', ssr: true, rollupOptions: { input: { motion: 'motion' }, output: { format: 'es' } } },
  });
  const [{ code }] = [made].flat()[0].output;
  const dir = join(ROOT, 'node_modules/.cache/motion');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${process.pid}-${Object.keys(was).length}.mjs`);
  writeFileSync(file, code);
  try {
    return await import(pathToFileURL(file).href);
  } finally {
    rmSync(file);
  }
}
