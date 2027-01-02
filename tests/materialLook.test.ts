import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { COATS } from '../src/data/coats';
import { MATERIAL } from '../src/data/fxTuning';
import { DUNGEON_LIGHT, NIGHT_DARK } from '../src/data/lifeTuning';
import { LOOKS } from '../src/data/looks';
import { OUTER_DARK } from '../src/data/regions';
import { casing, courses, doorCase, glassDepth, quoins, recessOf, wear } from '../src/render/houseDetail';
import { leafSpec } from '../src/render/houseDoor';
import { houseLookOf } from '../src/data/houseLooks';
import { createRng } from '../src/core/rng';
import { LAMP_TINT, lampTint } from '../src/render/lampTint';
import { REALM_LENS, applyRealmLens } from '../src/render/realmLens';
import { allEffectsOn, computeFx } from '../src/render/fx';
import { glossOf, grimeOf } from '../src/render/worldMaterial';
import { box as slab } from '../src/render/meshKit';
import { propMaterial } from '../src/render/propMeshes';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { darkShare, moonShare } from '../src/world/gloom';

const hsv = ([r, g, b]: readonly number[]): [number, number, number] => {
  const max = Math.max(r!, g!, b!), min = Math.min(r!, g!, b!), d = max - min;
  const h = d === 0 ? 0 : max === r ? ((g! - b!) / d + 6) % 6 : max === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4;
  return [h / 6, max === 0 ? 0 : d / max, max];
};
const box = (geos: THREE.BufferGeometry[]): THREE.Box3 => {
  const b = new THREE.Box3();
  for (const g of geos) g.computeBoundingBox(), b.union(g.boundingBox!);
  return b;
};

describe('2026-12-12: the night shows what the world is made of', () => {
  it('the moon fills what it does not strike, less than it lights, and a roofed room keeps the moon it had', () => {
    const [share, under, cool] = MATERIAL.fill;
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(1); // a wall turned from the moon is darker than one turned to it
    expect(under).toBeLessThan(1);
    expect(cool).toBeGreaterThan(0);
    expect(NIGHT_DARK.moon).toBeGreaterThanOrEqual(0.45);
    expect(NIGHT_DARK.ambient).toBeLessThanOrEqual(0.1); // the ambient reaches under roofs: it stays as dark as round 58 left it
    for (const gloom of [0, 0.5, 0.85, 1]) {
      const dark = darkShare(gloom); // what reaches a room's stone is what round 58 gave it, whatever the land's floor is
      const was = (DUNGEON_LIGHT.moon + (DUNGEON_LIGHT.moonDeep - DUNGEON_LIGHT.moon) * gloom) * (1 - dark * (1 - DUNGEON_LIGHT.moonFloor));
      expect(moonShare(gloom) * (1 - dark * (1 - NIGHT_DARK.moon)), `gloom ${gloom}`).toBeCloseTo(was, 6);
    }
  });

  it('iron glints tightly in its own colour, leather broadly, and stone drinks the light', () => {
    const metal = glossOf({ texture: 'cloth', neutralCloth: true, vertexColors: true });
    const hide = glossOf({ texture: 'hide', character: 'creature' });
    expect(metal[0]).toBeGreaterThan(hide[0]);
    expect(metal[1]).toBeGreaterThan(hide[1] * 3); // a tight glint against a broad sheen
    expect(metal[2]).toBeGreaterThan(0.5);
    for (const texture of ['stone', 'rock', 'brick', 'cobble', 'plaster'] as const) expect(glossOf({ texture })[0], texture).toBe(0);
    expect(glossOf({ texture: 'cloth', character: 'creature' })[0]).toBe(0); // a coat is not polished
    for (const texture of ['cloth', 'libraryRunner'] as const) expect(glossOf({ texture, vertexColors: true }), texture).toEqual(MATERIAL.woven); // (2026-12-28: a carpet in a boss's hall threw the lamps back as damp flags do, and glittered as one walked)
    expect(WORLD_FRAG).toContain('float gloss = uSheen.x * step(0.5, uGloss.y) *'); // (its tightness, 0, is what tells the shader)
    expect(MATERIAL.woven[1]).toBe(0);
    expect(glossOf({ texture: 'stone' })[1]).toBeGreaterThan(0.5);
    expect(glossOf({ texture: 'wood', emissive: 1 })[0]).toBe(0);
    expect(glossOf({ texture: 'stone', gloss: [0.5, 9, 0] })).toEqual([0.5, 9, 0]);
    for (const [k, g] of Object.entries(MATERIAL.gloss)) expect(g[0], k).toBeLessThan(1), expect(g[1], k).toBeGreaterThan(1);
  });

  it('weather marks what stands out in it: a prop of stone or timber, never the ground, a body or a light', () => {
    const prop = { vertexColors: true, vary: 0.5 } as const;
    expect(grimeOf({ texture: 'brick', ...prop })).toEqual(MATERIAL.grime.brick);
    expect(grimeOf({ texture: 'stone', ...prop })[1]).toBeGreaterThan(grimeOf({ texture: 'clapboard', ...prop })[1]); // moss takes stone before paint
    expect(grimeOf({ texture: 'grass', ...prop })).toEqual([0, 0]);
    expect(grimeOf({ texture: 'stone', ...prop, character: 'creature' })).toEqual([0, 0]);
    expect(grimeOf({ texture: 'stone', ...prop, emissive: 1 })).toEqual([0, 0]);
    expect(grimeOf({ texture: 'stone', grime: [0.5, 0] })).toEqual([0.5, 0]);
  });

  it('the roads wear by their realm: the college keeps its walks, Innsmouth has lost its cobbles to the tide', () => {
    const roads = MATERIAL.roads;
    for (const [id, r] of Object.entries(roads)) for (const v of r) expect(v, id).toBeGreaterThanOrEqual(0), expect(v, id).toBeLessThanOrEqual(1);
    expect(roads.innsmouth![0]).toBeGreaterThan(roads.arkham![0]);
    expect(roads.arkham![0]).toBeGreaterThan(roads.hub![0]);
    expect(roads.innsmouth![2]).toBeGreaterThan(roads.hub![2]);
    expect(MATERIAL.soak.rlyeh).toBeGreaterThan(MATERIAL.soak.innsmouth!);
    for (const id of Object.keys({ ...roads, ...MATERIAL.soak })) expect(LOOKS[id], id).toBeDefined();
  });

  it('each realm\'s lamplight is its own: the college amber, Arkham a sick yellow-green, Innsmouth a drowned pallor, and fire is fire', () => {
    const hub = hsv(LOOKS.hub!.lamp), arkham = hsv(LOOKS.arkham!.lamp), innsmouth = hsv(LOOKS.innsmouth!.lamp);
    expect(hub[0]).toBeLessThan(0.14); // amber
    expect(arkham[0]).toBeGreaterThan(0.18);
    expect(arkham[0]).toBeLessThan(0.32); // yellow-green, well short of the void's green
    expect(innsmouth[0]).toBeGreaterThan(0.4);
    expect(innsmouth[1]).toBeLessThan(0.45); // a pallor, not an anomaly
    for (const [id, l] of Object.entries(LOOKS)) for (const c of [l.lamp, l.pane]) expect(Math.max(...c), id).toBeGreaterThan(0.9); // a tint, never a dimming
    LAMP_TINT.lamp = [0.5, 1, 0.5];
    expect(lampTint('lamp')).toEqual([0.5, 1, 0.5]);
    expect(lampTint('fire')).toEqual([1, 1, 1]);
    expect(lampTint('torch')).toEqual([1, 1, 1]);
    LAMP_TINT.lamp = [1, 1, 1];
  });

  it('Dunwich lies under a rust-red sky, the Dreamlands\' leaves are lit of themselves, and the new coats lie on what faces up', () => {
    const [h, s] = hsv(LOOKS.dunwich!.horizon);
    expect(h < 0.06 || h > 0.97).toBe(true);
    expect(s).toBeGreaterThan(0.5);
    expect(Math.max(...LOOKS.dreamlands!.leaf)).toBeGreaterThan(0.3);
    expect(Math.max(...LOOKS.hub!.leaf)).toBe(0);
    for (const id of ['hub', 'arkham', 'dunwich'] as const) {
      const coat = COATS[id]!;
      expect(coat.capShare!, id).toBeGreaterThan(0.2);
      expect(coat.capShare!, id).toBeLessThan(0.5); // a litter on ledges, not a snowfall
    }
  });

  it('the Outer Dark bends the lens more the further out it lies, no other realm does, and the accessibility cap and switches hold it', () => {
    const lens = OUTER_DARK.map((id) => LOOKS[id]!.lens);
    for (let i = 1; i < lens.length; i++) expect(lens[i]!, OUTER_DARK[i]).toBeGreaterThan(lens[i - 1]!);
    expect(lens[0]).toBeGreaterThan(0);
    expect(lens[lens.length - 1]).toBeLessThanOrEqual(1);
    for (const [id, l] of Object.entries(LOOKS)) if (!OUTER_DARK.includes(id as never)) expect(l.lens, id).toBe(0);
    const base = (): ReturnType<typeof computeFx> => computeFx({ sanity: 100, cap: 1, anomalyProximity: 0, enabled: allEffectsOn() });
    const calm = base(), bent = base(), capped = base(), off = base();
    applyRealmLens(bent, 1, { cap: 1, enabled: allEffectsOn() });
    expect(bent.fovBreatheDeg - calm.fovBreatheDeg).toBeCloseTo(REALM_LENS.breatheDeg);
    expect(bent.displace).toBeGreaterThan(calm.displace);
    expect(bent.chroma).toBeGreaterThan(calm.chroma);
    applyRealmLens(capped, 1, { cap: 0, enabled: allEffectsOn() });
    expect(capped).toEqual(calm);
    applyRealmLens(off, 1, { cap: 1, enabled: { ...allEffectsOn(), lens: false, displace: false, warp: false } });
    expect(off).toEqual(calm);
  });

  it('a window is set a reveal deep in its wall, its doorway deeper, and nothing of a house\'s wear lies nearer the wall than fights it', () => {
    const at = (w: number, h: number, d: number, dx: number, dy: number, dz: number, c: readonly [number, number, number]): THREE.BufferGeometry => slab(w, h, d, dx, 2 + dy, 3 + dz, c as [number, number, number]);
    for (const style of ['clapboard', 'brick', 'stone', 'hovel'] as const) {
      const b = box(casing(at, style, [1, 1, 1], [1, 1, 1]));
      expect(recessOf(style), style).toBeGreaterThanOrEqual(0.08); // (2026-12-12: the wall is cut for it, render/wallOpenings.ts)
      expect(3 - b.min.z, style).toBeCloseTo(recessOf(style), 2); // its sash at the back of the opening
      expect(glassDepth(style), style).toBeLessThan(-0.05); // and its glass within the wall
      expect(b.max.z - 3, style).toBeGreaterThan(0.04); // its sill and lintel stand out of the face
      expect(b.max.z - 3, style).toBeLessThan(0.45);
      expect(b.max.x - b.min.x, style).toBeGreaterThan(0.9); // wider than its glass
      const d = doorCase(6, style, leafSpec(houseLookOf('arkham'), style, [1, 1, 1], 7), [1, 1, 1], [1, 1, 1]);
      expect(d.door.length, style).toBeGreaterThan(3); // (2026-12-31: its leaf and its case are of joinery now, its fittings of metal: tests/houseDoors.test.ts)
      expect(d.metal.length, style).toBeGreaterThan(1);
      expect(d.stone.length, style).toBeGreaterThan(0); // a threshold
    }
    expect(quoins(8, 6, 5, 0, [1, 1, 1]).length).toBeGreaterThan(8);
    const c = courses(8, 6, 5.4, [0, 2.7], 'brick', true, [1, 1, 1], [1, 1, 1]);
    expect(c.dressing.length + c.trim.length).toBeGreaterThan(0);
    let worn = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const w = wear(createRng(seed), 8, 6, 5, 'stone', 0.8, [1, 1, 1], 0);
      worn += w.dressing.length + w.trim.length;
      for (const g of w.dressing) {
        g.computeBoundingBox();
        const b = g.boundingBox!;
        const proud = Math.max(b.max.x - 8, -b.min.x - 8, b.max.z - 6, -b.min.z - 6); // past the wall it lies on
        expect(proud, `seed ${seed}`).toBeGreaterThanOrEqual(0.03); // it stands out of the wall (and is drawn nearer than it: the material 'dressing', tests/objectView.test.ts)
        expect(proud, `seed ${seed}`).toBeLessThan(0.1);
      }
    }
    expect(worn).toBeGreaterThan(0);
    for (const wall of [false, true]) expect(propMaterial('dressing', wall).polygonOffset, 'dressed stone is drawn nearer than the wall it stands on').toBe(true);
    const count = (decay: number): number => {
      let n = 0;
      for (let seed = 1; seed <= 40; seed++) n += wear(createRng(seed), 8, 6, 5, 'clapboard', decay, [1, 1, 1], 0).trim.length;
      return n;
    };
    expect(count(1)).toBeGreaterThan(count(0) * 2); // a kept town is nearly whole, a decayed one is not
  });
});
