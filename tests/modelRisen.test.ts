/**
 * An arm of a body's own come up out of its marked ground (2026-12-22, Phase 17a; render/models/modelRisen.ts, data/creatureFx.ts
 * RISEN_ARMS): the star-spawn's `spawn_reach` pours one arm down between the stones, so what comes up is that arm, whole and in its own
 * skin, beside whoever stands on the spot and closing round them, never through them; it is gone before the arm is drawn out at its body.
 * Ghatanothoa (Phase 17b) carries his down through the floor for good, and sends up another to each mark. Cthulhu (Phase 17c) sends up his
 * spawn's, a ring of them to each mark.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { RISEN_ARMS } from '../src/data/creatureFx';
import { ENTITIES } from '../src/data/registry';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { createRisenArms, poseRisen, risenLife, risenUp, risesItself } from '../src/render/models/modelRisen';
import { MODEL_STEPS } from '../src/render/models/modelSteps';
import { SKIN_BONE, SKIN_HEADER, SKIN_MORPH, SKIN_PARTS } from '../src/render/shaders/skin';
import type { Game } from '../src/systems/components';
import { creatureModel, toCombatant } from '../src/systems/creatures';

const read = (id: string): CreatureModel => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${id}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const arms = Object.entries(RISEN_ARMS).flatMap(([id, arm]) => {
  const model = read(arm.of ?? id);
  return arm.parts.map((part) => ({ id, arm, part, model }));
});
const SPOT = { x: 5, y: 2, z: -3 };

/** The joints of the arm (and its tip) `age` seconds after it broke the stones at SPOT, its body toward `toward`. */
function line({ arm, part: name, model }: (typeof arms)[number], age: number, toward = 0.7, way = 1): [number, number, number][] {
  const part = model.parts.findIndex((p) => p.name === name);
  const s = createScratch(model.bones.length);
  poseRisen(model, part, arm, age, SPOT, toward, way, 1, s);
  return model.parts[part].bones.map((b) => [s.wp[b * 3], s.wp[b * 3 + 1], s.wp[b * 3 + 2]]);
}
const from = (p: readonly number[]): number => Math.hypot(p[0] - SPOT.x, p[2] - SPOT.z);

/** Whether its end is under the floor as it is carried in its fight's second phase: gone down through it for good. */
function carriedDown({ part, model }: (typeof arms)[number]): boolean {
  const idle = model.clips.get('idle@1');
  if (!idle) return false;
  const [pose, s, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
  sampleClip(idle, 0, pose);
  boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, mats, 0);
  const tip = model.anchors.find((n) => n.name === `${part}_tip`)!;
  const at = { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, tip.bone, tip.at, at);
  return at.y < 0;
}

/** A game in which one body, drawn as its model, may be the author of a mark. */
function world(id: string): { g: Game; burst: (look?: string) => void } {
  const heard: ((e: unknown) => void)[] = [];
  const g = {
    events: { on: (name: string, f: (e: unknown) => void) => void (name === 'Erupted' && heard.push(f)) },
    ecs: { c: { model: new Map([[7, creatureModel(id)]]), transform: new Map([[7, { pos: { x: 0, y: 2, z: 4 } }]]) } },
  } as unknown as Game;
  return { g, burst: (look = 'tentacle') => heard.forEach((f) => f({ at: SPOT, radius: 1.6, by: 7, look })) };
}

describe('an arm come up out of marked ground', () => {
  beforeAll(async () => { // (whose arms another sends up must be there to be drawn)
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', String(url).split('/').pop()!)))));
    await loadCreatureModels(Object.values(RISEN_ARMS).flatMap((a) => (a.of ? [a.of] : [])));
    vi.unstubAllGlobals();
  });

  it('is an arm its creature has, thinner than its own, and gone before the move that sent it is over, unless it is down through the floor for good', () => {
    expect(arms.length).toBeGreaterThan(0);
    for (const a of arms) {
      const { id, arm, part, model } = a;
      expect(model.parts.some((p) => p.name === part), id).toBe(true);
      expect(model.anchors.some((n) => n.name === `${part}_tip`), id).toBe(true);
      expect(arm.thin, id).toBeLessThan(1);
      expect(arm.tall, id).toBeLessThan(model.height);
      const sent = Object.entries(toCombatant(ENTITIES.find((d) => d.id === id)!).moves).filter(([, m]) => m.marks?.look === 'tentacle');
      expect(sent.length, id).toBeGreaterThan(0);
      for (const [name, m] of sent) expect(arm.of !== undefined || carriedDown(a) || m.marks!.frame + m.marks!.delay + risenLife(arm) * 60 < m.frames - 8, `${name}: ${part}`).toBe(true);
    }
  });

  it('comes up out of the stones and goes back under them', () => {
    for (const a of arms) {
      const top = (age: number): number => Math.max(...line(a, age).map((p) => p[1])) - SPOT.y;
      expect(risenUp(a.arm, 0)).toBe(0);
      expect(risenUp(a.arm, a.arm.life[0])).toBe(1);
      expect(top(0), a.id).toBeLessThan(0);
      expect(top(a.arm.life[0]), a.id).toBeGreaterThan((a.arm.tall * 2) / 3);
      expect(top(risenLife(a.arm)), a.id).toBeLessThan(0);
      for (let f = 0; f <= risenLife(a.arm) * 60; f++) expect(line(a, f / 60)[0][1], `${a.id}: its root stays under the stones, frame ${f}`).toBeLessThan(SPOT.y);
    }
  });

  it('keeps its length, breaks the stones beside the spot on its body’s side, and closes round it without ever going through it', () => {
    for (const a of arms) for (const way of [1, -1]) {
      const rest = a.model.parts.find((p) => p.name === a.part)!.bones.map((b) => a.model.bones[b].at);
      let round = 0;
      for (let f = 0; f <= risenLife(a.arm) * 60; f++) {
        const p = line(a, f / 60, 0.7, way);
        for (let i = 1; i < p.length; i++) {
          const own = Math.hypot(rest[i][0] - rest[i - 1][0], rest[i][1] - rest[i - 1][1], rest[i][2] - rest[i - 1][2]);
          expect(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]), `${a.id} joint ${i}, frame ${f}`).toBeCloseTo(own * a.arm.thin, 4);
        }
        expect(Math.atan2(p[0][0] - SPOT.x, p[0][2] - SPOT.z)).toBeCloseTo(0.7, 5);
        for (const q of p) expect(from(q), `${a.id}: clear of whoever stands there, frame ${f}`).toBeGreaterThan(0.48 * a.arm.beside);
        let turned = 0;
        for (let i = 1; i < p.length; i++) {
          const [b0, b1] = [Math.atan2(p[i - 1][0] - SPOT.x, p[i - 1][2] - SPOT.z), Math.atan2(p[i][0] - SPOT.x, p[i][2] - SPOT.z)];
          turned += Math.atan2(Math.sin(b1 - b0), Math.cos(b1 - b0));
        }
        round = Math.max(round, turned * way);
      }
      expect(round * (a.arm.many ?? 1), `${a.id}: how far round the spot it closes (or all that come up to it do)`).toBeGreaterThan(2.4);
      expect(from(line(a, a.arm.life[0], 0.7, way)[0])).toBeCloseTo(a.arm.beside, 5);
    }
  });

  it('its bones never snap from frame to frame', () => {
    for (const a of arms) {
      const part = a.model.parts.findIndex((p) => p.name === a.part);
      const [was, now] = [createScratch(a.model.bones.length), createScratch(a.model.bones.length)];
      for (let f = 1; f <= risenLife(a.arm) * 60; f++) {
        poseRisen(a.model, part, a.arm, (f - 1) / 60, SPOT, 0.7, 1, 1, was);
        poseRisen(a.model, part, a.arm, f / 60, SPOT, 0.7, 1, 1, now);
        for (const b of a.model.parts[part].bones) {
          const dot = Math.abs([0, 1, 2, 3].reduce((s, k) => s + was.wq[b * 4 + k] * now.wq[b * 4 + k], 0));
          expect((2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI, `${a.id} ${a.model.bones[b].name}, frame ${f}`).toBeLessThan(60);
        }
      }
    }
  });

  it('is drawn in a row of its own, every other part at the arm’s joint, in its body’s light; and only for a body drawn as its model', () => {
    for (const { id, arm, part: name, model } of arms.filter((a) => a.part === a.arm.parts[0])) {
      const { g, burst } = world(id);
      const risen = createRisenArms(g);
      const stride = (SKIN_HEADER + model.bones.length * SKIN_BONE.swollen) * 4;
      const rows = new Float32Array(stride).fill(9);
      const put = (): { rows: Float32Array; o: number } => ({ rows, o: 0 });
      const head = new Float32Array(16).map((_, i) => i + 1);
      risen.own(7, id, model, 'base', 1, head);
      burst();
      expect(risesItself(g, 7)).toBeUndefined();
      expect(risen.draw(1, put), 'drawn as its sprite: the deep’s tentacle rises').toBe(0);
      MODEL_STEPS.own.add(7);
      try {
        expect(risesItself(g, 7)).toBe(arm);
        burst('rift');
        expect(risen.draw(1, put), 'another look').toBe(0);
        burst();
        expect(risen.draw(1, put)).toBe(1);
        expect(risen.draw(1.2, put)).toBe(arm.many ?? 1);
        const part = model.parts.findIndex((p) => p.name === name);
        model.parts.forEach((_, p) => expect(rows[SKIN_PARTS.at * 4 + p]).toBe(p === part ? 0 : part + 1));
        expect([rows[0], rows[4], rows[5], rows[12], rows[13], rows[14]]).toEqual([0, 5, 6, SPOT.x, SPOT.y, SPOT.z]);
        for (let i = SKIN_MORPH.at * 4; i < SKIN_HEADER * 4; i++) expect(rows[i]).toBe(0);
        expect(rows.every(Number.isFinite)).toBe(true);
        expect(risen.draw(1 + risenLife(arm) + (arm.many ?? 1) * (arm.after ?? 0) + 0.01, put)).toBe(0);
        burst();
        risen.forget(new Set());
        expect(risen.draw(3, put), 'its body gone from the world').toBe(0);
      } finally {
        MODEL_STEPS.own.delete(7);
      }
    }
  });

  it('one that has several sends up another to each mark while the first is up', () => {
    for (const { id, arm, model } of arms.filter((a) => a.part === a.arm.parts[0] && a.arm.parts.length > 1 && !a.arm.many)) {
      const { g, burst } = world(id);
      const risen = createRisenArms(g);
      const drawn: Float32Array[] = [];
      const put = (): { rows: Float32Array; o: number } => {
        drawn.push(new Float32Array((SKIN_HEADER + model.bones.length * SKIN_BONE.swollen) * 4));
        return { rows: drawn[drawn.length - 1], o: 0 };
      };
      risen.own(7, id, model, 'base', 1, new Float32Array(16));
      MODEL_STEPS.own.add(7);
      try {
        for (const _ of arm.parts) burst();
        expect(risen.draw(1, put), id).toBe(arm.parts.length);
        const up = drawn.map((rows) => model.parts.findIndex((_, p) => rows[SKIN_PARTS.at * 4 + p] === 0));
        expect(up.map((p) => model.parts[p].name).sort(), id).toEqual([...arm.parts].sort());
      } finally {
        MODEL_STEPS.own.delete(7);
      }
    }
  });

  it('a ring of them goes round its mark the one way, and none passes through another', () => {
    const rings = arms.filter((a) => a.part === a.arm.parts[0] && a.arm.many);
    expect(rings.map((a) => a.id)).toEqual(['cthulhu']);
    for (const { id, arm, model } of rings) {
      const one = (k: number, age: number): [number, number, number][] => line({ id, arm, model, part: arm.parts[k % arm.parts.length] }, age - k * arm.after!, 0.7 + (k * 2 * Math.PI) / arm.many!, 1);
      let least = Infinity;
      for (let f = 0; f <= (risenLife(arm) + arm.many! * arm.after!) * 60; f += 2) {
        for (let k = 0; k < arm.many!; k++) {
          const [a, b] = [one(k, f / 60), one((k + 1) % arm.many!, f / 60)].map((l) => l.filter((p) => p[1] > SPOT.y)); // (above the stones)
          for (const p of a) for (const q of b) least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
        }
      }
      expect(least, `${id}: metres between two of them at their nearest`).toBeGreaterThan(0.45);
    }
  });

  it('sends up nothing of another’s whose model is not there: the deep’s tentacle rises', () => {
    const { g } = world('cthulhu');
    MODEL_STEPS.own.add(7);
    const arm = RISEN_ARMS.cthulhu as { of?: string };
    const of = arm.of;
    try {
      expect(risesItself(g, 7)).toBe(arm);
      arm.of = 'no_such_creature';
      expect(risesItself(g, 7)).toBeUndefined();
    } finally {
      arm.of = of;
      MODEL_STEPS.own.delete(7);
    }
  });
});
