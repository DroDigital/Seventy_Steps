#!/usr/bin/env node
/** Print the Studio text-to-model inputs without uploading anything or using credits. */
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { cast, poses, settings } = JSON.parse(read('./sources.json'));
const all = process.argv.includes('--all');
const ids = process.argv.slice(2).filter((arg) => arg !== '--all');
const result = [];
for (const id of ids.length ? ids : Object.keys(cast)) {
  if (!Object.hasOwn(cast, id)) throw Error('Unknown figure ' + id);
  const design = read('../../docs/figure_models/' + id + '.md').match(/^## Body prompt\n\n(.+)$/m)?.[1];
  const { attempts, selected } = cast[id];
  if (!design || !attempts.some((a) => a.id === selected)) throw Error('Incomplete sheet for ' + id);
  for (const attempt of attempts) {
    if (!all && attempt.id !== selected) continue;
    const template = poses[attempt.pose];
    const prompt_text = template.prompt_text.replace('{design}', design);
    if (prompt_text.length > 1024) throw Error('Long prompt for ' + attempt.id);
    result.push({
      id: attempt.id,
      selected: attempt.id === selected,
      model: attempt.model,
      request: { ...settings, prompt_text, negative_prompt: template.negative_prompt },
    });
  }
}
console.log(JSON.stringify(result, null, 2));
