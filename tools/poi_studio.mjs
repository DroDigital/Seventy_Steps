/**
 * Photographs the points of interest (data/pois.ts; docs/POI_SCENES.md), the secrets on the land and the monuments alike, in the studio
 * (tools/pois/studio.ts): the land about each as the game lays it, its props, lights and flames, and nothing else, in seconds. Needs Playwright
 * (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`; started afresh after an edit made while it ran).
 *
 *   node tools/poi_studio.mjs <out dir> [--views front,high] [--bright 0.15] [--scale 1] [--lamp] [--secrets|--monuments] [--job 1/3] [--sheet n] [--url u] [id or region ... | --pieces id ... | --doors id ... | --houses region:style[:n] ...]
 *
 * Views: `front`, `back`, `high`, `near`, or `a:c:h:ta:tc:th` in the place's own frame (metres out of its front, to its left, up). `--bright` adds light
 * to see a form by; `--lamp` stands the investigator's lantern by the eye. No ids: every one. `--job i/n` takes every nth from the ith. `--pieces`: the ids are
 * set pieces' instead (`id[:v[:glow[:stuff[:w,d,h]]]]`; data/setKits.ts, data/models), each alone on a bare floor. `--doors`: the lit doors
 * of those shut in (data/shutIns.ts; no ids: all of them), whose views are `leaf` and `side` (the door alone), `near`, `mid`, `far`, `window` or numbers from the door's foot, with `--knock 1` as they come to the curtains. `--houses`: the nth house of a
 * style (`clapboard`, `brick`, `stone`, `hovel`, or `steeple`) in a realm's towns, in the same views. A sheet of the pictures, `--sheet` to a row (default 4), is written beside them.
 */

import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: poi_studio.mjs <out dir> [--views a,b] [--bright b] [--secrets|--monuments] [--job i/n] [ids or regions]');
const VALUED = ['--views', '--bright', '--scale', '--job', '--sheet', '--url', '--knock'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const want = args.filter((a, i) => i > 0 && !a.startsWith('--') && !taken.has(i));
const doors = args.includes('--doors');
const houses = args.includes('--houses');
const views = flag('--views', doors || houses ? 'near,mid' : 'front,high').split(',');
const [turn, jobs] = flag('--job', '1/1').split('/').map(Number);
const only = args.includes('--secrets') ? 'secrets' : args.includes('--monuments') ? 'monuments' : '';
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 600)));
page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
const began = Date.now();
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/pois/studio.html`);
await page.waitForFunction(() => window.studioReady, null, { timeout: 240_000 });
console.log(`ready in ${((Date.now() - began) / 1000).toFixed(0)} s`);
const shots = [];
if (args.includes('--pieces')) for (const id of want) { // the pieces alone, not the places
  const url = await page.evaluate((s) => window.studio.piece(s), id);
  writeFileSync(`${out}/${id.replaceAll(':', '_')}.png`, Buffer.from(url.split(',')[1], 'base64'));
  shots.push({ name: id, url });
}
const list = args.includes('--pieces') ? [] : (await page.evaluate(async ({ want, only, doors, houses }) => {
  if (houses) return want.filter((id) => window.studio.facade(id));
  if (doors) return window.studio.doors.filter((p) => !want.length || want.includes(p.id) || want.includes(p.region)).map((p) => p.id);
  const { poiDef } = await import('/src/data/pois.ts');
  return window.studio.places.filter((p) => (!want.length || want.includes(p.id) || want.includes(p.region)) && (!only || (only === 'monuments') === !!poiDef(p.id).monument)).map((p) => p.id);
}, { want, only, doors, houses })).filter((_, i) => i % jobs === turn - 1);
if (!list.length && !shots.length) throw new Error(`no point of interest named ${want.join(', ')}`);
for (const id of list) for (const view of views) {
  const t = Date.now();
  const url = await page.evaluate((s) => window.studio.shoot(s), { id, view, bright: Number(flag('--bright', 0)), scale: Number(flag('--scale', 1)), lamp: args.includes('--lamp'), ...(args.includes('--knock') && { knock: Number(flag('--knock', 1)) }) });
  writeFileSync(`${out}/${id}-${view.replaceAll(':', '_')}${args.includes('--row') ? `-${shots.length}` : ''}.png`, Buffer.from(url.split(',')[1], 'base64'));
  shots.push({ name: `${id} ${view}`, url });
  if (args.includes('--times')) console.log(id, view, `${((Date.now() - t) / 1000).toFixed(1)} s`);
}
const cols = Math.min(shots.length, Number(flag('--sheet', 4)));
for (let from = 0, n = 0; from < shots.length; from += cols * 4, n++) {
  const url = await page.evaluate(async ({ shots, cols }) => {
    const [w, h] = [480, 270];
    const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots.length / cols) * h });
    const ctx = sheet.getContext('2d');
    for (const [i, s] of shots.entries()) {
      const img = new Image();
      img.src = s.url;
      await img.decode();
      const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
      ctx.drawImage(img, x, y, w, h);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#fff';
      ctx.fillText(s.name, x + 6, y + 15);
    }
    return sheet.toDataURL('image/png');
  }, { shots: shots.slice(from, from + cols * 4), cols });
  const name = `${out}/sheet-${only || 'all'}-${turn}-${n + 1}.png`;
  writeFileSync(name, Buffer.from(url.split(',')[1], 'base64'));
  console.log(name);
}
await browser.close();
