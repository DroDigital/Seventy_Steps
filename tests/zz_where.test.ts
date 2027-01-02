import { it } from 'vitest';
import { worldLayout } from '../src/world/placements';
it('x', () => {
  for (const a of worldLayout().arenas) if (['arkham', 'dreamlands'].includes(a.region)) console.log(JSON.stringify({ b: a.bosses, x: a.x, z: a.z }));
});
