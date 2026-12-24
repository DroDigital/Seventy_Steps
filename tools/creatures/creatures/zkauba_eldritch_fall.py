"""
The wizard's half of his unmasking, and his end (docs/creature_models/zkauba.md, Phase 19a). `unmask` is the move his second phase opens with, played on the
same frames as the empty costume's own clip (zkauba_change.py: the beats; zkauba_fall.phase: the clothes): nothing of him is seen before the claw that
comes too long out of the left sleeve, and he is out of the coat a part at a time as it hides him. `death`: he staggers back into the tall dark of his
clock, leans out of it for the door, and pulls it shut after him; the key he has dropped, and the clock, are what is left. Frames are the game's.
"""

from __future__ import annotations

from math import cos, sin

import numpy as np

import zkauba_change as change
import zkauba_clock as clock
import zkauba_eldritch_life as life
import zkauba_eldritch_rig as rig_
from motion import wander
from zkauba_eldritch_blows import ARMS, B, BEHIND, BODY, KEY, STANCE, arm, bent, clip, drawn, flung, folded, points, shut_in, standing
from zkauba_eldritch_life import MOVES, sided
from zkauba_hold import puts, shivers, twitch, unit
from zkauba_kit import GROWN, WITHIN, bump, drops, goes, held, path, smooth, stands

UNDER = (0.0, -0.260, -0.030)  # his neck drawn down within the coat, where nothing of him shows
OPENS = MOVES['zkauba_unmask']['motion']


def carried_on(f):
    """How far the game has moved him by frame `f` of the change (a steady pace through its window)."""
    a, b = OPENS['window']
    return OPENS['distance'] * float(np.clip((f - a) / (b - a), 0.0, 1.0))


def _seen(f):
    """What there is of him at each frame, and how large: a claw, and a length of him behind it; the lower arms; and the rest of him while the coat still
    hides that he has no room in it. He comes out of it larger than he went in, and settles."""
    out, seams, other = change.MITTEN, change.SEAMS, change.OTHER
    heave = 1.0 + 0.05 * bump(f, change.OUT[0] + 6, change.SINKS[0] + 22)
    through = lambda *keys: float(path(*keys, ease='smooth')(f)[0])  # noqa: E731
    size = {
        'clawL': through((out - 1, 0.0), (out, 0.19, 'hold'), (46, 0.62), (60, 1.0)), 'foreL': through((43, 0.0), (50, 0.72), (66, 1.0)),
        'armL': through((63, 0.0), (70, 0.60), (88, 0.70), (102, 1.0)), 'low': through((seams - 2, 0.0), (seams + 2, 0.42), (seams + 16, 0.92), (seams + 26, 1.0)),
        'clawR': through((other - 1, 0.0), (other, 0.30, 'hold'), (other + 10, 0.92), (other + 18, 1.0)), 'armR': through((other - 4, 0.0), (other, 0.50), (other + 18, 1.0)),
        'head': through((change.SNOUT[0] - 5, 0.0), (change.SNOUT[0], 0.52), (change.SNOUT[1], 0.76), (change.SNOUT[1] + 9, 1.0)),
        'trunk': through((seams + 2, 0.0), (seams + 8, 0.62), (change.OUT[0] + 4, 0.68), (change.OUT[1] - 4, 1.0)),
        'legs': through((change.OUT[0] - 6, 0.0), (change.OUT[0], 0.66), (change.OUT[1] - 4, 1.0)),
    }
    if f < out:
        size['clawL'] = 0.0
    if f < other:
        size['clawR'] = 0.0
    return {k: v * heave for k, v in size.items()}


def unmask():
    """He comes out of the coat, rattles down into his own shape, turns the key over, and looks at you."""
    n = change.FRAMES
    assert MOVES['zkauba_unmask']['frames'] == n, 'the move and the beats are of one length'
    c = clip('zkauba_unmask', ends=False)
    out, off = change.OUT, change.SINKS
    worn = {**bent((0.0, 0.030, 0.075), (-8, 0, 0), curl=-24, head=(14, 0, 0), neck=(6, 0, 0)), **folded()}  # (upright in the coat, as a man)
    c.key(0, 'smooth', neck_at=(0.0, 0.0, 0.0), snout0=B['snout0'], snout1=B['snout1'])
    c.key(8, 'smooth', **worn, neck_at=UNDER, snout0=(38, 0, 0), snout1=(16, 0, 0))
    c.key(change.SNOUT[0] - 6, 'linear', neck_at=UNDER, snout0=(38, 0, 0), snout1=(16, 0, 0))
    c.key(change.SNOUT[0] + 8, 'out', neck_at=(0.0, 0.0, 0.0), snout0=B['snout0'], snout1=B['snout1'])
    c.key(change.RIBS[0], 'linear', **worn)
    c.key(change.SEAMS - 2, 'smooth', **bent((0.0, -0.010, 0.060), (-2, 0, 0), curl=-6, head=(10, 0, 0), neck=(4, 0, 0)))
    # the seams go: the lower pair are flung out through them, and lay hold of the coat's own edges to put it off him
    c.key(change.SEAMS + 6, 'out', **bent((0.0, 0.020, 0.060), (-8, 0, 0), curl=-30, head=(16, 0, 0), neck=(6, 0, 0)))
    for h, late, up in (('LL', 0, 0.05), ('LR', 3, 0.0)):
        s = rig_.side(h)
        a = change.SEAMS + late
        c.key(a - 6, 'smooth', **folded_low(h))
        c.key(a + 8, 'smooth', **arm(h, (s * 0.500, 1.120 + up, 0.200), (s * 0.93, 0.28, 0.24), (s * -0.10, -0.55, 0.83), (s * 0.70, 0.55, -0.45), 0.3, (0, 0, s * 9), (30, 14), 14.0, 0.0))
        c.key(a + 18, 'smooth', **arm(h, (s * 0.540, 0.980 + up, 0.330), (s * 0.55, -0.35, 0.76), (s * 0.10, -0.93, -0.35), (s * 0.75, 0.55, -0.35), 0.4, (0, 0, s * 5), (18, -4), 10.0, 0.0))
        c.key(a + 34, 'smooth', **arm(h, (s * 0.420, 0.900 + up, change.FAR + 0.300), (s * 0.30, -0.10, 0.95), (s * 0.50, -0.80, -0.30), (s * 0.80, 0.30, -0.50), 0.5, (0, 0, 0), (10, -8), 6.0, 0.0))
    # his face comes out from under the wax, and he comes after it
    c.key(change.SNOUT[0], 'smooth', **bent((0.0, 0.010, 0.050), (-4, 0, 0), curl=-20, head=(20, 0, 0), neck=(6, 0, 0)))
    c.key(change.SNOUT[1] - 2, 'out', **bent((0.0, 0.0, 0.110), (0, 0, 0), curl=-10, head=(-6, 0, 5), neck=(-2, 0, 0), jaw=(8, 0, 0)))
    c.key(out[0] + 14, 'smooth', **bent((0.0, -0.045, change.FAR - 0.060), (8, -4, 0), curl=8, yaw=-6, head=(-14, 6, 6), neck=(-6, 0, 0), jaw=(12, 0, 0)))
    c.key(out[1], 'out', **bent((0.0, 0.055, change.FAR), (-7, 0, 0), curl=-32, head=(-4, -6, -8), neck=(-6, 0, 0), jaw=(16, 0, 0)))
    c.key(out[1] + 5, 'smooth', **bent((0.0, 0.060, change.FAR - 0.01), (-8, 0, 0), curl=-34, head=(-8, -8, -10), neck=(-8, 0, 0), jaw=(18, 0, 0)))
    c.key(off[0] + 14, 'smooth', **bent((0.0, -0.030, change.FAR), (1, 3, 0), curl=-8, yaw=4, head=(4, 6, 8), neck=(2, 0, 0), jaw=(6, 0, 0)))
    c.key(off[1], 'smooth', **bent((0.0, -0.040, change.FAR), (3, 0, 0), curl=7, head=(4, 4, 5), neck=(2, 0, 0), jaw=(2, 0, 0)))
    c.key(change.TURNS[0] + 9, 'smooth', **bent((0.0, -0.020, change.FAR), (1, -3, 0), curl=3, yaw=-4, head=(12, -10, -9), neck=(5, -4, 0)))
    c.key(change.LOOK - 1, 'smooth', head=np.asarray(B['head']) + [13, -11, -10], neck=np.asarray(B['neck']) + [5, -5, 0])
    c.key(change.LOOK + 3, 'out', head=np.asarray(B['head']) + [-3, 3, 7], neck=np.asarray(B['neck']) + [-1, 1, 0])
    c.key(change.LOOK + 18, 'smooth', head=np.asarray(B['head']) + [-3, 3, 7], neck=np.asarray(B['neck']) + [-1, 1, 0])
    c.key(change.ADVANCE[0], 'smooth', **bent((0.0, -0.010, change.FAR)))
    c.key(change.ADVANCE[1], 'smooth', **bent((0.0, -0.008, OPENS['distance'])))
    c.key(change.ADVANCE[1] + 6, 'smooth', **bent((0.0, 0.0, OPENS['distance'])))
    c.key(n, 'smooth', **{**{k: B[k] for k in (*BODY, *ARMS)}, 'hips': np.asarray(B['hips']) + [0.0, 0.0, OPENS['distance']]})
    # the claw out of the left sleeve, and the arm after it
    c.key(change.SEAMS + 8, 'smooth', elbowL=(0.80, 0.10, -0.55), crookL=(0.25,), openL=(-6, -10), spreadL=(0,), tieL=(0.0,))
    c.key(92, 'smooth', **arm('L', (0.480, 1.060, 0.460), (0.45, 0.20, 0.87), (-0.10, -0.98, 0.10), (0.85, 0.30, -0.40), 0.35, (0, 0, 6), (22, 6), 10.0, 0.0))
    c.key(out[1] + 3, 'out', **arm('L', (0.600, 1.420, change.FAR + 0.180), (0.50, 0.78, 0.38), (-0.20, -0.32, 0.92), (0.80, -0.30, -0.50), 0.35, (0, 0, 14), (34, 16), 18.0, 0.0))
    c.key(off[1] - 4, 'smooth', **arm('L', (0.400, 1.000, change.FAR + 0.400), (0.10, 0.05, 0.99), (-0.35, -0.92, 0.0), (0.82, 0.40, -0.40), 0.55, (0, 0, 2), (6, -6), 2.0, 0.0))
    c.key(change.TURNS[0] + 10, 'smooth', **arm('L', (0.150, 1.040, change.FAR + 0.560), (-0.62, 0.42, 0.66), (-0.50, -0.70, -0.50), (0.85, 0.35, -0.35), 0.55, (0, -4, 2), (14, -8), 4.0, 0.0))
    c.key(change.LOOK, 'smooth', handL=(0.190, 1.020, change.FAR + 0.560 - carried_on(change.LOOK) + carried_on(change.LOOK)), tieL=(0.0,))
    c.key(change.LOOK + 18, 'smooth', **{k + 'L': B[k + 'L'] for k in ('point', 'palm', 'elbow', 'crook', 'clav', 'open', 'spread', 'tie')}, handL=B['handL'])
    for h in ('LL', 'LR'):
        c.key(change.LOOK - 10, 'smooth', **{'tie' + h: (0.0,)})
        c.key(change.LOOK + 8, 'smooth', **{k + h: B[k + h] for k in ('hand', 'point', 'palm', 'elbow', 'crook', 'clav', 'open', 'spread', 'tie')})
    c.key(change.OTHER, 'smooth', elbowR=(-0.80, 0.0, -0.50), crookR=(0.3,), clavR=(0, 0, -2), tieR=(0.0,))
    c.key(out[1] + 3, 'smooth', clavR=(0, 0, -12), elbowR=(-0.85, -0.10, -0.45))
    c.key(off[1], 'smooth', clavR=(0, 0, 0), elbowR=B['elbowR'], crookR=B['crookR'])
    pace = points(c)
    for s in 'LR':  # (within the coat he stands as the man did, his feet side by side)
        pace.at[s] = standing(s, 0.0)
        pace._set(8, s, pace.at[s], pace.carried, 0.0, pace.meta)
    pace.step('L', out[0], out[0] + 11, 0.070, change.FAR + 0.080, 14.0, lift=0.15).step('R', out[0] + 9, out[1] - 1, 0.070, change.FAR - 0.060, -16.0, lift=0.15)
    far = OPENS['distance']
    pace.step('L', 149, 160, STANCE['L'][0], STANCE['L'][1] + far, STANCE['L'][2], lift=0.10).step('R', 161, 172, STANCE['R'][0], STANCE['R'][1] + far, STANCE['R'][2], lift=0.10)
    for s in 'LR':
        pace._set(n, s, pace.at[s], pace.carried, 0.0, pace.meta)

    def reaches(f, ch):
        """The claw goes on coming out of the sleeve, a length at a time."""
        k = smooth(0, 12, f) * (1.0 - smooth(change.SEAMS + 6, 92, f))
        if k <= 0.0:
            return
        long_ = change.LONG * (0.45 * smooth(change.REACHES[0], 47, f) + 0.55 * smooth(51, change.REACHES[1], f)) - 0.02
        at = change.SLEEVE(f) + change.ALONG * long_
        ch['handL'] = ch.v('handL') * (1.0 - k) + at * k
        for name, to in (('pointL', change.ALONG), ('palmL', (-0.30, -0.93, -0.28)), ('elbowL', (0.70, -0.55, -0.45))):
            ch[name] = unit(ch.v(name)) * (1.0 - k) + unit(to) * k
        ch['tieL'] = ch.v('tieL', (1.0,)) * (1.0 - k)
        ch.add('openL', (26.0 * k * bump(f, 48, 62), 20.0 * k * bump(f, 50, 66)))
        ch.add('thL', (0.0, 0.0, 0.0))
    c.layer(reaches)
    tip = path((change.OTHER, change.KEY_TIP(change.OTHER)), (92, (-0.32, 1.18, 0.80), 'smooth'), (out[0] + 14, (-0.46, 1.10, change.FAR + 0.62), 'smooth'), (out[1] + 3, (-0.56, 1.74, change.FAR + 0.46), 'out'),
               (off[1], (-0.18, 1.18, change.FAR + 0.70), 'smooth'), (change.TURNS[0] + 10, (-0.10, 1.26, change.FAR + 0.72), 'smooth'), (change.LOOK, (-0.10, 1.25, change.FAR + 0.72), 'smooth'), (176, (-0.17, 1.22, 0.6 + 0.72), 'smooth'))
    way = path((change.OTHER, change.KEY_WAY(change.OTHER)), (out[0] + 14, (-0.30, 0.30, 0.90), 'smooth'), (out[1] + 3, (-0.28, 0.92, 0.25), 'smooth'), (off[1], (0.10, 0.45, 0.88), 'smooth'), (change.TURNS[0] + 10, (0.30, 0.62, 0.72), 'smooth'), (176, (0.14, 0.40, 0.90), 'smooth'))
    roll = path((change.TURNS[0], 0), (change.TURNS[0] + 14, 118, 'smooth'), (change.TURNS[1] - 2, 118, 'smooth'), (change.TURNS[1] + 12, 0, 'smooth'))
    puts(c, 'R', KEY, tip, way, (0.55, 0.85, 0.0), roll, lambda f: smooth(64, change.OTHER - 2, f) * (1.0 - smooth(166, n - 4, f)))

    def comes(f, ch):
        for k, v in _seen(f).items():
            if f < change.SINKS[1] + 4:
                ch['drawn_' + k] = np.array([v])
        ch['size_key'] = np.array([1.0 if f >= change.OTHER else 1e-3])
        # what never rests in him, and the long rattle he comes down into his own shape with
        e = smooth(change.SEAMS, change.OUT[1], f) * (1.0 - smooth(n - 8, n, f))
        life.feels(ch, f / 170.0, 6, 1.0 * e, 7.0)
        life.rattles(ch, f / 170.0, 7, 0.9 * e, 7.0)
        life.ticks(ch, f / 170.0, 5, 0.8 * smooth(118, 140, f) * (1.0 - smooth(n - 12, n, f)), 7.0)
        long_ = smooth(change.OUT[1] + 2, change.OUT[1] + 8, f) * (1.0 - smooth(change.SINKS[1] - 4, change.SINKS[1] + 10, f))
        for k, b in enumerate(('hips_rot', 'spine', 'waist', 'chest', 'neck', 'head')):
            ch.add(b, (1.5 * long_ * np.sin(2 * np.pi * (f / 4.6 - 0.11 * k)), 0.0, 1.0 * long_ * np.sin(2 * np.pi * (f / 6.3 - 0.13 * k))))
        for k, h in enumerate(rig_.HANDS):
            ch.add('hand' + h, (0.0, 0.008 * long_ * np.sin(2 * np.pi * (f / 4.6 - 0.2 * k)), 0.004 * long_ * np.sin(2 * np.pi * (f / 5.7 - 0.3 * k))))
            ch.add('open' + h, (5.0 * long_ * np.sin(2 * np.pi * (f / 5.2 - 0.27 * k)) * (0.2 if h == 'R' else 1.0), 0.0))
        # the snout lifts the mask off from under, and is shaken out
        lift = held(f, change.SNOUT[0], change.SNOUT[1] - 3, change.SNOUT[1] + 3, change.SNOUT[1] + 14)
        for k in range(6):
            ch.add(f'snout{k}', ((-15.0 + 1.2 * k) * lift - 7.0 * bump(f, change.OUT[1] - 4 + 1.5 * k, change.OUT[1] + 14 + 1.5 * k), 0.0, 0.0))
        # everything above is told of where the clothes lie: the game carries him on from there
        on = carried_on(f)
        for k in ('hips', 'footL', 'footR'):
            ch.add(k, (0.0, 0.0, -on))
        for h in rig_.HANDS:
            free = 1.0 - float(np.ravel(ch.v('tie' + h, (1.0,)))[0])
            ch.add('hand' + h, (0.0, 0.0, -on * free))
    c.layer(comes)
    flung(c, (change.SNOUT[1] + 2, -10.0, 8.0), (change.LOOK, 0.0, 9.0))
    return c.mark(snd_hush=change.HUSH, snd_wax=change.WAX[0] + 2, snd_mitten=change.MITTEN + 25, snd_reach=change.REACHES[0] + 2, snd_ribs=change.RIBS[0] + 4, snd_seams=change.SEAMS, snd_mask=change.MASK[1] - 1,
                  snd_heap=change.FALLS[1] - 8, snd_rattle=change.OUT[1], snd_key=change.TURNS[0] + 6)


def folded_low(h):
    return {k: v for k, v in folded().items() if k.endswith(h) and k[:-2] in ('hand', 'point', 'palm', 'elbow', 'crook', 'clav', 'open', 'tie')}


# -- his end --------------------------------------------------------------------------------------------------------------------------------------

DOOR = 116.0  # degrees it stands open
AT = BEHIND + [0.0, 0.0, -0.06]


def door(f):
    return DOOR * (smooth(5, 17, f) - smooth(47, 72, f) ** 1.15)


def edge(degrees, y=1.16):
    """Where the free edge of the clock's door is, in his frame, `y` up it."""
    hinge = AT + clock.HINGE * [1.0, 0.0, 1.0] * clock.TALL * GROWN
    wide = 2.0 * clock.PANEL[1][0] * clock.TALL * GROWN[0]
    a = np.radians(degrees)
    return hinge + [-wide * cos(a), y, wide * sin(a)]


def lies(point, up):
    """Pitch, yaw and roll for the key to lie with its bit along `point` and its flat side to `up`."""
    rest = np.stack([np.cross(-rig_.KEYWAY, rig_.key_axes()[2]), -rig_.KEYWAY, rig_.key_axes()[2]])
    f = -unit(point)
    u = unit(np.asarray(up, float) - (np.asarray(up, float) @ f) * f)
    m = np.stack([np.cross(f, u), f, u], 1) @ rest
    return np.degrees([-np.arcsin(np.clip(m[1, 2], -1.0, 1.0)), np.arctan2(m[0, 2], m[2, 2]), np.arctan2(m[1, 0], m[1, 1])])


def death():
    """The blow folds him; the key goes; the clock is there, open, and he goes back into it on legs that give, leans out for the door, and shuts it."""
    n = 80
    c = clip('death', n, ends=False)
    there = float(AT[2] + WITHIN[2])
    c.key(5, 'out', **bent((0.010, 0.0, -0.100), (-9, 6, 0), curl=-30, yaw=10, head=(20, -10, 14), neck=(8, 0, 0), jaw=(16, 0, 0)))
    c.key(6, 'out', **arm('L', (0.520, 1.180, 0.300), (0.60, 0.50, 0.62), clav=(0, 0, 10), open=(34, 14), spread=16.0), **arm('R', (-0.420, 1.160, 0.440), (-0.40, 0.55, 0.73), (0.30, -0.80, 0.50), clav=(0, 0, -10), open=(30, 12), spread=14.0))
    c.key(8, 'out', **arm('LL', (0.360, 0.900, 0.330), (0.60, 0.10, 0.79), open=(28, 10), spread=14.0), **arm('LR', (-0.350, 0.850, 0.310), (-0.60, 0.05, 0.80), open=(28, 10), spread=14.0))
    c.key(16, 'smooth', **bent((-0.030, -0.140, there * 0.40), (8, -8, -4), curl=22, yaw=-12, head=(-4, 16, -12), neck=(2, 5, 0), jaw=(5, 0, 0)))
    c.key(18, 'smooth', **arm('R', (0.060, 1.060, 0.330), (0.80, 0.10, 0.45), (0.30, -0.25, -0.92), (-0.90, -0.10, -0.30), open=(-8, -16), spread=0.0), **arm('LL', (0.060, 0.900, 0.250), (-0.70, 0.45, 0.30), open=(-14, -20), spread=0.0), **arm('LR', (-0.080, 0.850, 0.240), (0.70, 0.45, 0.30), open=(-14, -20), spread=0.0))
    c.key(28, 'smooth', **bent((0.035, -0.080, there * 0.88), (0, 6, 4), curl=6, yaw=10, head=(6, -12, 12), neck=(3, -4, 0)))
    low = bent((0.0, -0.130, there + 0.040), (6, 0, 0), curl=12, head=(8, 4, -6), neck=(4, 0, 0))
    c.key(36, 'smooth', **low)
    c.key(44, 'smooth', **bent((0.050, -0.110, there + 0.110), (13, 10, -4), curl=18, yaw=14, head=(-16, 6, 8), neck=(-6, 0, 0), jaw=(4, 0, 0)))
    c.key(48, 'smooth', **bent((0.052, -0.110, there + 0.112), (13, 10, -4), curl=18, yaw=14, head=(-17, 6, 9), neck=(-6, 0, 0), jaw=(4, 0, 0)))
    c.key(62, 'smooth', **bent((0.010, -0.080, there + 0.020), (3, 2, 0), curl=4, yaw=2, head=(4, -4, -8), neck=(2, 0, 0)))
    c.key(n, 'smooth', **bent((0.0, -0.130, there - 0.020), (-5, 0, 0), curl=-14, head=(15, 0, -9), neck=(5, 0, 0)))
    c.key(66, 'smooth', **{**shut_in(there), 'hips': np.asarray(shut_in(there)['hips']) + [0.0, -0.060, -0.010]})
    c.key(24, 'smooth', elbowR=(-0.20, -0.90, -0.30), elbowLL=(0.25, -0.85, -0.35), elbowLR=(-0.25, -0.85, -0.35))
    c.key(30, 'smooth', **arm('L', (0.200, 1.080, 0.370), (0.10, 0.20, 0.97), elbow=(0.15, -0.90, -0.35), clav=(0, 0, 4), open=(16, 0), spread=6.0))
    feet = points(c)
    feet.step('R', 2, 11, 0.090, -0.440, -22.0, lift=0.10).step('L', 8, 19, 0.070, there * 0.68, 14.0, lift=0.12).step('R', 16, 28, *standing('R', there), lift=0.17).step('L', 25, 35, *standing('L', there), lift=0.17)

    for s in 'LR':
        c.key(2, 'smooth', **{'knee' + s: sided(s, 0.42, 0.0, 1.0)})
        for f in (12, 34):
            c.key(f, 'smooth', **{'knee' + s: sided(s, 0.42, 1.0, 0.8)})
        c.key(48, 'smooth', **{'knee' + s: sided(s, 0.42, 0.0, 1.0)})

    def pulls(f, ch):
        """The door's edge found, hooked, and drawn to."""
        k = held(f, 33, 43, 62, 69)
        if k > 0.0:
            to = edge(door(f)) + 0.018 * np.array([wander(f / 11.0, 2, 0.4), wander(f / 9.0, 2, 1.4), 0.0]) * (1.0 - smooth(42, 47, f))
            root = np.array([0.20, 1.24, there + 0.22])
            along = unit(unit(to - root) + [0.0, 0.10, 0.0])
            for name, v in (('handL', to - 0.252 * along), ('pointL', along), ('palmL', (-0.75, -0.15, -0.65)), ('elbowL', (0.10, -0.90, -0.40)), ('tieL', (0.0,)), ('openL', (16.0 * (1.0 - smooth(43, 47, f)) - 4.0, 8.0 - 34.0 * smooth(43, 48, f))), ('clavL', (0.0, -10.0, 6.0)), ('crookL', (0.25,))):
                v = np.asarray(v, float)
                ch[name] = ch.v(name, np.zeros(len(v)))[:len(v)] * (1.0 - k) + v * k
    c.layer(pulls)

    def goes_on(f, ch):
        a = door(f)
        jolt = bump(f, 71, 78)
        stands(ch, f, AT, 0.0, opens=(2, 13), door=max(0.0, a - 3.0 * jolt), turned=goes(min(f, 72.0) - 6.0 * smooth(60, 72, f)))
        ch.add('clock_rot', (-0.5 * jolt, 0.0, 0.0))
        e = 1.0 - smooth(60, 72, f)
        life.feels(ch, f / 120.0, 5, 0.9 * e * smooth(0, 6, f), 3.0)
        life.rattles(ch, f / 120.0, 8, 1.3 * e * smooth(0, 6, f), 3.0)
        s = shivers(f, 20, 44, 3.7)
        for h in ('LL', 'LR'):
            ch.add('hand' + h, (0.003 * s, 0.006 * s, 0.0)).add('open' + h, (9.0 * twitch(f, (24, 4, 1.0), (33, 3, 0.8), (41, 4, 1.0), (54, 4, 0.7)), 0.0))
        droop = smooth(10, 40, f)
        for k in range(6):
            ch.add(f'snout{k}', ((1.0 + 1.1 * k) * droop, 0.0, 0.0))
        ch['key_w'] = drops(f, 6, 27, (-0.330, 1.300, 0.640), (-0.300, 0.020, 0.720), lies((-0.3, 0.7, 0.6), (0.3, 0.5, -0.5)), lies((0.75, 0.0, 0.66), (0.0, 1.0, 0.0)))
    c.layer(goes_on)
    return flung(c, (3, -13.0, 5.0), (17, 9.0, -6.0), (46, 3.0, 8.0)).mark(snd_key=27)


def clips(sk, mod):
    return [unmask(), death()]
