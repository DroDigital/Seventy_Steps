import { describe, expect, it } from 'vitest';
import { COAST, COASTS } from '../src/data/coasts';
import { REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { stackOf } from '../src/world/coast';
import { landHeight } from '../src/world/land';
import { strandAt } from '../src/world/terrain';
import { regionAt, regionOfChunk, walkableChunk } from '../src/world/worldMap';

/** Every side of a land chunk that looks on the sea: the border's middle, its outward way, and the way along it. */
function shores(): { region: string; x: number; z: number; out: readonly [number, number]; along: readonly [number, number] }[] {
  const s = WORLD.chunk;
  const list: ReturnType<typeof shores> = [];
  for (let cx = -40; cx < 140; cx++) {
    for (let cz = -4; cz < 72; cz++) {
      const r = regionOfChunk(cx, cz);
      if (!r) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (walkableChunk(cx + dx, cz + dz)) continue;
        list.push({ region: r.id, x: (cx + 0.5 + dx / 2) * s, z: (cz + 0.5 + dz / 2) * s, out: [dx, dz], along: [dz, dx] });
      }
    }
  }
  return list;
}
const SHORES = shores();

describe("the land's edge (2026-12-22)", () => {
  it('every realm has a coast of its own', () => {
    for (const r of REGIONS) expect(COASTS[r.id], r.id).toBeDefined();
    expect(new Set(SHORES.map((s) => s.region)).size).toBe(REGIONS.length);
  });

  it('goes on past the border with no step at it', () => {
    let worst = { d: 0, at: '' };
    for (const { region, x, z, out, along } of SHORES) {
      for (let t = -32; t < 32; t += 2.7) {
        const [px, pz] = [x + along[0] * t, z + along[1] * t];
        const d = Math.abs(landHeight(px + out[0] * 0.02, pz + out[1] * 0.02) - landHeight(px - out[0] * 0.02, pz - out[1] * 0.02));
        if (d > worst.d) worst = { d, at: `${region} ${px.toFixed(1)}, ${pz.toFixed(1)}` };
      }
    }
    expect(worst.d, worst.at).toBeLessThan(0.1);
  });

  it('is down at the floor of the sea before the ring of chunks about the land ends, and never above it beyond', () => {
    for (const { region, x, z, out, along } of SHORES) {
      for (let t = -32; t <= 32; t += 8) {
        const y = landHeight(x + out[0] * (WORLD.chunk - 1) + along[0] * t, z + out[1] * (WORLD.chunk - 1) + along[1] * t);
        expect(y, `${region} ${x},${z}`).toBeLessThan(WORLD.seaFloor + 0.3);
      }
      expect(landHeight(x + out[0] * WORLD.chunk * 1.2, z + out[1] * WORLD.chunk * 1.2)).toBe(WORLD.seaFloor);
    }
  });

  it('is nowhere a line: along every kilometre of it the water comes nearer and goes farther by a boat\'s length and more', () => {
    const waterline = (x: number, z: number, out: readonly [number, number]): number => {
      let off = 0;
      while (off < WORLD.chunk && landHeight(x + out[0] * off, z + out[1] * off) > WORLD.seaLevel) off += 0.5;
      return off;
    };
    const by = new Map<string, number[]>();
    for (const { region, x, z, out, along } of SHORES) {
      const list = by.get(region) ?? [];
      for (let t = -28; t <= 28; t += 14) list.push(waterline(x + along[0] * t, z + along[1] * t, out));
      by.set(region, list);
    }
    for (const [region, list] of by) {
      const sorted = [...list].sort((a, b) => a - b);
      expect(sorted[Math.floor(sorted.length * 0.9)]! - sorted[Math.floor(sorted.length * 0.1)]!, region).toBeGreaterThan(region === 'slumber_stairs' ? 5 : 10);
      expect(sorted[0], region).toBeGreaterThan(1.5); // (and never at the border itself)
    }
  });

  it('comes down as a cliff here and lies down as a beach there, by its realm', () => {
    const share = new Map<string, { cliff: number; beach: number; n: number }>();
    for (const { region, x, z, out, along } of SHORES) {
      const s = share.get(region) ?? { cliff: 0, beach: 0, n: 0 };
      for (let t = -28; t <= 28; t += 8) {
        let [face, sand] = [false, false];
        for (let off = 0.5; off < WORLD.chunk; off += 0.5) {
          const at = strandAt(x + out[0] * off + along[0] * t, z + out[1] * off + along[1] * t);
          face ||= !!at?.face;
          sand ||= !!at && !at.face && !at.foot && at.beach > 0.5 && at.y > WORLD.seaLevel;
        }
        s.n++;
        if (face) s.cliff++;
        else if (sand) s.beach++;
      }
      share.set(region, s);
    }
    const of = (id: string, k: 'cliff' | 'beach'): number => share.get(id)![k] / share.get(id)!.n;
    for (const id of ['hub', 'arkham', 'innsmouth', 'providence', 'dreamlands', 'black_wood']) expect(of(id, 'beach'), id).toBeGreaterThan(0.2);
    for (const id of ['hub', 'vermont', 'dunwich', 'mountains', 'rlyeh', 'pale_lattice', 'beyond']) expect(of(id, 'cliff'), id).toBeGreaterThan(0.25);
    expect(of('mountains', 'cliff')).toBeGreaterThan(of('innsmouth', 'cliff') + 0.3);
  });

  it('has a cliff fall into the sea: what goes over its brink comes to the water, not to a ledge or a strand', () => {
    let faces = 0;
    for (const { region, x, z, out, along } of SHORES) {
      for (let t = -28; t <= 28; t += 7) {
        const down = (off: number) => strandAt(x + out[0] * off + along[0] * t, z + out[1] * off + along[1] * t);
        let off = 0.5;
        while (off < WORLD.chunk && !down(off)?.face) off += 0.25;
        if (off >= WORLD.chunk) continue;
        faces++;
        while (off < WORLD.chunk && down(off)?.face) off += 0.25;
        const foot = down(Math.min(off, WORLD.chunk - 0.5));
        // (a tongue of the land may stand beyond a gully in the face: past it, the sea)
        if (foot && foot.foot) expect(foot.y, `${region} ${x},${z} ${t}`).toBeLessThan(WORLD.seaLevel - 0.5);
      }
    }
    expect(faces).toBeGreaterThan(200);
  });

  it('has no sea stack that is a post: each is of several blocks', () => {
    const seen = new Set<string>();
    const posts: string[] = [];
    let stacks = 0;
    for (const { x, z, out, along } of SHORES) {
      for (let t = -32; t <= 32; t += 8) for (let off = 4; off < WORLD.chunk; off += 8) {
        const [i, j] = [Math.floor((x + out[0] * off + along[0] * t) / COAST.apart), Math.floor((z + out[1] * off + along[1] * t) / COAST.apart)];
        const s = seen.has(`${i},${j}`) ? null : stackOf(i, j);
        seen.add(`${i},${j}`);
        if (!s) continue;
        let [area, top] = [0, 0];
        for (let dx = -s.r - 2; dx <= s.r + 2; dx += 0.25) for (let dz = -s.r - 2; dz <= s.r + 2; dz += 0.25) {
          const y = landHeight(s.x + dx, s.z + dz) - WORLD.seaLevel;
          if (y > 0) [area, top] = [area + 0.0625, Math.max(top, y)];
        }
        if (area === 0) continue; // (one that does not reach the air)
        stacks++;
        if (area < 6) posts.push(`${s.x.toFixed(1)}, ${s.z.toFixed(1)}: ${area.toFixed(1)} m2, ${top.toFixed(1)} m high`);
      }
    }
    expect(stacks).toBeGreaterThan(150);
    expect(posts).toEqual([]);
  });

  it('leaves no ground a foot can stand on cut off from the land, but for the head of a block or two', () => {
    const step = 1;
    const dry = (x: number, z: number): boolean => {
      if (regionAt(x, z)) return true;
      const s = strandAt(x, z);
      return !!s && !s.face && !s.foot && s.y > WORLD.seaLevel + COAST.dry;
    };
    const stray: string[] = [];
    const sides = SHORES.filter((_, i) => i % 9 === 0); // (a ninth of the coast: the shape is one rule for all of it)
    for (const { region, x, z, out, along } of sides) {
      const [deep, wide] = [Math.floor((WORLD.chunk - 1) / step), Math.floor(WORLD.chunk / step)];
      const at = (i: number, j: number): [number, number] => [x + out[0] * i * step + along[0] * (j - wide / 2) * step, z + out[1] * i * step + along[1] * (j - wide / 2) * step];
      const [seen, todo] = [new Set<number>(), [] as number[]];
      const grid = Array.from({ length: (deep + 1) * (wide + 1) }, (_, k) => dry(...at(Math.floor(k / (wide + 1)), k % (wide + 1))));
      for (let j = 0; j <= wide; j++) if (grid[j]) (seen.add(j), todo.push(j));
      for (let i = 0; i <= deep; i++) for (const j of [0, wide]) { // (what comes in at a side of the strip looked at may be reached from beyond it)
        const k = i * (wide + 1) + j;
        if (grid[k] && !seen.has(k)) (seen.add(k), todo.push(k));
      }
      while (todo.length) {
        const k = todo.pop()!;
        const [i, j] = [Math.floor(k / (wide + 1)), k % (wide + 1)];
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const [ni, nj] = [i + di!, j + dj!];
          if (ni < 0 || nj < 0 || ni > deep || nj > wide) continue;
          const n = ni * (wide + 1) + nj;
          if (grid[n] && !seen.has(n)) (seen.add(n), todo.push(n));
        }
      }
      const left = grid.reduce((n, g, k) => n + (g && !seen.has(k) ? 1 : 0), 0);
      if (left > 6) stray.push(`${region} ${x},${z}: ${left}`);
    }
    expect(stray).toEqual([]);
  });
});
