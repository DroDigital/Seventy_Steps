"""
Two ropes that cross, kept apart (chainapart.py) and foreseen (capcheck.py):   python3 -I tools/creatures/test_chainapart.py

A body with two ropes of four bones hanging behind it; a clip swings each rope across the other, so that they pass through each other
halfway. Posed as before, they cross and capcheck flags them; opted in (`CHAIN_APART`), they stay apart on every frame, every bone keeps
its length, none turns more than 60 degrees between two frames, the rest of the body does not move, and the same clip is posed the
same way twice. A creature that does not opt in is posed exactly as its solver poses it.
"""

from __future__ import annotations

import os
import sys
import types
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE]

import numpy as np  # noqa: E402

import capcheck  # noqa: E402
import capfit  # noqa: E402
import capgeo  # noqa: E402
import chainapart  # noqa: E402
import keykit  # noqa: E402
from rig import Skeleton, quat  # noqa: E402
from sdf import Clay  # noqa: E402

LINK, ROPE_R, SWING = 0.15, 0.045, 40.0  # (thick enough that crossed they overlap past DEEP times the limit: 9 cm to 7.5)


def skeleton():
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('body', 'root', (0, 0.8, 0), (0, 1.4, 0))
    sk.bone('neck', 'body', (0, 1.4, 0), (0, 1.55, 0))
    for side, x in (('L', 0.1), ('R', -0.1)):
        for k in range(4):
            sk.bone(f'rope{side}{k + 1}', 'neck' if k == 0 else f'rope{side}{k}', (x, 1.4 - LINK * k, -0.25), (x, 1.4 - LINK * (k + 1), -0.25))
    return sk


def clay():
    c = Clay()
    c.cone('body', (0, 0.85, 0.02), (0, 1.35, 0.02), 0.14)
    c.cone('neck', (0, 1.4, 0), (0, 1.52, 0), 0.06)
    return c


def solve(sk, ch):
    """Each rope swung about the z axis at its root, across the other: `cross` degrees (the left rope to the right, the right to the left)."""
    a = float(ch.v('cross', (0.0,))[0])
    return {'ropeL1': quat((0, 0, 1), -a), 'ropeR1': quat((0, 0, 1), a)}, {}, []


def module(apart):
    m = types.SimpleNamespace(ID='two_ropes', PLAN='jointed', skeleton=skeleton, clay=clay, solve=solve, CHAIN_RADIUS=ROPE_R,
                              PARTS={'body': ['root', 'body', 'neck'], 'ropeL': [f'ropeL{k}' for k in range(1, 5)],
                                     'ropeR': [f'ropeR{k}' for k in range(1, 5)]},
                              CHAINS=[{'bones': [f'rope{s}{k}' for k in range(1, 5)]} for s in 'LR'])
    if apart:
        m.CHAIN_APART = True
    return m


def clip():
    c = keykit.Clip('cross', 40)
    c.key(0, cross=(0.0,)).key(20, cross=(SWING,), ease='smooth').key(40, cross=(0.0,), ease='smooth')
    return c


def ropes(sk, rot, pos):
    """Each rope's bones as lines on every frame: (F, 4, 2, 3) for the left and the right."""
    wq, wp = capgeo.world_frames(sk, rot, pos)
    out = []
    for side in 'LR':
        bones = [sk.index(f'rope{side}{k}') for k in range(1, 5)]
        ends = [wp[:, b] for b in bones[1:]] + [wp[:, bones[-1]] + capgeo.qrot_n(wq[:, bones[-1]], np.array([0.0, -LINK, 0.0]))]
        out.append(np.stack([np.stack([wp[:, b], e], 1) for b, e in zip(bones, ends)], 1))
    return out


def gap(sk, rot, pos):
    """The least distance between the ropes' lines (skipping the two first links, whose joints are next to each other) on each frame."""
    left, right = ropes(sk, rot, pos)
    d = capgeo.closest(left[:, 1:, None, 0], left[:, 1:, None, 1], right[:, None, 1:, 0], right[:, None, 1:, 1])[4]
    return d.reshape(len(d), -1).min(1)


class TwoRopes(unittest.TestCase):
    def solved(self, apart):
        mod = module(apart)
        sk = mod.skeleton()
        return mod, sk, *keykit.solve_clip(mod, sk, clip())[:2]

    def test_posed_as_before_they_cross(self):
        mod, sk, rot, pos = self.solved(False)
        self.assertLess(gap(sk, rot, pos).min(), 0.005)  # (the lines meet: the ropes pass through each other)
        result, deep = capcheck.check(mod, sk, capfit.capsules(mod, sk, mod.clay()), None, [('cross', rot, pos)], log=lambda s: None)
        self.assertIn(('ropeL', 'ropeR'), result['cross'])
        self.assertEqual(deep, ['cross'])

    def test_opted_in_they_stay_apart(self):
        mod, sk, rot, pos = self.solved(True)
        self.assertGreater(gap(sk, rot, pos).min(), 2 * ROPE_R - 0.002)
        result, _ = capcheck.check(mod, sk, capfit.capsules(mod, sk, mod.clay()), None, [('cross', rot, pos)], log=lambda s: None)
        self.assertNotIn(('ropeL', 'ropeR'), result['cross'])

    def test_bones_keep_their_length(self):
        mod, sk, rot, pos = self.solved(True)
        for rope in ropes(sk, rot, pos):
            self.assertLess(np.abs(np.linalg.norm(rope[:, :, 1] - rope[:, :, 0], axis=-1) - LINK).max(), 1e-9)

    def test_no_bone_turns_past_sixty_degrees_a_frame(self):
        _, _, rot, _ = self.solved(True)
        d = np.abs(np.einsum('fbi,fbi->fb', rot[1:], rot[:-1])).clip(0, 1)
        self.assertLessEqual(np.degrees(2 * np.arccos(d)).max(), 60.0 + 1e-6)  # (the pusher turns a bone at most TURN, and may reach it)

    def test_the_body_does_not_move_and_the_ends_are_as_keyed(self):
        _, sk, before, _ = self.solved(False)
        _, _, after, _ = self.solved(True)
        for name in ('root', 'body', 'neck'):
            self.assertTrue(np.allclose(before[:, sk.index(name)], after[:, sk.index(name)]))
        self.assertTrue(np.allclose(before[[0, -1]], after[[0, -1]]))  # (hanging apart at rest: nothing to push)

    def test_the_same_clip_is_posed_the_same_way_twice(self):
        _, _, a, _ = self.solved(True)
        _, _, b, _ = self.solved(True)
        self.assertTrue(np.array_equal(a, b))

    def test_a_creature_that_does_not_opt_in_is_posed_by_its_solver_alone(self):
        mod, sk, rot, _ = self.solved(False)
        self.assertIsNone(chainapart.of(mod, sk))
        for f in (0, 10, 20):
            r, _, _ = solve(sk, clip().at(f))
            for name, q in r.items():
                self.assertTrue(np.allclose(rot[f, sk.index(name)], q))



class Nearest(unittest.TestCase):
    def test_a_segment_against_a_point_is_measured_to_its_nearest_point(self):
        p, q = np.array([0.0, 0.0, 0.0]), np.array([0.0, 1.0, 0.0])
        ball = np.array([0.0, 0.5, 0.0])
        s, t, c1, c2, d = capgeo.closest(p, q, ball, ball)
        self.assertAlmostEqual(float(d), 0.0)
        self.assertAlmostEqual(float(s), 0.5)
        s, t, c1, c2, d = capgeo.closest(ball, ball, p, q)
        self.assertAlmostEqual(float(d), 0.0)
        self.assertAlmostEqual(float(t), 0.5)


if __name__ == '__main__':
    unittest.main()
