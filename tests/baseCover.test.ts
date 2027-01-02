import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { GROUND_CONTACT } from '../src/data/fxTuning';
import { getRegion } from '../src/data/regions';
import { STAND_IDS, standDef } from '../src/data/stands';
import { baseCoverJob } from '../src/render/baseCover';
import type { PropMat } from '../src/render/propShapes';
import { chunkContent } from '../src/world/chunks';
import { contactsOf, edgeDistance } from '../src/world/groundContact';
import { propAt, type Prop } from '../src/world/props';
import { inDungeon, lieAt } from '../src/world/terrain';
import { regionRect } from '../src/world/worldMap';

type Cover = Partial<Record<PropMat, THREE.BufferGeometry>>;
const build = (cx: number, cz: number): Cover => {
  const c = chunkContent(cx, cz);
  let out: Cover = {};
  const job = baseCoverJob(c.props, c.region!, c.roads, (v) => (out = v));
  while (!job.next().done);
  return out;
};

/** A chunk of open country with trees and stones in it. */
function country(): { cx: number; cz: number } {
  for (let cz = 3; cz < 12; cz++) {
    for (let cx = 0; cx < 12; cx++) {
      const c = chunkContent(cx, cz);
      if (c.region && c.props.filter((p) => p.kind === 'tree' || p.kind === 'pine').length >= 6 && c.props.some((p) => p.kind === 'rock')) return { cx, cz };
    }
  }
  throw new Error('no country chunk');
}

describe('the plants and roots where things meet the ground (round 54)', () => {
  const { cx, cz } = country();
  const cover = build(cx, cz);
  const props = chunkContent(cx, cz).props;

  it('stands plants and pebbles about the bases, and roots about the trees', () => {
    expect(cover.foliage?.getAttribute('position').count ?? 0).toBeGreaterThan(100);
    expect(cover.bark?.getAttribute('position').count ?? 0).toBeGreaterThan(0);
    const trees = props.filter((p) => p.kind === 'tree' || p.kind === 'pine' || p.kind === 'stump').length;
    const roots = (cover.bark?.getAttribute('position').count ?? 0) / 9; // three triangles to a root, three corners to each
    expect(roots).toBeGreaterThanOrEqual(trees * GROUND_CONTACT.cover.roots * 0.5);
    expect(cover.bark?.getAttribute('aSway')).toBeDefined(); // the bark material bends, so what merges with it must carry the attribute
    expect(cover.foliage?.getAttribute('aSway')).toBeDefined();
  });

  it('keeps every plant within reach of some footprint: it is about the bases, not a scatter', () => {
    const cs = contactsOf(props);
    const pos = cover.foliage!.getAttribute('position');
    let far = 0;
    for (let i = 0; i < pos.count; i += 3) { // one corner of each triangle (round 116: its two faces share its three)
      const d = Math.min(...cs.map((c) => edgeDistance(c, pos.getX(i), pos.getZ(i))));
      if (d > GROUND_CONTACT.reachMax + 1.6) far++; // (a tall stem leans out a little; a prop of another chunk may be the one it stands by)
    }
    expect(far / (pos.count / 3)).toBeLessThan(0.1);
  });

  it('leaves a sculpted thing without a tree\'s roots, whatever the land\'s plan takes it for', () => { // (2027-01-02: bark grew from petrified trunks, a sheaf of flutes and a drum)
    const made = STAND_IDS.filter((id) => ['tree', 'pine', 'stump'].includes(standDef(id).solid?.kind ?? ''));
    expect(made.length).toBeGreaterThan(4);
    for (const id of made) {
      const { solid, high, realm } = standDef(id);
      const r = getRegion(realm)!;
      const rect = regionRect(r);
      const dry = Array.from({ length: 400 }, (_, k) => [rect.x0 + 60 + (k % 20) * 20, rect.z0 + 60 + Math.floor(k / 20) * 20] as const).filter(([x, z]) => !inDungeon(x, z) && (lieAt(x, z)?.strand ?? 1) === 0).slice(0, 12);
      const tall = high * 1.6;
      const stood = dry.map(([x, z]): Prop => propAt(solid!.kind, x, lieAt(x, z)!.y, z, () => 0.37, 0, [solid!.w * tall, solid!.w * tall, solid!.h * tall]));
      const coverOf = (props: readonly Prop[]): Cover => {
        let out: Cover = {};
        const job = baseCoverJob(props, r, [], (v) => (out = v));
        while (!job.next().done);
        return out;
      };
      const [grew, cut] = [coverOf(stood), coverOf(stood.map((p) => ({ ...p, form: id })))];
      expect(grew.bark, `${id}: one that grew has them`).toBeDefined();
      expect(cut.bark, id).toBeUndefined();
    }
  });

  it('is the same each time it is made', () => {
    const again = build(cx, cz);
    expect(again.foliage!.getAttribute('position').count).toBe(cover.foliage!.getAttribute('position').count);
    expect(again.bark!.getAttribute('position').array).toEqual(cover.bark!.getAttribute('position').array);
  });
});
