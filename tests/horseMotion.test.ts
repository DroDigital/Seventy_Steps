/** The modelled draft horse (docs/MOUNTS.md): its feet stand where they are put down, no leg is asked for more than it has, and nothing jumps. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { cyclesFor, gaitAt, legPhase } from '../src/systems/mountGait';
import { modelledHorse, type ModelledHorse } from '../src/render/draftHorseModel';
import { MountBuilder } from '../src/render/mountKit';
import { forgetMountModels, loadMountModels, mountModel } from '../src/render/mountModels';

const PLACE = { x: 0, z: 2.5 }, PIN = { x: 0, z: 0.52 };
const DT = 1 / 60;
const PACES = [1.2, 2.2, 3.4, 4.6, 5.8, 7, 8.6, 10.5];

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(`public/${url.replace(/^\//, '')}`))));
  await loadMountModels(['horse']);
  vi.unstubAllGlobals();
});
afterAll(forgetMountModels);

const horse = (): ModelledHorse => modelledHorse(new MountBuilder(), new THREE.Group(), mountModel('horse')!, PLACE, PIN);
const HOOFS = ['hoofFL', 'hoofFR', 'hoofHL', 'hoofHR'];

/** The toe of each foot in the mount's frame: a point of the hoof's own bone. */
function toes(h: ModelledHorse): THREE.Vector3[] {
  h.root.parent!.updateMatrixWorld(true);
  return HOOFS.map((n) => h.skin.bones[n].localToWorld(new THREE.Vector3(0, -h.skin.at[n][1], 0.072)));
}

describe('the modelled draft horse', () => {
  it('stands on four feet, and every bone is where the model has it', () => {
    const h = horse();
    h.update(0, 0, 0, 0);
    for (const t of toes(h)) expect(Math.abs(t.y)).toBeLessThan(0.012);
  });

  it('puts each foot down where it stays, at every pace, and never through the ground', () => {
    const report: string[] = [];
    for (const v of PACES) {
      const h = horse();
      let cycle = 0, slid = 0, low = 0, high = 0;
      let before: { at: THREE.Vector3[]; down: boolean[] } | null = null;
      for (let i = 0; i < 240; i++) {
        cycle += cyclesFor(v * DT, v);
        h.update(i * DT, cycle, v, 0);
        const g = gaitAt(v);
        const at = toes(h);
        const down = HOOFS.map((_, k) => legPhase(cycle, g.offsets[k]) < g.duty);
        if (before && i > 60) at.forEach((t, k) => {
          low = Math.min(low, t.y); high = Math.max(high, t.y);
          if (down[k] && before!.down[k]) slid = Math.max(slid, Math.hypot(t.x - before!.at[k].x, t.z - (before!.at[k].z - v * DT), t.y));
        });
        before = { at, down };
      }
      report.push(`${v}: ${g3(slid)} ${g3(low)} ${g3(high)}`);
      if (!process.env.HORSE_REPORT) expect(slid, `${v} m/s: metres a foot on the ground moves in a frame, or stands off it\n${report.join('\n')}`).toBeLessThan(0.02);
      expect(low).toBeGreaterThan(-0.015);
      expect(high).toBeLessThan(0.45);
    }
    if (process.env.HORSE_REPORT) console.log(report.join('\n'));
  });

  it('has no joint jump, through a start, a gallop, a turn and a halt', () => {
    const h = horse();
    const names = Object.keys(h.skin.bones).filter((n) => !n.startsWith('trace'));
    let cycle = 0, v = 0, worst = 0, which = '';
    let before: THREE.Quaternion[] | null = null;
    for (let i = 0; i < 900; i++) {
      const want = i < 60 ? 0 : i < 420 ? 10.5 : i < 660 ? 5 : 0;
      v += Math.max(-15 * DT, Math.min(8.2 * DT, want - v));
      cycle += cyclesFor(v * DT, v);
      const turn = i > 460 && i < 620 ? Math.min(1, (i - 460) / 20) : 0;
      h.update(i * DT, cycle, v, turn, undefined, turn * 0.33, { check: i > 660 && i < 720 ? 1 : 0, urge: 0 });
      const now = names.map((n) => h.skin.bones[n].quaternion.clone());
      if (before) now.forEach((q, k) => {
        const a = q.angleTo(before![k]);
        expect(Number.isFinite(a)).toBe(true);
        if (a > worst) [worst, which] = [a, `${names[k]} at frame ${i}, ${v.toFixed(1)} m/s`];
      });
      before = now;
    }
    if (process.env.HORSE_REPORT) console.log(worst, which);
    expect(worst, which).toBeLessThan(0.65); // radians a frame: a pastern let go of its load in a gallop is the quickest thing there is (0.57)
  });
});

const g3 = (x: number): string => x.toFixed(4);
