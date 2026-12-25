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
  const { boneMatrices, createPose, createScratch, pointOn, sampleClip } = await server.ssrLoadModule('/src/render/models/modelPose.ts');
  const { MODEL_PLAY } = await server.ssrLoadModule('/src/render/models/modelPlayer.ts');
  const { HURT_BAKE, farBones } = await server.ssrLoadModule('/src/data/hurt/shape.ts');
  const { PLAYER } = await server.ssrLoadModule('/src/data/tuning.ts');
  const { CAPSULE_PLANS, CAPSULE_MODELS, PICTURE_CLIPS, MEAN_CLIPS } = await server.ssrLoadModule('/src/data/hurt/policy.ts');
  const { packValues, unpackValues } = await server.ssrLoadModule('/src/data/hurt/pack.ts');
  const { clipBase, clipStage } = await server.ssrLoadModule('/src/data/modelStages.ts');
  const { beyondOf, pastSill } = await server.ssrLoadModule('/src/render/models/modelBeyond.ts');
  const { morphNames } = await server.ssrLoadModule('/src/render/models/modelMorphs.ts');
  const { ZONES } = await server.ssrLoadModule('/src/data/bossTuning.ts');
  mkdirSync(outDir, { recursive: true });
  for (const id of ids) {
    const bytes = readFileSync(join(models, `${id}.s7m`));
    const model = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const keep = CAPSULE_MODELS[id] ?? CAPSULE_PLANS[model.plan];
    const run = model.meta.run ?? MODEL_PLAY.run; // as the picture goes from its walk to its run (modelPlayer.ts)
    const head = { id, v: HURT_BAKE, hash: hashOf(bytes), height: model.height, q: Q0 * Math.max(1, model.height / 2), sub: SUB, gait: [MODEL_PLAY.walk[0], (run[0] + run[1]) / 2], tol: Math.round(TOL * Math.max(1, model.height / 2) * 1000) / 1000 };
    if (keep) {
      write(id, { ...head, keep, reach: 0, inside: 0, parts: [], caps: [], borrows: {}, clips: {}, size: 0, data: '' });
      console.log(`${id}: keeps its capsule (${model.plan})`);
      continue;
    }
    const Q = head.q;
    const caps = model.parts.flatMap((p, i) => p.capsules.map((c) => ({ part: i, c })));
    // the bone that poses each capsule's far end: its own, or a child whose joint it ends on in the rest pose, so a limb drawn out by
    // its bones' moves (the Dunwich Horror's trunks and legs) is struck along all its length, not at capsules with gaps between them
    const farOf = farBones(model.bones, caps.map(({ c }) => c), model.height); // (data/hurt/shape.ts)
    // a part a morph puts away: [morph's index, the capsules it hides, the part they are drawn into] (the meta's `hides`)
    const hides = Object.entries(model.meta.hides ?? {}).map(([morph, { parts, into }]) => [morphNames(model).indexOf(morph), caps.flatMap(({ part }, i) => (parts.includes(model.parts[part].name) ? [i] : [])), caps.findIndex(({ part }) => model.parts[part].name === into)]);
    for (const [m, , into] of hides) if (m < 0 || into < 0) throw new Error(`${id}: its meta's hides name a morph or a part it has not`);
    const opening = beyondOf(model);
    const holds = opening ? caps.findIndex(({ part }) => part === opening.into) : -1;
    if (opening && holds < 0) throw new Error(`${id}: the part its opening's far side is drawn into has no capsule`);
    const [pose, scratch, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
    const [A, B] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
    const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
    /** Every capsule's two ends at a frame of a clip: six numbers each. */
    const endsAt = (clip, frame) => {
      sampleClip(clip, frame, pose);
      boneMatrices(model, pose, place, scratch, mats, 0);
      const ends = caps.flatMap(({ c }, i) => {
        pointOn(mats, 0, c[0], [c[1], c[2], c[3]], A);
        pointOn(mats, 0, farOf[i], [c[4], c[5], c[6]], B);
        return [A.x, A.y, A.z, B.x, B.y, B.z];
      });
      for (const [m, hidden, into] of hides) {
        if (pose.morph[m] < 0.5) continue;
        const mid = [0, 1, 2].map((k) => (ends[into * 6 + k] + ends[into * 6 + 3 + k]) / 2);
        for (const i of hidden) for (let k = 0; k < 6; k++) ends[i * 6 + k] = mid[k % 3]; // (put away: a ball in the middle of what holds it)
      }
      if (opening) { // past the sill: a ball in the middle of what holds it
        pointOn(mats, 0, opening.frame, [0, 0, 0], A);
        pointOn(mats, 0, opening.frame, [0, 0, 1], B);
        const along = [B.x - A.x, B.y - A.y, B.z - A.z];
        const depth = (o) => (ends[o] - A.x) * along[0] + (ends[o + 1] - A.y) * along[1] + (ends[o + 2] - A.z) * along[2]; // its z in the frame's rest place
        const mid = [0, 1, 2].map((k) => (ends[holds * 6 + k] + ends[holds * 6 + 3 + k]) / 2);
        caps.forEach(({ part }, i) => {
          if (![0, 3].every((e) => pastSill(opening, opening.parts[part], depth(i * 6 + e)))) return;
          for (let k = 0; k < 6; k++) ends[i * 6 + k] = mid[k % 3];
        });
      }
      return ends;
    };
    const tol = TOL * Math.max(1, model.height / 2);
    const used = [...model.clips.values()].filter((clip) => !PICTURE_CLIPS.includes(clipBase(clip.name)));
    const meanOf = (clip) => MEAN_CLIPS.includes(clipBase(clip.name));
    const live = caps.map((_, i) => i);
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
        const c = caps[ci].c;
        const true6 = (f) => frames[f].slice(ci * 6, ci * 6 + 6);
        const round = (v) => v.map((x) => Math.round(x / Q));
        let kept; // [frame, six rounded numbers]
        if (mean) kept = [[0, round([0, 1, 2, 3, 4, 5].map((k) => frames.map((f) => f[ci * 6 + k]).sort((x, y) => x - y)[n >> 1]))]]; // where it mostly is: the middle value of each number over the loop, so a gesture made now and then does not pull it
        else {
          kept = [[0, round(true6(0))]];
          let i = 0;
          while (i < n - 1) {
            let j = i + 1;
            for (let t = i + 2; t < n; t++) { // the furthest frame a straight line from the last key still holds to
              if (!straight(frames, ci * 6, i, t, kept[kept.length - 1][1], round(true6(t)))) break;
              j = t;
            }
            kept.push([j, round(true6(j))]);
            i = j;
          }
          for (let k = 1; k < kept.length; k++) for (let h = kept[k - 1][0]; h < kept[k][0]; h++) { // halfway between two poses read
            const [x, u] = [(between[h] ??= endsAt(clip, (h + 0.5) / sub)).slice(ci * 6, ci * 6 + 6), (h + 0.5 - kept[k - 1][0]) / (kept[k][0] - kept[k - 1][0])];
            const e = [0, 1, 2, 3, 4, 5].map((m) => (kept[k - 1][1][m] + (kept[k][1][m] - kept[k - 1][1][m]) * u) * Q - x[m]);
            off = Math.max(off, Math.hypot(e[0], e[1], e[2]), Math.hypot(e[3], e[4], e[5]));
          }
        }
        for (const f of frames) for (const o of [0, 3]) reach = Math.max(reach, Math.hypot(f[ci * 6 + o], f[ci * 6 + o + 1], f[ci * 6 + o + 2]) + c[7]);
        if (kept.some(([, v]) => v.some((x) => Math.abs(x) > 32767))) throw new Error(`${id} ${clip.name}: a capsule stands past what sixteen bits hold`);
        out.push(kept.length, ...kept.map(([f]) => f), ...kept.flatMap(([, v]) => v));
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
    const stand = posed.get('idle').reduce((s, f) => s.map((x, k) => x + f[k] / posed.get('idle').length), new Array(caps.length * 6).fill(0));
    let inside = 0;
    for (let d = 0; d < 16; d++) {
      const [px, pz] = [Math.sin((d / 16) * Math.PI * 2) * (model.radius + PLAYER.radius), Math.cos((d / 16) * Math.PI * 2) * (model.radius + PLAYER.radius)];
      let near = Infinity;
      caps.forEach(({ c }, i) => {
        for (let t = 0; t <= 1; t += 0.05) {
          const [x, y, z] = [0, 1, 2].map((k) => stand[i * 6 + k] + (stand[i * 6 + 3 + k] - stand[i * 6 + k]) * t);
          if (y - c[7] <= 2) near = Math.min(near, Math.hypot(x - px, z - pz) - c[7]);
        }
      });
      inside = Math.max(inside, near);
    }
    const data = packValues(out);
    const acts = model.meta.stages ? [...model.clips.values()].filter((c) => clipBase(c.name) === 'phase' && c.markers.swap) : [];
    const swap = acts[0]?.markers.swap[0]; // (2026-12-22: it may be a later phase's own act, `phase@2`: the High Priest's lamp lit)
    if (unpackValues(data, out.length).some((v, i) => v !== out[i])) throw new Error(`${id}: its numbers do not read back as they were written`);
    write(id, {
      ...head, reach: Math.ceil(reach * 100) / 100, inside: Math.round(inside * 100) / 100, parts: model.parts.map((p) => p.name), caps: live.map((i) => [caps[i].part, Math.round(caps[i].c[7] * 1000) / 1000]),
      borrows: model.borrows, clips, size: out.length, data,
      ...(swap === undefined ? {} : { swap }), // (2026-12-13) where its `phase` act lays the later phase's clips on: struck in the phase before till then
      ...(acts.length > 1 ? { swaps: Object.fromEntries(acts.map((c) => [Math.max(1, clipStage(c.name)), c.markers.swap[0]])) } : {}), // (2026-12-23) more than one act: each by the phase it opens
    });
    const colossus = model.height >= ZONES.height ? ' (a colossus: struck at its parts, and stood among its legs, systems/stance.ts)' : '';
    console.log(`${id}: ${caps.length} capsules (${farOf.filter((j, i) => j !== caps[i].c[0]).length} ending on a joint), ${Object.keys(clips).length} clips, ${keys} keys (${worst} at most), ${data.length} bytes, its nearest part ${inside.toFixed(2)} m from where its capsule lets one stand${colossus}`);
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
