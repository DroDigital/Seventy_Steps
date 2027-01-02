/**
 * The project's own rules, kept by a test and not by discipline (2026-12-08: nothing failed when a simulation file imported
 * Three.js, and nothing said which of the systems no test had ever loaded). 2026-12-12: the limit of 300 lines to a file was taken
 * out at the author's word (docs/DECISIONS.md): a file is as long as its one responsibility needs.
 *
 * - Simulation code (combat, stamina, sanity, AI, registry, streaming math) must not import Three.js (CLAUDE.md, spec §1).
 *   `src/world/testScene.ts` and `src/world/arenaScene.ts` build scenes and are render code living under world/: not asked here.
 * - No shader calls a built-in function that some cards answer wrongly.
 * - Every file of `src/systems` is loaded by some test: the list of those that are not may only shrink.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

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

  it('no shader packs numbers by the functions that give nothing on some Macs (2026-12-23: the ground about the eye was blocks of one colour there)', () => {
    // packUnorm2x16, unpackUnorm2x16 and the two for signed numbers: by plain arithmetic instead (render/shaders/displace.ts nearShareBits, nearShareOf)
    const guilty = src.filter((f) => /\b(?:un)?pack[US]norm2x16\s*\(/.test(textOf(f))).map(rel);
    expect(guilty).toEqual([]);
  });

  it('nothing that shines adds to the alpha of the picture, which says what each pixel is (2026-12-23: a glow over a wall made a flame of it, and the Elder Signs glowed orange)', () => {
    // THREE.AdditiveBlending adds alpha to alpha as it adds light to light: render/blend.ts `ADDED` leaves the picture's as it is
    const guilty = src.filter((f) => /\bAdditiveBlending\b/.test(textOf(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''))).map(rel);
    expect(guilty).toEqual([]);
  });

  it('the fixed order of the systems in stepGame is pinned: a change to it is a change to the simulation, and must be made on purpose', () => {
    const source = readFileSync('src/systems/game.ts', 'utf8');
    const from = source.indexOf('{', source.indexOf('export function stepGame')); // its body, not its name
    const body = source.slice(from, source.indexOf('\n}', from));
    const order = [...body.matchAll(/\b([A-Za-z]\w*)\(g\b/g)].map((m) => m[1]);
    expect(order).toEqual([ // (2026-12-24: `measureSystem` out of it, taken away on 2026-12-04: every level bought counts in a horror's fight, docs/SPEC.md §4E)
      // (2026-12-28: `tallManSystem`, `claimSystem` and `influenceSystem` into it: the Tall Man's path, docs/OUTSIDENESS.md)
      // (2027-01-02: `songSystem` and `claimAfterSystem` behind `claimSystem`: what is sung in the nights after it, and what it has left in him, docs/OUTSIDENESS.md 4.4 and 4.6)
      // (2026-12-28: `foeLootSystem` into it, once everyone has moved and before the finds that lie in rooms: docs/LOOT.md)
      // (2026-12-28: `lanternSystem` into it, after the hand's work at the flasks and before the horrors' own rules, which ask what its light does: docs/LANTERN.md)
      // (2026-12-28: `bargeSystem` into it, before the bodies move, so that what a roll or a charge goes through does not stop it; `breakSystem`, once every blow, shot and burst has landed on whom it was meant for: docs/IMPACT.md)
      // (2026-12-29: `careWalkSystem` and `careSystem` into it: somebody in the investigator's care, docs/IN_YOUR_CARE.md; with nobody in it neither does anything. `careHandStep` before `raiseStep`: a hand held out to them spends the button as a hand to a companion does)
      // (2027-01-02: `limbSystem` into it, after his own blows have landed and before the shots: the limbs on the investigator, docs/OUTSIDENESS.md 7.3; with none on him it does nothing)
      // (2027-01-02: `companySystem` beside it: the same clock on the other road, docs/OUTSIDENESS.md 8.5; for whoever is not on it it does nothing; and `againstSong`, the noise made through what is sung in the sky, and `companySigns`, what is seen of those he stood by)
      // (2027-01-02: `roadsSystem` among them: what both roads give and take that has a time or a place of its own, docs/OUTSIDENESS.md 7.2 and 8.2; on neither road it does nothing)
      // (2027-01-02: `claimHand` at its head: under the thing in the night sky his feet stand still of themselves, and all he can do is look away, docs/OUTSIDENESS.md 4.3)
      'claimHand', 'stepPortalRide', 'dismissMount', 'mountSystem', 'playerControl', 'companionControl', 'careHandStep', 'raiseStep', 'fogPassSystem', 'gatePassSystem', 'candleSystem', 'weatherSystem', 'easeSeaChop',
      'fightActionSystem', 'checkpointSystem', 'knockSystem', 'npcSystem', 'npcLife', 'tallManSystem', 'actionSystem', 'companionActs', 'peaceSystem', 'brainSystem', 'careWalkSystem', 'wanderSystem', 'hookSystem', 'claimSystem', 'songSystem', 'claimAfterSystem', 'bargeSystem', 'movementSystem', 'fallSystem',
      'fogBlockSystem', 'gateStepSystem', 'demoSystem', 'meleeSystem', 'limbSystem', 'companySystem', 'againstSong', 'roadsSystem', 'companySigns', 'shotSystem', 'specialSystem', 'strikeSystem', 'boltSystem', 'hazardSystem', 'skyStrikeSystem', 'waySystem', 'dungeonTrapSystem',
      'breakSystem', 'discoverySystem', 'vitalsSystem', 'sanitySystem', 'reagentSystem', 'lanternSystem', 'gunSystem', 'fightSystem', 'realitySystem', 'keptLampSystem', 'keptVialSystem', 'lockSystem', 'cameraSystem', 'insightSystem', 'foeLootSystem', 'explorationSystem',
      'markerSystem', 'passageSystem', 'shortcutSystem', 'placeSystem', 'poiSystem', 'questSystem', 'journeySystem', 'guidanceSystem', 'tallySystem', 'roomWordsSystem', 'overheardSystem', 'influenceSystem', 'sealSystem', 'hallucinationSystem',
      'coopSystem', 'careSystem', 'deathSystem', 'populationSystem',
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
