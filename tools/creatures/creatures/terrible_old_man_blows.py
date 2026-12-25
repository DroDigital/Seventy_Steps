"""
The Terrible Old Man's blows (their numbers data/bossMovesFirst.ts; his table docs/CREATURE_REVIEWS.md §16, decided 2026-12-07, Phase
10): each on its move's frames, and where one wounds, the cane's foot or its middle inside the game's hit sphere on every frame the
simulation opens it (check.py). What came at the robbers was his crew: "horribly slashed as with many cutlasses, and horribly mangled as
by the tread of many cruel boot-heels". So the cutlasses are the cane swung (the game draws the glint of the blades along its arc),
three cuts, the last the heaviest and low; the tread is the cane's foot brought down before him, and the boot-heels run on along the
floor at you (the wave is the simulation's); the shipmates are the cane lifted and struck once on the floor, and the boot-heels come
down on the marks; his tapping (`oldman_fog`) is "a soft tread or tapping on the walk", the cane's foot tapped three times, and he is
behind you; his summons is a bottle lifted in his left hand and its man named; his pendulums are the bottles spoken to, the left hand
held out at them. Every pose and timing invented, fitting (the sheet).
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, held, place, reachable
from keykit import Clip

from terrible_old_man_clips import FEET, GAME


def carried(b):
    return dict(held(b, 'tip'))


def planted(c, f):
    for a in FEET:
        c.plant(a, 0, f)


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def _round(bearing, r, h):
    """A point `r` metres out from his middle at `bearing` degrees (0 ahead, + to his right, as the game's arcs), `h` high."""
    a = radians(bearing)
    return np.array([-sin(a) * r, h, cos(a) * r])


def swung(mod, sk, rest, bearing, hand_h, tip_h, hand_r=0.42, tip_r=1.25, pitch=0.0, aim=None):
    """The cane swung round him: the trunk turned toward `bearing` (the head held on what he strikes), the right hand `hand_r` out at
    `hand_h` before him (never behind: its own bearing held to his front), the cane pointed at `aim` (or round at `tip_r`, `tip_h`); the
    left hand held out from the coat for balance."""
    yaw = float(np.clip(-bearing * 0.5, -48.0, 48.0))
    keys = dict(rest, hips=(0.0, -0.015 - 0.002 * pitch, 0.01), hips_rot=(pitch * 0.4, yaw * 0.3, 0), spine=(pitch * 0.3, yaw * 0.3, 0),
                chest=(pitch * 0.5, yaw * 0.5, 0), neck=(0, -yaw * 0.35, 0), head=(2, -yaw * 0.45, 0), elbowR=(-0.7, -0.5, 0.1), wristR=(0, 0, 0))
    keys['handL'] = np.asarray(rest['handL'], float) + [0.06, 0.06, 0.02]
    keys['tip'] = _round(bearing, tip_r, tip_h) if aim is None else np.asarray(aim, float)
    return place(mod, sk, keys, 'R', 'palmR', _round(float(np.clip(bearing * 0.55, -55.0, 60.0)), hand_r, hand_h) + [-0.1, 0.0, 0.1])


CARRIED = dict(bearing=43.0, hand_h=1.07, tip_h=0.02, hand_r=0.36, tip_r=0.5, pitch=0.0)  # the cane as he leans on it
R_COCK = dict(bearing=125.0, hand_h=1.34, tip_h=1.85, hand_r=0.36, tip_r=0.95, pitch=0.0)  # the cane drawn back up over his right shoulder
L_COCK = dict(bearing=-115.0, hand_h=1.24, tip_h=1.45, hand_r=0.4, tip_r=1.0, pitch=0.0)  # carried round to his left, its foot up
KEYS = ('bearing', 'hand_h', 'tip_h', 'hand_r', 'tip_r', 'pitch')


def along(c, mod, sk, rest, path, step=2):
    """Keys every `step` frames along `path` [(frame, state)], each state's numbers eased from one to the next: the cane goes round him
    on its circle, never through him."""
    for (f0, s0), (f1, s1) in zip(path, path[1:]):
        for fr in range(f0, f1, step) if f1 > f0 else ():
            t = smooth((fr - f0) / (f1 - f0))
            c.key(fr, ease='linear', **swung(mod, sk, rest, **{k: s0[k] + (s1[k] - s0[k]) * t for k in KEYS}))


def cut(sk, mod, name, start, end, wind, after, low=False, lead='L', hold=0):
    """One cut: from the pose `start` (its numbers `start[1]`), wound to `wind`, swept round the move's arc through the hit sphere (the
    cane pointed at its centre on every frame of the window), carried on past it, and round by `after` to the pose `end`."""
    m = GAME['moves'][name]
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip(name, f, base=b)
    c.key(0, **start[0])
    a0, a1 = hit['arc']
    pitch = 12.0 if low else 4.0
    reach_h = 0.95 if low else 1.18
    strike = dict(bearing=a0, hand_h=reach_h, tip_h=hit['height'], hand_r=0.46, tip_r=hit['reach'], pitch=pitch)
    past = dict(strike, bearing=a1 + 25 * np.sign(a1 - a0), hand_h=reach_h - 0.05, tip_h=hit['height'] - 0.1, tip_r=1.2)
    path = [(2, start[1]), (h0 - 9, wind), (h0 - 5, dict(wind, bearing=wind['bearing'] + 6 * np.sign(a0)))]
    along(c, mod, sk, rest, path + [(h0, strike)], step=2)
    for fr in range(h0, h1 + 1):  # the sweep, keyed on every frame: the cane round the arc, its foot at the sphere
        t = (fr - h0) / max(1, h1 - h0)
        c.key(fr, ease='linear', **swung(mod, sk, rest, a0 + (a1 - a0) * t, reach_h, hit['height'], 0.46, aim=centre(hit, fr), pitch=pitch))
    tail = [(h1 + 1, dict(strike, bearing=a1)), (h1 + 4, past)] + ([(h1 + 4 + hold, dict(past, hand_h=past['hand_h'] - 0.05, tip_h=past['tip_h'] - 0.1))] if hold else [])
    along(c, mod, sk, rest, tail + after + [(f - 2, end[1])], step=2)
    c.key(f, ease='smooth', **end[0])
    w0, w1 = m['motion']['window']
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], lead, after=min(12, f - w1 - 1), roll=10, leave=0.4)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c.layer(reachable(mod, sk))


def _cocks(sk, mod):
    b = mod.base(sk, hang=False)
    rest = carried(b)
    return ((swung(mod, sk, rest, **L_COCK), L_COCK), (swung(mod, sk, rest, **R_COCK), R_COCK), (rest, CARRIED))


def oldman_cutlass(sk, mod):
    left, right, rest = _cocks(sk, mod)
    return cut(sk, mod, 'oldman_cutlass', rest, left, R_COCK, [], lead='L')


def oldman_cutlass_2(sk, mod):
    left, right, rest = _cocks(sk, mod)
    return cut(sk, mod, 'oldman_cutlass_2', left, right, dict(L_COCK, bearing=-120.0), [], lead='R')


def oldman_cutlass_3(sk, mod):
    """The heaviest, low, and round behind him; brought back round his left and before him, and set down."""
    left, right, rest = _cocks(sk, mod)
    back = [(52, dict(L_COCK, bearing=-70.0, tip_h=0.5, hand_h=1.12)), (66, dict(CARRIED, bearing=-10.0, tip_h=0.2, tip_r=0.8))]
    return cut(sk, mod, 'oldman_cutlass_3', right, rest, dict(R_COCK, bearing=135.0, tip_h=1.9), back, low=True, lead='L', hold=10)


def struck(mod, sk, rest, hand, tip, pitch=0.0, head=0.0):
    """The cane held by its head at `hand`, its foot at `tip` (the floor or the air), the stoop bent `pitch` further."""
    keys = dict(rest, hips=(0.0, -0.01 - 0.003 * pitch, 0.01 + 0.002 * pitch), spine=(pitch * 0.3, 0, 0), chest=(pitch * 0.6, 0, 0),
                neck=(0, 0, 0), head=(head - pitch * 0.5, 0, 0), tip=np.asarray(tip, float))
    return place(mod, sk, keys, 'R', 'caneHead', hand)


def oldman_tread(sk, mod):
    m = GAME['moves']['oldman_tread']
    f, at = m['frames'], m['wave']['frame']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('oldman_tread', f, base=b)
    c.key(0, **rest)
    up = struck(mod, sk, rest, [-0.26, 1.3, 0.34], [-0.36, 0.62, 0.95], pitch=-4, head=-4)
    c.key(at - 16, ease='smooth', **dict(up, jaw=(6, 0, 0)))  # the cane lifted before him, its foot off the floor; he looks along it at you
    c.key(at - 5, ease='smooth', **struck(mod, sk, rest, [-0.26, 1.36, 0.3], [-0.38, 0.75, 0.96], pitch=-6, head=-6))
    down = struck(mod, sk, rest, [-0.24, 1.0, 0.42], [-0.3, -0.005, 0.75], pitch=10, head=4)
    c.key(at, ease='snap', **down)  # brought down hard on the floor: the boot-heels run on from it
    c.key(at + 4, ease='out', **struck(mod, sk, rest, [-0.24, 0.98, 0.42], [-0.3, -0.005, 0.75], pitch=12, head=6))
    c.key(at + 30, ease='smooth', **dict(struck(mod, sk, rest, [-0.26, 1.02, 0.4], [-0.3, 0.0, 0.7], pitch=8, head=2), jaw=(4, 0, 0)))  # leaning on it, watching
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 10)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def oldman_shipmates(sk, mod):
    m = GAME['moves']['oldman_shipmates']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('oldman_shipmates', f, base=b)
    c.key(0, **rest)
    high = struck(mod, sk, rest, [-0.22, 1.5, 0.2], [-0.32, 0.6, 0.45], pitch=-8, head=-10)
    c.key(at - 12, ease='smooth', **dict(high, jaw=(10, 0, 0), curlL=(70,)))  # the cane lifted high, straight up before him, the old face raised
    c.key(at - 4, ease='smooth', **dict(struck(mod, sk, rest, [-0.22, 1.55, 0.2], [-0.32, 0.5, 0.36], pitch=-10, head=-12), jaw=(12, 0, 0)))
    c.key(at, ease='in', **struck(mod, sk, rest, [-0.24, 1.08, 0.34], [-0.3, -0.005, 0.38], pitch=6, head=0))  # struck once on the floor
    c.key(at + 8, ease='out', **struck(mod, sk, rest, [-0.25, 1.06, 0.34], [-0.3, -0.005, 0.38], pitch=8, head=2))
    c.key(at + 40, ease='smooth', **struck(mod, sk, rest, [-0.27, 1.06, 0.32], [-0.3, 0.0, 0.36], pitch=4, head=0))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 6)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def oldman_fog(sk, mod):
    """Three soft taps of the cane's foot, and he is behind you (the move's effect): he comes there as he stood."""
    m = GAME['moves']['oldman_fog']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('oldman_fog', f, base=b)
    c.key(0, **rest)
    for k, fr in enumerate((6, 14, 22)):  # "a soft tread or tapping on the walk"
        c.key(fr - 3, ease='smooth', **struck(mod, sk, rest, [-0.29, 1.12, 0.3], [-0.31, 0.06, 0.36], pitch=1, head=-2 - k))
        c.key(fr, ease='snap', **struck(mod, sk, rest, [-0.29, 1.06, 0.3], [-0.31, -0.004, 0.36], pitch=2, head=-2 - k))
    c.key(at - 2, ease='smooth', **dict(rest, head=(-5, 0, 0), jaw=(4, 0, 0)))  # the face up: "smiling hideously"
    c.key(at + 8, ease='smooth', **dict(rest, head=(-4, 0, 0), jaw=(2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=6)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def _left(mod, sk, keys, at, curl, wrist=(0, 0, 0), elbow=(0.6, -0.6, 0.3)):
    return place(mod, sk, dict(keys, curlL=(curl,), thumbL=(curl * 0.5,), wristL=wrist, elbowL=elbow), 'L', 'palmL', at)


def summon(sk, mod):
    """A bottle lifted in his left hand to his face, and its man named ("addressing them by such names as Jack, Scar-Face, Long Tom"):
    the lead within swings, and the wraith comes (the move's effect)."""
    m = GAME['moves']['summon']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('summon', f, base=b)
    c.key(0, **rest)
    lifted = dict(rest, chest=(-2, 6, 0), neck=(2, -4, 0), head=(6, -10, 4))
    c.key(at - 22, ease='smooth', **_left(mod, sk, lifted, [0.14, 1.44, 0.4], 62, (-20, 0, 0)))  # held up before his face, as a bottle is
    for k, fr in enumerate(range(at - 16, at + 1, 4)):  # he speaks to it, the hand shaking
        c.key(fr, ease='smooth', **dict(_left(mod, sk, lifted, [0.14 + 0.006 * (k % 2), 1.45, 0.41], 62, (-20, 0, 3 * (k % 2))), jaw=(4 + 8 * (k % 2), 0, 0)))
    c.key(at + 14, ease='smooth', **dict(_left(mod, sk, lifted, [0.16, 1.42, 0.44], 62, (-16, 0, 0)), head=(4, -8, 4), jaw=(2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 14)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def oldman_pendulums(sk, mod):
    """The bottles spoken to, the left hand held out at them and drawn slowly across: the leads swing out (the volley, the game's)."""
    m = GAME['moves']['oldman_pendulums']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('oldman_pendulums', f, base=b)
    c.key(0, **rest)
    out = dict(rest, chest=(-3, -4, 0), neck=(0, 2, 0), head=(-6, 4, 0))
    c.key(at - 26, ease='smooth', **_left(mod, sk, out, [0.42, 1.32, 0.42], 18, (-10, 0, 0)))  # held out, the fingers spread
    for k, fr in enumerate(range(at - 20, at + 1, 5)):
        s = k / 4.0
        c.key(fr, ease='smooth', **dict(_left(mod, sk, out, [0.42 - 0.3 * s, 1.32 + 0.02 * (k % 2), 0.46 + 0.04 * s], 18 + 6 * (k % 2), (-10, 0, 0)),
                                        jaw=(3 + 8 * (k % 2), 0, 0), head=(-6, 4 - 6 * s, 0)))
    c.key(at + 18, ease='smooth', **_left(mod, sk, dict(out, head=(-3, -2, 0)), [0.12, 1.26, 0.48], 30, (-6, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 10)  # the volley's frame: the game looses the pendulums here (tests/creatureModels: a volley marks the frame its bolt leaves)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def blows():
    return (summon, oldman_tread, oldman_cutlass, oldman_cutlass_2, oldman_cutlass_3, oldman_pendulums, oldman_fog, oldman_shipmates)
