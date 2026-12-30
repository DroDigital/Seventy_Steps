import { createWorldGame, stepGame } from '/home/user/Seventy_Steps/src/systems/game';
import { emptyInput } from '/home/user/Seventy_Steps/src/core/input';
import { gatePlace, teleport } from '/home/user/Seventy_Steps/src/systems/checkpoints';
import { yawOfDir, realmAt } from '/home/user/Seventy_Steps/src/world/worldMap';
import { worldLayout } from '/home/user/Seventy_Steps/src/world/placements';
import { aboutGate } from '/home/user/Seventy_Steps/src/systems/gateWalk';
const g = createWorldGame();
for (const s of worldLayout().gates) g.overworld!.told.add(`deep:${realmAt(s.x, s.z)?.id}`);
const gate = gatePlace('dream_deeper')!;
const yaw = yawOfDir(gate.face);
console.log(gate);
let off = 0;
for (const q of worldLayout().gates) { const d = Math.abs(g.world.ground(q.x, q.z) - q.y); if (d > 0.001) console.log('ground', q.id, d); off = Math.max(off, d); }
console.log('most off', off);
for (const [side, far] of [[1, 5.6], [-1, 5.6], [1, 3]] as const) {
  teleport(g, { x: gate.x + Math.sin(yaw) * far * side, z: gate.z + Math.cos(yaw) * far * side, yaw: yaw + (side > 0 ? Math.PI : 0) });
  g.camera.yaw = g.camera.prevYaw = yaw + (side > 0 ? Math.PI : 0);
  for (let k = 0; k < 400; k++) {
    const f = emptyInput(); f.moveY = 1; stepGame(g, f);
    const p = g.ecs.c.transform.get(g.player.id)!.pos;
    if (k % 40 === 0 || g.player.gatePass) console.log(side, k, aboutGate(gate, p), p.y.toFixed(2), !!g.player.gatePass);
    if (g.player.gatePass) break;
  }
}
