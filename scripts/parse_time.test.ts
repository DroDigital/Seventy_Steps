import { readdirSync, readFileSync } from 'node:fs';
import { it } from 'vitest';
import { parseModel as now } from '/home/user/Seventy_Steps/src/render/models/modelFormat';
import { parseModel as before } from '/home/user/before/src/render/models/modelFormat';
it('times', () => {
  const dir = '/home/user/Seventy_Steps/public/creatures/models/';
  const files = readdirSync(dir).filter((f) => f.endsWith('.s7m')).map((f) => { const b = readFileSync(dir + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; });
  for (const [name, parse] of [['before', before], ['now', now], ['before', before], ['now', now]] as const) {
    const t = performance.now();
    for (const f of files) parse(f);
    console.log(name, files.length, 'models', Math.round(performance.now() - t), 'ms');
  }
}, 60000);
