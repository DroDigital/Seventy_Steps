"""
What hangs on the Other Gods and comes last (docs/creature_models/other_gods.md: "the arms last of all"): the four arms, each a rope of eight
links with something in it that remembers how it is held, and the loads of hide on the belly, the rump, the flanks and the back. Both are
let go in the clip and swing as they will: nothing here is keyed. An arm is given a tone (how fast, in radians a second, it goes to
where it is wanted): of 4 it swings and trails; of 30 it strikes. Past it the arm keeps its length, bends no sharper than flesh can,
lies on the body where it meets it and not in it, and stops at the ground.

`hangs(frames, loop)` runs a whole clip: `frames` the channels of each frame, the trunk and the feet already in them. It gives each arm's eight
turns and the masses' for every frame.
"""

from __future__ import annotations

from math import cos, sin

import numpy as np

import hose
import other_gods_body as made_by
import other_gods_flesh as flesh
import other_gods_limbs as parts
import other_gods_pose as pose
import other_gods_touch as touch
from rig import IDENT, between, qinv, qmul, qrot, quat, slerp

ARMS = parts.ARMS
ON = {'R': 't2', 'L': 't2', 'RR': 't1', 'LL': 't1'}  # the bone of the trunk each arm grows from
LINKS = parts.BONES + 2
STEPS, ROUNDS = 4, 2  # of a frame; and how often in each it is put out of what it meets
DT = 1.0 / (60 * STEPS)
FALLS = np.array([0.0, -9.8, 0.0])
TONE = 4.2  # as an arm hangs
FOLD = np.radians(62.0)  # the most one link is turned from the last
WEIGH, THROWN = 1.5, 40.0  # metres: how long a link is to what throws it; and the most it is thrown by, metres a second a second
_JOINTS = np.concatenate([made_by.SACK, parts.NECK])
CARRY = 0.62  # how much of the body's own lean the way an arm is held goes with
ROOTED = [1.0, 0.94, 0.80, 0.68]  # and the least of it for its first links, which are the body's as much as its own
UNDER = 22.0  # degrees
HELD = [32.0, 58.0]  # degrees: the most its first two links are turned from the way they are held
GROUND = 0.02
PUSH, FASTEST, STRUCK, DRAG = 0.05, 9.0, 60.0, 0.94  # metres a place is put out of what it meets at a time; radians a second a link turns at most as it hangs and as it strikes; what is left of its speed, a step, on what it lies on
SNAP = 34.0  # degrees: the most one of an arm's bones turns in a frame
EVEN = 9.0  # and in a loop, where nothing is struck
MOST_ROLL, ROLLS = 3.4, 0.14  # radians: how far a paw is turned about its arm, and how fast in a frame


def _made(a):
    j = parts.rest(a)
    pad = [flesh.of_paw(a, np.array([0.0, 0.26, 0.0])), flesh.of_paw(a, np.array([0.0, 0.02, -0.02]))]
    return np.concatenate([j, pad])


REST = np.stack([_made(a) for a in ARMS])  # (4, LINKS + 1, 3)
LONG = np.linalg.norm(np.diff(REST, axis=1), axis=2)
WAY = np.diff(REST, axis=1) / LONG[:, :, None]
THICK = np.stack([np.concatenate([parts.girth(a, np.linspace(0, 1, parts.BONES + 1)), [0.20 * parts.paw_long(a), 0.10 * parts.paw_long(a)]]) for a in ARMS])
PALM = np.stack([flesh.paw_place(a)[0][:, 2] for a in ARMS])
TURN_BY = np.minimum((np.arange(LINKS) + 1.0) / (parts.BONES + 0.5), 1.0)  # how much of its turn about itself each bone has


# --- what of an arm meets the body and the other arms ---

_ASKED = np.arange(4, 2 * parts.BONES + 1)  # half links, from past its shoulder to its wrist
_LINK, _SHARE = np.minimum(_ASKED // 2, LINKS - 1), 0.5 * (_ASKED % 2)
_ROUND = (THICK[:, _LINK] * (1.0 - _SHARE) + THICK[:, _LINK + 1] * _SHARE)
_ALONG = np.concatenate([np.zeros((4, 1)), np.cumsum(LONG, 1)], 1)
GIVES = np.array([0.03] + [0.0] * (len(_ASKED) - 1))  # metres: how much nearer than it is made an arm may lie by its shoulder, where the hide folds
_MET = {}


def _met():
    """The arms' balls and their paws, once: how thick each ball is (no thicker than there is room for as the arm is made), whose it is, how far down it."""
    if not _MET:
        paws = [touch.Paw(a, REST[k]) for k, a in enumerate(ARMS)]
        x = _balls(REST)
        r = np.minimum(_ROUND, touch.rest_room(x.reshape(-1, 3)).reshape(4, -1) - touch.AIR - GIVES)
        along = _ALONG[:, _LINK] * (1.0 - _SHARE) + _ALONG[:, _LINK + 1] * _SHARE
        m = len(paws[0].r)
        _MET.update(paws=paws, r=r, all=np.concatenate([_ROUND, np.stack([w.r for w in paws])], 1),
                    arm=np.repeat(np.arange(4), _ROUND.shape[1] + m), along=np.concatenate([along, _ALONG[:, parts.BONES:parts.BONES + 1] + np.stack([w.down for w in paws])], 1))
    return _MET


def _balls(x):
    return x[:, _LINK] * (1.0 - _SHARE)[None, :, None] + x[:, _LINK + 1] * _SHARE[None, :, None]


def _shoved(x, turns, skin, free):
    """The joints moved so that the arms' balls stand out of the body and of one another. `free`: the balls as the arms are wanted, and which
    of those are clear of the body: a ball caught under a fold comes out on that side of it, whichever skin is the nearer."""
    met = _met()
    c = _balls(x)
    n = c.shape[1]
    paw = np.stack([p.at(x[k], turns[k])[1] for k, p in enumerate(met['paws'])])
    every = np.concatenate([c, paw], 1)
    body = skin.push(every.reshape(-1, 3), np.concatenate([met['r'], met['all'][:, n:]], 1).ravel(), PUSH).reshape(every.shape)
    home, clear = free
    back = home - c
    wrong = clear & ((body[:, :n] * back).sum(2) < 0.0)
    back /= np.maximum(np.linalg.norm(back, axis=2, keepdims=True), 1e-6)
    body[:, :n] = np.where(wrong[:, :, None], back * np.linalg.norm(body[:, :n], axis=2, keepdims=True), body[:, :n])
    side = touch.apart(every.reshape(-1, 3), met['all'].ravel(), met['arm'], met['along'].ravel(), PUSH).reshape(every.shape)
    move = body + side
    out = np.zeros_like(x)
    heft = np.full(x.shape[:2], 1e-9)
    part = np.linalg.norm(move, axis=2)
    for i in range(n):
        for j, w in ((_LINK[i], 1.0 - _SHARE[i]), (_LINK[i] + 1, _SHARE[i])):
            out[:, j] += (w * part[:, i])[:, None] * move[:, i]
            heft[:, j] += w * part[:, i]
    worst = part[:, n:].argmax(1)  # (a paw goes whole, as its worst place asks)
    out /= heft[:, :, None]
    own = move[np.arange(4), n + worst]
    out[:, parts.BONES:] += own[:, None]
    return x + out


# --- how an arm is wanted ---

def _wanted(k, a, ch, root, q):
    """Arm `a`'s nine joints as the clip wants them: held as made, carried with the body and lifted or swung as `lift<a>` says (degrees up, ahead,
    and how far it is opened out), or, as far as `go<a>` says, its paw taken to `at<a>`, pointing `to<a>`."""
    side = parts.side(a)
    up, ahead = np.resize(ch.v('lift' + a, (0.0, 0.0))[:2], 2)
    if len(a) == 2 and up > UNDER:  # (a rear arm is under the hide of the flank: it goes up that far, and then back)
        up, ahead = UNDER + 0.22 * (up - UNDER), ahead - 0.45 * (up - UNDER)
    share = float(np.ravel(ch.v('carry', CARRY))[0])
    swung = qmul(quat((0, 1, 0), -side * ahead), quat((0, 0, 1), side * up)) if up or ahead else IDENT
    way = []
    for i, w in enumerate(WAY[k]):
        if i <= len(ROOTED):
            own = max(share, ROOTED[i]) if i < len(ROOTED) else share
            c = qmul(q if own >= 1.0 else slerp(IDENT, q, own), swung)
        way.append(qrot(c, w))
    way = np.array(way)
    palm = qrot(c, PALM[k])
    go = float(np.ravel(ch.get('go' + a, 0.0))[0])
    if go > 1e-3:
        to = hose.unit(ch.v('to' + a, (0.0, -1.0, 0.0)))
        at = ch.v('at' + a)
        bent = np.ravel(ch.get('bend' + a, 0.0))[0] * np.pi / 180.0
        face = ch.v('palm' + a, (0.0, -1.0, 0.0))
        face = hose.unit(face - to * float(face @ to))
        n = parts.BONES
        set_out = hose.unit(qrot(q, WAY[k][0]) * 0.8 + 0.5 * hose.unit(at - root))
        bow = ch.v('bow' + a, (0.55 * side, 0.75, 0.0))
        d, _ = hose.ways(n, float(LONG[k][:n].sum()), 0.33, lambda t: np.zeros_like(np.asarray(t, float)), root, set_out, at - to * LONG[k][n], to, 1.0, hose.unit(bow), (0.0, 0.0),
                         np.array([0.0, 0.0, 1.0]), 0.0)
        d = np.concatenate([d, [to, cos(bent) * to + sin(bent) * face]])
        way = way + (d - way) * go
        way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)
        palm = palm + (face - palm) * go
    return np.concatenate([root[None], root + np.cumsum(way * LONG[k][:, None], 0)]), palm


def _turns(k, x, q, palm, roll, ease):
    """The eight bones' turns of arm `k` (the world's) along the joints `x`, from the body's own turn `q`; its paw rolled toward `palm`."""
    d = np.diff(x, axis=0)
    d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    qs, prev = [], q
    for i in range(LINKS):
        prev = qmul(between(qrot(prev, WAY[k][i]), d[i]), prev)
        qs.append(prev)
    w, along = qrot(qs[parts.BONES], PALM[k]), d[parts.BONES]
    w, p = w - along * float(w @ along), palm - along * float(palm @ along)
    size = float(np.linalg.norm(p))
    if size > 0.05:
        want = float(np.arctan2(np.cross(w, p) @ along, w @ p))
        want += 2.0 * np.pi * round((roll - want) / (2.0 * np.pi))  # (the nearer way round to it)
        want = float(np.clip(want, -MOST_ROLL, MOST_ROLL))
        go = (want - roll) * ease * min(1.0, size / 0.4)
        roll = roll + (go if ease >= 1.0 else float(np.clip(go, -ROLLS, ROLLS)))
    return np.array([qmul(quat(d[i], np.degrees(roll) * TURN_BY[i]), qs[i]) for i in range(LINKS)]), roll


class Rope:
    """The four arms' state: which way each of their links points and how fast it turns."""

    def __init__(self, ch):
        self.roll = np.zeros(4)
        self.turns = np.zeros((4, LINKS, 4))
        t = pose.trunk(ch)
        root = self._roots(t)
        goal = [_wanted(k, a, ch, root[k], t[ON[a]][0]) for k, a in enumerate(ARMS)]
        self.x = np.stack([g[0] for g in goal])
        self.d = _ways(self.x)
        self.e = np.zeros_like(self.d)
        self.want, self.root, self.go = self.d.copy(), root, np.zeros((4, 3))
        for k, a in enumerate(ARMS):
            self.turns[k], self.roll[k] = _turns(k, self.x[k], t[ON[a]][0], goal[k][1], 0.0, 1.0)

    @staticmethod
    def _roots(t):
        return np.stack([t[ON[a]][1] + qrot(t[ON[a]][0], REST[k][0] - _at(ON[a])) for k, a in enumerate(ARMS)])

    def frame(self, ch, skin):
        """One frame on, on the body's `skin` as it is then: the arms' turns {arm: (LINKS, 4)}."""
        t = pose.trunk(ch)
        qs = np.array([t[ON[a]][0] for a in ARMS])
        root = self._roots(t)
        goal = [_wanted(k, a, ch, root[k], qs[k]) for k, a in enumerate(ARMS)]
        want = _ways(np.stack([g[0] for g in goal]))
        tone = np.array([float(np.ravel(ch.get('tone' + a, TONE))[0]) for a in ARMS])[:, None]
        go = np.array([float(np.ravel(ch.get('go' + a, 0.0))[0]) for a in ARMS])[:, None]
        firm = np.clip((tone - 6.0) / 18.0, 0.0, 1.0)
        i = (np.arange(LINKS)[None] + 0.5) / LINKS
        stiff = tone * (1.0 + (1.0 - np.maximum(firm, go)) * (0.45 - 0.75 * i)) * (1.0 + 0.9 * np.maximum(1.0 - 4.0 * i, 0.0))
        damp = 2.0 * (0.42 + 0.50 * firm) * stiff
        slack = (1.0 - np.clip((tone - 1.0) / 2.0, 0.0, 1.0))[:, :, None] * FALLS
        speed = (root - self.root) * 60.0
        thrown = np.clip((speed - self.go) * 60.0, -THROWN, THROWN)
        self.go += (speed - self.go) * 0.5
        turning = (want - self.want) * 60.0
        most = FASTEST + (STRUCK - FASTEST) * firm
        held = _balls(_strung(root, want))
        clear = held, (skin.out(held.reshape(-1, 3))[0].reshape(4, -1) > _met()['r'] - 0.03)
        for n in range(STEPS):
            w = self.want + (want - self.want) * (n + 1) / STEPS
            acc = stiff[:, :, None] ** 2 * _toward(self.d, w) + damp[:, :, None] * (turning * np.maximum(firm, 0.35)[:, :, None] - self.e)
            acc += (slack - 0.5 * (1.0 - firm)[:, :, None] * thrown[:, None]) / WEIGH
            self.e += acc * DT
            self.e -= self.d * (self.e * self.d).sum(2, keepdims=True)
            fast = np.linalg.norm(self.e, axis=2)
            self.e *= np.minimum(1.0, most / np.maximum(fast, 1e-6))[:, :, None]
            was = self.d
            d = _held(_unfolded(was + self.e * DT), w)
            at = self.root + (root - self.root) * (n + 1) / STEPS
            free = d
            for _ in range(ROUNDS):
                x = _shoved(_strung(at, d), self.turns, skin, clear)
                x[:, 1:, 1] = np.maximum(x[:, 1:, 1], GROUND + THICK[:, 1:])
                x[:, 0] = at
                d = _held(_unfolded(_ways(x)), w)
            put = d - free
            far = np.linalg.norm(put, axis=2, keepdims=True)
            put /= np.maximum(far, 1e-9)
            into = np.minimum((self.e * put).sum(2, keepdims=True), 0.0)
            self.e = np.where(far > 1e-4, (self.e - put * into) * DRAG, self.e)  # (it is stopped by what it lies on, and never thrown off it)
            self.d = d
        self.want, self.root = want, root
        self.x = _strung(root, self.d)
        was = self.roll.copy()
        for turn in range(4):
            for k in range(4):
                self.turns[k], self.roll[k] = _turns(k, self.x[k], qs[k], goal[k][1], was[k], 0.30 + 0.5 * float(firm[k, 0]))
            if turn == 3 or not self._clear(skin):
                break
        return {a: self.turns[k].copy() for k, a in enumerate(ARMS)}

    def _clear(self, skin):
        """The paws, by their own skins, out of the body's; whether any had to be moved."""
        moved = False
        for k, paw in enumerate(_met()['paws']):
            p = paw.at(self.x[k], self.turns[k])[0]
            away, n = skin.out(p)
            low = p[:, 1] < away  # (or out of the ground, if it is that it is in)
            away, n = np.where(low, p[:, 1], away), np.where(low[:, None], np.array([0.0, 1.0, 0.0]), n)
            i = int(away.argmin())
            deep = touch.AIR - float(away[i])
            if deep > 0.004:
                x = self.x[k].copy()
                x[parts.BONES:] += n[i] * min(deep, 0.16)
                x[parts.BONES - 1] += 0.6 * n[i] * min(deep, 0.16)
                x[parts.BONES - 2] += 0.25 * n[i] * min(deep, 0.16)
                every = self.d.copy()
                every[k] = _ways(x[None])[0]
                self.d = _unfolded(every)
                self.x = _strung(self.root, self.d)
                moved = True
        return moved


def _at(bone):
    return _JOINTS[pose.TRUNK.index(bone)]


def _ways(x):
    """Which way each link of the arms points."""
    d = np.diff(x, axis=1)
    return d / np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-9)


def _toward(d, w):
    """The way each link has to turn to point as it is wanted, as long as the angle it has to go: turned quite away, it is drawn back the hardest."""
    c = np.clip((d * w).sum(2, keepdims=True), -1.0, 1.0)
    side = w - d * c
    side += np.where(c < -0.98, np.array([0.0, -0.2, 0.0]), 0.0)
    side -= d * (side * d).sum(2, keepdims=True)
    return side / np.maximum(np.linalg.norm(side, axis=2, keepdims=True), 1e-6) * np.arccos(c)


def _unfolded(d):
    """The links' ways with none turned back on the one before it further than flesh folds."""
    d = d / np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-9)
    for i in range(1, LINKS):
        a, b = d[:, i - 1], d[:, i]
        c = (a * b).sum(1, keepdims=True)
        side = b - a * c
        side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-6)
        d[:, i] = np.where(c < cos(FOLD), a * cos(FOLD) + side * sin(FOLD), b)
    return d


def _held(d, w):
    """The first links kept near the way the shoulder holds them."""
    for i, most in enumerate(HELD):
        a, b = w[:, i], d[:, i]
        c = (a * b).sum(1, keepdims=True)
        side = b - a * c
        side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-6)
        m = np.radians(most)
        d[:, i] = np.where(c < cos(m), a * cos(m) + side * sin(m), b)
    return d


def _strung(root, d):
    """The arms' joints, each link laid from the end of the one before."""
    return np.concatenate([root[:, None], root[:, None] + np.cumsum(d * LONG[:, :, None], 1)], 1)


# --- the hide that hangs on it ---

class Hung:
    """The loads of hide: each a weight on a spring under what carries it, thrown by how that goes."""

    STIFF, RING, MOST = 9.5, 0.20, 13.0  # radians a second; how little it is stopped; degrees

    def __init__(self, ch):
        self.at = self._places(pose.trunk(ch))
        self.go = np.zeros_like(self.at)
        self.lean = np.zeros((len(pose.HANGS), 2))
        self.rate = np.zeros_like(self.lean)

    @staticmethod
    def _places(t):
        out = []
        for b in pose.HANGS:
            c, _, on, _ = made_by.HANGS[b]
            q, p = t[on]
            out.append(p + qrot(q, np.array(c) - _at(on)))
        return np.array(out)

    def frame(self, ch):
        t = pose.trunk(ch)
        at = self._places(t)
        go = (at - self.at) * 60.0
        pull = np.clip((go - self.go) * 60.0, -45.0, 45.0)
        self.at, self.go = at, self.go + (go - self.go) * 0.6
        out = {}
        for i, b in enumerate(pose.HANGS):
            q = t[made_by.HANGS[b][2]][0]
            f = qrot(qinv(q), 0.6 * (FALLS - pull[i])) - 0.6 * FALLS
            drive = np.array([-f[2], f[0]]) * 1.9
            for _ in range(STEPS):
                self.rate[i] += (-self.STIFF ** 2 * self.lean[i] - 2 * self.RING * self.STIFF * self.rate[i] + drive) * DT
                self.lean[i] += self.rate[i] * DT
            x, z = self.MOST * np.tanh(self.lean[i] * 57.3 / self.MOST)
            out[b] = np.array([x, 0.0, z])
        return out


def hangs(frames, loop, home=True):
    """The channels of a whole clip (one for each frame, its last the first again if it loops; `home`: it ends as it is carried): what the arms' turns and the hide's are on each."""
    n = len(frames) - 1
    hides = _hides(frames, loop)
    skins = [None if f == 0 and not loop else touch.Skin(_with(ch, hide)) for f, (ch, hide) in enumerate(zip(frames, hides))]
    rope = Rope(frames[0])
    if loop:  # (gone round till it repeats itself)
        for _ in range(max(2, int(np.ceil(480 / n)))):
            for f in range(1, n + 1):
                last = rope.frame(frames[f], skins[f])
        arms = [last] + [rope.frame(frames[f], skins[f]) for f in range(1, n + 1)]
        out = list(zip(arms, hides))
        _closed(out, n)
    else:
        arms = [_still(rope, frames[0])] + [rope.frame(frames[f], skins[f]) for f in range(1, n + 1)]
        out = list(zip(arms, hides))
        if home:
            _home(out, _still(Rope(frames[n]), frames[n]), n)
    return _own(frames, _calm(out, loop), out)


def _hides(frames, loop):
    """How the loads of hide hang on every frame."""
    hung, n = Hung(frames[0]), len(frames) - 1
    if loop:
        for _ in range(max(2, int(np.ceil(480 / n)))):
            for f in range(1, n + 1):
                last = hung.frame(frames[f])
        return [last] + [hung.frame(frames[f]) for f in range(1, n + 1)]
    return [hung.frame(ch) for ch in frames]


def _with(ch, hide):
    """A frame's channels with its hide as it hangs."""
    out = type(ch)(ch)
    for b, lean in hide.items():
        out.add(b, lean)
    return out


def _calm(out, loop):
    """The arms' turns through the clip with no bone whipped round in a frame: eased a little everywhere, and as much more as it needs where one
    turns faster than SNAP (EVEN in a loop): {arm: (frames, LINKS, 4)}."""
    got = {}
    for a in ARMS:
        w = np.stack([o[0][a] for o in out])
        for f in range(1, len(w)):
            w[f] *= np.where((w[f] * w[f - 1]).sum(1, keepdims=True) < 0.0, -1.0, 1.0)
        n = len(w) - 1
        for turn in range(400 if loop else 60):
            step = 2.0 * np.degrees(np.arccos(np.clip(np.abs((w[1:] * w[:-1]).sum(2)), 0.0, 1.0)))
            if turn < 1:
                here = np.ones(w.shape[:2], bool)
            else:
                fast = step > (EVEN if loop else SNAP)
                if not fast.any():
                    break
                here = np.zeros(w.shape[:2], bool)
                here[1:] |= fast
                here[:-1] |= fast
                here[1:] |= here[:-1].copy()
                here[:-1] |= here[1:].copy()
            if loop:
                here[0] = here[n] = here[0] | here[n]
                before, after = np.concatenate([w[n - 1:n], w[:-1]]), np.concatenate([w[1:], w[1:2]])
            else:
                before, after = np.concatenate([w[:1], w[:-1]]), np.concatenate([w[1:], w[-1:]])
                here[0] = here[n] = False  # (its ends are other clips' beginnings)
            sides = np.sign((before * w).sum(2, keepdims=True)) * before + np.sign((after * w).sum(2, keepdims=True)) * after
            e = 0.5 * w + 0.25 * sides
            e /= np.maximum(np.linalg.norm(e, axis=2, keepdims=True), 1e-9)
            w = np.where(here[:, :, None], e, w)
        got[a] = w
    return got


def _own(frames, arms, out):
    """The arms' turns each by the bone before it, as the skeleton has them."""
    made = []
    for f, (_, hide) in enumerate(out):
        t = pose.trunk(frames[f])
        turns = {}
        for a in ARMS:
            chain = [t[ON[a]][0], *arms[a][f]]
            turns[a] = np.array([qmul(qinv(p), q) for p, q in zip(chain, chain[1:])])
        made.append((turns, hide))
    return made


def _still(rope, ch):
    t = pose.trunk(ch)
    out = {}
    for k, a in enumerate(ARMS):
        q, p = t[ON[a]]
        _, palm = _wanted(k, a, ch, p + qrot(q, REST[k][0] - _at(ON[a])), q)
        out[a], rope.roll[k] = _turns(k, rope.x[k], q, palm, rope.roll[k], 1.0)
    return out


def _closed(out, n, over=14):
    """What little a loop is off when it comes round, let into its last frames."""
    first = out[0]
    for f in range(n - over, n + 1):
        k = (f - n + over) / over
        out[f] = _between(out[f], first, k * k * (3 - 2 * k))


def _home(out, rest, n, over=20):
    """A clip that ends as it is carried: its arms brought there over its last frames."""
    still = {b: np.zeros(3) for b in pose.HANGS}
    for f in range(max(1, n - over), n + 1):
        k = (f - n + over) / over
        out[f] = _between(out[f], (rest, still), k * k * (3 - 2 * k))


def _between(a, b, k):
    if k <= 0.0:
        return a
    return ({s: np.array([slerp(p, q, k) for p, q in zip(a[0][s], b[0][s])]) for s in a[0]}, {m: a[1][m] + (b[1][m] - a[1][m]) * k for m in a[1]})
