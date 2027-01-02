/**
 * Brings one of the four eyes' sculpts back from Tripo Studio (tools/eye/sources.json), for tools/eye/bake.py. The game itself needs none of them:
 * it reads the baked public/eye/*.s7m.
 *
 *   1. export the model named in sources.json (`model_id`) as a GLB with a texture of 2048: Tripo Studio, or its MCP server's tripo_export_model
 *   2. node tools/eye/fetch.mjs <lucid|uneasy|fractured|unmoored> "<the export's download link>"
 *
 * The link is signed and lasts an hour or so: it is used once and neither written down nor printed. The file goes to tools/eye/build/<band>.glb (not in
 * git), and is held against the bytes the eye was baked from: another export of the same model may be packed differently, which is said, not hidden.
 */

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { eyes } = JSON.parse(readFileSync(join(here, 'sources.json'), 'utf8'));
const [band, link] = process.argv.slice(2);
if (!eyes[band] || !link) {
  throw new Error(`usage: fetch.mjs <${Object.keys(eyes).join('|')}> "<download link>"`);
}
const { protocol, hostname } = new URL(link);
if (protocol !== 'https:' || !/(^|\.)tripo3d\.(com|ai)$/.test(hostname)) {
  throw new Error(`not a download link of Tripo's (${hostname})`);
}

let answer;
try {
  answer = await fetch(link);
} catch (e) {
  throw new Error(`could not reach ${hostname}: ${e.cause?.code ?? e.name}`); // (the error itself may quote the link)
}
if (!answer.ok) {
  throw new Error(`${hostname} answered ${answer.status}: the link may have run out, ask for a new one`);
}
const bytes = Buffer.from(await answer.arrayBuffer());
if (bytes.subarray(0, 4).toString('latin1') !== 'glTF') {
  throw new Error('what came back is no GLB');
}
const file = join(here, 'build', `${band}.glb`);
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, bytes);
const sum = createHash('sha256').update(bytes).digest('hex');
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
const faces = gltf.meshes.flatMap((m) => m.primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
const pictures = (gltf.images ?? []).map((i) => `${i.name ?? 'picture'} ${i.mimeType} ${Math.round(gltf.bufferViews[i.bufferView].byteLength / 1024)} KB`);
console.log(`${band}: ${(bytes.length / 2 ** 20).toFixed(1)} MB, ${faces} faces, ${pictures.join(', ') || 'no picture'}; packed with ${(gltf.extensionsUsed ?? []).join(', ') || 'nothing'}`);
const known = { [eyes[band].sha256]: 'the very bytes it was baked from', [eyes[band].again]: 'the export of 2026-12-30: the same model, packed anew' };
console.log(known[sum] ?? `not the same bytes as it was baked from (sha256 ${sum}): if it is the same model, record it in sources.json for bake.py to take it`);
