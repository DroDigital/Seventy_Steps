import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:200])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
R='/home/user/Seventy_Steps/'
sub(R+'src/render/shaders/passage.ts', [
("""  vec2 head = fly(p0, a, r, w.b), tail = fly(p0, max(0.0, a - uStep), r, w.b);
""","""  vec2 head = fly(p0, a, r, w.b), tail = fly(p0, max(0.0, a - uStep), r, w.b);
  if (min(texelFetch(tWhen, clamp(ivec2(head), ivec2(0), ivec2(uSize) - 1), 0).a, texelFetch(tWhen, clamp(ivec2(tail), ivec2(0), ivec2(uSize) - 1), 0).a) < 0.5) return; // (what flies into a gate is taken by its rim: nothing is seen before the land beyond)
"""),
("""  if (pane) { // its light is there already, in the water behind (render/deep/water.ts): it lets that through, and nothing of it flies
""","""  if (pane) { // the same window hangs in the water behind (render/deep/pane.ts): it lets that through, and nothing of it flies
"""),
])
# tests: the clock's gate
sub(R+'tests/deepBetween.test.ts', [
("""  ...(way === 'gate' && { gate: { corners: GATE_OPENING.miskatonic, metre: 24, wide: 0.8, walk: 1.2 }, light: [0.4, 0.5, 0.6] as const }),
""","""  ...(way === 'gate' && { gate: { corners: GATE_OPENING.miskatonic, eye: BEFORE, pane: PANE }, light: [0.4, 0.5, 0.6] as const }),
"""),
("""const WAYS: readonly Way[] = ['travel', 'gate', 'death', 'dream', 'title'];
""","""const WAYS: readonly Way[] = ['travel', 'gate', 'death', 'dream', 'title'];
/** The eye behind one who has walked into a gate, a little from aside; and how its window is by then. */
const BEFORE: Eye = { at: [0.9, 2.6, 4.2], turn: 0.24, tilt: -0.14, roll: 0, focal: 0.77 };
const PANE: Pane = { time: 1234.5, turn: 7, wake: 1, flare: 1.2, touch: 3.4, body: [0.1, 1.1, 0.5] };
"""),
("""import { gateFigure, onStair, onWay, STAIR, THE_SIGN } from '../src/render/deep/figures';
""","""import { gateFigure, onStair, onWay, STAIR, THE_SIGN } from '../src/render/deep/figures';
import type { Eye, Pane } from '../src/render/deep/gate';
"""),
])
sub(R+'tests/veilClock.test.ts', [
("""    const mouth = { heart: { x: 7, y: 2.2, z: 9 }, faces: { x: 0, z: 1 }, mouth: () => null, opening: { corners: [] } as unknown as GateSeen['opening'], land: Promise.resolve(null) } satisfies GateSeen;
    const { veil, stand, told } = scene({ gate: () => mouth });
""","""    const { veil, stand, told } = scene({ gate: () => gateSeen() });
"""),
("""describe('a journey', () => {
""","""/** A gate, seen from before its face, and its twin from out of it. */
const gateSeen = (over: Partial<GateSeen> = {}): GateSeen => ({
  heart: { x: 7, y: 2.2, z: 9 }, faces: { x: 0.6, z: 0.8 },
  eye: () => ({ at: [0, 2, 5], turn: 0, tilt: 0, roll: 0, focal: 0.77 }), beyond: () => ({ at: [0, 2, 2.8], turn: Math.PI, tilt: 0, roll: 0, focal: 0.77 }),
  pane: () => ({ time: 9, turn: 1, wake: 1, flare: 0, touch: 0, body: [0, 1, 0] }), lit: { sky: [0, 0, 1], lamp: [1, 1, 0], mist: [0, 1, 0], edge: [0.4, 0, 0.7] },
  opening: { corners: [[-1, 0], [1, 0], [1, 3], [-1, 3]] } as unknown as GateSeen['opening'], land: Promise.resolve(null), ...over,
});

describe('a journey', () => {
"""),
("""  it('into a gate: the world goes into its mouth, wherever that is seen from, frame by frame, and both sides lie in the light of the realm beyond', () => {
    const land = Promise.resolve(null);
    let near = 0.05;
    const mouth: GateSeen = { heart: { x: 7, y: 2.2, z: 9 }, faces: { x: 0.6, z: 0.8 }, mouth: () => ({ at: [0.5, 0.4], metre: near, wide: 0.7 }), opening: { corners: [[-1, 0], [1, 0], [1, 3], [-1, 3]] } as unknown as GateSeen['opening'], land };
    const { veil, stand, deep, told } = scene({ gate: (id) => (id === 'hub_australia' ? mouth : null), seen: () => ({ x: 0.5, y: 0.4, metre: near }) });
    const light = [0.2, 0.4, 0.6] as const;
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia', light, walk: 1.2 });
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'gate', gate: { corners: mouth.opening.corners, metre: 0.05, wide: 0.7, walk: 1.2 }, light, flame: [0.5, 0.4] });
    expect(deep.gate).toHaveBeenCalledWith(mouth.opening, land);
    frame(veil);
    expect(stand()).toMatchObject({ look: CLOSES.gate, long: 0.8, heart: mouth.heart, light, eye: [0.5, 0.6], pane: mouth.faces });
    near = 0.08;
    frame(veil);
    expect(deep.mouth).toHaveBeenLastCalledWith([0.5, 0.4], 0.08, 0.7); // (the water has it where the world does: it stands there until nothing else does)
    until(veil, () => veil.covered);
    void veil.lift();
    until(veil, () => !veil.active, () => !nothing(stand()) && stand() && expect(stand()).toMatchObject({ go: -1, light, heart: FLAME }));
    expect(told).toEqual(['say KADATH', 'begin gate', 'gate', 'stir', 'shut', 'come', 'go', 'lift', 'rest']);
  });
""","""  it('into a gate: the world goes into its mouth, wherever that is seen from; the water has its window as the world does, frame by frame, and then the eye that sees the land beyond; and both sides lie in that land\\'s light', () => {
    let [out, flare] = [5, 0];
    const gate = gateSeen({ eye: () => ({ at: [0, 2, out], turn: 0, tilt: 0, roll: 0, focal: 0.77 }), pane: () => ({ time: 9, turn: 1, wake: 1, flare, touch: 0, body: [0, 1, 0] }) });
    const { veil, stand, deep, told } = scene({ gate: (id) => (id === 'hub_australia' ? gate : null), seen: () => ({ x: 0.5, y: 0.4, metre: 0.05 }) });
    const light = [0.2, 0.4, 0.6] as const;
    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia', light });
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'gate', gate: { corners: gate.opening.corners, eye: gate.eye(), pane: gate.pane() }, light, flame: [0.5, 0.4] });
    expect(deep.gate).toHaveBeenCalledWith(gate.opening, gate.lit, gate.land);
    frame(veil);
    expect(stand()).toMatchObject({ look: CLOSES.gate, long: 0.8, heart: gate.heart, light, eye: [0.5, 0.6], pane: gate.faces });
    [out, flare] = [4.4, 0.7];
    frame(veil);
    expect(deep.mouth).toHaveBeenLastCalledWith(gate.eye(), gate.pane()); // (it stands there until nothing else does)
    expect(gate.eye().at[2]).toBe(4.4);
    until(veil, () => veil.covered);
    void veil.lift();
    until(veil, () => !veil.active, () => {
      if (told.includes('lift')) expect(deep.mouth).toHaveBeenLastCalledWith(gate.beyond());
      if (!nothing(stand()) && stand()) expect(stand()).toMatchObject({ go: -1, light, heart: FLAME });
    });
    expect(told).toEqual(['say KADATH', 'begin gate', 'gate', 'stir', 'shut', 'come', 'go', 'lift', 'rest']);
  });
"""),
])
