// which of the scene's meshes paints a point of a picture: each is hidden in turn
const [room, view, ...pts] = process.argv.slice(2);
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('page error', e.message.slice(0, 300)));
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { send() {} close() {} }; });
await page.goto('http://127.0.0.1:5173/tools/gulf/studio.html', { timeout: 180000 });
await page.waitForFunction(() => window.studioReady, null, { timeout: 180000 });
const out = await page.evaluate(async ({ room, view, pts }) => {
  const { studio } = window, h = studio.halves[room];
  const V = { play: [0.5, -h + 1, 3.1, 0.2, h * 1.2, -2.6], turn: [0.5, h - 1, 0.4, 0.2, -h, 5.4] }[view];
  const at = { room, eye: V.slice(0, 3), to: V.slice(3), fov: 66, scale: 0.5, run: 0, frames: 1, gap: 0, call: false, bare: false };
  const look = async () => {
    const [s] = await studio.shoot(at);
    const img = new Image(); img.src = s.png; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    return pts.map((p) => { const [u, v] = p.split(':').map(Number); const d = x.getImageData(Math.round(u * img.width) - 4, Math.round(v * img.height) - 4, 9, 9).data; let t = 0; for (let i = 0; i < d.length; i++) if (i % 4 < 3) t += d[i]; return t / 243; });
  };
  const all = [];
  await look();
  const whole = await look();
  studio.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) ) all.push(o); });
  const lines = [`whole ${whole.map((v) => v.toFixed(1))} of ${all.length} meshes`];
  const test = async (set) => { for (const o of set) { o.layers.disableAll(); } const r = await look(); for (const o of set) o.layers.enable(0); return r.some((v, i) => Math.abs(v - whole[i]) > 1.2) ? r : null; };
  const halve = async (set) => { const r = await test(set); if (!r) return; if (set.length === 1) { const o = set[0]; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; const path = (q) => q ? `${path(q.parent)}/${q.name || q.type}` : ''; lines.push(`${path(o)} #${all.indexOf(o)} -> ${r.map((v) => v.toFixed(1))} box ${b.min.toArray().map((v) => v.toFixed(0))}..${b.max.toArray().map((v) => v.toFixed(0))} ${o.isInstancedMesh ? `instanced ${o.count}` : ''} uniforms ${Object.keys(o.material.uniforms ?? {}).filter((k) => !/^u(Fog|Time|Res|Snap)/.test(k)).slice(-6)}`); return; } await halve(set.slice(0, set.length >> 1)); await halve(set.slice(set.length >> 1)); };
  await halve(all);
  return lines;
}, { room, view, pts });
console.log(out.join('\n'));
await browser.close();
