/**
 * The gulf about the Stairs of Slumber (2027-01-02; docs/SLUMBER.md): what hangs in it keeps off the stair, the walls and the vault of the roofed stairs go as one goes down and come back as one comes back, the
 * sculptures stand where there is something to stand on and are all there, and whoever climbs is held by the walls they no longer see, and by every parapet they do.
 */

import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createEventBus } from '../src/core/events';
import { GALLERY } from '../src/data/gallery';
import { along, GULF, riftOpen, shedAt, shownAt } from '../src/data/gulf';
import { DUNGEON, PLAYER, SLUMBER } from '../src/data/tuning';
import { createGulf, type Gulf } from '../src/render/gulf';
import { createSending, standsThere } from '../src/render/gulf/arrival';
import { block, walkedOf } from '../src/render/gulf/gallery';
import { galleryPlans } from '../src/render/gulf/galleryPlan';
import { gulfPlan, offLine, stairLine } from '../src/render/gulf/places';
import { statuesPlan } from '../src/render/gulf/statuesPlan';
import { ROOT_FRAG, WING_FRAG } from '../src/render/shaders/gulf';
import { archOver } from '../src/render/stairPiers';
import { asleepAt, goneAt, newelsOf } from '../src/render/stairNewels';
import { GULF_SCULPTS, loadSculpts, sculptOf } from '../src/render/wonders/sculpts';
import type { Game } from '../src/systems/components';
import type { GameEvents } from '../src/systems/gameEvents';
import { ABYSS, abyssOpening, inGulf } from '../src/world/abyssStair';
import { inCollider } from '../src/world/colliders';
import { roomPoint, type DoorLayout } from '../src/world/dungeonKit';
import { dungeonParts, partCollider, type BoxPart } from '../src/world/dungeonParts';
import { descentAt } from '../src/world/descent';
import { roomSetProps } from '../src/world/hallSet';
import { worldLayout } from '../src/world/placements';
import { propColliders } from '../src/world/props';
import { DIRS } from '../src/world/worldMap';

const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'slumber')!.layout;
const room = (id: string) => d.rooms.find((r) => r.def.id === id)!;
const plan = gulfPlan(d);
const galleries = galleryPlans(d);
const statues = statuesPlan(d, plan, galleries);

describe('the gulf of sleep', () => {
  it('is round every room of the stair but the temple at its head and the cavern', () => {
    expect(d.rooms.filter((r) => !r.def.gulf).map((r) => r.def.id)).toEqual(['threshold', 'cavern']);
    for (const r of d.rooms) if (r.def.gulf) expect(SLUMBER.holds[r.def.id], r.def.id).toBeDefined();
  });

  it('hangs nothing near the stair', () => {
    for (const o of [...plan.dreams, ...plan.spheres]) expect(offLine(plan.line, o)).toBeGreaterThan(GULF.clear + o.size);
    for (const s of statues) if (s.moves?.as === 'adrift') expect(offLine(plan.line, s), s.id).toBeGreaterThanOrEqual(GULF.beds.out[0]);
    expect(plan.dreams).toHaveLength(GULF.dreams.of);
    expect(plan.spheres).toHaveLength(GULF.spheres.of);
    expect(statues.filter((s) => s.moves?.as === 'adrift')).toHaveLength(GULF.beds.of);
  });

  it('opens by degrees: the cosmos from a little to all of it and back as the wood shuts it out, the rift only at the end', () => {
    expect(along(GULF.cosmos.seen, 0)).toBeCloseTo(GULF.cosmos.seen[0]![1], 6);
    expect(along(GULF.cosmos.seen, 1)).toBeCloseTo(GULF.cosmos.seen.at(-1)![1], 6);
    const most = Math.max(...GULF.cosmos.seen.map(([, k]) => k));
    for (const at of [0.45, 0.5, 0.6]) expect(along(GULF.cosmos.seen, at)).toBeCloseTo(most, 2);
    for (let s = 0; s <= 1; s += 0.01) for (const c of shedAt(s)) expect(c).toBeGreaterThan(0.04); // never so little that the steps are lost
    expect(riftOpen(0.45)).toBe(0);
    expect(riftOpen(1)).toBe(1);
    expect(shownAt([0, 0.5, 2, 3], 0.25)).toBeCloseTo(0.5, 6);
  });
});

describe('the ways on between the places of the gulf', () => {
  const { parts } = dungeonParts(d);
  const solids = parts.filter((p): p is BoxPart => p.shape === 'box' && p.solid).map((p) => ({ p, c: partCollider(p) as { min: BoxPart['min']; max: BoxPart['max']; fall?: boolean } }));
  const inside = d.doors.filter((o) => o.b && inGulf(o.a, o.b));
  /** What is at a point `along` metres through a doorway (out of its first room), `across` from its middle and `up` over its floor, for a body so broad: the first that holds it, or that it falls through. */
  const at = (o: DoorLayout, across: number, along: number, up: number, broad = 0) => {
    const n = DIRS[o.side];
    const [x, y, z] = [o.x + n.x * along - n.z * across, o.level + up, o.z + n.z * along + n.x * across];
    const [bx, bz] = [Math.abs(n.z) * broad, Math.abs(n.x) * broad];
    const hit = solids.filter(({ c }) => x > c.min.x - bx && x < c.max.x + bx && y > c.min.y && y < c.max.y && z > c.min.z - bz && z < c.max.z + bz);
    return { held: hit.some(({ c }) => !c.fall), falls: hit.some(({ c }) => c.fall) };
  };
  const bridged = inside.filter((o) => o.a.def.kind === 'bridge' || o.b!.def.kind === 'bridge');

  it('are as broad as the stair, but on to the bridge, where a doorway stands as in any other place (2027-01-02: seven metres of it were open, and the deck is not two and a half)', () => {
    expect(bridged.map((o) => `${o.a.def.id}>${o.b!.def.id}`)).toEqual(['turn_1>span', 'span>turn_2']);
    for (const o of inside) expect(abyssOpening(o.a, o.b)?.width ?? DUNGEON.door, `${o.a.def.id}>${o.b!.def.id}`).toBe(bridged.includes(o) ? DUNGEON.door : DUNGEON.stairLane + 2 * ABYSS.rail);
    for (const o of bridged) for (let u = -7.9; u < 7.9; u += 0.1) {
      const beside = Math.abs(u) > DUNGEON.door / 2;
      if (Math.abs(Math.abs(u) - DUNGEON.door / 2) < 0.02) continue;
      for (const through of [-DUNGEON.wall / 2 + 0.01, 0, DUNGEON.wall / 2 - 0.01]) {
        for (const up of [0.2, 1, 3]) expect(at(o, u, through, up).held, `${u.toFixed(1)} across`).toBe(beside);
        expect(at(o, u, through, DUNGEON.lintel + 0.3).held, 'its lintel').toBe(true);
      }
    }
  });

  it('bring whoever goes straight on through the doorway on to the deck, and never past its side', () => {
    const r = PLAYER.radius;
    for (const o of bridged) {
      const out = o.b!.def.kind === 'bridge' ? 1 : -1; // toward the bridge
      const brink = DUNGEON.ledge + 0.1;
      let through = 0;
      for (let u = -7.9; u < 7.9; u += 0.05) {
        let held = false;
        for (let v = -1; v < brink && !held; v += 0.1) held = at(o, u, out * v, 1, r).held;
        if (held) continue;
        through++;
        expect(at(o, u, out * brink, 0.1).falls, `${u.toFixed(2)} m across: over the edge`).toBe(false);
      }
      expect(through, 'a body goes through').toBeGreaterThan(10);
      expect(at(o, DUNGEON.deck / 2 + 0.1, out * brink, 0.1).falls, 'beside the deck there is nothing').toBe(true);
    }
  });

  it('hold a body at every parapet it sees: none is walked through', () => {
    const rails = parts.filter((p): p is BoxPart => p.shape === 'box' && p.look === 'rail');
    expect(rails.length).toBeGreaterThan(100);
    for (const p of rails) {
      for (const x of [0.02, 0.5, 0.98]) for (const z of [0.02, 0.5, 0.98]) {
        const [px, pz] = [p.min.x + (p.max.x - p.min.x) * x, p.min.z + (p.max.z - p.min.z) * z];
        const y = p.max.y - 0.05;
        expect(solids.some(({ c }) => !c.fall && px > c.min.x && px < c.max.x && pz > c.min.z && pz < c.max.z && y > c.min.y && y < c.max.y), `${d.rooms[p.room]!.def.id} ${px.toFixed(1)}, ${pz.toFixed(1)}`).toBe(true);
      }
    }
    // and where a terrace's ends, a flight's begins, at the edge of the lane
    for (const o of inside) if (!bridged.includes(o)) for (const s of [-1, 1]) for (const v of [-0.3, 0.3]) {
      const flat = (v < 0 ? o.a : o.b!).def.kind !== 'stair';
      if (!flat) continue;
      expect(at(o, s * (DUNGEON.stairLane / 2 + 0.1), v, 0.6).held, `${o.a.def.id}>${o.b!.def.id}`).toBe(true);
      expect(at(o, s * (DUNGEON.stairLane / 2 - 0.1), v, 0.6).held, `${o.a.def.id}>${o.b!.def.id}`).toBe(false);
    }
    // and before the bridge it ends where the doorway's own unseen wall does: the gap one sees is the gap there is
    for (const o of bridged) {
      const [n, v] = [DIRS[o.side], o.b!.def.kind === 'bridge' ? -0.3 : 0.3]; // (in the turn, whose parapet it is)
      const seen = (u: number): boolean => rails.some(({ min, max }) => {
        const [x, z] = [o.x + n.x * v - n.z * u, o.z + n.z * v + n.x * u];
        return x > min.x && x < max.x && z > min.z && z < max.z;
      });
      for (const s of [-1, 1]) expect([seen(s * (DUNGEON.door / 2 + 0.1)), seen(s * (DUNGEON.door / 2 - 0.1))], `${o.a.def.id}>${o.b!.def.id}`).toEqual([true, false]);
    }
  });
});

describe('the roofed stairs (data/gallery.ts)', () => {
  it('are whole where they begin, and none of their stones is left at their end', () => {
    expect(galleries).toHaveLength(GALLERY.halls.length);
    for (const g of galleries) {
      expect(g.stones.length).toBeGreaterThan(300);
      for (const s of g.stones) {
        expect(s.from, 'a stone begins to go before one is under it').toBeGreaterThanOrEqual(0);
        if (s.from === Infinity) expect(s.z - g.z, 'what never goes is let into the rock').toBeLessThan(g.def.whole + 1);
        else if (s.kind !== 'rib') expect(s.from + s.takes, 'it is there still when one has left it').toBeLessThan(g.long + 60);
      }
      expect(Math.min(...g.stones.map((s) => s.from))).toBeGreaterThan(0);
    }
  });

  it('leaves the lane and the rails clear', () => {
    for (const g of galleries) for (const s of g.stones) {
      const y = g.y + g.slope * (s.z - g.z);
      const reach = Math.hypot(s.x - g.x, Math.max(0, s.y - (y + GALLERY.spring)));
      if (s.y > y + ABYSS.railHeight) expect(reach + s.size[0] / 2 + 0.05, `${s.kind}`).toBeGreaterThan(GALLERY.inner - GALLERY.rib.proud - 0.4);
    }
  });

  it('knows how far one has walked, on it, before it and beneath it', () => {
    for (const g of galleries) {
      const at = (q: number) => walkedOf(g, { x: g.x, y: g.y + g.slope * q, z: g.z + q });
      expect(at(0)).toBeCloseTo(0, 6);
      expect(at(g.long / 2)).toBeCloseTo(g.long / 2, 6);
      const gate = room('deeper');
      expect(walkedOf(g, { x: gate.x, y: gate.level, z: gate.z })).toBeGreaterThan(g.long); // (the stair comes back beneath it: it is still gone)
    }
  });

  it('is laid of whole blocks, every face of them outward', () => {
    const geo = block();
    const [p, n] = [geo.getAttribute('position'), geo.getAttribute('normal')];
    for (let i = 0; i < p.count; i += 3) {
      const mid = [0, 1, 2].map((k) => (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3);
      expect(mid[0]! * n.getX(i) + mid[1]! * n.getY(i) + mid[2]! * n.getZ(i)).toBeGreaterThan(0.3);
    }
  });
});

describe('the sculptures of the stairs', () => {
  it('are all baked, and every one that is loaded has its place', () => {
    for (const id of GULF_SCULPTS) expect(existsSync(`public/wonders/${id}.s7m`), id).toBe(true);
    const used = new Set(statues.map((s) => s.id));
    for (const id of GULF_SCULPTS) if (id !== 'oak_root' && id !== 'laughing_wing') expect(used.has(id), id).toBe(true);
  });

  it('has the temple front round the doorway, none of it across the way', () => {
    const [front] = statues.filter((s) => s.id === 'temple_front');
    const flight = room('light_2');
    expect(front!.cut!).toBeLessThan(flight.z + flight.half + 0.5); // within the cavern's wall: none of it comes out on the other side
    expect(1.5 * front!.size[0]).toBeGreaterThan(1.6); // its doorway is as wide as the doorway (half of 3.2 m)
    expect(6 * front!.size[1]).toBeGreaterThan(3.4); // and higher
  });

  it('has the lamp-bearers fall asleep on the way down, and the last of them gone', () => {
    const flights = d.rooms.filter((r) => r.def.kind === 'stair');
    const all = flights.map((r) => newelsOf(d, r));
    expect(all[0]!.every((o) => o.kind !== 'asleep')).toBe(true);
    const share = (of: typeof all): number => of.flat().filter((o) => o.kind === 'asleep').length / Math.max(1, of.flat().filter((o) => o.kind !== 'bearer').length);
    expect(share(all.slice(2, 5))).toBeLessThan(share(all.slice(9)));
    expect(all.slice(0, 4).flat().length).toBeGreaterThan(all.slice(-4).flat().length * 1.3);
    expect([asleepAt(0), asleepAt(0.6), goneAt(0.4)]).toEqual([0, 1, 0]);
    for (const o of all.flat()) if (o.kind === 'asleep') expect(o.lit).toBe(false);
  });

  it('holds the stair up as far as anything does', () => {
    const titans = statues.filter((s) => s.id === 'stair_titan');
    expect(titans).toHaveLength(3);
    expect(statues.filter((s) => s.id === 'great_hand')).toHaveLength(4);
    const landing = room('landing_1');
    expect(titans.some((t) => Math.hypot(t.x - landing.x, t.z - landing.z) < 0.1)).toBe(true);
    for (const id of ['span', 'deep_8', 'deep_9', 'deep_10']) expect(SLUMBER.holds[id]).toBe('nothing');
  });

  it('breaks the arches over the flights the more the farther down', () => {
    const left = (share: number): number => { const a = archOver(share, 3)!; return a.left + a.right; };
    expect(archOver(0.1, 2)).toBeNull();
    expect(left(0.1)).toBe(2);
    expect(left(0.9)).toBeLessThan(1.2);
  });

  it('goes by the stair\'s own line', () => {
    const line = stairLine(d);
    expect(line).toHaveLength(d.rooms.length * 2);
    for (let i = 1; i < line.length; i++) expect(line[i]!.y).toBeLessThanOrEqual(line[i - 1]!.y + 1e-6);
  });
});

describe('what was sculpted for the stairs comes before whoever does (2027-01-02)', () => {
  const pos = { x: 0, y: 0, z: 0 };
  const events = createEventBus<GameEvents>();
  const g = { player: { id: 1 }, ecs: { c: { transform: new Map([[1, { pos }]]) } }, events } as unknown as Game;
  const scene = new THREE.Scene();
  const eye = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500);
  let gulf: Gulf;
  let time = 100;
  let asked: string[] = [];
  let lost: ReadonlySet<string> = new Set();
  let held: Promise<void> | null = null;
  let dreamsCome: (() => void) | null = null; // the half-made dreams' picture has been read

  const stand = (id: string, u = 0, v = 0): void => {
    const r = room(id);
    const p = roomPoint(r, u, v);
    Object.assign(pos, { x: p.x, y: r.level, z: p.z });
    eye.position.set(p.x, r.level + 1.7, p.z);
    eye.updateMatrixWorld();
  };
  const away = (): void => void Object.assign(pos, { x: 0, y: 0, z: 0 });
  const meshes = (): THREE.Mesh[] => gulf.group.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh);
  const look = (dt = 1 / 60): void => gulf.update(eye, (time += dt));
  const rockStands = (): boolean => meshes().filter((m) => m.renderOrder === -30).every((m) => m.visible);
  const drawnOf = (m: THREE.Mesh): number => ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : (m.geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? (m.geometry as THREE.InstancedBufferGeometry).instanceCount : 1);
  /** The picture drawn as the card would: what went to it in it, and was drawn with (of which there is at least one: a driver builds a program only then). */
  const draw = (): Set<THREE.Mesh> => {
    const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
    const drawn = new Set(gulf.group.visible ? meshes().filter((m) => m.visible && (!m.frustumCulled || view.intersectsObject(m))) : []);
    for (const m of drawn) m.onAfterRender(null!, null!, null!, null!, null!, null!);
    return new Set([...drawn].filter((m) => drawnOf(m) > 0));
  };

  beforeAll(() => {
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((_url, come) => {
      const picture = new THREE.Texture<HTMLImageElement>();
      dreamsCome = () => come?.(picture);
      return picture;
    });
    gulf = createGulf(scene, g, () => undefined);
  });
  afterEach(() => void (held = null));
  const files = (): void => {
    vi.stubGlobal('createImageBitmap', async () => ({ width: 4, height: 4, close: () => undefined }));
    vi.stubGlobal('fetch', async (url: string) => {
      const id = /wonders\/(\w+)\.s7m/.exec(url)![1]!;
      asked.push(id);
      if (held) await held;
      if (lost.has(id)) return new Response(null, { status: 404 });
      return new Response(Uint8Array.from(readFileSync(`public/wonders/${id}.s7m`)).buffer);
    });
  };

  it('and where one has not been read, the stone it is to be cut of stands within what holds a body off', () => {
    stand('cavern');
    look();
    const uncut = meshes().find((m) => m.name === 'uncut') as THREE.InstancedMesh;
    const blocks = statues.filter((s) => s.block);
    expect(new Set(blocks.map((s) => s.id))).toEqual(new Set(['slumber_priest_nasht', 'slumber_priest_kaman', 'slumber_sphinx', 'dreamer_king', 'dreamer_lady', 'dreamer_clerk', 'fire_bearer'].filter((id) => statues.some((s) => s.id === id))));
    expect(uncut.visible).toBe(true);
    expect(uncut.count).toBe(blocks.length);
    const { parts } = dungeonParts(d);
    const solids = [...d.rooms.flatMap((r) => roomSetProps(`slumber/${r.def.id}`, r, parts).flatMap((p) => propColliders(p))), ...parts.filter((p) => p.solid && p.shape === 'cyl').map(partCollider)];
    const [m, p] = [new THREE.Matrix4(), new THREE.Vector3()];
    for (let i = 0; i < uncut.count; i++) {
      uncut.getMatrixAt(i, m);
      for (const x of [-0.49, 0.49]) for (const y of [-0.49, 0.49]) for (const z of [-0.49, 0.49]) {
        p.set(x, y, z).applyMatrix4(m);
        expect(solids.some((c) => inCollider(c, p)), `${blocks[i]!.id} at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`).toBe(true);
      }
    }
  });

  it('the programs of all that is seen only farther down are there from the first step, read or not', () => {
    const made = new Set(meshes().map((m) => m.material as THREE.ShaderMaterial).map((m) => m.vertexShader + m.fragmentShader));
    for (const [name, shader] of [['the roots', ROOT_FRAG], ['the winged ones', WING_FRAG]] as const) expect([...made].some((code) => code.endsWith(shader)), name).toBe(true);
    for (const m of meshes()) for (const name of ['position', 'normal']) if (m.geometry.getAttribute('position').count === 0) expect(m.geometry.getAttribute(name), 'a program is made for a mesh with normals, or for one without').toBeDefined();
  });

  it('a journey there waits in the dark for them, so long and no longer, and a journey elsewhere does not', async () => {
    files();
    let free = (): void => undefined;
    held = new Promise((resolve) => (free = resolve));
    const done: string[] = [];
    await standsThere({ x: 0, y: 0, z: 0 });
    expect(asked).toEqual([]);
    const before = performance.now();
    expect(rockStands()).toBe(false);
    await standsThere(pos, 0.05);
    expect(performance.now() - before).toBeGreaterThan(40);
    expect(new Set(asked)).toEqual(new Set(GULF_SCULPTS));
    expect(rockStands(), 'the gulf\'s rock is laid to its end in the dark, whatever has not come, and though no frame was drawn meanwhile').toBe(true);
    const all = standsThere(pos, 60).then(() => void done.push('read'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(done).toEqual([]);
    lost = new Set(['slumber_sphinx']);
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    free();
    await loadSculpts(GULF_SCULPTS);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(done, 'the dreams\' picture has not come yet').toEqual([]);
    dreamsCome!();
    await all;
    expect(asked, 'each asked for once, though two waited for it').toHaveLength(GULF_SCULPTS.length);
    expect(warned).toHaveBeenCalledTimes(1);
    for (const id of GULF_SCULPTS) expect(!!sculptOf(id), id).toBe(!lost.has(id));
    look();
    const uncut = meshes().find((m) => m.name === 'uncut') as THREE.InstancedMesh;
    expect(uncut.count, 'the stone of the one that could not be read').toBe(statues.filter((s) => s.id === 'slumber_sphinx').length);
  });

  it('one that could not be read is asked for again, and no other, as they walk into a gate that leads there and when they come', async () => {
    [asked, lost] = [[], new Set()];
    const toStairs = worldLayout().gates.filter((o) => {
      const to = worldLayout().gates.find((p) => p.id === o.to);
      return to && descentAt(to.x, 0, to.z) !== null;
    });
    expect(toStairs.length).toBeGreaterThan(0);
    const other = worldLayout().gates.find((o) => o.to && !toStairs.includes(o))!;
    events.emit('GateEntering', { gate: other.id, x: 0, z: 0, frames: 60 });
    expect(asked).toEqual([]);
    for (const o of toStairs) events.emit('GateEntering', { gate: o.id, x: 0, z: 0, frames: 60 });
    expect(asked).toEqual(['slumber_sphinx']);
    await loadSculpts(GULF_SCULPTS);
    expect(sculptOf('slumber_sphinx')).not.toBeNull();
    expect(asked).toEqual(['slumber_sphinx']);
  });

  it('the veil does not lift before: the journey waits for it, and only then is the picture drawn that sends it all to the card (and in the demo, which has no stairs, it waits for nothing)', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    const ready = main.slice(main.indexOf('const journeys = createJourneys('), main.indexOf('const intro: Intro'));
    expect(ready).toMatch(/Promise\.all\(\[[^\n]*__DEMO__ \? undefined : standsThere\(p\)\]\)\.then\(nextFrame\)\.then\(\(\) => pipeline\.warm\(scene, camera\)\)/);
  });

  it('what comes after that picture goes to the card one thing a picture, each of them once', () => {
    const sending = createSending();
    const all = [0, 1, 2, 3].map(() => new THREE.Mesh());
    const drawn = (m: THREE.Mesh): void => m.onAfterRender(null!, null!, null!, null!, null!, null!);
    const wanted = (of: THREE.Mesh[], come = false): boolean[] => {
      sending.next(come);
      return of.map((m) => sending.wants(m));
    };
    for (const come of [true, false]) expect(wanted(all.slice(0, 2), come), 'all there is, for as long as nothing has been drawn').toEqual([true, true]);
    all.slice(0, 2).forEach(drawn);
    expect(wanted(all)).toEqual([false, false, true, false]);
    expect(wanted(all), 'its turn is its own until it has been drawn').toEqual([false, false, true, false]);
    drawn(all[2]!);
    expect(wanted(all)).toEqual([false, false, false, true]);
    drawn(all[3]!);
    expect(wanted(all)).toEqual([false, false, false, false]);
    sending.forget();
    expect(wanted(all, true), 'and all of it again at the next coming, once the card has let it go').toEqual([true, true, true, true]);
  });

  const first = new Set<THREE.Mesh>();
  it('all of it goes to the card in the picture that nobody sees, and nothing goes down the stair that it has not had', () => {
    away();
    look();
    stand('threshold');
    look();
    for (const m of draw()) first.add(m);
    for (const m of meshes()) if (m.name !== 'uncut') expect(first.has(m), (m.material as THREE.Material).name || String(m.renderOrder)).toBe(true);
    look();
    expect(draw().size, 'and then only what there is to be seen').toBeLessThan(first.size / 2);
    const of = meshes().length;
    gulf.call();
    for (const r of d.rooms) for (let v = -r.half; v < r.half; v += 2) {
      stand(r.def.id, 0, v);
      look(0.5);
      for (const m of draw()) expect(first.has(m), r.def.id).toBe(true);
    }
    expect(meshes()).toHaveLength(of);
  });

  it('the card has its memory back once they have been gone a while, and has all of it again with the first picture of the next time', () => {
    const freed = new Set<unknown>();
    const note = (e: { target: unknown }): void => void freed.add(e.target);
    const skins = GULF_SCULPTS.map((id) => sculptOf(id)!.skin);
    for (const m of first) {
      m.geometry.addEventListener('dispose', note);
      (m.material as THREE.Material).addEventListener('dispose', note);
    }
    for (const s of skins) s.addEventListener('dispose', note);
    away();
    look();
    look(GULF.brought.kept - 1);
    expect(freed.size, 'not at once: they may come back').toBe(0);
    look(2);
    for (const s of skins) expect(freed.has(s), s.name).toBe(true);
    for (const m of first) expect(freed.has(m.geometry)).toBe(true);
    for (const m of first) expect(freed.has(m.material), 'its programs are kept, which take longer to make than to send').toBe(false);
    freed.clear();
    look(500);
    expect(freed.size, 'and once').toBe(0);
    eye.rotation.set(0, Math.PI, 0); // (with its back to the gulf's rock, which is sent none the less)
    stand('deep_9');
    look();
    const again = draw();
    for (const m of first) expect(again.has(m)).toBe(true);
    look();
    expect(draw().size).toBeLessThan(first.size);
  });
});
