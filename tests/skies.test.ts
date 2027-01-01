import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cosmosOf } from '../src/data/cosmos';
import { HOURS } from '../src/data/hours';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { CLEAR_PANE, FIGURES, GATE, NOVA, SKIES, skyFormOf, type SkyForm } from '../src/data/skies';
import { SKYLINES } from '../src/data/skylines';
import { starCatalogue, type Star } from '../src/data/starCatalogue';
import { SKY, type Vec3 } from '../src/data/tuning';
import { createSkyPass } from '../src/render/atm/sky';
import { FEEL } from '../src/render/feel';
import { ANOMALY_HUES, rgbToHsv } from '../src/render/palette';
import { createPostPass } from '../src/render/postPass';
import { createRealmLook } from '../src/render/realmLook';
import { createSky } from '../src/render/sky';
import { createSkyForms } from '../src/render/skyForms';
import { CUTS, PANE } from '../src/render/shaders/skyWorlds';
import { moonDir } from '../src/render/nightFx';
import { novaMag, skyFrame } from '../src/render/starField';
import { poiSite } from '../src/world/poiSites';
import type { Game } from '../src/systems/components';
import { newWeather } from '../src/systems/weather';

// 2026-12-31, asked: "review every regions overall sky design in depth and improve or change it dramatically in every way" (docs/SKIES.md). What the shader makes of it: tests/skiesWebGL.test.ts.

const DIMENSIONS = ['cloud_summit', 'black_wood', 'pale_lattice', 'piping_dark', 'spheres', 'court_centre'];
const REALMS = ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont', 'mountains', 'pnakotus', 'kn_yan', 'dreamlands', 'rlyeh', 'yuggoth', 'beyond'];
const ALL = [...REALMS, ...DIMENSIONS];

/** Everything a sky can have of its own, each by its strength. */
const strengths = (region: string): Record<string, number> => {
  const f = skyFormOf(region);
  const c = cosmosOf(region);
  return {
    ring: f.ring, dogs: f.dogs, pillar: f.pillar, corona: f.corona, cirrus: f.cirrus, rings: f.rings, scales: f.scales, lens: f.lens, lid: f.lid, bars: f.bars, shaft: f.shaft, vortex: f.vortex, heaps: f.heaps, ships: f.ships,
    vault: f.vault, globe: f.globe, gate: f.gate, beams: f.beams, miasma: f.miasma, infall: f.infall, nebulae: f.nebulae, galaxy: f.galaxy, zodiac: f.zodiac[1], nova: f.nova, figure: f.figure ? 1 : 0,
    aurora: SKY.regions[region]?.aurora ?? 0, canopy: c.canopy, lattice: c.lattice, staff: c.staff, orbs: c.orbs, hole: c.hole,
  };
};

/** Whether the picture would take a colour for an anomaly's (the rule of tests/palette.test.ts). */
const reads = (c: Vec3): boolean => {
  const [h, s, v] = rgbToHsv([...c]);
  return s > 0.3 && v > 0.08 && ANOMALY_HUES.some((a) => Math.min(Math.abs(h - a), 1 - Math.abs(h - a)) < 0.1);
};

describe('the skies (data/skies.ts)', () => {
  it('give every realm of the earth and the dream, and every dimension of the Outer Dark, a form of its own', () => {
    for (const r of REGIONS) if (!LANDLESS.has(r.id)) expect(ALL, 'a realm this test does not know').toContain(r.id);
    for (const id of ALL) {
      expect(SKIES[id], id).toBeDefined();
      const great = Object.entries(strengths(id)).filter(([k, v]) => v >= (k === 'galaxy' ? 1.3 : 0.9));
      expect(great.length, `${id} has a great form`).toBeGreaterThan(0);
    }
  });

  it('are no two the same: each has something at its full strength that the other has not', () => {
    for (const a of ALL) {
      for (const b of ALL.filter((x) => x > a)) {
        const [p, q] = [strengths(a), strengths(b)];
        expect(Math.max(...Object.keys(p).map((k) => Math.abs(p[k]! - q[k]!))), `${a} and ${b}`).toBeGreaterThanOrEqual(0.7);
      }
    }
  });

  it('wear no colour of an anomaly where they are strong', () => {
    for (const id of ALL) {
      const f = skyFormOf(id);
      const c = cosmosOf(id);
      const aurora = SKY.regions[id]?.aurora ?? 0;
      const worn: [string, Vec3, number][] = [
        ['mid', f.mid, 1], ['side', f.side, 1], ['galaxy', f.galaxyTint, f.galaxy], ['heapLit', f.heapLit, f.heaps], ['heapShade', f.heapShade, f.heaps], ['heapUnder', f.heapUnder, f.heaps],
        ['curtainLow', f.curtainLow, aurora], ['curtainHigh', f.curtainHigh, aurora], ['curtainHem', f.curtainHem, aurora], ['nebA', c.nebA, c.nebula], ['nebB', c.nebB, c.nebula],
      ];
      for (const [name, colour, strong] of worn) if (strong > 0) expect(reads(colour), `${id} ${name} ${colour}`).toBe(false);
    }
    for (const k of [1, 2] as const) expect(reads(FIGURES[k].tint)).toBe(false);
  });

  it('keep their numbers in their bounds', () => {
    for (const id of [null, ...Object.keys(SKIES)]) {
      const f = skyFormOf(id);
      for (const [k, v] of Object.entries(f)) for (const n of Array.isArray(v) ? (v.flat() as number[]) : typeof v === 'number' ? [v] : []) expect(Number.isFinite(n), `${id} ${k}`).toBe(true);
      for (const k of ['ring', 'dogs', 'pillar', 'corona', 'cirrus', 'rings', 'scales', 'lens', 'lid', 'bars', 'shaft', 'vortex', 'heaps', 'ships', 'vault', 'globe', 'gate', 'infall', 'nebulae', 'nova', 'own', 'keeps', 'beams'] as const satisfies readonly (keyof SkyForm)[]) {
        expect(f[k], `${id} ${k}`).toBeGreaterThanOrEqual(0);
        expect(f[k], `${id} ${k}`).toBeLessThanOrEqual(1);
      }
      expect(f.own, `${id}: a sky keeps the most of its colours, and takes something of the realm's grade`).toBeGreaterThan(0.5);
      expect(f.own).toBeLessThan(1);
      expect(Math.abs(f.moonPhase), `${id}: at the least half of the moon is lit`).toBeLessThan(Math.PI / 2);
      expect(f.midAt).toBeGreaterThan(0.05);
      expect(f.midAt).toBeLessThan(0.6);
      expect(f.hour).toBeGreaterThanOrEqual(0);
      expect(f.hour).toBeLessThan(24);
      expect(Number.isInteger(f.heapLook[2]), `${id}: a whole number of heaps goes round, or there is a seam behind one`).toBe(true);
      for (const n of [...f.mid, ...f.curtainLow, ...f.curtainHigh, ...f.curtainHem, ...f.heapLit, ...f.heapShade, ...f.heapUnder]) expect(n).toBeLessThanOrEqual(1);
    }
    for (const id of Object.keys(SKIES)) {
      const f = skyFormOf(id);
      expect(f.bands.length, `${id}: the shader draws three bands of rays`).toBeLessThanOrEqual(3);
      expect(f.bands.length > 0, `${id}: an aurora where the realm's sky has one, and nowhere else`).toBe((SKY.regions[id]?.aurora ?? 0) > 0);
      for (const [, half, foot, strength] of f.bands) {
        expect(half, `${id}: its two ends do not meet behind one`).toBeLessThan(Math.PI - 0.3);
        expect(foot).toBeGreaterThan(0.2);
        expect(foot).toBeLessThan(1.2);
        expect(strength).toBeLessThanOrEqual(1);
      }
    }
  });

  it('stand over a place that is in their realm', () => {
    for (const id of ALL) {
      const { place } = skyFormOf(id);
      if (!place) continue;
      expect(place.high).toBeGreaterThan(50);
      expect(Boolean(place.poi) !== Boolean(place.at), `${id}: by the name of a place, or by metres`).toBe(true);
      if (place.poi) expect(poiSite(place.poi), place.poi).toBeDefined();
    }
  });

  it('what the sky hangs on a far body hangs on the solid one: the crown over Kadath, the other sky in the arch', () => {
    const standing = (region: string, id: string) => SKYLINES[region]!.bodies.find((b) => b.id === id)!;
    const arch = standing('beyond', 'beyond_arch');
    const gate = skyFormOf('beyond').place!;
    expect(gate.at).toEqual(arch.at);
    expect(Math.abs(gate.high - 300 * arch.size!), 'the round of it springs where the stone does (tools/far/forms/cities.py)').toBeLessThan(6);
    expect(GATE.wide / (150 * arch.size!), 'it fills the opening, and is behind the stone at its edge').toBeGreaterThan(1);
    expect(GATE.wide / (150 * arch.size!)).toBeLessThan(1.2);
    expect(skyFormOf('dreamlands').place!.at).toEqual(standing('dreamlands', 'kadath').at);
  });
});

describe('the one clear window in R\'lyeh\'s broken sky (a face in the stars is drawn there)', () => {
  const to = new THREE.Vector3(...PANE.to);
  const wayOf = (bearing: number, up: number): THREE.Vector3 => new THREE.Vector3(Math.sin(bearing) * Math.cos(up), Math.sin(up), Math.cos(bearing) * Math.cos(up));
  it('is where it was asked for, and no cut of the miasma comes within its circle, sway as they may', () => {
    expect(to.angleTo(wayOf(CLEAR_PANE.bearing, CLEAR_PANE.up))).toBeLessThan(1e-9);
    for (const [x, y, z, bend] of CUTS) {
      const n = new THREE.Vector3(x, y, z);
      expect(n.length()).toBeCloseTo(1, 9);
      for (let k = 0; k < 64; k++) {
        const side = new THREE.Vector3(...PANE.by).multiplyScalar(Math.cos(k / 10.2)).addScaledVector(new THREE.Vector3(...PANE.on), Math.sin(k / 10.2));
        const d = to.clone().multiplyScalar(Math.cos(CLEAR_PANE.soft)).addScaledVector(side, Math.sin(CLEAR_PANE.soft));
        expect(d.dot(n) - bend).toBeGreaterThan(0.014); // (how far they sway: shaders/skyWorlds.ts `broken`)
      }
    }
    expect(CUTS.length, 'and it is the one whole piece among many').toBeGreaterThanOrEqual(4);
  });

  it('has no second moon in it at any hour', () => {
    for (let phase = 0; phase < 1; phase += 0.05) {
      const m = moonDir(phase);
      for (const F of CLEAR_PANE.moons) {
        const it = wayOf(CLEAR_PANE.bearing + F.off + 0.2 * (Math.atan2(m.x, m.z) - CLEAR_PANE.bearing), CLEAR_PANE.up + F.over + 0.3 * Math.asin(m.y)); // (shaders/skyWorlds.ts `falseMoon`)
        expect(it.angleTo(to) - 0.05).toBeGreaterThan(CLEAR_PANE.soft);
        expect(it.y, 'and it is up').toBeGreaterThan(0.25);
      }
    }
  });
});

describe('the true stars (data/starCatalogue.ts)', () => {
  const stars = starCatalogue();
  const way = (s: Pick<Star, 'ra' | 'dec'>): THREE.Vector3 => new THREE.Vector3(Math.cos(s.dec) * Math.cos(s.ra), Math.cos(s.dec) * Math.sin(s.ra), Math.sin(s.dec));
  /** The star nearest to a place of the heavens (hours and degrees), and how far from it (degrees). */
  const near = (hours: number, deg: number): { star: Star; off: number } => {
    const to = way({ ra: (hours / 12) * Math.PI, dec: (deg * Math.PI) / 180 });
    const star = stars.reduce((a, b) => (way(b).dot(to) > way(a).dot(to) ? b : a));
    return { star, off: (way(star).angleTo(to) * 180) / Math.PI };
  };
  const NAMED: Record<string, [hours: number, deg: number, mag: number]> = {
    sirius: [6.752, -16.72, -1.46], canopus: [6.399, -52.7, -0.72], arcturus: [14.261, 19.18, -0.05], vega: [18.616, 38.78, 0.03], capella: [5.278, 46, 0.08], rigel: [5.242, -8.2, 0.13], betelgeuse: [5.919, 7.41, 0.5],
    aldebaran: [4.599, 16.51, 0.86], deneb: [20.69, 45.28, 1.25], algol: [3.136, 40.96, 2.12], polaris: [2.53, 89.26, 1.98], fomalhaut: [22.961, -29.62, 1.16], alnilam: [5.604, -1.2, 1.69], acrux: [12.443, -63.1, 0.76],
  };

  it('are as many as one sees, brightest first, each a sound direction of a sound brightness and colour', () => {
    expect(stars.length).toBeGreaterThan(1000);
    let last = -2;
    for (const s of stars) {
      expect(way(s).length()).toBeCloseTo(1, 6);
      expect(s.ra).toBeGreaterThanOrEqual(0);
      expect(s.ra).toBeLessThanOrEqual(Math.PI * 2);
      expect(Math.abs(s.dec)).toBeLessThanOrEqual(Math.PI / 2);
      expect(s.mag).toBeGreaterThanOrEqual(last - 0.04);
      expect(s.mag).toBeLessThan(5.2);
      expect(s.bv).toBeGreaterThan(-0.45);
      expect(s.bv).toBeLessThan(2.2);
      last = s.mag;
    }
  });

  it('stand where they stand: the great ones by name', () => {
    for (const [name, [hours, deg, mag]] of Object.entries(NAMED)) {
      const { star, off } = near(hours, deg);
      expect(off, name).toBeLessThan(0.25);
      expect(Math.abs(star.mag - mag), name).toBeLessThan(0.15);
    }
  });

  it('wheel about the pole the night wheels on, the north\'s or in the south the south\'s, and the figures the tales name are up', () => {
    const pole = new THREE.Vector3(...HOURS.pole).normalize();
    const up = (region: string, name: string): number => { // degrees over the horizon at the turn of the night
      const f = skyFormOf(region);
      const [hours, deg] = NAMED[name]!;
      return (Math.asin(way({ ra: (hours / 12) * Math.PI, dec: (deg * Math.PI) / 180 }).applyMatrix3(skyFrame(f.stars === 'south', f.hour)).y) * 180) / Math.PI;
    };
    expect(way({ ra: 0, dec: Math.PI / 2 }).applyMatrix3(skyFrame(false, 7)).angleTo(pole)).toBeLessThan(1e-6);
    expect(way({ ra: 0, dec: -Math.PI / 2 }).applyMatrix3(skyFrame(true, 7)).angleTo(pole)).toBeLessThan(1e-6);
    for (const hour of [0, 5.3, 17]) for (const south of [false, true]) expect(skyFrame(south, hour).determinant(), 'a sky and not its mirror').toBeCloseTo(1, 6);
    expect(up('hub', 'algol'), 'Algol, by which the new star stood').toBeGreaterThan(30);
    expect(up('providence', 'betelgeuse'), 'Orion, over against the winter dusk').toBeGreaterThan(5);
    expect(up('arkham', 'deneb')).toBeGreaterThan(45);
    for (const id of ['mountains', 'pnakotus', 'rlyeh']) {
      expect(up(id, 'acrux'), `${id}: the Cross`).toBeGreaterThan(10);
      expect(up(id, 'polaris'), `${id}: and never the north's pole`).toBeLessThan(0);
    }
  });

  it('have the new star of 1901 near Algol, that comes, outshines Capella, and goes', () => {
    const nova = way(NOVA);
    const [hours, deg] = NAMED.algol!;
    expect((nova.angleTo(way({ ra: (hours / 12) * Math.PI, dec: (deg * Math.PI) / 180 })) * 180) / Math.PI).toBeLessThan(8);
    expect(novaMag(0)).toBeGreaterThan(6);
    expect(novaMag(NOVA.whole)).toBeLessThan(0.08);
    expect(novaMag(NOVA.gone)).toBeGreaterThan(novaMag(NOVA.whole) + 2);
    for (let p = 0; p < 1; p += 0.01) expect(Math.abs(novaMag(p + 0.01) - novaMag(p)), 'it never leaps').toBeLessThan(0.75);
  });
});

describe('a sky\'s form (render/skyForms.ts)', () => {
  const eye = new THREE.Vector3();
  it('is there at once after a journey; on foot it thins away, is changed while nobody sees it, and comes up', () => {
    const forms = createSkyForms();
    forms.update(1 / 60, eye, 'hub', 0, 1);
    expect(forms.show).toBe(1);
    expect(forms.uniforms.uMoonLook.value.z).toBe(1);
    let changed = 0;
    for (let i = 0; i < 60 * 4; i++) {
      const was = forms.now;
      const show = forms.show;
      forms.update(1 / 60, eye, 'arkham', 0, 0.01);
      if (forms.now !== was) {
        changed++;
        expect(forms.show).toBeLessThan(0.02);
      }
      expect(Math.abs(forms.show - show)).toBeLessThan(0.02);
    }
    expect(changed).toBe(1);
    expect(forms.show).toBe(1);
    expect(forms.uniforms.uDeckB.value.x, 'the lid').toBe(1);
    expect(forms.uniforms.uMoonLook.value.z, 'and no ring').toBe(0);
  });

  it('stands over its place as one walks: nearer it is higher, and never under the horizon', () => {
    const forms = createSkyForms();
    const at = poiSite('arkham_blasted_well')!;
    let last = 0;
    for (const off of [900, 500, 200, 40]) {
      forms.update(1 / 60, new THREE.Vector3(at.x - off, 20, at.z), 'arkham', 0, 1);
      const { x, y, z } = forms.place;
      expect(x).toBeCloseTo(off, 1);
      expect(z).toBeCloseTo(0, 1);
      const up = Math.atan2(y, off);
      expect(up).toBeGreaterThan(last);
      last = up;
    }
  });

  it('goes down with the night, and keeps more of its light in the dream than over the earth', () => {
    const light = (region: string, dark: number): number => {
      const forms = createSkyForms();
      forms.update(1 / 60, eye, region, dark, 1);
      return forms.uniforms.uSkyMid.value.z;
    };
    for (const id of ALL) expect(light(id, 1), id).toBeLessThan(0.5 * light(id, 0));
    expect(light('dreamlands', 1) / light('dreamlands', 0)).toBeGreaterThan(light('hub', 1) / light('hub', 0));
  });

  it('goes with the sky of an open horror\'s court as that is entered: no third colour and no lit side of the realm\'s stands in it', () => {
    const eye = new THREE.Vector3(0, 20, 0);
    const forms = createSkyForms();
    const court = { horizon: [0.4, 0.5, 0.6], zenith: [0.1, 0.1, 0.2] } as const;
    const at = (share: number): { mid: number[]; side: number } => {
      forms.update(1 / 60, eye, 'dreamlands', 0, 1, { ...court, share });
      return { mid: forms.uniforms.uSkyMid.value.toArray().slice(0, 3), side: forms.uniforms.uSide.value.x };
    };
    const [out, half, within] = [at(0), at(0.5), at(1)];
    expect(out.side).toBeGreaterThan(0);
    expect(within.side).toBe(0);
    [0.25, 0.3, 0.4].forEach((c, i) => {
      expect(within.mid[i]!).toBeCloseTo(c, 4);
      expect(half.mid[i]!).toBeCloseTo((out.mid[i]! + c) / 2, 4);
    });
  });

  it('the moon turns her face from realm to realm by degrees, and the lightning in the towers of cloud keeps to the Flashes setting', () => {
    const eye = new THREE.Vector3(0, 20, 0);
    const forms = createSkyForms();
    const phase = (): number => forms.uniforms.uMoonLook.value.y;
    forms.update(1 / 60, eye, 'arkham', 0, 1);
    let [was, most] = [phase(), 0];
    for (let i = 0; i < 600; i++) {
      forms.update(1 / 60, eye, 'dunwich', 0, 1 / 60 / SKY.fade);
      most = Math.max(most, Math.abs(phase() - was));
      was = phase();
    }
    expect(most).toBeLessThan(0.03);
    expect(was).toBeCloseTo(skyFormOf('dunwich').moonPhase, 1);
    FEEL.flashes = 0;
    forms.update(1 / 60, eye, 'cloud_summit', 0, 1);
    const none = forms.uniforms.uHeapLook.value.w;
    FEEL.flashes = 1;
    forms.update(1 / 60, eye, 'cloud_summit', 0, 1);
    expect([none, forms.uniforms.uHeapLook.value.w > 0]).toEqual([0, true]);
  });

  it('is dimmed by a ceiling of rain and storm, with everything else that is the sky\'s', () => {
    const post = createPostPass(new THREE.Texture());
    const sky = createSky(createRealmLook(post));
    const weather = newWeather();
    const g = { overworld: { region: 'providence', weather }, cutscene: false, mind: { insight: 0, sanity: 100 }, ecs: { c: { actor: new Map(), mark: new Map() } } } as unknown as Game;
    const pass = createSkyPass({ g, parts: { sky: sky.mesh, post }, scene: new THREE.Scene(), audio: {} } as never);
    const u = (sky.mesh.material as THREE.ShaderMaterial).uniforms;
    const camera = new THREE.PerspectiveCamera();
    let time = 0;
    const after = (frames: number): { mid: number; side: number; bearing: number } => {
      for (let i = 0; i < frames; i++) {
        sky.update(camera, (time += 0.1), 'providence', false);
        u.uFlash!.value = 0;
        pass.update(camera, time, false, 1);
      }
      return { mid: u.uSkyMid!.value.z, side: u.uSide!.value.x, bearing: u.uSide!.value.w };
    };
    const clear = after(300);
    Object.assign(weather, { kind: 'storm', want: 'storm', amount: 1 });
    const storm = after(100);
    expect(clear.side).toBeGreaterThan(0);
    expect(storm.side / clear.side).toBeLessThan(0.95);
    expect(storm.side / clear.side, 'by the same share').toBeCloseTo(storm.mid / clear.mid, 3);
    expect(storm.bearing, 'and it stays where it is').toBeCloseTo(clear.bearing, 3);
  });
});
