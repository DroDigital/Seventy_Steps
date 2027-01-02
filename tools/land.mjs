/**
 * node tools/land.mjs [region ...] [--bare 5] [--old] [--json out.json] [--maps <out dir>] [--walk [--times 2]]
 *
 * How the open ground is peopled (docs/LEVEL_DESIGN.md, "The open ground"; the measures: tests/landMeasure.ts), realm by realm: the metres of
 * walk to a meeting along its country roads and across country from place to place, how many stand at one, how much of the way lies in sight of
 * anyone, the longest stretch with nobody, the ground to each post, and the most creatures any 5 x 5 chunks ask for at once.
 * `--bare n`: the n barest walks of each realm, too. `--old`: without the single creatures of the open ground (world/openGround.ts); those it parted from their groups stay where it put them.
 * `--json`: all of it into a file. `--maps`: a top view of each realm as a PNG, its roads, places, places' guards and posts, old and new
 * (needs Playwright with a Chromium: `PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs). `--walk`: instead, the learner of the rebalance walks
 * the realm's roads and a sample of its cross-country ways for real (tests/landRuns.ts): how many are on them at once at worst, and the
 * bars of health a walk costs, each walk `--times` over; minutes a realm, and nothing else is measured then.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name) && args.splice(args.indexOf(name), 1).length > 0;
const option = (name, or) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : or);
const [bare, json, maps] = [Number(option('--bare', 0)), option('--json'), option('--maps')];
const times = Number(option('--times', 2));
const [old, walk] = [flag('--old'), flag('--walk')];
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', define: { __DEMO__: 'false' } });
const [{ REGIONS, LANDLESS }, { everyPost, measureRegion }] = await Promise.all(['/src/data/regions.ts', '/tests/landMeasure.ts'].map((f) => vite.ssrLoadModule(f)));

const keep = old ? (s) => !/^p:[^:]+:w/.test(s.id) : () => true;
const chosen = REGIONS.filter((r) => !LANDLESS.has(r.id) && (!args.length || args.includes(r.id)));
if (walk) {
  const { walkRegion } = await vite.ssrLoadModule('/tests/landRuns.ts');
  console.log('walked by the learner');
  for (const r of chosen) console.log(walkRegion(r, keep, times));
  await vite.close();
  process.exit(0);
}
const all = everyPost(REGIONS);
const done = chosen.map((r) => ({ r, ...measureRegion(r, all, keep) }));

const cols = ['road m', 'apart', 'cross m', 'apart', 'together', 'alone', '3+', 'in open', 'in a row', 'sight', 'empty r', 'empty x', 'bare', 'posts', 'single', 'guards', 'unseen', 'great', 'm²/post', 'loaded'];
const line = (name, cells) => console.log(name.padEnd(13) + cells.map((c) => String(c).padStart(9)).join(''));
const pct = (n) => `${Math.round(n * 100)}%`;
line('', cols);
for (const { sum: s } of done) {
  line(s.region, [Math.round(s.metres.road), s.apart.road.toFixed(0), Math.round(s.metres.country), s.apart.country.toFixed(0), s.together.toFixed(2), pct(s.alone), pct(s.three), pct(s.open), pct(s.row), pct(s.sight), s.empty.road, s.empty.country, pct(s.bare), s.posts, s.spread, s.guards, s.hidden, s.greater, Math.round(s.area), s.loaded]);
}
const total = (f) => done.reduce((n, d) => n + f(d.sum), 0);
console.log(`\nposts of the land ${total((s) => s.posts)} (single ${total((s) => s.spread)}), guards ${total((s) => s.guards)}`);
if (bare) {
  for (const { r, walks } of done) {
    console.log(`\n${r.id}: its barest walks`);
    for (const m of [...walks].sort((a, b) => b.empty - a.empty).slice(0, bare)) console.log(`  ${m.empty} m of ${m.walk.length.toFixed(0)}, ${m.walk.kind}, ${m.walk.from} to ${m.walk.to}, about ${m.emptyAt.x.toFixed(0)}, ${m.emptyAt.z.toFixed(0)}; ${m.meetings.length} meetings`);
  }
}
if (json) writeFileSync(json, JSON.stringify(done.map((d) => d.sum), null, 1));
if (maps) {
  mkdirSync(maps, { recursive: true });
  const { landMap } = await vite.ssrLoadModule('/tests/landMap.ts');
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] });
  const page = await browser.newPage({ viewport: { width: 1100, height: 1100 } });
  for (const { r } of done) {
    await page.setContent(`<body style="margin:0">${landMap(r, all, keep)}</body>`);
    await page.screenshot({ path: join(maps, `${r.id}.png`) });
  }
  await browser.close();
}
await vite.close();
process.exit(0);
