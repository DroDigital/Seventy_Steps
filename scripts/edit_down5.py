exec(open('/tmp/claude-0/s/063095132402/scratchpad/scripts/edit_down.py').read().split("sub('src/render/deep/seventy.ts'")[0])
sub('src/render/deep/moment.ts', [
("""  dusk: number; // how much of all light is gone with it (0..1)
""",
"""  dusk: number; // how much of all light is gone (0..1)
"""),
("""/** Far down, where we wait for the world: how fast we drift on, how long the fall takes to ease into it (s), and how long the eye to see again (s). */
const DRIFTS = 0.045;
const EASES = 0.5;
const SEES = 1.3;
/**
 * The lights that come up out of the dark there: ever fewer as the wait goes on (this share of them, and in how many seconds the most of it), so that
 * something always comes; none is held back that the making has earned; and the last ones only once it is done, one so soon after another (s).
 */
const COMING = [0.86, 3] as const;
const RUSH = 0.008;
""",
"""/** The thing's own light goes with it, back up its threads from their ends and out at its crown, and this much of the water's (0..1). */
const DIMS = 0.5;
/** Far down, where we wait for the world: how fast we drift on, how long the fall takes to ease into it (s), and how long the eye to see again (s). */
const DRIFTS = 0.045;
const EASES = 0.5;
const SEES = 0.8;
/**
 * The lights that come up out of the dark there: ever fewer as the wait goes on (this share of them, and in how many seconds the most of it), so that
 * something always comes; more where the making is ahead of that (`earned`: it begins quickly, and is long at its end); and the last ones only once it
 * is done, one so soon after another (s).
 */
const COMING = [0.86, 3.4] as const;
const earned = (share: number): number => share ** 3;
const RUSH = 0.006;
"""),
("""      const wanted = Math.floor(Math.max(share, COMING[0] * (1 - Math.exp(-down / COMING[1]))) * SEVENTY + 1e-6);
""",
"""      const wanted = Math.floor((down ? Math.max(earned(share), COMING[0] * (1 - Math.exp(-down / COMING[1]))) : share) * SEVENTY + 1e-6);
"""),
("""        now.dusk = there ? 1 - smooth(0, SEES, down) : smooth(now.calm ? 0 : 0.34, 0.97, k);
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
""",
"""        now.dusk = (now.calm ? smooth(0, 0.97, k) : DIMS * smooth(0.3, 0.9, k)) * (1 - smooth(0, SEES, down)); // (where nothing moves, only the dark can take it away)
        if (!now.calm) now.lit = Math.min(now.lit, k < 0.85 ? 3 - 2 * smooth(0.25, 0.85, k) : 1 - smooth(0.85, 1, k));
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
"""),
])
