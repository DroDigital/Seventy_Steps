import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:200])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
R='/home/user/Seventy_Steps/'
sub(R+'src/render/sight.ts', [
("""        land: picture ? createImageBitmap(picture, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : Promise.resolve(null),
""","""        land: picture ? createImageBitmap(picture, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : Promise.resolve(null),
"""),
("""  /** The picture of the land beyond it; null where there is none (the demo), or none yet. */
""","""  /** The picture of the land beyond it, its lowest row first, as the world's own window reads it; null where there is none (the demo), or none yet. */
"""),
])
sub(R+'tests/veilClock.test.ts', [
("""    const when: Record<string, number> = {};
    until(veil, () => veil.covered, () => {
      const s = stand()!;
      for (const what of ['stir', 'shut', 'come']) if (told.includes(what)) when[what] ??= nothing(s) ? s.long + LAST_FLIGHT * CLOSES[way].life : s.at;
    });
    const long = CLOSES_IN[way];
""","""    const when: Record<string, number> = {};
    const long = CLOSES_IN[way];
    until(veil, () => veil.covered, () => {
      const s = stand()!;
      for (const what of ['stir', 'shut', 'come']) if (told.includes(what)) when[what] ??= nothing(s) ? long + LAST_FLIGHT * CLOSES[way].life : s.at;
    });
"""),
])
sub(R+'tests/deepBetween.test.ts', [
("""const seen = (b: Between): number => Array.from({ length: SEVENTY }, (_, i) => head(b, i)[2]).filter((v) => v > 0).length;
""","""const seen = (b: Between): number => Array.from({ length: SEVENTY }, (_, i) => head(b, i)[2]).filter((v) => v > 0).length;
/** How many have come: into a gate's edge they are gone, and it is lit by so much. */
const came = (b: Between): number => (b.now.door ? Math.round(b.now.door.rim[0] * SEVENTY) : seen(b));
"""),
("""        const now = seen(b);
        expect(now).toBeGreaterThanOrEqual(before);
""","""        const now = came(b);
        expect(now).toBeGreaterThanOrEqual(before);
"""),
])
sub(R+'tools/veil_shots.page.js', [
("""import { GATE_FRAME } from '../src/data/gateFrames';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { openingOf } from '../src/render/portalOutline';
""","""import { GATE_FRAME } from '../src/data/gateFrames';
import { PORTAL } from '../src/data/portalTuning';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { openingOf } from '../src/render/portalOutline';
import { seenBeyond } from '../src/render/portalViews';
"""),
("""  const metreAt = (f, p) => (grid.h / 2) * f.projM.elements[5] / project(f, p)[2];
  /** How wide the gate is seen against its own width. */
  const wideAt = (f, p) => {
    const yaw = f.gate[3] ?? 0;
    const beside = (m) => project(f, [p[0] + Math.cos(yaw) * m, p[1], p[2] - Math.sin(yaw) * m])[0] * grid.w;
    return Math.abs(beside(0.5) - beside(-0.5)) / metreAt(f, p);
  };
""","""  /** The camera of a kept frame in the room of the gate it was taken by (src/render/sight.ts); one taken by none stands before it. */
  const eyeOf = (f) => {
    const focal = f.projM.elements[5] / 2;
    if (!f.gate) return { at: [0.4, 2.7, 4.6], turn: 0.08, tilt: -0.16, roll: 0, focal };
    const room = new THREE.Matrix4().makeRotationY(f.gate[3] ?? 0).setPosition(f.gate[0], f.gate[1], f.gate[2]).invert().multiply(new THREE.Matrix4().fromArray(f.camWorld));
    const turn = new THREE.Euler().setFromRotationMatrix(room, 'YXZ');
    return { at: [room.elements[12], room.elements[13], room.elements[14]], turn: turn.y, tilt: turn.x, roll: turn.z, focal };
  };
  /** The gate's window as it is `t` seconds into a walk of `walk` (src/render/portalViews.ts). */
  const paneAt = (t, walk) => ({ time: (t) + 40, turn: 3 + 0.26 * t + (1.4 * 0.7 * t * t) / walk, wake: 1, flare: Math.min(1.4, (t / walk) * 1.4), touch: t * PORTAL.touch, body: [0, 1.1, 0.6] });
"""),
("""        deep.gate({ ...openingOf(frameOf), corners: GATE_OPENING[frameOf] });
        const picture = o.blind ? null : await createImageBitmap(await (await fetch(`/gates/${o.gate ?? 'hub_antarctic'}.webp`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
""","""        deep.gate({ ...openingOf(frameOf), corners: GATE_OPENING[frameOf] }, seenBeyond(o.gate ?? 'hub_antarctic'));
        const picture = o.blind ? null : await createImageBitmap(await (await fetch(`/gates/${o.gate ?? 'hub_antarctic'}.webp`)).blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
"""),
("""gate: way === 'gate' ? { corners: GATE_OPENING[frameOf], metre: from.gate ? metreAt(from, heartOf(from)) : 30, wide: from.gate ? wideAt(from, heartOf(from)) : 1, walk: o.walk ?? 1.2 } : undefined };
""","""gate: way === 'gate' ? { corners: GATE_OPENING[frameOf], eye: eyeOf(from), pane: paneAt(0, o.walk ?? 1.2) } : undefined };
"""),
("""      for (let at = 0; at < t - 1e-6; at += 1 / 60) {
""","""      for (let at = 0; at < t - 1e-6; at += 1 / 60) {
        if (way === 'gate' && at < closes) between.mouth(eyeOf(from), paneAt(at, o.walk ?? 1.2));
        if (way === 'gate' && at >= lifts && to.gate) between.mouth(eyeOf(to));
"""),
])
