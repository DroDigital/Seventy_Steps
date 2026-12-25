"""
What befalls Hypnos (docs/creature_models/hypnos.md): his wounds, his staggers and his starts aside, his change, his coming and his end.
Asleep he is struck as weed is struck under water, slowly and all along him, and the face does not change; hunted, he jerks and covers
his head. His change (`phase`, docs/PHASE_CHANGES.md) is the tale's last night: the breath stops, something draws the sleeper's head up,
and "the black, liquid, and deep-sunken eyes open in terror, and the thin, shadowed lips part as if for a scream too frightful to be
uttered"; the white runs out from his temples, "it is hideous to see wrinkles form and hair whiten almost before one's eyes", and he
brings up his hands and sees them. His end is the tale's too: he goes down on his knees and back on his heels, the face lifted and the
eyes closing, "young with the youth that is outside time"; the game sets him in marble so (data/bossDeathsWaking.ts), and as the body
falls from under it the head comes down upright on the ground, "a godlike head", poppy-crowned.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from hypnos_ways import LAG, arms, elbows, face, footed, hand, hands, led, lived, on_prints, palms, shaken, smooth, standing, strung
from keykit import Clip


def _told(name, sk, mod, frames):
    return Clip(name, frames, base=mod.base(sk))


# ---- wounds (laid over whatever plays: modelPlayer.hurt)

def _wound(name, frames, peak, late, back, **at):
    """A flinch: each part of him struck a little after the one that carries it, a little past home on the way back, and home."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        for k, v in at.items():
            home = np.atleast_1d(np.asarray(c.base.get(k, np.zeros(3)), float))
            v = np.atleast_1d(np.asarray(v, float))
            after = round(LAG.get(k, 0) * late)
            c.key(0, **{k: home})
            if after > 1:
                c.key(after - 1, ease='linear', **{k: home - 0.10 * v})  # (left behind a moment)
            c.key(peak + after, ease='out', **{k: home + v})
            c.key(peak + after + (frames - peak - after) * 0.50, ease='smooth', **{k: home - back * v})
            c.key(frames, ease='smooth', **{k: home})
        return c
    make.__name__ = name
    return make


def wounds(k):
    """The four flinches of his phase `k`: struck from before, from behind, from his left, from his right."""
    if k == 0:
        way = dict(frames=34, peak=7, late=1.0, back=0.22)
        return [
            _wound('hurt_front', **way, hips=(0.0, -0.012, -0.050), hips_rot=(-4, 2, 0), spine=(-5, 1, 0), chest=(-9, 3, 2), neck=(-5, 0, 0),
                   head=(-9, 3, 2), hangL=(0.05, 0.10, 0.13), hangR=(-0.04, 0.07, 0.10), wristL=(-14, 0, 0), wristR=(-12, 0, 0)),
            _wound('hurt_back', **way, hips=(0.0, -0.010, 0.050), hips_rot=(5, 0, 0), spine=(-3, 0, 0), chest=(-8, -2, 0), neck=(-8, 0, 0),
                   head=(-14, -2, 0), hangL=(0.06, 0.05, -0.14), hangR=(-0.06, 0.04, -0.12), wristL=(16, 0, 0), wristR=(14, 0, 0)),
            _wound('hurt_left', **way, hips=(-0.045, -0.010, 0.0), hips_rot=(0, -4, 4), spine=(1, -4, 5), chest=(2, -7, 7), neck=(0, 2, -5),
                   head=(2, 5, -8), hangL=(0.12, 0.06, 0.03), hangR=(0.06, 0.03, 0.05), wristL=(-10, 0, 6), wristR=(-8, 0, 4)),
            _wound('hurt_right', **way, hips=(0.045, -0.010, 0.0), hips_rot=(0, 4, -4), spine=(1, 4, -5), chest=(2, 7, -7), neck=(0, -2, 5),
                   head=(2, -5, 8), hangL=(-0.05, 0.03, 0.05), hangR=(-0.12, 0.06, 0.03), wristL=(-8, 0, -4), wristR=(-10, 0, -6)),
        ]
    way = dict(frames=24, peak=4, late=0.5, back=0.30)
    fear = dict(jaw=(7, 0, 0), morph_fear=0.4, morph_wide=0.25)
    return [
        _wound('hurt_front', **way, **fear, hips=(0.0, -0.030, -0.060), hips_rot=(-5, 0, 0), spine=(-6, 2, 0), chest=(-10, 5, 0), neck=(4, 0, 0),
               head=(12, 9, 3), clavL=(0, 0, 8), clavR=(0, 0, -6), hangL=(0.0, 0.17, 0.02), hangR=(0.0, 0.20, 0.05), wristL=(-18, 0, 0),
               wristR=(-14, 0, 0)),
        _wound('hurt_back', **way, **fear, hips=(0.0, -0.030, 0.060), hips_rot=(5, 0, 0), spine=(-5, 0, 0), chest=(-12, -4, 0), neck=(-6, 0, 0),
               head=(-8, -10, 0), clavL=(0, 0, 6), clavR=(0, 0, -8), hangL=(0.12, 0.06, -0.10), hangR=(-0.12, 0.10, -0.08), wristL=(14, 0, 0),
               wristR=(10, 0, 0)),
        _wound('hurt_left', **way, **fear, hips=(-0.055, -0.035, 0.0), hips_rot=(0, 4, 5), spine=(3, 4, 5), chest=(5, 8, 8), neck=(3, 4, 0),
               head=(9, 12, 6), clavL=(0, 0, 11), hangL=(0.02, 0.24, 0.0), hangR=(0.03, 0.04, 0.03), wristL=(-16, 0, 8), wristR=(-6, 0, 0)),
        _wound('hurt_right', **way, **fear, hips=(0.055, -0.035, 0.0), hips_rot=(0, -4, -5), spine=(3, -4, -5), chest=(5, -8, -8), neck=(3, -4, 0),
               head=(9, -12, -6), clavR=(0, 0, -11), hangL=(-0.03, 0.04, 0.03), hangR=(-0.02, 0.26, 0.02), wristL=(-6, 0, 0), wristR=(-16, 0, -8)),
    ]


# ---- staggers

def stagger_asleep(sk, mod):
    """Struck half awake: he goes back like a thing under water, his arms floating up, the lids lifted a moment; and nods again."""
    c = _told('stagger', sk, mod, 34)
    back = palms(mod, sk, {'hips': (0.012, -0.022, -0.090), 'hips_rot': (-5, 3, 0), 'spine': (-5, 2, 0), 'chest': (-11, 5, -4), 'neck': (-5, 0, 0),
                           'head': (-10, -7, 6), 'jaw': (3, 0, 0), 'clavL': (0, 0, 4), **face(lids=0.05, wide=0.35, furl=-0.15),
                           **arms(L=(0.32, -0.22, 0.24), R=(0.25, -0.42, 0.16))}, L=((-0.2, -0.8, 0.5), (0.4, -0.4, 0.8)),
                           R=((0.2, -0.8, 0.5), (-0.4, -0.6, 0.7)))
    nods = {'hips': (0.004, -0.040, 0.012), 'hips_rot': (4, 0, 0), 'spine': (5, 0, 0), 'chest': (8, -2, 1), 'neck': (5, 0, 0), 'head': (12, 2, -3),
            'jaw': (0, 0, 0), **face(lids=0.85, wide=0.0, furl=0.1), **arms(L=(0.20, -0.47, 0.20), R=(0.17, -0.50, 0.17))}
    strung(c, [*led(4, (6, 'out', 0.3, back), (18, 'smooth', 0.5, nods))])
    lived(c, mod)
    footed(c, mod, 'R', [(2, 9, (0.0, 0.0, -0.110), -3, 0.035), (19, 29, (0.0, 0.0, 0.0), 0, 0.030)])
    return footed(c, mod, 'L', [])


def stagger_hunted(sk, mod):
    """Thrown back with both arms before his face; and he folds up under them, his hands over his head."""
    c = _told('stagger', sk, mod, 34)
    thrown = palms(mod, sk, {'hips': (0.0, -0.040, -0.110), 'hips_rot': (-9, -4, 0), 'spine': (-9, -3, 0), 'chest': (-12, -7, 4), 'neck': (-6, 0, 0),
                             'head': (4, 14, 3), 'jaw': (10, 0, 0), 'clavL': (0, 0, 4), 'clavR': (0, 0, -4), **face(wide=1.0, fear=1.0, round_=0.3),
                             **arms(L=(0.02, 0.05, 0.33), R=(0.10, -0.04, 0.36)), **elbows(L=(0.9, -0.6, 0.0), R=(0.9, -0.6, 0.0)),
                             **hands(curl=-4, spread=12)}, L=((0.0, 0.2, 1.0), (0, 1, 0)), R=((0.0, 0.2, 1.0), (0, 1, 0)))
    folded = palms(mod, sk, {'hips': (0.004, -0.120, -0.030), 'hips_rot': (6, 0, 0), 'spine': (8, 0, 0), 'chest': (10, 3, 0), 'neck': (2, 0, 0),
                             'head': (16, 5, 0), 'jaw': (3, 0, 0), 'clavL': (0, 0, 5), 'clavR': (0, 0, -5), **face(wide=0.85, fear=1.0, round_=0.0),
                             **arms(L=(-0.02, 0.10, 0.27), R=(0.02, 0.02, 0.30)), **elbows(L=(0.9, -0.5, 0.3), R=(0.9, -0.5, 0.3)),
                             **hands(curl=14, spread=6)}, L=((-0.3, -0.2, -0.9), (-0.4, 0.8, -0.2)), R=((0.3, -0.2, -0.9), (0.4, 0.8, -0.2)))
    strung(c, [*led(3, (5, 'out', 0.2, thrown), (17, 'smooth', 0.4, folded))])
    lived(c, mod)
    footed(c, mod, 'R', [(1, 7, (-0.01, 0.0, -0.120), -4, 0.045), (21, 29, (0.0, 0.0, 0.0), 0, 0.040)])
    return footed(c, mod, 'L', [])


# ---- evades: he is carried 3.2 m whichever way, the fourteen frames of it off the ground

def _skimming(mod, high, trail, on=(14, 16), scissor=0.0):
    """Both feet off the ground while he is carried, their toes hung down, each down again on its frame."""
    def layer(f, ch):
        for s, off, down, m in (('L', 1, on[0], 1.0), ('R', 2, on[1], -1.0)):
            if off < f < down:
                u = (f - off) / (down - off)
                k = sin(pi * u) ** 0.7
                ch.add('foot' + s, (0.0, high * k + 0.03 * k * sin(trail * pi / 180.0), m * scissor * sin(2 * pi * u)))
                ch.add('foot' + s + '_rot', (trail * k, 0.0, 0.0))
    return layer


def evade_asleep(sk, mod):
    """He is drawn aside as a thing is by a current: sunk a little, both feet skimming, the arms and the head left behind."""
    c = _told('evade', sk, mod, 26)
    sunk = palms(mod, sk, {'hips': (0.0, -0.085, 0.0), 'hips_rot': (5, 0, 0), 'spine': (3, 0, 0), 'chest': (5, 0, 0), 'neck': (3, 0, 0),
                           'head': (8, 0, 3), **face(lids=0.95), **arms(L=(0.17, -0.50, 0.06), R=(0.15, -0.52, 0.04))},
                 L=((-0.6, -0.5, 0.2), (0.3, -0.9, 0)), R=((0.6, -0.5, 0.2), (-0.3, -0.9, 0)))
    borne = palms(mod, sk, {'hips': (0.0, -0.050, 0.0), 'hips_rot': (2, 0, 0), 'spine': (0, 0, 0), 'chest': (-2, 0, 0), 'neck': (0, 0, 0),
                            'head': (3, 0, -2), **arms(L=(0.38, -0.28, 0.03), R=(0.28, -0.44, 0.0))}, L=((-0.3, -0.9, 0.1), (0.7, -0.4, -0.1)),
                  R=((0.3, -0.9, 0.1), (-0.6, -0.7, -0.1)))
    down = {'hips': (0.0, -0.070, 0.0), 'hips_rot': (4, 0, 0), 'spine': (3, 0, 0), 'chest': (5, 0, 0), 'neck': (3, 0, 0), 'head': (7, 0, 0),
            **face(lids=0.7), **arms(L=(0.22, -0.46, 0.12), R=(0.19, -0.49, 0.10))}
    strung(c, [(4, 'out', 0.2, sunk), (11, 'smooth', 0.3, borne), (17, 'smooth', 0.2, down)])
    c.layer(_skimming(mod, 0.045, 24.0))
    return _landed(c, 14, 16)


def evade_hunted(sk, mod):
    """He throws himself out of the way, bent double under his own arms, and scrambles up looking behind him."""
    c = _told('evade', sk, mod, 26)
    ducks = palms(mod, sk, {'hips': (0.0, -0.170, 0.010), 'hips_rot': (8, 0, 0), 'spine': (9, 0, 0), 'chest': (11, 0, 0), 'neck': (2, 0, 0),
                            'head': (14, 0, 0), 'clavL': (0, 0, 5), 'clavR': (0, 0, -5), **face(wide=0.9, fear=1.0),
                            **arms(L=(0.075, 0.040, 0.335), R=(0.065, -0.010, 0.350)),
                            **elbows(L=(0.9, -0.4, 0.4), R=(0.9, -0.4, 0.4)), **hands(curl=12, spread=8)}, L=((0.0, 0.0, -1.0), (-0.5, 0.8, 0)),
                            R=((0.0, 0.0, -1.0), (0.5, 0.8, 0)))
    flung = palms(mod, sk, {**ducks, 'hips': (0.0, -0.110, 0.0), 'chest': (6, 6, 0), 'head': (8, 14, 0),
                            'hangL': ducks['hangL'] + [0.05, -0.06, 0.06], 'hangR': ducks['hangR'] + [-0.05, -0.10, 0.05]},
                  L=((0.0, 0.1, -1.0), (-0.4, 0.8, 0.2)), R=((0.0, 0.1, -1.0), (0.4, 0.8, 0.2)))
    lands = palms(mod, sk, {**ducks, 'hips': (0.0, -0.190, 0.0), 'chest': (12, 4, 0), 'head': (10, 18, 0),
                            **arms(L=(0.12, -0.32, 0.36), R=(0.16, -0.36, 0.30)), **hands(curl=2, spread=10)},
                  L=((-0.2, -0.9, 0.2), (0.1, 0.0, 1.0)), R=((0.2, -0.9, 0.2), (-0.1, 0.0, 1.0)))
    looks = {'hips': (0.0, -0.080, 0.0), 'hips_rot': (3, 0, 0), 'spine': (3, 0, 0), 'chest': (2, 9, 0), 'neck': (-2, 8, 0), 'head': (-6, 20, 0),
             'clavL': (0, 0, 0), 'clavR': (0, 0, 0)}
    strung(c, [(3, 'out', 0.1, ducks), (9, 'smooth', 0.2, flung), (15, 'smooth', 0.1, lands), (20, 'smooth', 0.1, looks)])
    c.layer(_skimming(mod, 0.075, 34.0, scissor=0.10))
    return _landed(c, 14, 16)


def _landed(c, left, right):
    for s, f in (('L', left), ('R', right)):
        c.plant('ball' + s, f + 1, c.frames)
        c.plant('heel' + s, f + 1, c.frames)
    return c.mark(footL=left, footR=right)


# ---- his end

def _seat(mod, high, ahead):
    """The hips' key that carries the hip joints `high` metres over the ground and `ahead` of the middle, whatever his carriage."""
    carried = np.asarray(dict(mod.CARRY.items())['hips'], float)
    return np.array([0.0, high - mod.J['thigh'][1], ahead - mod.J['thigh'][2]]) - carried * [0.0, 1.0, 1.0]


def _cleared(mod, *names):
    """The keys that undo his carriage on these bones: straight."""
    carried = dict(mod.CARRY.items())
    return {n: -np.asarray(carried[n], float) for n in names}


BUST = (0.0, 0.004, 0.390)  # where the neck's joint stands when the head is all that is left: on the ground before his knees
TIPS = (  # how it comes there: its frame, the ease to it, how much it is off the neck, where that joint is, how the head is tilted
    (62, 'linear', 0.0, (0.0, 0.978, -0.140), (-8, 0, 0)),
    (66, 'in', 0.8, (0.0, 0.945, -0.010), (24, 0, -3)),
    (70, 'linear', 1.0, (0.0, 0.630, 0.205), (38, 0, -5)),
    (74, 'linear', 1.0, (0.0, 0.170, 0.345), (20, 0, -2)),
    (76, 'linear', 1.0, (0.0, 0.004, 0.384), (4, 0, 0)),
    (77, 'out', 1.0, (0.0, 0.013, 0.388), (-3, 0, 0)),
    (79, 'in', 1.0, BUST, (0, 0, 0)),
)


def _knelt(c, mod, sk, first, last_hands):
    """From `first` (his first beats) down on to the right knee, the left, and back on his heels, the face lifted and the eyes closing;
    still from the forty-fourth frame; and from the sixty-second, as what is under it goes, the head tips forward off the neck and comes
    down upright on the ground before him."""
    straight = _cleared(mod, 'hips_rot', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'jaw')
    on = lambda **k: {n: straight.get(n, np.zeros(3)) + np.asarray(v, float) for n, v in k.items()}  # noqa: E731
    one = {'hips': _seat(mod, 0.500, -0.020), **on(hips_rot=(2, 6, 0), spine=(3, 0, 2), chest=(4, -4, 4), neck=(2, 0, 0), head=(6, -3, 0)),
           **arms(L=(0.33, -0.24, 0.24), R=(0.21, -0.47, 0.14))}
    both = {'hips': _seat(mod, 0.468, 0.020), **on(hips_rot=(6, 0, 0), spine=(4, 0, 0), chest=(5, 0, 2), neck=(3, 0, 0), head=(4, 0, 0)),
            **arms(L=(0.25, -0.36, 0.26), R=(0.14, -0.49, 0.20))}
    seat = {'hips': _seat(mod, 0.338, -0.075),
            **on(hips_rot=(-3, 0, 0), spine=(-2, 0, 0), chest=(-4, 0, 0), neck=(-6, 0, 0), head=(-17, 0, 0), jaw=(0, 0, 0), clavL=(0, 0, -3),
                  clavR=(0, 0, 3)),
            **face(lids=1.0, wide=0.0, hollow=0.0, fear=0.0, brow=0.0, round_=0.0, furl=0.0, breath=0.0), **last_hands}
    seat = palms(mod, sk, {**seat, 'footL': np.array([0.10, 0.17, -0.05]), 'footR': np.array([-0.10, 0.17, -0.05])},
                 L=((-0.1, 0.95, 0.2), (-0.2, 0.0, 1.0)), R=((0.1, 0.95, 0.2), (0.2, 0.0, 1.0)))
    seat = {k: v for k, v in seat.items() if not k.startswith('foot')}
    strung(c, [*first, (22, 'in', 0.2, one), (31, 'smooth', 0.2, both), *led(3, (41, 'smooth', 0.0, seat), side='R'), (62, 'linear', 0.0, seat)],
           end={**seat, 'neck': straight['neck'], 'head': straight['head']})
    back = {s: np.array([0.0, 0.0, -0.145 - c.base['foot' + s][2]]) for s in 'LR'}
    c.key(0, printL=(0, 0, 0), printR=(0, 0, 0), tipL=(0.0,), tipR=(0.0,))
    c.key(6, ease='linear', printL=(0, 0, 0), printR=(0, 0, 0), tipL=(0.0,), tipR=(0.0,))
    c.key(13, ease='smooth', printR=back['R'] * 0.6 + [0.0, 0.050, 0.0], tipR=(34.0,), printL=(0, 0, 0), tipL=(8.0,))
    c.key(20, ease='smooth', printR=back['R'], tipR=(66.0,), printL=(0, 0, 0), tipL=(26.0,))
    c.key(27, ease='smooth', printL=back['L'] * 0.6 + [0.0, 0.045, 0.0], tipL=(46.0,))
    c.key(32, ease='smooth', printL=back['L'], tipL=(68.0,), tipR=(68.0,))
    c.key(42, ease='smooth', tipL=(74.0,), tipR=(74.0,))
    c.key(0, down=(0.0,), down_at=TIPS[0][3], down_rot=TIPS[0][4])
    for f, ease, off, at, tilt in TIPS:
        c.key(f, ease=ease, down=(off,), down_at=at, down_rot=tilt)
    return on_prints(c, mod)


ON_KNEES = {**arms(L=(0.015, -0.420, 0.285), R=(0.015, -0.435, 0.225)), **elbows(L=(1.0, -0.2, -0.5), R=(1.0, -0.2, -0.5)),
            **hands(curl=16, thumb=8, spread=0)}  # (on his thighs)


def death_asleep(sk, mod):
    """The eyes open once, as at a voice; and he goes down with it, slowly, smiling, his arms let up by the air."""
    c = _told('death', sk, mod, 80)
    first = [(5, 'out', 0.4, {'hips': (0.006, -0.020, -0.045), 'hips_rot': (-4, 0, 0), 'spine': (-4, 0, 0), 'chest': (-8, 3, 0), 'neck': (-4, 0, 0),
                              'head': (-9, 4, 2), **face(lids=0.0, wide=0.4, furl=OPENED), **arms(L=(0.24, -0.42, 0.18), R=(0.20, -0.47, 0.13))}),
             (13, 'smooth', 0.5, {'hips': (0.0, -0.170, -0.040), 'hips_rot': (0, 3, 0), 'spine': (0, 0, 0), 'chest': (-3, 0, 0), 'neck': (0, 0, 0),
                                  'head': (2, 0, 3), **face(lids=0.45), **arms(L=(0.37, -0.15, 0.24), R=(0.26, -0.40, 0.18))})]
    _knelt(c, mod, sk, led(3, *first), ON_KNEES)
    return lived(c, mod, lambda f: 1.0 - smooth(28, 42, f))


OPENED = -0.2


def death_hunted(sk, mod):
    """His hands go up between him and the sky; and what he was afraid of is only sleep: the years go out of his face as he kneels to it."""
    c = _told('death', sk, mod, 80)
    ward = palms(mod, sk, {'hips': (0.0, -0.030, -0.060), 'hips_rot': (-10, 0, 0), 'spine': (-10, 0, 0), 'chest': (-13, 4, 0), 'neck': (-11, 0, 0),
                           'head': (-12, 5, 0), 'jaw': (12, 0, 0), **face(wide=1.0, fear=1.0, round_=0.4, hollow=1.0, furl=-0.3),
                           **arms(L=(0.10, 0.20, 0.34), R=(0.14, 0.08, 0.38)), **elbows(L=(0.9, -0.6, 0.0), R=(0.9, -0.6, 0.0)),
                           **hands(curl=-4, spread=12)}, L=((0.0, 0.6, 0.8), (0, 0.8, -0.4)), R=((0.0, 0.6, 0.8), (0, 0.8, -0.4)))
    gives = palms(mod, sk, {'hips': (0.0, -0.150, -0.050), 'hips_rot': (-7, 2, 0), 'spine': (-7, 0, 0), 'chest': (-8, 0, 0), 'neck': (-9, 0, 0),
                            'head': (-2, 2, 2), 'jaw': (6, 0, 0), **face(wide=0.6, fear=0.6, round_=0.1, hollow=0.8),
                            **arms(L=(0.28, -0.04, 0.34), R=(0.24, -0.28, 0.34)), **hands(curl=4, spread=6)}, L=((0.0, 0.2, 0.9), (0.2, 0.4, 0.8)),
                            R=((0.0, 0.2, 0.9), (-0.2, 0.3, 0.8)))
    _knelt(c, mod, sk, led(3, (6, 'out', 0.3, ward), (15, 'smooth', 0.3, gives)), ON_KNEES)
    return shaken(lived(c, mod, lambda f: 1.0 - smooth(26, 42, f)), 3, 14, 0.7)


# ---- his coming

def arrive(sk, mod):
    """He stands asleep. The eyes open on the eighty-fourth frame, close on it, and open: black, and all the way. The head comes slowly up
    and round to you; and one hand is lifted and held open."""
    c = _told('arrive', sk, mod, 320)
    asleep = {'hips': (-0.004, -0.010, 0.004), 'hips_rot': (1, 0, 0), 'spine': (2, 0, 0), 'chest': (4, -2, 0), 'neck': (6, -5, 0),
              'head': (15, -9, -3), **face(lids=1.0, wide=0.0, furl=1.0)}
    turned = {'neck': (4, -7, 0), 'head': (6, -14, 1)}
    to_you = {'hips': (0.004, -0.006, 0.006), 'hips_rot': (0, 0, 0), 'spine': (0, 0, 0), 'chest': (0, 0, 0), 'neck': (1, 0, 0), 'head': (-1, 0, 0)}
    lifted = palms(mod, sk, {**to_you, **arms(L=(0.13, -0.33, 0.42)), **hand('L', curl=26, fingers=(-6, 8, 18, 26))}, L=((-0.1, 0.9, 0.3), (0.05, 0.15, 1.0)))
    opened = palms(mod, sk, {**to_you, 'chest': (2, -3, 0), 'head': (3, 0, -3), **arms(L=(0.16, -0.27, 0.45)),
                             **hand('L', curl=2, fingers=(-8, 0, 5, 10), spread=7)}, L=((0.0, 0.9, 0.4), (0.1, 0.1, 1.0)))
    left = lambda p: {k: v for k, v in p.items() if k[-1] == 'L' and k[:4] in ('hang', 'wris', 'curl', 'spre', 'fing')}  # noqa: E731
    shut = {k: v for k, v in asleep.items() if k.startswith('morph_')}  # (the picture is black yet: he sinks into it from as he is carried)
    strung(c, [(46, 'smooth', 0.5, asleep), (84, 'linear', 0.0, asleep), (128, 'smooth', 1.0, turned), (182, 'smooth', 1.0, to_you),
               (222, 'smooth', 1.0, left(lifted)), (252, 'smooth', 1.0, opened), (276, 'linear', 0.5, opened)], start=shut)
    for f, ease, lids, wide in ((93, 'out', 0.58, 0.0), (103, 'smooth', 0.82, 0.0), (121, 'smooth', 0.02, 0.20), (196, 'linear', 0.05, 0.10),
                                (240, 'smooth', 0.35, 0.0)):
        c.key(f, ease=ease, morph_lids=(lids,), morph_wide=(wide,))
    c.key(104, ease='linear', morph_furl=(1.0,))
    c.key(150, ease='smooth', morph_furl=(-0.08,))
    return standing(lived(c, mod), mod)


# ---- his change

BREAK = 60
SWAP = 100  # from here on the hunted man's own clips play under the change (src/data/modelStages.ts): stooped over his hands, he stands as they do


def phase(sk, mod):
    """From the sleeper's carriage into the hunted man's (`stage` 0 to 1). The eyes close and the breath stops; something draws the head up
    out of its sleep, a tremor running up him from the fingers; the eyes and the mouth open and there is no cry; the white runs out from
    his temples and the flesh sinks; he brings his hands up and sees them; he sags, and draws himself up afraid."""
    c = _told('phase', sk, mod, 150)
    b1 = mod.base(sk, stage=1)
    bows = {'hips': (0.0, -0.014, 0.004), 'spine': (3, 0, 0), 'chest': (5, 0, 0), 'neck': (6, 0, 0), 'head': (13, 0, -2),
            **face(lids=1.0, furl=0.6, breath=0.2), **arms(L=(0.15, -0.49, 0.21), R=(0.14, -0.52, 0.17))}
    drawn = palms(mod, sk, {'hips': (0.0, -0.004, -0.010), 'hips_rot': (-2, 0, 0), 'spine': (-3, 0, 0), 'chest': (-4, 0, 0), 'neck': (-2, 0, 0),
                            'head': (3, 0, -3), 'clavL': (0, 0, 6), 'clavR': (0, 0, -6), 'jaw': (0, 0, 0),
                            **face(lids=1.0, wide=0.0, fear=0.0, round_=0.0, brow=0.8, furl=1.0, breath=1.0),  # (the lips shut until the break)
                            **arms(L=(0.22, -0.29, 0.36), R=(0.16, -0.42, 0.29)), **hands(curl=34, thumb=14, spread=-3)},
                            L=((-0.4, -0.8, 0.0), (0, -0.2, 1.0)), R=((0.4, -0.8, 0.0), (0, -0.2, 1.0)))
    taut = {**drawn, 'spine': (-6, 0, 0), 'chest': (-9, 0, 0), 'neck': (-8, 0, 0), 'head': (-13, 0, 2), 'clavL': (0, 0, 10), 'clavR': (0, 0, -10),
            'hangL': drawn['hangL'] + [0.0, 0.05, 0.01], 'hangR': drawn['hangR'] + [0.0, 0.06, 0.02], **hands(curl=58, thumb=26, spread=-4),
            **face(lids=1.0, wide=0.0, fear=0.0, round_=0.0, brow=1.0, furl=1.1, breath=1.2)}
    wide = palms(mod, sk, {'hips': (0.0, -0.020, -0.050), 'hips_rot': (-6, 0, 0), 'spine': (-8, 0, 1), 'chest': (-14, 2, 4), 'neck': (-9, 0, 0),
                           'head': (-12, 0, -3), 'jaw': (15, 0, 0), 'clavL': (0, 0, 10), 'clavR': (0, 0, -4),
                           **face(lids=0.0, wide=1.0, fear=1.0, brow=1.0, round_=0.55, furl=-0.45, breath=1.4),
                           **arms(L=(0.48, 0.02, 0.20), R=(0.46, -0.17, 0.18)), **elbows(L=(0.3, -0.8, -0.5), R=(0.3, -0.8, -0.5)),
                           **hands(curl=-8, thumb=0, spread=16)}, L=((0.0, -0.3, 1.0), (1.0, 0.3, 0.1)), R=((0.0, -0.3, 1.0), (-1.0, -0.1, 0.1)))
    rigid = palms(mod, sk, {**wide, 'hips': (-0.012, -0.024, -0.056), 'spine': (-9, 0, 2), 'chest': (-16, 5, 6), 'neck': (-10, 0, 0),
                            'head': (-15, 4, -5), 'jaw': (13, 0, 0), 'clavL': (0, 0, 13), 'clavR': (0, 0, 0),
                            **arms(L=(0.43, 0.14, 0.17), R=(0.43, -0.29, 0.22)), **hands(curl=-2, thumb=0, spread=14)},
                            L=((0.0, -0.2, 1.0), (0.9, 0.5, 0.1)), R=((0.0, -0.3, 1.0), (-0.9, -0.4, 0.2)))
    sees = palms(mod, sk, {'hips': (0.0, -0.040, -0.015), 'hips_rot': (2, 0, 0), 'spine': (4, 0, 0), 'chest': (6, 0, 0), 'neck': (7, 0, 0),
                           'head': (15, 5, 0), 'jaw': (6, 0, 0), 'clavL': (0, 0, 3), 'clavR': (0, 0, -3),
                           **face(wide=1.0, fear=0.8, brow=0.8, round_=0.2, furl=-0.2, breath=0.3),
                           **arms(L=(0.02, -0.17, 0.35), R=(0.03, -0.23, 0.33)), **elbows(L=(0.8, -0.8, 0.0), R=(0.8, -0.8, 0.0)),
                           **hands(curl=12, thumb=4, spread=8)}, L=((-0.2, 0.6, -0.8), (0.0, 0.7, 0.6)), R=((0.2, 0.6, -0.8), (0.0, 0.7, 0.6)))
    other = {**sees, 'head': (17, -8, 0), 'chest': (7, -3, 0), 'hangL': sees['hangL'] + [0.0, -0.02, 0.0],
             'hangR': sees['hangR'] + [0.0, 0.035, 0.01], **hands(curl=22, thumb=8, spread=6)}
    sags = {'hips': (0.0, -0.095, -0.005), 'hips_rot': (4, 0, 0), 'spine': (5, 0, 0), 'chest': (7, 0, 0), 'neck': (3, 0, 0), 'head': (14, 0, 0),
            'jaw': (3, 0, 0), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0), **face(wide=0.5, fear=0.6, brow=0.6, round_=0.0, furl=0.0, breath=-0.3),
            **arms(L=(0.09, -0.44, 0.27), R=(0.10, -0.47, 0.23)), 'elbowL': b1['elbowL'], 'elbowR': b1['elbowR'], 'wristL': b1['wristL'],
            'wristR': b1['wristR'], **hands(curl=4, thumb=6, spread=6)}
    beats = [(17, 'smooth', 0.5, bows), *led(6, (39, 'smooth', 0.3, drawn)), (57, 'smooth', 0.0, taut), *led(5, (BREAK + 2, 'out', 0.1, wide)),
             *led(3, (80, 'smooth', 0.1, rigid)), *led(5, (93, 'smooth', 0.3, sees)), (108, 'smooth', 0.4, other), (123, 'smooth', 0.5, sags),
             (138, 'smooth', 0.2, {'hips': (0.0, 0.012, 0.0), 'spine': (-3, 0, 0), 'chest': (-4, 0, 0), 'neck': (0, 0, 0), 'head': (-5, 7, 0),
                                   **face(wide=0.95, fear=0.8, breath=0.6)})]
    kept = {k for *_, pose in beats for k in pose}
    strung(c, beats, end={k: v for k, v in b1.items() if k in kept and k not in mod.CARRIED[0]})
    c.key(0, stage=(0.0,), morph_whiten=(0.0,), morph_hollow=(0.0,))
    c.key(BREAK + 4, ease='linear', morph_whiten=(0.0,))
    c.key(114, ease='smooth', morph_whiten=(1.0,))
    c.key(BREAK + 8, ease='linear', morph_hollow=(0.0,))
    c.key(108, ease='smooth', morph_hollow=(1.0,))
    c.key(82, ease='linear', stage=(0.0,))
    c.key(140, ease='smooth', stage=(1.0,))
    lived(c, mod, lambda f: 1.0 - smooth(20, 34, f) * smooth(100, 84, f))  # (his breath stops)
    shaken(c, 20, 57, 1.1)
    shaken(c, 61, 82, 0.9)
    away = {s: np.asarray(b1['foot' + s], float) - np.asarray(c.base['foot' + s], float) for s in 'LR'}
    spun = {s: float(b1['foot' + s + '_rot'][1]) - float(c.base['foot' + s + '_rot'][1]) for s in 'LR'}
    footed(c, mod, 'R', [(BREAK, BREAK + 9, away['R'], spun['R'], 0.045)])
    footed(c, mod, 'L', [(122, 133, away['L'], spun['L'], 0.035)])
    for s in 'LR':
        c.key(100, ease='linear', **{'knee' + s: c.base['knee' + s]})
        c.key(140, ease='smooth', **{'knee' + s: b1['knee' + s]})
    return c.mark(snd_breath=2, snd_gasp=BREAK, snd_wither=66, snd_clock=124, swap=SWAP)
