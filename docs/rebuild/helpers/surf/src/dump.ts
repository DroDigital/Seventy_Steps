import { TEXTURE_KINDS, generateTexture, texelsOf } from '$S/wt/surfaces/src/render/textures';
import { formField, hasForm } from '$S/wt/surfaces/src/render/reliefForm';
import { SURFACE_RELIEF } from '$S/wt/surfaces/src/data/surfaceRelief';
import { writeFileSync } from 'node:fs';
const out = process.argv[2];
const meta: Record<string, unknown> = {};
for (const k of TEXTURE_KINDS) {
  const n = texelsOf(k);
  const px = generateTexture(k, 8, true);
  writeFileSync(out + '/' + k + '.rgba', px);
  const f = hasForm(k) ? formField(k, 8, n) : null;
  if (f) writeFileSync(out + '/' + k + '.h', new Uint8Array(f.buffer));
  meta[k] = { n, deep: SURFACE_RELIEF.kinds[k]?.deep ?? 0, form: !!f };
}
writeFileSync(out + '/meta.json', JSON.stringify(meta));
