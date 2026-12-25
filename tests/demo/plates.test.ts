/**
 * The menus' views in the demo (public/plates): every one its pages ask for is among the files it ships (tools/demo/assets.ts), or a row
 * and its leaf would stand empty. Run in the demo's mode (`vitest --mode demo`), over the demo's own signs, quests and parts.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CAMERA_MODE_IDS } from '../../src/data/cameraModes';
import { OFFERED_MOUNT_IDS } from '../../src/data/mounts';
import { QUESTS } from '../../src/data/quests';
import { mountPlate, plateOf } from '../../src/ui/plates';
import { worldLayout } from '../../src/world/placements';
import { demoShip } from '../../tools/demo/assets.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const UI = join(ROOT, 'src/ui');
const file = (url: string): string => url.slice(url.lastIndexOf('/') + 1);

describe("the menus' views in the demo", () => {
  const shipped = demoShip(ROOT, new Set()).files.filter((f) => f.startsWith('plates/')).map(file);

  it('are shipped for every sign, every mount offered, every quest that goes to a sign, and every one a page names', () => {
    const named = readdirSync(UI).filter((f) => f.endsWith('.ts')).flatMap((f) => [...readFileSync(join(UI, f), 'utf8').matchAll(/\bplateOf\('(\w+)'\)/g)].map(([, id]) => id!));
    const settings = [...readFileSync(join(UI, 'settingViews.ts'), 'utf8').matchAll(/\bset\(['`]([^'`]+)['`]\)/g)].flatMap(([, name]) => CAMERA_MODE_IDS.map((_, i) => `set_${name!.replace('${i}', String(i))}`));
    const goals = Object.values(QUESTS).flatMap((q) => q.stages.flatMap(({ goal }) => (goal.kind === 'reach' ? [goal.sign] : [])));
    expect(named.length).toBeGreaterThan(0);
    expect(settings.length).toBeGreaterThan(0);
    const asked = [...[...worldLayout().signs.map((s) => s.id), ...goals, ...named, ...settings].map(plateOf), ...OFFERED_MOUNT_IDS.map(mountPlate)].map(file);
    expect([...new Set(asked)].filter((f) => !shipped.includes(f))).toEqual([]);
  });
});
