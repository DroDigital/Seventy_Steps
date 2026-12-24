/** A barrow gathered as it is drawn (render/siteMeshes.ts `dungeonJob`): its hill, what is built at its ways in and on its crest, and what lies on it and about it; and where an eye may be, on the land about it and in the cuts before its ways in. For landFights.test.ts and swallowed.test.ts. */
import { getRegion } from '../src/data/regions';
import { hillHeight, hillTiles } from '../src/render/hillMesh';
import { hillWorks } from '../src/render/hillWorks';
import { regionStone } from '../src/render/propMeshes';
import { settleOnLand } from '../src/render/propSettle';
import { propPieces } from '../src/render/propShapes';
import { beforeMouth, cutAt, hillAt, hillOf, hillOver, smoothRise, type Hill } from '../src/world/moundHill';
import { worldLayout, type Dungeon } from '../src/world/placements';
import { propDrop } from '../src/world/propDrop';
import { surface } from '../src/world/terrain';
import { soup, type Eye, type Soup } from './planeAudit';

export const BARROWS = worldLayout().dungeons.flatMap((d) => { const hill = hillOf(d.layout); return hill ? [{ id: d.layout.def.id, d, hill }] : []; });

/** The ground as it stands there: the hill's where it is drawn, the land's elsewhere. */
export const groundOver = (hill: Hill) => (x: number, z: number): number => (hillAt(hill, x, z) && smoothRise(hill, x, z) > 0 ? Math.max(surface(x, z), hillHeight(hill, x, z, surface)) : surface(x, z));

export function barrowSoup(d: Dungeon, hill: Hill): Soup[] {
  const region = getRegion(d.layout.region)!;
  const out: Soup[] = [];
  const tiles = hillTiles(hill, region, surface);
  let step = tiles.next();
  while (!step.done) step = tiles.next();
  for (const geo of step.value) out.push(soup('hill', 'ground', geo));
  for (const [mat, geos] of hillWorks(d.layout, hill).groups) for (const geo of geos) out.push(soup('works', mat, geo));
  const stone = regionStone(region);
  for (const p of d.outside) {
    const pieces = propPieces(p, stone, region.id);
    const put = pieces.map((q) => q.geo?.clone().rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z));
    settleOnLand(put, p, surface);
    put.forEach((geo, i) => { if (geo && !/foliage|leaf/.test(pieces[i]!.mat)) out.push(soup(`${p.kind}:${p.set?.id ?? p.form ?? p.style ?? ''}`, pieces[i]!.mat, geo)); });
  }
  return out;
}

export function barrowEyes(d: Dungeon, hill: Hill, heights = [1.5, 3]): Eye[] {
  const out: Eye[] = [];
  const { rect, rooms } = d.layout;
  for (let x = rect.x0 - 10; x <= rect.x1 + 10; x += 4) for (let z = rect.z0 - 10; z <= rect.z1 + 10; z += 4) {
    const cut = hill.mouths.some((m) => { const { a, o } = beforeMouth(m, x, z); return o > 1 && o < 14 && Math.abs(a) < cutAt(o) - 0.8; });
    if (!cut && (hillOver([d], x, z) > 0.4 || rooms.some((r) => Math.abs(x - r.x) < r.half + 1 && Math.abs(z - r.z) < r.half + 1))) continue;
    for (const h of heights) out.push([x, surface(x, z) + h, z]);
  }
  for (const m of hill.mouths) for (let o = 1.5; o < 12; o += 2) for (const a of [-1.5, 0, 1.5]) { // before each way in
    const n = beforeMouth(m, m.x + 1, m.z).o; // 1, -1 or 0: how the way out lies along x
    const k = beforeMouth(m, m.x, m.z + 1).o;
    for (const h of heights) out.push([m.x + n * o + (n ? 0 : a), m.level + h, m.z + k * o + (k ? 0 : a)]);
  }
  return out;
}
