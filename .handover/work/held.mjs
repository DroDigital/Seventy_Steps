// node --experimental-strip-types held.mjs <file.s7m>...: triangles no one part of the sheet holds whole, by level, with their share of the skin.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const { parseModel } = await import('/home/user/Seventy_Steps/src/render/models/modelFormat.ts');
for (const f of process.argv.slice(2)) {
  const b = readFileSync(f);
  const m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  if (!m.sheet) { console.log(basename(f), 'no sheet'); continue; }
  const [w, h] = m.sheet.size;
  const e = 0.6;
  const all = [...m.sheet.pieces, ...m.sheet.patches];
  const inn = (p, [x, y]) => x >= p.at[0] - e && x <= p.at[0] + p.size[0] + e && y >= p.at[1] - e && y <= p.at[1] + p.size[1] + e;
  const out = m.lods.map((l) => {
    let [n, bad, whole] = [0, 0, 0];
    for (let i = 0; i < l.index.length; i += 3) {
      const t = [0, 1, 2].map((q) => l.index[i + q]);
      const T = t.map((v) => [(l.uv[v * 2] / 65535) * w, (l.uv[v * 2 + 1] / 65535) * h]);
      const P = t.map((v) => [0, 1, 2].map((r) => l.pos[v * 3 + r]));
      const [u, z] = [P[1].map((x, r) => x - P[0][r]), P[2].map((x, r) => x - P[0][r])];
      const area = Math.hypot(u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]) / 2;
      whole += area;
      if (!all.some((p) => T.every((c) => inn(p, c)))) { n++; bad += area; }
    }
    return `${n} of ${l.index.length / 3} (${((bad / whole) * 100).toFixed(3)}%)`;
  });
  const was = m.lods.map((l) => (l.was ? 'was' : '-')).join('/');
  console.log(basename(f).padEnd(26), out.join(' | '), '| pages', m.pages.map((p) => `${p.name} ${p.size}`).join(', '), '| was', was);
}
