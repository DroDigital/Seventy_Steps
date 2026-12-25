"""
The eldritch serpent man's stagger and his fall (docs/creature_models/serpent_man.md, "Its eldritch form"). Staggered, he is thrown back off his balance, the
arms out to catch it, and folds over his coil before he rears again. Killed, he arches up to his height with the jaw wide, hangs there, and comes down along
the ground before him from the waist to the head, on his side as a dead snake lies, one arm under him and one flung out; the coil slackens after him, and its
end goes on stirring a while when the rest is still. Invented to fit.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from hands_facing import facing
from rig import qmat
from serpent_man_eldritch_blows import begun
from serpent_man_eldritch_poses import BEND, added, alive, arm, arms, bump, head_of, mixed, rest


def stagger(sk, mod):
    c, m, _, r = begun(sk, mod, 'stagger')
    n = m['frames']
    back = added({**r, **arm('L', 'raised', move=(0.08, -0.22, -0.06), curl=-8.0), **arm('R', 'low', move=(0.04, 0.16, -0.06), curl=-8.0)}, hips=(0.03, 0.03, -0.13), hips_rot=(-15, 6, -4), spine=(-12, 4, -4), chest=(-8, 4, -3),
                 neck=(12, -4, 4), nape=(12, -4, 4), head=(12, -8, 6), jaw=(26, 0, 0), coil=(0.0, 0.05, 0.0), tip=(0.16, 0.18))
    c.key(6, ease='out', **back)
    c.key(9, ease='smooth', **added(back, hips=(0, -0.01, -0.02), neck=(-12, 0, 0), nape=(-12, 0, 0), head=(-14, 4, 0), jaw=(-6, 0, 0)))
    over = added({**r, **arms('low', move=(-0.04, 0.03, 0.06))}, hips=(-0.03, -0.10, 0.05), hips_rot=(13, -4, 4), spine=(14, -3, 3), chest=(13, -3, 0), neck=(6, 3, 0), nape=(4, 3, 0), head=(-8, 6, -4), jaw=(8, 0, 0))
    c.key(18, ease='smooth', **over)
    c.key(n - 6, ease='smooth', **added(mixed(over, r, 0.8), head=(0, -5, 3)))
    c.key(n, ease='smooth', **r)
    return alive(c, 0.9, 0.6)


LAIN = {}


def _rested(sk, keys):
    """`keys` with the trunk let down, joint by joint, until each stretch of it from the waist to the head lies on the ground."""
    from scipy.optimize import least_squares
    import serpent_man_eldritch_body as made_by
    P, _, n = made_by.joined()
    w = sk.dense()[:n]
    owner = w.argmax(1)
    names = ('hips', 'spine', 'chest', 'neck', 'nape', 'head')
    held = {b: P[:n][(owner == sk.index(b)) & (w.max(1) > 0.6)][::4] for b in names}

    def posed(v):
        out = dict(keys, hips=np.asarray(keys['hips'], float) + [0.0, v[0], 0.0])
        for k, b in enumerate(BEND):
            out[b] = np.asarray(keys[b], float) + [v[k + 1], 0.0, 0.0]
        return out

    def low(v):
        k = posed(v)
        out = []
        for b in names:
            p, q = head_of(sk, k, b, sk.head[sk.index(b)])
            out.append(float(p[1] + ((held[b] - sk.head[sk.index(b)]) @ qmat(q)[1]).min()))
        return np.array(out)

    got = least_squares(lambda v: np.concatenate([(low(v) - 0.004) / 0.004, v[:1] / 0.5, v[1:] / 25.0]), np.zeros(7), diff_step=1e-3)
    return posed(got.x)


def fallen(sk, mod, up, bounce=0.0, slack=0.0):
    """Down: laid along the ground before his coil, rolled onto his side from the waist on, `up` metres off it; at `bounce` the head and the shoulders
    thrown up again by the ground; at `slack` let go altogether, the coil loosened."""
    r = rest(mod, sk)
    if not LAIN:
        lain = added(r, hips=(0.03, -0.66, 0.34), hips_rot=(80, 10, 0), spine=(8, 14, 6), chest=(2, 14, -8), neck=(2, 12, -12), nape=(0, 12, -8), head=(-2, 14, 6))
        LAIN['down'] = _rested(sk, lain)
    out = dict(LAIN['down'])
    out.update(hold=np.array([0.0]), jaw=np.array([13.0, 0.0, 0.0]), flick=np.array([0.035, 0.0, 0.0]), tongue=np.array([12.0, 0.0, 0.0]),
               handL=np.array([0.60, 0.095, 0.98]), elbowL=np.array([0.6, 0.9, -0.5]), faceL=facing((0.1, -1.0, 0.0), (0.55, -0.12, 0.8)), curlL=np.array([14.0]), spreadL=np.array([4.0]),
               handR=np.array([-0.46, 0.090, 0.62]), elbowR=np.array([-0.8, 0.8, 0.3]), faceR=facing((0.0, -1.0, 0.1), (-0.75, -0.10, 0.55)), curlR=np.array([20.0]), spreadR=np.array([0.0]))
    out['coil'] = np.array([1.0, 1.0 + 0.10 * slack, 0.0])
    out['trail'] = np.array([0.0, -0.03 * slack])
    out['tip'] = np.array([0.0, 0.0])
    if up or bounce:
        out = added(out, hips=(0.0, up, 0.0), chest=(-5.0 * bounce, 0, 0), neck=(-5.0 * bounce, 0, 0), nape=(-3.0 * bounce, 0, 0), jaw=(8.0 * bounce, 0, 0), handL=(0.0, 0.05 * bounce + up, 0.0), handR=(0.0, 0.03 * bounce + up, 0.0))
    return out


def death(sk, mod):
    c, m, _, r = begun(sk, mod, 'death')
    n = m['frames']
    arched = added({**r, **arms('raised', move=(0.10, -0.10, -0.14), curl=30.0)}, hips=(0, 0.10, -0.08), hips_rot=(-13, 5, -4), spine=(-13, 4, -3), chest=(-12, 3, 0), neck=(-10, 0, 0), nape=(-8, 0, 4), head=(-10, -4, 6), jaw=(32, 0, 0),
                   tip=(0.22, 0.20))
    c.key(9, ease='out', **arched)
    c.key(17, ease='smooth', **added(arched, hips=(0.02, 0.01, 0.0), hips_rot=(3, -4, 6), head=(-6, 6, -8), jaw=(-5, 0, 0), curlL=(-20,), curlR=(-14,)))  # it hangs there
    folding = added({**r, **arms('low')}, hips=(0.02, -0.12, 0.14), hips_rot=(22, 4, 6), spine=(16, 3, 4), chest=(12, 0, 0), neck=(16, 0, 0), nape=(16, 0, 0), head=(14, 0, 0), jaw=(16, 0, 0))
    c.key(26, ease='smooth', **folding)
    landing = fallen(sk, mod, 0.03)
    c.key(33, ease='in', **added(mixed(folding, landing, 0.36), handL=(-0.09, 0.05, -0.05), handR=(0.05, 0.03, 0.0)))  # (the hands still under his shoulders)
    c.key(38, ease='linear', **landing)
    c.key(43, ease='out', **fallen(sk, mod, 0.0, bounce=1.0))
    c.key(48, ease='in', **fallen(sk, mod, 0.0))
    c.key(n, ease='smooth', **fallen(sk, mod, 0.0, slack=1.0))

    def stirring(f, ch):  # the tail's end, after the rest is still
        much = bump(f, 34, 46, n - 2)
        ch.add('tip', (0.05 * much * (1.0 + sin(tau * f / 13.0)), 0.13 * much * sin(tau * f / 19.0)))
        ch.add('curlL', (12.0 * much * sin(tau * f / 16.0),))
        ch.add('curlR', (9.0 * much * sin(tau * (f + 5.0) / 14.0),))
    c.layer(stirring)
    return c


def made():
    return (stagger, death)
