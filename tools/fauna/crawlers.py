"""
What goes on many jointed legs and is made in code (docs/FAUNA_REALMS.md): a crab, and the crab of the risen city that has too many. A shell carries the legs, two
bones to each: one up and out to the knee, one down to the point it stands on. A moment of its life is a `Stance` (small.py): `at` (metres the shell is carried)
and `body` (pitch, yaw, roll), `leg` + its name (metres its point is carried from where it stands), and for every other bone its own turn under its name. The points
stay where they are put, whatever the shell does over them.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

import small
from small import TAU, Stance, between, euler, qinv, qmul, qrot, ramp, two_bone


@dataclass
class Crawler:
    body: tuple  # where the shell turns about
    legs: dict  # {name ending in L: (hip, knee, point)}, metres, the left ones
    more: list = field(default_factory=list)  # (bone, what it hangs on, where), as small.skeleton takes them
    lift: tuple = (0.45, 1.0, 0.0)  # which way a knee goes: out, up, ahead
    on: dict = field(default_factory=dict)  # {leg: the bone of `more` it hangs on}, of those that are not the body's own

    def __post_init__(self):
        out = [('stand', None, (0.0, 0.0, 0.0)), ('body', 'stand', self.body)]
        for name, (hip, knee, _) in self.legs.items():
            out += [] if name in self.on else [('hip' + name, 'body', hip), ('leg' + name, 'hip' + name, knee)]
        out += self.more
        for name in self.on:
            hip, knee, _ = self.legs[name]
            out += [('hip' + name, self.on[name], hip), ('leg' + name, 'hip' + name, knee)]
        self.sk = small.skeleton(out)

    def at(self, bone):
        return self.sk.head[self.sk.index(bone)]

    def posed(self, s: Stance) -> dict:
        q = euler(*s['body'])
        here = self.at('body') + s['at']
        out, off = {'body': q}, {'body': np.array(s['at'], float)}
        for name, _, _ in self.more:
            for side, m in ((('L', 1.0), ('R', -1.0)) if name.endswith('L') else (('', 1.0),)):
                own = name[:-1] + side if side else name
                turn = s[own] + (s[name[:-1]] if side else 0.0)
                out[own] = euler(turn[0], m * turn[1], m * turn[2])
        hung = {name: above for name, above, _ in self.more}

        def borne(bone):
            """How a bone of the trunk is turned, and where it has come to."""
            if bone == 'body':
                return q, here
            q_, at_ = borne(hung[bone])
            return qmul(q_, out[bone]), at_ + qrot(q_, self.at(bone) - self.at(hung[bone]))

        for name, (hip, knee, point) in self.legs.items():
            girdle = self.on.get(name, 'body')
            held, from_ = borne(girdle)
            for side, m in (('L', 1.0), ('R', -1.0)):
                own = name[:-1] + side
                hip_, knee_, tip_ = (np.array(v, float) * (m, 1, 1) for v in (hip, knee, point))
                root = from_ + qrot(held, hip_ - self.at(girdle))
                to = tip_ + s['leg' + own]
                a, b = np.linalg.norm(knee_ - hip_), np.linalg.norm(tip_ - knee_)
                far = to - root
                most = 0.985 * (a + b)
                if np.linalg.norm(far) > most:
                    to = root + far / np.linalg.norm(far) * most
                out_, up, ahead = self.lift
                side_ = np.array([far[0], 0.0, far[2]])
                side_ /= max(np.linalg.norm(side_), 1e-6)
                mid, tip = two_bone(root, a, b, to, side_ * out_ + np.array([0.0, up, ahead]))
                upper = between(knee_ - hip_, mid - root)
                out['hip' + own] = qmul(qinv(held), upper)
                out['leg' + own] = qmul(qinv(upper), between(tip_ - knee_, tip - mid))
        out['at'] = off
        return out


def stepped(s: Stance, leg: str, p: float, stride: tuple, duty=0.58, lift=0.022):
    """A leg's point at `p` of its step (0: set down): it goes back with the ground while it bears, and is carried forward over it. `stride`: metres (x, z) the body goes in a step."""
    p = p % 1.0
    if p < duty:
        k, y = 0.5 - p / duty, 0.0
    else:
        t = (p - duty) / (1 - duty)
        k, y = (t - 0.13 * np.sin(TAU * t)) - 0.5, lift * float(np.sin(np.pi * t ** 0.9))
    s.add('leg' + leg, (stride[0] * duty * k, y, stride[1] * duty * k))


__all__ = ['Crawler', 'stepped', 'Stance', 'TAU', 'ramp']
