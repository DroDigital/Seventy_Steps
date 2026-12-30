// The built game as the packaged app serves it: its bundle from one folder, its files from public/. usage: node serve_dist.mjs <dist> <port>
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
const [dist, port] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
createServer((q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
  const name = path === '/' ? '/index.html' : path;
  const file = [join(dist, name), join('/home/user/Seventy_Steps/public', name)].find((f) => existsSync(f) && statSync(f).isFile());
  if (!file) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': statSync(file).size, 'cache-control': 'no-cache' });
  createReadStream(file, { highWaterMark: 1 << 20 }).pipe(r);
}).listen(Number(port), () => console.log('serving', dist, 'at', port));
