/** A flame before something pale (2026-12-23): what is thin of it is red, never the pink of a red light added to a pale wall. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { flameColour, flameHides } from '../src/render/flameRamp';
import { createFlames } from '../src/render/flames';
import { createHalos } from '../src/render/halos';

const PALE = [[0.62, 0.62, 0.7], [0.78, 0.66, 0.9], [0.9, 0.9, 0.95], [0.4, 0.44, 0.6]] as const; // moonlit flags, a violet sky, snow, a grey sea

describe('a flame before something pale', () => {
  it('is a colour of fire wherever there is enough of it to see', () => {
    for (const back of PALE) {
      for (let heat = 0.2; heat <= 1; heat += 0.02) {
        const [r, g, b] = flameColour('warm', heat).map((v, i) => v + (1 - flameHides(heat)) * back[i]!);
        expect(r! > g! && g! > b!, `heat ${heat.toFixed(2)} before ${back}: ${[r, g, b].map((v) => v!.toFixed(2))}`).toBe(true);
      }
    }
  });

  it('and fades into it where there is next to none', () => {
    expect(flameHides(0)).toBe(0);
    expect(flameHides(0.03)).toBeLessThan(0.05);
    for (let heat = 0; heat < 1; heat += 0.01) expect(flameHides(heat + 0.01)).toBeGreaterThanOrEqual(flameHides(heat));
  });

  it('hides it before any flame is drawn, so no tongue is outlined in the dark before the fire behind it', () => {
    const { mesh } = createFlames(4);
    const shade = mesh.children.find((m) => m.renderOrder < mesh.renderOrder) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    expect(shade, 'a pass of its own').toBeDefined();
    expect(shade.geometry).toBe(mesh.geometry);
    const m = shade.material;
    expect([m.blendSrc, m.blendDst]).toEqual([THREE.ZeroFactor, THREE.OneMinusSrcAlphaFactor]);
    expect([m.blendSrcAlpha, m.blendDstAlpha], 'and what the surface behind it is marked as is left').toEqual([THREE.ZeroFactor, THREE.OneFactor]);
    expect(m.depthWrite).toBe(false);
  });

  it('has its glow laid over it, and does not stand dark in it', () => { // (the investigator's lantern was a red thread in a pale disc: what is thin of the flame hid the glow about it)
    const { mesh } = createFlames(1);
    expect(createHalos(1, 0.5).mesh.renderOrder).toBeGreaterThan(Math.max(mesh.renderOrder, ...mesh.children.map((c) => c.renderOrder)));
  });
});
