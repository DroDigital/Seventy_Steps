"""
A rope swung into its own body, pushed back out (selfpush.py):   python3 -I tools/creatures/test_selfpush.py

A body with one rope of four bones hanging beside it; a clip swings the rope a few centimetres into the body and out again. Posed as before,
it goes into the body; opted in (`SELF_PUSH`), it goes in less than half as deep at its worst, its first and last frames are posed as before (the
push fades to nothing there), so are the frames of a strike window, the body does not move, and the same clip is posed the same way
twice. A creature that does not opt in is posed exactly as before.
"""

from __future__ import annotations

import os
import sys
import types
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE]

import numpy as np  # noqa: E402

import capgeo  # noqa: E402
import keykit  # noqa: E402
import selfpush  # noqa: E402
from rig import Skeleton, quat  # noqa: E402
from sdf import Clay  # noqa: E402

LINK, ROPE_R, BODY_R, SWING, X = 0.15, 0.03, 0.14, 14.0, 0.25


def skeleton():
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('body', 'root', (0, 0.6, 0), (0, 1.4, 0))
    sk.bone('neck', 'body', (0, 1.4, 0), (0, 1.55, 0))
    for k in range(4):
        sk.bone(f'rope{k + 1}', 'neck' if k == 0 else f'rope{k}', (X, 1.4 - LINK * k, 0), (X, 1.4 - LINK * (k + 1), 0))
    return sk


def clay():
    c = Clay()
    c.cone('body', (0, 0.65, 0), (0, 1.35, 0), BODY_R)
    c.cone('neck', (0, 1.4, 0), (0, 1.52, 0), 0.06)
    return c


def solve(sk, ch):
    """The rope swung about the z axis at its root, in toward the body, `swing` degrees."""
    return {'rope1': quat((0, 0, 1), -float(ch.v('swing', (0.0,))[0]))}, {}, []


def module(push):
    m = types.SimpleNamespace(ID='rope_and_body', PLAN='jointed', skeleton=skeleton, clay=clay, solve=solve, CHAIN_RADIUS=ROPE_R,
                              PARTS={'body': ['root', 'body', 'neck'], 'rope': [f'rope{k}' for k in range(1, 5)]},
                              CHAINS=[{'bones': [f'rope{k}' for k in range(1, 5)]}])
    if push:
        m.SELF_PUSH = True
    return m


def clip(strike=False):
    c = keykit.Clip('swing', 60)
    c.key(0, swing=(0.0,)).key(30, swing=(SWING,), ease='smooth').key(60, swing=(0.0,), ease='smooth')
    if strike:
        c.mark(hit0=26, hit1=34)
    return c


def into(sk, rot, pos):
    """How deep the rope's lines (past its first link) go into the body's capsule on each frame (metres; 0 if clear)."""
    wq, wp = capgeo.world_frames(sk, rot, pos)
    bones = [sk.index(f'rope{k}') for k in range(2, 5)]
    a = np.stack([wp[:, b] for b in bones], 1)
    b = np.stack([wp[:, b] + capgeo.qrot_n(wq[:, b], np.array([0.0, -LINK, 0.0])) for b in bones], 1)
    body = sk.index('body')
    p = wp[:, body] + capgeo.qrot_n(wq[:, body], np.array([0.0, 0.05, 0.0]))
    q = wp[:, body] + capgeo.qrot_n(wq[:, body], np.array([0.0, 0.75, 0.0]))
    d = capgeo.closest(a, b, np.repeat(p[:, None], 3, 1), np.repeat(q[:, None], 3, 1))[4]
    return np.maximum(BODY_R + ROPE_R - d.min(1), 0.0)


class RopeAndBody(unittest.TestCase):
    def solved(self, push, strike=False):
        mod = module(push)
        sk = mod.skeleton()
        return sk, *keykit.solve_clip(mod, sk, clip(strike))[:2]

    def test_posed_as_before_it_goes_deep(self):
        sk, rot, pos = self.solved(False)
        self.assertGreater(into(sk, rot, pos).max(), 0.03)  # (a few centimetres: what the pass is for, TRUST)

    def test_opted_in_it_goes_in_less(self):
        sk, rot, pos = self.solved(False)
        _, rot2, pos2 = self.solved(True)
        self.assertLess(into(sk, rot2, pos2).max(), 0.5 * into(sk, rot, pos).max())

    def test_the_ends_are_as_keyed(self):
        _, before, _ = self.solved(False)
        _, after, _ = self.solved(True)
        self.assertTrue(np.allclose(before[[0, -1]], after[[0, -1]]))

    def test_a_strike_window_is_left_alone(self):
        _, before, _ = self.solved(False, strike=True)
        _, after, _ = self.solved(True, strike=True)
        self.assertTrue(np.allclose(before[26:35], after[26:35]))
        self.assertFalse(np.allclose(before[10:20], after[10:20]))  # (and pushed outside it)

    def test_the_body_does_not_move(self):
        sk, before, _ = self.solved(False)
        _, after, _ = self.solved(True)
        for name in ('root', 'body', 'neck'):
            self.assertTrue(np.allclose(before[:, sk.index(name)], after[:, sk.index(name)]))

    def test_the_same_clip_is_posed_the_same_way_twice(self):
        _, a, _ = self.solved(True)
        _, b, _ = self.solved(True)
        self.assertTrue(np.array_equal(a, b))

    def test_a_creature_that_does_not_opt_in_is_posed_by_its_solver_alone(self):
        mod = module(False)
        sk = mod.skeleton()
        self.assertIsNone(selfpush.of(mod, sk))
        _, rot, _ = self.solved(False)
        for f in (0, 15, 30):
            r, _, _ = solve(sk, clip().at(f))
            for name, q in r.items():
                self.assertTrue(np.allclose(rot[f, sk.index(name)], q))


if __name__ == '__main__':
    unittest.main()
