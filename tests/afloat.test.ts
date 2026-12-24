/**
 * Nothing hangs in the air in a dungeon (2026-12-22, reported: "a floating stone above the door, and the door behind it as well", and
 * "floating prop residue in the middle of the air"). Everything a dungeon is drawn as is held by its walls, floor or roof, or by what is
 * (airAudit.ts); what the tales hang on nothing is named here, with why.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadModels } from '../src/render/modelKit';
import { worldLayout } from '../src/world/placements';
import { afloat, overRuins } from './airAudit';

const only = process.env.DUNGEON?.split(',');

/** What hangs on nothing by design: 'dungeon/room' (or 'dungeon/*'), what it is, and why. */
const HUNG: readonly { at: string; what: RegExp; why: string }[] = [
  { at: 'ultimate_void/*', what: /^dress\//, why: 'past the First Gate there is no ground: its slabs, rings, globes and shapes are adrift over the way (render/lore/deepVoid.ts)' },
  { at: 'witch_house/garret', what: /^dress\/(glow|shine)/, why: "the shapes of Gilman's dream, turning in the garret's air (render/lore/wakingAWitch.ts garretDream)" },
  { at: 'migo_cities/cylinders', what: /mg_jar/, why: 'what floats in the jar floats in its liquor' },
  { at: 'whateley_farm/*', what: /bn_ribcage/, why: 'ribs from which the gristle has gone: a finger of air between them and the spine they lie about' },
];

describe('nothing hangs in the air in a dungeon', () => {
  beforeAll(async () => void (await loadModels()));
  it.each(worldLayout().dungeons.filter((d) => !only || only.includes(d.layout.def.id)).map((d) => [d.layout.def.id, d] as const))('%s', (id, d) => {
    const loose = afloat(d).filter((a) => !HUNG.some((h) => (h.at === `${id}/${a.room}` || h.at === `${id}/*`) && h.what.test(a.what)));
    const by = new Map<string, string[]>();
    for (const a of loose) (by.get(`${a.room} ${a.what}`) ?? by.set(`${a.room} ${a.what}`, []).get(`${a.room} ${a.what}`)!).push(a.at);
    expect([...by].map(([k, v]) => `${k} (${v.length}): ${v.slice(0, 3).join(' · ')}`).sort()).toEqual([]);
  }, 60_000);
  it.each(worldLayout().dungeons.filter((d) => (!only || only.includes(d.layout.def.id)) && d.parts.some((p) => p.shape === 'box' && p.finish === 'ruin')).map((d) => [d.layout.def.id, d] as const))('%s: what is laid on a ruined wall ends where the wall does', (_id, d) => {
    const by = new Map<string, string[]>();
    for (const a of overRuins(d)) (by.get(`${a.room} ${a.what}`) ?? by.set(`${a.room} ${a.what}`, []).get(`${a.room} ${a.what}`)!).push(`${a.at} ${a.over.toFixed(2)} m`);
    expect([...by].map(([k, v]) => `${k} (${v.length}): ${v.slice(0, 3).join(' · ')}`).sort()).toEqual([]);
  }, 60_000);
});
