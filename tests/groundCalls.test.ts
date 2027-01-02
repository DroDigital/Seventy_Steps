/**
 * Every question for the ground says from what height it asks (2026-12-31, docs/CHAMBERS.md §3): with floors over floors, a call without one answers for the land, and a
 * thing in a cellar would stand, splash or shine on the grass over it. So each file that asks without a height is listed here, with why it may. A call newly
 * written fails until it gives the height it asks from, or its file is given a reason.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

/** What is asked of a place, and is another thing at another height. */
const ASKED = /(?:\b(?:world|w|collision)\.ground|(?<![.\w])(?:roofedAt|dungeonRoomAt|hallAt|inDungeon|gloomAt|openPlace|seesOut))\(/g;

/** Files that may ask without a height, and why. */
const LAND_ONLY: Record<string, string> = {
  'src/systems/mountGround.ts': 'no mount goes under ground: whether the land is whole there',
  'src/systems/pois.ts': 'a place of the open land, from whose ground the investigator is measured',
  'src/systems/skyStrikes.ts': 'lightning falls on the land',
  'src/systems/wanderers.ts': 'a file of walkers crosses the open land',
  'src/systems/waterFall.ts': 'the sea',
  'src/render/baseCover.ts': 'plants: where the land is whole',
  'src/render/groundCover.ts': 'plants: where the land is whole',
  'src/render/nearGrass.ts': 'grass: where the land is whole',
  'src/render/groundLie.ts': 'the lie of the land; a floor elsewhere is told first by its own height',
  'src/render/hoofFx.ts': 'a mount goes on the land',
  'src/render/ridgeView.ts': 'a file seen far off on a ridge',
  'src/render/skyStrikeFx.ts': 'lightning falls on the land',
  'src/render/snowPrints.ts': 'what the land is made of there, kept: whether one is on it is asked before',
  'src/render/waterMap.ts': 'the waters of the land',
  'src/render/weather.ts': 'rain and snow fall on the land, and on no roofed floor',
  'src/render/worldLife.ts': 'what is seen now and then on the sea and in it',
  'src/world/haunts.ts': 'beasts of the open land',
  'src/world/puddles.ts': 'puddles lie in the land',
};

/** The arguments of the call whose bracket opens at `open`, parted at its own commas. */
function argumentsAt(text: string, open: number): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = open + 1;
  for (let i = open; i < text.length; i++) {
    const c = text[i]!;
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c) && --depth === 0) return [...out, text.slice(from, i)];
    else if (c === ',' && depth === 1) {
      out.push(text.slice(from, i));
      from = i + 1;
    }
  }
  return out;
}

const filesIn = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));

const withoutNotes = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, (m, before: string | undefined) => (before ?? '') + m.replace(/[^\n]/g, '').slice(0));

it('no file asks for the ground without a height, but those that can only mean the open land', () => {
  const asks = new Map<string, string[]>();
  for (const file of [...['systems', 'render', 'ui', 'world'].flatMap((d) => filesIn(join('src', d))), 'src/main.ts']) {
    const text = withoutNotes(readFileSync(file, 'utf8'));
    for (const m of text.matchAll(ASKED)) {
      const args = argumentsAt(text, m.index + m[0].length - 1);
      if (args.length !== 2 || /^\s*\w+\??\s*:/.test(args[0]!) || args[0]!.includes('...')) continue; // (a declaration, or a place spread out whole)
      const line = text.slice(text.lastIndexOf('\n', m.index) + 1).split('\n', 1)[0]!.trim();
      asks.set(file, [...(asks.get(file) ?? []), line]);
    }
  }
  const strange = [...asks].filter(([file]) => !(file in LAND_ONLY));
  expect(strange.map(([file, lines]) => `${file}: ${lines.join(' | ')}`)).toEqual([]);
  expect(Object.keys(LAND_ONLY).filter((file) => !asks.has(file)), 'listed, and no longer asking').toEqual([]);
});
