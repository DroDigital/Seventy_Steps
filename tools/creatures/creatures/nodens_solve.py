"""
How Nodens is borne (docs/creature_models/nodens.md, Phase 21a), laid over the solver he shares with his tritons (swim_rig.py) on every frame of every
clip, so that no clip can forget it:

  the shell   lies on the two dolphins' backs: what lifts one tips it, what lifts both lifts it. `ride` (1): how much of that it takes; what a clip
              keys in `shell` and `shell_at` is on top
  the god     stands in the shell and takes up its rocking at the hips; `poise` (0.62): how much of it he does not follow. His soles stay where they
              stand on its floor: `stand` moves them there (metres), and his knees give for what is left
  the locks   hang, half as hair in water does: what turns the head turns each lock's root, and its end less; the beard falls clear of a breast that
              leans over it and lies on one that leans back, the hair of his back the other way about

  the dolphins are kept from passing into what they bear, back and tail (nodens_tails.py)

Channels as swim_rig.py's; a dolphin's are `dolL`, `dolL_at` (its whole body), `dheadL`, `dtailL` (five bones), `dfaL`, `dfbL` (a fin), and `outL`: how
far it goes from under the shell to strike, the shell swinging after it by half. `sunkL` is nodens_tails.py's: what the shell does not follow.
"""

from __future__ import annotations

import numpy as np

import nodens_plan as plan
from jointed import aim
from keykit import Channels
from nodens_tails import lowered
from rig import qinv, qmul, qrot, quat, two_bone
from swim_rig import Rig

APART = 2 * plan.SIDE
AHEAD = np.array([0.0, 0.0, 1.0])  # his knees give forward
LET = {'brd': 0.72, 'lip': 0.55, 'for': 0.62, 'sid': 0.42, 'bak': 0.46}  # how far the end of a lock is let hang


def borne(ch):
    """The channels with the shell on the dolphins' backs and him steady in it."""
    out = Channels(ch)
    ride = float(ch.v('ride', (1.0,))[0])
    left, right = ch.v('dolL_at') - ch.v('sunkL'), ch.v('dolR_at') - ch.v('sunkR')
    turn_l, turn_r = ch.v('dolL'), ch.v('dolR')
    lift, turn = 0.5 * (left + right) * [0.45, 0.92, 0.35], 0.5 * (turn_l + turn_r) * [0.55, 0.60, 0.0]
    turn = turn + [0.0, 0.0, 0.80 * np.degrees(np.arctan2(left[1] - right[1], APART))]
    out.add('shell_at', ride * lift).add('shell', ride * turn)
    rocked = out.v('shell')
    poise = float(ch.v('poise', (0.62,))[0])
    return out.add('hips_rot', -poise * rocked * [1.0, 0.0, 1.0])


def _leaning(q):
    """How far a turn leans what it turns: (ahead +, to its left side up +; its heading), degrees."""
    up, fore = qrot(q, np.array([0.0, 1.0, 0.0])), qrot(q, np.array([0.0, 0.0, 1.0]))
    yaw = np.arctan2(fore[0], fore[2])
    level = qrot(quat((0.0, 1.0, 0.0), -np.degrees(yaw)), up)
    return np.degrees(np.arctan2(level[2], level[1])), np.degrees(np.arctan2(-level[0], level[1])), np.degrees(yaw)


def _spun(q):
    """A quaternion as an axis times its degrees."""
    q = np.asarray(q, float) * (1.0 if q[3] >= 0 else -1.0)
    size = np.linalg.norm(q[:3])
    return np.zeros(3) if size < 1e-9 else q[:3] / size * np.degrees(2 * np.arctan2(size, q[3]))


def hung(ch, wq):
    """The locks' lag with what lets them hang."""
    head = wq['head']
    pitch, roll, yaw = _leaning(wq['chest'])
    gaze = _leaning(head)[2]

    def hangs(lean):
        q = qmul(quat((0.0, 1.0, 0.0), yaw), qmul(quat((0.0, 0.0, 1.0), 0.5 * roll), quat((1.0, 0.0, 0.0), lean)))
        return qmul(q, quat((0.0, 1.0, 0.0), 0.6 * (gaze - yaw)))
    ahead, behind = hangs(min(0.0, 0.9 * pitch)), hangs(max(0.0, 0.9 * pitch))
    out = {}
    for name in plan.LOCKS:
        goal = behind if name[:3] in ('bak', 'sid') else ahead
        off = _spun(qmul(goal, qinv(head)))
        n = len(plan.lock_bones(name))
        share = LET[name[:3]] * np.linspace(0.45, 1.0, n)
        out['lag_' + name] = (share[:, None] * off).ravel()
    return out


class Borne(Rig):
    """swim_rig.py's rig with all of that in it, so that whatever asks it where he is (swim_poses.py) is told the truth."""

    def trunk(self, ch):
        return super().trunk(borne(ch))

    def solve(self, ch):
        ch = Channels(ch)
        for s in 'LR':
            ch.add('dol' + s + '_at', ch.v('out' + s))
        wq, wp, _, _, _ = self.trunk(ch)
        for name, lag in hung(ch, wq).items():
            ch.add(name, lag)
        rot, pos, said = super().solve(ch)
        down = lowered(self.sk, rot, pos)
        if down:
            for name, more in down.items():
                ch.add(name, more)
            for s in 'LR':
                ch.add('dol' + s + '_at', ch.v('sunk' + s))
            rot, pos, said = super().solve(ch)
        self._stood(ch, rot, wq, wp)
        return rot, pos, said

    def _stood(self, ch, rot, wq, wp):
        """His legs: the soles where they stand on the shell's floor."""
        at, way = self.at, self.way
        sole = plan.man(plan.J['sole'])
        target = wp['shell'] + qrot(wq['shell'], sole + ch.v('stand') - at['shell'])
        root = wp['hips'] + qrot(wq['hips'], at['legs1'] - at['hips'])
        thigh, shin = (float(np.linalg.norm(b - a)) for a, b in ((at['legs1'], at['legs2']), (at['legs2'], sole)))
        knee, foot = two_bone(root, thigh, shin, target, qrot(wq['shell'], AHEAD))
        up = wq['hips']
        q = aim(up, way['legs1'], (knee - root) / np.linalg.norm(knee - root))
        rot['legs1'] = qmul(qinv(up), q)
        low = aim(q, way['legs2'], (foot - knee) / np.linalg.norm(foot - knee))
        rot['legs2'] = qmul(qinv(q), low)
