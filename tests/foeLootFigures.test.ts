/** What the slain leave, as it is seen (docs/LOOT.md): the eighteen figures, how each is thrown and lands, and the life it keeps. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { isRare, LOOT_IDS, type LootId } from '../src/data/foeLoot';
import { LOOT_HUES, LOOT_SIZE, MATTER_OF, TOSS } from '../src/data/foeLootTuning';
import { LOOT_LANDS, LOOT_TAKES } from '../src/data/foeLootSounds';
import { SALTS } from '../src/data/salts';
import { buildFigure, type Figure } from '../src/render/figures';
import { foeLootFigure } from '../src/render/foeLootFigures';
import { poseFoeLoot, stillAt, tossAt, touches } from '../src/render/foeLootPose';
import { foeLootOf, hueOf } from '../src/render/lootTake';
import { lootModel } from '../src/systems/foeLoot';

const HZ = 60;

/** The box about everything that is drawn (glints and what is folded away to nothing left out). */
function bounds(f: Figure): THREE.Box3 {
  f.root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  f.root.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (/gleam/.test(p.name) || p.scale.x < 0.05) return;
    box.expandByObject(o, true);
  });
  return box;
}

const wheres = (f: Figure): THREE.Matrix4[] => {
  f.root.updateMatrixWorld(true);
  const out: THREE.Matrix4[] = [];
  f.root.traverse((o) => o instanceof THREE.Mesh && out.push(o.matrixWorld.clone()));
  return out;
};

describe('the eighteen things on the ground', () => {
  it('are all built by their model, with finite geometry and vertex colours, and share what they are made of', () => {
    for (const id of LOOT_IDS) {
      const [a, b] = [buildFigure(lootModel(id, 3)), buildFigure(lootModel(id, 3))];
      const [ga, gb]: THREE.BufferGeometry[][] = [[], []];
      a.root.traverse((o) => o instanceof THREE.Mesh && ga.push(o.geometry));
      b.root.traverse((o) => o instanceof THREE.Mesh && gb.push(o.geometry));
      expect(ga.length, id).toBeGreaterThan(1);
      ga.forEach((geo, i) => {
        expect(geo.getAttribute('color'), id).toBeDefined();
        const pos = geo.getAttribute('position');
        for (let k = 0; k < pos.count; k++) expect(Number.isFinite(pos.getX(k) + pos.getY(k) + pos.getZ(k)), id).toBe(true);
        expect(gb[i], `${id} is built once`).toBe(geo);
      });
    }
  });

  it('lie on the ground once they are still, neither in it nor over it; the shard alone hangs', () => {
    for (const id of LOOT_IDS) {
      const f = foeLootFigure(id);
      poseFoeLoot(f, stillAt(id) + 3, 5);
      const b = bounds(f);
      if (id === 'shard') {
        expect(b.min.y, id).toBeGreaterThan(0.12 * LOOT_SIZE);
        expect(b.max.y, id).toBeLessThan(0.8 * LOOT_SIZE);
        continue;
      }
      expect(b.min.y, `${id} sinks`).toBeGreaterThan(-0.025 * LOOT_SIZE);
      expect(b.min.y, `${id} floats`).toBeLessThan(0.02 * LOOT_SIZE);
      expect(b.max.y, id).toBeLessThan(0.45 * LOOT_SIZE);
      expect(Math.max(b.max.x - b.min.x, b.max.z - b.min.z), `${id} can be seen`).toBeGreaterThan(0.15 * LOOT_SIZE);
      expect(Math.max(b.max.x - b.min.x, b.max.z - b.min.z), id).toBeLessThan(0.6 * LOOT_SIZE);
    }
  });

  it('the leaf is paper from below as from above, as it comes down swaying', () => {
    const f = foeLootFigure('leaf');
    const [p, q, r] = [0, 1, 2].map(() => new THREE.Vector3());
    const seen = { above: 0, below: 0 };
    f.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const pos = o.geometry.getAttribute('position');
      const at = o.geometry.getIndex();
      for (let i = 0; i < (at?.count ?? pos.count); i += 3) {
        [p, q, r].forEach((v, k) => v.fromBufferAttribute(pos, at ? at.getX(i + k) : i + k));
        const up = q.sub(p).cross(r.sub(p)).y / 2;
        seen[up > 0 ? 'above' : 'below'] += Math.abs(up);
      }
    });
    expect(seen.above).toBeGreaterThan(0.1); // square metres
    expect(seen.below / seen.above).toBeCloseTo(1, 1);
  });

  it('show as many cartridges as were left', () => {
    const shown = (n: number): number => {
      let k = 0;
      buildFigure(`loot:rounds:${n}`).root.traverse((o) => void (o.name.startsWith('loot-bit-') && k++));
      return k;
    };
    expect([1, 2, 3, 5].map(shown)).toEqual([1, 2, 3, 5]);
  });

  it('wear the salts own colours', () => {
    for (const id of ['copper', 'verdigris', 'potash'] as const) {
      const hex = new THREE.Color(SALTS[id].crystal);
      const hue = new THREE.Color(...LOOT_HUES[id]);
      const [a, b] = [hex.getHSL({ h: 0, s: 0, l: 0 }), hue.getHSL({ h: 0, s: 0, l: 0 })];
      const d = Math.abs(a.h - b.h);
      expect(Math.min(d, 1 - d), id).toBeLessThan(0.08);
    }
  });
});

describe('how they are thrown and land', () => {
  it('leave the body where it is and come to rest where the simulation says they lie', () => {
    for (const id of LOOT_IDS) {
      const [a, b] = [tossAt(id, 0), tossAt(id, stillAt(id) + 1)];
      expect([a.along, a.drop], id).toEqual([0, 0]);
      expect(Math.abs(a.up), id).toBeLessThan(0.02);
      expect(b.along, id).toBeCloseTo(1, 5);
      expect(b.drop, id).toBe(1);
      expect(Math.abs(b.up), id).toBeLessThan(1e-6);
      expect(b.still, id).toBeCloseTo(1, 5);
      expect(b.air, id).toBe(false);
    }
  });

  it('touch the ground just as the simulation has them down, and each touch is softer than the one before', () => {
    for (const id of LOOT_IDS) {
      const down = touches(id);
      if (id === 'shard') {
        expect(down).toEqual([]);
        continue;
      }
      expect(down[0].at * HZ, id).toBeCloseTo(TOSS[MATTER_OF[id]].flight);
      for (let i = 1; i < down.length; i++) expect(down[i].hard, id).toBeLessThan(down[i - 1].hard);
    }
  });

  it('never jump: no part goes further in a frame than a thrown thing would', () => {
    for (const id of LOOT_IDS) {
      const f = foeLootFigure(id);
      let was: THREE.Matrix4[] | null = null;
      const [p, q] = [new THREE.Vector3(), new THREE.Vector3()];
      for (let k = 0; k < 260; k++) {
        const s = k / HZ;
        const at = tossAt(id, s);
        f.root.position.set(at.side, 1.05 * (1 - at.drop) + at.up, 1.4 * at.along);
        poseFoeLoot(f, s, s + 4.2, 0.4);
        const now = wheres(f);
        if (was) now.forEach((m, i) => {
          if (Math.min(m.getMaxScaleOnAxis(), was![i].getMaxScaleOnAxis()) < 0.1) return; // (a bubble gone at the top, begun again at the bottom)
          const d = p.setFromMatrixPosition(m).distanceTo(q.setFromMatrixPosition(was![i]));
          expect(d, `${id} part ${i} at frame ${k}`).toBeLessThan(0.16); // (nine metres a second and a half: a fall from the breast, turning)
        });
        was = now;
      }
    }
  });

  it('keep some life on the ground, each its own, and hold still where the clock does', () => {
    for (const id of LOOT_IDS.filter((x) => x !== 'rounds')) {
      const f = foeLootFigure(id);
      const at = (t: number): string => {
        poseFoeLoot(f, 60, t);
        return wheres(f).map((m) => m.elements.map((v) => v.toFixed(4)).join()).join('|');
      };
      const seen = new Set(Array.from({ length: 24 }, (_, i) => at(i * 0.31)));
      expect(seen.size, `${id} lies dead`).toBeGreaterThan(6);
      expect(at(2.5), id).toBe(at(2.5));
    }
  });

  it('open the paper of salts only once it has landed', () => {
    for (const id of ['copper', 'verdigris', 'potash'] as LootId[]) {
      const f = foeLootFigure(id);
      const land = TOSS.crystals.flight / HZ;
      const parts = (s: number): boolean[] => {
        poseFoeLoot(f, s, 1);
        return ['loot-shut', 'loot-open'].map((n) => f.root.getObjectByName(n)!.visible);
      };
      expect(parts(land * 0.6), id).toEqual([true, false]);
      expect(parts(land + 1), id).toEqual([false, true]);
    }
  });
});

describe('how they are heard and taken', () => {
  it('have a sound of their own on the ground and into the pocket', () => {
    const of = LOOT_IDS.map((id) => MATTER_OF[id]);
    for (const m of of) expect(LOOT_LANDS[m].sound.length * LOOT_TAKES[m].sound.length, m).toBeGreaterThan(0);
  });

  it('are taken in the light they lay in', () => {
    for (const id of LOOT_IDS) {
      expect(foeLootOf(lootModel(id, 4)), id).toBe(id);
      expect(hueOf(lootModel(id, 4)), id).toEqual(LOOT_HUES[id]);
    }
    expect(foeLootOf('vial')).toBeNull();
    expect(LOOT_IDS.filter(isRare)).toEqual(['star_stone', 'shard']);
  });
});
