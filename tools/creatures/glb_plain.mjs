// A glb packed with EXT_meshopt_compression (Tripo AI's own download) written again plain, so Blender's importer reads it
// (tools/creatures/tripo_body.py; docs/TOOLS.md):
//
//   node tools/creatures/glb_plain.mjs <in.glb> <out.glb>
//
// Only the buffer views are unpacked (three's own decoder, already a dependency); meshes, skins, images and names are as they were.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const EXT = 'EXT_meshopt_compression';
const [src, out] = process.argv.slice(2);
if (!src || !out) throw new Error('glb_plain.mjs <in.glb> <out.glb>');
const file = readFileSync(src);
if (file.readUInt32LE(0) !== 0x46546c67) throw new Error('not a glb');
const chunks = [];
for (let at = 12; at < file.length;) {
  const size = file.readUInt32LE(at);
  chunks.push({ type: file.readUInt32LE(at + 4), data: file.subarray(at + 8, at + 8 + size) });
  at += 8 + size;
}
const json = JSON.parse(chunks.find((c) => c.type === 0x4e4f534a).data.toString('utf8'));
const bin = chunks.find((c) => c.type === 0x004e4942)?.data ?? Buffer.alloc(0);
await MeshoptDecoder.ready;
const parts = [];
let length = 0;
for (const view of json.bufferViews ?? []) {
  const packed = view.extensions?.[EXT];
  let bytes;
  if (packed) {
    bytes = new Uint8Array(packed.count * packed.byteStride);
    const from = bin.subarray(packed.byteOffset ?? 0, (packed.byteOffset ?? 0) + packed.byteLength);
    MeshoptDecoder.decodeGltfBuffer(bytes, packed.count, packed.byteStride, from, packed.mode, packed.filter);
    delete view.extensions[EXT];
    if (!Object.keys(view.extensions).length) delete view.extensions;
    if (packed.byteStride && view.byteStride === undefined && packed.mode === 'ATTRIBUTES') view.byteStride = packed.byteStride;
  } else {
    bytes = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  }
  view.buffer = 0;
  view.byteOffset = length;
  view.byteLength = bytes.length;
  parts.push(bytes);
  const pad = (4 - (bytes.length % 4)) % 4;
  if (pad) parts.push(new Uint8Array(pad));
  length += bytes.length + pad;
}
json.buffers = [{ byteLength: length }];
for (const key of ['extensionsUsed', 'extensionsRequired']) {
  if (json[key]) {
    json[key] = json[key].filter((e) => e !== EXT);
    if (!json[key].length) delete json[key];
  }
}
let text = Buffer.from(JSON.stringify(json), 'utf8');
if (text.length % 4) text = Buffer.concat([text, Buffer.alloc(4 - (text.length % 4), 0x20)]);
const body = Buffer.concat(parts);
const head = Buffer.alloc(12);
head.writeUInt32LE(0x46546c67, 0);
head.writeUInt32LE(2, 4);
head.writeUInt32LE(12 + 8 + text.length + 8 + body.length, 8);
const chunk = (type, data) => {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(data.length, 0);
  h.writeUInt32LE(type, 4);
  return Buffer.concat([h, data]);
};
writeFileSync(out, Buffer.concat([head, chunk(0x4e4f534a, text), chunk(0x004e4942, body)]));
console.log(`${out}: ${length} bytes of buffers, ${json.bufferViews?.length ?? 0} views`);
