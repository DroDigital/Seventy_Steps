// node --experimental-strip-types posed.mjs <file.s7m> <out.f32> <clip>:<frame> ...   the corners of level 0 as the game's own pose has them (float32, x y z), a pose after the other.
// With `list` instead of poses: the clips and how many frames each has.
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from '/home/user/Seventy_Steps/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: '/home/user/Seventy_Steps', logLevel: 'error', server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', define: { __DEMO__: 'false' }, optimizeDeps: { noDiscovery: true }, cacheDir: '/tmp/claude-0/s/094454384426/scratchpad/work/vitecache' });
const { parseModel } = await server.ssrLoadModule('/src/render/models/modelFormat.ts');
const { boneMatrices, createPose, createScratch, sampleClip } = await server.ssrLoadModule('/src/render/models/modelPose.ts');
const { morphOffsets } = await server.ssrLoadModule('/src/render/models/modelMorphs.ts');
const [file, out, ...want] = process.argv.slice(2);
const b = readFileSync(file);
const m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
if (want[0] === 'list') { for (const [n, c] of m.clips) console.log(n, c.frames ?? c.length ?? Object.keys(c)); process.exit(0); }
const l = m.lods[0]; const soft = morphOffsets(m, 0); const n = m.bones.length; const s = createScratch(n); const mats = new Float32Array(n * 12); const pose = createPose(n);
const res = new Float32Array(want.length * l.verts * 3);
want.forEach((w, k) => {
  const [clip, f] = w.split(':');
  if (clip !== 'rest') sampleClip(m.clips.get(clip), Number(f), pose); else { pose.morph.fill(0); pose.rot.fill(0); for (let i = 0; i < n; i++) pose.rot[i * 4 + 3] = 1; pose.pos.fill(0); pose.scl.fill(1); }
  boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, mats, 0);
  const at = Float32Array.from(l.pos); soft.forEach((d, i) => { const w = pose.morph[i]; if (w) for (let q = 0; q < at.length; q++) at[q] += d[q] * w; });
  for (let v = 0; v < l.verts; v++) {
    const [x, y, z] = [at[v * 3], at[v * 3 + 1], at[v * 3 + 2]]; let [X, Y, Z] = [0, 0, 0];
    for (let j = 0; j < 4; j++) {
      const wt = l.weights[v * 4 + j] / 255; if (!wt) continue;
      const o = l.bones[v * 4 + j] * 12;
      X += wt * (mats[o] * x + mats[o + 1] * y + mats[o + 2] * z + mats[o + 3]);
      Y += wt * (mats[o + 4] * x + mats[o + 5] * y + mats[o + 6] * z + mats[o + 7]);
      Z += wt * (mats[o + 8] * x + mats[o + 9] * y + mats[o + 10] * z + mats[o + 11]);
    }
    const o = (k * l.verts + v) * 3; res[o] = X; res[o + 1] = Y; res[o + 2] = Z;
  }
});
writeFileSync(out, Buffer.from(res.buffer));
console.log(l.verts, l.tris, want.length); process.exit(0);
