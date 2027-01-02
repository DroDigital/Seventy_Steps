import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { generateTexture } from '../src/render/textures.ts';
import { PROP_LOOKS, propLook } from '../src/data/propLooks.ts';
test('means', () => {
  const out: string[] = [];
  for (const k of ['bark', 'rock', 'stone', 'cloth'] as const) {
    const t = generateTexture(k, 4); let r = 0, g = 0, b = 0; const n = t.length / 4;
    for (let i = 0; i < n; i++) { r += t[i * 4]!; g += t[i * 4 + 1]!; b += t[i * 4 + 2]!; }
    out.push([k, (r / n / 255).toFixed(3), (g / n / 255).toFixed(3), (b / n / 255).toFixed(3)].join(' '));
  }
  void PROP_LOOKS; void propLook;
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/means.txt', out.join('\n'));
});
