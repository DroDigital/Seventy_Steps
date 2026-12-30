import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:90])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/data/passage.ts', [
("""/** The part of the last pixels' flight that is still seen""","""/** Seconds before nothing of the world stands that the first of the seventy lights sets out behind what is left of it. */
export const LIGHTS_BEFORE = 0.24;
/** Seconds after it that the place's name begins to come: once the lantern's flame, on its way to the sign's root, is past where that stands. */
export const NAME_AFTER: Record<WayId, number> = { travel: 0.08, gate: 0.2, death: 0.42, dream: 0.1 };
/** The part of the last pixels' flight that is still seen"""),
])

sub('src/ui/veil.ts', [
("""import { CLOSES, CLOSES_IN, LAST_FLIGHT, OPENS, OPENS_AFTER, OPENS_IN, TURNS_BACK, underRoof, type PassageLook, type WayId } from '../data/passage';
""","""import { CLOSES, CLOSES_IN, LAST_FLIGHT, LIGHTS_BEFORE, NAME_AFTER, OPENS, OPENS_AFTER, OPENS_IN, TURNS_BACK, underRoof, type PassageLook, type WayId } from '../data/passage';
"""),
("""    const p = gate && sight?.seen(heart); // (it is walked into: where it is seen changes from frame to frame)
    if (p) eye = [p.x, 1 - p.y];
""","""    const p = gate && sight?.seen(heart); // (it is walked into: where it is seen changes from frame to frame, and the water has it where the world does)
    if (p) {
      eye = [p.x, 1 - p.y];
      deep().mouth([p.x, p.y], p.metre);
    }
"""),
("""    if (gone) { // that has been shown
      state = 'shut';
      return done();
    }
    const before = at;
    at += dt;
    if (before < long && at >= long && way() !== 'title') {
      deep().shut();
      deep().kindle(fill);
      words.come();
    }
""","""    const w = way();
    if (gone) { // that has been shown
      state = 'shut';
      if (w !== 'title') words.come();
      return done();
    }
    const before = at;
    at += dt;
    if (w !== 'title') {
      const past = (t: number): boolean => before < t && at >= t;
      if (past(long - LIGHTS_BEFORE)) deep().stir();
      if (past(long)) {
        deep().shut();
        deep().kindle(fill);
      }
      if (past(long + NAME_AFTER[w])) words.come();
    }
"""),
("""      show(NOTHING);
      if (!deep().awake) {
        how = { way: 'title' };
        deep().begin(""","""      show(NOTHING);
      how = { way: 'title' };
      if (!deep().awake) {
        deep().begin("""),
])

sub('src/ui/journeys.ts', [
("""const HOLD_MS = [700, 4000] as const; // under the veil after a jump, from its first frame: at least (the seventy lights take as long again to come in once all is made: `settled`), and at most while chunks build
""","""const HOLD_MS = [850, 4000] as const; // under the veil after a jump, from its first frame: at least (the place's name is read, and the seventy lights stand by then or soon after: `settled`), and at most while chunks build
"""),
("""export const DYING_MS = 2600; // the fall shows this long before the veil comes (round 14: UNMADE had a second, then was gone under the dark)
""","""export const DYING_MS = 1900; // the fall shows this long before the world begins to go (round 14: UNMADE had a second, then was gone under the dark; 2026-12-28: it stands on over the world as that is unmade behind it, `UNMADE_MS`)
export const UNMADE_MS = 2300; // ...and UNMADE this long, before it begins to fade: it goes with the last of the world
"""),
("""  const restPlace = (): string => {""","""  /** What a gate is called, without the note on where it leads that the map needs ("The Alert (to R'lyeh)"): in the dark it is the gate itself that stands over its name, and the realm's own card names what lies beyond (ui/realmCards.ts). */
  const called = (id: string): string => story(GATE_CALLED[id] ?? gatePlace(id)?.name ?? '').replace(/\\s*\\([^()]*\\)$/, '').toUpperCase();
  const restPlace = (): string => {"""),
("""    void veil.cover(story(twin?.name ?? '').toUpperCase(), (frames / 60) * WALK - LAST_FLIGHT * CLOSES.gate.life, epigraph, { way: 'gate', gate, light }); // made to close as the walk ends
""","""    void veil.cover(called(gate), (frames / 60) * WALK - LAST_FLIGHT * CLOSES.gate.life, epigraph, { way: 'gate', gate, light }); // made to close as the walk ends
"""),
("""const WALK = 0.85; // the share of a walk into a gate in which this side of it goes, to the last pixel
""","""const WALK = 0.85; // the share of a walk into a gate in which this side of it goes, to the last pixel
const GATE_CALLED: Readonly<Record<string, string>> = { dream_wood_gate: 'Gate of Deeper Slumber' }; // the one that is named on the map for the wood it stands in: it is the same gate from either side
"""),
])

sub('src/ui/hud.ts', [
("""    setTimeout(() => banner.hide(), DYING_MS); // it fades as the veil falls (journeys.ts), which says what the last blow teaches
""","""    setTimeout(() => banner.hide(), UNMADE_MS); // it stands while the world is unmade behind it, and goes with the last of that (journeys.ts); what the last blow teaches is said in the dark
"""),
])
