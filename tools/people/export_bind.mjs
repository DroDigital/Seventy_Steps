/** Measure the actual unposed figures. The root's scale must never be baked into the mesh. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { Vector3 } from 'three';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { buildFigure } = await server.ssrLoadModule('/src/render/figures.ts');
  const { ACTS } = await server.ssrLoadModule('/src/data/npcActs.ts');
  const { NPCS } = await server.ssrLoadModule('/src/data/npcs.ts');
  const result = {};
  for (const id of ['investigator', ...NPCS.filter((n) => !n.creature).map((n) => n.id)]) {
    const f = buildFigure(id === 'investigator' ? 'player' : 'npc:' + id);
    const { names, bones, inverseBind, mesh, blends } = f.skin;
    const joints = bones.map((joint, i) => ({
      name: names[i],
      parent: bones.indexOf(joint.parent),
      at: new Vector3().setFromMatrixPosition(inverseBind[i].clone().invert()).toArray(),
    }));
    const g = mesh.geometry;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const foot = mesh.geometry.attributes.position;
    const soles = Array.from(f.skin.own, (b, i) => (names[b].startsWith('foot') ? foot.getY(i) : Infinity));
    const triangles = (g.index ?? g.attributes.position).count / 3;
    result[id] = {
      joints,
      scale: f.root.scale.toArray(),
      bottom: min.y,
      sole: Math.min(...soles),
      top: max.y,
      swing: blends.find((b) => b.swing).swing.chest,
      steps: blends.find((b) => b.made).made.length,
      act: ACTS[id]?.kind,
      triangles,
    };
    console.log(id, ((max.y - min.y) * f.root.scale.y).toFixed(4), 'm', triangles, 'triangles');
  }
  const dir = fileURLToPath(new URL('./build/', import.meta.url));
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + 'bind.json', JSON.stringify(result, null, 2) + '\n');
} finally {
  await server.close();
}
