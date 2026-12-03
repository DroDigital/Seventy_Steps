/**
 * Measures what a creature's model must sit beside (docs/CREATURE_MODELS.md §6): the texel density (texels to the metre) and the
 * triangle scale (the median edge, in metres, weighted by area) of the world's meshes about the investigator and of his own
 * figure, read from the running game's scene. Needs Playwright with a Chromium and the dev server (`npm run dev`).
 *
 *   node tools/creatures/measure_world.mjs [--url http://127.0.0.1:5173] [--route '?fresh&debug']
 */

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const route = flag('--route', '?fresh&debug');

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
await page.goto(`${base}/${route}`);
await page.waitForFunction(() => window.game && window.camera && window.scene, null, { timeout: 240000 });
await page.waitForTimeout(8000);

const rows = await page.evaluate(async () => {
  const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => import('three'));
  const me = window.game.ecs.c.transform.get(window.game.player.id).pos;
  const groups = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  window.scene.updateMatrixWorld(true);
  window.scene.traverse((o) => {
    if (!o.isMesh || !o.visible || o.isInstancedMesh) return;
    const g = o.geometry, m = o.material;
    const pos = g?.attributes?.position, uv = g?.attributes?.uv, u = m?.uniforms;
    if (!pos || !uv || !u?.uUvScale || !u?.uMap?.value?.image) return;
    const centre = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const who = u.uCharacter?.value === 2 ? 'investigator' : u.uCharacter?.value === 1 ? 'figure' : 'world';
    if (who === 'world' && Math.hypot(centre.x - me.x, centre.z - me.z) > 90) return;
    const tex = u.uMap.value, size = tex.image.width;
    const key = `${who}:${tex.name?.split(':')[0] ?? '?'}`;
    const row = groups.get(key) ?? groups.set(key, { key, tris: 0, area: 0, edges: [], dens: [] }).get(key);
    const idx = g.index;
    const n = idx ? idx.count : pos.count;
    const [su, sv] = [u.uUvScale.value.x, u.uUvScale.value.y];
    for (let i = 0; i < n; i += 3) {
      const [i0, i1, i2] = idx ? [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] : [i, i + 1, i + 2];
      a.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
      const area = 0.5 * new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).length();
      if (!(area > 1e-7)) continue;
      const [u0, v0, u1, v1, u2, v2] = [uv.getX(i0) * su, uv.getY(i0) * sv, uv.getX(i1) * su, uv.getY(i1) * sv, uv.getX(i2) * su, uv.getY(i2) * sv];
      const uvArea = 0.5 * Math.abs((u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0)) * size * size;
      row.tris++;
      row.area += area;
      row.edges.push([(a.distanceTo(b) + b.distanceTo(c) + c.distanceTo(a)) / 3, area]);
      if (uvArea > 0) row.dens.push([Math.sqrt(uvArea / area), area]);
    }
  });
  const median = (list) => {
    list.sort((p, q) => p[0] - q[0]);
    const total = list.reduce((s, p) => s + p[1], 0);
    let run = 0;
    for (const [v, w] of list) { run += w; if (run >= total / 2) return v; }
    return 0;
  };
  return [...groups.values()].map((r) => ({ key: r.key, tris: r.tris, area: +r.area.toFixed(1), edge: +median(r.edges).toFixed(3), texels: +median(r.dens).toFixed(1) })).sort((p, q) => q.area - p.area);
});
console.log('group                     tris    area m2  median edge m  texels/m');
for (const r of rows) console.log(r.key.padEnd(24), String(r.tris).padStart(6), String(r.area).padStart(9), String(r.edge).padStart(13), String(r.texels).padStart(9));
await browser.close();
