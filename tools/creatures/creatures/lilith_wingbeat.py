"""
Lilith's wings through every clip (the author, 2026-12-18: every articulated part of a boss moves, and moves for a reason; docs/
CREATURE_MODELS.md §8). Laid as a layer over each clip, after its own keys, and timed by the clip's own marks: at rest they hang half
folded behind her and breathe; they fold close along her back as she stalks or runs, the fingers shut; they flare wide and high over her
workings (the curse, the hymn, the rite) and shiver with the hymn's song; crouched to titter and paw (the summons) or to stir the black
water, they mantle forward about her, low; for the step down into the water they shut tight and open again as she comes up behind you;
over a blow's windup they rise spread and come down in one beat on it; they flinch open on a hurt and flail on the stagger; they draw shut
as she climbs ashore and unfurl as she arrives, and unfurl on her phase; they slump shut as she goes down. All of it invented to fit, and listed in the sheet.

(No fold sweeps a wing more than 30 degrees behind her nor shuts its fingers past 52: further, the two wings' membranes cross behind
her spine.) A wing is two bones (lilith.py): `wing` the arm from the shoulder blade to the knuckle, `wingtip` the fingers to the tip. Its pose here is
(rise, fold, curl, close): `rise` degrees lifting the wing about its root (lowering it when below 0), `fold` degrees sweeping it back
behind her (forward when below 0), `curl` degrees the fingers bend back at the knuckle, `close` degrees they shut down toward the arm
(when below 0), as a bat's do.
"""

from __future__ import annotations

from math import pi, sin, tau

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
BLOWS = ('lilith_embrace', 'lilith_talons', 'lilith_talons_2', 'lilith_tear', 'lilith_waters_burst')


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def keys(rise, fold, curl, close):
    """The four channels' values for a pose: {bone: degrees (pitch, yaw, roll)}, each side mirrored."""
    out = {}
    for s, sx in (('L', 1.0), ('R', -1.0)):
        out['wing' + s] = (0.0, fold * sx, rise * sx)
        out['wingtip' + s] = (0.0, curl * sx, close * sx)
    return out


def _put(ch, pose):
    for bone, v in keys(*pose).items():
        ch.add(bone, v)


def _mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def _breath(u):
    a = tau * u
    return tuple(r + w * sin(a + lag) for r, w, lag in zip(REST, BREATH, (0.0, 0.6, 1.2, 1.8)))


def _peak(c):
    for k in ('hit0', 'loose', 'cast', 'cry'):
        if k in c.markers:
            return c.markers[k][0]
    return c.frames // 2


def _after(c):
    return c.markers['hit1'][0] if 'hit1' in c.markers else _peak(c) + 6


def layer(c):
    """The wings' motion over clip `c`: a function for `c.layer`."""
    n, name = c.frames, c.name
    peak, after = _peak(c), _after(c)

    def rest(f, ch):
        _put(ch, _breath(f / n))

    def blow(f, ch):
        up = smooth(max(0, peak - 24), peak - 4, f)
        down = smooth(max(0, peak - 4), peak + 2, f)
        back = smooth(after + 4, n, f)
        _put(ch, _mix(_mix(_mix(REST, WINDUP, up), DOWN, down), REST, back))

    def working(f, ch):
        open_ = smooth(max(0, peak - 30), peak - 6, f) * (1.0 - smooth(after + 10, n, f))
        pose = list(_mix(REST, FLARE, open_))
        if name == 'lilith_hymn':  # (the membranes shiver as the hymn is sung to her)
            pose[0] += 2.5 * sin(f * 1.7) * open_
            pose[3] += 3.0 * sin(f * 2.3) * open_
        _put(ch, pose)

    def crouched(f, ch):
        low = smooth(0, 16, f) * (1.0 - smooth(n - 14, n, f))
        pose = list(_mix(REST, MANTLE, low))
        pose[1] += 3.0 * sin(tau * f / 40.0) * low  # (they stir with her pawing, her stirring)
        _put(ch, pose)

    def step(f, ch):
        shut = smooth(0, peak - 6, f) * (1.0 - smooth(peak + 2, peak + 12, f))
        flare = smooth(peak + 2, peak + 12, f) * (1.0 - smooth(n - 12, n, f))
        _put(ch, _mix(_mix(REST, SHUT, shut), FLARE, flare * 0.7))

    def gait(f, ch):
        u = f / n
        pose = list(FOLDED)
        pose[0] += 3.0 * sin(tau * u * 2)  # (they bob with her stride, twice a loop)
        _put(ch, pose)

    def hurt(f, ch):
        t = sin(pi * smooth(0, n, f)) * (1.0 - smooth(n * 0.5, n, f))
        _put(ch, _mix(REST, FLINCH, min(1.0, 2.0 * t)))

    def stagger(f, ch):
        flail = sin(pi * smooth(0, n * 0.4, f))
        droop = smooth(n * 0.3, n * 0.7, f) * (1.0 - smooth(n * 0.75, n, f))
        _put(ch, _mix(_mix(REST, FLINCH, flail), FOLDED, droop))

    def death(f, ch):
        _put(ch, _mix(_mix(REST, FLINCH, sin(pi * smooth(0, n * 0.25, f))), SLUMP, smooth(n * 0.25, n * 0.85, f)))

    def unfurl(f, ch):
        spread = smooth(max(0, peak - 30), peak, f)
        # (from the carried half fold drawn shut first, where the clip leaves the time: the arrival's climb ashore, not the phase's)
        shut = smooth(0, 14, f) * (1.0 - spread) if peak >= 44 else 0.0
        settle = smooth(peak + 20, n, f)
        beat = 10.0 * sin(tau * smooth(peak, peak + 40, f)) * (1.0 - settle)
        pose = list(_mix(_mix(_mix(REST, SHUT, shut), FLARE, spread), REST, settle))
        pose[0] += beat
        _put(ch, pose)

    if name in BLOWS:
        return blow
    if name in WORKINGS:
        return working
    if name in CROUCHED:
        return crouched
    if name.startswith('hurt'):
        return hurt
    return {'walk': gait, 'run': gait, 'turn': gait, 'lilith_step': step, 'stagger': stagger, 'death': death, 'arrive': unfurl,
            'phase': unfurl}.get(name, rest)


def winged(clips):
    """Every clip with its wings' layer laid over it."""
    for c in clips:
        c.layer(layer(c))
    return clips

