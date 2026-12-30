// Takes frames of the running game with their depth and camera, for the lab of the transition. node world_frames.mjs <out dir> <place ...>
import { writeFileSync, mkdirSync } from 'node:fs';
import { blind, drawn, openGame, settle } from '/home/user/Seventy_Steps/tools/shot_page.mjs';
const [out, ...places] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { browser, page } = await openGame('http://127.0.0.1:5173', { near: Number(process.env.NEAR ?? 2), errors: true });
console.log('in the world');
if (places[0] === 'list') {
  console.log(JSON.stringify(await page.evaluate(async () => {
    const { worldLayout } = await import('/src/world/placements.ts');
    const cp = await import('/src/systems/checkpoints.ts');
    const l = worldLayout();
    return { signs: l.signs.map((s) => `${s.id}:${s.region}`), keys: Object.keys(l), cp: Object.keys(cp), gates: (l.gates ?? []).map((g) => `${g.id}:${g.region ?? ''}:${g.to ?? ''}`), dungeons: l.dungeons.map((d) => d.layout.def.id) };
  })));
  await browser.close();
  process.exit();
}
await page.evaluate(async () => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
});
for (const place of places) {
  const t = Date.now();
  try {
    await blind(page, true);
    await page.evaluate(async (place) => {
      const [what, turn = '0', back = '0', side = '0'] = place.split('@');
      const { worldLayout } = await import('/src/world/placements.ts');
      const { teleport, gatePlace } = await import('/src/systems/checkpoints.ts');
      const g = window.game;
      const l = worldLayout();
      const sign = l.signs.find((s) => s.id === what);
      const gate = gatePlace(what);
      const dungeon = l.dungeons.find((d) => d.layout.def.id === what);
      let at;
      if (sign) at = { x: sign.rest?.x ?? sign.x, z: (sign.rest?.z ?? sign.z + 2), yaw: 0 };
      if (sign) at.yaw = Math.atan2(sign.x - at.x, sign.z - at.z);
      else if (gate) at = { x: gate.x + Math.sin(gate.yaw) * 3.2, z: gate.z + Math.cos(gate.yaw) * 3.2, yaw: gate.yaw + Math.PI };
      else if (dungeon) { const r = dungeon.layout.rooms[1] ?? dungeon.layout.rooms[0]; const b = r.rect ?? r; at = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, yaw: 0 }; }
      else { const [x, z] = what.split(',').map(Number); at = { x, z, yaw: 0 }; }
      at.yaw += (Number(turn) * Math.PI) / 180;
      at.x += -Math.sin(at.yaw) * Number(back) - Math.cos(at.yaw) * Number(side);
      at.z += -Math.cos(at.yaw) * Number(back) + Math.sin(at.yaw) * Number(side);
      teleport(g, at);
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.__gate = gate ? [gate.x, g.world.ground(gate.x, gate.z), gate.z, gate.yaw] : null;
      window.world.update(at.x, at.z, 300000);
    }, place);
    await settle(page, 1500);
    await drawn(page, 2);
    const r = await page.evaluate(async () => {
      const { worldUniforms } = await import('/src/render/worldMaterial.ts');
      const { game, pipeline } = window;
      const u = pipeline.post.uniforms;
      const shot = pipeline.shot().toDataURL('image/png');
      const R = pipeline.renderer;
      const T = window.__three ?? (window.__three = await (async () => { const src = await (await fetch('/src/render/pipeline.ts')).text(); return import(src.match(/from "(\/node_modules\/[^"]*deps\/three\.js[^"]*)"/)[1]); })());
      const [w, h] = [pipeline.size.x, pipeline.size.y];
      const target = new T.WebGLRenderTarget(w, h, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
      const colour = Object.entries(u).find(([k, v]) => /^t/.test(k) && v.value && v.value !== u.tDepth.value && k !== 'tBloom' && k !== 'tBloomWide');
      const mat = new T.ShaderMaterial({ uniforms: { d: { value: u.tDepth.value }, c: { value: colour[1].value } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D d; uniform sampler2D c; void main(){ gl_FragColor = vec4(texture2D(d, vUv).x, texture2D(c, vUv).a, 0.0, 1.0); }', depthTest: false, depthWrite: false });
      const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      const mesh = new T.Mesh(tri, mat); mesh.frustumCulled = false; const sc = new T.Scene(); sc.add(mesh);
      const draw = R.__draw ?? R.render.bind(R);
      R.setRenderTarget(target); draw(sc, new T.Camera());
      const buf = new Float32Array(w * h * 4); R.readRenderTargetPixels(target, 0, 0, w, h, buf); R.setRenderTarget(null); target.dispose();
      const two = new Float32Array(w * h * 2); for (let i = 0; i < w * h; i++) { two[i * 2] = buf[i * 4]; two[i * 2 + 1] = buf[i * 4 + 1]; }
      let s = ''; const bytes = new Uint8Array(two.buffer); for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
      const tr = game.ecs.c.transform.get(game.player.id);
      return { w, h, shot, depth: btoa(s), colour: colour[0], camPos: u.uCamPos.value.toArray(), camWorld: u.uCamWorld.value.toArray(), projInv: u.uProjInv.value.toArray(), proj: u.uProj.value.toArray(), view: u.uView.value.toArray(), flame: worldUniforms.uFlamePos.value.toArray(), feet: [tr.pos.x, tr.pos.y, tr.pos.z], yaw: tr.yaw, region: game.overworld?.region, gate: window.__gate };
    });
    const name = place.replace(/[^a-z0-9_]/gi, '-');
    writeFileSync(`${out}/${name}.png`, Buffer.from(r.shot.split(',')[1], 'base64'));
    writeFileSync(`${out}/${name}.depth`, Buffer.from(r.depth, 'base64'));
    const { shot, depth, ...rest } = r;
    writeFileSync(`${out}/${name}.json`, JSON.stringify(rest));
    console.log(place, `${((Date.now() - t) / 1000).toFixed(0)} s`, r.region, r.w, r.h, r.colour);
  } catch (e) {
    console.log(place, 'failed', String(e).slice(0, 500));
  }
}
await browser.close();
