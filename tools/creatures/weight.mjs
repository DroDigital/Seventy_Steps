#!/usr/bin/env node
/**
 * How heavy a model's blows look (the author's order of 2026-12-19: a great body must move with its weight; docs/BOSS_WEIGHT.md).
 * Each blow of each model, as the game plays it (its clip retimed to its move's frames through its `hit0`/`hit1` markers,
 * render/models/modelPlayer.ts `clipFrame`; posed by render/models/modelPose.ts, nothing that swings; the creature spawned as the game
 * spawns it, its body's height H), is measured by dynamic similarity: a body k times larger moves naturally at √k the speed and
 * takes √k the time (the Froude scaling a film of a miniature is slowed by). Two figures a blow:
 *   - its delivery speed: the median bone's fastest speed from 20 frames before the blow lands to its end, as v / √(gH) (the body's
 *     mass, not a whip's tip, which may outrun anything);
 *   - its windup: the seconds to its hit window, as t / √(H / 1.8) (a man's time for a body of a man's height); a link that follows
 *     another (its windup the link before's) is not judged by it.
 * Bodies up to 2.4 m set the measure (their blows' quartiles); a body of 3 m or more whose blow is faster than the human upper quartile,
 * or whose windup is shorter than the human lower quartile, is named as too quick for its size. Writes nothing; prints a table.
 *
 *   node tools/creatures/weight.mjs [--md]          every model (--md: the table as markdown)
 */
import { createServer } from 'vite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const G = 9.81;
const MAN = 1.8; // metres: the investigator's height (data/tuning.ts PLAYER)
const LEAD = 20; // frames before the blow lands that its delivery is measured from
const HUMAN = 2.4; // metres: the bodies that set the measure are no taller
const GREAT = 3; // metres: the bodies judged against it are no shorter

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const models = join(root, 'public', 'creatures', 'models');
const md = process.argv.includes('--md');
const quart = (xs, q) => {
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * q;
  return s[Math.floor(i)] + (s[Math.ceil(i)] - s[Math.floor(i)]) * (i - Math.floor(i));
};

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', define: { __DEMO__: 'false' } });
try {
  const { parseModel } = await server.ssrLoadModule('/src/render/models/modelFormat.ts');
  const { boneMatrices, createPose, createScratch, pointOn, sampleClip } = await server.ssrLoadModule('/src/render/models/modelPose.ts');
  const { assetOwner } = await server.ssrLoadModule('/src/data/modelAssets.ts');
  const { ENTITIES } = await server.ssrLoadModule('/src/data/registry.ts');
  const { OWN_ASSET } = await server.ssrLoadModule('/src/data/modelAssets.ts');
  const { clipFrame } = await server.ssrLoadModule('/src/render/models/modelPlayer.ts');
  const { createGame } = await server.ssrLoadModule('/src/systems/game.ts');
  const { spawnCreature } = await server.ssrLoadModule('/src/systems/creatures.ts');
  const followers = new Set(); // the links a chain follows on to (a move's `then` or `follow`)
  const rows = [];
  for (const id of readdirSync(models).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4)).sort()) {
    const bytes = readFileSync(join(models, `${id}.s7m`));
    const model = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const boss = !!ENTITIES.find((e) => e.id === assetOwner(id))?.bossScript;
    const g = createGame();
    const form = OWN_ASSET.exec(id)?.[2];
    const e = spawnCreature(g, assetOwner(id), { x: 40, z: 40, yaw: 0 }, form === 'eldritch' || form === 'boss' ? form : undefined);
    if (e === undefined) continue;
    const moves = g.ecs.c.actor.get(e)?.moves ?? {};
    for (const m of Object.values(moves)) for (const k of [m.then, m.follow].flat()) if (typeof k === 'string') followers.add(k);
    const height = g.ecs.c.body.get(e).height;
    const k = height / model.height; // (the picture drawn at its body's height)
    const n = model.bones.length;
    const [pose, scratch, mats] = [createPose(n), createScratch(n), new Float32Array(n * 12)];
    const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
    const p = { x: 0, y: 0, z: 0 };
    const headsAt = (clip, frame) => {
      sampleClip(clip, Math.max(0, Math.min(clip.frames, frame)), pose);
      boneMatrices(model, pose, place, scratch, mats, 0);
      const out = new Float64Array(n * 3);
      for (let b = 0; b < n; b++) {
        pointOn(mats, 0, b, model.bones[b].at, p);
        out.set([p.x * k, p.y * k, p.z * k], b * 3);
      }
      return out;
    };
    for (const clip of model.clips.values()) {
      const move = moves[clip.name];
      const window = move?.hit?.window;
      if (!window || clip.markers.hit0 === undefined) continue;
      const at = (f) => headsAt(clip, clipFrame(clip, Math.max(0, Math.min(move.frames, f)), move.frames, window)); // a game frame's pose
      const fastest = new Float64Array(n);
      let [before, now] = [at(window[0] - LEAD - 1), at(window[0] - LEAD)];
      for (let f = window[0] - LEAD; f <= window[1]; f++) {
        const after = at(f + 1);
        for (let b = 0; b < n; b++) {
          const v = Math.hypot(after[b * 3] - before[b * 3], after[b * 3 + 1] - before[b * 3 + 1], after[b * 3 + 2] - before[b * 3 + 2]) * 30; // (two frames at 60 Hz)
          if (v > fastest[b]) fastest[b] = v;
        }
        [before, now] = [now, after];
      }
      const v = quart(fastest, 0.5);
      rows.push({ id, boss, h: height, clip: clip.name, v, fr: v / Math.sqrt(G * height), wind: window[0] / 60, windN: window[0] / 60 / Math.sqrt(height / MAN) });
    }
  }
  for (const r of rows) r.link = followers.has(r.clip);
  const men = rows.filter((r) => r.h <= HUMAN);
  const [frTop, windLow] = [quart(men.map((r) => r.fr), 0.75), quart(men.filter((r) => !r.link).map((r) => r.windN), 0.25)];
  const great = rows.filter((r) => r.h >= GREAT);
  const flag = (r) => [r.fr > frTop ? `fast ×${(r.fr / frTop).toFixed(2)}` : '', !r.link && r.windN < windLow ? `short ×${(r.windN / windLow).toFixed(2)}` : ''].filter(Boolean).join(', ');
  console.log(`measure from ${men.length} blows of bodies up to ${HUMAN} m: delivery v/√(gH) upper quartile ${frTop.toFixed(3)}, windup t/√(H/${MAN}) lower quartile ${windLow.toFixed(3)} s`);
  if (md) console.log('| Body | H (m) | Blow | Delivery (m/s) | v/√(gH) | Windup (s) | Windup for a man (s) | Too quick |\n|---|---|---|---|---|---|---|---|');
  for (const r of great) {
    const cells = [r.id + (r.boss ? '' : ' (not a boss)'), r.h.toFixed(1), r.clip + (r.link ? ' (a link)' : ''), r.v.toFixed(1), r.fr.toFixed(3), r.wind.toFixed(2), r.windN.toFixed(2), flag(r)];
    console.log(md ? `| ${cells.join(' | ')} |` : cells.join('\t'));
  }
  const flagged = great.filter(flag);
  console.log(`${flagged.length} of ${great.length} blows of bodies of ${GREAT} m or more are quicker than a man's for their size, in ${new Set(flagged.map((r) => r.id)).size} bodies`);
} finally {
  await server.close();
}
