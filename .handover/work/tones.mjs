// node --experimental-strip-types --no-warnings tones.mjs : how grey each dressed creature's picture is, and how much its colour is lifted at its share by the realms' tones
import { readFileSync, readdirSync } from 'node:fs';
import { toneOf, chromaOf } from '/home/user/Seventy_Steps/src/render/spriteTone.ts';
import { luma } from '/home/user/Seventy_Steps/src/render/palette.ts';
import { MODEL_TONE_SHARE, PICTURE_TONE_SHARE } from '/home/user/Seventy_Steps/src/data/creatureFx.ts';
const W = '/tmp/claude-0/s/094454384426/scratchpad/worn/';
const rows = [];
for (const f of readdirSync(W).filter((f) => f.endsWith('.s7m'))) {
  const b = readFileSync(W + f), n = b.readUInt32LE(8), meta = JSON.parse(b.subarray(12, 12 + n).toString());
  const id = f.slice(0, -4), m = meta.matter, share = MODEL_TONE_SHARE[id] ?? PICTURE_TONE_SHARE;
  const rel = chromaOf(m).length / Math.max(0.05, luma(m));
  const lifts = [[0.42, 0.5, 0.72], [0.5, 0.42, 0.6], [0.6, 0.5, 0.36], [0.4, 0.55, 0.5]].map((r) => toneOf(m, r, share, true).boost);
  rows.push([rel, id, share, m.map((v) => v.toFixed(2)).join(' '), lifts.map((v) => v.toFixed(2)).join(' ')]);
}
rows.sort((a, b) => a[0] - b[0]);
for (const r of rows.slice(0, 60)) console.log(r[0].toFixed(3), r[1].padEnd(24), String(r[2]).padEnd(5), r[3], ' lift', r[4]);
