"""One performance on the investigator's frame, sixty frames a second, and what is done to it before it is a clip: taken from a source clip (`perform`) or run through keyed ones (`keyed`),
timed to the move's frames (`through`), carried the way the game carries him, its boots set down and held where they land (`plant`), bent, turned and blended (`add`, `mix`), both hands
put on one haft (`both`), and solved into joint turns (`play`).

A Take's fields are arrays over its frames. In the clip's world (y up from the floor, +z the way he faces at the start, his right at -x):
  hips (n, 3)                     the middle of the pelvis
  B, T, C, H (n, 3, 3)            how the pelvis, the waist, the ribs and the head are turned from upright
  ankle, foot, knee, toe          by side: the ankle's place, the boot's turn, which way the knee points, the degrees the toes are bent up
and in the ribs' own frame, so an arm goes with the ribs as they are bent:
  clav, wrist, pole, hand         by side: the collarbone's turn, the wrist from the shoulder's joint, which way the elbow bends, the hand's turn (its fingers -y, its thumb +z)
and in the right hand's:
  hold (n, 3, 3)                  how the weapon is turned in it (grip.py: across the fist, or a knob under the palm); motion/wrist.py settles hand, hold and elbow together
"""
import copy
from functools import lru_cache
from types import SimpleNamespace
import numpy as np

import frame as F
import grip as G
import lantern
import solve as S
from clipkit import travelled
from . import maths as M
from . import wrist
from .source import Source, rest

SIDES = 'RL'
SIGN = {'R': -1.0, 'L': 1.0}
WHOLE, LIMB = ('B', 'T', 'C', 'H'), ('clav', 'hand', 'foot')  # the fields that are turns
AT = {j: np.array(F.JOINTS[j][1], float) for j in F.JOINTS}
BALL = np.array([0.0, -S.SOLE, S.BALL])
HEEL = np.array([0.0, -S.SOLE, S.HEEL])
WAIST = 0.65  # how far from the source's second to its third spine bone our ribs' joint lies
LAG = {'hips': -1.0, 'B': -1.0, 'T': -0.5, 'C': 0.0, 'H': -1.5, 'R': 0.5, 'L': 0.5, 'hand': 1.0}
COCK = 20.0  # degrees a sword hand is turned back toward its thumb from the source's, whose blade is square to its knuckles...
KEYED = {'rapier': 62.0}  # ...ours left the fist so far below square in every clip as it was first keyed (the others 40): the slant their places are reckoned at, before the wrist is settled


def bones(side):
    return side.lower()


@lru_cache(None)
def hanging():
    """How the source's collarbones lie on its ribs with the arms hanging (its rest is a T-pose, with the shoulders up): what ours are measured from."""
    s = Source('idle-subtle')
    _, R = s.at(np.arange(0, s.last, 4.0))
    out = {}
    for side in SIDES:
        rel = M.T(R['spine_03']) @ R[f'clavicle_{bones(side)}']
        out[side] = M.from_rotvec(M.rotvec(rel).mean(0))
    return out


class Take:
    def __init__(self, n, weapon='cane'):
        self.n, self.arm = n, weapon
        self.hips = np.zeros((n, 3))
        eye = np.repeat(np.eye(3)[None], n, 0)
        for k in WHOLE:
            setattr(self, k, eye.copy())
        for k in LIMB:
            setattr(self, k, {s: eye.copy() for s in SIDES})
        for k in ('wrist', 'pole', 'ankle', 'knee'):
            setattr(self, k, {s: np.zeros((n, 3)) for s in SIDES})
        self.toe = {s: np.zeros(n) for s in SIDES}
        self.hold = np.repeat(G.fist(KEYED.get(weapon, 40.0))[None], n, 0)

    # ---- where a take comes from -------------------------------------------------------------------------------------------------------------------

    @staticmethod
    def perform(name, at, loop=False, cock=(COCK, 0.0), still=False, weapon='cane'):
        """The source clip `name` on his frame, at the source's own frames `at` (one for each of ours: `through`). Its bones' directions with his lengths; `cock`: the right and the left
        hand turned back toward the thumb. A clip made on the spot is given back the ground it covers, read from its standing foot, unless it is `still` or a cycle."""
        at = np.asarray(at, float)
        P, R = Source(name).at(at, loop)
        t, r0 = Take(len(at), weapon), rest()
        t.hips = (P['thigh_l'] + P['thigh_r']) / 2 + (0, F.HIP - r0['thigh_l'][1], 0)
        t.B, t.C, t.H = R['pelvis'].copy(), R['spine_03'].copy(), R['head'].copy()
        waist = lambda p: p['spine_02'] + (p['spine_03'] - p['spine_02']) * WAIST
        up = waist(r0) - (r0['thigh_l'] + r0['thigh_r']) / 2
        t.T = M.between(R['spine_01'], R['spine_02'], 0.5)
        t.T = M.aligned(t.T @ up, waist(P) - (P['thigh_l'] + P['thigh_r']) / 2) @ t.T
        for s, c in zip(SIDES, cock):
            b = bones(s)
            Ct = M.T(t.C)
            t.clav[s] = Ct @ R[f'clavicle_{b}'] @ hanging()[s].T
            u, f = (M.unit(P[f'{y}_{b}'] - P[f'{x}_{b}']) for x, y in (('upperarm', 'lowerarm'), ('lowerarm', 'hand')))
            elbow, wrist = u * F.UPPER, u * F.UPPER + f * F.FORE
            t.wrist[s] = np.einsum('nij,nj->ni', Ct, wrist)
            line = M.unit(wrist)
            out = elbow - line * (elbow * line).sum(-1, keepdims=True)
            hang = R[f'upperarm_{b}'] @ np.array([0.0, 0.0, -1.0])  # a straight arm's elbow: the back of the upper arm
            k = M.smooth(np.linalg.norm(out, axis=-1) / 0.05)[:, None]
            t.pole[s] = np.einsum('nij,nj->ni', Ct, M.unit(M.unit(out) * k + M.unit(hang - line * (hang * line).sum(-1, keepdims=True)) * (1 - k)))
            hand = M.look(P[f'middle_01_{b}'] - P[f'hand_{b}'], P[f'index_01_{b}'] - P[f'pinky_01_{b}'])
            t.hand[s] = Ct @ hand @ M.euler([(-c, 0, 0)])
            t.foot[s] = R[f'foot_{b}'].copy()
            side = t.B[:, :, 0] * [1, 0, 1]
            t.ankle[s] = P[f'foot_{b}'] + t.foot[s] @ np.array([0.0, F.REST['footR'][1] - r0['foot_r'][1], 0.026]) + M.unit(side) * SIGN[s] * (F.HIP_X - r0['thigh_l'][0])
            mid = P[f'calf_{b}'] - (P[f'thigh_{b}'] + P[f'foot_{b}']) / 2
            t.knee[s] = M.unit(mid + t.foot[s][:, :, 2] * 0.02)
            t.toe[s] = -M.euler_of(M.T(t.foot[s]) @ R[f'ball_{b}'])[:, 0]
        if not (still or loop or np.ptp(P['root'][:, [0, 2]], axis=0).max() > 0.05):
            t.ground()
        return t

    @staticmethod
    def keyed(n, keys, lag=None):
        """Frames 0 to `n` through one-frame takes at `keys` [(frame, take)], passing through each at speed and stopping only where it turns back. `lag`: how many frames late a part comes to
        its keys, by name ('hips', 'B', 'T', 'C', 'H', 'R', 'L' (an arm), 'hand' (the right on its wrist)): the hips lead, the ribs follow, the hand is last (LAG)."""
        lag = {**LAG, **(lag or {})}
        f = np.array([float(k[0]) for k in keys])
        ks = [k[1] for k in keys]
        t = np.arange(n + 1, dtype=float)
        out = Take(n + 1, ks[0].arm)

        def when(part):
            d = lag.get(part, 0.0)
            g = f + d * (np.arange(len(f)) > 0) * (np.arange(len(f)) < len(f) - 1)  # the first and the last are met on their own frames
            return np.maximum.accumulate(g + np.arange(len(f)) * 1e-3)

        def turns(ms, part):
            mid = len(ms) // 2
            ref = ms[mid]
            v = np.array([M.rotvec((ref.T @ m)[None])[0] for m in ms])
            for i in [*range(mid + 1, len(v)), *range(mid - 1, -1, -1)]:  # the near way round from the key beside it, out from the middle one (which is where the others are counted from, and
                by = v[i - 1 if i > mid else i + 1]                       # so must not itself be come to the far way: that is a whole turn between two frames)
                a = np.linalg.norm(v[i])
                if a > 1e-6:
                    alt = v[i] * (1 - 2 * np.pi / a)
                    if np.linalg.norm(alt - by) < np.linalg.norm(v[i] - by):
                        v[i] = alt
            return ref @ M.from_rotvec(M.curve(list(zip(when(part), v)), t))

        def places(vs, part):
            return M.curve(list(zip(when(part), vs)), t)

        out.hips = places([k.hips[0] for k in ks], 'hips')
        for k in WHOLE:
            setattr(out, k, turns([getattr(x, k)[0] for x in ks], k))
        for s in SIDES:
            out.clav[s] = turns([x.clav[s][0] for x in ks], s)
            out.wrist[s] = places([x.wrist[s][0] for x in ks], s)
            out.pole[s] = M.unit(places([x.pole[s][0] for x in ks], s))
            out.hand[s] = turns([x.hand[s][0] for x in ks], 'hand' if s == 'R' else s)
            out.ankle[s] = places([x.ankle[s][0] for x in ks], 'hips')
            out.foot[s] = turns([x.foot[s][0] for x in ks], 'hips')
            out.knee[s] = M.unit(places([x.knee[s][0] for x in ks], 'hips'))
            out.toe[s] = places([x.toe[s] for x in ks], 'hips')[:, 0]
        out.hold = turns([x.hold[0] for x in ks], 'hand')
        return out

    # ---- its frames ---------------------------------------------------------------------------------------------------------------------------------

    def copy(self):
        return copy.deepcopy(self)

    def _map(self, turns, places, numbers, *others):
        """A take each of whose fields is made of the same field of this one and the `others`: by `turns` for the rotations, `places` for the rest."""
        out = Take(0, self.arm)
        for k in (*WHOLE, 'hold'):
            setattr(out, k, turns(getattr(self, k), *(getattr(o, k) for o in others)))
        for k in LIMB:
            setattr(out, k, {s: turns(getattr(self, k)[s], *(getattr(o, k)[s] for o in others)) for s in SIDES})
        for k in ('wrist', 'pole', 'ankle', 'knee'):
            setattr(out, k, {s: places(getattr(self, k)[s], *(getattr(o, k)[s] for o in others)) for s in SIDES})
        out.toe = {s: numbers(self.toe[s], *(o.toe[s] for o in others)) for s in SIDES}
        out.hips = places(self.hips, *(o.hips for o in others))
        out.n = len(out.hips)
        return out

    def at(self, u, loop=False):
        """This take read at its own frames `u` (any numbers: between two frames, the way between them), held at its ends or, a `loop`, run round."""
        u = np.asarray(u, float)
        u = u % self.n if loop else np.clip(u, 0, self.n - 1)
        a = np.floor(u).astype(int)
        b = (a + 1) % self.n if loop else np.minimum(a + 1, self.n - 1)
        w = u - a
        return self._map(lambda m: M.between(m[a], m[b], w), lambda v: v[a] + (v[b] - v[a]) * w[:, None], lambda v: v[a] + (v[b] - v[a]) * w)

    def cut(self, a, b):
        """Its frames from `a` up to `b`, both among them."""
        return self.at(np.arange(a, b + 1))

    def given(self, i, other, j, s='R'):
        """An arm at the frames `i` as another take has it at its frames `j`: it goes with the ribs, wherever these are."""
        for part in ('clav', 'wrist', 'pole', 'hand'):
            getattr(self, part)[s][i] = getattr(other, part)[s][j]
        if s == 'R':
            self.hold[i] = other.hold[j]
        return self

    def then(self, other):
        j = lambda x, y: np.concatenate([x, y])
        return self._map(j, j, j, other)

    @staticmethod
    def mix(a, b, w, legs=None):
        """`a` going over to `b` by the share `w` (one number, or one a frame); the `legs` by a share of their own if given."""
        w = np.broadcast_to(np.asarray(w, float), (a.n,))
        lw = w if legs is None else np.broadcast_to(np.asarray(legs, float), (a.n,))
        line = lambda x, y: x + (y - x) * w[:, None]
        out = a._map(lambda x, y: M.between(x, y, w), line, lambda x, y: x + (y - x) * w, b)
        for s in SIDES:
            la, lb = (np.linalg.norm(t.wrist[s], axis=-1) for t in (a, b))
            d = np.einsum('nij,nj->ni', M.from_rotvec(M.rotvec(M.aligned(a.wrist[s], b.wrist[s])) * w[:, None]), M.unit(a.wrist[s]))
            out.wrist[s] = d * (la + (lb - la) * w)[:, None]  # round the shoulder, not through the chest
            out.pole[s], out.knee[s] = M.unit(out.pole[s]), M.unit(out.knee[s])
            if legs is not None:
                out.ankle[s] = a.ankle[s] + (b.ankle[s] - a.ankle[s]) * lw[:, None]
                out.foot[s] = M.between(a.foot[s], b.foot[s], lw)
                out.knee[s] = M.unit(a.knee[s] + (b.knee[s] - a.knee[s]) * lw[:, None])
                out.toe[s] = a.toe[s] + (b.toe[s] - a.toe[s]) * lw
        return out

    def mirrored(self):
        """Left for right."""
        f = np.array([-1.0, 1.0, 1.0])
        turns = lambda m: m * f[:, None] * f[None, :]
        out = self._map(turns, lambda v: v * f, lambda v: v.copy())
        for k in LIMB + ('wrist', 'pole', 'ankle', 'knee', 'toe'):
            d = getattr(out, k)
            d['R'], d['L'] = d['L'], d['R']
        out.hold = self.hold.copy()  # (the weapon stays in his right hand)
        return out

    # ---- moving it about ----------------------------------------------------------------------------------------------------------------------------

    @property
    def t(self):
        return np.arange(self.n)

    def slide(self, by):
        """The whole of him moved over the ground by `by` (x, y, z), one place or one a frame."""
        by = np.broadcast_to(np.asarray(by, float), (self.n, 3))
        self.hips = self.hips + by
        for s in SIDES:
            self.ankle[s] = self.ankle[s] + by
        return self

    def face(self, deg, about=None):
        """The whole of him turned about the upright through `about` (x, z; the hips of his first frame), degrees toward his left, one number or one a frame."""
        R = M.euler(np.stack([np.zeros(self.n), np.broadcast_to(np.asarray(deg, float), (self.n,)), np.zeros(self.n)], -1))
        c = np.array([self.hips[0, 0], 0, self.hips[0, 2]]) if about is None else np.array([about[0], 0, about[1]])
        spin = lambda v: np.einsum('nij,nj->ni', R, v)
        self.hips = spin(self.hips - c) + c
        for k in WHOLE:
            setattr(self, k, R @ getattr(self, k))
        for s in SIDES:
            self.ankle[s], self.knee[s], self.foot[s] = spin(self.ankle[s] - c) + c, spin(self.knee[s]), R @ self.foot[s]
        return self

    def curve(self, keys, **kw):
        """(n, k): the curve through `keys` [(frame, value)], or one value for every frame, or an array that has a row for each already."""
        if isinstance(keys, list):
            return M.curve(keys, self.t, **kw)
        v = np.atleast_1d(np.asarray(keys, float))
        return v if v.ndim == 2 else np.broadcast_to(v, (self.n, len(v)))

    def shift(self, keys, **kw):
        """The hips moved by the curve through `keys` [(frame, (x, y, z))], the boots staying where they are."""
        self.hips = self.hips + self.curve(keys, **kw)
        return self

    def add(self, part, keys, own=False, **kw):
        """`part` turned further by the curve through `keys` [(frame, (x, y, z) degrees)] (or one turn for all of it), in the way he faces (his actor's axes), or in its `own`. Turning
        'spine' bends him from the hips up, half at the waist; 'C' the ribs alone (the arms go with either, the head keeps where it looks); 'R.arm' swings the whole arm about its shoulder,
        'R.hand' the hand on its wrist, 'R.clav' the collarbone."""
        R = M.euler(self.curve(keys, **kw))
        if part == 'spine':
            self.T = M.between(np.repeat(np.eye(3)[None], self.n, 0), R, 0.5) @ self.T
            self.C = R @ self.C
        elif part in WHOLE:
            setattr(self, part, getattr(self, part) @ R if own else R @ getattr(self, part))
        else:
            s, what = part.split('.')
            if what == 'arm':
                Q = R if own else M.T(self.C) @ R @ self.C
                for k in ('wrist', 'pole'):
                    getattr(self, k)[s] = np.einsum('nij,nj->ni', Q, getattr(self, k)[s])
                self.hand[s] = Q @ self.hand[s]
            else:
                d = getattr(self, what)
                d[s] = d[s] @ R if own or what == 'clav' else M.T(self.C) @ R @ self.C @ d[s]
        return self

    def upright(self, most=44.0, free=22.0):
        """He bends no further off the upright than `most` degrees at his ribs, three quarters of that at his waist and half at his hips, and as far as `free` (and the same shares of it) as he did: a
        performer bows to a blow till his trunk lies level. His arms, and what he has in his hands, go the ways they went, from where his shoulders are now, and he looks where he looked."""
        was = self.C
        for part, share in (('B', 0.5), ('T', 0.75), ('C', 1.0)):
            X, a, b = getattr(self, part), np.radians(free * share), np.radians(most * share)
            up = X[:, :, 1]
            bent = np.arccos(np.clip(up[:, 1], -1, 1))
            left = np.where(bent > a, a + (b - a) * (1 - np.exp(-(bent - a) / (b - a))), bent)
            setattr(self, part, M.from_rotvec(M.unit(np.cross(up, [0.0, 1.0, 0.0]) + 1e-12) * (bent - left)[:, None]) @ X)
        Q = M.T(self.C) @ was
        for s in SIDES:
            self.wrist[s], self.pole[s] = (np.einsum('nij,nj->ni', Q, d[s]) for d in (self.wrist, self.pole))
            self.hand[s] = Q @ self.hand[s]
        return self

    def reach(self, side, keys, own=False, **kw):
        """The wrist moved by the curve through `keys` [(frame, (x, y, z) metres)], in his actor's axes or the ribs' `own`; the hand keeps its turn."""
        v = self.curve(keys, **kw)
        self.wrist[side] = self.wrist[side] + (v if own else np.einsum('nji,nj->ni', self.C, v))
        return self

    # ---- where things are ---------------------------------------------------------------------------------------------------------------------------

    def shoulder(self, s):
        on = lambda R, v: R @ v
        chest = self.hips + on(self.T, AT['chest'])
        return chest + np.einsum('nij,nj->ni', self.C, AT['clav' + s] + self.clav[s] @ AT['arm' + s])

    def wrist_at(self, s):
        return self.shoulder(s) + np.einsum('nij,nj->ni', self.C, self.wrist[s])

    def head_at(self):
        return self.hips + self.T @ AT['chest'] + self.C @ AT['head']

    def grasp(self, s='R', item='sheath'):
        """(how it is turned, where its origin is) in the hand's frame, of what a hand has: his weapon in the right, `item` (grip.py `OFF`) in the left."""
        if s == 'R':
            return self.hold, G.place(self.hold, self.arm)
        g = G.off_hand(item)
        return np.repeat(g[None, :3, :3], self.n, 0), np.repeat(g[None, :3, 3], self.n, 0)

    def held(self, s='R', item='sheath'):
        """(origins, frames, how it is turned in the hand) of what a hand has."""
        H, (g, at) = self.C @ self.hand[s], self.grasp(s, item)
        return self.wrist_at(s) + np.einsum('nij,nj->ni', H, at), H @ g, g

    def weapon(self):
        """(origins, frames) of the weapon in his right hand."""
        return self.held('R')[:2]

    def blade(self, length=0.94, s='R', item='sheath'):
        """Its point, and the bearing (degrees right of ahead) and elevation it points."""
        o, W, _ = self.held(s, item)
        d = -W[:, :, 1]
        return o + W[:, :, 2] * 0.02 + d * length, np.degrees(np.arctan2(-d[:, 0], d[:, 2])), np.degrees(np.arcsin(np.clip(d[:, 1], -1, 1)))

    def carry(self, o, W):
        """The weapon put with its origin at the world places `o` and turned `W`, the right hand going with it as it holds it now."""
        H = np.asarray(W, float) @ M.T(self.hold)
        self.hand['R'] = M.T(self.C) @ H
        return self.put_wrist('R', np.asarray(o, float) - np.einsum('nij,nj->ni', H, G.place(self.hold, self.arm)))

    def lean_on(self, foot, knob, length=0.94, **kw):
        """The sword-cane, whole, as a stick to lean on (or the cutlass on its point): its foot, `length` down it, at the world places `foot` (n, 3), its knob toward `knob`, under his palm (grip.py)."""
        foot, knob = (np.broadcast_to(np.asarray(v, float), (self.n, 3)) for v in (foot, knob))
        W = M.look(M.unit(foot - knob), np.repeat([[0.0, 0.0, -1.0]], self.n, 0))
        o = foot - np.einsum('nij,j->ni', W, np.array([0.0, -length, 0.02]))
        self.hold = np.repeat(G.palm()[None], self.n, 0)
        return self.carry(o, W).settle('R', hold='palm', roll=0.0, **kw)

    def put_wrist(self, s, at, w=1.0):
        """The wrist set at the world places `at`, by the share `w`."""
        w = np.broadcast_to(np.asarray(w, float), (self.n,))[:, None]
        want = np.einsum('nji,nj->ni', self.C, np.asarray(at, float) - self.shoulder(s))
        self.wrist[s] = self.wrist[s] + (want - self.wrist[s]) * w
        return self

    def within(self, s, most=0.568, soft=0.012):
        """The wrist kept to what the arm can reach with its elbow still a little bent, `most` metres from the shoulder: a place further off than that is waited for on the way to it (pulled
        out dead straight, the elbow would snap open in a frame when the place came near again)."""
        So = self.shoulder(s)
        d = self.wrist_at(s) - So
        far = np.linalg.norm(d, axis=-1)
        near = most - soft * np.logaddexp(0.0, (most - far) / soft)  # (as it was well within it, and never beyond)
        return self.put_wrist(s, So + d * (near / np.maximum(far, 1e-9))[:, None])

    def aim(self, keys, w=1.0, s='R', item='sheath', **kw):
        """The weapon (or, `s` 'L', the `item` in his left hand) turned to point (az, el) through `keys` [(frame, (az, el[, edge az, edge el]))], by the share `w`: its edge as near the way
        it had as that allows, or toward the edge keyed. The wrist keeps its place."""
        v = self.curve(keys, **kw)
        a, e = np.radians(v[:, 0]), np.radians(v[:, 1])
        d = np.stack([-np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], -1)
        _, W, g = self.held(s, item)
        if v.shape[1] > 2:
            a, e = np.radians(v[:, 2]), np.radians(v[:, 3])
            edge = np.stack([-np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], -1)
            Fw = M.look(d, edge)
        else:
            Fw = M.aligned(-W[:, :, 1], d) @ W
        self.hand[s] = M.between(self.hand[s], M.T(self.C) @ Fw @ M.T(g), w)
        return self

    def settle(self, s='R', **kw):
        """The arm put to what its hand has as a man would put it (motion/wrist.py)."""
        return wrist.settle(self, s, **kw)

    def limber(self, s='L', **kw):
        """An empty hand kept to what a wrist does (motion/wrist.py)."""
        return wrist.limber(self, s, **kw)

    def trailing(self, s='L', seconds=1.0, **kw):
        """A hand let hang from its wrist through a loop, and trail its swing (motion/wrist.py)."""
        return wrist.trailing(self, s, seconds, **kw)

    def elbowed(self, s='L', **kw):
        """An empty arm's elbow put where a shoulder can have it (motion/wrist.py)."""
        return wrist.elbowed(self, s, **kw)

    # ---- the boots ----------------------------------------------------------------------------------------------------------------------------------

    def low(self, s):
        """How high the lowest corner of a boot is over the floor."""
        return np.minimum((self.foot[s] @ BALL)[:, 1], (self.foot[s] @ HEEL)[:, 1]) + self.ankle[s][:, 1] - S.GROUND

    def ground(self, near=0.03, off=0.07):
        """A performance made on the spot carried over the ground as its standing boots say."""
        v, w = np.zeros((self.n, 2)), np.zeros(self.n)
        for s in SIDES:
            low = self.low(s)
            b = self.ankle[s] + self.foot[s] @ BALL
            k = 1 - M.smooth((low - near) / (off - near))
            v -= np.gradient(b[:, [0, 2]], axis=0) * k[:, None]
            w += k
        known = w > 0.3
        if known.any():
            v = np.stack([np.interp(self.t, self.t[known], (v[known] / w[known, None])[:, i]) for i in (0, 1)], -1)
            path = np.zeros((self.n, 3))
            path[1:, [0, 2]] = np.cumsum((v[1:] + v[:-1]) / 2, axis=0)
            self.slide(path)
        return self

    def spans(self, s, near=0.028, still=0.9, least=4):
        """The frames a boot stands: [(first, last)], where it is on the floor and hardly moves (metres a second)."""
        b = self.ankle[s] + self.foot[s] @ BALL
        speed = np.linalg.norm(np.gradient(b[:, [0, 2]], axis=0), axis=-1) * 60
        on = (self.low(s) < near) & (speed < still)
        out, i = [], 0
        while i < self.n:
            if on[i]:
                j = i
                while j + 1 < self.n and on[j + 1]:
                    j += 1
                if j - i + 1 >= least:
                    out.append((i, j))
                i = j + 1
            else:
                i += 1
        return out

    def plant(self, s, spans=None, clear=0.03):
        """Holds a boot where it stands: `spans` [(first, last[, (x, z, yaw)])], or those found; a place given is the flat boot's ankle (else where the performance had it). While it stands
        its ball, or its heel while its toe is up, does not slide; between, the swing the performance had is carried from the one place to the next, `clear` of the floor."""
        spans = [sp if len(sp) > 2 else (*sp, None) for sp in (spans if spans is not None else self.spans(s))]
        A, R = self.ankle[s].copy(), self.foot[s].copy()
        dA, dY = np.zeros((self.n, 3)), np.zeros(self.n)
        done = []
        yaw = lambda m: np.degrees(np.arctan2(m[..., 0, 2], m[..., 2, 2]))
        for a, b, to in spans:
            a, b = int(round(a)), int(round(b))
            f = np.arange(a, b + 1)
            y = yaw(R[f])
            y = np.degrees(np.unwrap(np.radians(y)))
            pitch = -np.degrees(np.arcsin(np.clip(R[f][:, 1, 2], -1, 1)))
            flat = np.abs(pitch) < 8
            pick = flat if flat.any() else np.ones(len(f), bool)
            want = float(np.median(y[pick])) if to is None else to[2]
            turn = M.euler(np.stack([np.zeros(len(f)), want - y, np.zeros(len(f))], -1))
            Rf = turn @ R[f]
            if to is None:
                ball = np.median((A[f] + Rf @ BALL)[pick][:, [0, 2]], axis=0)
            else:
                h = np.radians(want)
                ball = np.array([to[0] + np.sin(h) * S.BALL, to[1] + np.cos(h) * S.BALL])
            h = np.radians(want)
            heel = ball + np.array([np.sin(h), np.cos(h)]) * (S.HEEL - S.BALL)
            cb, ch = Rf @ BALL, Rf @ HEEL
            up = (ch[:, 1] < cb[:, 1])[:, None]  # on its heel, the toe up
            xz = np.where(up, heel - ch[:, [0, 2]], ball - cb[:, [0, 2]])
            new = np.column_stack([xz[:, 0], S.GROUND - np.minimum(cb[:, 1], ch[:, 1]), xz[:, 1]])
            dA[f], dY[f] = new - A[f], want - y
            done.append((a, b))
        if not done:
            return self
        fill = np.ones(self.n, bool)
        for a, b in done:
            fill[a:b + 1] = False
        ends = [(-1e9, done[0][0], None, done[0][0])] + [(p[1], q[0], p[1], q[0]) for p, q in zip(done, done[1:])] + [(done[-1][1], 1e9, done[-1][1], None)]
        for a, b, i, j in ends:
            f = self.t[(self.t > a) & (self.t < b) & fill]
            if len(f):
                if i is None or j is None:
                    dA[f], dY[f] = dA[j if i is None else i], dY[j if i is None else i]
                else:
                    u = M.smooth((f - i) / (j - i))[:, None]
                    dA[f] = dA[i] + (dA[j] - dA[i]) * u
                    dY[f] = dY[i] + (dY[j] - dY[i]) * u[:, 0]
        self.foot[s] = M.euler(np.stack([np.zeros(self.n), dY, np.zeros(self.n)], -1)) @ R
        self.knee[s] = np.einsum('nij,nj->ni', M.euler(np.stack([np.zeros(self.n), dY, np.zeros(self.n)], -1)), self.knee[s])
        self.ankle[s] = A + dA
        low = self.low(s)
        rise = np.zeros(self.n)
        for a, b in zip([d[1] for d in done], [d[0] for d in done[1:]] + [None]):  # a swing clears the floor
            if b is None:
                continue
            f = np.arange(a + 1, b)
            u = (f - a) / (b - a)
            rise[f] = np.maximum(0.0, clear * np.sin(np.pi * u) ** 0.7 - low[f])
        rise = np.maximum(rise, np.where(low < 0, -low, 0))
        self.ankle[s][:, 1] += rise
        return self

    def steps(self, s, start, moves=(), h=0.07, out=0.0, heel=None, pivot=None):
        """A boot's footwork keyed outright, in place of the performance's: standing at `start` (x, z, yaw), then for each of `moves` (lift, land, x, z[, yaw[, height[, pitch]]]) picked up at the
        one frame, swung over and set down at the other, its heel first (or on its ball where `pitch` > 0: a step back). `heel`: degrees the heel is up while the boot stands, and `pivot`
        degrees it has turned on its ball, both as curves [(frame, degrees)]; `out`: how far the knee splays, a number or a curve."""
        x, z, yaw = start
        n, tt = self.n, self.t.astype(float)
        X, Z, Y, P, L = np.full(n, float(x)), np.full(n, float(z)), np.full(n, float(yaw)), np.zeros(n), np.zeros(n)
        for mv in moves:
            t0, t1, nx, nz = mv[:4]
            nyaw = mv[4] if len(mv) > 4 and mv[4] is not None else yaw
            hh = mv[5] if len(mv) > 5 and mv[5] is not None else h
            fall = mv[6] if len(mv) > 6 else -14.0
            u = np.clip((tt - t0) / (t1 - t0), 0, 1)
            e = M.smooth(u) * 0.6 + u * 0.4 if t1 - t0 < 10 else M.smooth(u)
            back = nz < z - 0.02
            rise = 30.0 if not back else 12.0
            peel = (tt > t0 - 5) & (tt <= t0)  # the heel comes up before the toe leaves
            pre = rise * M.smooth((tt - (t0 - 5)) / 5.0)
            P = np.where(peel, np.maximum(P, pre), P)
            inside = (tt > t0) & (tt < t1)
            air = rise * (1 - M.smooth(u / 0.55)) + fall * M.smooth((u - 0.45) / 0.45)
            P = np.where(inside, air, P)
            after = (tt >= t1) & (tt < t1 + 4)
            P = np.where(after, fall * (1 - M.smooth((tt - t1) / 4.0)), P)
            P = np.where(tt >= t1 + 4, 0.0, P)
            go = tt > t0
            X, Z, Y = (np.where(go, a + (b - a) * e, v) for a, b, v in ((x, nx, X), (z, nz, Z), (yaw, nyaw, Y)))
            L = np.where(inside, hh * np.sin(np.pi * u) ** 1.1, L)
            x, z, yaw = nx, nz, nyaw
        if heel is not None:
            P = P + self.curve(heel)[:, 0] * (1 - M.smooth(L / 0.03))
        bx, bz = X + np.sin(np.radians(Y)) * S.BALL, Z + np.cos(np.radians(Y)) * S.BALL
        if pivot is not None:  # on its ball
            Y = Y + self.curve(pivot)[:, 0]
            X, Z = bx - np.sin(np.radians(Y)) * S.BALL, bz - np.cos(np.radians(Y)) * S.BALL
        R = M.euler(np.stack([P, Y, np.zeros(n)], -1))
        cb, ch = R @ BALL, R @ HEEL
        fwd = np.stack([np.sin(np.radians(Y)), np.zeros(n), np.cos(np.radians(Y))], -1)
        flat = np.stack([X, np.zeros(n), Z], -1)
        shift = np.where((P < 0)[:, None], fwd * S.HEEL - ch * [1, 0, 1], fwd * S.BALL - cb * [1, 0, 1])  # it turns on the corner that is down
        self.ankle[s] = flat + shift
        self.ankle[s][:, 1] = S.GROUND - np.minimum(cb[:, 1], ch[:, 1]) + L
        self.foot[s] = R
        self.toe[s] = np.minimum(S.BEND, np.maximum(0.0, P)) * (1 - 0.75 * M.smooth(L / 0.1))
        o = self.curve(out)[:, 0] if isinstance(out, list) else np.full(n, float(out))
        self.knee[s] = M.unit(fwd + np.stack([SIGN[s] * o, 0 * o, 0 * o], -1))
        return self

    def boots(self):
        """Where the boots stand at the first frame and the last: {side: ((x, z, yaw), (x, z, yaw))}, flat."""
        out = {}
        for s in SIDES:
            row = []
            for i in (0, -1):
                y = float(np.degrees(np.arctan2(self.foot[s][i, 0, 2], self.foot[s][i, 2, 2])))
                b = self.ankle[s][i] + self.foot[s][i] @ BALL
                h = np.radians(y)
                row.append((float(b[0] - np.sin(h) * S.BALL), float(b[2] - np.cos(h) * S.BALL), y))
            out[s] = tuple(row)
        return out

    # ---- the arms ---------------------------------------------------------------------------------------------------------------------------------------

    def easy(self, s, w=1.0, keep=0.0006, most=100.0, loop=False, pin=None, apart=False):
        """The elbow swung about the line from shoulder to wrist to where the hand's turn wrings the wrist least (the forearm's twist, the hand's bend), as near where it was as that
        allows, not over the shoulder, and without a jump from frame to frame (`apart`: each frame by itself, as poses that do not follow one another)."""
        So, Wa, C = self.shoulder(s), self.wrist_at(s), self.C
        P = np.einsum('nij,nj->ni', C, self.pole[s])
        H = C @ self.hand[s]
        u = M.unit(Wa - So)
        n0 = M.unit(P - u * (P * u).sum(-1, keepdims=True))
        m0 = np.cross(u, n0)
        sw = np.arange(-most, most + 1, 5.0)
        cost = np.zeros((self.n, len(sw)))
        for k, a in enumerate(np.radians(sw)):
            n = n0 * np.cos(a) + m0 * np.sin(a)
            E, A, _, n = two_bone(So, Wa, F.UPPER, F.FORE, n)
            tw, bend = wring(arm_frames(So, E, A, n)[1], H)
            up = np.maximum(0.0, E[:, 1] - So[:, 1] - 0.02) * 100
            cost[:, k] = (np.maximum(0, np.abs(tw) - 20) / 40) ** 2 + (np.maximum(0, bend - 25) / 30) ** 2 + keep * sw[k] ** 2 + (up / 8) ** 2
        for i in pin or ():  # (frames where it is to be as it was)
            cost[i] += (sw / 4) ** 2
        if apart:
            a = sw[np.argmin(cost, axis=1)]
        else:
            a = sw[shortest(cost, sw, 0.003, 15.0, round_=False)]
            r = 5
            k = np.hanning(2 * r + 3)[1:-1]
            a = np.convolve(np.pad(a, r, mode='wrap' if loop else 'edge'), k / k.sum(), mode='valid')
        a = np.radians(a) * np.broadcast_to(np.asarray(w, float), (self.n,))
        new = n0 * np.cos(a)[:, None] + m0 * np.sin(a)[:, None]
        self.pole[s] = np.einsum('nji,nj->ni', C, new)
        return self

    def free(self, s='R', item='sheath', keep=0.0006, most=100.0, loop=False):
        """What a hand has rolled about its own line, by one angle for the whole take, to where the wrist takes it most easily with the elbow swung (`easy`): for a thing carried, whose
        edge does not matter."""
        _, W, g = self.held(s, item)
        d, e = -W[:, :, 1], W[:, :, 2]
        side = np.cross(d, e)
        best = None
        for a in np.radians(np.arange(0, 360, 10.0)):
            t = self.copy()
            t.hand[s] = M.T(t.C) @ M.look(d, e * np.cos(a) + side * np.sin(a)) @ M.T(g)
            t.easy(s, keep=keep, most=most, loop=loop)
            tw, bend = t.strain(s)
            cost = float(((np.maximum(0, np.abs(tw) - 40) / 40) ** 2 + (np.maximum(0, bend - 25) / 25) ** 2).mean() + 0.002 * (1 - np.cos(a)))
            if best is None or cost < best[0]:
                best = (cost, t)
        self.hand[s], self.pole[s] = best[1].hand[s], best[1].pole[s]
        return self

    def strain(self, s):
        """(twist, bend) of the hand on its forearm, degrees a frame."""
        So, Wa = self.shoulder(s), self.wrist_at(s)
        E, A, _, n = two_bone(So, Wa, F.UPPER, F.FORE, np.einsum('nij,nj->ni', self.C, self.pole[s]))
        return wring(arm_frames(So, E, A, n)[1], self.C @ self.hand[s])

    def calm(self, s, keep=0.05):
        """The elbow's swing about the line from shoulder to wrist made to change no faster than it need: where a hand goes close by its shoulder, or straight out from it, the elbow would
        be flung round between one frame and the next. The hand stays where it is, and both ends as they are."""
        So, Wa, C = self.shoulder(s), self.wrist_at(s), self.C
        P = np.einsum('nij,nj->ni', C, self.pole[s])
        u = M.unit(Wa - So)
        now = M.unit(P - u * (P * u).sum(-1, keepdims=True))
        along = now.copy()  # the first frame's, carried along the hand's way without being turned about it
        for i in range(1, self.n):
            v = np.cross(u[i - 1], u[i])
            c = float(u[i - 1] @ u[i])
            a = along[i - 1]
            along[i] = a * c + np.cross(v, a) + v * (v @ a) / (1 + max(c, -0.999))
        ang = np.unwrap(np.arctan2((np.cross(along, now) * u).sum(-1), (along * now).sum(-1)))
        best = None
        for turn in (-1, 0, 1):
            goal = ang + 2 * np.pi * turn * (np.arange(self.n) >= self.n // 2)  # (whichever way round to its end is the shorter)
            A = np.eye(self.n) * keep
            d = np.diff(np.eye(self.n), axis=0)
            A += d.T @ d
            b = keep * goal
            for e in (0, self.n - 1):
                A[e] = 0
                A[e, e], b[e] = 1, goal[e]
            x = np.linalg.solve(A, b)
            cost = float((np.diff(x) ** 2).sum() + keep * (((x - ang + np.pi) % (2 * np.pi) - np.pi) ** 2).sum())
            if best is None or cost < best[0] - 1e-9:
                best = (cost, x)
        x = best[1][:, None]
        new = along * np.cos(x) + np.cross(u, along) * np.sin(x)
        self.pole[s] = np.einsum('nji,nj->ni', C, new)
        return self

    def turn(self, s, a, b):
        """Between two frames the hand turned on its forearm straight from how it is at the one to how it is at the other, whatever it was given to do between: a hand on its way to a thing,
        or back from it, with the arm swinging round under it."""
        So, Wa = self.shoulder(s), self.wrist_at(s)
        E, A, _, n = two_bone(So, Wa, F.UPPER, F.FORE, np.einsum('nij,nj->ni', self.C, self.pole[s]))
        fore = M.T(self.C) @ arm_frames(So, E, A, n)[1]
        L = M.T(fore) @ self.hand[s]
        i = np.arange(a, b + 1)
        k = M.ramp(i, a, b)
        self.hand[s][i] = fore[i] @ M.between(np.repeat(L[a:a + 1], len(i), 0), np.repeat(L[b:b + 1], len(i), 0), k)
        return self

    def loose(self, s, w=1.0, bend=(3.0, 0.0, 0.0)):
        """The hand let go slack at the end of its forearm, thumb up, a little `bend` (degrees: toward the little finger, round, and to the side) in it."""
        So, Wa = self.shoulder(s), self.wrist_at(s)
        E, A, _, n = two_bone(So, Wa, F.UPPER, F.FORE, np.einsum('nij,nj->ni', self.C, self.pole[s]))
        want = M.T(self.C) @ arm_frames(So, E, A, n)[1] @ M.euler([bend])
        self.hand[s] = M.between(self.hand[s], want, w)
        return self

    # ---- both hands ---------------------------------------------------------------------------------------------------------------------------------

    def clasped(self, along, item='haft', **kw):
        """After `both`: the left arm put to what the two hands share as a man would put it (motion/wrist.py), the hand rolled and slanted upon it as its wrist likes and never off it."""
        return self.settle('L', item=item, on=along, roll=0.0, slant=(2.0, 55.0), rest={'haft': 25.0}.get(item, 40.0), **kw)

    def both(self, along, w=1.0, item='haft', pole=(0.35, -0.75, -0.2), pin=()):
        """The left hand on the haft in his right, `along` metres past the right toward the business end (or behind it: less than 0), by the share `w`; turned about the haft as its wrist is
        easiest, the same way from frame to frame. (His elbow is left at `pole`: `clasped` after it.) `pin`: frames in which it has hold of it already, left as they are."""
        o, W = self.weapon()
        had = [(f, self.wrist['L'][f].copy(), self.hand['L'][f].copy(), self.pole['L'][f].copy()) for f in pin]
        d = np.broadcast_to(np.asarray(along, float), (self.n,))
        hold = G.off_hand(item)
        at = o + np.einsum('nij,nj->ni', W, np.stack([np.zeros(self.n), G.SEAT[1] - d, np.zeros(self.n)], -1))
        rolls = np.arange(0, 360, 12.0)
        SL = self.shoulder('L')
        P = np.broadcast_to(np.asarray(pole, float), (self.n, 3))
        cost, hands, wrists = [], [], []
        for r in rolls:
            Wr = W @ S.ry(np.radians(r))
            H = Wr @ hold[:3, :3].T
            at_w = at - np.einsum('nij,j->ni', H, hold[:3, 3]) + 0.0
            u = M.unit(at_w - SL)
            n0 = M.unit(P - u * (P * u).sum(-1, keepdims=True))
            least = None
            for a in np.radians([-50, -25, 0, 25, 50, 75]):  # with the elbow wherever serves the hand best (`easy` puts it there)
                E, A, over, n_ = two_bone(SL, at_w, F.UPPER, F.FORE, n0 * np.cos(a) + np.cross(u, n0) * np.sin(a))
                tw, bend = wring(arm_frames(SL, E, A, n_)[1], H)
                c = (tw / 60) ** 2 + (bend / 35) ** 2 + (over / 0.03) ** 2 + 0.25 * a * a
                least = c if least is None else np.minimum(least, c)
            cost.append(least)
            hands.append(H)
            wrists.append(at_w)
        cost, i = np.array(cost).T, np.arange(self.n)
        # where it is on the haft already as the take begins or ends, it is left as it holds it there
        for f in (0, self.n - 1):
            if np.linalg.norm(np.array(wrists)[:, f] - self.wrist_at('L')[f], axis=1).min() < 0.03:
                turned = [np.degrees(np.linalg.norm(M.rotvec(M.T(hands[k][f:f + 1]) @ self.C[f:f + 1] @ self.hand['L'][f:f + 1]))) for k in range(len(rolls))]
                cost[f] = cost[f] + (np.array(turned) / 6.0) ** 2
        path = shortest(cost, rolls, 0.004, 24.0)
        ang = np.radians(rolls[path])
        H, at_w = np.array(hands)[path, i], np.array(wrists)[path, i]
        smoothing = np.unwrap(ang)
        k = np.exp(-0.5 * (np.arange(-6, 7) / 2.5) ** 2)
        pad = np.pad(smoothing, 6, mode='edge')
        soft = np.convolve(pad, k / k.sum(), mode='valid')
        Wr = W @ M.euler(np.stack([np.zeros(self.n), np.degrees(soft), np.zeros(self.n)], -1))
        H = Wr @ hold[:3, :3].T
        at_w = at - np.einsum('nij,j->ni', H, hold[:3, 3])
        w = np.broadcast_to(np.asarray(w, float), (self.n,))
        self.put_wrist('L', at_w, w)
        self.hand['L'] = M.between(self.hand['L'], M.T(self.C) @ H, w)
        self.pole['L'] = M.unit(self.pole['L'] * (1 - w[:, None]) + np.einsum('nji,nj->ni', self.C, P) * w[:, None])
        for f, wrist_, hand, way in had:
            self.wrist['L'][f], self.hand['L'][f], self.pole['L'][f] = wrist_, hand, way
        return self

    # ---- solved ---------------------------------------------------------------------------------------------------------------------------------------

    def cap(self, loop=False, margin=0.006):
        """The hips let down where a leg would not reach its boot, the drop eased over the frames about it."""
        need = np.zeros(self.n)
        for s in SIDES:
            hip = self.hips + self.B @ AT['leg' + s]
            d = self.ankle[s] - hip
            room = (S.THIGH + S.SHANK - margin) ** 2 - (d[:, [0, 2]] ** 2).sum(-1)
            top = self.ankle[s][:, 1] + np.sqrt(np.maximum(room, 0.03))
            need = np.maximum(need, hip[:, 1] - top)
        if need.max() <= 0:
            return self
        need = np.maximum(need, 0)
        r = 4
        pad = lambda v: np.pad(v, r, mode='wrap' if loop else 'edge')
        big = np.max([pad(need)[i:i + self.n] for i in range(2 * r + 1)], axis=0)
        k = np.hanning(2 * r + 3)[1:-1]
        self.hips = self.hips - np.stack([np.zeros(self.n), np.convolve(pad(big), k / k.sum(), mode='valid'), np.zeros(self.n)], -1)
        return self

    def on_ball(self, s, first, last, yaw, most=58.0, ease=5):
        """A boot that trails in a low lunge set up on its ball from `first` to `last` (eased in and out over `ease` frames): its heel straight over it, neither side down, its ball where it was."""
        w = M.bump(self.t, first - ease, first, last, last + ease)
        ball = self.ankle[s] + self.foot[s] @ BALL
        ball[:, 1] += (S.GROUND - ball[:, 1]) * w
        pitch = np.minimum(np.degrees(np.arcsin(np.clip(-self.foot[s][:, 1, 2], -1, 1))), most)
        self.foot[s] = M.between(self.foot[s], M.euler(np.stack([pitch, 0 * pitch + yaw, 0 * pitch], -1)), w)
        self.ankle[s] = ball - self.foot[s] @ BALL
        return self

    def tiptoe(self):
        """The toes bent up wherever they would go through the floor with the heel as high as it is."""
        for s in SIDES:
            up = np.degrees(np.arcsin(np.clip(self.low(s) / 0.095, 0.0, 1.0)))  # how far down they may point from the ball
            self.toe[s] = np.clip(np.maximum(self.toe[s], M.euler_of(self.foot[s])[:, 0] - up), 0.0, S.BEND)
        return self

    def solve(self, root):
        """(poses, rigs): each frame's joint turns with the actor's root at `root` (n, 3), and the matrices the checks and the lantern read."""
        root = np.asarray(root, float)
        q = {j: None for j in F.ORDER}
        B, T, C, H = self.B, self.T, self.C, self.H
        q['body'], q['torso'], q['chest'], q['head'] = B, M.T(B) @ T, M.T(T) @ C, M.T(C) @ H
        world = {'body': (self.hips, B), 'torso': (self.hips, T), 'chest': (self.hips + T @ AT['chest'], C), 'head': (self.head_at(), H)}
        over = {}
        for s in SIDES:
            q['clav' + s] = self.clav[s]
            hung = C @ self.clav[s]
            So, Wa = self.shoulder(s), self.wrist_at(s)
            world['clav' + s] = (world['chest'][0] + C @ AT['clav' + s], hung)
            E, A, ov, n = two_bone(So, Wa, F.UPPER, F.FORE, np.einsum('nij,nj->ni', C, self.pole[s]))
            Fs, Ff = arm_frames(So, E, A, n)
            Hw = C @ self.hand[s]
            q['arm' + s], q['elbow' + s], q['hand' + s] = M.T(hung) @ Fs, M.T(Fs) @ Ff, M.T(Ff) @ Hw
            over['arm' + s] = ov
            world['arm' + s], world['elbow' + s], world['hand' + s] = (So, Fs), (E, Ff), (A, Hw)
            hip = self.hips + B @ AT['leg' + s]
            K, Ak, ov, n = two_bone(hip, self.ankle[s], S.THIGH, S.SHANK, self.knee[s])
            t, sh = M.unit(K - hip), M.unit(Ak - K)
            Ft = M.look(t, n)
            ang = np.degrees(np.arccos(np.clip((t * sh).sum(-1), -1, 1)))
            Rk = M.euler(np.stack([ang, 0 * ang, 0 * ang], -1))
            q['leg' + s], q['knee' + s], q['foot' + s] = M.T(B) @ Ft, Rk, M.T(Ft @ Rk) @ self.foot[s]
            q['toe' + s] = M.euler(np.stack([-self.toe[s], 0 * ang, 0 * ang], -1))
            lx = M.euler_of(q['leg' + s])[:, 0]
            q['skirt' + s] = M.euler(np.stack([0.9 * lx, 0 * lx, 0 * lx], -1))
            over['leg' + s] = ov
            world['leg' + s], world['knee' + s], world['foot' + s] = (hip, Ft), (K, Ft @ Rk), (Ak, self.foot[s])
        o, W = self.weapon()
        world['weaponR'], q['hold'] = (o, W), self.hold
        quat = {j: M.quats(m) for j, m in q.items() if m is not None}
        place = self.hips - root
        poses = [dict({j: v[i] for j, v in quat.items()}, body_pos=place[i], lantern=np.array([1.0, 0, 0, 0])) for i in range(self.n)]
        rigs = []
        for i in range(self.n):
            mats = {}
            for k, (p, R) in world.items():
                m = np.eye(4)
                m[:3, :3], m[:3, 3] = R[i], p[i] - root[i]
                mats[k] = m
            rigs.append(SimpleNamespace(world=mats, over={k: float(v[i]) for k, v in over.items()}, q={k: v[i] for k, v in quat.items()}, pelvis=place[i]))
        return poses, rigs


def two_bone(root, target, l1, l2, pole):
    """(middle, end, how far out of reach, the way the middle is bent) of a two-bone chain, over many frames."""
    d = target - root
    dist = np.linalg.norm(d, axis=-1)
    reach = np.clip(dist, abs(l1 - l2) + 1e-3, l1 + l2 - 1e-6)
    u = d / np.maximum(dist, 1e-9)[:, None]
    n = M.unit(pole - u * (pole * u).sum(-1, keepdims=True))
    a = np.arccos(np.clip((l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach), -1, 1))[:, None]
    return root + l1 * (np.cos(a) * u + np.sin(a) * n), root + u * reach[:, None], np.maximum(0.0, dist - l1 - l2), n


def arm_frames(S0, E, A, n):
    """The upper arm's and the forearm's frames: down along the bone, +z the way the forearm turns."""
    e, f = M.unit(E - S0), M.unit(A - E)
    Fs = M.look(e, -n)
    ang = np.degrees(np.arccos(np.clip((e * f).sum(-1), -1, 1)))
    return Fs, Fs @ M.euler(np.stack([-ang, 0 * ang, 0 * ang], -1))


def wring(fore, H):
    """(twist, bend) in degrees of the hands `H` on the forearms `fore`: turned about the forearm from a handshake, and leant off its line."""
    L = M.T(fore) @ H
    tw = 2 * np.degrees(np.arctan2(L[:, 0, 2] - L[:, 2, 0], 1 + L[:, 0, 0] + L[:, 1, 1] + L[:, 2, 2]))
    return (tw + 180) % 360 - 180, np.degrees(np.arccos(np.clip(L[:, 1, 1], -1, 1)))


def shortest(cost, rolls, pace, most, round_=True):
    """The cheapest way through `cost` (frames, choices), a choice's step from frame to frame costing `pace` a degree squared and no more than `most` degrees (`round_`: about a circle)."""
    d = np.abs(rolls[:, None] - rolls[None, :])
    d = np.abs((d + 180) % 360 - 180) if round_ else d
    step = np.where(d > most, 1e6, pace * d ** 2)
    total, back = cost[0].copy(), []
    for c in cost[1:]:
        s = total[None, :] + step
        back.append(np.argmin(s, 1))
        total = s[np.arange(len(rolls)), back[-1]] + c
    k = [int(np.argmin(total))]
    for b in reversed(back):
        k.append(int(b[k[-1]]))
    return np.array(k[::-1])


def through(keys, n, loop=None):
    """The source's frame for each of ours 0..n through `keys` [(our frame, its frame)], ever forward."""
    return M.curve([(a, b) for a, b in keys], np.arange(n + 1), kind='pchip')[:, 0]


def stride(m, n=None):
    """Where the move carries the actor's root at each of its frames (n + 1, 3)."""
    return np.array([travelled(m, i) for i in range((m.frames if n is None else n) + 1)])


class Played:
    """A take as a clip bake.py writes: its poses with the actor carried as the game carries him, its marks the move's own."""

    def __init__(self, m, cid, take, root=None, loop=False, cap=True, marks=None, drawn=False, props=(), **extra):
        self.m, self.id, self.weapon, self.loop = m, cid, m.weapon, loop
        self.frames = take.n if loop else take.n - 1
        self.path = np.zeros((take.n, 3)) if loop and root is None else stride(m, self.frames) if root is None else np.asarray(root, float)
        self.take = (take.cap(loop) if cap else take).tiptoe()
        self.poses, self.rigs = self.take.solve(self.path)
        self.drawn, self.props, self.extra = drawn, list(props), extra
        self.markers = dict(marks if marks is not None else own_marks(m))
        lantern.add_swing(self)

    def root(self, t):
        return self.path[int(t)]

    def solve(self):
        return self


def own_marks(m):
    out = {}
    if m.hit0 is not None:
        out.update(hit0=m.hit0, hit1=m.hit1)
    for k in ('item', 'shot', 'volley'):
        if getattr(m, k, None) is not None:
            out[k] = getattr(m, k)
    if m.parry:
        out.update(parry0=m.parry[0], parry1=m.parry[1])
    return out
