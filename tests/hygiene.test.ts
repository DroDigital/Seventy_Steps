/**
 * The project's own rules, kept by a test and not by discipline (2026-12-08: nothing failed when a simulation file imported
 * Three.js or a file passed 300 lines, and nothing said which of the systems no test had ever loaded).
 *
 * - Simulation code (combat, stamina, sanity, AI, registry, streaming math) must not import Three.js (CLAUDE.md, spec §0).
 *   `src/world/testScene.ts` and `src/world/arenaScene.ts` build scenes and are render code living under world/: not asked here.
 * - Files under 300 lines with one responsibility each (CLAUDE.md): the list of those already over it may only shrink.
 * - Every file of `src/systems` is loaded by some test: the list of those that are not may only shrink.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Baked data, not code: the arenas' models, the investigator's clips and the flora, written by the tools as numbers and text. */
const BAKED = ['src/data/models/', 'src/data/player/', 'src/data/flora/'];
const LIMIT = 300;

/** The files over the limit on 2026-12-08, each for a reason; a name may leave this list, and none may be added. */
const OVER_LIMIT: readonly string[] = [
  'src/core/input.ts', // the keyboard, the mouse and the pads in one frame
  'src/data/fxTuning.ts', // the picture's numbers, one table
  'src/data/lang/de.ts', // a language's whole table
  'src/data/lang/en.ts',
  'src/data/lang/es.ts',
  'src/data/lang/fr.ts',
  'src/data/playTuning.ts', // the settings and the journey's numbers, one table
  'src/data/sampleLevels.ts', // every recording's measured level
  'src/data/tuning.ts', // the game's numbers, one table
  'src/editor/worldEditor.ts',
  'src/main.ts', // the boot and the frame
  'src/render/audio/gameAudio.ts',
  'src/render/cinema.ts',
  'src/render/creatureViews.ts',
  'src/render/mountAutomobile.ts',
  'src/render/poses.ts',
  'src/render/shaders/sprite.ts',
  'src/render/shaders/world.ts',
  'src/render/siteMeshes.ts',
  'src/systems/components.ts', // the components' types and their helpers
  'src/systems/save.ts',
  'src/systems/ways.ts',
  'src/ui/mapScreen.ts',
  'src/ui/menuKit.ts',
];

/** The files of the systems no test loaded on 2026-12-08; a name may leave this list, and none may be added. */
const UNTESTED: readonly string[] = [
  'src/systems/coopTypes.ts', // types alone: nothing to load
  'src/systems/overworldTypes.ts',
];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (path.endsWith('.ts')) out.push(path);
  }
  return out;
}

const src = walk('src').map((f) => resolve(f)); // absolute, as an import resolves
const srcSet = new Set(src);
const rel = (file: string): string => relative(process.cwd(), file).replace(/\\/g, '/');
const read = new Map<string, string>(); // each file once: the walk reads them all, and the suite has other work to do
const textOf = (file: string): string => {
  let text = read.get(file);
  if (text === undefined) read.set(file, (text = readFileSync(file, 'utf8')));
  return text;
};
const lines = (file: string): number => textOf(file).split('\n').length;

/** The src file a relative import names, or null. */
function resolveSpec(from: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const bare = resolve(dirname(from), spec).replace(/\.ts$/, '');
  for (const candidate of [`${bare}.ts`, join(bare, 'index.ts')]) if (srcSet.has(candidate)) return candidate;
  return null;
}

/** The src files a file imports at run time (a type-only import loads nothing). */
function importsOf(file: string): string[] {
  const text = textOf(file);
  const specs: string[] = [];
  for (const m of text.matchAll(/^\s*(?:import|export)\s+(?!type\s)[^;]*?from\s+'([^']+)'/gm)) specs.push(m[1]!);
  for (const m of text.matchAll(/^\s*import\s+'([^']+)'/gm)) specs.push(m[1]!);
  for (const m of text.matchAll(/import\(\s*'([^']+)'\s*\)/g)) specs.push(m[1]!);
  return specs.map((s) => resolveSpec(file, s)).filter((f): f is string => f !== null);
}

describe('the rules the code is written by (2026-12-08)', () => {
  it('no simulation or data file imports Three.js', () => {
    const guilty = src.filter((f) => /^src\/(systems|core|data)\//.test(rel(f)) && /from\s+['"]three['"]/.test(textOf(f))).map(rel);
    expect(guilty).toEqual([]);
  });

  it('no source file is over 300 lines but those already listed, and the list only shrinks', () => {
    const over = src.map(rel).filter((f) => !BAKED.some((b) => f.startsWith(b)) && lines(f) > LIMIT).sort();
    expect(over.filter((f) => !OVER_LIMIT.includes(f)), 'files over 300 lines that are not on the list').toEqual([]);
    expect(OVER_LIMIT.filter((f) => !over.includes(f)), 'files on the list that are no longer over it: take them off').toEqual([]);
  });

  it('the fixed order of the systems in stepGame is pinned: a change to it is a change to the simulation, and must be made on purpose', () => {
    const source = readFileSync('src/systems/game.ts', 'utf8');
    const from = source.indexOf('{', source.indexOf('export function stepGame')); // its body, not its name
    const body = source.slice(from, source.indexOf('\n}', from));
    const order = [...body.matchAll(/\b([A-Za-z]\w*)\(g\b/g)].map((m) => m[1]);
    expect(order).toEqual([
      'stepPortalRide', 'dismissMount', 'mountSystem', 'playerControl', 'companionControl', 'raiseStep', 'fogPassSystem', 'gatePassSystem', 'candleSystem', 'weatherSystem', 'easeSeaChop',
      'fightActionSystem', 'checkpointSystem', 'npcSystem', 'npcLife', 'actionSystem', 'companionActs', 'peaceSystem', 'brainSystem', 'wanderSystem', 'hookSystem', 'movementSystem', 'fallSystem',
      'fogBlockSystem', 'gateStepSystem', 'demoSystem', 'meleeSystem', 'shotSystem', 'specialSystem', 'strikeSystem', 'boltSystem', 'hazardSystem', 'skyStrikeSystem', 'waySystem', 'dungeonTrapSystem',
      'discoverySystem', 'vitalsSystem', 'sanitySystem', 'reagentSystem', 'gunSystem', 'fightSystem', 'measureSystem', 'realitySystem', 'lockSystem', 'cameraSystem', 'insightSystem', 'explorationSystem',
      'markerSystem', 'passageSystem', 'shortcutSystem', 'placeSystem', 'poiSystem', 'questSystem', 'journeySystem', 'tallySystem', 'roomWordsSystem', 'overheardSystem', 'sealSystem', 'hallucinationSystem',
      'coopSystem', 'deathSystem', 'populationSystem',
    ]);
  });

  it('every file of the systems is loaded by some test, but those already listed, and the list only shrinks', () => {
    const seen = new Set<string>();
    const queue: string[] = [];
    for (const seed of [...walk('tests'), ...walk('tools')]) for (const s of importsOf(seed)) if (!seen.has(s)) seen.add(s), queue.push(s);
    while (queue.length) for (const s of importsOf(queue.pop()!)) if (!seen.has(s)) seen.add(s), queue.push(s);
    const untested = src.filter((f) => rel(f).startsWith('src/systems/') && !seen.has(f)).map(rel).sort();
    expect(untested.filter((f) => !UNTESTED.includes(f)), 'systems files no test loads').toEqual([]);
    expect(UNTESTED.filter((f) => !untested.includes(f)), 'files on the list that a test loads now: take them off').toEqual([]);
  });
});
