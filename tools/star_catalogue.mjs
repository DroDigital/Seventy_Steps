/**
 * Writes src/data/starCatalogue.ts: the true stars, brightest first, down to a magnitude (docs/SKIES.md). From `stars.6.json` of the npm package d3-celestial (Olaf Frohn, BSD 3-clause),
 * which has them from the Extended Hipparcos Compilation (Anderson and Francis, 2012).
 *
 *   npm pack d3-celestial && tar xzf d3-celestial-*.tgz && node tools/star_catalogue.mjs package/data/stars.6.json [4.7]
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [file, most = '4.7'] = process.argv.slice(2);
const stars = JSON.parse(readFileSync(file, 'utf8')).features
  .map((f) => ({ ra: ((f.geometry.coordinates[0] % 360) + 360) % 360, dec: f.geometry.coordinates[1], mag: f.properties.mag, bv: Number(f.properties.bv) || 0 }))
  .filter((s) => s.mag <= Number(most))
  .sort((a, b) => a.mag - b.mag);
const bytes = Buffer.alloc(stars.length * 6);
stars.forEach((s, i) => {
  bytes.writeUInt16LE(Math.round((s.ra / 360) * 65535), i * 6);
  bytes.writeInt16LE(Math.round((s.dec / 90) * 32767), i * 6 + 2);
  bytes.writeUInt8(Math.round((s.mag + 2) * 30), i * 6 + 4);
  bytes.writeUInt8(Math.round((Math.min(2, Math.max(-0.4, s.bv)) + 0.4) * 100), i * 6 + 5);
});
writeFileSync('src/data/starCatalogue.ts', `/**
 * The true stars (2026-12-31; docs/SKIES.md): the ${stars.length} brightest of the whole heavens, brightest first, each where it stands, as bright as it is and of its own colour.
 * Written by tools/star_catalogue.mjs; not by hand. From d3-celestial (Olaf Frohn, BSD 3-clause: public/licences or docs/ASSETS.md), out of the Extended Hipparcos Compilation.
 * Six bytes a star: right ascension, declination, magnitude, colour index. Data only.
 */

export interface Star {
  ra: number; // radians
  dec: number;
  mag: number;
  bv: number; // the colour index: under 0 blue, 0.6 the sun's, over 1.4 red
}

const PACKED = '${bytes.toString('base64')}';

export function starCatalogue(): Star[] {
  const bytes = Uint8Array.from(atob(PACKED), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  return Array.from({ length: bytes.length / 6 }, (_, i) => ({
    ra: (view.getUint16(i * 6, true) / 65535) * Math.PI * 2,
    dec: (view.getInt16(i * 6 + 2, true) / 32767) * (Math.PI / 2),
    mag: view.getUint8(i * 6 + 4) / 30 - 2,
    bv: view.getUint8(i * 6 + 5) / 100 - 0.4,
  }));
}
`);
console.log(stars.length, bytes.length);
