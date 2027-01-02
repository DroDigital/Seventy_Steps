"""
What goes on two feet and is made in code (docs/FAUNA_REALMS.md, "How a body is made in code"): the night-heron, the pigeon, the magah bird and the penguin share
one skeleton, one way of standing and one way of laying feathers, each with its own measures. A `Fowl` is given the joints of one of them as it stands; a moment
of its life is a `Pose`, and `posed` makes the joints' turns of that. The neck is a chain, and is said by how steeply each piece of it rises (`bend`: degrees up
from straight ahead, past ninety it goes back over itself), so that a hunch, a stretch and a strike are three rows of numbers and what lies between them is right;
and the head is held where it is in the world while the body moves under it, as a bird's is. The feet stay where they are put. A bird's other body, the one on
the wing, is laid out by `sail` and beats by fliers.py's strokes.

Parts of a pose: `at` (metres its body is carried); `body`, `chest` (pitch, yaw, roll in degrees; above zero the pitch takes what is ahead down); `breast` (metres it
swells) and `mantle` (the feathers of its shoulders are heaped); `look` (yaw, pitch, tilt of the head in the world) and `nod` (pitch, yaw, roll on that); `reach` (metres the head is carried); `jaw`; `wings`, `wingL`, `quills`,
`quillL` (as the left has them: tip up, tip in, side up); `tail1`.. and `plume1`..; `footL` (metres it is carried from where it stands), `toesL` (toes down above zero, turned out).
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

import small
from coded import Plate, Skin, _hash, mix, ramp
from small import Stance, euler, qinv, qmul, qrot

ALONG = lambda e: np.stack([np.zeros_like(e), np.sin(np.radians(e)), np.cos(np.radians(e))], -1)  # noqa: E731  (the way that rises `e` degrees from straight ahead)


class Pose(Stance):
    """
    A bird at one moment; `bend`: how steeply each piece of its neck rises, from the breast up; `short`: how much of its length it shows (the rest is gone into the
    feathers of its shoulders, where a hunched bird has all of it: no fold is seen, only a thick throat).
    """

    def __init__(self, bend, short=1.0):
        super().__init__()
        self.bend, self.short = np.array(bend, float), short

    def necks(self, bend, share, short=1.0):
        self.bend = self.bend * (1 - share) + np.asarray(bend, float) * share
        self.short = self.short * (1 - share) + short * share
        return self


@dataclass
class Fowl:
    """A bird's measures: `joints` {name: (x, y, z)} as it stands (the left ones; the right are their mirror)."""
    joints: dict
    neck: tuple  # the neck's joints from the breast up: the last of them is called `neck`, for the game turns that one and the head after whoever comes (lifeGaze.ts)
    tail: tuple = ('tail1',)
    plume: tuple = ()  # what hangs from its nape
    turns: tuple = ()  # the share of a look each piece of the neck takes (none: more the higher)
    knee: tuple = (0.10, 0.0, -1.0)  # the way its hock goes: out, up, ahead
    still: float = 0.9  # how much of what the body does under it the head does not share
    sk: object = None

    def __post_init__(self):
        J = self.joints
        out = [('stand', None, (0.0, 0.0, 0.0)), ('body', 'stand', J['body']), ('chest', 'body', J['chest'])]
        if 'breast' in J:
            out.append(('breast', 'chest', J['breast']))
        if 'mantle' in J:
            out.append(('mantle', 'chest', J['mantle']))
        above = 'chest'
        for n in (*self.neck, 'head'):
            out.append((n, above, J[n]))
            above = n
        out.append(('jaw', 'head', J['jaw']))
        for chain, on in ((self.tail, 'body'), (self.plume, 'head')):
            for n in chain:
                out.append((n, on, J[n]))
                on = n
        out += [('wingL', 'chest', J['wingL'])] + ([('quillL', 'wingL', J['quillL'])] if 'quillL' in J else [])
        out += [('legL', 'body', J['legL']), ('shankL', 'legL', J['shankL']), ('footL', 'stand', J['footL'])]
        self.sk = small.skeleton(out)
        pts = [self.at(n) for n in (*self.neck, 'head')]
        ways = np.diff(pts, axis=0)
        self.lengths = np.linalg.norm(ways, axis=1)
        self.rests = np.degrees(np.arctan2(ways[:, 1], ways[:, 2]))
        if not self.turns:
            n = len(self.neck)
            self.turns = tuple(0.75 * ((i + 0.6) / n) ** 1.5 for i in range(n))

    def at(self, bone):
        return self.sk.head[self.sk.index(bone)]

    def has(self, bone):
        return bone in self.sk.names

    def posed(self, s: Pose) -> dict:
        out, off = {}, {}
        out['body'], out['chest'] = euler(*s['body']), euler(*s['chest'])
        off['body'] = np.array(s['at'], float)
        if self.has('breast'):
            off['breast'] = np.array(s['breast'], float)
        if self.has('mantle'):
            off['mantle'] = np.array(s['mantle'], float)
        trunk = qmul(out['body'], out['chest'])
        hips = self.at('body') + off['body']
        chest = hips + qrot(out['body'], self.at('chest') - self.at('body'))
        root = chest + qrot(trunk, self.at(self.neck[0]) - self.at('chest'))
        self._neck(s, trunk, root - self.at(self.neck[0]), out, off)
        out['jaw'] = euler(*s['jaw'])
        for n in (*self.tail, *self.plume):
            out[n] = euler(*s[n])
        for side, m in (('L', 1.0), ('R', -1.0)):
            for bone, both in (('wing', 'wings'), ('quill', 'quills')):
                if self.has(bone + side):
                    pitch, yaw, roll = s[both] + s[bone + side]
                    out[bone + side] = euler(pitch, m * yaw, m * roll)
            self._leg(s, side, m, hips, out, off)
        out['at'] = off
        return out

    def _neck(self, s, trunk, moved, out, off):
        bend, lengths = s.bend.copy(), self.lengths * s.short
        want = -self.still * moved[1:] + s['reach'][1:]
        for _ in range(4):  # (each piece gives a little, and the head is where it should be)
            e = np.radians(bend)
            now = np.array([(lengths * np.sin(e)).sum(), (lengths * np.cos(e)).sum()])
            if _ == 0:
                goal = now + want
            J = np.stack([lengths * np.cos(e), -lengths * np.sin(e)])
            bend += np.degrees(J.T @ np.linalg.solve(J @ J.T + 2e-4 * np.eye(2), goal - now))
        yaw, pitch, tilt = s['look']
        over = trunk
        for i, n in enumerate(self.neck):
            held = euler(self.rests[i] - bend[i], yaw * self.turns[i], tilt * self.turns[i] * 0.5)
            out[n] = qmul(qinv(over), held)
            over = held
        aside = -self.still * moved[0] + s['reach'][0]  # (and what goes sidelong is taken up by the joints themselves)
        for i, n in enumerate(self.neck[1:] + ('head',)):
            by = euler(self.rests[i] - bend[i], yaw * self.turns[i], 0.0)
            off[n] = qrot(qinv(by), np.array([aside / len(self.neck), 0.0, 0.0])) + (s.short - 1.0) * (self.at(n) - self.at(self.neck[i]))
        out['head'] = qmul(qinv(over), qmul(euler(pitch, yaw, tilt), euler(*s['nod'])))

    def _leg(self, s, side, m, hips, out, off):
        """A leg bent between the body and where its foot is put; out of reach, the foot comes up off the ground toes last."""
        bones = ('leg' + side, 'shank' + side, 'foot' + side)
        knee, hock, ankle = (self.at(b) for b in bones)
        root = hips + qrot(out['body'], knee - self.at('body'))
        longest = 0.99 * (np.linalg.norm(hock - knee) + np.linalg.norm(ankle - hock))
        to = ankle + s['foot' + side]
        far = np.linalg.norm(to - root)
        target = root + (to - root) * min(1.0, longest / far)
        x, y, z = self.knee
        out[bones[0]], out[bones[1]], _, tip = small.reached(self.sk, bones, out['body'], root, target, qrot(out['body'], np.array([m * x, y, z])))
        off[bones[2]] = tip - ankle
        pitch, turn, _ = s['toes' + side]
        risen = max(0.0, tip[1] - to[1]) / 0.08  # (left behind by a leg that is out)
        out[bones[2]] = euler(pitch + min(65.0, 75.0 * risen), m * turn, 0.0)


# ---- how feathers lie ----

@dataclass
class Slates:
    """Feathers laid one over the next like slates, as a painter has them: each 0..1 a texel."""
    edge: np.ndarray  # near the rim of the one it is on
    under: np.ndarray  # in the shadow the one above it throws
    shaft: np.ndarray  # on its quill
    own: np.ndarray  # the feather's own number


def slates(s: Skin, at, way, long, wide, *, across=None, blunt=0.55, seed=0, uv=None) -> Slates:
    """Feathers `long` by `wide` metres, running from `at` along `way`; `across`: the other way over the body (none: what lies square to both that and the skin, near enough)."""
    if uv is None:
        way = np.asarray(way, float) / np.linalg.norm(way)
        d = s.p - np.asarray(at, float)
        if across is None:
            side = np.cross(s.n, way)
            side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-6)
            v = (d * side).sum(1)
            u = d @ way
        else:
            u, v = d @ way, d @ (np.asarray(across, float) / np.linalg.norm(across))
    else:
        u, v = uv
    u, v = u / long, v / wide
    row = np.floor(u)
    v = v + 0.5 * (row % 2)
    col = np.floor(v)
    dv = 2 * np.abs(v - col - 0.5)
    f = (u - row) / (1.0 - blunt * dv ** 2.2)
    lies = np.stack([row + (f > 1), col, np.zeros_like(row)], 1).astype(np.int64)
    return Slates(edge=ramp(0.74, 0.97, f) * (f <= 1), under=(f > 1) * 1.0, shaft=ramp(0.12, 0.03, dv) * (f <= 1), own=_hash(lies, seed))


def quills(s: Skin, n, v0=0.0):
    """On a plate laid out with its rows along the wing: which flight feather each texel is on (0..1 over the gap to the next), for `n` of them along it."""
    u = s.st[:, 0] * n + 0.35 * s.st[:, 1] + v0
    k = np.floor(u)
    return u - k, _hash(np.stack([k, k * 0, k * 0], 1).astype(np.int64), 5)


# ---- a wing that is open ----

def _through(t, keys):
    """A smooth way through points at their own places: `keys` [(t, (x, y, z))]."""
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator([k[0] for k in keys], np.array([k[1] for k in keys], float))(t)


def sail(lead, trail, joints, *, rows=36, across=9, camber=0.07, fringe=(), thick=0.012, mark='wing'):
    """
    An open wing as one plate: `lead` and `trail` its edges from the body out, [(0..1, (x, y, z))]; `joints` {bone: |x| where it takes over from the one before}, from
    the shoulder out; `fringe` [(from, to, how many, how deep)] the ends of its feathers along the trailing edge, metres.
    """
    t = np.linspace(0, 1, rows)
    a, b = _through(t, lead), _through(t, trail)
    for lo, hi, n, deep in fringe:
        on = (t >= lo) & (t <= hi)
        k = np.abs(np.sin(np.pi * n * (t[on] - lo) / (hi - lo)))
        way = b[on] - a[on]
        b[on] -= way / np.linalg.norm(way, axis=1, keepdims=True) * (deep * (1 - k ** 0.7))[:, None]
    v = np.linspace(0, 1, across)
    chord = np.linalg.norm(b - a, axis=1)
    hump = 4 * v * (1 - v) * (1.35 - 0.7 * v)
    grid = a[:, None] + (b - a)[:, None] * v[None, :, None]
    grid[..., 1] += camber * chord[:, None] * hump
    return Plate(grid, thick, shares(np.abs(grid[..., 0]), joints), mark)


def shares(x, joints):
    """What each bone of a wing has of points `x` metres out: `joints` [(bone, where it takes over, over how far)]."""
    out, left = {}, np.ones_like(x)
    for k, (bone, _, _) in enumerate(joints):
        if k + 1 < len(joints):
            _, at, half = joints[k + 1]
            on = ramp(at - half, at + half, x)
        else:
            on = np.zeros_like(x)
        out[bone] = left * (1 - on)
        left = left * on
    return out


__all__ = ['ALONG', 'Fowl', 'Pose', 'Slates', 'field', 'mix', 'quills', 'sail', 'shares', 'slates']
