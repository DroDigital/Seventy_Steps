/**
 * Nothing stands in anything else in a dungeon (2026-12-22, reported: "windows are clipping into furniture and doorway"). What a room's
 * set, its builder, its furniture, its roof and its walls' relief lay is taken apart and every two of them tried (clipAudit.ts): none
 * passes through another, and none stands before a window or a picture. And no builder lays a thing across a doorway: the rule that
 * keeps the way through clear (doorClear.ts) took such a thing out, and a window was left as a head over a door. What the tales mean to
 * grow or hang together is named here, with why.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { avoidIn } from '../src/render/dungeonDressing';
import { loadModels } from '../src/render/modelKit';
import { beginRoom } from '../src/render/roomOwn';
import { dungeonPieces } from '../src/render/siteMeshes';
import type { LightSpot } from '../src/render/worldLights';
import { kitOfRoom } from '../src/world/dungeonKit';
import { worldLayout, type Dungeon } from '../src/world/placements';
import { clips, type Laid } from './clipAudit';

const only = process.env.DUNGEON?.split(',');

/** What stands in what by design: 'dungeon/room', the two things (a set piece by its id, or who laid it), and why. */
const MEANT: readonly { at: string; a: RegExp; b: RegExp; why: string }[] = [
  { at: '*', a: /^(ph_roots|mu_|shn_f|shn_pit|lb_ooze|sw_rubble|swp_breach)/, b: /^(ph_roots|mu_|shn_f|shn_pit|lb_ooze|sw_rubble|swp_breach)/, why: 'fungus, roots and ooze grow and run through one another (world/standClear.ts `grown`)' },
  { at: 'akeley/study', a: /^ak_machine/, b: /^own/, why: 'the cables are plugged into the machines' },
  { at: 'munoz_rooms/cold', a: /^lore/, b: /^own/, why: 'the ice of the mains and the ice of the roof, grown together' },
  { at: 'old_man_house/well_yard', a: /^lb_gnarled_tree/, b: /^own/, why: "a gnarled tree's boughs against the house's wall and its shutters" },
  { at: 'sculptor_studio/studio', a: /^lore/, b: /^(own|pillar)/, why: "the dome's ribs come down on its pillars and its arches" },
  { at: 'sentinel_hill/summit', a: /^own/, b: /^wa_sen_pyre/, why: 'the May-Eve pyre is built up in an old fire-ring' },
  { at: 'starry_wisdom/steeple', a: /^cb_bell/, b: /^own/, why: 'the bell hangs from the beam of the spire' },
  { at: 'witch_house/garret', a: /^(wa_kez_seep|lore)/, b: /^own/, why: 'the violet light seeps from the slant’s own seams, and the ropes are tied to its boards' },
  { at: 'yhanthlei/temple', a: /^lily/, b: /^own/, why: 'what grows on the sea’s floor grows together' },
];

/** The least each way two things share before they are said to stand in one another, and not to touch: a cask's belly against an oilskin, a thing stood on a film of ooze. */
const TOUCH = 0.07;

const name = (l: Laid): string => (l.by === 'set' ? l.thing.replace(/#.*/, '') : l.by);
const LAID = new Set(['set', 'kit', 'lore', 'own', 'torch']);
const asks = (a: Laid, b: Laid): boolean => (LAID.has(a.by) && LAID.has(b.by) ? a.by !== b.by || (a.by === 'set' && a.thing !== b.thing) : (a.by === 'own' || a.by === 'lore') !== (b.by === 'own' || b.by === 'lore') && [a, b].some((q) => q.by === 'wall' || q.by === 'roof'));

/** What of its own a dungeon's rooms lose to their doorways, by room: soft things (a strip of paper, a web) may lose a strand. */
function lost(d: Dungeon): string[] {
  const lights: LightSpot[] = [];
  const gen = dungeonPieces(d, lights); // (for the torches' places)
  while (!gen.next().done);
  return d.layout.rooms.flatMap((r) => {
    const gone: THREE.BufferGeometry[] = [];
    beginRoom(d.layout, r, kitOfRoom(d.layout, r), [0.5, 0.5, 0.5], d.layout.origin, avoidIn(r, lights, d.decor), gone).done();
    return gone.filter((g) => !g.userData.soft).map((g) => {
      const { min, max } = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
      return `${r.def.id}: ${[min.x - r.x, min.y - r.level, min.z - r.z].map((v) => v.toFixed(2)).join(',')} to ${[max.x - r.x, max.y - r.level, max.z - r.z].map((v) => v.toFixed(2)).join(',')}`;
    });
  });
}

describe('nothing stands in anything else in a dungeon', () => {
  beforeAll(async () => void (await loadModels()));
  const dungeons = worldLayout().dungeons.filter((d) => !only || only.includes(d.layout.def.id)).map((d) => [d.layout.def.id, d] as const);
  it.each(dungeons)('%s: its things and its walls', (id, d) => {
    const bad = clips(d, asks).filter((c) => {
      if (LAID.has(c.a.by) !== LAID.has(c.b.by) && c.how === 'through') return false; // (what is let into a wall's relief or tied to a roof's timber)
      const size = [0, 1, 2].map((k) => c.box[k + 3]! - c.box[k]!);
      if (c.how === 'through' && Math.min(...size) < TOUCH) return false;
      const [p, q] = [name(c.a), name(c.b)];
      return !MEANT.some((m) => (m.at === '*' || m.at === `${id}/${c.room}`) && ((m.a.test(p) && m.b.test(q)) || (m.a.test(q) && m.b.test(p))));
    });
    const by = new Map<string, string[]>();
    for (const c of bad) { const k = `${c.room} ${[name(c.a), name(c.b)].sort().join(' × ')} (${c.how})`; (by.get(k) ?? by.set(k, []).get(k)!).push(c.at); }
    expect([...by].map(([k, v]) => `${k} ${v.length}: ${v.slice(0, 3).join(' · ')}`).sort()).toEqual([]);
  }, 60_000);
  it.each(dungeons)('%s: nothing laid across a doorway', (_id, d) => expect(lost(d)).toEqual([]), 60_000);
});
