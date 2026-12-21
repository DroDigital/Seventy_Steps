"""
Lilith's wings through every clip (the author, 2026-12-18: every articulated part of a boss moves, and moves for a reason; docs/
CREATURE_MODELS.md §8). Laid as a layer over each clip, after its own keys, and timed by the clip's own marks: at rest they hang half
folded behind her and breathe; they fold close along her back as she stalks or runs, the fingers shut; they flare wide and high over her
workings (the curse, the hymn, the rite) and shiver with the hymn's song; crouched to titter and paw (the summons) or to stir the black
water, they mantle forward about her, low; for the step down into the water they shut tight and open again as she comes up behind you;
over a blow's windup they rise spread and come down in one beat on it; they flinch open on a hurt and flail on the stagger; they draw shut
as she climbs ashore and unfurl as she arrives; they slump shut as she goes down. Her change of phase is their unveiling (2026-12-21,
`unveil`): drawn shut tight against her back, they open in overlapping beats, the shoulder, the elbow, the fingers spreading, and the
membrane snapping taut; through her second phase they stay half open (`OPEN`). All of it invented to fit, and listed in the sheet.

(No fold sweeps a wing more than 30 degrees behind her nor shuts its fingers past 52: further, the two wings' membranes cross behind
her spine.) A wing is three bones (lilith.py): `wing` the upper arm from the shoulder blade to the elbow, `wingfore` the forearm to the
knuckle (2026-12-21), `wingtip` the fingers to the tip. Its pose here is (rise, fold, curl, close[, elbow]): `rise` degrees lifting the
wing about its root (lowering it when below 0), `fold` degrees sweeping it back behind her (forward when below 0), `curl` degrees the
fingers bend back at the knuckle, `close` degrees they shut down toward the arm (when below 0), as a bat's do, and `elbow` degrees the
forearm folds back at the elbow (nought, as the wing was made, but in her change).
"""

from __future__ import annotations

from math import exp, pi, sin, tau

REST = (-8.0, 22.0, 4.0, -22.0)  # hung half folded behind her
BREATH = (4.0, 5.0, 3.0, 6.0)  # the slow breath on it (each part's swing)
FOLDED = (-16.0, 30.0, 14.0, -50.0)  # stalking, running: close along her back
SHUT = (-20.0, 30.0, 16.0, -52.0)  # tight, down into the water
FLARE = (14.0, 8.0, -6.0, 6.0)  # a working: spread wide and high, behind her raised arms
MANTLE = (4.0, -22.0, -30.0, -20.0)  # crouched: brought forward about her, low
WINDUP = (26.0, 12.0, -8.0, 2.0)  # over a blow, raised spread, back over her swinging arms
DOWN = (-10.0, 18.0, 14.0, -18.0)  # the beat on the blow (no lower: the swung arm comes back under it)
FLINCH = (10.0, -8.0, -6.0, 0.0)
SLUMP = (-28.0, 28.0, 20.0, -50.0)
WORKINGS = ('lilith_curse', 'lilith_hymn', 'lilith_rite')
CROUCHED = ('summon', 'lilith_waters')
OPEN = (6.0, 12.0, -2.0, -4.0)  # her second phase's rest (2026-12-21): unveiled, half open behind her and a little raised
TIGHT = (-22.0, 30.0, 18.0, -52.0, 24.0)  # her change's first beat: drawn shut tight against her back, the forearms folded in
WIDE = (30.0, -2.0, -8.0, 14.0, -6.0)  # unveiled: spread wide and high over her flung arms
BLOWS = ('lilith_embrace', 'lilith_talons', 'lilith_talons_2', 'lilith_tear', 'lilith_waters_burst')


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def keys(rise, fold, curl, close, elbow=0.0):
    """The channels' values for a pose: {bone: degrees (pitch, yaw, roll)}, each side mirrored."""
    out = {}
    for s, sx in (('L', 1.0), ('R', -1.0)):
        out['wing' + s] = (0.0, fold * sx, rise * sx)
        out['wingfore' + s] = (0.0, elbow * sx, 0.0)
        out['wingtip' + s] = (0.0, curl * sx, close * sx)
    return out


def _stage():
    import lilith
    return int(lilith.STAGE[0])


def rest_pose():
    """The wings' rest in the phase being made: half folded in her first, half open in her second."""
    return OPEN if _stage() else REST


def _track(f, at):
    """A value along keys [(frame, value), ...], eased between each two (smoothstep), held before the first and after the last."""
    if f <= at[0][0]:
        return at[0][1]
    for (f0, v0), (f1, v1) in zip(at, at[1:]):
        if f <= f1:
            return v0 + (v1 - v0) * smooth(f0, f1, f)
    return at[-1][1]


def _put(ch, pose):
    for bone, v in keys(*pose).items():
        ch.add(bone, v)


def _mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def _breath(u):
    a = tau * u
    return tuple(r + w * sin(a + lag) for r, w, lag in zip(rest_pose(), BREATH, (0.0, 0.6, 1.2, 1.8)))


def _peak(c):
    for k in ('hit0', 'loose', 'cast', 'cry'):
        if k in c.markers:
            return c.markers[k][0]
    return c.frames // 2


def _after(c):
    return c.markers['hit1'][0] if 'hit1' in c.markers else _peak(c) + 6


def layer(c):
    """The wings' motion over clip `c`: a function for `c.layer`."""
    n, name = c.frames, c.name.split('@')[0]
    peak, after = _peak(c), _after(c)

    def rest(f, ch):
        _put(ch, _breath(f / n))

    def blow(f, ch):
        up = smooth(max(0, peak - 24), peak - 4, f)
        down = smooth(max(0, peak - 4), peak + 2, f)
        back = smooth(after + 4, n, f)
        _put(ch, _mix(_mix(_mix(rest_pose(), WINDUP, up), DOWN, down), rest_pose(), back))

    def working(f, ch):
        open_ = smooth(max(0, peak - 30), peak - 6, f) * (1.0 - smooth(after + 10, n, f))
        pose = list(_mix(rest_pose(), FLARE, open_))
        if name == 'lilith_hymn':  # (the membranes shiver as the hymn is sung to her)
            pose[0] += 2.5 * sin(f * 1.7) * open_
            pose[3] += 3.0 * sin(f * 2.3) * open_
        _put(ch, pose)

    def crouched(f, ch):
        low = smooth(0, 16, f) * (1.0 - smooth(n - 14, n, f))
        pose = list(_mix(rest_pose(), MANTLE, low))
        pose[1] += 3.0 * sin(tau * f / 40.0) * low  # (they stir with her pawing, her stirring)
        _put(ch, pose)

    def step(f, ch):
        shut = smooth(0, peak - 6, f) * (1.0 - smooth(peak + 2, peak + 12, f))
        flare = smooth(peak + 2, peak + 12, f) * (1.0 - smooth(n - 12, n, f))
        _put(ch, _mix(_mix(rest_pose(), SHUT, shut), FLARE, flare * 0.7))

    def gait(f, ch):
        u = f / n
        pose = list(_mix(OPEN, FOLDED, 0.7 if name == 'run' else 0.35)) if _stage() else list(FOLDED)  # (unveiled, she walks with them half open)
        pose[0] += 3.0 * sin(tau * u * 2)  # (they bob with her stride, twice a loop)
        _put(ch, pose)

    def hurt(f, ch):
        t = sin(pi * smooth(0, n, f)) * (1.0 - smooth(n * 0.5, n, f))
        _put(ch, _mix(rest_pose(), FLINCH, min(1.0, 2.0 * t)))

    def stagger(f, ch):
        flail = sin(pi * smooth(0, n * 0.4, f))
        droop = smooth(n * 0.3, n * 0.7, f) * (1.0 - smooth(n * 0.75, n, f))
        _put(ch, _mix(_mix(rest_pose(), FLINCH, flail), FOLDED, droop))

    def death(f, ch):
        _put(ch, _mix(_mix(rest_pose(), FLINCH, sin(pi * smooth(0, n * 0.25, f))), SLUMP, smooth(n * 0.25, n * 0.85, f)))

    def unfurl(f, ch):
        spread = smooth(max(0, peak - 30), peak, f)
        # (from the carried half fold drawn shut first, where the clip leaves the time: the arrival's climb ashore, not the phase's)
        shut = smooth(0, 14, f) * (1.0 - spread) if peak >= 44 else 0.0
        settle = smooth(peak + 20, n, f)
        beat = 10.0 * sin(tau * smooth(peak, peak + 40, f)) * (1.0 - settle)
        pose = list(_mix(_mix(_mix(rest_pose(), SHUT, shut), FLARE, spread), rest_pose(), settle))
        pose[0] += beat
        _put(ch, pose)

    def unveil(f, ch):
        """Her change (lilith_fall.phase, its frames UNVEIL): from the first phase's half fold drawn shut tight against her back; then the
        shoulders lift the wings away from her, the elbows open, the fingers spread, and the membrane snaps taut and shivers; held spread
        wide and high while her arms are flung wide, beaten once; and let down into her second phase's half-open rest."""
        from lilith_fall import UNVEIL as U
        r0, w, t, o = REST + (0.0,), WIDE, TIGHT, OPEN + (0.0,)
        rise = _track(f, [(0, r0[0]), (U['shut'], t[0]), (U['shoulder'][0], t[0]), (U['shoulder'][1], w[0] + 6.0), (U['shoulder'][1] + 10, w[0]),
                          (U['hold'][1], w[0]), (U['settle'], o[0])])
        fold = _track(f, [(0, r0[1]), (U['shut'], t[1]), (U['shoulder'][0] + 2, t[1]), (U['shoulder'][1] + 4, w[1]), (U['hold'][1], w[1]), (U['settle'], o[1])])
        elbow = _track(f, [(0, r0[4]), (U['shut'], t[4]), (U['elbow'][0], t[4]), (U['elbow'][1], w[4] - 4.0), (U['elbow'][1] + 8, w[4]),
                           (U['hold'][1], w[4]), (U['settle'], o[4])])
        curl = _track(f, [(0, r0[2]), (U['shut'], t[2]), (U['fingers'][0], t[2]), (U['fingers'][1], w[2]), (U['snap'], w[2] - 8.0), (U['snap'] + 7, w[2]),
                          (U['hold'][1], w[2]), (U['settle'], o[2])])
        close = _track(f, [(0, r0[3]), (U['shut'], t[3]), (U['fingers'][0] + 3, t[3]), (U['fingers'][1], w[3] - 4.0), (U['snap'], w[3] + 9.0),
                           (U['snap'] + 7, w[3]), (U['hold'][1], w[3]), (U['settle'], o[3])])
        if U['snap'] - 1 < f < U['snap'] + 24:  # the membrane shivering as it is pulled taut
            k = exp(-(f - U['snap']) / 7.0)
            curl += 2.5 * k * sin(1.9 * f)
            close += 3.5 * k * sin(2.3 * f + 0.6)
        if U['hold'][0] < f < U['hold'][1]:  # one slow beat, a display, while her arms are flung wide
            rise += 7.0 * sin(pi * smooth(U['hold'][0], U['hold'][1], f)) ** 2 * sin(tau * smooth(U['hold'][0], U['hold'][1], f))
        if 0 < f < U['shut'] + 22:  # the shudder of her drawn-in body in them
            rise += 1.6 * sin(pi * smooth(0, U['shut'] + 22, f)) * sin(1.3 * f)
        _put(ch, (rise, fold, curl, close, elbow))

    if name in BLOWS:
        return blow
    if name in WORKINGS:
        return working
    if name in CROUCHED:
        return crouched
    if name.startswith('hurt'):
        return hurt
    return {'walk': gait, 'run': gait, 'turn': gait, 'lilith_step': step, 'stagger': stagger, 'death': death, 'arrive': unfurl,
            'phase': unveil}.get(name, rest)


def winged(clips):
    """Every clip with its wings' layer laid over it."""
    for c in clips:
        c.layer(layer(c))
    return clips

