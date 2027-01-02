// node --experimental-strip-types torn.mjs <file.s7m>...: corners that meet in one place and are on two sides of a cut, by level, with the places met.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createRequire } from 'node:module';
const { parseModel } = await import('/home/user/Seventy_Steps/src/render/models/modelFormat.ts');
for (const f of process.argv.slice(2)) {
  const b = readFileSync(f); const m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const names = Object.keys(m.sever); if (!names.length) continue;
  // the parts that hang from each severed part: by the bones' tree
  const partOf = m.bones.map((_, i) => m.parts.findIndex((p) => p.bones.includes(i)));
  const up = m.parts.map((p, i) => { let k = m.bones[p.bones[0]].parent; for (const q of p.bones) { let a = m.bones[q].parent; while (a >= 0 && partOf[a] === i) a = m.bones[a].parent; k = a; break; } return k < 0 ? -1 : partOf[k]; });
  const below = (p) => m.parts.map((_, q) => { let a = q; for (let n = 0; a >= 0 && n < 99; n++) { if (a === p) return true; a = up[a]; } return false; });
  const cuts = names.map((n) => below(m.parts.findIndex((p) => p.name === n)));
  const side = m.parts.map((_, p) => cuts.reduce((s, c, i) => s + (c[p] ? 2 ** i : 0), 0));
  const out = m.lods.map((lod) => { const met = new Map(); let torn = 0; for (let v = 0; v < lod.verts; v++) { const k = `${lod.pos[v * 3]},${lod.pos[v * 3 + 1]},${lod.pos[v * 3 + 2]}`; const s = side[lod.part[v]]; const a = met.get(k); if (a === undefined) met.set(k, s); else if (a !== s) torn++; } return `${torn}/${met.size}`; });
  console.log(basename(f, '.s7m').padEnd(24), out.join('  '), names.join(','));
}
