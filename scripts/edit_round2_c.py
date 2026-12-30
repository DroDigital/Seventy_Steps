import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:90])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/render/deep/moment.ts', [
("""  door: Four; // the light in a far gate's arch: where its middle is (pixels), how near (its size against the arch's own), how strong
""","""  door: Four; // a gate in the dark: where its middle is (pixels), how near (its size against its own), how strong
  flare: number; // how far there is nothing but light in it yet, and not the land beyond (0..1)
"""),
("""door: [0, 0, 1, 0], stair:""","""door: [0, 0, 1, 0], flare: 0, stair:"""),
("""/** How fast we go `down` seconds after the fall's end. */
export const eased""","""/** How fast we go `down` seconds after the fall's end (between.ts goes on from there). */
export const eased"""),
("""      if (sinking >= 0) {
        const there = gone();
        sinking += dt;
        const k = clamp(sinking / SINKS);
        const down = Math.max(0, sinking - SINKS); // seconds we have been down there
        now.speed = now.calm ? 0 : there ? eased(down) : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = (now.calm ? smooth(0, 0.97, k) : DIMS * smooth(0.3, 0.9, k)) * (1 - smooth(0, SEES, down)); // (where nothing moves, only the dark can take it away)
        if (!now.calm) now.lit = Math.min(now.lit, k < 0.85 ? 3 - 2 * smooth(0.25, 0.85, k) : 1 - smooth(0.85, 1, k));
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
        if (there) [now.rise, now.lit, now.face] = [0, 0, 0]; // (it hangs far above us)
        else if (gone()) { // we are past them all: they are let go of
          [share, sent, gap, swim] = [0, 0, 0, null];
          since.fill(-1);
        }
      }
""","""      if (sinking >= 0) {
        sinking += dt;
        const k = clamp(sinking / SINKS);
        now.speed = now.calm ? 0 : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = now.calm ? smooth(0, 0.97, k) : DIMS * smooth(0.3, 0.9, k); // (where nothing moves, only the dark can take it away)
        if (!now.calm) now.lit = Math.min(now.lit, k < 0.85 ? 3 - 2 * smooth(0.25, 0.85, k) : 1 - smooth(0.85, 1, k));
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
      }
"""),
])
