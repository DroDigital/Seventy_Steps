/**
 * The creatures' baked models (docs/CREATURE_MODELS.md): every entity that names one has its file, built to its capsule and its
 * budgets; its clips are made for the game's frame data and carry its markers; the pose code places a body where it stands; and no
 * two creatures' clips are the same tracks, a mirror or a scaled copy.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bodyOf } from '../src/data/bodies';
import { BREATH, FAR_READ } from '../src/data/creatureFx';
import { AFLOAT, FEET, OWN_STEP } from '../src/data/creatureSteps';
import { ENTITIES, variantOf } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { adriftOf } from '../src/render/models/modelAdrift';
import { createModelBatch } from '../src/render/models/modelBatch';
import { beyondOf } from '../src/render/models/modelBeyond';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { clipFrame, createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { swarmOf } from '../src/render/models/modelSwarm';
import { OWN_SPECS } from '../src/data/bossMoves';
import { assetOwner, assetsOf } from '../src/data/modelAssets';
import { clipBase, clipStage } from '../src/data/modelStages';
import { boneMatrices, createChains, createPose, createScratch, pointOn, sampleClip, skinTexels, swells } from '../src/render/models/modelPose';
import { SKIN_BONE } from '../src/render/shaders/skin';
import { formOf, hasVeils, isForm, veilPage } from '../src/render/models/formRibbons';
import { toCombatant } from '../src/systems/creatures';
import { clipDistance, sameClip } from './modelClips';
import { expectPictures } from './pictures';
import { asks, LEAST } from './shaderUniforms';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
/** Those no picture lies on: four of light and mist, which have no body, and the globes whose film is reckoned for every pixel (render/shaders/globes.ts). */
const UNDRESSED = ['algol_light_being', 'colour_out_of_space', 'moon_bog_wraith', 'voice_in_the_tomb', 'yog_sothoth'];
const read = (asset: string): CreatureModel => {
  const bytes = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
};
const withModel = ENTITIES.filter((d) => d.model);
const models = new Map(withModel.map((d) => [d.id, read(d.model!.asset)]));
const horror = (d: EntityDef): boolean => !!d.bossScript || !!d.assembly || d.tier === 'named';
const LEGLESS_SWARMS = new Set(['child_of_yig']); // (2026-12-18, Phase 15b: young rattlers, "no footfalls or prints", docs/creature_models/child_of_yig.md)
const footless = (id: string): boolean => { // afloat: no step, no print (data/creatureSteps.ts); a swarm's members have feet of their own, but for a knot of snakes
  if (LEGLESS_SWARMS.has(id) || AFLOAT.has(id)) return true;
  const d = withModel.find((e) => e.id === id);
  const look = d?.sprite;
  const still = !!d && toCombatant(d).brain?.params.mobile === false; // (2026-12-14, raised for every creature: one that never leaves its place, seated or rooted, never steps: the Whisperer in its chair)
  return !swarmOf(models.get(id)!) && ((!!look && FEET[look.silhouette] === null && !OWN_STEP[id]?.feet) || still);
};
const CARRIED = ['idle', 'walk', 'run', 'turn', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right', 'stagger', 'death'];

describe('the creatures that have a model', () => {
  it('each has its file, and no file is without its creature', () => {
    expect(withModel.length).toBeGreaterThan(0);
    for (const d of withModel) for (const asset of assetsOf(d)) expect(existsSync(join(DIR, `${asset}.s7m`)), `${d.id}: ${asset}`).toBe(true); // (its variants' and phases' own too: data/modelAssets.ts)
    const files = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4)).sort();
    expect(files).toEqual([...new Set(withModel.flatMap((d) => assetsOf(d)))].sort());
    for (const d of withModel) expect(d.model!.asset, 'a model is named for the creature it is').toBe(d.id);
    for (const d of withModel) for (const asset of assetsOf(d)) expect(assetOwner(asset), `${asset} is named for its creature`).toBe(d.id);
  });

  // 2027-01-02: a point whose normal is nothing has its light reckoned from nothing, and the triangles that meet in it are drawn white: one stood in Rhan-Tegoth's eye
  it('faces some way at every one of its points', () => {
    for (const asset of new Set(withModel.flatMap((d) => assetsOf(d)))) {
      for (const [i, { nrm, verts }] of read(asset).lods.entries()) {
        let blind = 0;
        for (let v = 0; v < verts; v++) if (Math.hypot(nrm[v * 4], nrm[v * 4 + 1], nrm[v * 4 + 2]) < 64) blind++;
        expect(blind, `${asset}, level ${i}: points with no normal`).toBe(0);
      }
    }
  });

  it('wears pictures that are there, each at the size its sheet says, and none lies there unworn', () => {
    const assets = [...new Set(withModel.flatMap((d) => assetsOf(d)))].sort();
    expect(assets.filter((a) => !read(a).sheet), 'one is not dressed in its pictures: python3 -I tools/creatures/wear.py <id>').toEqual(UNDRESSED);
    expectPictures(assets.map(read), 'creatures', join(DIR, '..', 'textures'));
  });

  it("says in its credits which of the generator's pictures were changed", () => {
    const [, credits] = readFileSync(join(DIR, 'CREDITS.md'), 'utf8').split('\n## Their pictures');
    expect(credits, 'CREDITS.md has its part on the pictures').toBeDefined();
    const mends = join(DIR, '..', '..', '..', 'tools', 'creatures', 'mends');
    for (const file of readdirSync(mends).filter((f) => f.endsWith('.py'))) {
      const [, named] = /^MENDED = \{([\s\S]*?)\}/m.exec(readFileSync(join(mends, file), 'utf8')) ?? [];
      expect(named, `${file} names the pictures it changes`).toBeDefined();
      for (const [, piece] of named.matchAll(/'(\w+)':/g)) expect(credits, `${file} changes ${piece}`).toContain(`\`${piece}\``);
    }
  });

  // 2026-12-24: the world shader's text holds the numbers of every strange body beside the land's (tests/lanternShafts.test.ts): what a body's own programs keep of them
  it('no body asks more of a device than every WebGL2 device gives: vectors and samplers, of either stage of its programs', () => {
    for (const asset of new Set(withModel.flatMap((d) => assetsOf(d)))) {
      const scene = new THREE.Scene();
      createModelBatch(scene, models.get(asset) ?? read(asset), 'base', 1, 'nearest');
      const materials = new Set<THREE.ShaderMaterial>();
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) materials.add(o.material as THREE.ShaderMaterial); });
      expect(materials.size, asset).toBeGreaterThan(0);
      for (const m of materials) {
        const defines = new Set(Object.keys(m.defines));
        const [drawn, placed] = [asks(m.fragmentShader, defines), asks(m.vertexShader, defines)];
        expect(drawn.vectors, `${asset}: vectors`).toBeGreaterThan(150); // (the count found what is there)
        expect(drawn.vectors, `${asset}: vectors, ${[...defines].join(' ')}`).toBeLessThanOrEqual(LEAST.fragmentVectors);
        expect(drawn.samplers, `${asset}: samplers, ${[...defines].join(' ')}`).toBeLessThanOrEqual(LEAST.samplers);
        expect(placed.vectors, `${asset}: vectors that place it`).toBeLessThanOrEqual(LEAST.vertexVectors);
        expect(placed.samplers, `${asset}: samplers that place it`).toBeLessThanOrEqual(LEAST.samplers);
      }
    }
  }, 60_000);

  it("a far read (FAR_READ) is a model's, leaves it as it is near, and haloes anchors it has", () => {
    const drawn = new Set(withModel.flatMap((d) => assetsOf(d)));
    for (const [id, far] of Object.entries(FAR_READ)) { // (2026-12-22, Phase 16c: by the model's own name, so a body a creature changes into may have one the first has not: the High Priest's lamp)
      expect(drawn.has(id), `${id} is a model some creature is drawn as`).toBe(true);
      const m = models.get(id) ?? read(id);
      expect(far.from, 'nothing changes within a few metres').toBeGreaterThanOrEqual(3);
      expect(far.to).toBeGreaterThan(far.from);
      if (far.glow > 0 || far.halos) expect(far.marks, 'its lights carry further than LIGHT.eyes, or it would not be needed').toBeGreaterThan(22);
      if (far.halos) expect(m.anchors.some((a) => a.name.startsWith(far.halos!.prefix)), `${id} has ${far.halos.prefix} anchors`).toBe(true);
    }
  });

  it("a breath's colour (BREATH) changes parts its model has, at a breathing pace", () => {
    for (const [id, breath] of Object.entries(BREATH)) {
      const m = models.get(id);
      expect(m, `${id} has a model`).toBeDefined();
      for (const name of [...breath.tinge, ...breath.rings]) expect(m!.parts.map((p) => p.name), `${id} has the part ${name}`).toContain(name);
      expect(breath.hertz).toBeGreaterThan(0.1);
      expect(breath.hertz).toBeLessThan(2);
    }
  });

  it.each(withModel.map((d) => [d.id, d] as const))('%s is built to its capsule and its budgets', (id, d) => {
    const m = models.get(id)!;
    const body = bodyOf(d);
    expect(m.height).toBeCloseTo(body.height, 2);
    expect(m.radius).toBeCloseTo(body.radius, 2);
    if (d.model?.over && d.sprite) expect(body.height + d.model.over, 'what stands above its capsule stays within its frames').toBeLessThanOrEqual(d.sprite.scale); // (a colossus of masses has no frames)
    const [tris, bones] = horror(d) ? [8000, 256] as const : [2500, 128] as const; // the fewest triangles, and the most bones a vertex's 8-bit index names (2026-12-12); no ceiling on triangles or the page (2026-12-19, docs/DECISIONS.md "No ceilings on quality")
    const form = isForm(m) ? formOf(m) : null; // the bodiless: ribbons in place of a mesh, few, and no lighter levels (docs/CREATURE_MODELS.md "The formats")
    const veils = hasVeils(m) ? formOf(m) : null; // a body's veils over it (tools/creatures/formveil.py): held as a form's ribbons are
    if (veils) expect([veils.ribbons <= 32, veils.lod.tris <= 800, m.pages.length > veilPage(m), (m.meta.formHit as { faults: unknown[] }).faults], `${id}'s veils`).toEqual([true, true, true, []]);
    if (form) {
      expect(m.lods).toHaveLength(0);
      expect(form.ribbons).toBeLessThanOrEqual(32);
      expect(form.lod.tris).toBeLessThanOrEqual(800);
      for (let v = 0; v < form.lod.verts; v++) expect(form.form[v * 3], 'a veil is between nothing and whole').toBeLessThanOrEqual(1);
      expect((m.meta.formHit as { faults: unknown[] }).faults, 'no ribbon passes through another, swung (tools/creatures/formhit.py)').toEqual([]);
    } else {
      expect(m.lods).toHaveLength(3);
      const members = swarmOf(m)?.count ?? 1; // a swarm's budget is its members together, each the same small model in the one batch
      if (m.plan === 'swarm') expect(swarmOf(m)!.slots.length, 'a place for every member').toBeGreaterThanOrEqual(members);
      expect(m.lods[0].tris * members).toBeGreaterThanOrEqual(tris);
      expect(m.lods[1].tris).toBeLessThan(m.lods[0].tris);
      expect(m.lods[2].tris).toBeLessThan(m.lods[1].tris);
    }
    expect(m.bones.length).toBeLessThanOrEqual(bones);
    for (const lod of form ? [form.lod] : m.lods) {
      let top = 0;
      for (let v = 0; v < lod.verts; v++) {
        const w = lod.weights.subarray(v * 4, v * 4 + 4);
        if (w[0] + w[1] + w[2] + w[3] !== 255) expect(w[0] + w[1] + w[2] + w[3], `vertex ${v}`).toBe(255); // (called only on a fault: the vertices are millions)
        for (let k = 0; k < 4; k++) if (!(lod.bones[v * 4 + k] < m.bones.length)) expect(lod.bones[v * 4 + k], `vertex ${v}`).toBeLessThan(m.bones.length);
        top = Math.max(top, lod.pos[v * 3 + 1]);
      }
      expect(top, 'it stands within its capsule, or what its frames paint above it').toBeLessThanOrEqual(body.height + (d.model?.over ?? 0) + 0.02);
      for (let i = 0; i < lod.index.length; i++) if (!(lod.index[i] < lod.verts)) expect(lod.index[i], `corner ${i}`).toBeLessThan(lod.verts);
    }
    for (const b of m.bones) expect(b.parent).toBeLessThan(m.bones.indexOf(b)); // a parent comes before its children
    for (const variant of ['eldritch', 'boss'] as const) {
      const v = variantOf(d, variant);
      if (v?.model?.skin) expect(Object.keys(m.skins), `${id}#${variant}`).toContain(v.model.skin);
    }
    expect(Object.keys(m.skins)).toContain('base');
  });

  it.each(withModel.map((d) => [d.id, d] as const))("%s's clips are made for the game's frame data", (id, d) => {
    const m = models.get(id)!;
    for (const name of CARRIED) expect(m.clips.has(name), `${id} has no ${name}`).toBe(true);
    const moves = toCombatant(d).moves;
    const attacks = Object.keys(moves).filter((k) => moves[k].hit && m.clips.has(k));
    if (d.behavior.attacks.length > 0) expect(attacks.length || Object.keys(moves).filter((k) => OWN_SPECS[k] && m.clips.has(k)).length, `${id} has a clip for at least one of its blows`).toBeGreaterThan(0); // (a blow that wounds by no volume, a voice, a bank of air, a beam, counts: 2026-12-06; a harmless creature with `attacks: []`, like the Blind Albino Penguin, has none: 2026-12-16)
    for (const [k, move] of Object.entries(moves)) { // every attack is drawn by a clip of its own: none borrows another's (§8, §10)
      if (['stagger', 'guardBreak', 'parried', 'death', 'evade'].includes(k)) continue;
      expect(m.clips.has(k), `${id}'s ${k} has a clip of its own`).toBe(true);
      if (move.volley) expect(m.clips.get(k)?.markers.loose, `${id}'s ${k} marks the frame its bolt leaves`).toEqual([move.volley.frame]);
      const spec = OWN_SPECS[k]; // who on the body performs it and where what it looses leaves (§9): the model has that part (or, by its plural, that pair: L and R, the two Pipers' _a and _b, or the first two of a numbered lot) and that anchor
      if (spec?.by) expect(m.parts.some((p) => p.name === spec.by) || [['L', 'R'], ['_a', '_b'], ['_0', '_1']].some((pair) => pair.every((side) => m.parts.some((p) => new RegExp(`^${spec.by === 'feet' ? 'foot' : spec.by!.replace(/s$/, '')}${side}\\d*$`).test(p.name)))), `${id}'s ${k} is performed by its ${spec.by}`).toBe(true);
      if (spec?.from) expect(m.anchors.some((n) => n.name === spec.from), `${id}'s ${k} leaves from its ${spec.from}`).toBe(true);
    }
    for (const [name, clip] of m.clips) { // (2026-12-25: a later phase's clip of a blow too, `bite@1`: Ephraim's kept the old time of theirs, and nothing said so)
      const [k, move] = [clipBase(name), moves[clipBase(name)]];
      if (!attacks.includes(k)) continue;
      expect(clip.frames, name).toBe(move.frames);
      expect(clip.markers.hit0, name).toEqual([move.hit!.window[0]]);
      expect(clip.markers.hit1, name).toEqual([move.hit!.window[1]]);
      expect(clipFrame(clip, move.hit!.window[0], move.frames, move.hit!.window)).toBeCloseTo(move.hit!.window[0], 6);
    }
    for (const k of Object.keys(moves)) { // no move plays another's clip unsaid: it is keyed, or its maker names the clip it borrows
      const lent = m.borrows[k];
      expect(m.clips.has(k) || (lent !== undefined && m.clips.has(lent)), `${id}'s ${k} has no clip and borrows none`).toBe(true);
      expect(m.clips.has(k) && lent !== undefined, `${id}'s ${k} is keyed and still declared borrowed`).toBe(false);
    }
    expect(m.clips.get('death')!.frames).toBe(moves.death.frames);
    expect(m.clips.get('stagger')!.frames).toBe(moves.stagger.frames);
    for (const gait of ['walk', 'run']) {
      const c = m.clips.get(gait)!;
      expect(c.loop).toBe(true);
      expect(c.stride, `${gait} is stepped by the ground it covers`).toBeGreaterThan(0.2 * Math.min(1, m.box[4])); // (a body under a metre by its own size: a swarm's member, Brown Jenkin)
      if (footless(d.id)) expect(Object.keys(c.markers).filter((k) => m.anchors.some((n) => n.name === k)).length, `${gait} marks no footfalls: it has no feet`).toBe(0); // (a contact is a marker named for an anchor: modelSteps.ts)
      else expect(Object.keys(c.markers).length, `${gait} marks its footfalls`).toBeGreaterThanOrEqual(2);
    }
    expect(m.clips.get('turn')!.stride).toBeGreaterThan(0.1);
  });

  it.each(withModel.map((d) => [d.id, d] as const))("%s's clips hold together: no snap, loops closed, each from and to the carried pose", (id, d) => { // (soft: every fault is told at once, not the first alone; and an `expect` is called only on a fault: one for every bone of every frame of Cthulhu's 56 clips passed the 30 s limit, 2026-12-23)
    const m = models.get(id)!;
    const moves = toCombatant(d).moves;
    const n = m.bones.length;
    let [a, b] = [createPose(n), createPose(n)];
    const first = createPose(n);
    const under = (value: number, limit: number, what: () => string): void => {
      if (!(value < limit)) expect.soft(value, what()).toBeLessThan(limit);
    };
    const turn = (p: Float32Array, q: Float32Array, j: number): number => 2 * Math.acos(Math.min(1, Math.abs(p[j * 4] * q[j * 4] + p[j * 4 + 1] * q[j * 4 + 1] + p[j * 4 + 2] * q[j * 4 + 2] + p[j * 4 + 3] * q[j * 4 + 3])));
    const carried = (k: number, into: ReturnType<typeof createPose>) => sampleClip(m.clips.get(k ? `stagger@${k}` : 'stagger') ?? m.clips.get('stagger')!, 0, into); // the carried pose every one-shot leaves from, in each phase of its own look (src/data/modelStages.ts)
    const own = adriftOf(m);
    const adrift = own?.loop; // the loop that has some of its bones on a clock of its own (render/models/modelAdrift.ts): no clip's to bring back, but one that takes them leaves them where it begins
    const loose = new Set(own?.bones);
    const ends = (name: string): readonly [number, number] => m.stages[name] ?? [clipStage(name), clipStage(name)]; // (a second change of phase, `phase@2`, is named among the stages: from the second to the third)
    for (const clip of m.clips.values()) {
      sampleClip(clip, 0, a);
      for (let f = 0; f < clip.frames; f++) {
        sampleClip(clip, f + 1, b);
        for (let j = 0; j < n; j++) {
          const sum = a.rot[j * 4] + a.rot[j * 4 + 3] + a.pos[j * 3 + 1];
          if (!Number.isFinite(sum)) expect.soft(sum, `${clip.name} frame ${f} ${m.bones[j].name} is a number`).toBe(0);
          under(turn(a.rot, b.rot, j), 75 * Math.PI / 180, () => `${clip.name} frame ${f} ${m.bones[j].name}`);
        }
        [a, b] = [b, a];
      }
      sampleClip(clip, 0, a);
      if (clip.loop) {
        sampleClip(clip, clip.frames - 1e-3, b);
        for (let j = 0; j < n; j++) under(turn(a.rot, b.rot, j), 0.02, () => `${clip.name} closes at ${m.bones[j].name}`);
      } else {
        const [k0, k1] = ends(clip.name);
        const own = clipBase(clip.name);
        const link = Object.keys(moves).find((n) => moves[n].then === own);
        const linked = link ? m.clips.get(k0 ? `${link}@${k0}` : link) ?? m.clips.get(link) : undefined; // a chain's link begins as the link before it ends, and that one runs on into it
        const before = linked && m.stages[linked.name] && ends(linked.name)[1] !== k0 ? undefined : linked; // (but a link another phase alone plays leads into that phase's clip, not this one)
        const from = before ? (sampleClip(before, before.frames, b), b) : (carried(k0, first), first);
        if (!clip.markers.rises) for (let j = 0; j < n; j++) if (!loose.has(j)) under(turn(a.rot, from.rot, j), 0.02, () => `${clip.name} begins as ${before ? `${before.name} ends` : 'it is carried'}, at ${m.bones[j].name}`);
        if (own !== 'death' && !(moves[own]?.then && m.clips.has(moves[own].then!))) {
          carried(k1, first);
          sampleClip(clip, clip.frames, b);
          for (let j = 0; j < n; j++) if (!loose.has(j)) under(turn(b.rot, first.rot, j), 0.02, () => `${clip.name} ends as it is carried, at ${m.bones[j].name}`);
          if (adrift && clip.tracks.some((t) => loose.has(t.bone))) {
            sampleClip(adrift, 0, first);
            for (const j of loose) under(turn(b.rot, first.rot, j), 0.02, () => `${clip.name} ends as ${adrift.name} begins, at ${m.bones[j].name}`);
          }
        }
      }
    }
  });

  it('a body at rest is drawn where it stands, turned as it faces', () => {
    const m = [...models.values()][0];
    const out = new Float32Array(m.bones.length * 12);
    const at = { x: 0, y: 0, z: 0 };
    boneMatrices(m, createPose(m.bones.length), { x: 10, y: 2, z: -5, yaw: 0, scale: 1 }, createScratch(m.bones.length), out, 0);
    for (const anchor of m.anchors) {
      pointOn(out, 0, anchor.bone, anchor.at, at);
      expect([at.x, at.y, at.z].map((v, i) => v - [10, 2, -5][i])).toEqual(anchor.at.map((v) => expect.closeTo(v, 4)));
    }
    boneMatrices(m, createPose(m.bones.length), { x: 0, y: 0, z: 0, yaw: Math.PI / 2, scale: 2 }, createScratch(m.bones.length), out, 0);
    const ahead = m.anchors.find((n) => n.name === 'muzzle') ?? m.anchors[0];
    pointOn(out, 0, ahead.bone, ahead.at, at); // yaw a quarter turn: what was ahead (+z) is now along +x, twice as far
    expect(at.x).toBeCloseTo(2 * ahead.at[2], 3);
    expect(at.z).toBeCloseTo(-2 * ahead.at[0], 3);
    expect(at.y).toBeCloseTo(2 * ahead.at[1], 3);
  });

  // (one test a model, 2026-12-07: over every model at once it passed the 30 s limit; an `expect` is called only on a fault)
  it.each([...models.keys()])('the player goes from clip to clip without a snap, and what never rests stays a number: %s', (id) => {
    {
      const m = models.get(id)!;
      const player = createModelPlayer(m);
      const [scratch, chains, out] = [createScratch(m.bones.length), createChains(m, 0.3), new Float32Array(m.bones.length * 12)];
      const last = createPose(m.bones.length);
      let heard = 0;
      const struck = [...m.clips.values()].filter((c) => c.markers.hit0);
      const own = (struck.length ? struck : [...m.clips.values()].filter((c) => c.markers.loose)).slice(0, 2); // two of its own blows, each at its own length (the library's bite and sweep are no modelled creature's now); (2026-12-14) a body that strikes with none, its volleys (the Whisperer)
      const blows: [number, Partial<PlayInput>][] = own.length ? own.map((c) => [c.frames, { kind: 'attack', move: c.name }]) : [[43, { kind: 'attack', move: 'bite' }], [50, { kind: 'attack', move: 'sweep' }]];
      const script: [number, Partial<PlayInput>][] = [[40, {}], [60, { travelled: 3.8 / 60 }], ...blows, [30, { travelled: 1 / 60 }], [34, { kind: 'reaction', move: 'stagger' }], [20, { turned: 0.05 }], [80, { kind: 'death', move: 'death' }]];
      let time = 0;
      for (const [frames, part] of script) {
        for (let f = 0; f < frames; f++) {
          time += 1 / 60;
          const input: PlayInput = { time, dt: 1 / 60, kind: 'carried', move: null, frame: f, frames, travelled: 0, turned: 0, seed: 0.2, ...part };
          if (f === 5 && part.travelled) player.hurt('left', time);
          const pose = player.update(input, () => void heard++);
          boneMatrices(m, pose, { x: time, y: 0, z: 0, yaw: 0.3, scale: 1 }, scratch, out, 0, chains, 1 / 60, time);
          for (let i = 0; i < out.length; i++) if (!Number.isFinite(out[i])) expect(Number.isFinite(out[i]), `${id} at ${time.toFixed(2)}`).toBe(true);
          if (time > 2 / 60) for (let j = 0; j < m.bones.length; j++) {
            const d = Math.abs(pose.rot[j * 4] * last.rot[j * 4] + pose.rot[j * 4 + 1] * last.rot[j * 4 + 1] + pose.rot[j * 4 + 2] * last.rot[j * 4 + 2] + pose.rot[j * 4 + 3] * last.rot[j * 4 + 3]);
            const turn = 2 * Math.acos(Math.min(1, d));
            if (!(turn < 60 * Math.PI / 180)) expect(turn, `${id} ${m.bones[j].name} at ${time.toFixed(2)} (${player.state.clip})`).toBeLessThan(60 * Math.PI / 180);
          }
          last.rot.set(pose.rot);
        }
      }
      expect(heard, 'footfalls and strike markers are told').toBeGreaterThan(footless(id) ? 3 : 4); // (afloat: its blows' markers alone)
    }
  });
  it("the skin's texels carry a point where the bone's matrix does: a turn, a place from the body's own, its size", () => {
    for (const [id, m] of models) {
      const n = m.bones.length;
      const step = (swells(m) ? SKIN_BONE.swollen : SKIN_BONE.plain) * 4; // a swelling body's rows carry its swell after the turn
      const [scratch, mats, texels, pose] = [createScratch(n), new Float32Array(n * 12), new Float32Array(n * step), createPose(n)];
      sampleClip(m.clips.get('death')!, 40, pose);
      const place = { x: 4321.5, y: 12.25, z: -987.75, yaw: 0.7, scale: 1.3 };
      boneMatrices(m, pose, place, scratch, mats, 0);
      skinTexels(m, scratch, place, texels, 0);
      const [at, by] = [[0.31, 0.9, -0.2] as const, { x: 0, y: 0, z: 0 }];
      for (let b = 0; b < n; b++) {
        pointOn(mats, 0, b, at, by);
        const [qx, qy, qz, qw, tx, ty, tz, size] = texels.subarray(b * step, b * step + 8);
        const p = step > 8 ? at.map((v, c) => v * texels[b * step + 8 + (m.meta.globes ? 0 : c)] + texels[b * step + 12 + c]) : at; // swollen about its joint first (a globe by its first number, every way alike: shaders/globes.ts)
        expect(Math.hypot(qx, qy, qz, qw), `${id} ${m.bones[b].name}`).toBeCloseTo(1, 4);
        const c = [qy * p[2] - qz * p[1] + qw * p[0], qz * p[0] - qx * p[2] + qw * p[1], qx * p[1] - qy * p[0] + qw * p[2]];
        const turned = [p[0] + 2 * (qy * c[2] - qz * c[1]), p[1] + 2 * (qz * c[0] - qx * c[2]), p[2] + 2 * (qx * c[1] - qy * c[0])];
        expect(Math.hypot(place.x + tx + size * turned[0] - by.x, place.y + ty + size * turned[1] - by.y, place.z + tz + size * turned[2] - by.z), `${id} ${m.bones[b].name}`).toBeLessThan(2e-3);
        expect(Math.hypot(tx, ty, tz), 'measured from the body, not from the world').toBeLessThan(Math.max(10, m.box[4] * 2, m.height * 2, beyondOf(m) ? 40 : 0)); // (a colossus's own bones lie further from its feet than 10 m, and what is far down the dark of a window further than its frame; and a bone turned right about carries its origin twice as far off as it stands itself, as the end of Ghatanothoa's trunk does, twenty metres up: 2026-12-22)
      }
    }
  });

  it('a gait is whole from the frame it sets off, and a clock that stands is not a stop', () => {
    for (const [id, m] of models) {
      const player = createModelPlayer(m);
      const at = (time: number, dt: number, travelled: number): PlayInput => ({ time, dt, kind: 'carried', move: null, frame: 0, frames: 1, travelled, turned: 0, seed: 0.2 });
      let time = 0;
      for (let f = 0; f < 30; f++) player.update(at((time += 1 / 60), 1 / 60, 0));
      expect(player.state.clip, id).toBe('idle');
      player.update(at((time += 1 / 60), 1 / 60, 3.8 / 60)); // its first frame at a run's pace
      expect([player.state.clip, player.state.walk, player.state.run], `${id} sets off running`).toEqual(['run', 1, 1]);
      for (let f = 0; f < 11; f++) player.update(at((time += 1 / 60), 1 / 60, 3.8 / 60));
      const prior = Float32Array.from(player.update(at(time, 0, 0)).rot);
      player.update(at((time += 1 / 60), 1 / 60, 3.8 / 60));
      const cycle = player.state.frame;
      const held = Float32Array.from(player.update(at(time, 0, 0)).rot); // the game paused, or a lab's held frame: the clock has not moved
      const ordinary = Math.max(...held.map((v, i) => Math.abs(v - prior[i]))); // how far one frame of its own gait goes (a rat's short legs go far)
      expect([player.state.clip, player.state.frame], `${id} held`).toEqual(['run', cycle]);
      const next = player.update(at((time += 1 / 60), 1 / 60, 3.8 / 60)).rot;
      expect(player.state.frame, `${id} runs on where it was`).toBeGreaterThan(cycle);
      expect(Math.max(...held.map((v, i) => Math.abs(v - next[i]))), `${id} takes up its stride without a start over`).toBeLessThan(Math.max(0.2, 1.5 * ordinary));
      for (let f = 0; f < 3; f++) player.update(at((time += 1 / 60), 1 / 60, 0));
      expect(player.state.clip, `${id} stops`).toBe('idle');
    }
  });
});

describe('no two creatures share a clip', () => {
  const all: [string, CreatureModel, ModelClip][] = [...models].flatMap(([id, m]) => [...m.clips.values()].map((c) => [id, m, c] as [string, CreatureModel, ModelClip]));

  it("no creature's clip is another's tracks, a mirror of them or a scaled copy", () => {
    for (const [ia, ma, a] of all) for (const [ib, mb, b] of all) {
      if (ia >= ib) continue;
      if (sameClip(ma, a, mb, b)) expect(true, `${ia}'s ${a.name} and ${ib}'s ${b.name}`).toBe(false); // (called only on a fault: the pairs are millions)
    }
  }, 240_000); // every pair of every model's clips: past the everyday limit on a slow machine once there were fourteen models

  it('the measure knows a copy, a mirror and a faster copy when it sees one', () => {
    const [, m, bite] = all.find(([, , c]) => c.name === 'bite' || c.markers.hit0) ?? all[0];
    expect(sameClip(m, bite, m, bite)).toBe(true);
    const mirrored: ModelClip = { ...bite, tracks: bite.tracks.map((t) => { // left for right, each rotation reflected: a retargeted mirror
      const name = m.bones[t.bone].name;
      const swap = /[LR]$/.test(name) ? m.bones.findIndex((b) => b.name === name.slice(0, -1) + (name.endsWith('L') ? 'R' : 'L')) : t.bone;
      const values = new Int16Array(t.values);
      if (t.kind === 'rot') for (let i = 0; i < values.length; i += 4) { values[i + 1] = -values[i + 1]; values[i + 2] = -values[i + 2]; }
      else for (let i = 0; i < values.length; i += 3) values[i] = -values[i];
      return { ...t, bone: swap, values };
    }) };
    expect(clipDistance(m, bite, m, mirrored)).toBeGreaterThan(0.01); // (it is not the same tracks...)
    expect(sameClip(m, bite, m, mirrored)).toBe(true); // ...but it is the same clip
    const faster: ModelClip = { ...bite, frames: Math.round(bite.frames / 2), tracks: bite.tracks.map((t) => ({ ...t, times: t.times.map((f) => Math.round(f / 2)) })) };
    expect(sameClip(m, bite, m, faster)).toBe(true);
    const other = all.find(([, , c]) => c.name === 'stagger')!;
    expect(sameClip(m, bite, other[1], other[2])).toBe(false);
  });
});
