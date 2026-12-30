import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:120])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('src/ui/veilWords.ts', [
("""  /** Nothing of the world stands: they come out of the dark (nothing, where they are there already). */
  come(): void;""","""  /** Nothing of the world stands: they come out of the dark, so many seconds from now (nothing, where they are there already). It is the browser that waits: the page may be held up by then. */
  come(after?: number): void;"""),
("""    come() {
      if (there) return;""","""    come(after = 0) {
      if (there) return;"""),
("""duration: 600, easing: 'ease-out', fill: 'both' })];""","""duration: 600, delay: after * 1000, easing: 'ease-out', fill: 'both' })];"""),
("""        const delays = inkDelays(letters.children.length, inkSeed(name), span, INK.jitter);""","""        const delays = inkDelays(letters.children.length, inkSeed(name), span, INK.jitter).map((s) => s + after);"""),
("""      lineComes(VEIL.loreDelay);
    },""","""      lineComes(VEIL.loreDelay + after * 1000);
    },"""),
])
sub('src/data/uiMood.ts', [
("""span: 0.48, letter: 0.42, sink: 3, glow: 1.5 }""","""span: 0.36, letter: 0.36, sink: 3, glow: 1.4 }"""),
])
sub('src/ui/veil.ts', [
("""      if (w !== 'title' && at < long + NAME_AFTER[w]) words.come(); // (the last flight was over sooner than that)""","""      if (w !== 'title' && at < long + NAME_AFTER[w]) words.come(long + NAME_AFTER[w] - at); // (the last flight was over sooner than that)"""),
])
# the opening's rim is the window's own: violet where it meets the dark, never still
sub('src/render/deep/water.ts', [
("""  vec3 mist=burn(tint.rgb,.30+.24*fog+.3*rim);""","""  vec3 mist=burn(tint.rgb,.30+.24*fog+.3*rim), lip=mix(vec3(.45,.10,.75),tint.rgb,.32+.4*soft(vec2(atan(q.y,q.x)*7.+t*.7,t*.4)));   // (its rim: the game's violet, and the light of the far side running through it)"""),
("""  vec3 seen=mix(mist,far*(.72-.25*rim)+burn(tint.rgb,.45*rim),landed);""","""  vec3 seen=mix(mist,far*(.72-.25*rim),landed)+255.*lip*(.34*rim+(.8+.5*flare)*exp(-max(in_,0.)*door.z*9.));"""),
])
# the bench: a gate that is walked into
sub('tools/veil_shots.page.js', [
("""      heart: { x: heart[0], y: heart[1], z: heart[2] }, eye: o.eye ?? [0.56, 0.74], light: o.light,
    };""","""      heart: { x: heart[0], y: heart[1], z: heart[2] }, eye: o.eye ?? [0.56, 0.74], light: o.light,
      who: o.way !== 'death' && f.feet ? { x: f.feet[0], y: f.feet[1], z: f.feet[2], around: 0.8, tall: 2.05 } : null,
      pane: o.go !== -1 && o.way === 'gate' && f.gate ? { x: Math.sin(f.gate[3] ?? 0), z: Math.cos(f.gate[3] ?? 0) } : undefined,
    };"""),
("""  const metreAt = (f, p) => (grid.h / 2) * f.projM.elements[5] / project(f, p)[2];""","""  const metreAt = (f, p) => (grid.h / 2) * f.projM.elements[5] / project(f, p)[2];
  /** How wide the gate is seen against its own width. */
  const wideAt = (f, p) => {
    const yaw = f.gate[3] ?? 0;
    const beside = (m) => project(f, [p[0] + Math.cos(yaw) * m, p[1], p[2] - Math.sin(yaw) * m])[0] * grid.w;
    return Math.abs(beside(0.5) - beside(-0.5)) / metreAt(f, p);
  };"""),
("""      const { closes = 1, waits = 1.6, opens = 1.1, after = 0.18, way = 'travel', eye = [0.56, 0.74] } = o;""","""      const { closes = 1, waits = 1.6, opens = 1.1, after = 0.18, way = 'travel' } = o;
      const at_ = way === 'gate' && from.gate ? project(from, heartOf(from)) : null;
      const eye = at_ ? [at_[0], at_[1]] : (o.eye ?? [0.56, 0.74]);"""),
("""metre: from.gate ? metreAt(from, heartOf(from)) : 30 } : undefined };""","""metre: from.gate ? metreAt(from, heartOf(from)) : 30, wide: from.gate ? wideAt(from, heartOf(from)) : 1, walk: o.walk ?? 1.2 } : undefined };"""),
])
# tests
sub('tests/deepBetween.test.ts', [
("""gate: { corners: GATE_OPENING.miskatonic, metre: 24 }""","""gate: { corners: GATE_OPENING.miskatonic, metre: 24, wide: 0.8, walk: 1.2 }"""),
])
sub('tests/veilClock.test.ts', [
("""    const mouth = { heart: { x: 7, y: 2.2, z: 9 }, corners: [], opening: {} as GateSeen['opening'], land: Promise.resolve(null) } satisfies GateSeen;""","""    const mouth = { heart: { x: 7, y: 2.2, z: 9 }, faces: { x: 0, z: 1 }, mouth: () => null, corners: [], opening: {} as GateSeen['opening'], land: Promise.resolve(null) } satisfies GateSeen;"""),
("""    const mouth: GateSeen = { heart: { x: 7, y: 2.2, z: 9 }, corners: [[-1, 0], [1, 0], [1, 3], [-1, 3]], opening: {} as GateSeen['opening'], land };
    let near = 0.05;
    const { veil, stand, deep, told } = scene({ gate: (id) => (id === 'hub_australia' ? mouth : null), seen: () => ({ x: 0.5, y: 0.4, metre: near }) });""","""    let near = 0.05;
    const mouth: GateSeen = { heart: { x: 7, y: 2.2, z: 9 }, faces: { x: 0.6, z: 0.8 }, mouth: () => ({ at: [0.5, 0.4], metre: near, wide: 0.7 }), corners: [[-1, 0], [1, 0], [1, 3], [-1, 3]], opening: {} as GateSeen['opening'], land };
    const { veil, stand, deep, told } = scene({ gate: (id) => (id === 'hub_australia' ? mouth : null), seen: () => ({ x: 0.5, y: 0.4, metre: near }) });"""),
("""    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia', light });
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'gate', gate: { corners: mouth.corners, metre: 0.05 }, light, flame: [0.5, 0.4] });""","""    void veil.cover('KADATH', 0.8, undefined, { way: 'gate', gate: 'hub_australia', light, walk: 1.2 });
    expect(deep.begin.mock.calls[0]![0]).toMatchObject({ way: 'gate', gate: { corners: mouth.corners, metre: 0.05, wide: 0.7, walk: 1.2 }, light, flame: [0.5, 0.4] });"""),
("""heart: mouth.heart, light, eye: [0.5, 0.6] });""","""heart: mouth.heart, light, eye: [0.5, 0.6], pane: mouth.faces });"""),
("""toHaveBeenLastCalledWith([0.5, 0.4], 0.08);""","""toHaveBeenLastCalledWith([0.5, 0.4], 0.08, 0.7);"""),
])
import json
S='/tmp/claude-0/s/063095132402/scratchpad'
for n in ['gate_a','gate_b','gate_c','gate_d']:
    p=f'{S}/frames/{n}.json'; j=json.load(open(p)); j['gate']=j['gate'][:3]+[0]; json.dump(j,open(p,'w'))
