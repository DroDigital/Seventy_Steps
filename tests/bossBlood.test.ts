/**
 * A great adversary's wound is where its skin is drawn (render/models/modelMeets.ts): what shows it is found against the same shapes as he is held off by and his blade finds
 * (`shapesOf`, bodyCapsules.ts). Against its maker's own capsules blood sprang a metre and more off Azathoth's rim, behind him who had struck it, and none at all off the Great Ones'
 * gown (2027-01-02, when the parts were fitted to the skin).
 */

import { expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { createBlowReader, type Blow } from '../src/render/models/modelBlows';
import { metSkin } from '../src/render/models/formRibbons';
import { facing, meets } from '../src/render/models/modelMeets';
import { morphOffsets } from '../src/render/models/modelMorphs';
import { createScratch } from '../src/render/models/modelPose';
import { unseenOf } from '../src/render/models/modelShows';
import { aloftLift } from '../src/systems/aloft';
import { hoverOf } from '../src/systems/components';
import { resolveCreature } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import { seaTimeOf } from '../src/systems/waterFall';
import { picturesOf } from './asDrawn';
import { FIGHTS, hush, put, set, skinAt } from './solidMeasure';
import { lay, type Posed } from './skinMeasure';

const SIDES = 12;
const NEAR = 0.4; // metres from the drawn skin, at half of the sides...
const FAR = 0.8; // ...and at any

/** He stands at the skin of `key` on every side of it and strikes: how far each wound is from the nearest corner of its drawn skin, and the parts they are on. */
function wounds(key: string): { off: number[]; parts: Set<string> } {
  const { id, variant } = FIGHTS.find((f) => f.key === key)!;
  const { g, boss } = set(id, variant);
  const c = g.ecs.c;
  const def = resolveCreature(id, variant)!;
  const reader = createBlowReader(g);
  let blow: Blow | null = null;
  g.events.on('Hit', (e) => {
    if (e.attacker === g.player.id && e.target === boss && e.damage > 0) blow = reader.read(e.attacker, e.target, e.outcome, e.damage);
  });
  const step = (light = false): void => {
    hush(g, boss);
    const input = emptyInput();
    input.pressed.light = light;
    stepGame(g, input);
  };
  for (let f = 0; f < 31; f++) step();
  const off: number[] = [];
  const parts = new Set<string>();
  for (let k = 0; k < SIDES; k++) {
    const a = (k / SIDES) * Math.PI * 2;
    put(g, boss, a, skinAt(g, boss, a) + 0.05);
    const [me, its] = [c.transform.get(g.player.id)!, c.transform.get(boss)!.pos];
    me.yaw = me.prevYaw = Math.atan2(its.x - me.pos.x, its.z - me.pos.z); // (he looks at what he strikes: which way he looked before was the chance of the last side's blow, and with it how many of them met it)
    blow = null;
    for (let f = 0; f < 60 && !blow; f++) step(f === 1);
    if (!blow) continue;
    const tr = c.transform.get(boss)!;
    const { post, height } = c.body.get(boss)!;
    const y = tr.pos.y + hoverOf(c.brain.get(boss)) + aloftLift(c.actor.get(boss));
    const at = { id: boss, def, x: tr.pos.x, y, z: tr.pos.z, yaw: post ?? tr.yaw, facing: post === undefined ? undefined : tr.yaw, alpha: 1, voice: 0 };
    const body = picturesOf(g).shown(at, seaTimeOf(g) + 1 / 60, () => undefined)!;
    const m = body.model;
    const bones = m.bones.length;
    const lod = metSkin(m);
    const p: Posed = { lod, scratch: createScratch(bones), mats: new Float32Array(bones * 12), at: new Float32Array(lod.verts * 3), morphs: morphOffsets(m, 0), unseen: unseenOf(m), shown: new Float32Array(m.parts.length) };
    body.lay(at.x, at.y, at.z, p.scratch, p.mats);
    lay(body.pose.morph, p);
    const hit = meets(m, p.mats, height / m.height, blow)!;
    const wound = facing(blow, hit).at;
    let near = Infinity;
    for (let o = 0; o < p.at.length; o += 3) near = Math.min(near, Math.hypot(p.at[o] - wound[0], p.at[o + 1] - wound[1], p.at[o + 2] - wound[2]));
    off.push(near);
    parts.add(m.parts[hit.part].name);
  }
  return { off: off.sort((x, y) => x - y), parts };
}

it.each(['azathoth', 'martins_beach_horror', 'father_dagon', 'great_ones', 'the_outsider'])('%s bleeds where its skin is', (key) => {
  const { off, parts } = wounds(key);
  expect(off.length, 'blows that found it').toBeGreaterThan(SIDES / 2);
  expect(off[off.length >> 1], 'half of them').toBeLessThan(NEAR);
  expect(off[off.length - 1], 'any of them').toBeLessThan(FAR);
  if (key === 'great_ones') expect([...parts], 'what he strikes is her gown, and not the leg within it').toContain('hem');
}, 60_000);
