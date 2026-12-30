exec(open('/tmp/claude-0/s/063095132402/scratchpad/scripts/edit_down.py').read().split("sub('src/render/deep/seventy.ts'")[0])
sub('src/render/deep/moment.ts', [
("""  let left = 0; // how far we had sunk (screens) when the lights were last let go of: past where the first ones hung, not where the next do
  const gone = (): boolean => sinking >= SINKS;
  const draw = (): void => lightsAt(now.lights, now.t, since, w, h, swim, now.calm, gone() ? 0 : (now.sunk - left) * h, gone());
  /** We are past them all: they are let go of, to come again. */
  const release = (): void => {
    [share, sent, gap, swim, left] = [0, 0, 0, null, now.sunk];
    since.fill(-1);
  };
""",
"""  const gone = (): boolean => sinking >= SINKS;
  const draw = (): void => lightsAt(now.lights, now.t, since, w, h, swim, now.calm, gone() ? 0 : now.sunk * h, gone());
"""),
("""      const down = sinking - SINKS; // seconds down there
      const wanted = Math.floor((down > 0 ? Math.max(share, COMING[0] * (1 - Math.exp(-down / COMING[1]))) : share) * SEVENTY + 1e-6);
      const apart = down > 0 && share >= 1 ? RUSH : APART;
""",
"""      const down = Math.max(0, sinking - SINKS); // seconds we have been down there
      const wanted = Math.floor(Math.max(share, COMING[0] * (1 - Math.exp(-down / COMING[1]))) * SEVENTY + 1e-6);
      const apart = down && share >= 1 ? RUSH : APART;
"""),
("""        const was = gone();
        sinking += dt;
        const k = clamp(sinking / SINKS);
        const since_ = Math.max(0, sinking - SINKS);
        now.speed = now.calm ? 0 : was ? DRIFTS + (FALLS - DRIFTS) * Math.exp(-since_ / EASES) : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = was ? 1 - smooth(0, SEES, since_) : smooth(now.calm ? 0 : 0.34, 0.97, k);
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
        if (was) [now.rise, now.lit, now.face] = [0, 0, 0]; // (it hangs far above us)
        else if (gone()) release();
""",
"""        const there = gone();
        sinking += dt;
        const k = clamp(sinking / SINKS);
        now.speed = now.calm ? 0 : there ? DRIFTS + (FALLS - DRIFTS) * Math.exp(-down / EASES) : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = there ? 1 - smooth(0, SEES, down) : smooth(now.calm ? 0 : 0.34, 0.97, k);
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
        if (there) [now.rise, now.lit, now.face] = [0, 0, 0]; // (it hangs far above us)
        else if (gone()) { // we are past them all: they are let go of, to come again
          [share, sent, gap, swim] = [0, 0, 0, null];
          since.fill(-1);
        }
"""),
])
sub('src/render/deep/runner.ts', [
(""" * page (ui/deep.ts) and telling it back when the first picture is up, when the seventy have landed and when all has gone dark. It runs in a
 * worker""",
""" * page (ui/deep.ts) and telling it back when the first picture is up, when the seventy have landed (before the menu, and again far down, where
 * the world is waited for) and when all has gone dark. It runs in a worker"""),
("""  | { readonly kindle: number } // so much of the game is made ready (0..1)
""",
"""  | { readonly kindle: number } // so much of the game is made ready (0..1); once all is gone, of the world
"""),
("""  const reached = (): void => {
    tell('whole', clock.whole);
    tell('gone', clock.gone);
  };
""",
"""  const reached = (): void => {
    tell('whole', clock.whole);
    if (clock.gone && !told.gone) told.whole = false; // (they come again: it is told again)
    tell('gone', clock.gone);
  };
"""),
])
