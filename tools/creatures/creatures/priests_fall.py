"""
The priests brought up short, and the end of them (docs/creature_models/nasht_kaman_thah.md). Rocked, it is Kaman-Thah, the elder, who goes back a step,
and Nasht's hand catches him under the arm. At their death it is Nasht's knees that go; Kaman-Thah turns, goes down on his own beside him and takes hold
of him, and they are knelt together, crown to crown, when the flame they came out of takes them back. Invented to fit: the tale never harms them.
"""

from __future__ import annotations

import numpy as np

import biped
from priests_blows import alive, arms, begun, hangs, man
from priests_plan import COLUMNS, FACES, HEM, MEN, ROWS, ROBE_Z, TOP
from priests_pose import feet, flat, of, posed, reach, riding, step, stood
from rig import between, qinv, qmul, qrot, quat

GROUND = 0.030  # how high the cloth of a robe lies that is let down round a kneeling man


def pooled(sk, keys, m, spread=1.0, lay=None):
    """`keys` with man `m`'s robe let down round him as he kneels in them: each column falls from his hips to the ground and lies along it. `lay` {column:
    the way its lower half lies, degrees round from straight out}: where there is no room for it, the cloth goes along him and not away."""
    from priests_rig import told
    out = dict(keys)
    rig = posed(sk, {**keys, **{f'{m}_lay{c}{k}': (0.0, 0.0, 0.0) for c in COLUMNS for k in ('', '2')}})
    me = rig.men[m]
    lay = lay or {}
    for k, c in enumerate(COLUMNS):
        a = np.radians(45.0 * k)
        out_ = np.array([np.sin(a), 0.0, np.cos(a)])
        top = me.wp['tail' + c]
        for name, low, way in (('tail' + c, 0.095, out_), (f'tail{c}2', GROUND, None)):
            if way is None:
                b = a + np.radians(lay.get(c, 0.0))
                way = np.array([np.sin(b), 0.0, np.cos(b)])
            long = me.long[name]
            down = float(np.clip(top[1] - low, -long, 0.985 * long))
            along = np.sqrt(long * long - down * down) * (spread if name.endswith('2') else 1.0)
            d = way * along + [0.0, -down, 0.0]
            d = d / np.linalg.norm(d)
            above = me.wq['hips'] if name == 'tail' + c else had
            was = me.wq[name]  # (as his thighs push it, before this)
            local = qmul(qinv(me.wq['hips'] if name == 'tail' + c else me.wq['tail' + c]), was)
            now = qmul(above, local)
            want = qmul(between(qrot(now, me.way[name]), d), now)
            out[f'{m}_lay{name[4:]}'] = told(qmul(qinv(now), want))
            top = top + qrot(want, me.way[name]) * long
            had = want
    return out


def kneeling(m, s, ahead, at, yaw, out=None):
    """A foot of a man on his knees: up on its toes behind him, its heel in the air (`ahead` from where it stands)."""
    k = flat(m, s, out=out, ahead=ahead, at=at, yaw=yaw, toe=3.0)
    foot, rot, toe = (f'{m}_foot{s}', f'{m}_foot{s}_rot', f'{m}_toe{s}')
    q = quat((0.0, 1.0, 0.0), yaw)
    return {foot: k[foot] + qrot(q, np.array([0.0, 0.066, 0.147])), rot: k[rot] + [70.0, 0.0, 0.0], toe: np.array([66.0])}


def stagger(sk, mod):
    c, _, r, f = begun('stagger')
    # Kaman-Thah: his head thrown up, his arms come out of his sleeves for his balance, a step back
    hit = {**r, **of('k', hips=(0.010, -0.040, -0.115), hips_rot=(-9, 4, 3), spine=(-9, 3, 3), chest=(-11, 6, 4), neck=(9, -2, -2), head=(15, -5, -4), crown=(-4, 0, 0), jaw=(12, 0, 0), clavL=(0, 0, 10), clavR=(0, 0, -9))}
    hit = reach(sk, hit, 'k', 'L', (0.285, 1.110, 0.130), palm=(-0.3, -0.7, 0.6), fingers=(0.35, 0.35, 0.85), elbow=(0.90, -0.45, -0.25), curl=14, spread=12)
    hit = reach(sk, hit, 'k', 'R', (-0.420, 1.150, 0.215), palm=(0.2, -0.75, 0.6), fingers=(-0.55, 0.40, 0.75), elbow=(-0.90, -0.40, -0.25), curl=8, spread=16)
    c.key(6, ease='out', **man(hit, 'k'))
    sways = {**r, **of('k', hips=(0.020, -0.052, -0.100), hips_rot=(-3, 5, 2), spine=(1, 4, 2), chest=(4, 7, 3), neck=(6, 3, 2), head=(2, 8, 3), crown=(3, 0, 0), jaw=(5, 0, 0))}
    sways = reach(sk, sways, 'k', 'L', (0.205, 1.070, 0.245), palm=(-0.6, -0.5, -0.3), fingers=(-0.35, 0.05, 0.95), elbow=(0.92, -0.40, -0.10), curl=20, spread=4)
    sways = reach(sk, sways, 'k', 'R', (-0.330, 1.080, 0.250), palm=(0.4, -0.85, 0.2), fingers=(-0.10, 0.05, 1.0), elbow=(-0.90, -0.45, -0.20), curl=16, spread=6)
    c.key(15, ease='smooth', **man(sways, 'k'))
    c.key(f - 6, ease='smooth', **man(riding(sk, {**r, **of('k', hips=(0.004, -0.024, -0.020), chest=(7, 2, 0), neck=(7, 4, 0), head=(-4, 7, 1))}, 'k'), 'k'))
    c.key(f, ease='smooth', **man(r, 'k'))
    home = feet(r, 'k', 'R')
    there = {k: (v + [-0.020, 0.0, -0.200] if k.endswith('footR') else v) for k, v in home.items()}
    step(c, 'k', 'R', 1, 8, home, there, 0.050)
    step(c, 'k', 'R', f - 13, f - 3, there, home, 0.045)
    c.plant('footKR', 9, f - 13).plant('footKL', 0, f)
    # Nasht: his head comes round, and his hand goes out and takes the other's arm above the elbow
    sees = {**r, **of('n', hips=(-0.012, -0.018, -0.006), hips_rot=(0, -5, 0), spine=(1, -6, 1), chest=(2, -9, 2), neck=(1, -12, 0), head=(-1, -17, -2), jaw=(5, 0, 0))}
    sees = reach(sk, riding(sk, sees, 'n', 'L'), 'n', 'R', (-0.225, 1.140, 0.255), palm=(-0.80, 0.10, -0.50), fingers=(-0.45, 0.10, 0.88), elbow=(-0.55, -0.80, -0.20), curl=8, thumb=-10, spread=8)
    c.key(7, ease='smooth', **man(sees, 'n'))
    holds = {**r, **of('n', hips=(-0.045, -0.030, -0.012), hips_rot=(0, -9, 2), spine=(2, -8, 4), chest=(4, -11, 5), neck=(3, -10, 0), head=(2, -14, -1), clavR=(0, -8, 0))}
    holds = reach(sk, riding(sk, holds, 'n', 'L'), 'n', 'R', (-0.312, 1.210, 0.150), palm=(-0.97, 0.0, -0.22), fingers=(-0.28, -0.02, 0.95), elbow=(-0.35, -0.90, -0.15), curl=14, thumb=4)
    c.key(13, ease='smooth', **man(holds, 'n'))
    stays = {**holds, **of('n', hips=(-0.040, -0.026, -0.010), head=(4, -12, -1), chest=(5, -10, 4))}
    stays = reach(sk, riding(sk, stays, 'n', 'L'), 'n', 'R', (-0.292, 1.200, 0.185), palm=(-0.97, 0.0, -0.22), fingers=(-0.28, -0.02, 0.95), elbow=(-0.35, -0.90, -0.15), curl=14, thumb=4)
    c.key(20, ease='smooth', **man(stays, 'n'))
    lets = {**r, **of('n', hips=(-0.010, -0.016, 0.0), chest=(4, -4, 1), neck=(3, -7, 0), head=(-2, -8, -1))}
    lets = reach(sk, riding(sk, lets, 'n', 'L'), 'n', 'R', (-0.170, 1.110, 0.290), palm=(0.10, 0.25, -0.95), fingers=(0.35, 0.05, 0.90), elbow=(-0.80, -0.60, -0.10), curl=20, thumb=8, drop=0.6)
    c.key(f - 6, ease='smooth', **man(lets, 'n'))
    c.key(f, ease='smooth', **man(r, 'n'))
    c.plant('footNL', 0, f).plant('footNR', 0, f)
    alive(c)
    hangs(c)
    c.mark(cry=4)
    return c


def death(sk, mod):
    c, _, r, f = begun('death')
    # Nasht: struck, he bows over it, a foot goes back under him, his knees go
    c.key(5, ease='out', **man(riding(sk, {**r, **of('n', hips=(0.0, -0.030, -0.045), hips_rot=(-4, -2, 0), spine=(4, -2, 0), chest=(8, -3, 0), neck=(-4, -2, 0), head=(-10, -4, 2), jaw=(12, 0, 0))}, 'n'), 'n'))
    folds = {**r, **of('n', hips=(0.0, -0.120, -0.020), hips_rot=(10, 0, -2), spine=(12, -2, -2), chest=(14, -4, -2), neck=(8, -3, 0), head=(6, -4, 3), jaw=(8, 0, 0))}
    c.key(15, ease='smooth', **man(riding(sk, folds, 'n'), 'n'))
    down = {**r, **of('n', at=(0.0, 0.0), hips=(0.0, -0.462, 0.235), hips_rot=(2, 0, 1), spine=(8, 0, 1), chest=(10, -2, 1), neck=(14, -4, 1), head=(12, -6, 2), jaw=(4, 0, 0),
                              kneeL=(0.10, -0.35, 1.0), kneeR=(-0.10, -0.35, 1.0))}
    low = {**down, **kneeling('n', 'L', -0.02, (0.0, 0.0), FACES['n'], 0.105), **kneeling('n', 'R', -0.05, (0.0, 0.0), FACES['n'], 0.105)}
    lay = {'R': 62.0, 'BR': 38.0, 'FR': -48.0}  # (Kaman-Thah kneels on that side of him: the cloth goes before and behind)
    low = pooled(sk, riding(sk, low, 'n'), 'n', lay=lay)
    legs = {k: v for k, v in low.items() if k[:2] == 'n_' and (k[2:6] in ('foot', 'toeL', 'toeR', 'knee') or k[2:5] == 'lay')}
    c.key(9, ease='smooth', **feet(r, 'n'), **{k: np.zeros(3) for k in legs if '_lay' in k}, **of('n', kneeL=(0.10, 0.0, 1.0), kneeR=(-0.10, 0.0, 1.0)))
    c.key(27, ease='in', **man(low, 'n'), **legs)
    sinks = {**low, **of('n', hips=(-0.010, -0.505, 0.215), hips_rot=(5, -3, 3), spine=(13, -4, 4), chest=(15, -6, 4), neck=(17, -8, 2), head=(14, -9, 0), jaw=(2, 0, 0))}
    sinks = pooled(sk, riding(sk, sinks, 'n'), 'n', lay=lay)
    c.key(36, ease='out', **man(sinks, 'n'), **{k: sinks[k] for k in legs})
    ends = {**low, **of('n', hips=(-0.025, -0.500, 0.215), hips_rot=(5, -6, 4), spine=(12, -7, 6), chest=(15, -9, 6), neck=(17, -10, 2), head=(16, -9, -4), jaw=(1, 0, 0))}
    ends = pooled(sk, riding(sk, ends, 'n'), 'n', lay=lay)
    c.key(66, ease='smooth', **man(ends, 'n'), **{k: ends[k] for k in legs})
    c.key(f, ease='smooth', **man(ends, 'n'), **{k: ends[k] for k in legs})

    # Kaman-Thah: he looks round, turns to him with two steps, goes down before him and takes hold of him
    c.key(10, ease='smooth', **man(riding(sk, {**r, **of('k', chest=(4, 8, 0), spine=(2, 5, 0), neck=(3, 14, 0), head=(0, 22, 3), jaw=(8, 0, 0))}, 'k'), 'k'))
    yaw, at = 74.0, (-0.185, -0.045)
    turning = {**r, **of('k', yaw=(46.0,), at=(-0.090, -0.020), hips=(0.0, -0.045, 0.0), hips_rot=(3, 4, 0), spine=(6, 4, 0), chest=(9, 5, 0), neck=(9, 6, 0), head=(8, 8, 2), jaw=(6, 0, 0))}
    turning = reach(sk, turning, 'k', 'L', (0.235, 1.010, 0.330), palm=(-0.7, 0.2, 0.5), fingers=(0.05, -0.1, 1.0), elbow=(0.9, -0.45, -0.15), curl=12)
    turning = reach(sk, turning, 'k', 'R', (-0.215, 1.030, 0.320), palm=(0.7, 0.2, 0.5), fingers=(-0.05, -0.05, 1.0), elbow=(-0.9, -0.45, -0.15), curl=14)
    c.key(24, ease='smooth', **man(turning, 'k'))
    fl, fr = flat('k', 'L', at=at, yaw=yaw, ahead=-0.02), flat('k', 'R', at=at, yaw=yaw, ahead=-0.02)
    step(c, 'k', 'R', 12, 21, feet(r, 'k', 'R'), fr, 0.055)
    step(c, 'k', 'L', 20, 29, feet(r, 'k', 'L'), fl, 0.050)
    knelt = {**r, **of('k', yaw=(yaw,), at=at, hips=(0.0, -0.445, 0.245), hips_rot=(3, 0, 0), spine=(7, 0, 0), chest=(9, 0, 0), neck=(9, 0, 0), head=(8, 0, 2), jaw=(4, 0, 0), kneeL=(0.10, -0.35, 1.0), kneeR=(-0.10, -0.35, 1.0))}
    knelt = {**knelt, **kneeling('k', 'L', -0.02, at, yaw, 0.130), **kneeling('k', 'R', -0.02, at, yaw, 0.130)}
    round_ = {'F': 88.0, 'FL': 60.0, 'FR': -60.0}

    def held(keys, close):
        """His left hand behind Nasht's shoulder, his right on Nasht's folded arms."""
        keys = reach(sk, keys, 'k', 'L', (0.190, 0.900 - 0.02 * close, 0.585 + 0.03 * close), palm=(-0.95, -0.15, -0.10), fingers=(-0.25, 0.20, 0.95), elbow=(0.85, -0.50, -0.15), curl=14, thumb=2)
        keys = reach(sk, keys, 'k', 'R', (-0.200, 0.690 - 0.02 * close, 0.530 + 0.03 * close), palm=(0.90, 0.20, -0.20), fingers=(0.25, 0.05, 0.97), elbow=(-0.85, -0.50, -0.15), curl=20, thumb=4)
        return pooled(sk, keys, 'k', lay=round_)
    knelt = held(knelt, 0.0)
    legs = {k: v for k, v in knelt.items() if k[:2] == 'k_' and (k[2:6] in ('foot', 'toeL', 'toeR', 'knee') or k[2:5] == 'lay')}
    c.key(31, ease='smooth', **{**fl, **fr}, **{k: np.zeros(3) for k in legs if '_lay' in k}, **of('k', kneeL=(0.10, 0.0, 1.0), kneeR=(-0.10, 0.0, 1.0)))
    c.key(32, ease='smooth', **of('k', yaw=(yaw - 8.0,), at=at))
    c.key(47, ease='in', **man(knelt, 'k'), **legs)
    bends = held({**knelt, **of('k', hips=(0.0, -0.480, 0.240), hips_rot=(6, 0, 1), spine=(9, 0, 1), chest=(10, 1, 1), neck=(9, 2, 0), head=(10, 4, 3), jaw=(1, 0, 0))}, 1.0)
    c.key(62, ease='out', **man(bends, 'k'), **{k: bends[k] for k in legs})
    rests = held({**knelt, **of('k', hips=(0.0, -0.484, 0.242), hips_rot=(7, 0, 1), spine=(10, 0, 1), chest=(11, 1, 1), neck=(10, 2, 0), head=(13, 5, 4), jaw=(0, 0, 0))}, 1.0)
    c.key(f, ease='smooth', **man(rests, 'k'), **{k: rests[k] for k in legs})
    c.plant('footKR', 0, 12).plant('footKR', 22, 31).plant('footKL', 0, 20)
    alive(c, share=lambda g: 1.0 if g < 50 else max(0.25, 1.0 - (g - 50) / 40.0))
    hangs(c)
    c.mark(cry=3)
    return c


MAKES = {'stagger': stagger, 'death': death}
