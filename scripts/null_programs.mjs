// Every program a start asks for, and whose material asked. usage: node null_programs.mjs <url base> <out.json> [--query "fresh&debug"] [--tour "name:x,z;name:x,z"] [--tab n]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [base, out] = a;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 300)));
await page.addInitScript(readFileSync(new URL('nullgl.js', import.meta.url), 'utf8'));
const three = (await (await fetch(`${base}/src/render/pipeline.ts`)).text()).match(/from "(\/node_modules\/[^"]*deps\/three\.js[^"]*)"/)[1];
await page.route('**/src/boot.ts*', async (route) => {
  const r = await route.fetch();
  await route.fulfill({ response: r, body: `import * as THREE from ${JSON.stringify(three)};
globalThis.THREE_ = THREE;
Error.stackTraceLimit = 40;
Object.defineProperty(THREE.Material.prototype, 'uuid', { configurable: true, set(v) { Object.defineProperty(this, 'uuid', { value: v, writable: true, configurable: true }); Object.defineProperty(this, '__made', { value: new Error().stack, configurable: true }); } });
const add = THREE.EventDispatcher.prototype.addEventListener; // three listens to a material for its end as it first makes its properties
globalThis.mats = new Set();
THREE.EventDispatcher.prototype.addEventListener = function (t, f) { if (t === 'dispose' && this.isMaterial) mats.add(this); return add.call(this, t, f); };
${await r.text()}` });
});
await page.goto(`${base}/?${flag('--query', 'fresh&debug')}`, { waitUntil: 'commit' });
await page.waitForFunction(() => { const v = document.querySelector('canvas[data-veil]'); return window.game && v && v.style.display === 'none'; }, null, { timeout: 90000, polling: 200 });
const read = (where) => page.evaluate((where) => {
  const src = (s) => (s ?? '').split('\n').map((l) => l.match(/\/src\/([^?:]+)(?:\?[^:]*)?:(\d+)/)).filter(Boolean).map((m) => `${m[1]}:${m[2]}`);
  const by = new Map();
  const r = pipeline.renderer;
  for (const m of mats) for (const p of r.properties.get(m).programs?.values() ?? []) { const l = by.get(p) ?? []; l.push(m); by.set(p, l); }
  const uses = new Map();
  scene.traverse((o) => { for (const m of [o.material ?? []].flat()) { const l = uses.get(m) ?? []; l.push(o); uses.set(m, l); } });
  return r.info.programs.map((p) => {
    const ms = by.get(p) ?? [];
    const m = ms[0];
    const o = m && uses.get(m)?.[0];
    const f = p.fragmentShader?.src ?? '';
    const v = p.vertexShader?.src ?? '';
    return { where, name: p.name, type: p.type, v: v.length, f: f.length, mats: ms.length, made: src(m?.__made).slice(0, 4), object: o && [o.type, o.isInstancedMesh ? 'inst' : '', o.isBatchedMesh ? 'batch' : '', o.isSkinnedMesh ? 'skin' : ''].filter(Boolean).join(' '), defines: m ? Object.keys(m.defines ?? {}).join(' ') : '', inFront: [...f.matchAll(/^#define ([A-Z][A-Z0-9_]+)(?: (\S+))?$/gm)].map((x) => x[1] + (x[2] ? `=${x[2]}` : '')).filter((d) => !/^(SHADER_|GLSL|HIGH_|LN2|PI|RECIP|EPS|STANDARD)/.test(d)).join(' ').slice(0, 200), inVert: [...v.slice(0, 6000).matchAll(/^#define ((?:USE_|DOUBLE|FLIP)[A-Z0-9_]+)/gm)].map((x) => x[1]).join(' '), side: m?.side, key: p.cacheKey.length, hash: [...p.cacheKey].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(36), id: p.id };
  });
}, where);
const list = await read('start');
writeFileSync(out, JSON.stringify(list, null, 1));
console.log(list.length, 'programs at the start');
await browser.close();
