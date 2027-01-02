import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { worldLayout } from '../src/world/placements.ts';
import { regionPlan } from '../src/world/regionPlan.ts';
import { REGIONS } from '../src/data/regions.ts';
import { STANDS } from '../src/data/stands.ts';
test('spots', () => {
  worldLayout();
  const all = Array.isArray(REGIONS) ? REGIONS : Object.values(REGIONS);
  const out: string[] = [];
  for (const [id, def] of Object.entries(STANDS)) {
    const region = (all as { id: string }[]).find((r) => r.id === def.realm)!;
    const plan = regionPlan(region as never);
    const props = [...plan.props.values()].flat();
    const mine = props.filter((p) => p.form === id);
    const ranked: { s: string; score: number }[] = [];
    for (const p of mine) {
      const tall = p.h;
      const far = 1.6 + tall * 1.5;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2, [ex, ez] = [p.x + Math.sin(a) * far, p.z + Math.cos(a) * far];
        let blocked = 0;
        for (const q of props) {
          if (q === p) continue;
          const d = Math.hypot(q.x - ex, q.z - ez);
          if (d > far + 2) continue;
          const t = Math.max(0, Math.min(1, ((q.x - ex) * (p.x - ex) + (q.z - ez) * (p.z - ez)) / (far * far)));
          const off = Math.hypot(ex + (p.x - ex) * t - q.x, ez + (p.z - ez) * t - q.z);
          if (off < 1.3) blocked += 1;
        }
        const road = Math.min(...plan.roads.flatMap((r) => r.pts.map((q) => Math.hypot(q.x - p.x, q.z - p.z))));
        const near = mine.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 14).length;
        ranked.push({ s: `free:${ex.toFixed(1)},${ez.toFixed(1)},${Math.min(1.7, 0.55 + tall * 0.55).toFixed(2)}:${(((a * 180) / Math.PI + 180) % 360).toFixed(0)}:${tall > 3 ? -12 : 9}:60`, score: -blocked * 50 - Math.abs(road - 12) + near });
      }
    }
    ranked.sort((a, b) => b.score - a.score);
    const first = ranked[0];
    const second = ranked.find((r) => r.s.split(',')[0] !== first?.s.split(',')[0] && Math.abs(Number(r.s.slice(5).split(',')[0]) - Number(first!.s.slice(5).split(',')[0])) > 20);
    out.push([id, def.realm, mine.length, first?.s, second?.s].join(' '));
  }
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/stand_spots.txt', out.join('\n'));
}, 100000);
