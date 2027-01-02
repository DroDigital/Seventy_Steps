/**
 * Every shader program the game asks for, and when it first does (2026-12-28; docs/TITLE.md). The game runs over a graphics card that does nothing
 * (tools/nullgl.js): nothing is drawn, and no program is really made, but each one asked for is noted with the code that made its material. It answers
 * whether what the phase before the menu makes ready (src/ui/ready.ts) is all that is wanted after it. Needs `npm run dev`.
 *
 *   node tools/programs.mjs [--url u] [--tour [--tabs 3]] [--fresh] [--json out.json] [--all]
 *
 * It goes from the title into a new game, and lists what was not ready before the menu. `--tour`: then over the whole land, every dungeon and every
 * horror's ground, and by everyone who lives there. `--fresh`: straight into the world (`?fresh`), with no title. `--all` lists every program, not only
 * the late ones; those with less than 32 000 characters of source are counted, not listed, unless it is given.
 */

import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const has = (name) => args.includes(name);
const flag = (name, fallback) => (has(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const tabs = has('--tour') ? Number(flag('--tabs', '3')) : 1;
const HEAVY = 32000;

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { chromium } = pw.chromium ? pw : pw.default;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const three = (await (await fetch(`${base}/src/render/pipeline.ts`)).text()).match(/from "(\/node_modules\/[^"]*deps\/three\.js[^"]*)"/)[1];

/** Put before the game's own first lines: who made each material, and every material three has been asked to draw with. */
const WATCH = `import * as THREE from ${JSON.stringify(three)};
Error.stackTraceLimit = 40;
Object.defineProperty(THREE.Material.prototype, 'uuid', { configurable: true, set(v) {
  Object.defineProperty(this, 'uuid', { value: v, writable: true, configurable: true });
  Object.defineProperty(this, 'madeBy', { value: new Error().stack, configurable: true });
} });
const add = THREE.EventDispatcher.prototype.addEventListener; // (three listens to a material for its end as it first makes its properties)
window.asked = new Set();
THREE.EventDispatcher.prototype.addEventListener = function (type, f) {
  if (type === 'dispose' && this.isMaterial) window.asked.add(this);
  return add.call(this, type, f);
};
`;

/** In the page: the programs there are, as they were first seen. */
function readPrograms(where) {
  const lines = (stack) => (stack ?? '').split('\n').map((l) => l.match(/\/src\/([^?:]+)(?:\?[^:]*)?:(\d+)/)).filter(Boolean).map((m) => `${m[1]}:${m[2]}`).filter((l) => !l.startsWith('boot.ts'));
  const renderer = (window.pipeline ?? window.stage?.pipeline).renderer;
  const by = new Map();
  for (const m of window.asked) for (const p of renderer.properties.get(m).programs?.values() ?? []) by.set(p, [...(by.get(p) ?? []), m]);
  window.seenPrograms ??= new Set();
  const out = [];
  for (const p of renderer.info.programs) {
    if (window.seenPrograms.has(p.cacheKey)) continue;
    window.seenPrograms.add(p.cacheKey);
    const m = by.get(p)?.[0];
    if (m?.defines && 'FILM' in m.defines) continue; // (a film's own are made as the film is)
    const [v, f] = [p.vertexShader?.src ?? '', p.fragmentShader?.src ?? ''];
    out.push({
      where, name: m?.name || p.name, size: v.length + f.length, made: lines(m?.madeBy).slice(0, 4), side: m?.side, blending: m?.blending, transparent: !!m?.transparent,
      defines: Object.entries(m?.defines ?? {}).map(([k, x]) => (x === '' ? k : `${k}=${x}`)).join(' '),
      uses: [...v.slice(0, 6000).matchAll(/^#define ((?:USE_|DOUBLE|FLIP)[A-Z0-9_]+)/gm)].map((x) => x[1]).join(' '),
      key: [...p.cacheKey].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(36),
    });
  }
  return out;
}

/** In the page: every chunk of the land, each dungeon and arena among them, made and its programs asked for; the `n`th of `of` shares. */
async function walkLand([n, of, every]) {
  const { REGIONS } = await import('/src/data/regions.ts');
  const { regionRect } = await import('/src/world/worldMap.ts');
  const { nearAhead } = await import('/src/render/displaceField.ts');
  const { world, pipeline, scene, camera } = window;
  const spots = REGIONS.flatMap((r) => {
    const { x0, z0, x1, z1 } = regionRect(r);
    const at = [];
    for (let x = x0 + 96; x < x1; x += 320) for (let z = z0 + 96; z < z1; z += 320) at.push([r.id, x, z]); // (the coast's chunks lie just outside it)
    return at;
  }).filter((_, i) => i % of === n);
  const done = new Set();
  const found = [];
  const read = eval(`(${every})`);
  for (const [id, x, z] of spots) {
    world.update(x, z, 1e9);
    const group = [];
    scene.traverse((o) => {
      for (const m of [o.material ?? []].flat()) {
        const key = `${m.uuid}:${!!o.isInstancedMesh}:${!!o.instanceColor}`;
        if (done.has(key)) continue;
        done.add(key);
        group.push(o);
        if (m.userData?.nearRelief && !m.name.endsWith(':lit')) group.push(...Object.values(nearAhead(m))); // (by the very meshes the near field draws it with)
      }
    });
    for (const o of group) pipeline.renderer.compile(o, camera);
    found.push(...read(id));
    await new Promise((r) => setTimeout(r));
  }
  return { found, spots: spots.length };
}

/** In the page: a few frames of the game itself by each place of rest and each of the people. */
async function meetPeople([n, of, every]) {
  const { worldLayout } = await import('/src/world/placements.ts');
  const { game, pipeline, scene, camera, hooks, world } = window;
  const read = eval(`(${every})`);
  const people = [...game.ecs.c.npc?.keys?.() ?? []].map((id) => game.ecs.c.transform.get(id)?.pos).filter(Boolean);
  const spots = [...worldLayout().signs.map((s) => [s.id, s.x, s.z]), ...people.map((p) => ['someone', p.x, p.z])].filter((_, i) => i % of === n);
  const found = [];
  for (const [id, x, z] of spots) {
    const t = game.ecs.c.transform.get(game.player.id);
    Object.assign(t.pos, { x, z: z + 3, y: game.world.ground(x, z + 3) });
    Object.assign(t.prev ?? {}, t.pos);
    world.ensureNear(x, z);
    for (let i = 0; i < 3; i++) (hooks.step(1 / 60), hooks.render(1));
    pipeline.renderer.compile(scene, camera);
    found.push(...read(`by ${id}`));
    await new Promise((r) => setTimeout(r));
  }
  return { found, spots: spots.length };
}

const began = Date.now();
const said = (n, words) => console.error(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s  tab ${n}: ${words}`);

async function open(n) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
  page.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 300)));
  await page.addInitScript(readFileSync(new URL('nullgl.js', import.meta.url), 'utf8'));
  await page.route('**/src/boot.ts*', async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: WATCH + (await r.text()) });
  });
  if (has('--tour')) await page.route('**/src/core/loop.ts*', async (route) => { // (the tour turns the loop by hand once the world stands)
    const r = await route.fetch();
    await route.fulfill({ response: r, body: `${(await r.text()).replace('export function startLoop(', 'function turnLoop(')}\nexport function startLoop(hooks, ...rest) { window.hooks = hooks; window.stopLoop = turnLoop(hooks, ...rest); return window.stopLoop; }` });
  });
  await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false }));
  const list = [];
  const read = async (where) => list.push(...(await page.evaluate(readPrograms, where)));
  await page.goto(`${base}/?debug${has('--fresh') ? '&fresh' : ''}`, { waitUntil: 'commit' });
  if (!has('--fresh')) {
    const line = () => document.querySelector('[data-menu]:not([data-ghost]) [data-title-new-game]')?.getBoundingClientRect().width > 0;
    await page.waitForFunction(line, null, { timeout: 150000, polling: 250 });
    await read('before the menu');
    said(n, 'the menu stands');
    await page.waitForTimeout(1500); // (no line is taken before it can be read)
    await page.evaluate(() => document.querySelector('[data-title-new-game]').click());
    for (const _ of ['a slot', 'how hard it is']) {
      await page.waitForTimeout(700);
      await page.evaluate(() => document.querySelector('[data-menu]:not([data-ghost]) .card').click());
    }
    await page.waitForFunction(() => window.game && window.pipeline, null, { timeout: 120000, polling: 250 });
    await page.waitForFunction(() => document.querySelector('[data-keys]'), null, { timeout: 150000, polling: 250 }); // (its opening, a film, is on)
    await page.evaluate(() => { // past it; and again, for a page of words that came in its place has a key of its own
      const past = setInterval(() => (window.veil.active ? document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })) : clearInterval(past)), 500);
    });
  }
  await page.waitForFunction(() => window.game && window.veil && !window.veil.active, null, { timeout: 150000, polling: 250 });
  await read('into the world');
  said(n, 'in the world');
  if (has('--tour')) {
    await page.evaluate(() => window.stopLoop?.());
    for (const walk of [walkLand, meetPeople]) {
      const { found, spots } = await page.evaluate(walk, [n, tabs, readPrograms.toString()]);
      said(n, `${walk.name}, ${spots} places, ${found.length} programs met`);
      list.push(...found);
    }
  }
  return list;
}

const lists = await Promise.all(Array.from({ length: tabs }, (_, n) => open(n)));
await browser.close();
const STAGES = ['before the menu', 'into the world'];
const all = new Map();
for (const p of lists.flat()) {
  const known = all.get(p.key);
  const rank = (x) => (STAGES.includes(x.where) ? STAGES.indexOf(x.where) : STAGES.length);
  if (!known || rank(p) < rank(known)) all.set(p.key, p);
}
const programs = [...all.values()];
if (has('--json')) writeFileSync(flag('--json'), JSON.stringify(programs, null, 1));
const first = has('--fresh') ? 'into the world' : 'before the menu';
const late = programs.filter((p) => p.where !== first);
const listed = has('--all') ? programs : late.filter((p) => p.size >= HEAVY);
for (const p of listed.sort((a, b) => b.size - a.size)) console.log(`${String(Math.round(p.size / 1000)).padStart(4)}K  ${p.where.padEnd(24)} ${(p.name || '-').padEnd(26)} ${p.made.slice(0, 3).join(' < ').padEnd(90)} ${p.defines} | ${p.uses}`);
const sum = (l) => `${l.length} programs (${l.filter((p) => p.size >= HEAVY).length} of them heavy), ${(l.reduce((s, p) => s + p.size, 0) / 1e6).toFixed(1)} MB of source`;
console.log(`${first}: ${sum(programs.filter((p) => p.where === first))}`);
for (const [name, l] of [['into the world', late.filter((p) => p.where === 'into the world')], ['farther on', late.filter((p) => !STAGES.includes(p.where))]]) if (l.length) console.log(`${name}: ${sum(l)}`);
console.log(`${Math.round((Date.now() - began) / 1000)} s`);
