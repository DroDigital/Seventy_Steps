/** The places the bosses are fought in (2026-12-25): their looks, their great lights (data/keyLights.ts) and their raised roofs (data/hallVaults.ts). */

import { describe, expect, it } from 'vitest';
import { COURT_LOOKS } from '../src/data/courtLooks';
import { HALL_LOOKS } from '../src/data/hallLooks';
import { HALL_VAULTS } from '../src/data/hallVaults';
import { KEY, STAGE_LIGHTS } from '../src/data/keyLights';
import { DUNGEON, LANTERN } from '../src/data/tuning';
import { ANOMALY_HUES, hexToRgb, luma, rgbToHsv } from '../src/render/palette';
import { beamShare, keysAbout, stageKeys, stageLit, stageShare } from '../src/render/keyLights';
import { runsPast } from '../src/render/lightShafts';
import { shapeOf, vaultOf, vaultPieces } from '../src/render/vaults/vaultPieces';
import { bossStages, stageAbout } from '../src/world/bossStages';
import { floorRange, kitOfRoom, roomAt, roomPoint } from '../src/world/dungeonKit';
import { partCollider } from '../src/world/dungeonParts';
import { worldLayout } from '../src/world/placements';

const hueGap = (a: number, b: number): number => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
const reads = (c: readonly [number, number, number]): boolean => {
  const [h, s, v] = rgbToHsv(c);
  return s > 0.3 && v > 0.08 && ANOMALY_HUES.some((a) => hueGap(h, a) < 0.1);
};
const OWN = 'ghatanothoa'; // his hall is lit and drawn by its own hand (render/yaddithGho/)
const stages = bossStages();
const halls = stages.filter((s) => s.kind === 'hall' && s.boss !== OWN);

describe('a shaft of light in the air of one', () => {
  it('runs on past its foot until the whole of it has met a level floor there (2026-12-28: 44 of the 48 ended in the air, their pools cut in two)', () => {
    const shafts = Object.entries(STAGE_LIGHTS).flatMap(([boss, l]) => (l.shafts ?? []).map((s) => ({ boss, s })));
    expect(shafts.length).toBeGreaterThan(__DEMO__ ? 5 : 40);
    for (const { boss, s } of shafts) {
      const [x, z, y] = [0, 1, 2].map((i) => s.to[i] - s.from[i]);
      const len = Math.hypot(x, z, y);
      const past = runsPast(s);
      const wide = s.ends / 2 + ((s.ends - s.wide) / 2) * (past / len); // half across, at its end
      const highest = s.to[2] + (y / len) * past + wide * (Math.hypot(x, z) / len); // the top of its last ring
      expect(highest, `${boss}: ${s.from.join(',')} to ${s.to.join(',')}`).toBeLessThan(s.to[2]);
      expect(past, boss).toBeLessThan(len);
    }
  });
});

describe('the place a boss is fought in', () => {
  it('has a frame of its own: the way in behind, the far side ahead, as its room\'s', () => {
    for (const s of stages) {
      const [ahead, right] = [s.at(0, 5), s.at(5, 0)];
      expect((ahead.x - s.mid.x) * s.ahead.x + (ahead.z - s.mid.z) * s.ahead.z, s.boss).toBeCloseTo(5);
      expect((right.x - s.mid.x) * s.ahead.x + (right.z - s.mid.z) * s.ahead.z, s.boss).toBeCloseTo(0);
      expect(s.gap(s.mid), s.boss).toBeLessThan(0);
      expect(stageAbout(s.mid, 1)?.boss).toBe(s.boss);
      if (s.room) expect(s.at(3, -7)).toMatchObject(roomPoint(s.room, 3, -7));
    }
  });

  it('has a look and great lights of its own, every one but the hall that has its own hand', () => {
    for (const s of stages) {
      if (s.boss === OWN) {
        expect(STAGE_LIGHTS[OWN]).toBeUndefined();
        expect(HALL_VAULTS[OWN]).toBeUndefined();
        continue;
      }
      expect((s.kind === 'hall' ? HALL_LOOKS : COURT_LOOKS)[s.boss], `${s.boss}: its look`).toBeDefined();
      const keys = STAGE_LIGHTS[s.boss]?.keys ?? [];
      expect(keys.length, `${s.boss}: its lights`).toBeGreaterThanOrEqual(2);
      for (const k of keys) {
        if (k.ends !== undefined) expect(k.to, `${s.boss}: only a beam has an end`).toBeDefined();
        const [u, v, h] = k.to ?? [k.at[0], k.at[1], 0];
        const run = Math.hypot(k.at[0] - u, k.at[1] - v, k.at[2] - h);
        expect(k.at[2], `${s.boss}: a light shines down`).toBeGreaterThan(h);
        expect(run, `${s.boss}: one of its lights is out before it comes to what it lights`).toBeLessThan(0.55 * k.reach);
        expect(run, `${s.boss}: and is no light laid on the floor`).toBeGreaterThan(1);
      }
    }
  });

  it('is a pool of light where the fight is, and dark about it (2026-12-27: they were as bright as a street, and had no horror in them)', () => {
    /** What the great lights give a floor at a place of the stage's own, as the world shader sums and eases them (shaders/common.ts lampLight), with nothing in their way. */
    const floorLit = (s: (typeof stages)[number], across: number, along: number): number => {
      const p = s.at(across, along, 0);
      const sum = [0, 0, 0];
      for (const spot of stageKeys(s)) {
        const k = spot.key!;
        const d = Math.hypot(spot.x - p.x, spot.y - p.y, spot.z - p.z);
        const win = Math.max(0, 1 - (d / k.reach) ** 4);
        const share = ((win * win) / (1 + LANTERN.decay * (1 - k.spared) * d * d)) * (k.edge > 0 ? beamShare(p, spot, { x: k.way.x, y: k.way.z, z: k.edge }) : 1) * (0.08 + 0.92 * Math.max(0, (spot.y - p.y) / d));
        k.colour.forEach((c, i) => (sum[i] += c * share));
      }
      return luma(sum as [number, number, number]) / (1 + 0.55 * Math.max(...sum));
    };
    for (const s of stages.filter((x) => x.boss !== OWN)) {
      const pool = floorLit(s, 0, 0);
      expect(pool, `${s.boss}: the fight's middle is seen`).toBeGreaterThan(0.45);
      expect(pool, `${s.boss}: and is no noon`).toBeLessThan(1.15);
      if (s.reach < 12) continue; // (the pit's thing has a cell no wider than the pool)
      expect(floorLit(s, 0, -0.75 * s.reach), `${s.boss}: the way in lies in the dark`).toBeLessThan(0.45 * pool);
    }
  });

  it('is lit in no colour the isolation takes for an anomaly', () => {
    for (const [boss, { keys, shafts = [] }] of Object.entries(STAGE_LIGHTS)) for (const { tone } of [...keys, ...shafts]) expect(reads(hexToRgb(tone)), `${boss}: ${tone}`).toBe(false);
    for (const [boss, { panes = [], eye }] of Object.entries(HALL_VAULTS)) for (const c of [...panes.map((p) => p.glass), ...(eye ? [eye.glass] : [])]) expect(reads(c), `${boss}: ${c}`).toBe(false);
    for (const [boss, { look }] of Object.entries(COURT_LOOKS)) {
      for (const [what, c] of [['ambient', look.ambient], ['moon', look.moon], ['horizon', look.horizon], ['zenith', look.zenith], ['far', look.far]] as const) expect(reads(c), `${boss}: ${what}`).toBe(false);
      expect(look.native, boss).toBeLessThan(0.8);
      expect(luma(look.grade[3]), boss).toBeGreaterThan(0.7);
    }
  });

  it('is dark from without: its lights come up as one comes to the door', () => {
    for (const kind of ['hall', 'court'] as const) {
      const [none, whole] = kind === 'hall' ? KEY.door : KEY.court;
      expect(stageShare(kind, none + 1)).toBe(0);
      expect(stageShare(kind, whole - 1)).toBe(1);
    }
    for (const s of stages.filter((x) => x.boss !== OWN)) {
      expect(keysAbout({ ...s.mid, y: s.mid.y + 1.6 }).length, s.boss).toBe(stageKeys(s).length);
      expect(keysAbout({ ...s.mid, y: s.mid.y + 60 }), s.boss).toEqual([]);
    }
  });

  it('is shut in by its walls where it has a roof: the street outside takes none of its light, and the room before it does (2026-12-25)', () => {
    let outside = 0;
    for (const s of halls.filter((x) => kitOfRoom(x.dungeon!, x.room!).roof !== 'open')) {
      for (let along = -s.reach; along <= s.reach; along += 4) for (const [u, v] of [[along, s.reach + 1.5], [along, -s.reach - 1.5], [s.reach + 1.5, along], [-s.reach - 1.5, along]] as const) {
        const p = s.at(u, v, 1.25);
        if (roomAt(s.dungeon!, p.x, p.z)) continue;
        outside++;
        expect(keysAbout(p), `${s.boss}: ${u}, ${v} from its middle`).toEqual([]);
      }
      const door = s.dungeon!.doors.find((o) => o.a === s.room || o.b === s.room)!;
      const before = door.a === s.room ? door.b! : door.a;
      const step = (by: number): { x: number; z: number } => ({ x: door.x + Math.sign(before.x - s.room!.x) * (Math.abs(before.x - s.room!.x) >= Math.abs(before.z - s.room!.z) ? by : 0), z: door.z + Math.sign(before.z - s.room!.z) * (Math.abs(before.z - s.room!.z) > Math.abs(before.x - s.room!.x) ? by : 0) });
      expect(stageLit(s, step(0.8)), `${s.boss}: at its door`).toBe(1);
      expect(stageLit(s, step(4)), `${s.boss}: four metres before it`).toBeCloseTo(0.5);
    }
    expect(outside).toBeGreaterThan(200);
  });
});

describe('the raised roof of a boss hall', () => {
  const roofed = halls.filter((s) => kitOfRoom(s.dungeon!, s.room!).roof !== 'open');

  it('is over every one that has a roof, and lets the lights down past the slab that keeps the lens in', () => {
    const dungeons = worldLayout().dungeons;
    for (const s of roofed) {
      expect(vaultOf(s.dungeon!, s.room!), s.boss).toBeDefined();
      const slab = dungeons.find((d) => d.layout === s.dungeon)!.parts.find((p) => p.room === s.room!.index && p.look === 'ceiling')!;
      expect(partCollider(slab), s.boss).toMatchObject({ lightPass: true, min: { y: floorRange(s.room!)[1] + DUNGEON.height - 0.05 } });
    }
  });

  it('leaves the walls no lower than they are, and closes to its crown', () => {
    for (const s of roofed) {
      const vault = vaultOf(s.dungeon!, s.room!)!;
      const shape = shapeOf(s.room!, vault);
      const e = shape.half - 0.01;
      let most = 0;
      for (let u = -e; u <= e; u += e / 24) for (let v = -e; v <= e; v += e / 24) {
        const h = shape.heightAt(u, v);
        expect(h, `${s.boss} at ${u.toFixed(1)}, ${v.toFixed(1)}`).toBeGreaterThanOrEqual(DUNGEON.height - 1e-6);
        most = Math.max(most, h);
      }
      expect(most, s.boss).toBeGreaterThan(8);
      expect(most, s.boss).toBeLessThanOrEqual(vault.crown + 1.7);
    }
  });

  it('is whole from below: a way up from anywhere in the hall meets it, from its seen side', () => {
    for (const s of roofed) {
      const made = vaultPieces(s.dungeon!, s.room!, [], kitOfRoom(s.dungeon!, s.room!), [0.5, 0.5, 0.5]);
      let step = made.next();
      while (!step.done) step = made.next();
      const faces: number[][] = [];
      for (const { geo } of step.value) {
        const p = geo.getAttribute('position').array;
        for (let i = 0; i < p.length; i += 9) faces.push([...p.slice(i, i + 9)]);
      }
      for (let k = 0; k < 60; k++) {
        const [u, v] = [Math.sin(k * 2.4) * Math.sqrt((k + 0.5) / 60) * (s.reach - 2), Math.cos(k * 2.4) * Math.sqrt((k + 0.5) / 60) * (s.reach - 2)];
        const at = s.at(u, v, 5.9);
        const over = faces.some((f) => {
          const [ax, , az, bx, , bz, cx, , cz] = f as [number, number, number, number, number, number, number, number, number];
          const [d1, d2, d3] = [(bx - ax) * (at.z - az) - (bz - az) * (at.x - ax), (cx - bx) * (at.z - bz) - (cz - bz) * (at.x - bx), (ax - cx) * (at.z - cz) - (az - cz) * (at.x - cx)];
          return d1 >= -1e-9 && d2 >= -1e-9 && d3 >= -1e-9 && d1 + d2 + d3 > 1e-6; // (wound to be seen from below)
        });
        expect(over, `${s.boss}: over ${u.toFixed(1)}, ${v.toFixed(1)}`).toBe(true);
      }
    }
  });
});
