"""
How Cthulhu's feelers are carried (cthulhu_pose.py): twelve, all but as long as he is high. They hang: the first links go with the face, the
rest plumb, standing a little out from one another, their ends curled up in hooks no two alike. Over that a clip lays a lean of them all
(`feel`), what the air and his own swing do to them (`feel_drag`), a wave that runs down them (`feel_wave`), a stir of each, or throws them
out through the air along one sweep, each a little after the last (`feel_throw`). What meets the ground lies along it, out from him or so far
toward one side of him (`feel_lie`: how much, and which way), or as far under it as `feel_low` says (he comes up out of it). Degrees, metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_limbs as parts
import hose
from region_skin import smooth
from rig import between, euler, qinv, qmul, qrot

N = parts.BONES
HANG = np.array([0.30, 0.62, 0.84, 0.95, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0])  # how far each link hangs plumb whatever the face does
HOOK = np.array([0.0, 0.0, 0.0, 0.0, 2.0, 7.0, 20.0, 40.0, 58.0, 66.0])  # degrees each link turns on the last where an end curls
FAN = 5.0  # degrees between one feeler and the next where they are thrown
LATE = 0.05  # and how much of the throw the last is behind the first
X = 0.5 * (np.cumsum(parts.LINKS) + np.concatenate([[0.0], np.cumsum(parts.LINKS)[:-1]])) / parts.LINKS.sum()  # how far along it each link's middle is
_REST = {}


def rest(name):
    """A feeler's joints as made, the length of each link, and the way it goes."""
    if name not in _REST:
        j = parts.rest(name)
        d = np.diff(j, axis=0)
        step = np.linalg.norm(d, axis=1)
        _REST[name] = (j, step, d / step[:, None])
    return _REST[name]


def order(name):
    """Where a feeler stands from his right (0) to his left (1): what a sweep across meets first and last."""
    return 0.5 + 0.5 * parts.outward(name)[0]


def own(name, k):
    """A number of a feeler's own, -1 to 1."""
    i = parts.NAMES.index(name)
    return float(np.sin(12.9898 * (i + 1) + 4.1 * k))


def base():
    ch = {'feel': (0.0, 0.0), 'feel_out': (0.045,), 'feel_curl': (1.0,), 'feel_drag': (0.0, 0.0, 0.0), 'feel_wave': (9.0, 10.0, 0.0),
          'feel_low': (0.0,), 'feel_throw': (0.0,), 'feel_yaw': (0.0, 0.0, 0.0), 'feel_tilt': (0.0, 0.0, 0.0), 'feel_held': (0.0,), 'feel_lie': (0.0, 0.0)}
    for a in parts.NAMES:
        ch[a] = (0.0, 0.0, 0.0)  # (lifted ahead, aside, and its end curled more)
    return ch


def _hooked(d, name, much):
    """The ways `d` with the end curled up, each toward a side of its own."""
    a = np.radians(np.degrees(np.arctan2(*parts.outward(name)[[0, 2]])) + 55.0 * own(name, 1))
    toward = np.array([np.sin(a), 0.0, np.cos(a)])
    k = much * (0.85 + 0.45 * own(name, 2))
    bend = np.radians(np.cumsum(HOOK) * k)
    out = np.empty_like(d)
    for i in range(N):
        side = toward - d[i] * float(toward @ d[i])
        side /= max(float(np.linalg.norm(side)), 0.45)  # (where it lies along that side already it has no more to curl)
        out[i] = np.cos(bend[i]) * d[i] + np.sin(bend[i]) * side
    return out


def ways(name, ch, hq, one):
    """The way each link of a feeler goes."""
    _, _, d0 = rest(name)
    v = parts.outward(name)
    left = qrot(hq, np.array([1.0, 0.0, 0.0]))
    yaw = np.degrees(np.arctan2(-left[2], left[0]))  # (which way he faces, however far his face is bent down)
    turned = euler(0.0, yaw, 0.0)
    out = qrot(turned, v)
    plumb = np.array([out[0], 0.0, out[2]]) * one('feel_out') * (1.0 + 0.5 * own(name, 3)) + [0.0, -1.0, 0.0]
    hang = HANG * (1.0 - one('feel_held'))
    d = np.array([qrot(hq, w) for w in d0]) * (1.0 - hang)[:, None] + plumb[None] * hang[:, None]
    own_ = ch.v(name)
    lean = ch.v('feel', (0.0, 0.0)) + own_[:2]
    wave = ch.v('feel_wave')
    turn = 2 * np.pi * (1.45 * X - wave[2] - 0.31 * parts.NAMES.index(name) - 0.1 * own(name, 4))
    grown = smooth(0.0, 0.85, X)
    up = np.radians(lean[0] * smooth(-0.1, 0.45, X) + wave[0] * np.sin(turn) * grown)
    by = np.radians(lean[1] * smooth(-0.1, 0.45, X) + wave[1] * np.sin(turn + 1.9) * grown)
    ahead, aside = qrot(turned, np.array([0.0, 0.0, 1.0])), qrot(turned, np.array([1.0, 0.0, 0.0]))
    d = d + np.tan(np.clip(up, -1.35, 1.35))[:, None] * ahead + np.tan(np.clip(by, -1.35, 1.35))[:, None] * aside
    d = d + ch.v('feel_drag')[None] * (X ** 1.2)[:, None]
    d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6)
    thrown = float(np.clip(one('feel_throw'), 0.0, 1.0))
    if thrown > 0.0:
        across, high = ch.v('feel_yaw'), ch.v('feel_tilt')
        fan = FAN * (parts.COUNT - 1) * (order(name) - 0.5)
        t = hose.thrown(N, across + yaw + fan, high - 5.0 * parts.number(name) + 6.0 * own(name, 5))
        k = np.clip(thrown * (0.55 + 0.45 * np.minimum(1.0, 2.2 * X + 0.4)), 0.0, 1.0)[:, None]
        d = d * (1.0 - k) + t * k
        d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6)
    return _hooked(d, name, (one('feel_curl') + own_[2]) * (1.0 - 0.75 * thrown))


def solve(rot, ch, hq, hp, head):
    """Every feeler's bones, hung from where the face has come to (`hq`, `hp`; `head`: its joint as made)."""
    one = lambda n: float(np.asarray(ch.get(n), float).ravel()[0])  # noqa: E731
    for a in parts.NAMES:
        j, step, d0 = rest(a)
        start = hp + qrot(hq, j[0] - head)
        low = 0.02 - one('feel_low') + parts.girth(a, parts.steps(a)[1][1:])
        out = qrot(hq, parts.outward(a)) * [1.0, 0.0, 1.0]
        low = np.minimum(low, start[1] + 0.35 * np.cumsum(step))  # (his face on the stones, they come away from it along them, not straight up)
        d = ways(a, ch, hq, one)
        lie = ch.v('feel_lie')  # (hanging, they lie out from him; thrown, the way they were thrown, and go round before him from the one to the other)
        k = float(np.clip(lie[0], 0.0, 1.0))
        way = np.radians(np.degrees(np.arctan2(out[0], out[2] + 0.35)) * (1.0 - k) + (lie[1] + FAN * (parts.COUNT - 1) * (order(a) - 0.5)) * k)
        lean = np.array([np.sin(way), 0.0, np.cos(way)]) * (1.0 + 4.0 * k)
        d = hose.hung(d, start, step, low, lean)
        up = hq
        for k, b in enumerate(parts.bones(a)):
            q = qmul(between(qrot(up, d0[k]), d[k]), up)
            rot[b] = qmul(qinv(up), q)
            up = q
