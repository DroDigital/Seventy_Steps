/** (2026-12-04) The Mi-Go fly on Yuggoth; on Earth they walk, with a clumsy hop of their wings ("too poor at steering to be of much use
 * in helping them about on earth", The Whisperer in Darkness): `fliesIn` in their entry, `Brain.hover` set at their spawn. */
import { describe, expect, it } from 'vitest';
import { getRegion } from '../src/data/regions';
import { hopLift } from '../src/render/aloft';
import { hoverOf } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { regionAt, regionRect } from '../src/world/worldMap';

function miGoIn(region: string) {
  const g = createGame({});
  const r = regionRect(getRegion(region)!);
  const at = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, yaw: 0 };
  expect(regionAt(at.x, at.z)?.id).toBe(region);
  const id = spawnCreature(g, 'mi_go', at)!;
  return { br: g.ecs.c.brain.get(id)!, m: g.ecs.c.mover.get(id)!, id };
}

describe('the Mi-Go on Earth and on Yuggoth (2026-12-04)', () => {
  it('flies on Yuggoth, at its archetype\'s height', () => {
    const { br } = miGoIn('yuggoth');
    expect(hoverOf(br)).toBe(br.def.params.hover);
    expect(hoverOf(br)).toBeGreaterThan(0);
  });

  it('goes on the ground in Vermont, and hops only as it moves', () => {
    const { br, m, id } = miGoIn('vermont');
    expect(hoverOf(br)).toBe(0);
    m.vx = m.vz = 0;
    for (let t = 0; t < 4; t += 0.05) expect(hopLift(br, m, t, id)).toBe(0);
    m.vx = 2;
    let most = 0;
    let grounded = 0;
    for (let t = 0; t < 4; t += 0.05) {
      const h = hopLift(br, m, t, id);
      most = Math.max(most, h);
      if (h === 0) grounded++;
    }
    expect(most).toBeGreaterThan(0.2);
    expect(grounded).toBeGreaterThan(20); // a pause between hops: it walks between them
  });

  it('does not hop where it flies', () => {
    const { br, m, id } = miGoIn('yuggoth');
    m.vx = 2;
    for (let t = 0; t < 4; t += 0.05) expect(hopLift(br, m, t, id)).toBe(0);
  });
});
