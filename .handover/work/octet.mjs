import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import http from 'node:http';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const jpg = readFileSync('/home/user/Seventy_Steps/public/people/textures/dyer.jpg');
const s = http.createServer((q, r) => { r.setHeader('content-type', q.url === '/' ? 'text/html' : 'application/octet-stream'); r.end(q.url === '/' ? '<p>' : jpg); }).listen(5199);
const b = await chromium.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:5199/');
console.log(await p.evaluate(async () => { const blob = await (await fetch('/a.jpg')).blob(); const out = [blob.type]; for (const o of [undefined, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }]) try { const i = await createImageBitmap(blob, ...(o ? [o] : [])); out.push(i.width); } catch (e) { out.push(String(e)); } return out; }));
await b.close(); s.close();
