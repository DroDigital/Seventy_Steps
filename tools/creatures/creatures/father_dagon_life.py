"""
Father Dagon's tail, sail, gills and throat through every clip (the author, 2026-12-18: every articulated part of a boss moves, and
moves for a reason; docs/CREATURE_MODELS.md §8). Laid as a layer over each clip, after its own keys, and timed by the clip's own marks.
The tale gives none of it ("Dagon" has a thing "vast, Polyphemus-like, and loathsome" that slides, darts, flings its arms and bows):
all of it is invented to fit a fish's body, and listed in his sheet.

The tail balances him: as the trunk is thrown forward or down it is let down behind, as the hips turn it comes round late, so it lies
on the flood whatever he does; a slow wave runs down it, wider toward its end, quicker in his second phase; it is drawn up curled over a
blow's windup and lashes the other way as the blow lands, streams straight behind his dart, flicks when he is struck and goes slack as
he dies. The sail (`furled`): laid back in his first phase, half risen over a windup and slapped flat on the blow, flicked up by a
wound; erect in his second, fanning slowly, drawn taller and shivering over a windup, thrown flat by a wound and sprung back, fallen as
he dies. The gills (`gills`): in his first phase they part a little on each breath; in his second they pump, flared; in both they flare
wide on a cry. The throat and belly (`swell`): the breath, and a fill before each cry.
"""

from __future__ import annotations

from math import atan, cos, degrees, pi, sin, tau

from motion import wander

TAIL = ('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
BALANCE = (0.34, 0.26, 0.12, 0.0, 0.0)  # of the hips' pitch, taken back out down the tail: it stays on the flood as he bows
ROUND = (0.3, 0.2, 0.0, 0.0, 0.0)  # of the hips' turn
ROOT = 4.5  # metres from the tail's root to where it lies on the flood: what a lowered trunk lifts it about
WAVE = ((1.5, 3.0, 4.5, 6.0, 7.0), (2.5, 4.5, 6.5, 8.0, 9.0))  # each phase's wave down the tail (degrees of yaw a bone)
LAG = 0.9  # radians a bone behind the one before
DRAWN = ((3.0, 4.0), (3.0, 6.0), (2.0, 8.0), (0.0, 8.0), (0.0, 6.0))  # over a windup: (lifted, curled tighter), a bone
LASH = (-5.0, -8.0, -12.0, -14.0, -12.0)  # as the blow lands: thrown the other way
STREAM = ((2.0, -4.0), (2.0, -7.0), (1.0, -10.0), (0.0, -12.0), (0.0, -10.0))  # behind his dart: straight out
SLACK = ((-5.0, -3.0), (-6.0, -5.0), (-4.0, -8.0), (-2.0, -9.0), (2.0, -8.0))  # dead: let down, uncurling
BLOWS = ('dagon_monolith', 'dagon_arms', 'dagon_wake', 'dagon_tide', 'dagon_breach')
HURTS = ('hurt_front', 'hurt_back', 'hurt_left', 'hurt_right')


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def _bump(f, at, before, after):
    """Nought, up to one at frame `at` over `before` frames, and back to nought over `after`."""
    return smooth(at - before, at, f) * (1.0 - smooth(at, at + after, f))


def _peak(c):
    for k in ('hit0', 'cast'):
        if k in c.markers:
            return c.markers[k][0]
    return None


def balance(f, ch):
    """The tail kept on the flood as the trunk is thrown forward, lowered or turned, and let down clear of the sail as he rears back."""
    pitch, turn = max(0.0, float(ch.v('hips_rot')[0])), float(ch.v('hips_rot')[1])
    reared = 0.2 * min(0.0, float(ch.v('hips_rot')[0])) + min(0.0, float(ch.v('spine')[0])) + 0.7 * min(0.0, float(ch.v('chest')[0]))  # (the back's sail comes down toward the tail's)
    lift = degrees(atan(-float(ch.v('hips')[1]) / ROOT))  # (a trunk let down: the tail's root with it, so the tail is lifted about it)
    for i, name in enumerate(TAIL):
        ch.add(name, (-BALANCE[i] * pitch + (0.5 * lift if i < 2 else 0.0) + (reared if i == 0 else 0.0), -ROUND[i] * turn, 0.0))


def layer(c, k):
    """His tail's, sail's, gills' and throat's motion over clip `c` of his phase `k`: a function for `c.layer`."""
    n, name = c.frames, c.name.split('@')[0]
    loop = c.loop
    peak = _peak(c)
    after = c.markers['hit1'][0] if 'hit1' in c.markers else (peak + 6 if peak is not None else None)
    cries = c.markers.get('cry', [])
    gait = name in ('walk', 'run', 'turn')
    waves = 1 if gait else max(1, round(n / (150 if k == 0 else 110)))  # whole turns of a loop
    breaths = max(1, round(n / 160))
    pumps = max(1, round(n / 46))

    def ends(f):  # (a clip that ends leaves from and returns to the carried pose: seams.py)
        return 1.0 if loop else smooth(0, 10, f) * (1.0 - smooth(n - 10, n, f))

    def wave(f, ch, size=1.0):
        a = tau * waves * f / n if loop else tau * f / (96.0 if k == 0 else 70.0)
        for i, bone in enumerate(TAIL):
            swing = WAVE[k][i] * size * ends(f)
            ch.add(bone, (0.3 * swing * sin(2 * a - LAG * i), swing * (cos(a - 0.9 - LAG * i) if gait else sin(a - LAG * i)), 0.0))

    def breath(f):
        if name == 'idle':
            return max(0.0, wander(f / n, 3, seed=2.7)) ** 1.4  # (his idle's own breaths: father_dagon_clips.idle)
        return (0.5 - 0.5 * cos(tau * breaths * f / n)) if loop else (0.5 - 0.5 * cos(tau * f / 150.0)) * ends(f)

    def cry(f):
        return max([_bump(f, at + 4, 10, 22) for at in cries], default=0.0)

    def soft(f, ch, sail=0.0, flare=0.0, fill=0.0):
        """The sail, gills and throat: what every clip has, and what this one adds (`sail`: + laid back)."""
        draw, call = breath(f), cry(f)
        if k == 0:
            ch.add('morph_furled', (-0.05 * draw + sail,))
            ch.add('morph_gills', (0.14 * draw + 0.4 * call + flare,))
        else:
            fan = sin(tau * pumps * f / n) if loop else sin(tau * f / 46.0) * ends(f)
            ch.add('morph_furled', (0.07 * sin(tau * breaths * f / n + 0.8) * ends(f) + sail - 0.08 * call,))
            ch.add('morph_gills', (0.2 * fan + 0.4 * call + flare,))
        ch.add('morph_swell', (0.3 * draw + fill + 0.5 * max([_bump(f, at - 6, 14, 10) for at in cries], default=0.0),))

    def carried(f, ch):
        balance(f, ch)
        wave(f, ch)
        soft(f, ch)

    def blow(f, ch):
        up = smooth(max(0, peak - 30), peak - 5, f)
        down = smooth(peak - 5, peak + 3, f)
        back = smooth(after + 6, min(n - 8, after + 40), f)
        balance(f, ch)
        wave(f, ch, 1.0 - 0.7 * up * (1.0 - back))
        for i, bone in enumerate(TAIL):
            rise, curl = DRAWN[i]
            held = up * (1.0 - down)
            ch.add(bone, ((rise if k == 0 else 0.0) * held, curl * held + LASH[i] * down * (1.0 - back), 0.0))  # (his second phase's tail is carried lifted already)
        shiver = 0.04 * sin(f * 2.1) * up * (1.0 - down)
        if k == 0:
            soft(f, ch, sail=-0.34 * up * (1.0 - down), flare=0.2 * down * (1.0 - back))  # half risen, and slapped flat
        else:
            soft(f, ch, sail=(-0.1 + shiver) * up * (1.0 - down) + 0.22 * _bump(f, peak + 3, 8, 26), flare=0.3 * down * (1.0 - back))

    def wade(f, ch):
        w0, w1 = c.markers['hit0'][0] - 6, c.markers['hit1'][0]
        out = smooth(w0 - 10, w0 + 4, f) * (1.0 - smooth(w1, w1 + 22, f))
        balance(f, ch)
        wave(f, ch, 1.0 - 0.8 * out)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (STREAM[i][0] * out, STREAM[i][1] * out, 0.0))
        soft(f, ch, sail=0.5 * out, flare=0.3 * out)  # the sail laid half back by his own speed, the gills blown open

    def bellow(f, ch):
        import father_dagon_clips as made
        s0, s1 = made.GAME['moves']['dagon_bellow']['sanity']['window']
        on = smooth(s0 - 12, s0, f) * (1.0 - smooth(s1, s1 + 12, f))
        beat = 0.5 + 0.5 * cos(tau * (f - s0) / ((s1 - s0) / 2.0))  # (the jaw's measure, open on its first, third and fifth beats: father_dagon_body.dagon_bellow)
        balance(f, ch)
        wave(f, ch, 1.0 - 0.6 * on)
        soft(f, ch, sail=-0.1 * on * beat, flare=0.45 * on * beat, fill=0.55 * on * (1.0 - beat))

    def hurt(f, ch):
        flick = _bump(f, 6, 5, 16)
        way = -1.0 if name in ('hurt_left', 'hurt_back') else 1.0
        balance(f, ch)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (0.0, way * (2.0 + 2.5 * i) * flick, 0.0))
        soft(f, ch, sail=(-0.22 if k == 0 else 0.34) * flick, flare=0.25 * flick)

    def stagger(f, ch):
        reel = ends(f)
        balance(f, ch)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (2.0 * reel * sin(pi * f / n), (3.0 + 3.0 * i) * reel * sin(tau * 1.5 * f / n - 0.5 * i), 0.0))
        soft(f, ch, sail=(-0.3 if k == 0 else 0.5) * sin(pi * f / n) ** 2, flare=0.3 * reel)

    def death(f, ch):
        gone = smooth(6, n - 10, f)
        balance(f, ch)
        wave(f, ch, 1.0 - gone)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (SLACK[i][0] * gone, SLACK[i][1] * gone, 0.0))
        gasp = (0.5 + 0.5 * sin(tau * f / 34.0)) * (1.0 - smooth(n - 40, n, f))  # the gills gape and work, slower, and are still
        ch.add('morph_furled', (1.05 * smooth(10, n - 30, f),))  # the sail falls
        ch.add('morph_gills', (0.5 * gasp - 0.3 * smooth(n - 40, n, f),))
        ch.add('morph_swell', (0.25 * gasp,))

    def arrive(f, ch):
        balance(f, ch)
        wave(f, ch, 0.6)
        soft(f, ch, flare=0.3 * _bump(f, 118, 20, 26), fill=0.3 * _bump(f, 104, 24, 16))  # the breath he takes as he looks up

    def change(f, ch):  # (his change keys its own sail, gills and swell: father_dagon_fall.phase)
        balance(f, ch)
        wave(f, ch, 0.5 + 0.5 * smooth(60, n, f))

    if name == 'phase':
        return change
    if name == 'death':
        return death
    if name == 'arrive':
        return arrive
    if name == 'dagon_wade':
        return wade
    if name == 'dagon_bellow':
        return bellow
    if name in BLOWS and peak is not None:
        return blow
    if name in HURTS:
        return hurt
    if name == 'stagger':
        return stagger
    return carried
