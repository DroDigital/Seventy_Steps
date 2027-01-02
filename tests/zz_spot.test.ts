import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { worldLayout } from '../src/world/placements';
import { createWorldGame } from '../src/systems/game';
import { DIRS } from '../src/world/worldMap';
import { raycast } from '../src/world/colliders';
import { chunkContent } from '../src/world/chunks';
it('probe', () => {
  const g = createWorldGame();
  const out: string[] = [];
  const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'red_hook_vaults')!;
  for (const door of d.layout.doors) {
    if (door.b) continue;
    const n = DIRS[door.side];
    const at = { x: door.x + n.x * 1.5, z: door.z + n.z * 1.5 };
    out.push(JSON.stringify({ x: door.x, z: door.z, side: door.side, level: door.level, n }));
    for (let cx = -1; cx <= 1; cx++) for (let cz = -1; cz <= 1; cz++) {
      const c = chunkContent(Math.floor(at.x / 64) + cx, Math.floor(at.z / 64) + cz);
      for (const p of c.props) if (Math.hypot(p.x - at.x, p.z - at.z) < 7) out.push(JSON.stringify(p));
    }
  }
  void raycast; void g;
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/st/door.txt', out.join('\n'));
}, 120000);
