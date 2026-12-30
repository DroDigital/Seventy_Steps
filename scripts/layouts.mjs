// usage: layouts.mjs <url base> <out.json> [places]
import { readFileSync, writeFileSync } from 'node:fs';
const [base, out] = process.argv.slice(2);
const pw = await import(process.env.PLAYWRIGHT_MODULE);
const { chromium } = pw.chromium ? pw : pw.default;
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
await page.addInitScript(readFileSync('/home/user/Seventy_Steps/tools/nullgl.js', 'utf8'));
await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false }));
const three = (await (await fetch(`${base}/src/render/pipeline.ts`)).text()).match(/from "(\/node_modules\/[^"]*deps\/three\.js[^"]*)"/)[1];
await page.route('**/src/boot.ts*', async (route) => {
  const r = await route.fetch();
  await route.fulfill({ response: r, body: `import * as THREE from ${JSON.stringify(three)};
Error.stackTraceLimit = 40;
Object.defineProperty(THREE.Material.prototype, 'uuid', { configurable: true, set(v) {
  Object.defineProperty(this, 'uuid', { value: v, writable: true, configurable: true });
  Object.defineProperty(this, 'madeBy', { value: new Error().stack, configurable: true });
} });
` + (await r.text()) });
});
await page.goto(`${base}/?debug&fresh`, { waitUntil: 'commit' });
const t0 = Date.now();
for (;;) {
  const ok = await page.evaluate(() => { const v = document.querySelector('canvas[data-veil]'); return !!(window.game && v && v.style.display === 'none'); }).catch(() => false);
  if (ok) break;
  if (Date.now() - t0 > 150000) throw new Error('late');
  await new Promise((r) => setTimeout(r, 250));
}
console.log('in the world', Date.now() - t0);
const list = await page.evaluate(async () => {
  const { castSilhouettes } = await import('/src/render/silhouetteCasters.ts');
  const lines = (stack) => (stack ?? '').split('\n').map((l) => l.match(/\/src\/([^?:]+)(?:\?[^:]*)?:(\d+)/)).filter(Boolean).map((m) => `${m[1]}:${m[2]}`).filter((l) => !l.startsWith('boot.ts'));
  const by = new Map();
  const walk = (root, where) => root.traverse((o) => {
    if (!o.geometry) return;
    for (const m of [o.material ?? []].flat()) {
      const g = o.geometry;
      const lay = Object.keys(g.attributes).sort().map((n) => { const a = g.attributes[n]; return `${n}:${a.array.constructor.name.replace('Array', '')}${a.itemSize}${a.normalized ? 'n' : ''}${a.isInstancedBufferAttribute ? 'i' : ''}`; }).join(' ');
      const key = [where, Object.entries(m.defines ?? {}).map(([k, v]) => (v === '' ? k : `${k}=${v}`)).join(' '), (m.vertexShader?.length ?? 0) + (m.fragmentShader?.length ?? 0), `side${m.side}${m.transparent ? ' T' : ''} b${m.blending}${m.polygonOffset ? ' po' : ''}${m.depthWrite ? '' : ' nodw'}`, `${o.isInstancedMesh ? 'crowd' : o.type}${o.instanceColor ? '+c' : ''} ${g.index ? g.index.array.constructor.name : 'noindex'}`, lay].join(' | ');
      const e = by.get(key) ?? { n: 0, made: lines(m.madeBy).slice(0, 3), layers: o.layers.mask, name: o.name || m.name };
      e.n++;
      by.set(key, e);
    }
  });
  walk(window.scene, 'scene');
  walk(castSilhouettes.scene, 'casts');
  return [...by].map(([key, e]) => ({ key, ...e }));
});
writeFileSync(out, JSON.stringify(list, null, 1));
console.log(list.length);
await browser.close();
