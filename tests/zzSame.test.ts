import { expect, it } from 'vitest';
const BEFORE = '/tmp/claude-0/s/191717298338/scratchpad/before';
const HERE = process.cwd();
async function play(root: string): Promise<{ log: string[]; ms: number; fine: string[] }> {
  const fine: string[] = [];
  const at = (p: string) => import(/* @vite-ignore */ `${root}/src/${p}`);
  const { createWorldGame, stepGame } = await at('systems/game.ts');
  const { emptyInput } = await at('core/input.ts');
  const { teleport } = await at('systems/checkpoints.ts');
  const { worldLayout } = await at('world/placements.ts');
  const w = worldLayout();
  const places: { x: number; z: number; yaw: number }[] = [];
  for (const d of w.dungeons) d.layout.rooms.forEach((r: any, i: number) => { if (i % 4 === 0 || r.def.boss) places.push({ x: r.x, z: r.z, yaw: i }); });
  w.spawns.filter((_: any, i: number) => i % 25 === 0).forEach((s: any) => places.push({ x: s.at.x + 4, z: s.at.z + 4, yaw: 1 }));
  w.signs.filter((_: any, i: number) => i % 4 === 0).forEach((s: any) => places.push({ x: s.rest.x, z: s.rest.z, yaw: 2 }));
  const log: string[] = [];
  const g = createWorldGame({ seed: 7 });
  const t = performance.now();
  const kinds = (e: number): string => Object.entries(g.ecs.c).filter(([, m]: any) => m.has?.(e)).map(([k, m]: any) => `${k}=${JSON.stringify(m.get(e))?.slice(0, 300)}`).join('\n  ');
  for (const p of places.slice(0, process.env.AT ? +process.env.AT + 1 : undefined)) {
    const h = g.ecs.c.health.get(g.player.id)!;
    h.hp = h.max;
    teleport(g, { x: p.x, z: p.z, yaw: p.yaw });
    for (let i = 0; i < 100; i++) {
      const input: any = { ...emptyInput(), moveY: i % 50 < 35 ? 1 : 0, moveX: i % 70 < 20 ? 0.6 : 0, lookX: i % 90 < 10 ? 0.06 : 0, lookY: i % 40 < 4 ? 0.03 : 0 };
      if (i % 30 === 12) for (const k of Object.keys(input)) if (/^light|attack/i.test(k) && typeof input[k] === 'boolean') input[k] = true;
      stepGame(g, input);
      if (+(process.env.AT ?? -1) === log.length) for (const [e, tr] of g.ecs.c.transform) { const b = g.ecs.c.brain.get(e); if (b || e === g.player.id) fine.push(`${i} ${e} ${g.ecs.c.creature?.get(e) ?? b?.def?.id} ${tr.pos.x},${tr.pos.y},${tr.pos.z},${tr.yaw} ${b ? JSON.stringify({ s: b.state, l: b.last, r: b.roamTo, rf: b.roamFor, t: b.target, aw: b.aware }) : ''} ${JSON.stringify(g.ecs.c.mover.get(e))}`); }
    }
    const all = [...g.ecs.c.transform].map(([e, tr]: any) => `${e}:${tr.pos.x},${tr.pos.y},${tr.pos.z},${tr.yaw}`).join(';');
    const hp = [...g.ecs.c.health].map(([e, v]: any) => `${e}:${v.hp}`).join(';');
    log.push(`${p.x},${p.z} ${all} ${hp} ${JSON.stringify(g.camera.pos)} ${g.mind.sanity}`);
  }
  if (process.env.WHO) console.log('WHO', kinds(+process.env.WHO), places[+process.env.AT!]);
  return { log, ms: performance.now() - t, fine };
}
it('plays alike', async () => {
  const [a, b] = [await play(BEFORE), await play(HERE)];
  const bad = a.log.findIndex((l, i) => l !== b.log[i]);
  console.log('PLACES', a.log.length, 'first other', bad, 'ms', a.ms, b.ms, 'chars', a.log.join('').length);
  if (bad >= 0) { const [p, q] = [a.log[bad]!.split(';'), b.log[bad]!.split(';')]; console.log(p.map((x, i) => (x === q[i] ? '' : `${x} | ${q[i]}`)).filter(Boolean).slice(0, 8).join('\n')); }
  const f = a.fine.findIndex((l, i) => l.replace(/"y":[^,}]*,?/g, '') !== b.fine[i]!.replace(/"y":[^,}]*,?/g, '')); if (f >= 0) console.log('FINE', a.fine.slice(f, f + 2).join('\n'), '\n---\n', b.fine.slice(f, f + 2).join('\n'));
  expect(bad).toBe(-1);
}, 3000000);
