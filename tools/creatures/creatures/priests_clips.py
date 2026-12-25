"""
How Nasht and Kaman-Thah stand, walk and are struck (docs/creature_models/nasht_kaman_thah.md, Phase 21c). They are two men, and never in step: each has
his own breath, his own weight to shift and his own feet.

  idle   one speaks, and the other listens; then the first shakes his head, slowly, and the other shakes his just after him; and then it is the other who
         speaks ("And the priests shook their pshent-bearing heads and vowed it would be the death of his soul")
  walk   slow, their robes to the ground and their hands in their sleeves
  run    the same men in haste: leaning, their hands still in their sleeves, their beards laid back
  turn   shuffled round on the spot, the inner man first
  hurt   the one the blow was nearest gives to it; the other's head comes round to him

Their blows are priests_blows.py's, and how they go down priests_fall.py's. Their left is +x, they face +z; metres, 60 frames a second.
"""

from __future__ import annotations

from math import cos, pi, radians, sin

import numpy as np

from biped_gait import Foot, Footwork, hermite
from keykit import Clip
from motion import wander
from priests_plan import J, MEN, STANDS
from priests_pose import feet, step, stood

SOLE = {m: {**{k: J[m][k] for k in ('ankle', 'ball')}, 'heel': J[m]['ankle'][2] - 0.035} for m in MEN}


def ramp(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def over(f, a, b, soft=14):
    """How far frame `f` is within a..b, softly at both ends."""
    return ramp((f - a) / soft) * ramp((b - f) / soft)


def ride(ch, m, by, share=0.3):
    """His folded arms swing a little farther than his breast, which carries them (priests_rig, `ride`)."""
    for s in 'LR':
        ch.add(f'{m}_hand{s}', np.asarray(by, float) * share)


def breathe(ch, m, breath):
    """`breath` -1..1: the ribs, the shoulders a little after, the folded arms lifted on it."""
    ch.add(f'{m}_chest', (-1.1 * breath, 0.0, 0.0)).add(f'{m}_neck', (0.7 * breath, 0.0, 0.0))
    ch.add(f'{m}_clavL', (0.0, 0.0, 1.3 * breath)).add(f'{m}_clavR', (0.0, 0.0, -1.3 * breath))
    ride(ch, m, (0.0, 0.0055 * breath, 0.0035 * breath))


def lean(ch, m, w):
    """His weight over his left foot (`w` 1) or his right (-1)."""
    ch.add(f'{m}_hips', (0.020 * w, -0.006 * abs(w), 0.0)).add(f'{m}_hips_rot', (0.0, 1.5 * w, 1.8 * w))
    ch.add(f'{m}_spine', (0.0, -0.8 * w, -1.6 * w)).add(f'{m}_chest', (0.0, -0.7 * w, -1.0 * w)).add(f'{m}_neck', (0.0, 0.0, 0.7 * w))
    ride(ch, m, (0.017 * w, 0.0, 0.0))


def look(ch, m, up=0.0, to=0.0, tip=0.0):
    """His head (and his neck a third of it): lifted, turned to his left, tipped to his left shoulder, degrees."""
    ch.add(f'{m}_neck', (-0.35 * up, 0.35 * to, -0.30 * tip)).add(f'{m}_head', (-0.65 * up, 0.65 * to, -0.70 * tip))
    ch.add(f'{m}_crown', (0.0, 0.0, 0.0))


def speak(f, seed):
    """How wide a mouth is, talking slowly: words of a syllable or three, and breaths between them."""
    a = max(0.0, sin(2 * pi * f / 13.0 + seed)) * (0.55 + 0.45 * sin(2 * pi * f / 37.0 + 2.1 * seed))
    b = max(0.0, sin(2 * pi * f / 8.3 + 1.7 * seed)) * 0.45
    return (a + b) * ramp(1.4 + 2.2 * sin(2 * pi * f / 88.0 + seed))


IDLE = 640
SAYS = {'n': (24, 178), 'k': (344, 486)}
SHAKES = {'n': ((196, 296),), 'k': ((224, 318), (500, 566))}
NODS = {'n': (412, 456), 'k': (92, 140)}
WEIGHT = {'n': (0.72, ((60, -0.6), (232, 0.9), (420, -0.2), (580, 0.72))), 'k': (-0.55, ((30, -0.55), (150, 0.7), (330, -0.8), (520, 0.35)))}


def _weight(m, f):
    """Where his weight is, moved over from time to time and held there."""
    was, moves = WEIGHT[m]
    at = moves[-1][1]
    for start, to in moves:
        at = at + (to - at) * ramp((f - start) / 38.0)
    return at


def _shake(m, f):
    """A head shaken, no: out to one side, the other, and back, slower and smaller as it goes."""
    out = 0.0
    for a, b in SHAKES[m]:
        if a < f < b:
            t = (f - a) / (b - a)
            out += sin(2 * pi * 2.5 * t ** 0.88) * (1.0 - 0.45 * t) * ramp(t * 7.0) * ramp((1.0 - t) * 3.5)
    return out


def idle(sk, mod):
    c = Clip('idle', IDLE, loop=True, base=stood())
    beats, seed = {'n': 5, 'k': 4}, {'n': 0.4, 'k': 2.9}
    toward = {'n': -1.0, 'k': 1.0}  # the way the other stands

    def layer(f, ch):
        for m in MEN:
            u, w = f / IDLE, toward[m]
            says, hears = over(f, *SAYS[m], 22), over(f, *SAYS['k' if m == 'n' else 'n'], 30)
            breathe(ch, m, wander(u, beats[m], seed[m]))
            lean(ch, m, _weight(m, f))
            look(ch, m, up=1.4 * wander(u, 3, seed[m] + 1.0) + 3.0 * says, to=1.6 * wander(u, 2, seed[m] + 2.0) - 5.0 * w * says + 13.0 * w * hears, tip=3.2 * w * hears)
            ch.add(f'{m}_chest', (0.0, 3.0 * w * hears - 1.5 * w * says, 0.0))
            ch.add(f'{m}_jaw', (9.0 * speak(f, seed[m]) * says, 0.0, 0.0))
            ch.add(f'{m}_head', (1.8 * says * sin(2 * pi * f / 46.0 + seed[m]), 1.8 * says * sin(2 * pi * f / 71.0), 0.0))  # (his head goes with his words)
            for a, b in (NODS[m],):  # a nod, and half of another
                if a < f < b:
                    t = (f - a) / (b - a)
                    ch.add(f'{m}_head', (7.5 * max(0.0, sin(3 * pi * t)) * (1.0 - 0.5 * t), 0.0, 0.0)).add(f'{m}_neck', (2.5 * sin(pi * t), 0.0, 0.0))
            no = _shake(m, f)
            late = _shake(m, f - 4)
            ch.add(f'{m}_head', (2.5 * abs(late), 11.0 * no, -2.2 * no)).add(f'{m}_neck', (1.5 * abs(late), 4.5 * _shake(m, f + 2), 0.0))
            ch.add(f'{m}_chest', (0.0, 1.6 * late, 0.0))
            ch.add(f'{m}_crown', (0.0, -1.6 * (no - late), 2.4 * (no - late)))
            ch.add(f'{m}_beard1', (0.0, 0.0, 4.0 * _shake(m, f - 6)))
            if m == 'n':
                ch.add('n_beard2', (0.0, 0.0, 5.5 * _shake(m, f - 10)))
            hush = wander(u, 6, seed[m] + 4.0)  # the hands move in the sleeves
            ch.add(f'{m}_handL', (0.004 * hush, 0.003 * hush, 0.0)).add(f'{m}_handR', (0.003 * hush, -0.004 * hush, 0.0))
    c.layer(layer)
    for m in MEN:
        for s in 'LR':
            c.plant(f'foot{m.upper()}{s}', 0, IDLE)
    c.mark(cry=SAYS['n'][0] + 6)
    return c


# -- going -------------------------------------------------------------------------------------------------------------------------------

SET = {'n': 0.088, 'k': 0.118}  # how far out each foot goes
STEPS = {'n': {'L': 0.0, 'R': 0.5}, 'k': {'L': 0.36, 'R': 0.86}}  # (never in step)


def _going(name, frames, stride, shape, bob, lean_, sway):
    """Both men walking or running: each on his own feet, his folded arms riding on him."""
    def make(sk, mod):
        base = stood()
        for m in MEN:
            base[f'{m}_yaw'] = np.array([-2.0 if m == 'n' else 2.0])
        c = Clip(name, frames, loop=True, stride=stride, base=base)
        how = {m: {s: Foot(STEPS[m][s], **shape, yaw=-6.0) for s in 'LR'} for m in MEN}
        work = {m: {s: Footwork(SOLE[m], s, np.array([SET[m] * (1 if s == 'L' else -1), J[m]['ankle'][1], J[m]['ankle'][2] + 0.030]) + STANDS[m]) for s in 'LR'} for m in MEN}

        def layer(f, ch):
            u = f / frames
            for m in MEN:
                gone = {}
                for s in 'LR':
                    ankle, rot, bend, (_, _, gone[s]) = work[m][s].at(u, how[m][s], stride)
                    ch[f'{m}_foot{s}'], ch[f'{m}_foot{s}_rot'], ch[f'{m}_toe{s}'] = ankle, np.array(rot), np.array([bend])
                v = u - STEPS[m]['L']  # 0 as his left heel strikes
                wide = 1.0 if m == 'n' else 1.12
                a, b = 2 * pi * v, 4 * pi * v
                rise = bob * -cos(b - 0.5)  # lowest just after a heel strikes
                side = 0.016 * sway * sin(a - 0.35)
                ch.add(f'{m}_hips', (side, rise - 0.4 * bob - (0.006 if m == 'n' else 0.022), 0.0)).add(f'{m}_hips_rot', (0.25 * lean_, -4.5 * wide * cos(a), 2.4 * sway * sin(a - 0.2)))
                ch.add(f'{m}_spine', (0.35 * lean_, 2.2 * wide * cos(a - 0.25), -1.5 * sway * sin(a - 0.35)))
                ch.add(f'{m}_chest', (0.40 * lean_ + 1.2 * sin(b), 3.8 * wide * cos(a - 0.45), -1.3 * sway * sin(a - 0.5)))
                ch.add(f'{m}_neck', (-0.45 * lean_, -0.8 * cos(a - 0.6), 0.6 * sway * sin(a - 0.6))).add(f'{m}_head', (-0.50 * lean_ - 1.6 * sin(b - 0.5), -0.7 * cos(a - 0.8), 0.7 * sway * sin(a - 0.8)))
                ch.add(f'{m}_crown', (1.0 * sin(b - 1.1), 0.0, -0.9 * sway * sin(a - 1.2)))
                ch.add(f'{m}_clavL', (0.0, 2.0 * cos(a - 0.4), 0.0)).add(f'{m}_clavR', (0.0, 2.0 * cos(a - 0.4), 0.0))
                ride(ch, m, (side + 0.012 * wide * cos(a - 0.9), rise + 0.4 * bob * cos(b - 1.7), 0.0))
                off = np.radians(lean_) * (0.20 if m == 'k' else 0.10)  # as he leans into it they are held off him, and his elbows out
                for s, g in (('L', 1.0), ('R', -1.0)):
                    ch.add(f'{m}_hand{s}', (0.0, 0.0, off)).add(f'{m}_elbow{s}', (0.0, 1.2 * off, 2.0 * off))
                ch.add(f'{m}_sleeveL', (2.5 * sin(b - 1.2), 0.0, 1.5 * sway * sin(a - 1.0))).add(f'{m}_sleeveR', (2.5 * sin(b - 1.5), 0.0, 1.5 * sway * sin(a - 1.0)))
                ch.add(f'{m}_beard1', (-0.35 * lean_ + 2.5 * sin(b - 1.4), 0.0, -2.0 * sway * sin(a - 0.9)))
                if m == 'n':
                    ch.add('n_beard2', (-0.30 * lean_ + 4.0 * sin(b - 2.0), 0.0, -3.0 * sway * sin(a - 1.5)))
                for k, column in enumerate(('F', 'FL', 'L', 'BL', 'B', 'BR', 'R', 'FR')):  # the skirts swing round after the hips
                    q = radians(45.0 * k)
                    ch.add(f'{m}_tail{column}', (1.6 * sway * cos(q) * sin(b - 0.8), 0.0, 1.8 * sway * sin(a - 0.9 - 0.25 * sin(q))))
                    ch.add(f'{m}_tail{column}2', (0.0, 0.0, 2.6 * sway * sin(a - 1.7)))
        c.layer(layer)
        marks = {}
        for m in MEN:
            for s in 'LR':
                ft, who = how[m][s], f'{m.upper()}{s}'
                start, stance = ft.phase * frames, ft.duty * frames
                c.plant('heel' + who, int(np.ceil(start)) + 1, int(np.floor(start + stance * ft.rise)) - 1)
                c.plant('ball' + who, int(np.ceil(start + stance * ft.flat)) + 1, int(np.floor(start + stance)) - 1)
                marks['foot' + who] = int(round(start + stance * ft.flat * 0.7)) % frames
        c.mark(**marks)
        return c
    return make


walk = _going('walk', 64, 1.14, dict(duty=0.62, lift=0.065, strike=13.0, push=26.0), 0.011, 3.0, 1.0)
run = _going('run', 44, 1.62, dict(duty=0.46, lift=0.100, strike=10.0, push=38.0), 0.024, 13.0, 1.25)


def turn(sk, mod):
    """Round to their left on the spot: their feet go about the middle between them, the inner man's first, and each man's shoulders lead his feet."""
    frames, angle, duty = 76, 0.72, 0.64
    phases = {'n': {'L': 0.0, 'R': 0.22}, 'k': {'L': 0.46, 'R': 0.70}}
    base = stood()
    c = Clip('turn', frames, loop=True, stride=angle, base=base)
    home = feet(base, 'n') | feet(base, 'k')

    def about(p, a):
        return np.array([p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)])

    def layer(f, ch):
        for m in MEN:
            lifted = 0.0
            for s, phase in phases[m].items():
                v = (f / frames - phase) % 1.0
                if v < duty:
                    a, up = angle * (0.5 - v / duty) * duty, 0.0
                else:
                    k = (v - duty) / (1 - duty)
                    a, up = angle * duty * (-0.5 + hermite(k, 0.0, 1.0, 0.0, 0.0)), sin(pi * k)
                    lifted += (1.0 if s == 'L' else -1.0) * up
                foot = f'{m}_foot{s}'
                ch[foot] = about(home[foot], a) + [0.0, 0.050 * up, 0.0]
                ch[foot + '_rot'] = np.array([13.0 * up, home[foot + '_rot'][1] + np.degrees(a), 0.0])
                ch[f'{m}_toe{s}'] = np.array([4.0 * up])
            q = 2 * pi * (f / frames - phases[m]['L'])
            breathe(ch, m, 0.5 * sin(q))
            lean(ch, m, -1.1 * lifted)
            ch.add(f'{m}_hips', (0.0, -0.008 + 0.006 * abs(lifted), 0.0)).add(f'{m}_hips_rot', (0.0, 5.0 * sin(q - 0.5), 0.0))
            ch.add(f'{m}_chest', (0.0, 4.0 + 3.5 * sin(q + 0.2), 0.0))
            look(ch, m, up=-1.0 * abs(lifted), to=9.0 + 3.0 * sin(q + 0.7))
            ch.add(f'{m}_crown', (0.0, 0.0, -1.4 * lifted))
            for k in range(8):
                name = ('F', 'FL', 'L', 'BL', 'B', 'BR', 'R', 'FR')[k]
                ch.add(f'{m}_tail{name}2', (0.0, 0.0, 2.0 * sin(q - 1.4)))
    c.layer(layer)
    c.mark(**{f'foot{m.upper()}{s}': int(round(p * frames)) % frames for m in MEN for s, p in phases[m].items()})
    return c


# -- struck ------------------------------------------------------------------------------------------------------------------------------


def _struck(name, hit, back, steps, other=5):
    """Struck: `hit` as it lands, `back` as he comes back past where he stood, each the keys to add {man: {channel: how much}}; the man it was not aimed
    at comes `other` frames after. `steps` {(man, side): (from frame, how far across, how far ahead)}: a foot that gives, and comes home."""
    def make(sk, mod):
        frames = 30
        r = stood()
        c = Clip(name, frames, base=r)
        c.key(0, **r)
        still = lambda m, k: np.asarray(r.get(f'{m}_{k}', (0.0, 0.0, 0.0)), float)  # noqa: E731
        first = max(MEN, key=lambda m: abs(np.asarray(hit[m].get('chest', (0, 0, 0)), float)).sum())
        for m in MEN:
            late = 0 if m == first else other
            for k in hit[m]:
                rest = still(m, k)
                c.key(0, **{f'{m}_{k}': rest})
                lag = {'neck': 1, 'head': 2, 'crown': 3, 'beard1': 3, 'beard2': 5, 'sleeveL': 2, 'sleeveR': 3}.get(k, 0)
                full = rest + np.asarray(hit[m][k], float)
                past = rest + np.asarray(back[m].get(k, -0.25 * np.asarray(hit[m][k], float)), float)
                c.key(4 + late + lag, ease='out', **{f'{m}_{k}': full})
                c.key(13 + late + lag, ease='smooth', **{f'{m}_{k}': past})
                c.key(frames, ease='smooth', **{f'{m}_{k}': rest})
            for s in 'LR':
                who = f'foot{m.upper()}{s}'
                if (m, s) not in steps:
                    c.plant(who, 0, frames)
                    continue
                at, out, on = steps[(m, s)]
                home = feet(r, m, s)
                there = {k: (v + [out, 0.0, on] if k.endswith('foot' + s) else v) for k, v in home.items()}
                step(c, m, s, at, at + 6, home, there, 0.045)
                step(c, m, s, frames - 9, frames - 1, there, home, 0.040)
                c.plant(who, at + 7, frames - 10)
        c.mark(cry=6)
        return c
    return make


def _arms(by):
    """His folded arms, which go with his breast, a little farther than it."""
    return {'handL': np.asarray(by) * 0.22, 'handR': np.asarray(by) * 0.22}


hurt_front = _struck('hurt_front', {
    'k': dict(hips=(0.0, -0.020, -0.050), hips_rot=(-6, 3, 0), spine=(-6, 2, 0), chest=(-9, 4, 0), neck=(9, 0, 0), head=(13, -3, 0), crown=(-3, 0, 0), jaw=(8, 0, 0), beard1=(-9, 0, 0), clavL=(0, 0, 7), clavR=(0, 0, -7),
              **_arms((0.0, -0.010, -0.052)), sleeveL=(8, 0, 0), sleeveR=(9, 0, 0)),
    'n': dict(hips=(0.0, -0.012, -0.022), spine=(-2, -4, 0), chest=(-4, -8, 0), neck=(3, -9, 0), head=(3, -16, 0), crown=(-2, 0, 0), jaw=(4, 0, 0), beard1=(-5, 0, 0), beard2=(-8, 0, 0), **_arms((-0.012, 0.0, -0.022)))},
    {'k': dict(hips=(0.0, -0.014, 0.016), chest=(5, -2, 0), head=(-4, 2, 0)), 'n': dict(head=(0, -10, 0), neck=(0, -5, 0))}, {('k', 'R'): (2, -0.015, -0.115), ('n', 'L'): (6, 0.03, -0.06)})
hurt_back = _struck('hurt_back', {
    'n': dict(hips=(0.0, -0.022, 0.055), hips_rot=(5, -3, 0), spine=(8, -3, 0), chest=(9, -4, 0), neck=(-9, 0, 0), head=(-12, 3, 0), crown=(4, 0, 0), jaw=(8, 0, 0), beard1=(12, 0, 0), beard2=(16, 0, 0), clavL=(0, 0, 5),
              clavR=(0, 0, -5), **_arms((0.0, -0.030, 0.190)), sleeveL=(-8, 0, 0), sleeveR=(-9, 0, 0)),
    'k': dict(hips=(0.0, -0.012, 0.020), spine=(2, 5, 0), chest=(3, 10, 0), neck=(-2, 12, 0), head=(-3, 21, 0), crown=(2, 0, 0), jaw=(3, 0, 0), beard1=(4, 0, 0), **_arms((0.022, -0.008, 0.020)))},
    {'n': dict(hips=(0.0, -0.012, -0.012), chest=(-4, 2, 0), head=(5, -2, 0)), 'k': dict(head=(0, 13, 0), neck=(0, 7, 0))}, {('n', 'R'): (1, -0.01, 0.125), ('k', 'L'): (7, 0.02, 0.05)})
hurt_left = _struck('hurt_left', {
    'n': dict(hips=(-0.060, -0.020, 0.0), hips_rot=(2, -4, -5), spine=(2, -4, -8), chest=(3, -6, -9), neck=(2, 3, 9), head=(3, 6, 12), crown=(0, 0, 4), jaw=(8, 0, 0), beard1=(0, 0, 8), beard2=(0, 0, 12), clavL=(0, 0, -8),
              **_arms((-0.095, -0.030, 0.150)), sleeveL=(0, 0, -8), sleeveR=(0, 0, -8)),
    'k': dict(hips=(-0.022, -0.012, 0.0), hips_rot=(0, 2, -2), spine=(0, 3, -3), chest=(0, 7, -3), neck=(0, 12, 0), head=(0, 22, 3), crown=(0, 0, 2), jaw=(3, 0, 0), **_arms((-0.010, 0.0, 0.0)))},
    {'n': dict(hips=(0.012, -0.012, 0.0), chest=(0, 4, 2), head=(0, 10, -3)), 'k': dict(head=(0, 14, 0), neck=(0, 8, 0))}, {('n', 'R'): (1, -0.095, 0.0), ('k', 'R'): (7, -0.055, 0.0)})
hurt_right = _struck('hurt_right', {
    'k': dict(hips=(0.055, -0.024, 0.0), hips_rot=(3, 4, 5), spine=(4, 4, 8), chest=(5, 6, 8), neck=(2, -3, -9), head=(4, -6, -12), crown=(0, 0, -4), jaw=(9, 0, 0), beard1=(0, 0, -8), clavR=(0, 0, 8), **_arms((0.090, -0.036, 0.120)),
              sleeveL=(0, 0, 8), sleeveR=(0, 0, 8)),
    'n': dict(hips=(0.020, -0.012, 0.0), hips_rot=(0, -2, 2), spine=(0, -3, 3), chest=(0, -7, 3), neck=(0, -11, 0), head=(0, -20, -3), crown=(0, 0, -2), jaw=(3, 0, 0), beard2=(0, 0, -5), **_arms((0.010, 0.0, 0.0)))},
    {'k': dict(hips=(-0.010, -0.012, 0.0), chest=(0, -4, -2), head=(0, -10, 3)), 'n': dict(head=(0, -13, 0), neck=(0, -7, 0))}, {('k', 'L'): (1, 0.090, 0.0), ('n', 'L'): (8, 0.050, 0.0)})

MAKES = {'idle': idle, 'walk': walk, 'run': run, 'turn': turn, 'hurt_front': hurt_front, 'hurt_back': hurt_back, 'hurt_left': hurt_left, 'hurt_right': hurt_right}


def _all():
    out = dict(MAKES)
    for name in ('priests_blows', 'priests_fall'):
        out.update(__import__(name).MAKES)
    return out


def one(name, sk, mod):
    """One of their clips, made (to look at while it is keyed)."""
    return (MAKES.get(name) or _all()[name])(sk, mod)


def clips(sk, mod):
    return [make(sk, mod) for make in _all().values()]
