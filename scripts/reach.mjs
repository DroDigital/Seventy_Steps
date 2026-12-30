// reach.mjs <from file> <to pattern>: which chains of imports lead from one module to those matching (static imports only).
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
const [from, pat] = process.argv.slice(2);
const re = new RegExp(pat);
const seen = new Map([[resolve(from), null]]);
const queue = [resolve(from)];
const find = (base, spec) => { const p = resolve(dirname(base), spec); for (const e of ['.ts', '/index.ts', '.js', '']) if (existsSync(p + e) && !/\/$/.test(p + e)) return p + e; return null; };
while (queue.length) {
  const f = queue.shift();
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/^\s*(?:import|export)\s+(?!type)(?:[\s\S]*?from\s+)?['"](\.[^'"]+)['"]/gm)) {
    const t = find(f, m[1].replace(/\?.*$/, ''));
    if (!t || seen.has(t) || !/\.ts$/.test(t)) continue;
    seen.set(t, f); queue.push(t);
  }
}
const hits = [...seen.keys()].filter((f) => re.test(relative('.', f)));
for (const h of hits.slice(0, 40)) { const chain = []; for (let f = h; f; f = seen.get(f)) chain.unshift(relative('.', f)); console.log(chain.join(' > ')); }
console.log(`${seen.size} modules reached, ${hits.length} match`);
