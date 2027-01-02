#!/usr/bin/env node
/**
 * Bakes a creature model's hurt shape (the author's order of 2026-12-07: a blow meets a foe only where its body is): from
 * public/creatures/models/<id>.s7m, each part's capsules as every clip poses them, in the body's own frame, into
 * src/data/hurt/shapes/<id>.ts, which the simulation imports (src/data/hurt/shape.ts says what is stored, data/hurt/pack.ts how it is
 * packed as text; systems/hurtParts.ts reads it). Posed by the game's own code (render/models/modelPose.ts), loaded with Vite's TypeScript loader, with nothing that
 * swings: what the clip keys, not what a spring adds. A capsule's keys are kept only where a straight line between two of them
 * would leave the true pose by more than TOL at any half frame of the clip (the stored, rounded numbers are what is measured), so the
 * shape is within TOL of the model at every half frame (TOL: 2 cm for a body up to two metres, in proportion for a taller one). Every
 * capsule of every part is kept (one that ends on a child bone's joint posed by that child at that end, so a limb drawn out stays whole), in the model's own order (no finger was found to lie wholly in its hand's). A clip the simulation cannot place a body in (data/hurt/policy.ts) is
 * left out or kept as one pose, where the body mostly is through the loop. A model whose body is not solid keeps the capsule: only its hash is written.
 * A part a morph puts away (the meta's `hides`: Wilbur Whateley's feelers, stowed under his buttoned coat) is baked, wherever its morph
 * hides it, as a ball drawn into the middle of the part named to hold it, so nothing strikes where nothing is drawn; and so is what stands
 * past the sill of an opening its body carries (the meta's `beyond`: render/models/modelBeyond.ts), where no blade comes. A clip for a later
 * phase of a fight (`idle@1`, src/data/modelStages.ts) is baked as its own name, and read as its phase's by the simulation.
 * A great adversary's capsules are first held against its skin (body_fit.mjs; 2027-01-02, docs/BOSS_SOLID.md): one that stands out into the air where the investigator could meet it is
 * drawn in, and skin that has none is filled. What came of it is written down with the shape (`body`), and the game poses it so too.
 *
 *   node tools/creatures/hurt_bake.mjs <id> [more ids]     one model, or several
 *   node tools/creatures/hurt_bake.mjs --all               every .s7m
 *   node tools/creatures/hurt_bake.mjs --check             writes nothing: says which bakes are stale, and exits 1 if any is
 */
import { createServer } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fitBody } from './body_fit.mjs';
import { trailPoses } from './trail_poses.mjs';

const Q0 = 0.005; // metres a step for a body up to two metres; as much more as a taller one is taller (its bound is too)
const SUB = 2; // poses read a frame: a fast limb turns far enough in one frame to leave the straight line between two whole ones
const TOL = 0.02; // metres a stored capsule's end may stand from the true pose at any whole frame, for a body up to two metres; as much more as a taller one is taller

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const models = join(root, 'public', 'creatures', 'models');
const outDir = join(root, 'src', 'data', 'hurt', 'shapes');
const args = process.argv.slice(2);
const all = readdirSync(models).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4)).sort();
const ids = args.includes('--all') || args.includes('--check') ? all : args.filter((a) => !a.startsWith('--'));
if (!ids.length) throw new Error('usage: hurt_bake.mjs <id> [more ids] | --all | --check');
const hashOf = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 16);

if (args.includes('--check')) {
  const stale = ids.filter((id) => {
    const path = join(outDir, `${id}.ts`);
    return !existsSync(path) || !readFileSync(path, 'utf8').includes(`"hash":"${hashOf(readFileSync(join(models, `${id}.s7m`)))}"`);
  });
  console.log(stale.length ? `stale: ${stale.join(' ')}` : `all ${ids.length} bakes are current`);
  process.exit(stale.length ? 1 : 0);
}

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', define: { __DEMO__: 'false' } });
try {
  const { parseModel } = await server.ssrLoadModule('/src/render/models/modelFormat.ts');
  const { tidied } = await server.ssrLoadModule('/src/render/models/skinStray.ts');
  const posing = await server.ssrLoadModule('/src/render/models/modelPose.ts');
  const { boneMatrices, createPose, createScratch, sampleClip } = posing;
  const { MODEL_PLAY } = await server.ssrLoadModule('/src/render/models/modelPlayer.ts');
  const { HURT_BAKE } = await server.ssrLoadModule('/src/data/hurt/shape.ts');
  const { PLAYER } = await server.ssrLoadModule('/src/data/tuning.ts');
  const { CAPSULE_PLANS, CAPSULE_MODELS, PICTURE_CLIPS, MEAN_CLIPS, LOOSE } = await server.ssrLoadModule('/src/data/hurt/policy.ts');
  const { packValues, unpackValues } = await server.ssrLoadModule('/src/data/hurt/pack.ts');
  const { clipBase, clipStage } = await server.ssrLoadModule('/src/data/modelStages.ts');
  const { bodyCapsules, layCapsules, swellOf } = await server.ssrLoadModule('/src/render/models/bodyCapsules.ts');
  const { morphOffsets } = await server.ssrLoadModule('/src/render/models/modelMorphs.ts');
  const { metSkin } = await server.ssrLoadModule('/src/render/models/formRibbons.ts');
  const { ownLimb } = await server.ssrLoadModule('/src/data/solidTuning.ts');
  const { livingChains, livingPlayer } = await server.ssrLoadModule('/src/render/models/modelLiving.ts');
  const great = await greatOnes(server);
  const { ZONES } = await server.ssrLoadModule('/src/data/bossTuning.ts');
  mkdirSync(outDir, { recursive: true });
  for (const id of ids) {
    const bytes = readFileSync(join(models, `${id}.s7m`));
    const model = tidied(parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))); // (its skin as the game has it once it is loaded)
    const keep = CAPSULE_MODELS[id] ?? CAPSULE_PLANS[model.plan];
    const run = model.meta.run ?? MODEL_PLAY.run; // as the picture goes from its walk to its run (modelPlayer.ts)
    const head = { id, v: HURT_BAKE, hash: hashOf(bytes), height: model.height, q: Q0 * Math.max(1, model.height / 2), sub: SUB, gait: [MODEL_PLAY.walk[0], (run[0] + run[1]) / 2], tol: Math.round(TOL * Math.max(1, model.height / 2) * 1000) / 1000 };
    const { hidden = [], shows = {} } = model.meta.unseen ?? {};
    const seldom = (part) => hidden.includes(part) && !shows.idle?.some(([name]) => name === part); // there only now and then, as a blow shows it
    const met = great.has(id) && !!model.meta.unseen; // (2027-01-02: struck as its capsule, for it is never seen whole, but met where it is drawn: systems/solidPose.ts)
    if (keep && !met) {
      write(id, { ...head, keep, reach: 0, inside: 0, parts: [], caps: [], borrows: {}, clips: {}, size: 0, data: '' });
      console.log(`${id}: keeps its capsule (${model.plan})`);
      continue;
    }
    const Q = head.q;
    const used = [...model.clips.values()].filter((clip) => !PICTURE_CLIPS.includes(clipBase(clip.name)));
    const own = bodyCapsules(model, { slim: {}, fit: [], limbs: [] });
    const lived = great.has(id) ? trailPoses({ model, own, player: () => livingPlayer(model, model.height, 0.3), chains: () => livingChains(model, 0.3), api: { ...posing, layCapsules } }) : [];
    const body = great.has(id) ? fitBody({
      model, own, clips: used, lived, skip: (part) => (LOOSE[id]?.parts.includes(part) ?? false) || seldom(part), limb: ownLimb, api: { ...posing, morphOffsets, layCapsules, swellOf, metSkin }, log: console.log,
    }) : undefined;
    const caps = bodyCapsules(model, body);
    const many = caps.part.length;
    const [pose, scratch, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
    const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
    const laid = new Float32Array(many * 7);
    /** Every capsule's two ends and its radius at a frame of a clip: seven numbers each. */
    const endsAt = (clip, frame) => {
      sampleClip(clip, frame, pose);
      boneMatrices(model, pose, place, scratch, mats, 0);
      layCapsules(caps, model, pose, mats, 1, laid, [{ clip: clip.name, frame }]);
      return Array.from(laid);
    };
    const tol = TOL * Math.max(1, model.height / 2);
    const meanOf = (clip) => MEAN_CLIPS.includes(clipBase(clip.name));
    const live = caps.part.map((_, i) => i);
    /** Whether every pose between frames `i` and `t` of the capsule at `o` lies within `tol` of the straight line from `a` to `b` (nothing
     * is made in it: a body of 200 bones and 9,000 frames is asked this a thousand million times). */
    const straight = (frames, o, i, t, a, b) => {
      for (let f = i + 1; f < t; f++) {
        const [k, x] = [(f - i) / (t - i), frames[f]];
        for (let end = 0; end < 6; end += 3) {
          const dx = (a[end] + (b[end] - a[end]) * k) * Q - x[o + end];
          const dy = (a[end + 1] + (b[end + 1] - a[end + 1]) * k) * Q - x[o + end + 1];
          const dz = (a[end + 2] + (b[end + 2] - a[end + 2]) * k) * Q - x[o + end + 2];
          if (Math.hypot(dx, dy, dz) > tol) return false;
        }
        if (a.length > 6 && Math.abs((a[6] + (b[6] - a[6]) * k) * Q - x[o + 6]) > tol / 2) return false;
      }
      return true;
    };
    /** The clips fitted with poses read `sub` times a frame; `off`, the furthest a stored end stands from the pose halfway between two
     * poses read (where a fast blade's end runs off the chord between two keys: the Old Man's cane, 2026-12-08). */
    const fit = (sub) => {
    const posed = new Map(used.map((clip) => [clip.name, Array.from({ length: meanOf(clip) ? clip.frames : clip.frames * sub + 1 }, (_, f) => endsAt(clip, meanOf(clip) ? f : f / sub))]));
    const out = [];
    const clips = {};
    let [reach, keys, worst, off] = [0, 0, 0, 0];
    for (const clip of used) {
      const mean = meanOf(clip);
      const frames = posed.get(clip.name);
      const n = frames.length;
      const between = []; // the poses halfway between two read, each made once for every capsule
      clips[clip.name] = mean ? [0, -1, -1, out.length] : [clip.frames, clip.markers.hit0?.[0] ?? -1, clip.markers.hit1?.[0] ?? -1, out.length];
      for (const ci of live) {
        const grows = frames.some((f) => Math.abs(f[ci * 7 + 6] - caps.radius[ci]) > Math.min(tol / 2, caps.radius[ci] * 0.1)); // (its bone swells or shrinks in this clip: its radius is kept with each key)
        const wide = grows ? 7 : 6;
        const at = (f) => frames[f].slice(ci * 7, ci * 7 + wide);
        const round = (v) => v.map((x) => Math.round(x / Q));
        let kept; // [frame, its rounded numbers]
        if (mean) kept = [[0, round(at(0).map((_, k) => frames.map((f) => f[ci * 7 + k]).sort((x, y) => x - y)[n >> 1]))]]; // where it mostly is: the middle value of each number over the loop, so a gesture made now and then does not pull it
        else {
          kept = [[0, round(at(0))]];
          let i = 0;
          while (i < n - 1) {
            let j = i + 1;
            for (let t = i + 2; t < n; t++) { // the furthest frame a straight line from the last key still holds to
              if (!straight(frames, ci * 7, i, t, kept[kept.length - 1][1], round(at(t)))) break;
              j = t;
            }
            kept.push([j, round(at(j))]);
            i = j;
          }
          for (let k = 1; k < kept.length; k++) for (let h = kept[k - 1][0]; h < kept[k][0]; h++) { // halfway between two poses read
            const [x, u] = [(between[h] ??= endsAt(clip, (h + 0.5) / sub)).slice(ci * 7, ci * 7 + 6), (h + 0.5 - kept[k - 1][0]) / (kept[k][0] - kept[k - 1][0])];
            const e = [0, 1, 2, 3, 4, 5].map((m) => (kept[k - 1][1][m] + (kept[k][1][m] - kept[k - 1][1][m]) * u) * Q - x[m]);
            off = Math.max(off, Math.hypot(e[0], e[1], e[2]), Math.hypot(e[3], e[4], e[5]));
          }
        }
        for (const f of frames) for (const o of [0, 3]) reach = Math.max(reach, Math.hypot(f[ci * 7 + o], f[ci * 7 + o + 1], f[ci * 7 + o + 2]) + f[ci * 7 + 6]);
        if (kept.some(([, v]) => v.some((x) => Math.abs(x) > 32767))) throw new Error(`${id} ${clip.name}: a capsule stands past what sixteen bits hold`);
        out.push(grows ? -kept.length : kept.length, ...kept.map(([f]) => f), ...kept.flatMap(([, v]) => v));
        keys += kept.length;
        if (!mean) worst = Math.max(worst, kept.length);
      }
    }
    return { posed, out, clips, reach, keys, worst, off };
    };
    let fitted = fit(SUB);
    if (fitted.off > tol * 1.5) [fitted, head.sub] = [fit(SUB * 2), SUB * 2]; // a body faster than half a frame holds: read twice as often
    const { posed, out, clips, reach, keys, worst } = fitted;
    // how far its own capsule keeps a blade from it: standing, from each of sixteen places round it where the investigator may stand
    // against it, across the ground to its nearest part that comes within two metres of the ground; the worst of them
    const stand = posed.get('idle').reduce((s, f) => s.map((x, k) => x + f[k] / posed.get('idle').length), new Array(many * 7).fill(0));
    let inside = 0;
    for (let d = 0; d < 16; d++) {
      const [px, pz] = [Math.sin((d / 16) * Math.PI * 2) * (model.radius + PLAYER.radius), Math.cos((d / 16) * Math.PI * 2) * (model.radius + PLAYER.radius)];
      let near = Infinity;
      for (let i = 0; i < many; i++) {
        const r = stand[i * 7 + 6];
        for (let t = 0; t <= 1; t += 0.05) {
          const [x, y, z] = [0, 1, 2].map((k) => stand[i * 7 + k] + (stand[i * 7 + 3 + k] - stand[i * 7 + k]) * t);
          if (y - r <= 2) near = Math.min(near, Math.hypot(x - px, z - pz) - r);
        }
      }
      inside = Math.max(inside, near);
    }
    const data = packValues(out);
    const acts = model.meta.stages ? [...model.clips.values()].filter((c) => clipBase(c.name) === 'phase' && c.markers.swap) : [];
    const swap = acts[0]?.markers.swap[0]; // (2026-12-22: it may be a later phase's own act, `phase@2`: the High Priest's lamp lit)
    if (unpackValues(data, out.length).some((v, i) => v !== out[i])) throw new Error(`${id}: its numbers do not read back as they were written`);
    write(id, {
      ...head, ...(keep ? { keep } : {}), reach: Math.ceil(reach * 100) / 100, inside: Math.round(inside * 100) / 100, parts: caps.names, caps: live.map((i) => [caps.named[i], Math.round(caps.radius[i] * 1000) / 1000]),
      borrows: model.borrows, clips, size: out.length, data,
      ...(body ? { body } : {}),
      ...(swap === undefined ? {} : { swap }), // (2026-12-13) where its `phase` act lays the later phase's clips on: struck in the phase before till then
      ...(acts.length > 1 ? { swaps: Object.fromEntries(acts.map((c) => [Math.max(1, clipStage(c.name)), c.markers.swap[0]])) } : {}), // (2026-12-23) more than one act: each by the phase it opens
    });
    const colossus = model.height >= ZONES.height ? ' (a colossus: struck at its parts, and stood among its legs, systems/stance.ts)' : '';
    console.log(`${id}: ${many} capsules (${caps.far.filter((e, i) => e[0][0][0] !== caps.near[i][0][0][0]).length} ending on a joint), ${Object.keys(clips).length} clips, ${keys} keys (${worst} at most), ${data.length} bytes, its nearest part ${inside.toFixed(2)} m from where its capsule lets one stand${colossus}`);
  }
  const have = readdirSync(outDir).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3)).filter((id) => all.includes(id)).sort();
  const name = (id) => id.replace(/[^a-zA-Z0-9]/g, '_');
  writeFileSync(join(root, 'src', 'data', 'hurt', 'index.ts'), [
    '/** Every creature model\'s baked hurt shape, by its file\'s name. Written by tools/creatures/hurt_bake.mjs: do not edit. */',
    "import type { HurtData } from './shape';",
    ...have.map((id) => `import s_${name(id)} from './shapes/${id}';`),
    '',
    `export const HURT_DATA: Readonly<Record<string, HurtData>> = { ${have.map((id) => `${name(id)}: s_${name(id)}`).join(', ')} };`,
    '',
  ].join('\n'));
} finally {
  await server.close();
}

/** The models of the great adversaries (every body with a boss's script, in each of its forms and phases): those whose every part holds the investigator off (src/systems/creatures.ts `Body.solid`). */
async function greatOnes(server) {
  const { ENTITIES } = await server.ssrLoadModule('/src/data/registry.ts');
  const { resolveCreature } = await server.ssrLoadModule('/src/systems/creatures.ts');
  const ids = new Set();
  for (const { id, tier } of ENTITIES) if (tier !== 'ally') for (const form of [undefined, 'eldritch', 'boss']) {
    const def = resolveCreature(id, form);
    if (def?.bossScript) for (const asset of [def.model?.asset, ...def.bossScript.phases.map((p) => p.asset)]) if (asset) ids.add(asset);
  }
  return ids;
}

function write(id, shape) {
  writeFileSync(join(outDir, `${id}.ts`), [
    `/** ${id}'s hurt shape, baked from public/creatures/models/${id}.s7m by tools/creatures/hurt_bake.mjs: do not edit, bake it again. */`,
    "import type { HurtData } from '../shape';",
    '',
    `const shape: HurtData = ${JSON.stringify(shape)};`,
    'export default shape;',
    '',
  ].join('\n'));
}
