/**
 * node tools/sim_bench.mjs
 *
 * Replay the same movement and combat inputs in each of the renderer benchmark's
 * locations. Measure only the simulation thread. Sample the state between timed
 * blocks so a performance change can be checked against the previous build.
 */
import { createHash } from 'node:crypto';
import { createServer } from 'vite';

const clock = () => {
  const { user, system } = process.threadCpuUsage();
  return (user + system) / 1000;
};

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { createWorldGame, stepGame } = await vite.ssrLoadModule('/src/systems/game.ts');
  const { emptyInput } = await vite.ssrLoadModule('/src/core/input.ts');
  const { travel } = await vite.ssrLoadModule('/src/systems/checkpoints.ts');
  const { SPOTS } = await vite.ssrLoadModule('/src/ui/bench.ts');
  const inputs = Array.from({ length: 1500 }, (_, i) => {
    const f = emptyInput();
    if (i > 100 && i < 1200) {
      f.moveY = 0.83;
      f.moveX = Math.sin(i / 90) * 0.45;
      f.lookX = 0.007;
    }
    f.pressed.light = i % 125 === 50;
    f.pressed.dodge = i % 210 === 130;
    f.held.dodge = i % 210 >= 130 && i % 210 < 137;
    f.released.dodge = i % 210 === 137;
    return f;
  });
  const g = createWorldGame();
  const components = ['transform', 'health', 'actor', 'mover', 'brain', 'fight'];
  let total = 0;
  console.log('Location, simulation CPU ms, sampled state SHA-256');
  for (const { sign } of SPOTS) {
    g.overworld.discovered.add(sign);
    if (!travel(g, sign)) throw new Error(`Could not travel to ${sign}`);
    const hash = createHash('sha256');
    let elapsed = 0;
    for (let i = 0; i < inputs.length; i += 30) {
      const start = clock();
      for (let j = i; j < i + 30; j++) stepGame(g, inputs[j]);
      elapsed += clock() - start;
      hash.update(JSON.stringify([g.frame, g.camera, g.player, ...components.map((k) => [...g.ecs.c[k]])]));
    }
    console.log(sign, Math.round(elapsed), hash.digest('hex'));
    total += elapsed;
  }
  console.log(`${(total / (SPOTS.length * inputs.length)).toFixed(3)} ms CPU per simulation step`);
} finally {
  await vite.close();
}
