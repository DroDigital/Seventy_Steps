/**
 * The bodies of those who wait at the places (tools/people/body.py; 2026-12-29): that each is there and whole at every distance, that both its soles
 * stand on the ground, and that a long coat hangs on bones of its own and never on a knee; that the cloth of one keeps off the ground and holds together
 * while its wearer goes down; and that whoever speaks is seen to speak (render/speakingNow.ts), and nobody else.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { createEventBus } from '../src/core/events';
import { loudCurve, voicedCurve } from '../src/core/pace';
import { BODY_JOINTS } from '../src/data/bodyJoints';
import { KEEP } from '../src/data/demoContent';
import { NPCS } from '../src/data/npcs';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { stirGown } from '../src/render/gown';
import { pose } from '../src/render/poses';
import { createSpeakingNow } from '../src/render/speakingNow';
import type { Game } from '../src/systems/components';
import { figureAssets } from '../tools/demo/assets';
import { STILL } from './figureSkinPoses';

const townsfolk = ['investigator', ...NPCS.filter((n) => !n.creature).map((n) => n.id)];
const ids = figureAssets(process.cwd(), false).filter((id) => !townsfolk.includes(id));
/** The names of the pictures a body wears, as the head of its file says them. */
function picturesOf(id: string): string[] {
  const file = readFileSync(join('public', 'people', `${id}.s7m`));
  const head = new TextDecoder('latin1').decode(file.subarray(0, 60_000));
  return [...head.matchAll(/"texture":\s*"([^"]+)"/g)].map(([, name]) => name);
}

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(join('public', url))).buffer));
  try {
    await loadFigureModels([...ids, 'morgan', 'peaslee']);
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000);

/** Whether a point is of what closes a skirt from below, in the dark of it: that may go with the shins, as hers does who sits in hers (on the cloth it would come up through her lap). */
function within(id: string, x: number, y: number, z: number): boolean {
  const [hem, wide, deep, ahead] = BODY_JOINTS[id]?.cloth?.rows.at(-1) ?? [0, 1, 1, 0];
  return y < hem + 0.15 && Math.hypot(x / wide, (z - ahead) / deep) < 0.75;
}

const levels = (f: Figure): THREE.Mesh[] => (f.skin!.mesh.parent as THREE.LOD).levels.map((l) => l.object as THREE.Mesh);

describe('the bodies of those who wait', () => {
  it('goes into the demo with whoever stands in the demo, and with nobody else', () => {
    const demo = figureAssets(process.cwd(), true);
    expect(demo.filter((id) => ids.includes(id))).toEqual(ids.filter((id) => (KEEP.placePeople as readonly string[]).includes(id)));
  });

  it.each(ids)('%s wears pictures of its own, and they are there', (id) => {
    const worn = picturesOf(id);
    expect(worn.length).toBeGreaterThan(0);
    for (const name of worn) {
      expect(name.startsWith(id), name).toBe(true);
      expect(existsSync(join('public', 'people', 'textures', `${name}.jpg`)), name).toBe(true);
    }
  });

  it.each(ids)('%s is whole at all three distances and stands on both soles', (id) => {
    const f = buildFigure(`npc:${id}`);
    const skin = f.skin!;
    expect(skin.fitted).toBe(true);
    let finer = Infinity;
    for (const mesh of levels(f)) {
      const g = mesh.geometry;
      const [at, on, much] = [g.getAttribute('position'), g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
      expect(g.index!.count).toBeLessThan(finer);
      finer = g.index!.count;
      const sole: Record<string, number> = { footR: Infinity, footL: Infinity };
      for (let i = 0; i < at.count; i++) {
        let sum = 0;
        let [cloth, leg] = [0, 0];
        for (let k = 0; k < 4; k++) {
          const [share, name] = [much.getComponent(i, k), skin.names[on.getComponent(i, k)]];
          sum += share;
          if (share > 0.01 && name.startsWith('cloth')) cloth += share;
          if (/^(knee|foot)/.test(name)) leg += share;
          if (share > 0.5 && name in sole) sole[name] = Math.min(sole[name], at.getY(i));
        }
        expect(Math.abs(sum - 1)).toBeLessThan(0.002);
        if (cloth > 0.5 && !within(id, at.getX(i), at.getY(i), at.getZ(i))) expect(leg, 'a coat hangs on no knee').toBeLessThan(0.2);
      }
      if (Number.isFinite(sole.footR + sole.footL)) expect(Math.abs(sole.footR - sole.footL), 'both soles at one height').toBeLessThan(0.02); // (one who ends at the hips has none)
    }
  });

  it.each(ids.filter((id) => BODY_JOINTS[id]?.cloth))('the cloth of %s holds together and keeps out of the ground while its wearer goes down and up', (id) => {
    const f = buildFigure(`npc:${id}`);
    const bones = f.skin!.names.flatMap((n, i) => (n.startsWith('cloth') ? [f.skin!.bones[i]] : []));
    expect(bones.length).toBeGreaterThan(0);
    const now = new THREE.Vector3();
    const last: THREE.Vector3[] = [];
    let [quickest, widest] = [0, 0];
    for (let n = 0; n < 60 * 12; n++) {
      const t = n / 60;
      const down = Math.max(0, Math.sin((t * Math.PI) / 4)) ** 2;
      pose(f, { ...STILL, time: t });
      f.body.position.y -= 0.42 * down;
      for (const [leg, knee] of [[f.legR, f.kneeR], [f.legL, f.kneeL]]) {
        leg.rotation.x = -1.35 * down;
        knee!.rotation.x = 2.1 * down;
      }
      f.root.updateMatrixWorld(true);
      stirGown(f, t, 1 / 60, () => 0);
      f.skin!.grip?.();
      bones.forEach((b, i) => {
        now.setFromMatrixPosition(b.matrixWorld);
        expect(Number.isFinite(now.x + now.y + now.z)).toBe(true);
        expect(now.y).toBeGreaterThan(-0.01);
        widest = Math.max(widest, Math.hypot(now.x - f.root.position.x, now.z - f.root.position.z));
        if (last[i] && n > 5) quickest = Math.max(quickest, now.distanceTo(last[i]));
        (last[i] ??= new THREE.Vector3()).copy(now);
      });
    }
    expect(quickest, 'metres in a step').toBeLessThan(0.08);
    expect(widest, 'metres from the middle: it falls about its wearer, and no fold of it is flung out like a wing').toBeLessThan(0.95);
  });
});

describe('whoever speaks is seen to speak', () => {
  /** Two seconds of a voice: four syllables a second, every third of them stressed; then nothing. */
  const voice = Float32Array.from({ length: 16000 * 3 }, (_, i) => {
    const t = i / 16000;
    if (t > 2) return 0;
    const syllable = Math.floor(t * 4);
    return (syllable % 3 === 1 ? 0.8 : 0.2) * Math.sin(Math.PI * ((t * 4) % 1)) * Math.sin(i * 0.4);
  });

  function spoken(who: string, act: 'read' | 'lounge', by: string, scene = false): { moves: number; hand: number } {
    const events = createEventBus() as unknown as Game['events'];
    const g = { events, player: { id: 0 }, cutscene: scene ? {} : null, ecs: { c: { transform: new Map([[0, { pos: { x: 0, y: 0, z: 3 } }]]) } } } as unknown as Game;
    const speaking = createSpeakingNow(g);
    const [f, still] = [buildFigure(`npc:${who}`), buildFigure(`npc:${who}`)];
    let [moves, hand] = [0, 0];
    for (let n = 0; n < 180; n++) {
      const t = n / 60;
      if (n === 3) events.emit('Speaking', { speaker: `npc:${by}`, text: '', rate: 1, seconds: 3, curve: voicedCurve(voice, 16000), loud: loudCurve(voice, 16000) });
      for (const one of [f, still]) pose(one, { ...STILL, act: { kind: act, k: 1 }, time: t });
      speaking.move(f, 1 as Entity, who, act, false, t, 1 / 60);
      moves = Math.max(moves, f.head.quaternion.angleTo(still.head.quaternion));
      hand = Math.max(hand, f.handR.quaternion.angleTo(still.handR.quaternion));
    }
    return { moves, hand };
  }

  it('moves the head of who speaks, and of nobody who does not', () => {
    expect(spoken('morgan', 'lounge', 'morgan').moves).toBeGreaterThan(0.03);
    expect(spoken('morgan', 'lounge', 'peaslee').moves).toBeLessThan(1e-6);
  });

  it('leaves the hand that holds the book where it is, and a scene to itself', () => {
    expect(spoken('peaslee', 'read', 'peaslee').hand).toBeLessThan(1e-6);
    expect(spoken('morgan', 'lounge', 'morgan', true).moves).toBeLessThan(1e-6);
  });
});
