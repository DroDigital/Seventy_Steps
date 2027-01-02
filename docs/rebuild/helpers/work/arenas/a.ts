import { worldLayout } from '/home/user/Seventy_Steps/src/world/placements';
import { REGIONS } from '/home/user/Seventy_Steps/src/data/regions';
import { regionRect } from '/home/user/Seventy_Steps/src/world/worldMap';
import { ARENA_HOUSES } from '/home/user/Seventy_Steps/src/data/arenaHousesAll';
const w: any = worldLayout();
const r1 = (x: number) => Math.round(x * 10) / 10;
const out: string[] = [];
const first = w.arenas[0];
console.error(Object.keys(first), Object.keys(first.house ?? {}));
for (const a of w.arenas) {
  const h = a.house;
  if (!h) { out.push('no house ' + JSON.stringify(a.bosses)); continue; }
  const f = h.front; // from the centre to the gate
  const g = h.gate;
  // local frame seen by one who walks IN at the gate: v inward (toward the centre), u to the right of the walker
  const inX = -f.x, inZ = -f.z;
  const rightX = -inZ, rightZ = inX; // x east z south: heading north (0,-1) right is east (1,0): right = (-inZ, inX) => (1, 0) ok
  const loc = (p: any) => [ (p.x - g.x) * rightX + (p.z - g.z) * rightZ, (p.x - g.x) * inX + (p.z - g.z) * inZ ];
  const reg = REGIONS.find((r: any) => r.id === a.region)!;
  const rr = regionRect(reg as any) as any;
  const c = loc(a);
  // outline by marching the gap function
  const gap = (u: number, v: number) => { const x = g.x + rightX * u + inX * v, z = g.z + rightZ * u + inZ * v; return h.gap({ x, z }); };
  let [u0, u1, v0, v1] = [1e9, -1e9, 1e9, -1e9];
  for (let v = -20; v <= 160; v++) for (let u = -110; u <= 110; u++) if (gap(u, v) < 0) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const edges = { front: 0, back: 0, left: 0, right: 0 } as any;
  const cor = [[rr.x0, rr.z0], [rr.x1, rr.z0], [rr.x0, rr.z1], [rr.x1, rr.z1]].map(([x, z]) => loc({ x, z }));
  const [mu0, mu1, mv0, mv1] = [Math.min(...cor.map((k) => k[0])), Math.max(...cor.map((k) => k[0])), Math.min(...cor.map((k) => k[1])), Math.max(...cor.map((k) => k[1]))];
  const facing = Math.abs(inX) > Math.abs(inZ) ? (inX > 0 ? 'east' : 'west') : (inZ > 0 ? 'south' : 'north');
  out.push(`\n## ${a.bosses?.join(' + ') ?? a.boss} — ${a.region}`);
  out.push(`One walks in heading ${facing}. Ring r ${a.radius}; its middle ${r1(c[1])} m in from the gate, ${r1(c[0])} m to the right. Court (inside the wall): u ${u0}..${u1}, v ${v0}..${v1}. Gate opening ${JSON.stringify(h.piece?.gate ?? (ARENA_HOUSES as any)[a.bosses?.[0] ?? a.boss]?.gate ?? {})}; wall height ${JSON.stringify((ARENA_HOUSES as any)[a.bosses?.[0] ?? a.boss]?.height ?? '?')}.`);
  out.push(`Land's edge (region border): ${r1(-mv0)} m before the gate, ${r1(mv1 - v1)} m behind the court, ${r1(u0 - mu0)} m left of it, ${r1(mu1 - u1)} m right of it.`);
  const near: string[] = [];
  const add = (name: string, rect: any) => {
    const k = [[rect.x0, rect.z0], [rect.x1, rect.z0], [rect.x0, rect.z1], [rect.x1, rect.z1]].map(([x, z]) => loc({ x, z }));
    const [a0, a1, b0, b1] = [Math.min(...k.map((q) => q[0])), Math.max(...k.map((q) => q[0])), Math.min(...k.map((q) => q[1])), Math.max(...k.map((q) => q[1]))];
    const du = Math.max(u0 - a1, a0 - u1, 0), dv = Math.max(v0 - b1, b0 - v1, 0);
    if (Math.hypot(du, dv) < 170) near.push(`${name} u ${Math.round(a0)}..${Math.round(a1)} v ${Math.round(b0)}..${Math.round(b1)}`);
  };
  for (const d of w.dungeons) if (d.layout.region === a.region) add('dungeon ' + d.layout.def.id, d.layout.rect);
  for (const s of w.signs ?? []) if (s.region === a.region || true) { const q = loc(s); if (Math.hypot(q[0] - c[0], q[1] - c[1]) < 220 && s.x > rr.x0 && s.x < rr.x1 && s.z > rr.z0 && s.z < rr.z1) near.push(`sign ${s.id ?? s.name} (${Math.round(q[0])}, ${Math.round(q[1])})`); }
  for (const s of w.gates ?? []) { const q = loc(s); if (Math.hypot(q[0] - c[0], q[1] - c[1]) < 220 && s.x > rr.x0 && s.x < rr.x1 && s.z > rr.z0 && s.z < rr.z1) near.push(`portal ${s.id ?? s.name} (${Math.round(q[0])}, ${Math.round(q[1])})`); }
  for (const b of w.arenas) if (b !== a && b.region === a.region && b.house) add('arena ' + (b.bosses?.join('+') ?? b.boss), b.house.rect);
  out.push('Near: ' + (near.join('; ') || 'nothing within 170 m') + '.');
  // picture: 4 m a character
  const rows: string[] = [];
  for (let v = Math.ceil(v1 / 4) * 4 + 4; v >= -12; v -= 4) {
    let s = '';
    for (let u = Math.floor(u0 / 4) * 4 - 4; u <= u1 + 4; u += 2) {
      const d = Math.hypot(u - c[0], v - c[1]);
      const inside = gap(u, v) < 0;
      s += Math.abs(u) <= 2 && Math.abs(v) <= 2 ? 'G' : Math.abs(d - a.radius) < 1.6 ? 'o' : d < 1.5 ? 'B' : inside ? '.' : ' ';
    }
    rows.push('    ' + s.replace(/\s+$/, ''));
  }
  out.push('```', ...rows, '```');
}
console.log(out.join('\n'));
