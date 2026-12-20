"""
Which way Father Dagon's hands face (the author, 2026-12-20: "always make sure the hands face the logical direction"). The kit places a
hand (biped_blow.place: where the palm or the web lands) and leaves its wrist as it was keyed; a hand so placed trails edge-on behind a
sweep or lies on its side in the flood. `faced` turns the wrist as well: the palm toward where it is asked and the fingers along where
they are asked, as near as a wrist and a forearm can turn, and then places the hand again. What each act asks is named here once: a
hand set down to bear him (`down`), raised to threaten (`raised`), brought round a great stone (`inward`), thrown out before him as
he darts (`reaching`), let hang forward of his knees (`hung`), and raking through the flood round him (`raking`).
"""

from __future__ import annotations

import atexit
import hashlib
import os
import pickle
from math import cos, radians, sin

import numpy as np

from biped_blow import place, pose_of
from rig import qrot

LIMIT = np.array([75.0, 50.0, 110.0])  # the wrist's bend and its side-bend, and the forearm's turn (degrees)
NEAR = 0.004  # a degree's turn from where the wrist was keyed costs this much of a facing (of 1): it does not spin for a hair's gain


def _unit(v):
    v = np.asarray(v, float)
    return v / max(float(np.linalg.norm(v)), 1e-9)


def ways(mod, sk, keys, s):
    """Which way the `s` palm faces and its fingers point in the pose `keys` make."""
    wq, _ = pose_of(mod, sk, keys)
    b = sk.index('hand' + s)
    palm = qrot(wq[b], np.asarray(mod.J['palm'], float) * [1.0 if s == 'L' else -1.0, 1.0, 1.0])
    return _unit(palm), _unit(qrot(wq[b], sk.tail['hand' + s] - sk.head[b]))


_KEPT = {}  # what was asked -> the channels it changed: a search is a hundred poses solved, and a build makes his clips in every worker
_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'father_dagon', 'hands.pkl')


def _asked(mod, keys, s, palm, fingers, anchor, target, more):
    said = [NEAR, LIMIT.tolist(), float(mod.STAGE[0]), s, anchor, sorted(more.items()), sorted((k, np.round(np.asarray(v, float), 5).tolist()) for k, v in mod.J.items() if k in ('shoulder', 'wrist', 'palm'))]
    said += [None if v is None else np.round(np.asarray(v, float), 5).tolist() for v in (palm, fingers, target)]
    said += sorted((k, np.round(np.asarray(v, float), 5).tolist()) for k, v in keys.items())
    return hashlib.sha1(repr(said).encode()).hexdigest()


def _save():
    if _KEPT.pop('new', False) and os.path.isdir(os.path.dirname(_FILE)):
        with open(_FILE + f'.{os.getpid()}', 'wb') as f:
            pickle.dump(_KEPT, f)
        os.replace(_FILE + f'.{os.getpid()}', _FILE)


def faced(mod, sk, keys, s, palm=None, fingers=None, anchor=None, target=None, **more):
    """`keys` with the `s` wrist turned so the palm faces `palm` and the fingers point along `fingers` (either may be left to fall as
    it will), and, given an `anchor` and its `target`, the hand placed there (biped_blow.place, with `more`). Kept by what was asked
    (build/father_dagon/hands.pkl), so only a pose that changed is searched again."""
    if not _KEPT:
        if os.path.exists(_FILE):
            with open(_FILE, 'rb') as f:
                _KEPT.update(pickle.load(f))
        _KEPT['new'] = False
        atexit.register(_save)
    asked = _asked(mod, keys, s, palm, fingers, anchor, target, more)
    if asked not in _KEPT:
        got = _faced(mod, sk, keys, s, palm, fingers, anchor, target, more)
        _KEPT[asked] = {k: v for k, v in got.items() if k in ('wrist' + s, 'hand' + s, 'hips')}
        _KEPT['new'] = True
    return dict(keys, **_KEPT[asked])


def _faced(mod, sk, keys, s, palm, fingers, anchor, target, more):
    out = dict(keys)
    w = 'wrist' + s
    want_p, want_f = (None if palm is None else _unit(palm)), (None if fingers is None else _unit(fingers))
    start = np.asarray(out.get(w, (0.0, 0.0, 0.0)), float)

    def score(wr):
        p, f = ways(mod, sk, {**out, w: wr}, s)
        got = (0.0 if want_p is None else float(p @ want_p)) + (0.0 if want_f is None else 0.8 * float(f @ want_f))
        return got - NEAR * float(np.abs(wr - start).sum())
    for _ in range(2):  # (the forearm turns as the hand is placed: placed, faced, and again)
        if anchor is not None:
            out = place(mod, sk, out, s, anchor, target, **more)
        wr = np.asarray(out.get(w, start), float)
        best = score(wr)
        for step in (40.0, 20.0, 10.0, 5.0):
            for i in range(3):
                for d in (-step, step):
                    trial = wr.copy()
                    trial[i] = np.clip(trial[i] + d, -LIMIT[i], LIMIT[i])
                    got = score(trial)
                    if got > best:
                        best, wr = got, trial
        out[w] = wr
    return place(mod, sk, out, s, anchor, target, **{k: v for k, v in more.items() if k not in ('lean', 'within')}) if anchor is not None else out


def _side(s):
    return 1.0 if s == 'L' else -1.0


def down(s, out=0.3):
    """Set down to bear him: the palm on the ground, the fingers ahead and a little out."""
    return dict(palm=(0.0, -1.0, 0.0), fingers=(_side(s) * out, -0.08, 1.0))


def raised(s, forward=1.0):
    """Raised to threaten or flung up: the palm to what is before him, the claws up and out."""
    return dict(palm=(-0.15 * _side(s), -0.3, forward), fingers=(_side(s) * 0.45, 0.88, 0.12))


def inward(s):
    """Brought round a great stone: the palm to it, the fingers ahead and round it."""
    return dict(palm=(-_side(s) * 0.85, -0.1, -0.5), fingers=(-_side(s) * 0.3, 0.2, 0.93))


def reaching(s):
    """Thrown out before him: the palm down and ahead, the claws leading."""
    return dict(palm=(0.0, -0.8, 0.6), fingers=(_side(s) * 0.15, -0.25, 0.95))


def hung(s):
    """Let hang forward of his knees: the palm back toward him, the claws down."""
    return dict(palm=(-_side(s) * 0.35, -0.25, -0.9), fingers=(_side(s) * 0.1, -0.9, 0.42))


def flung(s, yaw=0.0):
    """Thrown out wide and behind him to balance a lunge, his trunk turned `yaw` degrees to his left: the palm down and back, the
    claws out from him, trailing."""
    a = radians(yaw)
    turn = lambda v: (v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a))
    return dict(palm=turn((0.0, -0.85, -0.5)), fingers=turn((_side(s) * 0.85, -0.3, -0.42)))


def raking(bearing, dip=0.6):
    """Raking through the flood round him to his left, at `bearing` degrees to his right of ahead: the palm to where it goes, the
    claws out from him and dipped."""
    a = radians(bearing)
    return dict(palm=(cos(a), -0.1, sin(a)), fingers=(-sin(a), -dip, cos(a)))
