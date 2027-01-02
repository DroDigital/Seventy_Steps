"""The arm found for the thing its hand holds (2026-12-23).

A clip keys where a weapon goes: which way it runs, its edge, where on it the fist is. How he brings it there is left open, and a man does that with the whole arm: he lets the thing lie squarer
or flatter across his palm (grip.py), rolls it a little in his fist, swings his elbow, and bends his wrist last and least. `settle` finds those four for every frame of a take together, each as
near to how it was keyed as a wrist allows and none of them quicker from frame to frame than it need be; only where all that is not enough does the weapon itself give way, by a few degrees, and
in the frames a blow lands (`firm`) hardly at all.

What a wrist does is measured from the forearm: turned about it (the forearm's own turning, `twist`, 0 as in a handshake), then bent toward the palm (`flex`, less than 0 back from it) and
toward the little finger (`lean`, less than 0 toward the thumb). A grip is easy ten to twenty degrees back and five or ten to the little finger; the limits are a man's, and short of them.
And an elbow goes only where a shoulder will have it: an upper arm is rolled about its own length no further than a man's (`rolled`), however easy the wrist would have been with his elbow
before his face or bent the wrong way. An arm with nothing in its hand is held to that too (`elbowed`).
"""
import numpy as np
from scipy.linalg import solveh_banded

import frame as F
import grip as G
from . import maths as M

EASY = dict(flex=(-26.0, 10.0), lean=(-5.0, 15.0), twist=(-42.0, 60.0))  # degrees: anywhere in these is no trouble to him (`twist`: more than 0 is palm down)
MOST = dict(flex=(-50.0, 44.0), lean=(-15.0, 27.0), twist=(-78.0, 86.0))  # and he goes no further than this: the two bends together, as an ellipse
TRUNK = (0.215, 0.175)  # metres: how far to the side of his ribs, and before or behind them, an elbow is clear of the coat
PACE = np.array([5.0, 5.0, 3.0, 2.5, 2.5])  # degrees a frame each of the unknowns (elbow, roll, slant, and the weapon's line two ways) may change at a cost of one...
MIRROR = np.array([[1.0, -1, -1], [-1, 1, 1], [-1, 1, 1]])  # the left hand's holds from the right's
JERK = np.array([1.2, 1.2, 0.8, 0.7, 0.7])  # ...and by how much that pace may


def _rot(axis, a):
    """(N, 3, 3) turns by `a` radians about the x or the y axis."""
    c, s, o, z = np.cos(a), np.sin(a), np.ones_like(a), np.zeros_like(a)
    m = (o, z, z, z, c, -s, z, s, c) if axis == 'x' else (c, z, s, z, o, z, -s, z, c)
    return np.stack(m, -1).reshape(len(a), 3, 3)


def _about(v):
    """(N, 3, 3) turns by the rotation vectors `v`."""
    a = np.maximum(np.linalg.norm(v, axis=-1), 1e-12)
    x, y, z = (v / a[:, None]).T
    o = np.zeros_like(x)
    k = np.stack([o, -z, y, z, o, -x, -y, x, o], -1).reshape(len(v), 3, 3)
    return np.eye(3) + np.sin(a)[:, None, None] * k + (1 - np.cos(a))[:, None, None] * k @ k


def _on(m, v):
    return np.einsum('nij,nj->ni', m, v)


def bends(L, side='R'):
    """(flex, lean, twist) in degrees of hands turned `L` in their forearms' frames."""
    tw = 2 * np.arctan2(L[:, 0, 2] - L[:, 2, 0], 1 + L[:, 0, 0] + L[:, 1, 1] + L[:, 2, 2])
    tw = (tw + np.pi) % (2 * np.pi) - np.pi
    N = _rot('y', -tw) @ L
    a = np.arccos(np.clip((N[:, 0, 0] + N[:, 1, 1] + N[:, 2, 2] - 1) / 2, -1, 1))
    k = np.where(a > 1e-6, a / np.maximum(2 * np.sin(a), 1e-9), 0.5)
    out = np.degrees(np.stack([(N[:, 1, 0] - N[:, 0, 1]) * k, (N[:, 2, 1] - N[:, 1, 2]) * k, tw]))
    return out if side == 'R' else out * [[-1], [1], [-1]]


def rolled(U, s='R'):
    """How far an upper arm is rolled about its own length, inward (more than 0) or outward, as a share of what a shoulder allows where the arm points: 1 or -1 at the limit. `U`: its frames on the
    ribs (down along it, +z the way the forearm bends). Counted from how it would be turned if it had been swung there from hanging, the forearm ahead of it, the shortest way; the middle of what
    is allowed goes from there as the arm is raised, the other way about for one raised before him and one raised at his side (a forearm over his head is behind it in either)."""
    d, f = -U[:, :, 1], U[:, :, 2]
    x, y, z = d.T
    c = -y
    k = x / np.maximum(1 + c, 1e-6)
    ahead = np.stack([-z * k, z, c + x * k], -1)  # where the forearm would bend to
    side = np.cross(-d, ahead)
    sign = 1.0 if s == 'R' else -1.0
    roll = sign * np.degrees(np.arctan2((f * side).sum(-1), (f * ahead).sum(-1)))
    up = np.degrees(np.arccos(np.clip(c, -1, 1)))
    way = np.degrees(np.arctan2(-sign * x, z))  # the bearing it is raised toward: 0 before him, 90 out at his side
    way = np.clip(np.where(way < -100, 115.0, way), -45, 115)
    low, high = M.smooth(up / 90), M.smooth((up - 90) / 90)
    level = 40 - 0.53 * way
    middle = 17 + (level - 17) * low + (45 - 2 * way - level) * high
    most = 78 + 14 * low - 17 * high
    return _round(roll - middle) / most


def shouldered(t, s='R'):
    """`rolled` of a take's arm at each of its frames."""
    from .take import arm_frames, two_bone
    So, A = t.shoulder(s), t.wrist_at(s)
    E, A, _, n = two_bone(So, A, F.UPPER, F.FORE, _on(t.C, t.pole[s]))
    return rolled(M.T(t.C) @ arm_frames(So, E, A, n)[0], s)


def of(t, s='R'):
    """(flex, lean, twist) of a take's hand at each of its frames, degrees."""
    from .take import arm_frames, two_bone
    So, A = t.shoulder(s), t.wrist_at(s)
    E, A, _, n = two_bone(So, A, F.UPPER, F.FORE, _on(t.C, t.pole[s]))
    return bends(M.T(arm_frames(So, E, A, n)[1]) @ t.C @ t.hand[s], s)


def _round(a):
    """Degrees, the short way round."""
    return (a + 180) % 360 - 180


def beyond(flex, lean, twist):
    """How far past what he does a wrist is: 1 at the limit of its bends or of its turning."""
    f = np.where(flex < 0, flex / MOST['flex'][0], flex / MOST['flex'][1])
    d = np.where(lean < 0, lean / MOST['lean'][0], lean / MOST['lean'][1])
    return np.hypot(f, d), np.where(twist < 0, twist / MOST['twist'][0], twist / MOST['twist'][1])


def bend(t, s, flex, lean, twist):
    """A take's hand put on its forearm at these bends, degrees (what `of` reads): the arm stays as it is."""
    from .take import arm_frames, two_bone
    So, A = t.shoulder(s), t.wrist_at(s)
    E, A, _, n = two_bone(So, A, F.UPPER, F.FORE, _on(t.C, t.pole[s]))
    f, d, tw = (np.radians(np.broadcast_to(v, t.n).astype(float)) for v in (flex, lean, twist))
    side = 1.0 if s == 'R' else -1.0
    t.hand[s] = M.T(t.C) @ arm_frames(So, E, A, n)[1] @ _rot('y', side * tw) @ _about(np.stack([d, 0 * d, side * f], -1))
    return t


def limber(t, s, flex=(-34.0, 26.0), lean=(-9.0, 18.0), twist=(-74.0, 82.0)):
    """An empty hand kept to what a wrist does with nothing in it: each bend past two thirds of these held back more and more, so it moves as the performance has it and never goes beyond."""

    def held(x, lo, hi):
        most = np.where(x < 0, -lo, hi)
        knee = most * 0.66
        return np.where(np.abs(x) < knee, x, np.sign(x) * (knee + (most - knee) * np.tanh((np.abs(x) - knee) / (most - knee))))

    return bend(t, s, *(held(v, *lim) for v, lim in zip(of(t, s), (flex, lean, twist))))


def trailing(t, s, seconds, reach=0.105, stiff=(1.7, 2.7), damp=0.3, roll=0.0):
    """A hand let hang from its wrist through a loop `seconds` long, instead of held in line with its forearm: a weight on the end of an arm, which its own swing leaves behind, carries past and
    shakes at each footfall. The turn it has here is what it comes back to. `reach`: metres from the wrist to where its weight would hang; `stiff`: how fast it would rock of itself, times a
    second, toward the palm and toward the little finger; `damp`: 1 where it would not rock at all; `roll`: degrees the forearm turns with it, for each it is bent."""
    from scipy.interpolate import CubicSpline
    n, fine, rounds = t.n, 16, 6
    H = t.C @ t.hand[s]
    out = np.linspace(0, n, n * fine, endpoint=False)
    smooth = lambda v: CubicSpline(np.arange(n + 1), np.concatenate([v, v[:1]]), bc_type='periodic')
    dt = seconds / (n * fine)
    pull = -smooth(t.wrist_at(s))(out, 2) * (n / seconds) ** 2 + (0, -9.81, 0)  # what the hand feels, carried by the wrist
    line, palm, thumb = (M.unit(smooth(v)(out)) for v in (-H[:, :, 1], H[:, :, 0], H[:, :, 2]))
    turning = (np.roll(line, -1, 0) - np.roll(line, 1, 0)) / (2 * dt)
    w = 2 * np.pi * np.asarray(stiff, float)
    q, v, kept = line[0].copy(), turning[0].copy(), np.zeros((n, 3))
    for k in range(rounds * n * fine):
        i = k % (n * fine)
        off, slip = q - line[i], v - turning[i]
        a = pull[i] / reach
        for axis, f in ((palm[i], w[0]), (thumb[i], w[1])):
            a = a - axis * (f * f * (off @ axis) + 2 * damp * f * (slip @ axis))
        v = v + a * dt
        v = v - q * (v @ q)
        if i % fine == 0:
            kept[i // fine] = q
        q = q + v * dt
        q = q / np.sqrt(q @ q)
    was = of(t, s)
    t.hand[s] = M.T(t.C) @ M.aligned(-H[:, :, 1], kept) @ H
    flex, lean, twist = of(t, s)
    return bend(t, s, flex, lean, was[2] + roll * (flex - flex.mean()))


def _past(x, lo, hi):
    return np.maximum(0.0, x - hi) + np.minimum(0.0, x - lo)


class _Arm:
    """One arm of a take with what its hand has, and what each choice of the five unknowns comes to: x = (the elbow's swing from the way carried along, the roll, the slant or the stick's lean to
    the fingers, two degrees of the weapon's line; for a knob the last two are its lean to the thumb and nothing), degrees."""

    def __init__(self, t, s, item, hold, roll, line, slant, elbow, rest, on=None, about=None, thing=None, wrist=1.0):
        shared = on is not None or thing is not None
        self.wrist = wrist  # (0: a hand that will go with its forearm wherever that is)
        self.s, self.hold, self.fast = s, hold, not shared and (s == 'L' or hold == 'kept')  # (what is fast in the hand has no slant to choose)
        row = lambda v: np.broadcast_to(np.asarray(v, float), (t.n, 3))
        self.arm = row((0.0, 0.0, 0.0))
        if thing is not None:
            self.at, self.W, self.own = row(thing[0]), np.broadcast_to(thing[1], (t.n, 3, 3)), None
            self.centre = row(thing[2] if len(thing) > 2 else (G.PALM if hold == 'palm' else G.CENTRE) * (1.0 if s == 'R' else np.array([-1.0, 1, 1])))
        else:
            o, self.W, self.own = t.held(s, item) if on is None else (*t.weapon(), None)
            if on is not None:
                seat, self.centre = row((0.0, G.SEAT[1] - on, 0.02)), row(G.OFF[item]['at'])
            elif s == 'L':
                seat, self.centre = row(G.OFF[item]['seat']), row(G.OFF[item]['at'])
            elif hold == 'kept':
                seat, self.centre = G.seat(self.own, t.arm), G.centre(self.own)
            else:
                seat, self.centre = (row(G.knob(t.arm)), row(G.PALM)) if hold == 'palm' else (row(G.SEAT), row(G.CENTRE))
            if about is not None:
                self.arm = row(about) - seat
            self.at = o + _on(self.W, seat + self.arm)
        self.spun = np.zeros(t.n)
        if not shared and float(np.max(roll)) < 0.05:  # a round thing: its frames carried along with its line and never turned about it, and how far round it was keyed (`spun`)
            W = M.along(self.W[0], -self.W[:, :, 1])
            back = M.T(W) @ self.W
            self.spun = np.degrees(np.unwrap(np.arctan2(back[:, 0, 2], back[:, 0, 0])))
            self.W = W
        self.S, self.C, self.chest = t.shoulder(s), t.C, t.hips + t.T @ np.array(F.JOINTS['chest'][1], float)
        P = _on(t.C, t.pole[s])
        u = M.unit(t.wrist_at(s) - self.S)
        across = P - u * (P * u).sum(-1, keepdims=True)
        self.sure = np.clip(np.linalg.norm(across, axis=-1) / 0.35, 0.05, 1.0)  # (a pole along the arm says little of which way the elbow goes)
        now = M.unit(across)
        ref = now.copy()  # the first frame's way, carried along with the arm and not turned about it: an elbow that keeps to it is not swung
        for i in range(1, len(ref)):
            v, c, a = np.cross(u[i - 1], u[i]), float(u[i - 1] @ u[i]), ref[i - 1]
            ref[i] = a * c + np.cross(v, a) + v * (v @ a) / (1 + max(c, -0.999))
        self.ref = M.unit(ref - u * (ref * u).sum(-1, keepdims=True))
        self.was = np.degrees(np.unwrap(np.arctan2((np.cross(self.ref, now) * u).sum(-1), (self.ref * now).sum(-1))))
        n = t.n
        fill = lambda v: np.broadcast_to(np.asarray(v, float), (n,)).copy()
        self.k = dict(roll=fill(roll), line=fill(line), elbow=fill(elbow))
        self.rest = fill(rest)
        self.slant = slant
        self.n = n

    def hands(self, x, i):
        """(hands, the weapon's frames, its hold) for the unknowns `x` (N, 5) at the frames `i`."""
        r = np.radians(x)
        W = self.W[i]
        if self.hold != 'palm':
            W = _about(W[:, :, 0] * r[:, 3:4] + W[:, :, 2] * r[:, 4:5]) @ W
        W = W @ _rot('y', r[:, 1])
        if self.fast:
            hold = self.own[i]
        else:
            hold = G.palm(x[:, 2], x[:, 3]) if self.hold == 'palm' else G.fist(x[:, 2])
            if self.s == 'L':
                hold = hold * MIRROR
        return W @ M.T(hold), W, hold

    def limb(self, x, i):
        from .take import arm_frames, two_bone
        H, W, hold = self.hands(x, i)
        A = self.at[i] - _on(W, self.arm[i]) - _on(H, self.centre[i])
        S = self.S[i]
        u = M.unit(A - S)
        ref = self.ref[i]
        ref = M.unit(ref - u * (ref * u).sum(-1, keepdims=True))
        a = np.radians(x[:, 0:1])
        E, end, over, n = two_bone(S, A, F.UPPER, F.FORE, ref * np.cos(a) + np.cross(u, ref) * np.sin(a))
        upper, fore = arm_frames(S, E, end, n)
        return H, W, hold, A, E, over, n, fore, upper

    def cost(self, x, i):
        """(N, k) what each choice costs, one a thing he would rather not."""
        H, W, hold, A, E, over, n, fore, upper = self.limb(x, i)
        flex, lean, tw = bends(M.T(fore) @ H, self.s)
        far, turned = beyond(flex, lean, tw)
        out = [_past(flex, *EASY['flex']) / 15, _past(lean, *EASY['lean']) / 9, _past(tw, *EASY['twist']) / 22, np.maximum(0, far - 0.93) / 0.045, np.maximum(0, turned - 0.95) / 0.05]
        out = [self.wrist * v for v in out]
        out += [_round(x[:, 0] - self.was[i]) / 40 * self.sure[i] * self.k['elbow'][i], over / 0.008]
        roll = np.abs(rolled(M.T(self.C[i]) @ upper, self.s))
        out += [np.maximum(0, roll - 0.62) / 0.28, np.maximum(0, roll - 0.96) / 0.05]
        up = _on(M.T(self.C[i]), E - self.S[i])[:, 1]  # (no elbow over its shoulder: over by his own ribs, for he falls and rolls)
        out.append(np.maximum(0, up + 0.015) / 0.03)
        e = _on(M.T(self.C[i]), E - self.chest[i])
        out.append(np.maximum(0, 1 - np.hypot(e[:, 0] / TRUNK[0], e[:, 2] / TRUNK[1])) / 0.10)
        out.append(x[:, 1] / 30 * self.k['roll'][i])
        if self.hold == 'palm':
            out += [(x[:, 2] - G.LEAN[0]) / 14, _past(x[:, 2], -8, 40) / 3, (x[:, 3] - G.LEAN[1]) / 16, _past(x[:, 3], -26, 30) / 3]
        else:
            if not self.fast:
                out += [(x[:, 2] - self.rest[i]) / 24, _past(x[:, 2], *self.slant) / 2.5]
            out += [x[:, 3] / 9 * self.k['line'][i], x[:, 4] / 9 * self.k['line'][i]]
        return np.stack(out, -1)


def settle(t, s='R', item='sheath', hold='fist', on=None, about=None, thing=None, roll=1.0, line=1.0, elbow=1.0, firm=None, edge=4.0, quick=1.0, loop=False, pin=(), slant=(6.0, G.TILTS[-1]), rest=G.TILT):
    """The arm `s` of the take put to what its hand has as a man would put it. `hold`: 'fist', 'palm' (the stick's knob under it) or 'kept' (as the take holds it, going from the one to the other);
    `on`: the left hand on the weapon in the right, so far past it toward the business end (Take.both), `item` how it has hold; `thing`: (places, frames[, where in the hand]) of anything else a
    hand has hold of or lies upon. `about`: the point of the thing, in its own frame, that stays where it is (a bottle's mouth at his lips), and not the middle of the hold. How dear it is to roll the thing about its own line (`roll`: 0
    for a round one), to turn it off its line (`line`) and to swing the elbow from where it was keyed: one number or one a frame. `firm`: (first, last) frames between which the weapon
    goes just as it was keyed, its edge by `edge` (a thrust's matters less). `quick`: how much quicker than a man in no hurry he
    may do all this. `pin`: frames left as they are, for what joins on there. `slant`: how far below square it may lie in the fist, `rest` where it would rather."""
    n, f = t.n, np.arange(t.n)
    if firm is not None:
        k = M.bump(f, firm[0] - 3, firm[0], firm[1], firm[1] + 4)
        roll, line = np.maximum(roll, edge * k), np.maximum(line, 3.5 * k)
    arm = _Arm(t, s, item, hold, roll, line, slant, elbow, rest, on, about, thing)
    shared = on is not None or thing is not None
    was = np.zeros((n, 5))
    was[:, 0], was[:, 1] = arm.was, arm.spun
    if not arm.fast:  # how it has hold of it already
        had = M.T(t.C @ t.hand[s]) @ arm.W if shared else t.hold
        side = MIRROR if s == 'L' else np.ones((3, 3))
        g = had * side
        if hold == 'palm':
            d = -g[:, :, 1]
            size = np.arccos(np.clip(d[:, 0], -1, 1))
            across = np.maximum(np.hypot(d[:, 1], d[:, 2]), 1e-9)
            was[:, 2], was[:, 3] = np.degrees(-d[:, 1] / across * size), np.degrees(d[:, 2] / across * size)
            own = G.palm(was[:, 2], was[:, 3])
        else:
            was[:, 2] = np.degrees(np.arctan2(g[:, 1, 1], -g[:, 2, 1]))
            own = G.fist(was[:, 2])
        if shared:
            back = M.T(own * side) @ had
            was[:, 1] = np.degrees(np.unwrap(np.arctan2(back[:, 0, 2], back[:, 0, 0]))) * -1.0
    free = [0, 1, 2, 3] if hold == 'palm' else [0, 1, 3, 4] if arm.fast else [0, 1, 2] if shared else [0, 1, 2, 3, 4]
    x = _best(arm, was, free, loop, pin, quick)
    H, W, h, A, E, over, way = arm.limb(x, f)[:7]
    t.hand[s] = M.T(t.C) @ H
    if s == 'R' and not arm.fast:
        t.hold = h.copy()
    t.put_wrist(s, A)
    t.pole[s] = _on(M.T(t.C), way)
    return t


def elbowed(t, s='L', wrist=1.0, keep=1.0, pin=(), loop=False, quick=1.0):
    """An arm with nothing in its hand: its elbow swung to where a shoulder can have it, as near to where it was keyed (`keep`) as that allows and going no quicker than it need; the hand stays
    where it is, turned as it was, and the wrist is spared as `wrist` says (0: the hand is to be let go slack after)."""
    side = MIRROR if s == 'L' else 1.0
    thing = (t.wrist_at(s), t.C @ t.hand[s] @ (G.fist(G.TILT) * side), (0.0, 0.0, 0.0))
    arm = _Arm(t, s, None, 'fist', 1.0, 1.0, (0.0, 90.0), keep, G.TILT, thing=thing, wrist=wrist)
    was = np.zeros((t.n, 5))
    was[:, 0], was[:, 2] = arm.was, G.TILT
    t.pole[s] = _on(M.T(t.C), arm.limb(_best(arm, was, [0], loop, pin, quick), np.arange(t.n))[6])
    return t


def _best(arm, was, free, loop, pin, quick):
    """The easiest the arm can go: begun from an elbow that goes where it likes and from one that keeps by the way it was keyed; and then from what came of that evened out over a few frames and
    over many, which takes out a turn made and unmade that nothing asked for (each way downhill ends in its own hollow)."""
    best = None
    for near in (180.0, 95.0):
        held = was.copy()
        got = (*_finish(arm, _first(arm, held, free, near, loop, pin, quick), held, free, loop, pin, quick), held)
        if best is None or got[1] < best[1]:
            best = got
    for wide in (4.0, 10.0) if arm.n > 8 else ():
        r = int(3 * wide)
        k = np.exp(-0.5 * (np.arange(-r, r + 1) / wide) ** 2)
        x, _, held = best
        turns = np.round((x[0] - x[-1]) / 360) * 360 * np.array([1, 1, 0, 0, 0]) if loop else 0  # (a loop that has gone once round joins on there)
        pad = np.concatenate([x[-1 - np.arange(r, 0, -1) % arm.n] + turns, x, x[np.arange(r) % arm.n] - turns]) if loop else np.pad(x, ((r, r), (0, 0)), mode='edge')
        even = np.stack([np.convolve(v, k / k.sum(), mode='valid') for v in pad.T], -1)
        for i in pin:  # (and coming to what is pinned as softly)
            i = i % arm.n
            even += (held[i] - even[i]) * np.exp(-0.5 * ((np.arange(arm.n) - i) / wide) ** 2)[:, None]
        got = (*_finish(arm, even, held, free, loop, pin, quick), held)
        if got[1] < best[1] - 1e-3:
            best = got
    return best[0]


def _first(arm, was, free, near, loop, pin, quick):
    """The best way through a coarse choice of the elbow, the roll and the slant, so that what is found after is not the nearest hollow but the deepest."""
    apart = max(1, arm.n // 120)  # (a long take read a few frames apart)
    at = np.unique(np.r_[np.arange(0, arm.n, apart), arm.n - 1])
    n, held, pin, quick = len(at), was[at], [p % arm.n for p in pin], quick * apart
    whole = near >= 180  # (an elbow that goes where it likes: counted from the way carried along, not from where it was keyed, which may itself be flung right round where the arm comes to its pole)
    turns = np.arange(-180, 180, 20.0) if whole else np.arange(-near, near + 1, 19.0)
    round_ = float(np.max(arm.k['roll'])) < 0.05
    rolls = np.arange(-180, 180, 20.0) if round_ else np.arange(-60, 61, 20.0)
    slants = np.array([0.0]) if arm.fast else np.array([-4.0, 16.0, 34.0]) if arm.hold == 'palm' else np.linspace(arm.slant[0] + 2, arm.slant[1] - 2, 3)
    if free == [0]:
        rolls, slants = np.array([0.0]), was[:1, 2]
    g = np.array([(a, b, c) for a in turns for b in rolls for c in slants])
    K = len(g)
    x = np.zeros((n, K, 5))
    x[:, :, 0] = (0 if whole else held[:, 0:1]) + g[None, :, 0]
    x[:, :, 1] = g[None, :, 1]
    x[:, :, 2] = g[None, :, 2]
    if arm.hold == 'palm':
        x[:, :, 3] = G.LEAN[1]
    cost = (arm.cost(x.reshape(-1, 5), np.repeat(at, K)) ** 2).sum(-1).reshape(n, K)
    for i in np.flatnonzero(np.isin(at, pin)):
        d = x[i] - held[i]
        cost[i] = (_round(d[:, 0]) / 6) ** 2 + ((_round(d[:, 1]) if round_ else d[:, 1]) / 6) ** 2 + (d[:, 2] / 6) ** 2 * (2 in free)
    b = g[:, None, 1] - g[None, :, 1]
    if round_:
        b = _round(b)
    leap = lambda a: (a / 12 / quick) ** 2 + (np.maximum(0, np.abs(a) - 20 * quick) / 3 / quick) ** 2  # (dear enough that nothing is flung round between one frame and the next)
    step = leap(b) + ((g[:, None, 2] - g[None, :, 2]) / 10 / quick) ** 2
    total, back = cost[0].copy(), []
    for i in range(1, n):
        a = _round(x[i, None, :, 0] - x[i - 1, :, None, 0])
        way = total[:, None] + step + leap(a)
        back.append(np.argmin(way, 0))
        total = way[back[-1], np.arange(K)] + cost[i]
    if loop:  # (as if it ended where it begins)
        total = total + (_round(x[-1, :, 0] - x[0, :, 0]) / 40) ** 2
    k = [int(np.argmin(total))]
    for b_ in reversed(back):
        k.append(int(b_[k[-1]]))
    out = x[np.arange(n), k[::-1]]
    for j in (0, 1) if round_ else (0,):
        out[:, j] = np.degrees(np.unwrap(np.radians(out[:, j])))
    out = np.stack([np.interp(np.arange(arm.n), at, v) for v in out.T], -1)
    for j in (0, 1) if round_ else (0,):
        was[:, j] += 360 * np.round((out[:, j] - was[:, j]) / 360)  # (how it is held already, counted the way round it has come)
    return out


def _finish(arm, x, was, free, loop, pin, quick, rounds=40):
    """From there downhill, every frame together: Gauss and Newton's way, damped."""
    n, m = arm.n, len(free)
    D = lambda v, k: (np.roll(v, -k, 0) - v) if loop else v[k:] - v[:-k]
    eye = np.eye(n)
    d1 = D(eye, 1) if n > 1 else np.zeros((0, n))
    d2 = (np.roll(eye, -1, 0) - 2 * eye + np.roll(eye, 1, 0)) if loop and n > 2 else (eye[2:] - 2 * eye[1:-1] + eye[:-2]) if n > 2 else np.zeros((0, n))
    smooth = [(d1.T @ d1 / PACE[j] ** 2 + d2.T @ d2 / JERK[j] ** 2) / quick ** 2 for j in free]
    near = [np.stack([np.pad(np.diagonal(S, k), (0, k)) for k in range(3)]) if n > 2 else None for S in smooth]  # (each frame is tied to the two after it and no further)
    held = np.zeros(n)
    for i in pin:
        held[i % n] = 1 / 0.25 ** 2
    drift = np.zeros(m)  # (a free roll goes once round with a loop or not at all)
    i = np.arange(n)

    def value(x):
        r = arm.cost(x, i)
        e = float((r ** 2).sum())
        for q, j in enumerate(free):
            e += float(x[:, j] @ smooth[q] @ x[:, j]) + float((held * (x[:, j] - was[:, j]) ** 2).sum())
        return e, r

    e, r = value(x)
    damp = 1e-2
    for _ in range(rounds):
        J = np.zeros((n, r.shape[1], m))
        h = 0.05
        big = np.repeat(x, m, 0)
        big[np.arange(n * m), np.tile(free, n)] += h
        moved = arm.cost(big, np.repeat(i, m)).reshape(n, m, -1)
        J = (moved - r[:, None, :]).transpose(0, 2, 1) / h
        g = np.zeros(n * m)
        JJ, Jr = np.einsum('nka,nkb->nab', J, J), np.einsum('nka,nk->na', J, r)
        band = not loop and n > 2
        A = np.zeros((2 * m + 1, n * m) if band else (n * m, n * m))  # (banded: A[k, i] is what ties the unknown i to the one k after it)
        for q in range(m):
            for p in range(q if band else 0, m):
                if band:
                    A[p - q, np.arange(n) * m + q] += JJ[:, q, p]
                else:
                    A[np.arange(n) * m + q, np.arange(n) * m + p] = JJ[:, q, p]
        for q, j in enumerate(free):
            at = np.arange(n) * m + q
            if band:
                for k in range(3):
                    A[k * m, at] += near[q][k]
                A[0, at] += held
            else:
                A[np.ix_(at, at)] += smooth[q] + np.diag(held)
            g[at] = Jr[:, q] + smooth[q] @ x[:, j] + held * (x[:, j] - was[:, j])
        better = False
        for _ in range(8):
            if band:
                more = A.copy()
                more[0] += damp * (A[0] + 1e-4)
                step = solveh_banded(more, -g, lower=True).reshape(n, m)
            else:
                step = np.linalg.solve(A + np.diag(damp * (np.diag(A) + 1e-4)), -g).reshape(n, m)
            y = x.copy()
            y[:, free] += step
            e2, r2 = value(y)
            if e2 < e:
                better = True
                break
            damp *= 6
        if not better:
            break
        gain = e - e2
        x, e, r, damp = y, e2, r2, max(damp / 8, 1e-7)
        if gain < 1e-5 * (1 + e) and np.abs(step).max() < 0.05:
            break
    return x, e
