/**
 * The light table: somebody's act (src/render/personActs, docs/personActs) looked at without the game, in seconds. It loads the game's own code for them, as the
 * game would build them (their body from public/people if there is one, else their costume) and stand them (their place, its ground, what stands about them), plays
 * the act by the game's own clock and order (render/actorViews.ts itself does it: the pose everybody has, the act, the breeze, what follows late), draws it with a
 * small rasteriser of its own, and measures it. No browser and no graphics card; no more than one core.
 *
 *   node tools/act_sheet.mjs <who> [options]
 *
 *   --standing <n>      which of their standings (0)
 *   --from, --to <s>    the seconds that are looked at (2 to 14; it is always played from 0 on, and what they stood like before eases out in the first second)
 *   --frames <n>        pictures in the row (16)
 *   --views <a,b,...>   quarter,side by default. front back left right (their own left and right) side (= right) quarter quarter-right quarter-back quarter-back-right
 *                       top player (as the game's camera has it), or degrees from before them towards their own left, and metres up: 60:2,
 *                       or from where to where in the place's own frame, as tools/poi_studio.mjs has it: 1.3:2.1:1.4:0.95:0:0.95
 *   --size <lines>      how high a man is: 185 is near by in the game, 86 at twelve metres (185)
 *   --out <png>         where the row goes (<the machine's temp dir>/act_sheets/<who>.png); --out none for none
 *   --shape             the outline alone, black on grey
 *   --paths             the curves of the hands, the head and the hips below the row (one long line), and their paths over the last picture
 *   --points            the points of their place the act asks for (`m.at`), as crosses
 *   --parts             the body alone, each part of it in its own colour: a hand that is cut off by the belly is in it
 *   --whole             each picture whole, not cut to what is in it: at 185 lines a view as in poi_studio, or the player's, is the game's own of 640 by 360, dot for dot
 *   --film <mp4>        a film of the first two views, 30 pictures a second (with --frames 0 no row)
 *   --talk <s>          somebody comes and speaks with them at that second, --for <s> long (8), a line of theirs every --lines <s> (2.6)
 *   --voice <recording>  with --talk: they say that recording then (public/voice/npc-<who>-*.mp3; the light table hears it by ffmpeg), and move as they speak
 *   --me <out,left>     where that somebody stands, in metres from them in the place's own frame (2.1,0.25)
 *   --then <s>:<n>      at that second they are in their standing <n>, at the same spot (what has happened changes them before one's eyes)
 *   --foe <s>           a foe is upon somebody close by, for four seconds
 *   --told <a,b>        what has happened (the keys of `told`)
 *   --file <ts>         an act that is not in the tree's table: a file that exports it by their name, as `act` or as default ((f) => ({ pose(m) {} })), and
 *                       if it has one `comes` ({ comes, stays }: data/ownActs.ts). It may lie anywhere, and import from the tree by absolute path
 *   --old               without their own act: what stood there before
 *   --alone             without the company they keep
 *   --far               their body as it is drawn from fourteen metres on
 *   --pose              prints every joint's angles at every picture (degrees, x/y/z in the order YXZ)
 *   --measure <s>       measures over so long (from --from on) and draws nothing: 180 is what docs' three minutes ask
 *   --quick             the pictures alone, nothing measured
 *   --fresh             the land about everybody measured anew (it is done by itself when src/world has changed)
 *
 * What is printed: what was struck and when; then the measures, each with its limit, and OVER before what is past it. What each means: tools/acts/measure.ts.
 *
 *   node tools/act_sheet.mjs ed                                              # twelve seconds, two views
 *   node tools/act_sheet.mjs ed --from 6 --to 7.5 --paths --views side       # one knock, a tenth of a second apart, with its curves
 *   node tools/act_sheet.mjs ed --file /tmp/mine/ed.ts --talk 6 --to 22      # a trial of one's own, spoken with
 *   node tools/act_sheet.mjs ed --film /tmp/ed.mp4 --to 25 --out none
 *   node tools/act_sheet.mjs ed --measure 180
 */

import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { bundle, KEPT, places, ROOT } from './acts/bundle.mjs';

const text = { type: 'string' };
const flag = { type: 'boolean', default: false };
const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { standing: text, from: text, to: text, frames: text, views: text, size: text, out: text, film: text, talk: text, for: text, lines: text, voice: text, me: text, foe: text, then: text, told: text, file: text, measure: text, shape: flag, paths: flag, points: flag, parts: flag, whole: flag, old: flag, alone: flag, far: flag, pose: flag, quick: flag, fresh: flag },
  args: process.argv.slice(2).map((a, i, all) => (/^-\d/.test(a) && /^--(me|views)$/.test(all[i - 1] ?? '') ? ` ${a}` : a)), // (a value that begins with a minus)
});
const [id] = positionals;
if (!id) {
  console.log('node tools/act_sheet.mjs <who> [--from s --to s --frames n --views a,b --film mp4 --talk s --paths --shape --file ts ...]: the head of the file says all');
  process.exit(1);
}
const num = (x, by) => (x === undefined ? by : Number(x));
const list = (x) => (x ? x.split(',').map((s) => s.trim()).filter(Boolean) : []);
const from = num(o.from, 2);
const long = o.measure !== undefined;
const frames = long ? 0 : num(o.frames, 16);
/** A recording as bare samples, 16,000 a second, in a file beside the bundles. */
function heard(path) {
  const { stdout, status: failed } = spawnSync('ffmpeg', ['-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'] });
  if (failed !== 0) throw new Error(`cannot hear ${path}`);
  const to = join(tmpdir(), `heard-${process.pid}.f32`);
  writeFileSync(to, stdout);
  return to;
}
const asked = {
  id, old: o.old, from, frames, base: join(ROOT, 'public'),
  to: long ? from + Number(o.measure) : num(o.to, from + 12),
  standing: num(o.standing, 0),
  views: o.views ? list(o.views) : ['quarter', 'side'],
  size: num(o.size, 185),
  out: frames && o.out !== 'none' ? resolve(o.out ?? join(tmpdir(), 'act_sheets', `${id}.png`)) : null,
  film: o.film ? resolve(o.film) : null,
  talk: num(o.talk, undefined), talkFor: num(o.for, 8), then: o.then?.split(':').map(Number), lines: num(o.lines, 2.6), foe: num(o.foe, undefined),
  me: o.me ? list(o.me).map(Number) : undefined,
  told: list(o.told),
  voice: o.voice ? heard(resolve(o.voice)) : undefined,
  shape: o.shape, paths: o.paths, points: o.points, parts: o.parts, whole: o.whole, far: o.far, company: !o.alone, pose: o.pose ? 1 : null, measure: !o.quick,
};
if (o.file && !existsSync(o.file)) throw new Error(`no file ${o.file}`);
let path = await places(o.fresh);
const code = await bundle(join(ROOT, 'tools/acts/table.ts'), 'table', { file: o.file ? resolve(o.file) : null });
const env = { ...process.env, NODE_COMPILE_CACHE: join(KEPT, 'compiled') }; // (ten megabytes of game are read once and not every time)
let status = 1;
for (let again = 0; again < 2; again++) {
  ({ status } = spawnSync(process.execPath, [code, JSON.stringify({ ...asked, places: path })], { stdio: ['ignore', 'inherit', 'inherit'], env }));
  if (status !== 75) break;
  path = await places(true);
}
process.exit(status ?? 1);
