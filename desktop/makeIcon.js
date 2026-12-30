/** Build the app icons at their native sizes so packaging keeps the heavier strokes of the smaller ones. */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { iconPng, iconPixels } from './icon.js';

// A 32-bit Windows bitmap has a bottom-up BGRA plane and a padded one-bit mask.
// Small DIB entries also work in older icon readers. 256px uses a PNG entry.
function bitmap(n, pixels) {
  const row = Math.ceil(n / 32) * 4;
  const data = Buffer.alloc(40 + n * n * 4 + row * n);
  data.writeUInt32LE(40, 0);
  data.writeUInt32LE(n, 4);
  data.writeUInt32LE(2 * n, 8);
  data.writeUInt16LE(1, 12);
  data.writeUInt16LE(32, 14);
  data.writeUInt32LE(n * n * 4, 20);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = 4 * ((n - y - 1) * n + x);
      const b = 40 + 4 * (n * y + x);
      data[b] = pixels[a + 2];
      data[b + 1] = pixels[a + 1];
      data[b + 2] = pixels[a];
      data[b + 3] = pixels[a + 3];
      if (!pixels[a + 3]) data[40 + n * n * 4 + y * row + (x >> 3)] |= 128 >> (x & 7);
    }
  return data;
}

function ico(frames) {
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let p = header.length;
  for (const [index, [n, bytes]] of frames.entries()) {
    const k = 6 + index * 16;
    header[k] = header[k + 1] = n === 256 ? 0 : n;
    header.writeUInt16LE(1, k + 4);
    header.writeUInt16LE(32, k + 6);
    header.writeUInt32LE(bytes.length, k + 8);
    header.writeUInt32LE(p, k + 12);
    p += bytes.length;
  }
  return Buffer.concat([header, ...frames.map((f) => f[1])]);
}

function icns(type, data) {
  const header = Buffer.alloc(8);
  header.write(type, 0, 'ascii');
  header.writeUInt32BE(data.length + 8, 4);
  return Buffer.concat([header, data]);
}

const build = new URL('../build/', import.meta.url);
mkdirSync(build, { recursive: true });
const save = (name, data) => writeFileSync(new URL(name, build), data);

const windowIcon = iconPng(256);
const windows = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256].map((n) => [n, n === 256 ? windowIcon : bitmap(n, iconPixels(n))]);
save('icon.ico', ico(windows));

// Each Mac slot holds an inset tile and its shadow. The Retina slots share pixels with larger 1x slots.
const apple = new Map();
for (const n of [16, 32, 64, 128, 256, 512, 1024]) apple.set(n, iconPng(n, 'mac'));
const entries = {
  icp4: 16,
  icp5: 32,
  icp6: 64,
  ic07: 128,
  ic08: 256,
  ic09: 512,
  ic10: 1024,
  ic11: 32,
  ic12: 64,
  ic13: 256,
  ic14: 512,
};
const sizes = Object.entries(entries).map(([type, n]) => icns(type, apple.get(n)));
save('icon.icns', icns('icns', Buffer.concat(sizes)));
save('icon-mac.png', apple.get(1024));
save('icon.png', iconPng(1024));

save('avatar.png', iconPng(1024, 'plain'));

// All package scripts build dist/ before this step. Keep the rendering cost out of startup.
if (existsSync(new URL('../dist/index.html', import.meta.url))) {
  writeFileSync(new URL('../dist/window-icon.png', import.meta.url), windowIcon);
}
