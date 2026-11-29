/**
 * The book a tome is (2026-11-29, asked: "the tomes you can find in some boss rooms or secrets should get a cool looking animated tome-like
 * background as well like the notes, and also an animated 3d model"): what the game gives a tome, how its book moves, how it is held while
 * its page is read and shuts and goes when the page is put away, the sound of it, and the page it is read from.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DOCUMENTS, documentSkin } from '../src/data/documents';
import { PAPER_MODELS } from '../src/data/paperTuning';
import { TOME_SHUT } from '../src/data/tomeSounds';
import { isTome, TOME, TOME_MODELS } from '../src/data/tomeTuning';
import type { GameAudio } from '../src/render/audio/gameAudio';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { bookPose, HALF, leafLine, leafTurn, turnRate } from '../src/render/tomeKit';
import { createTomeViews } from '../src/render/tomeViews';
import { createGame } from '../src/systems/game';
import { spawnTome } from '../src/systems/insight';
import { place, steps } from './helpers';
import { render } from './soundRender';

function rig() {
  const spawned: ParticleSpec[] = [];
  const sounds: string[] = [];
  const audio = { recipe: (key: string) => (sounds.push(key), true) } as unknown as GameAudio;
  const particles = { spawn: (p: ParticleSpec) => void spawned.push(p), update() {} } as unknown as Particles;
  const g = createGame();
  for (const id of [...g.ecs.c.tome.keys()]) g.ecs.despawn(id); // (the arena has a tome of its own)
  const scene = new THREE.Scene();
  const views = createTomeViews(scene, g, { audio, particles });
  const baseline = scene.children.length; // the halos and the book kept below the world for the shaders' compile
  const own = new Set<THREE.Object3D>();
  scene.traverse((o) => own.add(o));
  let time = 0;
  const me = (): { x: number; z: number } => g.ecs.c.transform.get(g.player.id)!.pos;
  const tick = (seconds: number, reading: boolean): void => {
    for (let i = 0; i < Math.round(seconds * 60); i++) views.update((time += 1 / 60), reading, me());
  };
  const disposed = new Set<unknown>();
  const made = new Set<THREE.Material | THREE.BufferGeometry>();
  const watch = (): void => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (own.has(o) || !mesh.isMesh) return;
      made.add(mesh.material as THREE.Material);
      made.add(mesh.geometry);
    });
    for (const x of made) x.addEventListener('dispose', () => disposed.add(x));
  };
  return { g, scene, views, baseline, spawned, sounds, tick, watch, disposed, made };
}

const tome = { x: -6, z: 6, yaw: 0.4, name: 'Necronomicon', insight: 1 };
const note = { x: 6, z: 6, yaw: 1.1, name: 'Arkham Advertiser, October 2nd', insight: 0, note: true };

describe('what the game gives a tome', () => {
  it('is a model of its own that the figures do not draw, and is told from all else that lies in the world', () => {
    const { g } = rig();
    const model = (spec: Parameters<typeof spawnTome>[1]): string => g.ecs.c.model.get(spawnTome(g, spec))!;
    expect(TOME_MODELS.has(model(tome))).toBe(true);
    expect(PAPER_MODELS.has(model(tome))).toBe(false);
    for (const other of [note, { ...tome, vial: true }, { ...tome, echoes: 40 }, { ...tome, rounds: 6 }, { ...tome, weapon: 'sabre' }, { ...tome, oil: 2 }, { ...tome, keep: 'x' }]) {
      expect(TOME_MODELS.has(model({ ...other, name: 'Else' })), JSON.stringify(other)).toBe(false);
      expect(isTome(other), JSON.stringify(other)).toBe(false);
    }
    expect(isTome({})).toBe(true);
  });

  it('is read from an open book, every one of them, and a note still from its burnt paper', () => {
    const tomes = Object.values(DOCUMENTS).filter((d) => d.kind === 'tome');
    expect(tomes.length).toBeGreaterThan(20);
    for (const d of tomes) expect(documentSkin(d)).toBe('tome');
    expect(documentSkin({ kind: 'note', text: [] })).toBe('paper');
    expect(documentSkin({ kind: 'tome', text: [], skin: 'plain' })).toBe('plain');
  });
});

describe('how the book moves', () => {
  it('hangs open over its lectern, breathing, and opens a little wider and burns brighter while its page is read', () => {
    for (let t = 0; t < 30; t += 0.37) {
      const p = bookPose(t, 1.3);
      expect(p.y).toBeGreaterThan(1.3); // clear of the lectern's desk
      expect(Math.abs(p.y - TOME.hover)).toBeLessThanOrEqual(TOME.bob + 1e-9);
      expect(p.open).toBeGreaterThan(HALF * 0.6); // well open
      expect(p.open).toBeLessThan(HALF); // and never flat
      expect(p.ghost).toBe(0);
    }
    expect(bookPose(3, 0, 1).open).toBeGreaterThan(bookPose(3, 0, 0).open);
    expect(bookPose(3, 0, 1).glow).toBeGreaterThan(bookPose(3, 0, 0).glow);
  });

  it('turns its leaves one after another: each crosses from 0 to 1 and lies at rest between, never all at once at rest for long', () => {
    let [turning, most] = [0, 0];
    for (let t = 0; t < TOME.every * TOME.leaves * 2; t += 0.05) {
      const ps = Array.from({ length: TOME.leaves }, (_, k) => leafTurn(t, 0.4, k));
      for (const p of ps) expect(p === -1 || (p >= 0 && p < 1)).toBe(true);
      const up = ps.filter((p) => p >= 0).length;
      if (up) turning++;
      most = Math.max(most, up);
    }
    expect(turning / ((TOME.every * TOME.leaves * 2) / 0.05)).toBeGreaterThan(0.5); // a leaf is in the air more often than not
    expect(most).toBe(Math.ceil(TOME.turn / TOME.every)); // idle: one at a time
    expect(turnRate(1)).toBe(TOME.riffle);
    expect(turnRate(0)).toBe(1);
  });

  it('bends a turning leaf like paper: it leaves the right block\'s face, stands over the spine at the middle, settles on the left, and keeps its length', () => {
    const n = TOME.segments + 1;
    const line = new Float32Array(n * 2);
    const open = bookPose(0, 0).open;
    const tip = (p: number): [number, number] => (leafLine(p, open, 0.25, n, line), [line[(n - 1) * 2], line[(n - 1) * 2 + 1]]);
    const [x0, y0] = tip(0);
    expect(x0).toBeGreaterThan(0.2); // lying to the right
    expect(Math.atan2(y0, x0)).toBeCloseTo(HALF - open, 5); // on the block's face
    const [x1, y1] = tip(1);
    expect(x1).toBeCloseTo(-x0, 5);
    expect(y1).toBeCloseTo(y0, 5);
    const [xm, ym] = tip(0.5);
    expect(ym).toBeGreaterThan(y0); // lifted
    expect(xm).toBeGreaterThan(0); // its edge trails its root, which stands upright
    for (const p of [0, 0.2, 0.5, 0.8, 1]) {
      leafLine(p, open, 0.25, n, line);
      let len = 0;
      for (let i = 1; i < n; i++) len += Math.hypot(line[i * 2] - line[i * 2 - 2], line[i * 2 + 1] - line[i * 2 - 1]);
      expect(len).toBeCloseTo(0.25, 5);
    }
  });

  it('claps shut, turns its front board to the reader, lifts, spins and is dithered away', () => {
    const C = TOME.close;
    expect(bookPose(1, 0, 0, C.shut).open).toBeCloseTo(0, 5);
    expect(bookPose(1, 0, 0, C.shut).roll).toBeCloseTo(HALF, 5);
    expect(bookPose(1, 0, 0, C.shut).ghost).toBe(0); // shut before it begins to go
    expect(bookPose(1, 0, 0, C.total).ghost).toBe(1);
    expect(C.lag + C.dither).toBeLessThanOrEqual(C.total);
    expect(bookPose(1, 0, 0, C.total).y - bookPose(1, 0, 0, 0).y).toBeCloseTo(C.rise, 5);
    expect(bookPose(1, 0, 0, C.total).yaw).toBeCloseTo(C.spin, 5);
    let last = -1;
    for (let t = 0; t <= C.total; t += 0.05) {
      const g = bookPose(1, 0, 0, t).ghost;
      expect(g).toBeGreaterThanOrEqual(last);
      last = g;
    }
  });
});

describe('the book that hangs where a tome lies', () => {
  it('is built for a tome and for nothing else, with its lectern, from within reach', () => {
    const r = rig();
    spawnTome(r.g, tome);
    spawnTome(r.g, note);
    spawnTome(r.g, { ...tome, z: -6, name: 'Vial', vial: true });
    spawnTome(r.g, { ...tome, x: TOME.reach + 60, name: 'Far' });
    r.tick(0.1, false);
    expect(r.views.counts).toEqual({ standing: 1, held: 0, closing: 0 });
    expect(r.scene.children.length).toBe(r.baseline + 1);
    const root = r.scene.children[r.baseline];
    expect(root.userData.tome).toBe(tome.name);
    let meshes = 0;
    root.traverse((o) => void ((o as THREE.Mesh).isMesh && meshes++));
    expect(meshes).toBe(7); // the lectern, the spine, two boards, what is lit on each, the leaves
    expect(r.scene.children.find((c) => c.userData.warm)!.position.y).toBeLessThan(-1000);
  });

  it('moves: its leaves turn and its glyphs lift off it when the investigator is near, and not from afar', () => {
    const r = rig();
    spawnTome(r.g, tome);
    place(r.g, r.g.player.id, tome.x, tome.z + 4, 0);
    r.tick(0.1, false);
    const root = r.scene.children[r.baseline];
    let leaves: THREE.BufferGeometry | undefined;
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.geometry.getAttribute('position') as THREE.BufferAttribute).usage === THREE.DynamicDrawUsage) leaves = m.geometry;
    });
    const snap = (): number[] => [...(leaves!.getAttribute('position').array as Float32Array)];
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      r.tick(0.2, false);
      seen.add(snap().map((v) => v.toFixed(3)).join());
    }
    expect(seen.size).toBeGreaterThan(20); // the leaves are somewhere else nearly every look
    expect(r.spawned.filter((p) => p.shape === 'rune' || p.shape === 'eye').length).toBeGreaterThan(4);
    const far = rig();
    spawnTome(far.g, { ...tome, x: 0, z: 50 });
    place(far.g, far.g.player.id, 0, 50 - TOME.lifeReach - 8, 0);
    far.tick(3, false);
    expect(far.views.counts.standing).toBe(1);
    expect(far.spawned).toHaveLength(0);
  });

  it('goes on by the wall\'s clock while the world stands still for its page: it riffles and burns brighter, and lets no glyph go (Codex on PR #333)', () => {
    const spawned: ParticleSpec[] = [];
    const g = createGame();
    for (const id of [...g.ecs.c.tome.keys()]) g.ecs.despawn(id);
    const scene = new THREE.Scene();
    let wall = 0;
    const views = createTomeViews(scene, g, { audio: { recipe: () => true } as unknown as GameAudio, particles: { spawn: (p: ParticleSpec) => void spawned.push(p), update() {} } as unknown as Particles }, () => wall);
    const me = (): { x: number; z: number } => g.ecs.c.transform.get(g.player.id)!.pos;
    spawnTome(g, tome);
    place(g, g.player.id, tome.x, tome.z - 0.8, 0);
    let time = 0;
    for (let i = 0; i < 30; i++) (wall += 1 / 60), views.update((time += 1 / 60), false, me());
    steps(g, 3); // taken up
    const root = scene.children.find((c) => c.userData.tome === tome.name)!;
    let leaves: THREE.BufferGeometry | undefined;
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.geometry.getAttribute('position') as THREE.BufferAttribute).usage === THREE.DynamicDrawUsage) leaves = m.geometry;
    });
    const snap = (): string => [...(leaves!.getAttribute('position').array as Float32Array)].map((v) => v.toFixed(3)).join();
    const before = spawned.length;
    const seen = new Set<string>();
    for (let i = 0; i < 120; i++) { // two seconds of reading: the render's time does not move, the wall's does
      wall += 1 / 60;
      views.update(time, true, me());
      seen.add(snap());
    }
    expect(views.counts.held).toBe(1);
    expect(seen.size).toBeGreaterThan(60); // its leaves riffle
    expect(spawned.length).toBe(before); // and nothing is born into the still world
    const still = snap();
    for (let i = 0; i < 30; i++) views.update(time, false, me()); // a world held still for another reason (a pause): the book stands with it
    expect(snap()).toBe(still);
  });

  it('is dropped at once, and what was made for it disposed, if it leaves the world without being read', () => {
    const r = rig();
    const id = spawnTome(r.g, tome);
    r.tick(0.1, false);
    r.watch();
    expect(r.made.size).toBeGreaterThan(5);
    r.g.ecs.despawn(id);
    r.tick(0.1, false);
    expect(r.views.counts).toEqual({ standing: 0, held: 0, closing: 0 });
    expect(r.scene.children.length).toBe(r.baseline);
    for (const x of r.made) expect(r.disposed.has(x)).toBe(true);
  });

  it('is held while its page is read, then shuts with its sound and a burst, is dithered out with its lectern, and is gone with all it was made of', () => {
    const r = rig();
    spawnTome(r.g, tome);
    r.tick(0.5, false);
    r.watch();
    place(r.g, r.g.player.id, tome.x, tome.z - 0.8, 0);
    steps(r.g, 3); // taken up: the thing is gone, and `Read` is told
    expect(r.g.ecs.c.tome.size).toBe(0);
    r.tick(0.1, true);
    expect(r.views.counts).toEqual({ standing: 0, held: 1, closing: 0 });
    r.tick(5, true); // for as long as the page is read
    expect(r.views.counts.held).toBe(1);
    expect(r.sounds).toEqual([]);
    r.tick(TOME.close.hold + 0.05, false);
    expect(r.views.counts).toEqual({ standing: 0, held: 0, closing: 1 });
    expect(r.sounds).toEqual(['tome:shut']);
    const before = r.spawned.length;
    r.tick(TOME.close.shut + 0.1, false);
    expect(r.spawned.length - before).toBeGreaterThanOrEqual(TOME.close.burst);
    const root = r.scene.children[r.baseline];
    r.tick(TOME.close.lag + TOME.close.dither * 0.5 - TOME.close.shut, false);
    let ghosts = 0;
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      expect((m.material as THREE.ShaderMaterial).uniforms.uGhost.value).toBeGreaterThan(0.2);
      ghosts++;
    });
    expect(ghosts).toBe(7); // the lectern goes with it
    r.tick(TOME.close.total, false);
    expect(r.views.counts).toEqual({ standing: 0, held: 0, closing: 0 });
    expect(r.scene.children.length).toBe(r.baseline);
    for (const x of r.made) expect(r.disposed.has(x)).toBe(true);
  });
});

describe('the sound of a tome shutting', () => {
  it('is heard, is not too loud, and is over before the book is gone', () => {
    const { peak, sec } = render(TOME_SHUT);
    expect(peak).toBeGreaterThan(-16);
    expect(peak).toBeLessThan(0);
    expect(sec).toBeLessThanOrEqual(TOME.close.total);
    for (const l of TOME_SHUT) expect((l.at ?? 0) + l.dur).toBeLessThanOrEqual(TOME.close.total);
    const clap = TOME_SHUT.find((l) => l.filter?.type === 'lowpass' && (l.at ?? 0) > 0.3)!;
    expect(clap.at).toBeCloseTo(TOME.close.shut, 1); // the clap falls as the boards meet
  });
});
