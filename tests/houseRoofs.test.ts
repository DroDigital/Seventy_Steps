import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { HOUSE_LOOKS } from '../src/data/houseLooks';
import { pedimentBack } from '../src/render/civicForms';
import { cupola, widowWalk } from '../src/render/houseExtras';
import { roofAt } from '../src/render/houseRoof';
import { DORMER, GABLE_WINDOW, gableWindowY, houseShape, ridgeDrop, stackSpot, turretSpot, wingProfile, type HouseShape, type Upright } from '../src/render/houseShape';
import { porticoColumns } from '../src/world/houseAddons';
import { propAt, type Civic, type Prop } from '../src/world/props';

/**
 * 2026-11-29 (a street of Arkham by the Witch House: three dormers stood up through a gambrel's ridge and out of its back): whatever
 * stands on or against a house's roof is fitted to that roof, for every realm's look, style and civic dress, over thousands of houses.
 */

const C = [0.6, 0.6, 0.58] as const;
const REGIONS = [undefined, ...Object.keys(HOUSE_LOOKS)];
const STYLES = ['clapboard', 'brick', 'hovel', 'stone'] as const;

function* houses(): Generator<{ p: Prop; s: HouseShape; tag: string }> {
  for (const region of REGIONS) {
    for (const style of STYLES) {
      for (let k = 1; k <= 160; k++) {
        const p = propAt('house', 0, 0, 0, createRng(k * 7919 + style.length), 0, undefined, style);
        yield { p, s: houseShape(p, C, region), tag: `${region ?? 'plain'} ${style} seed ${p.seed}` };
      }
    }
    for (const civic of ['portico', 'cupola', 'walk', 'stack', 'nave'] as Civic[]) { // a town's named buildings, at their sizes (world/civics.ts)
      for (let k = 1; k <= 40; k++) {
        const rng = createRng(k * 104729);
        const size: [number, number, number] = [5.4 + 1.2 * rng(), 4.2 + 0.8 * rng(), 6.4 + 4.6 * rng()];
        const p = { ...propAt('house', 0, 0, 0, rng, 0, size, rng() < 0.5 ? 'brick' : 'clapboard'), noWing: true, civic };
        yield { p, s: houseShape(p, C, region), tag: `${region ?? 'plain'} ${civic} seed ${p.seed}` };
      }
    }
  }
}

const crest = (s: HouseShape): [number, number] => s.profile.reduce((a, q) => (q[1] > a[1] ? q : a));
const meets = (a: Upright, b: Upright): boolean => Math.abs(a.x - b.x) < a.r + b.r && Math.abs(a.z - b.z) < a.r + b.r;

describe("what stands on a house's roof fits it (2026-11-29)", () => {
  it('a dormer stands on the front slope, its gable covered by the roof behind it before the ridge, within the gables and clear of what else rises', () => {
    let built = 0;
    for (const { s, tag } of houses()) {
      const [cz] = crest(s);
      for (const d of s.dormers) {
        built++;
        expect(d.zb, `${tag}: a dormer runs back past the ridge`).toBeGreaterThanOrEqual(cz - 1e-6);
        expect(d.zf, `${tag}: a dormer stands out past the eaves`).toBeLessThanOrEqual(s.wd - DORMER.eave + 1e-6);
        expect(d.foot + d.tall + DORMER.gable, `${tag}: a dormer's gable stands over the roof at its back`).toBeLessThanOrEqual(roofAt(s.profile, d.zb) + 1e-6);
        expect(Math.abs(d.x) + d.half + 0.16, `${tag}: a dormer past the gable end`).toBeLessThanOrEqual(s.wx);
        const box: Upright = { x: d.x, z: (d.zf + d.zb) / 2, r: 0 };
        const up = [...s.stacks.map((k) => stackSpot(k, s.wx, s.wd)), ...(s.turretSide ? [turretSpot(s.turretSide, s.wx, s.wd)] : [])];
        for (const u of up) expect(Math.abs(u.x - box.x) < u.r + d.half + 0.16 && u.z + u.r > d.zb && u.z - u.r < d.zf, `${tag}: a dormer meets a chimney or a turret`).toBe(false);
        if (s.crown) expect(Math.abs(d.x) < d.half + 0.16 + 0.75 && d.zb < cz + 0.65, `${tag}: a dormer meets the ${s.crown}`).toBe(false);
      }
    }
    expect(built).toBeGreaterThan(500);
  });

  it('a gambrel with dormers has them on its steep lower slope, and most houses that draw dormers keep them', () => {
    let gambrels = 0;
    for (const { s } of houses()) {
      if (s.profile.length !== 5 || !s.dormers.length || s.flat) continue;
      gambrels++;
      for (const d of s.dormers) expect(d.zf).toBeGreaterThan(s.profile[3][0]);
    }
    expect(gambrels).toBeGreaterThan(50);
  });

  it("a chimney does not stand in a turret's round", () => {
    for (const { s, tag } of houses()) {
      if (!s.turretSide) continue;
      const t = turretSpot(s.turretSide, s.wx, s.wd);
      for (const k of s.stacks) expect(meets(stackSpot(k, s.wx, s.wd), t), tag).toBe(false);
    }
  });

  it("a gable's window is under its roof and over a wing's roof against that end", () => {
    let shown = 0;
    let all = 0;
    const { reach, clear } = GABLE_WINDOW;
    for (const { s, tag } of houses()) {
      if (s.flat) continue;
      for (const side of [-1, 1] as const) {
        if (side === s.turretSide) continue;
        all++;
        const y = gableWindowY(s, side);
        if (y === null) continue;
        shown++;
        expect(y + reach + clear, `${tag}: the gable window stands through the roof`).toBeLessThanOrEqual(Math.min(roofAt(s.profile, -reach), roofAt(s.profile, reach)) + 1e-6);
        const w = s.addons.wing;
        if (w && w.side === side) {
          for (let z = -reach; z <= reach + 1e-9; z += reach / 4) expect(y - reach - clear, `${tag}: the gable window under the wing's roof`).toBeGreaterThanOrEqual(roofAt(wingProfile(w), z - w.z0) - 1e-6);
        }
      }
    }
    expect(shown / all).toBeGreaterThan(0.85);
  });

  it("a wing's roof stays under the house's eaves where the two overlap", () => {
    for (const { s, tag } of houses()) {
      const w = s.addons.wing;
      if (!w || s.flat) continue;
      const wp = wingProfile(w);
      for (let z = wp[0][0]; z <= wp[2][0]; z += 0.1) {
        const zh = z + w.z0; // in the house's frame
        if (Math.abs(zh) > s.wd + s.over) continue;
        expect(roofAt(wp, z), `${tag}: the wing's roof stands through the house's eaves at z ${zh.toFixed(2)}`).toBeLessThan(roofAt(s.profile, zh));
      }
    }
  });

  it("a widow's walk's base and a cupola's walls reach down to the slopes on either side of the ridge", () => {
    for (const { s, tag } of houses()) {
      if (!s.crown) continue;
      const [z, y] = crest(s);
      const half = s.crown === 'walk' ? 0.6 : 0.65;
      const drop = ridgeDrop(s.profile, half);
      const geo = s.crown === 'walk' ? widowWalk(y, z, drop, C).trim[0] : cupola(y, z, drop, C, C, C, C).wall[0];
      const box = new THREE.Box3().setFromBufferAttribute(geo.getAttribute('position') as THREE.BufferAttribute);
      expect(box.min.y, `${tag}: the ${s.crown} stands on the air`).toBeLessThanOrEqual(Math.min(roofAt(s.profile, z - half), roofAt(s.profile, z + half)));
    }
  });

  it("a hall's pediment runs back into the roof until the slope stands over its peak", () => {
    let halls = 0;
    for (const { p, s, tag } of houses()) {
      const cols = porticoColumns(p);
      if (!cols.length || s.flat) continue;
      halls++;
      const peak = s.top - 0.06 + (Math.abs(cols[0]![0]) * 2 + 1) * 0.2;
      expect(roofAt(s.profile, pedimentBack(s.profile, s.wd, peak)), `${tag}: the pediment's back stands out of the roof`).toBeGreaterThanOrEqual(peak);
    }
    expect(halls).toBeGreaterThan(20);
  });
});
