from pathlib import Path
import re
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('src/ui/veil.ts', [('const OVER = 0.3; // seconds', 'export const OVER = 0.3; // seconds')])
p = R / 'tests/veilUnder.test.ts'
s = p.read_text()
i = s.index("  it('writes it with nothing the browser")
j = s.index("  it('tells the water how much is made")
s = s[:i] + '''  it('writes it with nothing the browser cannot go on drawing by itself, and shows it whether or not another frame comes', () => {
    const inked = (under?: Under): { frames: Frames; seen: string } => {
      made.length = 0;
      const veil = createVeil();
      veil.darken('KADATH', under);
      frame();
      return { frames: letters()[0]!.played[0]!.frames, seen: (document.body as unknown as Node).children.at(-1)!.style.opacity! };
    };
    const [alone, over] = [inked(), inked(water())];
    expect(alone.frames.every((f) => 'filter' in f)).toBe(true); // (a journey's name comes out of a blur, and with the dark's first frames, as ever)
    expect(alone.seen).toBe('0');
    expect(over.frames.some((f) => 'filter' in f)).toBe(false);
    expect(over.frames.map((f) => f.opacity)).toEqual([0, 1]);
    expect(over.seen).toBe('1');
  });

''' + s[j:]
p.write_text(s)

(R / 'tests/farFigures.test.ts').write_text('''/**
 * Whoever is too far off to be seen gets a figure as the frames have time for it, and an arena's gate is hung once its court stands about it
 * (2026-12-28): a world begun built every figure and hung every gate there is in its first frame.
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createActorViews } from '../src/render/actorViews';
import { createWorldGame } from '../src/systems/game';
import { goTo } from './worldHelpers';

const hung = vi.hoisted(() => [] as string[]);
vi.mock('../src/render/gateRig', () => ({ gateRig: (def: { door: { style: string } }) => (hung.push(def.door.style), null) }));
vi.mock('../src/render/modelKit', async (real) => ({ ...(await real<object>()), modelsReady: () => true }));
afterEach(() => vi.restoreAllMocks());

describe('the figures of a world begun', () => {
  it('are there at once where they can be seen, and come one by one farther off, until there is one for everybody', () => {
    const g = createWorldGame();
    const views = createActorViews(new THREE.Scene(), g);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const far = (id: number): boolean => {
      const { x, z } = g.ecs.c.transform.get(id)!.pos;
      return Math.hypot(x - me.x, z - me.z) > 100;
    };
    const drawn = (): number[] => [...views.figures()].map(([id]) => id);
    let late = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (late += 1)); // (each look at the clock is a millisecond: the budget is spent at once)
    views.update(1, 0, false, 2);
    const first = drawn();
    expect(first).toContain(g.player.id);
    expect(first.filter(far).length).toBeLessThan(4);
    const near = first.filter((id) => !far(id));
    expect(near.length).toBeGreaterThan(1);
    let before = first.length;
    for (let i = 0; i < 400; i++) {
      views.update(1, i / 60, false, 2);
      const now = drawn().length;
      if (now === before) break;
      expect(now - before).toBeLessThan(4);
      before = now;
    }
    expect(drawn().filter((id) => !far(id))).toHaveLength(near.length); // (all who can be seen had theirs from the first)
    const all = createActorViews(new THREE.Scene(), g);
    all.update(1, 0); // (nothing said of a budget: everyone at once)
    expect(drawn().sort((a, b) => a - b)).toEqual([...all.figures()].map(([id]) => id).sort((a, b) => a - b));
    expect(before).toBeGreaterThan(first.length + 20);
  }, 60_000);

  it('and those one comes to are there as one comes', () => {
    const g = createWorldGame();
    const views = createActorViews(new THREE.Scene(), g);
    let late = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (late += 1));
    views.update(1, 0, false, 0);
    const drawn = new Set([...views.figures()].map(([id]) => id));
    const [id] = [...g.ecs.c.npc.keys()].filter((k) => !drawn.has(k) && !g.ecs.c.dead.has(k)).slice(-1);
    const { x, z } = g.ecs.c.transform.get(id!)!.pos;
    goTo(g, x + 6, z);
    views.update(1, 0, false, 0);
    expect([...views.figures()].map(([k]) => k)).toContain(id);
  }, 60_000);
});

describe('the gate of an open arena', () => {
  it('is hung when its court has gone into the scene, not before, and once', async () => {
    const { createGateView } = await import('../src/render/gateViews');
    const { markCourt } = await import('../src/render/courtsBuilt');
    const { GATE_STYLES } = await import('../src/data/gateStyles');
    const [style] = Object.keys(GATE_STYLES);
    const def = { x: 10, z: 10, boxes: [], door: { style, y: 0, alongX: true, out: 1, height: 3, thick: 0.4 } };
    const g = { ecs: { c: { layer: new Map([[1, { shown: false, open: 0 }]]) } }, world: { ground: () => 0 } };
    const view = createGateView(new THREE.Scene(), g as never, 1, def as never, { audio: {}, particles: {} } as never);
    view.update(0, 0.016);
    expect(hung).toEqual([]);
    markCourt(style!, true);
    view.update(0, 0.016);
    view.update(0, 0.016);
    expect(hung).toEqual([style]);
    markCourt(style!, false);
  });
});
''')
sub('tests/figureModels.test.ts', [])
