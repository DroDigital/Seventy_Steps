"""Six rounds into the revolver as he walks on (2026-12-24), made for every weapon, since both his hands are wanted for it: what he has in his right is stood up in the crook of his left arm, against
the shoulder, and a razor put in his coat's pocket; the gun is held out before his belt with its gate up and its muzzle down; the empty hand dips once to the loops at his belt and thumbs the rounds
in, two and two and two, the drum turned on between; a flick shuts it, he has his weapon in his hand again before he may strike with it, and the gun goes down to its leather.

While he has let go of it a weapon hangs on his ribs, not on his hand: `stow` says from which frame to which, and where (src/render/weaponStow.ts); and `rounds` when there is one in his fingers."""
from functools import lru_cache
import numpy as np
import frame as F
import grip as G
from clipkit import timing
from clips import stance
from clips.items import DRUM, HOMED, WEAPONS, bent, holding, holstered, over_walk, taken, walking
from model_revolver import CHAMBERS
from motion import maths as M, wrist
from motion.take import Take, two_bone

LAID, TAKEN = {'razor': 11}, 55  # the frame he has let go of his weapon (13 but for the razor), and that he has it again: before the move's `release`
HAS, FED, EACH = 18.5, 24.0, 3.9  # the rounds in his fingers, the first of them home in its chamber, and the frames from one to the next
GATE = np.array([-0.0165, -0.1465, CHAMBERS])  # the loading gate, behind the drum on its right side, in the gun's own frame
BUTT = np.array([0.0, -0.10, 0.02])
OPEN = ((0.060, 1.160, 0.480), (28, -34))  # where he holds it to be loaded, and which way it points; its own right side is turned uppermost
ELBOW = (0.8, -0.6, 0.1)  # that elbow stands off his ribs: there is a weapon between them
LOOPS = ((-0.135, 1.005, 0.190), (0.55, -0.75, 0.10), (-0.9, -0.2, -0.45))  # the loops at his belt: the place, which way his fingers go into them, the elbow's way
RIBS = np.array(F.JOINTS['chest'][1], float)
# in the crook of his arm, in his ribs' frame: the middle of the grip, which way the weapon runs from it, and its edge, away from his face
# (each leans as far out from him as leaves it clear of the brim of his hat when he bows to the gun)
CROOK = {'cane': ((0.095, -0.138, 0.234), (0.24, 0.95, -0.25), (0.6, 0.0, 0.8)), 'axe': ((0.095, -0.120, 0.238), (0.26, 0.94, -0.25), (0.85, 0.0, 0.5)),
         'cutlass': ((0.100, -0.138, 0.236), (0.27, 0.95, -0.24), (0.7, 0.0, 0.7)), 'rapier': ((0.095, -0.150, 0.248), (0.23, 0.95, -0.25), (0.7, 0.0, 0.7))}
POCKET = ((-0.185, 0.145, 0.150), (0.82, -0.55, -0.14), (-0.36, -0.69, 0.63), 56.0, (-0.85, -0.05, -0.5))  # the same of the razor under the pocket's flap, from his hips; its slant in the fist; his elbow's way
# his right arm on the way there and on the way back, between how he goes with the weapon and where he puts it by: (frame, his wrist's place, its bends (flex, lean, twist: motion/wrist.py), how far
# below square the weapon lies in his fist, the elbow's way). A long blade needs none
WAYS = {
    'cane': ([(4.2, (-0.27, 1.05, 0.28), (4, 20, 42), 76, (-0.8, -0.4, -0.45)), (8.3, (-0.14, 1.11, 0.33), (-6, 10, 4), 56, (-0.75, -0.55, -0.35))],  # (its foot swung out ahead of him and up)
             [(61, (-0.09, 1.13, 0.33), (-14, 4, 2), 34, (-0.75, -0.6, -0.3)), (67, (-0.22, 1.07, 0.31), (-2, 18, 16), 66, (-0.8, -0.45, -0.4)), (72, (-0.29, 1.02, 0.26), (4, 20, 46), 76, (-0.8, -0.35, -0.5))]),
    'axe': ([(2.2, (-0.27, 1.34, 0.30), (-6, 2, -55), 24, (-0.65, -0.45, -0.3)), (5.0, (-0.21, 1.27, 0.38), (-4, 6, -26), 16, (-0.40, -0.88, -0.25)),
              (8.9, (-0.08, 1.17, 0.36), (-6, 4, -12), 16, (-0.65, -0.72, -0.3))],  # (off his shoulder, and out past the brim of his hat to stand upright)
            [(61, (-0.09, 1.19, 0.37), (-6, 5, -12), 17, (-0.65, -0.72, -0.3)), (69, (-0.20, 1.29, 0.38), (-4, 6, -20), 16, (-0.40, -0.88, -0.25)),
             (75, (-0.27, 1.34, 0.31), (-6, 2, -55), 24, (-0.65, -0.45, -0.3))]),
    'razor': ([(6.0, (-0.28, 1.12, 0.165), (18, 7, 32), 52, (-0.85, -0.1, -0.5))],  # (in under the flap along its own length, and out again)
              [(59, (-0.30, 1.14, 0.19), (22, 6, 42), 52, (-0.85, -0.1, -0.5)), (68, (-0.31, 1.07, 0.12), (8, 11, 4), 54, (-0.75, -0.15, -0.65))]),
}
THERE, BACK = (0.5, 0.12), (0.35, 0.6)  # how fast a way begins and ends, as shares of its middling pace: the weapon comes to rest where it is put by, and is lifted from there
MOST = {'flex': (-50, 44), 'lean': (-15, 27), 'twist': (-78, 86)}  # what a wrist will do (motion/wrist.py)
STILL = {k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')}


def ribs(k):
    return k.hips + np.einsum('nij,j->ni', k.T, RIBS)


@lru_cache(None)
def crook(w):
    """His right hand on the weapon where it stands in the crook of his left arm; with the ribs it goes wherever they do."""
    k = walking().copy()
    k.arm = w
    at, d, e = (np.array(v, float) for v in CROOK[w])
    W = k.C @ M.look(M.unit(d)[None], M.unit(e)[None])
    k.hold = G.fist(8.0)[None].copy()
    k.pole['R'] = M.unit(np.array([[-0.75, -0.55, -0.35]]))
    k.carry(ribs(k) + np.einsum('nij,j->ni', k.C, at) - W @ G.SEAT, W)
    return k.settle('R', roll=0.6, line=2.5, slant=(-10.0, 58.0), rest=14.0, elbow=0.3)


def by(w, k):
    """The one-frame pose `k` with his right hand on the weapon where he puts it by."""
    k.arm = w
    if w != 'razor':
        return k.given(0, crook(w), 0)
    at, d, e, slant, pole = POCKET
    W = M.look(M.unit(np.array([d])), M.unit(np.array([e])))
    k.hold = G.fist(slant)[None].copy()
    k.pole['R'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole])))
    return k.carry(k.hips + np.array(at) - W @ G.SEAT, W)


def lies(w):
    """Where the weapon's frame is on his ribs while it stands in the crook of his arm, and how it is turned there."""
    k = crook(w)
    o, W = k.weapon()
    return k.C[0].T @ (o - ribs(k))[0], k.C[0].T @ W[0]


def fingers(k, p, along=None, down=None, pole=(-0.75, -0.6, -0.2)):
    """The one-frame pose `k` with what his right thumb and first finger hold between them at the place `p`: that thing lying `along` a way (either end first), or the fingers going `down` one; turned
    about it, and the elbow swung, to where he has it easiest."""
    p = np.asarray(p, float)
    spin = np.radians(np.arange(0.0, 360, 10))
    d = M.unit(np.asarray(along if down is None else down, float))
    own = [M.unit(G.PINCHED) * v for v in (1.0, -1.0)] if down is None else [np.array([0.0, -1.0, 0.0])]
    H = np.concatenate([M.from_rotvec(d[None] * spin[:, None]) @ np.repeat(M.aligned(o[None], d[None]), len(spin), 0) for o in own])
    swing = np.radians(np.arange(-70.0, 71, 14))
    a = np.repeat(swing, len(H))
    H = np.tile(H, (len(swing), 1, 1))
    t = k.at(np.zeros(len(a)))
    t.hand['R'] = M.T(t.C) @ H
    t.put_wrist('R', p[None] - np.einsum('nij,j->ni', H, G.PINCH))
    S, A = t.shoulder('R'), t.wrist_at('R')
    line, q = M.unit(A - S), M.unit(np.array([pole], float))
    q = M.unit(q - line * (q * line).sum(-1, keepdims=True))
    q = np.einsum('nij,nj->ni', M.from_rotvec(line * a[:, None]), q)
    t.pole['R'] = np.einsum('nji,nj->ni', t.C, q)
    bend, turn = wrist.beyond(*wrist.of(t, 'R'))
    e = np.einsum('nji,nj->ni', t.C, two_bone(S, A, F.UPPER, F.FORE, q)[0] - ribs(t))
    inside = np.maximum(0, 1 - np.hypot(e[:, 0] / wrist.TRUNK[0], e[:, 2] / wrist.TRUNK[1]))
    far = np.maximum(0.0, np.linalg.norm(t.wrist['R'], axis=-1) - 0.56)
    raised = np.maximum(0, np.abs(wrist.shouldered(t, 'R')) - 0.7)
    cost = bend ** 2 + turn ** 2 + (far / 0.02) ** 2 + 3 * raised ** 2 + 0.25 * (a / np.radians(70)) ** 2 + 30 * inside ** 2
    return t.at([float(np.argmin(cost))])


def swing(t, first, last, way, pace):
    """His right arm with the weapon from one pose to another, `first` and `last` (frame of `t`, pose), by the `way` between them, on the ribs that `t` has as it goes: what is eased is the bends of his
    wrist and how the weapon lies in his fist, so that it goes where such an arm takes it. `pace`: how fast it begins and ends (THERE, BACK)."""
    keys = [first]
    for f, at, bends, slant, pole in way:
        k = t.at([float(f)])
        k.pole['R'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
        k.put_wrist('R', np.array([at], float))
        k.hold = G.fist(slant)[None].copy()
        keys.append((f, wrist.bend(k, 'R', *bends)))
    keys.append(last)
    n = last[0] - first[0]

    def when(f):
        x = (np.asarray(f, float) - first[0]) / n
        return n * (pace[0] * x * (1 - x) ** 2 + x * x * (3 - 2 * x) - pace[1] * x * x * (1 - x))

    b = np.concatenate([np.stack(wrist.of(k, 'R'), -1) for _, k in keys])
    b[:, 2] = np.degrees(np.unwrap(np.radians(b[:, 2])))
    f = np.arange(n + 1) + first[0]
    out = on(t, first[0], keys)
    eased = out.at(when(f))
    eased.hips, eased.B, eased.T, eased.C, eased.H = out.hips, out.B, out.T, out.C, out.H
    return wrist.bend(eased, 'R', *M.curve([(k[0] - first[0], v) for k, v in zip(keys, b)], when(f)).T)


def body(w, b, n, it):
    """All of it but his right arm: he bows to the gun, looks from the loops to the gate, and up again as he shuts it."""
    def gun(at, aim, C, head, roll=112.0, pole=ELBOW):
        return holding(bent(b, C=C, T=tuple(c * 0.5 for c in C), H=head), 'gun', BUTT, at, aim, pole, roll)

    home = lambda C, head: holstered(bent(b, C=C, T=tuple(c * 0.5 for c in C), H=head), (58, -55), 100.0, (0.97, 0.13, -0.17), off=(0.045, 0.0, 0.045))

    at, aim = np.array(OPEN[0]), OPEN[1]
    keys = [(0, b), (5, home((6, 2, 0), (16, 9, 0))),
            (9, gun((0.19, 1.12, 0.36), (8, -52), (6, -4, 1), (13, 9, -2), 100.0, (0.75, -0.6, -0.1))),  # (out before what comes in under his arm)
            (13, gun(at + (0.03, 0.0, 0.02), (24, -38), (8, -5, 1), (16, 12, -4))), (HAS, gun(at, aim, (9, -5, 0), (25, -9, 0)))]
    for i in range(3):
        f, g = FED + 2 * EACH * i, (aim[0] - 3 * i, aim[1] + i)
        keys += [(f, gun(at, g, (10, 0, 0), (26, 5, 0))), (f + EACH, gun(at + (0.004, -0.006, 0.0), g, (11, 0, 0), (28, 6, 0))), (f + 1.6 * EACH, gun(at + (0, 0.004, 0), (g[0] - 2, g[1]), (10, 0, 0), (27, 5, 0)))]
    keys += [(it - 2, gun((0.06, 1.20, 0.42), (34, -26), (8, 0, 0), (22, 5, 0), 105.0)), (it, gun((0.10, 1.245, 0.42), (4, 12), (5, 2, 0), (13, 6, 0), 90.0)),
             (it + 4, gun((0.115, 1.25, 0.42), (2, 16), (4, 2, 0), (8, 8, -2), 90.0)), (it + 8, gun((0.16, 1.20, 0.38), (0, -10), (4, 2, 0), (8, 6, 0), 90.0)),
             (it + 14, gun((0.185, 1.13, 0.27), (-8, -58), (4, 4, 0), (9, 7, 0), 90.0, (0.35, -0.85, -0.35))), (it + 19, home((4, 3, 0), (8, 6, 0))), (it + 19 + HOMED, home((3, 2, 0), (6, 4, 0))), (n, b)]
    t = Take.keyed(n, keys, lag=STILL)
    t.arm = w
    return t


def on(t, first, keys):
    """His right arm through `keys` [(frame of `t`, pose)], from frame `first`: a take on the ribs that `t` has at each of them."""
    n = int(round(keys[-1][0])) - first
    k = Take.keyed(n, [(f - first, p) for f, p in keys], lag=STILL)
    i = np.arange(n + 1) + first
    k.hips, k.B, k.T, k.C, k.H = (getattr(t, part)[i].copy() for part in ('hips', 'B', 'T', 'C', 'H'))
    k.arm = t.arm
    return k


def reload(w):
    m = timing(w, 'reload')
    n, it, laid = m.frames, m.item, LAID.get(w, 13)
    b, own = walking().copy(), stance.ease(w)
    b.arm = w
    b.given(0, own, 0)
    t = body(w, b, n, it)
    pose = lambda f: t.at([float(f)])
    there = lambda f: by(w, pose(f))

    # over with the weapon, and back with it
    up, down = WAYS.get(w, ((), ()))
    out, home = swing(t, (0, pose(0)), (laid, there(laid)), up, THERE), swing(t, (TAKEN, there(TAKEN)), (n, pose(n)), down, BACK)

    # and between them empty: off the weapon, to the loops, to the gate six times over, and down to it again
    def pinch(f, p, *how):
        return f, fingers(pose(f), p, *how)

    def gate(f, short, aside=(0.0, 0.0, 0.0)):
        """A round at the loading gate, `short` metres of home."""
        o, W, _ = pose(f).held('L', 'gun')
        d = -W[0][:, 1]
        return pinch(f, (o + W @ GATE)[0] - d * short + W[0] @ np.asarray(aside, float), d)

    def off(f, d):
        k = there(f)
        return f, k.put_wrist('R', k.wrist_at('R') + np.array([d]))

    p, dips, pole = LOOPS
    keys = [(laid, there(laid)), off(laid + 2, (-0.035, 0.0, 0.035)), pinch(HAS, p, None, dips, pole), pinch(HAS + 1.5, np.array(p) + (-0.004, 0.012, 0.012), None, dips, pole), gate(FED - 1.8, 0.034, (-0.014, 0, 0.004))]
    for i in range(6):
        keys.append(gate(FED + EACH * i, 0.004))
        if i < 5:
            keys.append(gate(FED + EACH * (i + 0.5), 0.030 if i % 2 else 0.018, (-0.012 if i % 2 else -0.004, 0, 0.004)))  # (off it by more while the drum is turned on)
    keys += [off(TAKEN - 4.5, (-0.045, 0.01, 0.045)), (TAKEN - 1.5, there(TAKEN - 1.5)), (TAKEN, there(TAKEN))]
    free = on(t, laid, keys)
    free.elbowed('R', wrist=0.6, keep=0.5, quick=2.5, pin=(0, TAKEN - laid)).limber('R', **MOST)

    f = np.arange(n + 1)
    t.given(f[:laid + 1], out, f[:laid + 1]).given(f[laid:TAKEN + 1], free, f[:TAKEN - laid + 1]).given(f[TAKEN:], home, f[:n - TAKEN + 1])
    t.hold[laid:TAKEN + 1] = there(laid).hold[0]
    taken(t, 5, it + 19, 'gun', about=DRUM, roll=2.0, line=0.7, elbow=2.5, quick=2.5)
    stow = {'from': laid, 'to': TAKEN}
    if w != 'razor':
        at, turn = lies(w)
        stow['lies'] = [*at, *turn_of(turn)]
    return over_walk(f'{w}.reload', m, t, props=['gun'], both=1, stow=stow, rounds=(HAS, FED, EACH), marks={'item': it, 'took': 5, 'props': it + 19})


def turn_of(W):
    """A turn as the game has it: x, y, z, w."""
    q = F.mat_to_quat(W)
    return [*q[1:], q[0]]


def build():
    return [reload(w) for w in WEAPONS]
