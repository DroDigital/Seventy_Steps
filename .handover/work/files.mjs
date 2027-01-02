// node files.mjs <port>: hands the browser files by their path (only what lies in the scratchpad or the repository's public folder), so that no photographing program holds them itself.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
const ROOTS = ['/tmp/claude-0/s/094454384426/scratchpad/', '/home/user/Seventy_Steps/public/'];
createServer((q, r) => {
  const p = resolve(decodeURIComponent(new URL(q.url, 'http://x').searchParams.get('p') ?? ''));
  let size;
  try { size = ROOTS.some((root) => p.startsWith(root)) ? statSync(p).size : undefined; } catch { size = undefined; }
  if (size === undefined) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-length': size, 'content-type': p.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
  createReadStream(p).pipe(r);
}).listen(Number(process.argv[2]), '127.0.0.1');
