import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { REGIONS } from '/home/user/w_a_four/src/data/regions';
import { chunkContent } from '/home/user/w_a_four/src/world/chunks';
import { regionPlan } from '/home/user/w_a_four/src/world/regionPlan';
import { chunkOf, regionRect } from '/home/user/w_a_four/src/world/worldMap';
it('map', () => {
  const r = regionRect(REGIONS.find((q) => q.id === 'hub')!);
  const props: unknown[] = [], roads: unknown[] = [], spawns: unknown[] = [];
  for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) {
    const c = chunkContent(cx, cz);
    for (const p of c.props) props.push([p.kind, +(p.x - r.x0).toFixed(1), +(p.z - r.z0).toFixed(1), +p.w.toFixed(1), +p.d.toFixed(1), +p.h.toFixed(1), +p.yaw.toFixed(2)]);
    for (const s of (c as { roads?: { a: { x: number; z: number }; b: { x: number; z: number }; width: number }[] }).roads ?? []) roads.push([s.a.x - r.x0, s.a.z - r.z0, s.b.x - r.x0, s.b.z - r.z0, s.width]);
    for (const s of c.spawns) spawns.push([s.at.x - r.x0, s.at.z - r.z0]);
  }
  const plan = regionPlan(REGIONS.find((q) => q.id === 'hub')!);
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/a_four/hub.json', JSON.stringify({ r, props, roads, spawns, features: plan.features.map((f) => [f.kind, f.x - r.x0, f.z - r.z0]) }));
});
