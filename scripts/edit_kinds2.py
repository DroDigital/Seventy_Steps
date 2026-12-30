from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('src/render/kindsAhead.ts', [
('''import * as THREE from 'three';
import { DEPTH_ONLY, LAMP_CASTER, LANTERN_CASTER, SOLID } from './casterScene';
import { materialOf, nearAhead } from './displaceField';
import { createBloodPools } from './bloodPools';
import { createBodyTrails } from './bodyTrails';
''', '''import * as THREE from 'three';
import { FOG_THEMES } from '../data/fogThemes';
import { DEPTH_ONLY, LAMP_CASTER, LANTERN_CASTER, SOLID } from './casterScene';
import { materialOf, nearAhead } from './displaceField';
import { createBloodPools } from './bloodPools';
import { createBodyTrails } from './bodyTrails';
import { fogCurtain } from './bossFog';
'''),
('''import { createFxSheets } from './fxSheets';
''', '''import { createFxSheets } from './fxSheets';
import { footMesh } from './glassGround';
'''),
('''  aNearCut: 1, // what the near field has taken up
''', '''  aNearCut: 1, // what the near field has taken up
  aRim: 1, // the dark about a glass's foot
'''),
('''  // The crypt under Yaddith-Gho, whose stone holds the light of its fire.
''', '''  // The mist before a horror's door, and the dark about a glass's foot.
  yield* asksOf(fogCurtain({ x: 0, y: 0, z: 0, yaw: 0, width: 1, height: 1 }, Object.values(FOG_THEMES)[0]));
  yield* asksOf(footMesh([points(['position', 'uv', 'aRim'])])!);
  // The crypt under Yaddith-Gho, whose stone holds the light of its fire.
'''),
])
sub('tools/programs.mjs', [
('''  const { nearMaterial } = await import('/src/render/displaceField.ts');
''', '''  const { nearAhead } = await import('/src/render/displaceField.ts');
'''),
('''        if (m.userData?.nearRelief) for (const near of Object.values(nearMaterial(m))) group.push(Object.assign(o.clone(false), { material: near }));
''', '''        if (m.userData?.nearRelief && !m.name.endsWith(':lit')) group.push(...Object.values(nearAhead(m))); // (by the very meshes the near field draws it with)
'''),
])
sub('tests/kindsAhead.test.ts', [
('''describe('every kind of surface that stands in the world', () => {
  const asked = new Set<string>();
''', '''describe('every kind of surface that stands in the world', () => {
  const asked = new Set<string>();
  const late = (root: THREE.Object3D): string[] => {
    const missing = new Map<string, string>();
    for (const a of asksOf(root)) for (const w of wanted(a)) if (!asked.has(w)) missing.set(w, named(a));
    return [...new Set(missing.values())];
  };
'''),
('''    world.ensureNear(x, z);
    const late = new Map<string, string>();
    for (const a of asksOf(world.scene)) for (const w of wanted(a)) if (!asked.has(w)) late.set(w, named(a));
    expect([...new Set(late.values())]).toEqual([]);
  }, 60_000);
''', '''    world.ensureNear(x, z);
    expect(late(world.scene)).toEqual([]);
  }, 60_000);

  it('so is the mist before every horror\\'s door, whatever its weather, and the dark about the foot of a glass', () => {
    for (const theme of Object.values(FOG_THEMES)) expect(late(fogCurtain({ x: 1, y: 2, z: 3, yaw: 1, width: 5, height: 4, gate: true } as Parameters<typeof fogCurtain>[0], theme))).toEqual([]);
    const flask = footOf(new THREE.BoxGeometry(0.2, 0.4, 0.2), -0.2, null)!;
    expect(late(footMesh([flask])!)).toEqual([]);
  });
'''),
('''import { REGIONS } from '../src/data/regions';
''', '''import { FOG_THEMES } from '../src/data/fogThemes';
import { REGIONS } from '../src/data/regions';
import { fogCurtain } from '../src/render/bossFog';
import { footMesh, footOf } from '../src/render/glassGround';
'''),
])
