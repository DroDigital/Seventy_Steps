/**
 * What goes on between two bodies, on the light table (docs/IN_YOUR_CARE.md 4.6; docs/PERSON_ACTS.md): the hand held out, Zadok on the wharf, the surveyor at the well. A row of frames
 * from any side, a film, and the measures of each body, in seconds and without a browser. The scenes: tools/acts/careScenes.ts.
 *
 *   node tools/care_sheet.mjs <scene> [--from 0 --to 12 --frames 12 --views 40:1.5:4,player] [--size 320x240 --across 6 --zoom 1]
 *     [--out sheet.png | none] [--film x.mp4|x.webm] [--measure zadok,me] [--parts] [--dark] [--pose zadok] [--low] [--weapon cane]
 *
 * A view is `player` (the game's own camera behind the investigator) or degrees:up:off[:x:y:z], a lens so far off and so high round the scene's middle or that point.
 * `--parts`: each part of a body in a colour of its own. `--dark`: as the lantern lights it. `--low`: how near the ground each part lies. `--pose`: how long somebody's bones are.
 */
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { bundle, KEPT, ROOT } from './acts/bundle.mjs';

const [scene, ...rest] = process.argv.slice(2);
const o = {};
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith('--')) throw new Error(`what is ${rest[i]}?`);
  const key = rest[i].slice(2);
  o[key] = rest[i + 1] !== undefined && !rest[i + 1].startsWith('--') ? rest[++i] : true;
}
if (!scene) throw new Error('which scene? (tools/acts/careScenes.ts)');
const num = (x, d) => (x === undefined ? d : Number(x));
const [w, h] = (o.size ?? '320x240').split('x').map(Number);
const asked = {
  scene, base: join(ROOT, 'public'), from: num(o.from, 0), to: num(o.to, 8), frames: num(o.frames, 12), views: (o.views ?? '40:1.5:4').split(','), w, h,
  across: num(o.across, 6), zoom: num(o.zoom, 1), out: o.out === 'none' ? null : resolve(o.out ?? join(tmpdir(), 'act_sheets', `care_${scene}.png`)), film: o.film ? resolve(o.film) : null,
  measure: o.measure ? String(o.measure).split(',') : [], parts: !!o.parts, dark: !!o.dark, pose: o.pose ?? null, low: !!o.low, weapon: o.weapon ?? 'cane',
};
const code = await bundle(join(ROOT, 'tools/acts/careTable.ts'), 'care');
const { status } = spawnSync(process.execPath, [code, JSON.stringify(asked)], { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, NODE_COMPILE_CACHE: join(KEPT, 'compiled') } });
process.exit(status ?? 1);
