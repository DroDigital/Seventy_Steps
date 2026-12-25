/**
 * The itch.io page, laid out to be pasted (docs/ITCH_PAGE.md). itch.io's pages are edited by hand only, so this makes one page out of
 * `packaging/itch-page/` with everything in the order itch.io's forms ask for it: a preview, a Copy button on every field, the pictures
 * to save, and the description put together with the links itch.io gives them. Writes to `store/itch/page/` (ignored by git): open its
 * index.html.
 *
 *   node tools/itch_page.mjs
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const from = 'packaging/itch-page';
const out = 'store/itch/page';
const read = (file) => readFileSync(`${from}/${file}`, 'utf8').trim();
const fill = (text, values) => Object.entries(values).reduce((t, [name, value]) => t.replaceAll(`{{${name}}}`, () => value), text);

const page = JSON.parse(read('page.json'));
const description = read('description.html');
const installHtml = read('install.html');
mkdirSync(out, { recursive: true });
for (const { file } of page.pictures) copyFileSync(`${from}/${file}`, `${out}/${file}`);

const trailer = existsSync(`${out}/trailer.mp4`) ? 'trailer.mp4' : ''; // (tools/itch_trailer.mjs's; without it the page is laid out without)
const data = { ...page, trailer, description, installHtml, css: read('style.css'), cssRequest: read('css-request.txt') };
writeFileSync(`${out}/index.html`, fill(read('kit.html'), { install: installHtml, data: JSON.stringify(data).replaceAll('<', '\\u003c') }));

const demos = Object.entries(page.uploads).filter(([channel]) => channel.endsWith('-demo'));
writeFileSync(`${out}/preview.html`, fill(read('preview.html'), {
  ...Object.fromEntries(page.theme.map((t) => [t.field, t.value])),
  description: fill(description, Object.fromEntries(page.pictures.filter((p) => p.slot).map((p) => [p.slot, p.file]))),
  install: installHtml,
  demos: demos.map(([, name]) => `<div class="upload"><span class="button">Download</span><b>${name}</b></div>`).join('\n      '),
  trailer: trailer && `<video class="shot" controls preload="none" playsinline poster="trailer.jpg" src="${trailer}"></video>`,
  shots: '<div class="shot">your screenshots</div>'.repeat(5),
}));
console.log(`${out}/index.html`);
