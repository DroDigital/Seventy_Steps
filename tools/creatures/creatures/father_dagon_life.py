"""
Father Dagon's tail, sail, gills, throat and claws through every clip (the author, 2026-12-18: every articulated part of a boss moves,
and moves for a reason; 2026-12-20: nothing of him may read stiff; docs/CREATURE_MODELS.md §8). Laid as a layer over each clip, after
its own keys, and timed by the clip's own marks. The tale gives none of it ("Dagon" has a thing "vast, Polyphemus-like, and loathsome"
that slides, darts, flings its arms and bows): all of it is invented to fit a fish's body, and listed in his sheet.

The tail is his balance and his temper. It answers the trunk: let down behind as he bows, swung against a twist of his shoulders and
against a shift of his weight, so it is never carried as it was made. A wave runs down it, wide at its end, quicker in his second
phase, and its end curls and uncurls on a slower, uneven beat. Over a blow's windup it is drawn up and coiled; as the blow lands it
whips across the other way, and rings there, dying away. It streams straight behind his dart, thrashes as he reels, flicks from a
wound and goes slack as he dies. The sail (`furled`): laid back in his first phase, half risen over a windup and slapped flat on the
blow, flicked up by a wound; erect in his second, fanning, drawn taller and shivering over a windup, thrown half flat by the blow's
own swing and sprung back. The gills (`gills`): a fish's breath, pumped after each gulp; flared on a cry. The throat and belly
(`swell`): the breath, and a fill before each cry. The claws: the webbed fingers work one after another where he stands, clench over a
windup and are flung open as the blow lands; the shoulders rise with the breath and the windup.
"""

from __future__ import annotations

from math import atan, cos, degrees, exp, pi, sin, tau

from motion import wander

TAIL = ('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
BALANCE = (0.34, 0.26, 0.12, 0.0, 0.0)  # of the hips' pitch, taken back out down the tail: it stays on the flood as he bows
ROUND = (0.3, 0.25, 0.1, 0.0, 0.0)  # of the hips' turn: it comes round late
COUNTER = (0.0, 0.1, 0.14, 0.12, 0.08)  # of the shoulders' twist, swung the other way
LEAN = (4.0, 7.0, 9.0, 8.0, 6.0)  # degrees a bone, by his weight shifted a metre to a side: swung out the other way
ROOT = 4.5  # metres from the tail's root to where it lies on the flood: what a lowered trunk lifts it about
WAVE = (((3.0, 0.8), (6.0, 1.6), (10.0, 2.4), (14.0, 3.2), (16.0, 4.0)),  # each phase's wave down the tail: (yaw, pitch) degrees a bone
        ((5.0, 1.2), (9.0, 2.4), (14.0, 3.6), (18.0, 4.5), (20.0, 5.0)))
PERIOD = (116.0, 78.0)  # frames a wave, in a clip that ends
LAG = 0.85  # radians a bone behind the one before
TIP = ((0.0, 0.0, 4.0, 9.0, 12.0), (0.0, 0.0, 5.0, 10.0, 14.0))  # its end curled tighter and let out, on its own beat
DRAWN = ((3.0, 5.0), (4.0, 9.0), (3.0, 13.0), (1.0, 15.0), (0.0, 13.0))  # over a windup: (lifted, coiled tighter), a bone
LASH = (-7.0, -13.0, -21.0, -25.0, -23.0)  # as the blow lands: whipped across the other way
RING = (3.0, 6.0, 10.0, 13.0, 13.0)  # and ringing there after it
STREAM = ((2.0, -5.0), (2.0, -9.0), (1.0, -13.0), (0.0, -15.0), (0.0, -13.0))  # behind his dart: straight out
SLACK = ((-5.0, -3.0), (-6.0, -5.0), (-4.0, -8.0), (-2.0, -9.0), (2.0, -8.0))  # dead: let down, uncurling
THRASH = (5.0, 9.0, 15.0, 20.0, 20.0)  # reeling, and through his change: flung from side to side
BLOWS = ('dagon_monolith', 'dagon_arms', 'dagon_wake', 'dagon_tide', 'dagon_breach')
HURTS = ('hurt_front', 'hurt_back', 'hurt_left', 'hurt_right')
U = 5.9  # (father_dagon.S)


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def _bump(f, at, before, after):
    """Nought, up to one at frame `at` over `before` frames, and back to nought over `after`."""
    return smooth(at - before, at, f) * (1.0 - smooth(at, at + after, f))


def _ring(f, at, pace=0.36, life=16.0):
    """A whip's ring after frame `at`: swung past and back, dying away."""
    t = f - at
    return exp(-t / life) * sin(pace * t) if t > 0 else 0.0


def _peak(c):
    for k in ('hit0', 'cast'):
        if k in c.markers:
            return c.markers[k][0]
    return None


def balance(f, ch):
    """The tail answering the trunk: kept on the flood as he is thrown forward, lowered or turned; swung against his shoulders' twist
    and his weight's shift; let down clear of the sail as he rears back."""
    pitch, turn = max(0.0, float(ch.v('hips_rot')[0])), float(ch.v('hips_rot')[1])
    twist = float(ch.v('spine')[1]) + float(ch.v('chest')[1])
    side = float(ch.v('hips')[0]) / U
    reared = 0.2 * min(0.0, float(ch.v('hips_rot')[0])) + min(0.0, float(ch.v('spine')[0])) + 0.7 * min(0.0, float(ch.v('chest')[0]))  # (the back's sail comes down toward the tail's)
    lift = degrees(atan(-float(ch.v('hips')[1]) / ROOT))  # (a trunk let down: the tail's root with it, so the tail is lifted about it)
    for i, name in enumerate(TAIL):
        yaw = -ROUND[i] * turn - COUNTER[i] * twist + LEAN[i] * side * U
        ch.add(name, (-BALANCE[i] * pitch + (0.5 * lift if i < 2 else 0.0) + (reared if i == 0 else 0.0), yaw, 0.0))


def layer(c, k):
    """His tail's, sail's, gills', throat's and claws' motion over clip `c` of his phase `k`: a function for `c.layer`."""
    n, name = c.frames, c.name.split('@')[0]
    loop = c.loop
    peak = _peak(c)
    after = c.markers['hit1'][0] if 'hit1' in c.markers else (peak + 6 if peak is not None else None)
    cries = c.markers.get('cry', [])
    gait = name in ('walk', 'run', 'turn')
    waves = 1 if gait else max(1, round(n / PERIOD[k]))  # whole turns of a loop
    breaths = max(1, round(n / 160))
    pumps = max(1, round(n / (60 if k == 0 else 44)))

    def ends(f):  # (a clip that ends leaves from and returns to the carried pose: seams.py)
        return 1.0 if loop else smooth(0, 10, f) * (1.0 - smooth(n - 10, n, f))

    def wave(f, ch, size=1.0, quick=1.0):
        a = tau * waves * f / n if loop else tau * quick * f / PERIOD[k]
        u = f / n
        curl = wander(u, max(1, round(n / 200)), seed=4.1) if loop else sin(tau * f / 170.0 + 1.0)
        for i, bone in enumerate(TAIL):
            yaw, pitch = WAVE[k][i]
            on = size * ends(f)
            swing = cos(a - 0.9 - LAG * i) if gait else sin(a - LAG * i)
            ch.add(bone, (pitch * on * sin(2 * a - LAG * i + 0.7), yaw * on * swing + TIP[k][i] * on * curl, 0.0))

    def breath(f):
        if name == 'idle':
            return max(0.0, wander(f / n, 3, seed=2.7)) ** 1.4  # (his idle's own breaths: father_dagon_clips.idle)
        return (0.5 - 0.5 * cos(tau * breaths * f / n)) if loop else (0.5 - 0.5 * cos(tau * f / 150.0)) * ends(f)

    def cry(f):
        return max([_bump(f, at + 4, 10, 22) for at in cries], default=0.0)

    def soft(f, ch, sail=0.0, flare=0.0, fill=0.0):
        """The sail, gills and throat: what every clip has, and what this one adds (`sail`: + laid back)."""
        draw, call = breath(f), cry(f)
        pump = (0.5 + 0.5 * sin(tau * pumps * f / n - 1.2)) if loop else (0.5 + 0.5 * sin(tau * f / (60.0 if k == 0 else 44.0))) * ends(f)
        if k == 0:
            ch.add('morph_furled', (-0.06 * draw + sail,))
            ch.add('morph_gills', (0.1 * draw + 0.22 * pump ** 3 + 0.5 * call + flare,))  # (a fish's breath: the covers lifted after each gulp)
        else:
            ch.add('morph_furled', (0.08 * sin(tau * breaths * f / n + 0.8) * ends(f) + sail - 0.1 * call,))
            ch.add('morph_gills', (0.3 * (pump - 0.5) + 0.4 * call + flare,))
        ch.add('morph_swell', (0.36 * draw + fill + 0.55 * max([_bump(f, at - 6, 14, 10) for at in cries], default=0.0),))

    def claws(f, ch, size=1.0):
        """The webbed fingers worked one after another, each hand in its own time."""
        for s, lead in (('L', 0.0), ('R', 2.3)):
            a = tau * (2 if loop else 1) * f / (n if loop else 96.0) + lead
            on = size * ends(f)
            ch.add('f1' + s, (5.0 * on * sin(a), 0.0, 0.0))
            ch.add('f2' + s, (7.0 * on * sin(a - 0.9), 0.0, 0.0))
            ch.add('th' + s, (5.0 * on * sin(a - 1.7), 0.0, 0.0))

    def carried(f, ch):
        balance(f, ch)
        wave(f, ch)
        soft(f, ch)
        claws(f, ch)

    def blow(f, ch):
        up = smooth(max(0, peak - 30), peak - 5, f)
        down = smooth(peak - 5, peak + 2, f)
        back = smooth(after + 8, min(n - 8, after + 40), f)
        held = up * (1.0 - down)
        balance(f, ch)
        wave(f, ch, 1.0 - 0.75 * up * (1.0 - back))
        ring = _ring(f, peak + 2)
        for i, bone in enumerate(TAIL):
            rise, coil = DRAWN[i]
            ch.add(bone, ((rise if k == 0 else 0.4 * rise) * held, coil * held + LASH[i] * down * (1.0 - back) + RING[i] * ring, 0.0))  # (his second phase's tail is carried lifted already)
        shiver = 0.05 * sin(f * 2.1) * held
        if k == 0:
            soft(f, ch, sail=-0.4 * held + 0.05 * down * (1.0 - back) - 0.1 * max(0.0, ring), flare=0.3 * down * (1.0 - back))  # half risen, and slapped flat
        else:
            soft(f, ch, sail=(-0.12 + shiver) * held + 0.3 * _bump(f, peak + 3, 6, 24) - 0.06 * ring, flare=0.35 * down * (1.0 - back))
        for s in 'LR':  # the claws clenched over the windup, flung open as it lands
            ch.add('curl' + s, (26.0 * held - 6.0 * _bump(f, peak + 1, 5, 14),))
            ch.add('thumb' + s, (14.0 * held,))
            ch.add('f2' + s, (8.0 * held, 0.0, 0.0))
            ch.add('clav' + s, (0.0, 0.0, (5.0 if s == 'L' else -5.0) * held))  # and the shoulders drawn up with them

    def wade(f, ch):
        w0, w1 = c.markers['hit0'][0] - 6, c.markers['hit1'][0]
        out = smooth(w0 - 10, w0 + 4, f) * (1.0 - smooth(w1, w1 + 22, f))
        coil = smooth(w0 - 34, w0 - 12, f) * (1.0 - smooth(w0 - 10, w0 + 2, f))  # gathered with him before it
        balance(f, ch)
        wave(f, ch, 1.0 - 0.8 * out, quick=1.6)
        ring = _ring(f, w1 + 4)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (STREAM[i][0] * out + DRAWN[i][0] * coil, STREAM[i][1] * out + DRAWN[i][1] * coil + RING[i] * ring + 0.35 * WAVE[k][i][0] * out * sin(f * 0.9 - LAG * i), 0.0))
        soft(f, ch, sail=0.5 * out, flare=0.35 * out)  # the sail laid half back by his own speed, the gills blown open
        for s in 'LR':
            ch.add('curl' + s, (24.0 * coil,))

    def bellow(f, ch):
        import father_dagon_clips as made
        s0, s1 = made.GAME['moves']['dagon_bellow']['sanity']['window']
        on = smooth(s0 - 12, s0, f) * (1.0 - smooth(s1, s1 + 12, f))
        beat = 0.5 + 0.5 * cos(tau * (f - s0) / ((s1 - s0) / 2.0))  # (the jaw's measure, open on its first, third and fifth beats: father_dagon_body.dagon_bellow)
        balance(f, ch)
        wave(f, ch, 1.0 - 0.5 * on)
        for i, bone in enumerate(TAIL):  # the tail beaten on the flood with each sound
            ch.add(bone, (-(1.0 + i) * on * beat, 0.3 * THRASH[i] * on * (beat - 0.5), 0.0))
        soft(f, ch, sail=-0.12 * on * beat, flare=0.5 * on * beat, fill=0.6 * on * (1.0 - beat))
        claws(f, ch, 1.0 - on)

    def hurt(f, ch):
        flick = _bump(f, 6, 5, 16)
        way = -1.0 if name in ('hurt_left', 'hurt_back') else 1.0
        ring = _ring(f, 6, 0.5, 9.0) * ends(f)
        balance(f, ch)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (1.5 * flick * (i < 3), way * ((4.0 + 4.0 * i) * flick + 0.5 * RING[i] * ring), 0.0))
        soft(f, ch, sail=(-0.25 if k == 0 else 0.36) * flick, flare=0.3 * flick)
        for s in 'LR':
            ch.add('curl' + s, (22.0 * flick,))

    def stagger(f, ch):
        reel = ends(f)
        balance(f, ch)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (3.0 * reel * sin(pi * f / n), THRASH[i] * reel * sin(tau * 1.5 * f / n - 0.6 * i), 0.0))
        soft(f, ch, sail=(-0.3 if k == 0 else 0.5) * sin(pi * f / n) ** 2, flare=0.35 * reel)
        claws(f, ch, 0.6)

    def death(f, ch):
        gone = smooth(6, n - 10, f)
        throe = _bump(f, 14, 10, 30)  # a last thrash as the blow tells
        balance(f, ch)
        wave(f, ch, 1.0 - gone)
        for i, bone in enumerate(TAIL):
            ch.add(bone, (SLACK[i][0] * gone, SLACK[i][1] * gone + 0.7 * THRASH[i] * throe * sin(f * 0.5 - 0.6 * i), 0.0))
        gasp = (0.5 + 0.5 * sin(tau * f / 34.0)) * (1.0 - smooth(n - 40, n, f))  # the gills gape and work, slower, and are still
        ch.add('morph_furled', (1.05 * smooth(10, n - 30, f),))  # the sail falls
        ch.add('morph_gills', (0.5 * gasp - 0.3 * smooth(n - 40, n, f),))
        ch.add('morph_swell', (0.25 * gasp,))
        for s in 'LR':
            ch.add('curl' + s, (18.0 * throe + 14.0 * gone,))

    def arrive(f, ch):
        balance(f, ch)
        wave(f, ch, 0.6 + 0.4 * smooth(74, 118, f))
        soft(f, ch, flare=0.35 * _bump(f, 118, 20, 26), fill=0.35 * _bump(f, 104, 24, 16))  # the breath he takes as he looks up
        claws(f, ch)

    def change(f, ch):  # (his change keys its own sail, gills, swell and claws: father_dagon_fall.phase)
        import father_dagon_fall as fall
        split = fall.SPLIT
        strain = smooth(4, split - 2, f) * (1.0 - smooth(split, split + 4, f))
        thrash = _bump(f, split + 6, 6, 34)  # flung from side to side as the hide gives
        balance(f, ch)
        wave(f, ch, (1.0 - 0.8 * strain) * (0.5 + 0.5 * smooth(60, n, f)), quick=1.0 + 0.6 * smooth(40, 90, f))
        for i, bone in enumerate(TAIL):
            rise, coil = DRAWN[i]
            ch.add(bone, (0.6 * rise * strain, 0.8 * coil * strain + THRASH[i] * thrash * sin(0.55 * (f - split) - 0.6 * i), 0.0))
        for at in fall.CALLS:  # beaten once on the flood with each measured sound
            beat = _bump(f, at + 3, 5, 12)
            for i, bone in enumerate(TAIL):
                ch.add(bone, (-(0.8 + 0.8 * i) * beat, 0.25 * RING[i] * _ring(f, at + 3, 0.5, 8.0), 0.0))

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
