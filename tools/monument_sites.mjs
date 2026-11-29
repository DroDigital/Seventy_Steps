/**
 * Finds ground for the monuments (data/monuments*.ts; docs/MONUMENTS.md): in each realm, the places where a monument of radius R may
 * stand: dry, as level as the realm allows, well inside the realm, clear of every site's ground, court, way, town, house, feature and
 * secret already there, off the roads but near one, and far from one another. Loads the game's own modules through Vite, so what it
 * reads is what the game lays (a monument is raised last, so the land it reads does not depend on the monuments already written).
 *
 *   node tools/monument_sites.mjs [--n 5] [--r 24] [--apart 150] [--shore 60] [region ...]
 *
 * Prints, for each realm, rows of `[u, v, face]` (metres from its south-west corner, and the way toward the nearest road) with how far
 * the road is and how many metres the land rises and falls under it.
 */

import { createServer } from 'vite';

const arg = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : d;
};
const [N, R, APART, SHORE] = [arg('n', 5), arg('r', 24), arg('apart', 150), arg('shore', 0)]; // --shore m: only places with the sea within m metres
const want = new Set(process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(all[i - 1] ?? '').startsWith('--')));
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const load = (p) => vite.ssrLoadModule(p);
  const { REGIONS, LANDLESS } = await load('/src/data/regions.ts');
  const { WORLD } = await load('/src/data/tuning.ts');
  const { worldLayout } = await load('/src/world/placements.ts');
  const { regionPlan } = await load('/src/world/regionPlan.ts');
  const { landHeight } = await load('/src/world/land.ts');
  const { padDistance } = await load('/src/world/sitePads.ts');
  const { nearPath } = await load('/src/world/arenaWay.ts');
  const { regionRect } = await load('/src/world/worldMap.ts');
  const { segmentDistance } = await load('/src/world/roads.ts');
  const { REGION_LAYOUTS } = await load('/src/data/regionFeatures.ts');
  const w = worldLayout();
  for (const region of REGIONS) {
    if (LANDLESS.has(region.id) || (want.size && !want.has(region.id)) || !Object.keys(region.spawns.table).length) continue;
    const plan = regionPlan(region);
    const rc = regionRect(region);
    const towns = (REGION_LAYOUTS[region.id]?.towns ?? []).map((t) => ({ x: rc.x0 + t.at[0], z: rc.z0 + t.at[1], r: t.radius }));
    const houses = [...plan.props.values()].flat().filter((p) => p.kind === 'house');
    const pois = plan.pois.filter((s) => !s.def.monument);
    const safe = [...w.signs.map((q) => q.rest), ...w.gates.map((q) => q.arrive)];
    const inset = R + 18; // (its ground and the slope about it within its own realm)
    const found = [];
    for (let x = rc.x0 + inset; x <= rc.x1 - inset; x += 6) {
      for (let z = rc.z0 + inset; z <= rc.z1 - inset; z += 6) {
        let [lo, hi] = [Infinity, -Infinity];
        for (const k of [0, 0.5, 1, 1.5]) for (let i = 0; i < 12; i++) {
          const h = landHeight(x + Math.sin(i * 0.5236) * R * k, z + Math.cos(i * 0.5236) * R * k);
          lo = Math.min(lo, h);
          hi = Math.max(hi, h);
        }
        if (lo < WORLD.seaLevel + 1.2) continue;
        if (w.pads.some((p) => padDistance(p, x, z) < R + (p.kind === 'circle' && p.radius < 3.5 ? 4 : p.blend + 8))) continue; // (clear of a site's ground and the slope about it)
        if (safe.some((p) => Math.hypot(p.x - x, p.z - z) < R + WORLD.signClear + 4)) continue; // (its guard would stand in a sign's or a gate's peace)
        if (w.arenas.some((a) => a.region === region.id && Math.hypot(a.x - x, a.z - z) < a.radius + R + 40)) continue;
        if (plan.ways.some((way) => nearPath(way, x, z, way.width / 2 + R + 6))) continue;
        if (plan.features.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + R + 6)) continue;
        if (towns.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + R + 4)) continue;
        if (houses.some((p) => Math.hypot(p.x - x, p.z - z) < R + 12)) continue;
        if (pois.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + R + 10)) continue;
        if (plan.traders.some((t) => Math.hypot(t.x - x, t.z - z) < R + 14)) continue;
        let road = { d: Infinity, x: 0, z: 0 };
        for (const r of plan.roads) for (let i = 1; i < r.pts.length; i++) {
          const d = segmentDistance(x, z, r.pts[i - 1], r.pts[i]) - r.width / 2;
          if (d < road.d) road = { d, x: (r.pts[i - 1].x + r.pts[i].x) / 2, z: (r.pts[i - 1].z + r.pts[i].z) / 2 };
        }
        if (road.d < R + 2) continue;
        let sea = Infinity; // metres to the water, where it is near
        for (let d = R; d <= 160 && sea === Infinity; d += 8) for (let i = 0; i < 16; i++) if (landHeight(x + Math.sin(i * 0.3927) * d, z + Math.cos(i * 0.3927) * d) < WORLD.seaLevel - 0.3) sea = d;
        if (SHORE && sea > SHORE) continue;
        const score = (hi - lo) * 2.2 + Math.max(0, road.d - R - 30) * 0.12 + (SHORE ? sea * 0.2 : 0);
        found.push({ x, z, score, relief: hi - lo, road: road.d, sea, face: road.d < 400 ? (Math.atan2(road.x - x, road.z - z) * 180) / Math.PI : 0 });
      }
    }
    found.sort((a, b) => a.score - b.score);
    const picked = [];
    for (let apart = APART; picked.length < N && apart > 60; apart -= 20) {
      for (const c of found) {
        if (picked.length >= N) break;
        if (picked.every((p) => Math.hypot(p.x - c.x, p.z - c.z) >= apart)) picked.push(c);
      }
    }
    console.log(`\n${region.id} (${found.length} places)`);
    for (const p of picked) console.log(`  [${Math.round(p.x - rc.x0)}, ${Math.round(p.z - rc.z0)}, ${Math.round((p.face + 360) % 360)}]  road ${p.road.toFixed(0)} m, relief ${p.relief.toFixed(1)} m${p.sea < Infinity ? `, sea ${p.sea} m` : ''}`);
  }
} finally {
  await vite.close();
}
