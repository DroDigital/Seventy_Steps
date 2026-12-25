import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAMERA_MODE_IDS } from '../src/data/cameraModes';
import { OFFERED_MOUNT_IDS } from '../src/data/mounts';
import { mountPlate, plateOf } from '../src/ui/plates';
import { worldLayout } from '../src/world/placements';

const file = (url: string): string => url.slice(url.lastIndexOf('/') + 1);

describe("the menus' views of the game (public/plates)", () => {
  const kept = readdirSync('public/plates').sort();

  it('are one for every Elder Sign, every mount and what the settings show, and none that no page shows', () => {
    const settings = [...readFileSync('src/ui/settingViews.ts', 'utf8').matchAll(/\bset\(['`]([^'`]+)['`]\)/g)].flatMap(([, name]) => (name!.includes('$') ? CAMERA_MODE_IDS.map((_, i) => name!.replace('${i}', String(i))) : [name!]));
    expect(settings.length).toBeGreaterThan(CAMERA_MODE_IDS.length);
    const asked = [...worldLayout().signs.map((s) => plateOf(s.id)), ...OFFERED_MOUNT_IDS.map(mountPlate), ...settings.map((n) => plateOf(`set_${n}`))].map(file);
    expect(kept).toEqual([...new Set(asked)].sort()); // (taken by tools/realm_plates.mjs and tools/menu_plates.mjs, packed by tools/realm_plates.py)
  });
});
