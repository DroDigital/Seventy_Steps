/**
 * The weapon oils as matter on the steel (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"; render/bladeCoat.ts, render/oils): what they lie on is the steel and nothing else of the weapon; what grows there stands on it; a bare blade
 * wears nothing; what comes, wears and goes does so softly; and no colour of them is an anomaly's but the one that may be.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BLADE_SPAN } from '../src/data/ailLook';
import { BLADE_OIL_IDS, COATING, type BladeOilId } from '../src/data/bladeOils';
import { COAT_FX, OIL_BLOW, OIL_FIRE, OIL_LATE, OIL_LOOK, OIL_TRAIL } from '../src/data/oilLook';
import { PLAYER_MOVES } from '../src/data/moves';
import type { Pilot } from '../src/systems/components';
import { layOil, oilOfTrail, wearOil, wornBy } from '../src/render/bladeCoat';
import { investigator } from '../src/render/investigator';
import { bladeSteel, type SteelPlace } from '../src/render/oils/bladeSteel';
import { burnsNext } from '../src/render/oils/bladeFx';
import { growthOf, steelsAhead } from '../src/render/oils/coatView';
import { createHanging } from '../src/render/oils/hanging';
import { createSmokeFall } from '../src/render/oils/smokeFall';
import { createSwingTrails } from '../src/render/swingTrails';

const him = investigator();
const weaponOf = (name: string): THREE.Mesh => him.arms![name] as THREE.Mesh;
const steels = Object.entries(BLADE_SPAN).map(([name, span]) => ({ name, span, steel: bladeSteel(weaponOf(name).geometry, span) }));
const hueOf = ([r, g, b]: readonly number[]): readonly [hue: number, sat: number] => {
  const hsl = new THREE.Color(r, g, b).getHSL({ h: 0, s: 0, l: 0 });
  const most = Math.max(r, g, b);
  return [hsl.h * 360, (most - Math.min(r, g, b)) / most];
};

describe('the steel of a weapon', () => {
  it.each(steels)('$name: read off its own faces, fine, and only where the oil may lie', ({ span, steel }) => {
    const [p, on, out] = ['position', 'aOn', 'aOut'].map((k) => steel.skin.getAttribute(k));
    expect(p.count).toBeGreaterThan(900);
    for (let i = 0; i < p.count; i += 7) {
      expect(p.getY(i)).toBeLessThan(span[0] + 0.03);
      expect(p.getY(i)).toBeGreaterThan(span[1] - 0.03);
      expect(on.getY(i)).toBeGreaterThanOrEqual(0);
      expect(on.getY(i)).toBeLessThanOrEqual(1);
      expect(Math.abs(Math.abs(on.getW(i)) - 1.5), 'its side, and how far across').toBeLessThanOrEqual(0.5001);
      expect(Math.hypot(out.getX(i), out.getY(i), out.getZ(i))).toBeCloseTo(1, 3);
    }
    for (let i = 0; i < p.count; i += 3) { // (fine enough to stand out from the metal in drops and ridges)
      const d = Math.hypot(p.getX(i) - p.getX(i + 1), p.getY(i) - p.getY(i + 1), p.getZ(i) - p.getZ(i + 1));
      expect(d).toBeLessThan(0.0145);
    }
  });

  it('is not torn where its faces meet: one way out for all that meet at a point', () => {
    for (const { name, steel } of steels) {
      const [p, out] = ['position', 'aOut'].map((k) => steel.skin.getAttribute(k));
      const seen = new Map<string, number>();
      for (let i = 0; i < p.count; i++) {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(6)).join();
        const j = seen.get(key);
        if (j === undefined) seen.set(key, i);
        else expect(Math.abs(out.getX(i) - out.getX(j)) + Math.abs(out.getY(i) - out.getY(j)) + Math.abs(out.getZ(i) - out.getZ(j)), name).toBeLessThan(1e-3);
      }
    }
  });

  it('knows a blade with two edges from one with one', () => {
    expect(Object.fromEntries(steels.map((s) => [s.name, s.steel.twoEdged]))).toEqual({ cane_drawn: true, rapier: true, axe: false, razor: false, cutlass: false });
  });

  it('gives a place along it that lies on it', () => {
    const p: SteelPlace = { at: new THREE.Vector3(), out: new THREE.Vector3(), along: 0, edge: 0 };
    for (const { name, span, steel } of steels) for (const u of [0, 0.3, 0.7, 1]) for (const a of [0, 0.5, 1]) for (const side of [-1, 1]) {
      steel.on(u, a, side, p);
      const at = steel.skin.getAttribute('position');
      let near = Infinity;
      for (let i = 0; i < at.count; i++) near = Math.min(near, Math.hypot(at.getX(i) - p.at.x, at.getY(i) - p.at.y, at.getZ(i) - p.at.z));
      expect(near, `${name} ${u} ${a} ${side}`).toBeLessThan(0.02);
      expect(p.at.y).toBeLessThan(span[0] + 0.03 - (span[0] - span[1] - 0.08) * u);
      expect(p.out.length()).toBeCloseTo(1, 4);
    }
  });
});

describe('what grows on it', () => {
  it('stands on the steel of every weapon, the same each time it is laid', () => {
    for (const { name, steel } of steels) for (const oil of BLADE_OIL_IDS) {
      const g = growthOf(steel, oil);
      expect(growthOf(steel, oil)).toBe(g);
      const [root, size] = [g.getAttribute('aRoot'), g.getAttribute('aSize')];
      expect(root.count, `${oil} on ${name}`).toBeGreaterThan(2);
      const { long, wide } = OIL_LOOK[oil].growth;
      for (let i = 0; i < root.count; i++) {
        expect(root.getW(i)).toBeGreaterThanOrEqual(0);
        expect(root.getW(i)).toBeLessThanOrEqual(1);
        expect(size.getX(i)).toBeLessThanOrEqual(long[1] + 1e-6);
        expect(size.getY(i)).toBeLessThanOrEqual(wide[1] + 1e-6);
        expect(size.getX(i)).toBeGreaterThan(0);
      }
    }
  });
});

describe('what is on the weapon in hand', () => {
  const pilot = (coats: Pilot['coats'], cloth: BladeOilId | null = null): Pilot => ({ weapon: 'cutlass', coats, cloth }) as unknown as Pilot;
  const bare = (): ReturnType<typeof investigator> => {
    const f = investigator();
    f.arms!.cutlass.visible = true;
    return f;
  };
  const uniform = (f: ReturnType<typeof investigator>): THREE.Vector4 => ((f.arms!.cutlass as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uOil.value as THREE.Vector4;

  it('is nothing where there is no oil, and where the blade is not to be seen', () => {
    const f = bare();
    layOil(f, 'cutlass', pilot({}), null, 0, false, 1);
    expect(f.oiled).toBeUndefined();
    expect(uniform(f).y).toBe(0);
    expect(oilOfTrail(f)).toBeUndefined();
    f.arms!.cutlass.visible = false;
    layOil(f, 'cutlass', pilot({ cutlass: { oil: 'rime', left: 3000 } }), null, 0, false, 1.1);
    expect(f.oiled).toBeUndefined();
    layOil(f, 'cane', pilot({ cutlass: { oil: 'rime', left: 3000 } }), null, 0, false, 1.2); // (the stick, its blade within)
    expect(f.oiled).toBeUndefined();
  });

  it('follows the cloth, is the same coat once that is off, and nothing of it ever jumps', () => {
    const f = bare();
    const item = PLAYER_MOVES.coat.item!;
    const coats: Pilot['coats'] = {};
    let [ran, there] = [0, 1];
    for (let frame = 0; frame < item; frame++) {
      layOil(f, 'cutlass', pilot(coats, 'leech'), 'coat', frame, false, 2 + frame / 60);
      const o = f.oiled![0];
      expect(o.ran).toBeGreaterThanOrEqual(ran);
      expect(o.ran - ran).toBeLessThan(0.12);
      [ran, there] = [o.ran, o.there];
      expect(there).toBe(1);
    }
    const laid = f.oiled![0];
    coats.cutlass = { oil: 'leech', left: COATING.frames };
    layOil(f, 'cutlass', pilot(coats), 'coat', item, false, 2 + item / 60);
    expect(f.oiled![0]).toBe(laid);
    expect(f.oiled).toHaveLength(1);
  });

  it('goes softly when it is cut short, run out or wiped off by another', () => {
    const f = bare();
    const coats: Pilot['coats'] = { cutlass: { oil: 'aconite', left: 2000 } };
    layOil(f, 'cutlass', pilot(coats), null, 0, false, 5);
    expect(f.oiled![0].there).toBe(1);
    layOil(f, 'cutlass', pilot(coats, 'rime'), 'coat', 37, false, 5 + 1 / 60); // the cloth with another is two thirds along it
    expect(f.oiled!.map((o) => o.oil)).toEqual(['rime', 'aconite']);
    expect(f.oiled![1].from).toBeCloseTo(f.oiled![0].ran, 6);
    let was = 1;
    for (let i = 2; i < 90; i++) {
      layOil(f, 'cutlass', pilot({}), null, 0, false, 5 + i / 60);
      const now = Math.max(0, ...(f.oiled ?? []).map((o) => o.there));
      expect(was - now).toBeLessThan(0.1);
      was = now;
    }
    expect(f.oiled).toBeUndefined();
  });

  it('is worn from the edge by every blow that lands, each less than the last, and never whole', () => {
    expect(wornBy(0)).toBe(0);
    for (let n = 1; n < 40; n++) {
      expect(wornBy(n)).toBeGreaterThan(wornBy(n - 1));
      expect(wornBy(n)).toBeLessThan(1);
    }
    const f = bare();
    const coat = { oil: 'leech' as const, left: 3000 };
    layOil(f, 'cutlass', pilot({ cutlass: coat }), null, 0, false, 9);
    for (let i = 0; i < 3; i++) wearOil(coat);
    let was = 0;
    for (let i = 1; i < 60; i++) {
      layOil(f, 'cutlass', pilot({ cutlass: coat }), null, 0, false, 9 + i / 60);
      expect(f.oiled![0].worn).toBeGreaterThanOrEqual(was);
      expect(f.oiled![0].worn - was).toBeLessThan(0.08);
      was = f.oiled![0].worn;
    }
    expect(was).toBeCloseTo(wornBy(3), 2);
  });
});

describe('what comes of it', () => {
  it('burns up in the wind of a blow and dies down after, never past its height', () => {
    let [b, was] = [0, 0];
    for (let i = 0; i < 12; i++) expect((b = burnsNext(b, 1, 1 / 60))).toBeGreaterThan(was), (was = b);
    expect(b).toBeGreaterThan(0.9);
    expect(b).toBeLessThanOrEqual(1);
    for (let i = 0; i < 60; i++) expect((b = burnsNext(b, 0, 1 / 60))).toBeLessThan(was), (was = b);
    expect(b).toBeLessThan(0.12);
    expect(burnsNext(0, 0, 1)).toBe(0);
  });

  it('hangs under the blade, parts, and falls', () => {
    const { steel, span } = steels.find((s) => s.name === 'cutlass')!;
    const weapon = weaponOf('cutlass');
    weapon.updateMatrixWorld(true);
    const hang = createHanging();
    const fell: number[] = [];
    const o = { oil: 'leech' as const, there: 1, share: 1, dry: 0, from: 0, ran: 1, worn: 0, since: 1, weapon, span, cutting: false };
    expect(hang.mesh.visible).toBe(false);
    for (let i = 0; i < 600; i++) {
      hang.update(o, steel, 1 / 60, 1, (_x, y) => void fell.push(y));
      const g = hang.mesh.geometry as THREE.InstancedBufferGeometry;
      const [from, to] = [g.getAttribute('aFrom'), g.getAttribute('aTo')];
      for (let k = 0; k < g.instanceCount; k++) {
        const d = Math.hypot(from.getX(k) - to.getX(k), from.getY(k) - to.getY(k), from.getZ(k) - to.getZ(k));
        expect(d).toBeLessThan(OIL_LOOK.leech.hang.long[1] * COAT_FX.sways.parts + 0.15);
      }
    }
    expect(fell.length).toBeGreaterThan(8);
    hang.clear();
    expect(hang.mesh.visible).toBe(false);
  });

  it('sends its smoke down and not up, thinner where it is drawn out, and none once it is gone', () => {
    const { span, steel } = steels.find((x) => x.name === 'cutlass')!;
    const weapon = new THREE.Mesh(weaponOf('cutlass').geometry);
    const fall = createSmokeFall();
    const o = { oil: 'phosphorus' as const, there: 1, share: 1, dry: 0, from: 0, ran: 1, worn: 0, since: 1, weapon, span, cutting: false };
    const [pos, smoke] = ['position', 'aSmoke'].map((k) => fall.mesh.geometry.getAttribute(k));
    expect(fall.mesh.visible).toBe(false);
    const run = (speed: number): { low: number; thick: number } => {
      fall.clear();
      for (let i = 0; i < 90; i++) {
        weapon.position.x = i * speed / 60;
        weapon.updateMatrixWorld(true);
        fall.update(o, steel, 1, 5 + i / 60);
      }
      let [low, thick] = [Infinity, 0];
      for (let k = 0; k < (fall.mesh.geometry.drawRange.count / 6 / 13 + 1) * 14; k++) {
        low = Math.min(low, pos.getY(k));
        expect(pos.getY(k)).toBeLessThan(0.2);
        expect(smoke.getZ(k)).toBeGreaterThanOrEqual(0);
        thick = Math.max(thick, k >= 28 ? smoke.getW(k) : 0);
      }
      return { low, thick };
    };
    const [still, swung] = [run(0), run(20)];
    expect(still.low).toBeLessThan(span[1] - 0.2);
    expect(still.thick).toBeCloseTo(1, 3);
    expect(swung.thick).toBeLessThan(0.1);
    fall.clear();
    expect(fall.mesh.visible).toBe(false);
  });

  it('leaves a track only where a blade has cut, for as long as its oil does', () => {
    const scene = new THREE.Scene();
    const trails = createSwingTrails(scene);
    const mesh = scene.children[0] as THREE.Mesh;
    trails.update(null, 0);
    expect(mesh.visible).toBe(false);
    for (const oil of [undefined, ...BLADE_OIL_IDS]) {
      let t = 10 + (oil ? BLADE_OIL_IDS.indexOf(oil) + 1 : 0) * 5;
      for (let i = 0; i < 12; i++) trails.update({ tip: new THREE.Vector3(Math.sin(i / 5), 1, Math.cos(i / 5)), base: new THREE.Vector3(0, 1, 0), oil: oil && { oil, share: 1 } }, (t += 1 / 60));
      expect(mesh.visible, String(oil)).toBe(true);
      const life = oil ? OIL_TRAIL[oil].life : 0.2;
      trails.update(null, t + life * 0.6);
      expect(mesh.visible, String(oil)).toBe(true);
      trails.update(null, t + life + 0.05);
      expect(mesh.visible, String(oil)).toBe(false);
    }
  });
});

describe('the numbers of the oils', () => {
  it('have one of each for every oil', () => {
    for (const table of [OIL_LOOK, OIL_TRAIL, OIL_BLOW]) expect(Object.keys(table).sort()).toEqual([...BLADE_OIL_IDS].sort());
    expect(OIL_LATE.lag.length).toBe(OIL_LATE.strays.length);
    expect(OIL_LATE.lag.length).toBe(OIL_LATE.there.length);
  });

  it('take no anomaly\'s hue, but for the sap of the moon tree, and no blood is blue-red', () => {
    for (const oil of BLADE_OIL_IDS) for (const c of [OIL_LOOK[oil].rgb, OIL_LOOK[oil].deep]) {
      const [hue, sat] = hueOf(c);
      if (oil === 'moontree') continue;
      expect(sat < 0.3 || (hue >= 4 && hue <= 117) || (hue >= 190 && hue <= 238), `${oil}: ${hue.toFixed(0)} at ${sat.toFixed(2)}`).toBe(true);
    }
    for (const c of [OIL_FIRE.light.rgb, OIL_FIRE.light.fire]) expect(hueOf(c)[0]).toBeLessThan(118);
  });
});

describe('before the menu', () => {
  it('the steel of every weapon is read, one at a time, and the first cloth on it finds it so', () => {
    const arms = Object.fromEntries(Object.keys(BLADE_SPAN).map((name) => [name, weaponOf(name)]));
    expect([...steelsAhead(arms)]).toHaveLength(Object.keys(BLADE_SPAN).length);
    for (const { name, span, steel } of steels) expect(bladeSteel(weaponOf(name).geometry, span)).toBe(steel);
    expect([...steelsAhead({})]).toHaveLength(0);
  });
});
