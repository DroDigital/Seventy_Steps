// Decodes skeletal GLB clips (EXT_meshopt_compression or plain) into <out>/<name>.json (bones, parents, rest) + <name>.f32 (frames x bones x 10: t3 q4 s3, local), sampled evenly at the clip's own rate.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { MeshoptDecoder } = await import(req.resolve('three/addons/libs/meshopt_decoder.module.js'));
await MeshoptDecoder.ready;
const [out, ...files] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPED = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
for (const f of files) {
  const b = readFileSync(f);
  const jl = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jl).toString());
  const bin = b.length > 20 + jl ? b.subarray(28 + jl) : Buffer.alloc(0);
  const views = (j.bufferViews ?? []).map((v) => {
    const x = v.extensions?.EXT_meshopt_compression;
    if (!x) return new Uint8Array(bin.buffer.slice(bin.byteOffset + (v.byteOffset ?? 0), bin.byteOffset + (v.byteOffset ?? 0) + v.byteLength));
    const dst = new Uint8Array(x.count * x.byteStride);
    const src = new Uint8Array(bin.buffer, bin.byteOffset + (x.byteOffset ?? 0), x.byteLength);
    MeshoptDecoder.decodeGltfBuffer(dst, x.count, x.byteStride, src, x.mode, x.filter ?? 'NONE');
    return dst;
  });
  const read = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = TYPED[a.componentType], n = COMP[a.type];
    const raw = views[a.bufferView], stride = v.byteStride ?? v.extensions?.EXT_meshopt_compression?.byteStride ?? n * T.BYTES_PER_ELEMENT;
    const res = new Float32Array(a.count * n), dv = new DataView(raw.buffer, raw.byteOffset + (a.byteOffset ?? 0));
    const st = a.bufferView !== undefined && v.byteStride ? v.byteStride : n * T.BYTES_PER_ELEMENT;
    const step = v.extensions?.EXT_meshopt_compression && !v.byteStride ? Math.max(st, n * T.BYTES_PER_ELEMENT) : st;
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
      const at = k * step + c * T.BYTES_PER_ELEMENT;
      let x;
      switch (a.componentType) {
        case 5126: x = dv.getFloat32(at, true); break;
        case 5122: x = dv.getInt16(at, true); if (a.normalized) x = Math.max(x / 32767, -1); break;
        case 5120: x = dv.getInt8(at); if (a.normalized) x = Math.max(x / 127, -1); break;
        case 5123: x = dv.getUint16(at, true); if (a.normalized) x /= 65535; break;
        case 5121: x = dv.getUint8(at); if (a.normalized) x /= 255; break;
        default: x = dv.getUint32(at, true);
      }
      res[k * n + c] = x;
    }
    return { data: res, n, count: a.count };
  };
  const parent = new Array(j.nodes.length).fill(-1);
  j.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => (parent[c] = i)));
  const order = [];
  const visit = (i) => { order.push(i); (j.nodes[i].children ?? []).forEach(visit); };
  j.nodes.forEach((_, i) => parent[i] < 0 && visit(i));
  const at = new Map(order.map((n, i) => [n, i]));
  for (const anim of j.animations ?? []) {
    let end = 0, most = 0;
    const chans = anim.channels.map((c) => { const s = anim.samplers[c.sampler]; const t = read(s.input), v = read(s.output); end = Math.max(end, t.data[t.count - 1]); most = Math.max(most, t.count); return { c, s, t, v }; });
    const fps = most > 2 ? Math.round((most - 1) / end) : 24;
    const frames = Math.round(end * fps) + 1;
    const buf = new Float32Array(frames * order.length * 10);
    const rest = order.map((i) => { const n = j.nodes[i]; return { t: n.translation ?? [0, 0, 0], r: n.rotation ?? [0, 0, 0, 1], s: n.scale ?? [1, 1, 1] }; });
    for (let k = 0; k < frames; k++) order.forEach((_, i) => buf.set([...rest[i].t, ...rest[i].r, ...rest[i].s], (k * order.length + i) * 10));
    for (const { c, s, t, v } of chans) {
      const i = at.get(c.target.node), off = { translation: 0, rotation: 3, scale: 7 }[c.target.path];
      if (i === undefined || off === undefined) continue;
      const cubic = s.interpolation === 'CUBICSPLINE', n = v.n;
      let k0 = 0;
      for (let k = 0; k < frames; k++) {
        const x = Math.min(end, k / fps);
        while (k0 < t.count - 2 && t.data[k0 + 1] <= x + 1e-6) k0++;
        const [a, bb] = t.count === 1 ? [0, 0] : [k0, k0 + 1];
        const span = t.data[bb] - t.data[a], u = span > 0 ? Math.min(1, Math.max(0, (x - t.data[a]) / span)) : 0;
        const g = (q, m) => v.data[(cubic ? q * 3 + 1 : q) * n + m];
        const o = (k * order.length + i) * 10 + off;
        if (n === 4) {
          let d = 0; for (let m = 0; m < 4; m++) d += g(a, m) * g(bb, m);
          const sg = d < 0 ? -1 : 1, r = [0, 1, 2, 3].map((m) => (s.interpolation === 'STEP' ? g(a, m) : g(a, m) * (1 - u) + sg * g(bb, m) * u)), l = Math.hypot(...r);
          for (let m = 0; m < 4; m++) buf[o + m] = r[m] / l;
        } else for (let m = 0; m < n; m++) buf[o + m] = s.interpolation === 'STEP' ? g(a, m) : g(a, m) * (1 - u) + g(bb, m) * u;
      }
    }
    const name = basename(f, '.glb') + ((j.animations.length > 1) ? '.' + anim.name : '');
    writeFileSync(join(out, name + '.json'), JSON.stringify({ name, title: anim.name, fps, frames, bones: order.map((i) => j.nodes[i].name ?? `n${i}`), parent: order.map((i) => (parent[i] < 0 ? -1 : at.get(parent[i]))), rest }));
    writeFileSync(join(out, name + '.f32'), Buffer.from(buf.buffer));
  }
}
console.log('decoded', files.length);
