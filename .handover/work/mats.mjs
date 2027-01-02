// node mats.mjs <file.s7m> <out.f32> [every]   every clip's bones as the game poses them (float32, 12 a bone: three rows of four, rest point to world), a pose after the other;
// prints as JSON the poses: [clip, frame, clip's frames]. The rest pose comes first. `every`: about how many frames between two poses (10).
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from '/home/user/Seventy_Steps/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: '/home/user/Seventy_Steps', logLevel: 'silent', server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom', define: { __DEMO__: 'false' }, optimizeDeps: { noDiscovery: true }, cacheDir: '/tmp/claude-0/s/094454384426/scratchpad/work/vitecache' });
const { parseModel } = await server.ssrLoadModule('/src/render/models/modelFormat.ts');
const { boneMatrices, createPose, createScratch, sampleClip } = await server.ssrLoadModule('/src/render/models/modelPose.ts');
const [file, out, every = '10'] = process.argv.slice(2);
const b = readFileSync(file);
const m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const n = m.bones.length; const s = createScratch(n); const pose = createPose(n); const poses = [['rest', 0, 1]];
for (const [name, c] of m.clips) { const k = Math.max(3, Math.min(14, Math.round(c.frames / Number(every)))); for (let i = 0; i < k; i++) poses.push([name, Math.round((c.frames * (i + 0.5)) / k * 10) / 10, c.frames]); }
const res = new Float32Array(poses.length * n * 12);
poses.forEach(([clip, f], k) => {
  if (clip === 'rest') { pose.rot.fill(0); for (let i = 0; i < n; i++) pose.rot[i * 4 + 3] = 1; pose.pos.fill(0); pose.scl.fill(1); } else sampleClip(m.clips.get(clip), f, pose);
  boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, res, k * n * 12);
});
writeFileSync(out, Buffer.from(res.buffer)); console.log(JSON.stringify(poses)); process.exit(0);
