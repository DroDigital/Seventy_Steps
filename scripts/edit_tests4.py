from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)

(R / 'tests/farSites.test.ts').write_text('''/**
 * What stands farther out than a journey waits for (2026-12-28): the sites that touch none of the nine chunks about one are counted by themselves
 * (render/worldScene.ts `farther`), and how far a place keeps from the ground others have taken is told as before, sooner (world/sitePads.ts `clearOf`).
 */
import { describe, expect, it } from 'vitest';
import { createWorldScene } from '../src/render/worldScene';
import { worldLayout } from '../src/world/placements';
import { signPlace } from '../src/systems/checkpoints';
import { clearOf, padDistance } from '../src/world/sitePads';
import { WORLD } from '../src/data/tuning';

describe('the making of the world about an arrival', () => {
  it('tells what is near from what stands farther out, until both are made', () => {
    const { x, z } = signPlace('innsmouth_square').rest;
    const world = createWorldScene();
    expect([world.pending, world.waiting(x, z), world.farther(x, z)]).toEqual([0, 0, 0]); // (nothing is asked for yet)
    world.update(x, z, 0);
    const far = world.farther(x, z);
    expect(far).toBeGreaterThan(0);
    expect(world.waiting(x, z) + far).toBeLessThanOrEqual(world.pending); // (the rest are the chunks farther out)
    world.ensureNear(x, z);
    expect(world.waiting(x, z)).toBe(0);
    expect(world.farther(x, z)).toBe(far); // (none of them was made with what is near)
    for (let i = 0; world.pending > 0 && i < 4000; i++) world.update(x, z, 1000);
    expect([world.pending, world.farther(x, z)]).toEqual([0, 0]);
  }, 60_000);

  it('counts none of them near a place that only their mist reaches', () => {
    const { x, z } = signPlace('innsmouth_square').rest;
    const world = createWorldScene();
    world.update(x, z, 0);
    const away = x + WORLD.chunk * 40;
    expect(world.waiting(away, z)).toBe(0); // (nothing of that country is asked for)
    expect(world.farther(away, z)).toBeGreaterThanOrEqual(world.farther(x, z));
  }, 60_000);
});

describe('whether a place is clear of ground that is taken', () => {
  it('is what the distance to its edge says, for every place on the map and about each of them', () => {
    const { pads } = worldLayout();
    expect(pads.some((p) => p.kind === 'shape')).toBe(true);
    let [asked, clear] = [0, 0];
    for (const p of pads) {
      const [x, z] = p.kind === 'circle' ? [p.x, p.z] : p.kind === 'rect' ? [(p.rect.x0 + p.rect.x1) / 2, (p.rect.z0 + p.rect.z1) / 2] : [(p.shape.bounds.x0 + p.shape.bounds.x1) / 2, (p.shape.bounds.z0 + p.shape.bounds.z1) / 2];
      for (let i = 0; i < 48; i++) {
        const [way, out] = [i * 2.399963, (i % 12) ** 2 * 1.3];
        for (const m of [0, 1, 5, 14]) {
          const at = [x + Math.cos(way) * out, z + Math.sin(way) * out] as const;
          const is = padDistance(p, ...at) > m;
          if (clearOf(p, ...at, m) !== is) throw new Error(`${p.kind} at ${x}, ${z}: ${at} by ${m}`);
          asked++;
          if (is) clear++;
        }
      }
    }
    expect(asked).toBeGreaterThan(5000);
    expect(clear / asked).toBeGreaterThan(0.2);
    expect(clear / asked).toBeLessThan(0.9);
  });
});
''')

sub('tests/lampShadows.test.ts', [
('''import { LANTERN_CASTER, SOLID } from '../src/render/casterScene';
''', '''import { LANTERN_CASTER, SOLID, solidAhead } from '../src/render/casterScene';
'''),
])
p = R / 'tests/lampShadows.test.ts'
s = p.read_text().rstrip('\n') + '''

describe('what is drawn into the maps of a flame, asked for before the first is lit (2026-12-28)', () => {
  it('has normals and has none, alone and in a crowd: a program each', () => {
    const kinds = solidAhead().children.map((o) => {
      const m = o as THREE.Mesh;
      expect(m.material).toBe(SOLID);
      return `${o instanceof THREE.InstancedMesh ? 'a crowd' : 'one'} ${m.geometry.hasAttribute('normal') ? 'with' : 'without'} normals`;
    });
    expect(kinds.sort()).toEqual(['a crowd with normals', 'a crowd without normals', 'one with normals', 'one without normals']);
  });
});
'''
p.write_text(s)

sub('tests/shortcutViews.test.ts', [
('''import { createTexture } from '../src/render/worldMaterial';
''', '''import { doorParts, hingedLeaf } from '../src/render/doorShapes';
import { createTexture } from '../src/render/worldMaterial';
'''),
])
p = R / 'tests/shortcutViews.test.ts'
s = p.read_text().rstrip('\n') + '''

it('hangs nothing where a leaf has nothing to hang, so that no program is asked for as a door is met (2026-12-28)', () => {
  const looks = worldLayout().shortcuts.map((s) => shortcutLook(s.dungeon));
  for (const look of looks) {
    const parts = doorParts(look, 2, 3);
    for (const leaf of [parts.left, parts.right, {}]) {
      const hung = hingedLeaf(parts, leaf, 0.7);
      expect(hung.position.x).toBe(0.7);
      expect(hung.children).toHaveLength(Number('geo' in leaf && !!leaf.geo) + Number('glow' in leaf && !!leaf.glow));
      for (const mesh of hung.children) expect((mesh as THREE.Mesh).geometry.getAttribute('position').count).toBeGreaterThan(0);
    }
  }
});
'''
p.write_text(s)

p = R / 'tests/logo.test.ts'
s = p.read_text()
a = '''import { describe, expect, it } from 'vitest';
import { glitchAt'''
assert s.count(a) == 1
s = s.replace(a, '''import { afterEach, describe, expect, it, vi } from 'vitest';
import { LETTERS, SEVENTY } from '../src/render/deep/seventy';
import { glitchAt''')
s = s.rstrip('\n') + '''

describe('the lights that bring its fire (2026-12-28: render/deep/seventy.ts)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  /** A page whose letters are blocks: each as wide as its size says, and as high. */
  const page = (): void => {
    let size = 0;
    let ink = new Uint8ClampedArray(W * H * 4);
    const ctx = {
      set font(f: string) { size = Number(/(\\d+)px/.exec(f)![1]); },
      textBaseline: '', fillStyle: '',
      measureText: () => ({ width: size * 0.7 }),
      clearRect: () => void (ink = new Uint8ClampedArray(W * H * 4)),
      fillText(_: string, x: number, y: number) {
        for (let j = Math.round(y - size * 0.7); j < y; j++) for (let i = Math.round(x); i < x + size * 0.6; i++) ink[(j * W + i) * 4 + 3] = 255;
      },
      getImageData: () => ({ data: ink }),
      createImageData: () => ({ data: new Uint8ClampedArray(W * H * 4) }),
      putImageData: () => undefined,
    };
    const canvas = (): object => ({ style: {}, setAttribute: () => undefined, getContext: () => ctx, isConnected: true, getBoundingClientRect: () => ({ left: 100, top: 50, width: W * 2, height: H * 2 }) });
    vi.stubGlobal('document', { createElement: canvas, body: {}, hidden: false });
    vi.stubGlobal('MutationObserver', class { observe(): void { /* nothing moves here */ } });
    vi.stubGlobal('requestAnimationFrame', () => 0);
  };

  it('go to seventy places of their own, on the letters where the page has them, spread over the whole of each', async () => {
    page();
    vi.resetModules();
    const { wordmark } = await import('../src/ui/logo');
    const { letterOf } = await import('../src/render/deep/seventy');
    const spots = wordmark().spots();
    expect(spots).toHaveLength(SEVENTY);
    expect(new Set(spots.map((s) => `${s.x} ${s.y}`)).size).toBe(SEVENTY);
    for (let l = 0; l < LETTERS.length; l++) {
      const mine = spots.filter((_, i) => letterOf(i) === l);
      expect(mine).toHaveLength(LETTERS[l]);
      const [xs, ys] = [mine.map((s) => s.x), mine.map((s) => s.y)];
      const size = LOGO.words[l < LOGO.words[0].text.length ? 0 : 1].size;
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(size * 0.6); // (two CSS pixels to one of the letter's: from side to side)
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(size * 0.7);
      expect(Math.min(...ys)).toBeGreaterThan(50);
      expect(Math.max(...ys)).toBeLessThan(50 + H * 2);
    }
  });

  it('are there as the letter takes fire: the first of them just before it, none after', async () => {
    page();
    vi.resetModules();
    const { wordmark } = await import('../src/ui/logo');
    const { letterOf } = await import('../src/render/deep/seventy');
    const spots = wordmark().spots();
    const first = LOGO.words[0].text.length;
    for (let l = 0; l < LETTERS.length; l++) {
      const lit = l < first ? letterTime(0, l) : letterTime(1, l - first);
      const at = spots.filter((_, i) => letterOf(i) === l).map((s) => s.at);
      expect(Math.max(...at)).toBeLessThanOrEqual(lit + 0.05);
      expect(Math.min(...at)).toBeGreaterThan(lit - 0.25);
      expect(Math.min(...at)).toBeLessThan(lit);
    }
  });
});
'''
p.write_text(s)
